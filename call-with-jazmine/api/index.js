'use strict';
// One serverless function for every /callwithjazmine/api/* route.

const crypto = require('crypto');
const settingsLib = require('../lib/settings');
const google = require('../lib/google');
const store = require('../lib/store');
const { isAdmin, signState, verifyState } = require('../lib/auth');
const { MIN, DAY, candidateSlots, filterBusy, applyDailyCap, zonedParts, ymd } = require('../lib/time');

const { METHODS, offered, emails } = settingsLib;

// ---------- helpers ----------
function send(res, status, data, headers = {}) {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(data));
}
function redirect(res, location) {
  res.statusCode = 302;
  res.setHeader('location', location);
  res.setHeader('cache-control', 'no-store');
  res.end();
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body); } catch (_) { return {}; } }
  const chunks = [];
  let size = 0;
  for await (const c of req) { size += c.length; if (size > 20000) break; chunks.push(c); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (_) { return {}; }
}
function validTz(tz) {
  if (typeof tz !== 'string' || !tz) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (_) { return false; }
}
const EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

// Soft per-instance rate limit for bookings.
const hits = new Map();
function limited(req, max = Number(process.env.BOOK_RATE_LIMIT) || 15, windowMs = 10 * 60 * 1000) {
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > max;
}

function fmtPH(ms, tz) {
  return new Intl.DateTimeFormat('en-PH', {
    timeZone: tz, weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(ms));
}

// Slots that are open right now.
async function openSlots(settings, accounts, nowMs) {
  const cands = candidateSlots(settings, nowMs);
  if (!cands.length) return { slots: [], problems: [] };
  const slotMs = settings.slotMinutes * MIN;
  const from = cands[0] - DAY;
  const to = cands[cands.length - 1] + slotMs + DAY;
  const fb = await google.freeBusy(from, to, accounts);
  let slots = filterBusy(cands, fb.busy, settings);
  if (settings.maxPerDay) {
    const booked = await google.listBookings(fb.organizer, from, to, null, accounts);
    slots = applyDailyCap(slots, booked.map((e) => Date.parse(e.start.dateTime || e.start.date)), settings);
  }
  return { slots, problems: fb.problems };
}

// ---------- public routes ----------
async function getConfig(req, res) {
  const settings = await settingsLib.load();
  const accounts = await google.getAccounts();
  const label = (m) => ({ id: m, label: METHODS[m] });
  send(res, 200, {
    ready: google.configured() && !!google.organizer(accounts),
    headline: settings.headline,
    intro: settings.intro,
    timezone: settings.timezone,
    slotMinutes: settings.slotMinutes,
    methods: {
      ph: offered(settings, 'ph').map(label),
      overseas: offered(settings, 'overseas').map(label),
    },
    messengerLink: settings.messengerLink || null,
  });
}

async function getSlots(req, res) {
  const settings = await settingsLib.load();
  const accounts = await google.getAccounts();
  if (!google.configured() || !google.organizer(accounts)) {
    return send(res, 503, { error: 'Booking opens soon. Please check back in a little while.' });
  }
  const { slots } = await openSlots(settings, accounts, Date.now());
  send(res, 200, {
    timezone: settings.timezone,
    slotMinutes: settings.slotMinutes,
    slots: slots.map((t) => new Date(t).toISOString()),
  }, { 'cache-control': 'no-store' });
}

async function book(req, res) {
  if (limited(req)) return send(res, 429, { error: 'Too many tries. Please wait a few minutes and try again.' });
  const b = await readBody(req);
  if (b.website) return send(res, 200, { ok: true }); // honeypot: pretend success for bots

  const settings = await settingsLib.load();
  const accounts = await google.getAccounts();
  const owner = google.organizer(accounts);
  if (!google.configured() || !owner) return send(res, 503, { error: 'Booking opens soon. Please check back in a little while.' });

  const name = String(b.name || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const region = b.region === 'ph' ? 'ph' : b.region === 'overseas' ? 'overseas' : null;
  const method = String(b.method || '');
  const phone = String(b.phone || '').replace(/[^\d+]/g, '').slice(0, 20);
  const messenger = String(b.messenger || '').trim().slice(0, 200);
  const topic = String(b.topic || '').trim().slice(0, 600);
  const guestTz = validTz(b.tz) ? String(b.tz) : settings.timezone;
  const startMs = Date.parse(b.start);

  const errors = {};
  if (name.length < 2) errors.name = 'Please type your name.';
  if (!EMAIL_RE.test(email)) errors.email = 'Please type a valid email so we can send the invite.';
  if (!region) errors.region = 'Please tell us where you are.';
  else if (!offered(settings, region).includes(method)) errors.method = 'Please pick how you want to talk.';
  if (method === 'whatsapp' && !/^\+?\d{7,15}$/.test(phone)) errors.phone = 'Please type your WhatsApp number with country code, like +1 415 555 0100.';
  if (method === 'messenger' && messenger.length < 2) errors.messenger = 'Please share your Facebook name or profile link.';
  if (!Number.isFinite(startMs)) errors.start = 'Please pick a time.';
  if (Object.keys(errors).length) return send(res, 400, { error: Object.values(errors)[0], fields: errors });

  const slotMs = settings.slotMinutes * MIN;
  const now = Date.now();
  if (!candidateSlots(settings, now).includes(startMs)) {
    return send(res, 409, { error: 'That time is no longer available. Please pick another one.', code: 'slot_taken' });
  }

  // One upcoming call per email.
  const mine = await google.listBookings(owner, now, now + (settings.daysAhead + 2) * DAY, `guestEmail=${email}`, accounts);
  if (mine.length) {
    const when = Date.parse(mine[0].start.dateTime);
    return send(res, 409, {
      error: `You already have a call booked for ${fmtPH(when, guestTz)}. Check your email for the invite. To change it, reply to the invite or decline it and book again.`,
      code: 'already_booked',
    });
  }

  // Still free on every calendar?
  const fb = await google.freeBusy(startMs - DAY, startMs + slotMs + DAY, accounts);
  if (!filterBusy([startMs], fb.busy, settings).length) {
    return send(res, 409, { error: 'Someone just took that time. Please pick another one.', code: 'slot_taken' });
  }
  if (settings.maxPerDay) {
    const dayKey = ymd(zonedParts(startMs, settings.timezone));
    const around = await google.listBookings(owner, startMs - DAY, startMs + DAY, null, accounts);
    const sameDay = around.filter((e) => ymd(zonedParts(Date.parse(e.start.dateTime), settings.timezone)) === dayKey);
    if (sameDay.length >= settings.maxPerDay) return send(res, 409, { error: 'That day just filled up. Please pick another day.', code: 'slot_taken' });
  }

  const label = METHODS[method];
  const waDigits = phone.replace(/\D/g, '');
  const lines = [
    `Booked through ${google.publicUrl().replace(/^https?:\/\//, '')}/callwithjazmine`,
    '',
    `Name: ${name}`,
    `Email: ${email}`,
    `Where: ${region === 'ph' ? 'Philippines' : 'Outside the Philippines'} (time zone ${guestTz})`,
    `How: ${label}`,
  ];
  let location = '';
  if (method === 'whatsapp') {
    lines.push(`WhatsApp: +${waDigits}  (https://wa.me/${waDigits})`);
    location = `WhatsApp call to +${waDigits}`;
  }
  if (method === 'messenger') {
    lines.push(`Messenger: ${messenger}`);
    if (settings.messengerLink) lines.push(`Jazmine's Messenger: ${settings.messengerLink}`);
    location = `Messenger call: ${messenger}`;
  }
  if (method === 'zoom') location = settings.zoomLink;
  if (topic) lines.push('', 'What they want to talk about:', topic);
  if (method === 'whatsapp') lines.push('', 'Jazmine will call you on WhatsApp at the time above.');
  if (method === 'messenger') lines.push('', 'Jazmine will call you on Facebook Messenger at the time above.');

  const event = {
    summary: `${settings.slotMinutes}-min call: ${name} × Jazmine (${label})`,
    description: lines.join('\n'),
    location,
    start: { dateTime: new Date(startMs).toISOString(), timeZone: settings.timezone },
    end: { dateTime: new Date(startMs + slotMs).toISOString(), timeZone: settings.timezone },
    attendees: [
      ...emails().map((e) => ({ email: e })),
      { email, displayName: name },
    ],
    guestsCanInviteOthers: false,
    reminders: { useDefault: true },
    extendedProperties: { private: { cwj: '1', guestEmail: email, method, region } },
  };
  if (method === 'meet') {
    event.conferenceData = { createRequest: { requestId: crypto.randomUUID(), conferenceSolutionKey: { type: 'hangoutsMeet' } } };
  }

  const created = await google.createEvent(owner, event, { meet: method === 'meet' }, accounts);

  // Two people clicking the same slot at once: the earlier event wins, the later one is removed.
  const clash = (await google.listBookings(owner, startMs - 1000, startMs + slotMs, null, accounts))
    .filter((e) => Date.parse(e.start.dateTime) === startMs)
    .sort((a, b) => Date.parse(a.created) - Date.parse(b.created) || String(a.id).localeCompare(String(b.id)));
  if (clash.length > 1 && clash[0].id !== created.id) {
    await google.deleteEvent(owner, created.id, accounts);
    return send(res, 409, { error: 'Someone just took that time. Please pick another one.', code: 'slot_taken' });
  }

  const meetLink = created.hangoutLink
    || ((created.conferenceData || {}).entryPoints || []).find((p) => p.entryPointType === 'video')?.uri
    || null;
  send(res, 200, {
    ok: true,
    start: new Date(startMs).toISOString(),
    end: new Date(startMs + slotMs).toISOString(),
    method,
    methodLabel: label,
    meetLink,
    zoomLink: method === 'zoom' ? settings.zoomLink : null,
    messengerLink: method === 'messenger' ? settings.messengerLink || null : null,
    whatsappNumber: method === 'whatsapp' ? `+${waDigits}` : null,
  });
}

// ---------- OAuth ----------
async function oauthCallback(req, res, url) {
  const back = (q) => redirect(res, `${google.publicUrl()}/callwithjazmine/admin?${new URLSearchParams(q)}`);
  if (url.searchParams.get('error')) return back({ error: `Google said: ${url.searchParams.get('error')}` });
  if (!verifyState(url.searchParams.get('state'))) return back({ error: 'That sign-in link expired. Please click Connect again.' });
  let info;
  try {
    info = await google.exchangeCode(url.searchParams.get('code'));
  } catch (err) {
    return back({ error: err.message });
  }
  if (!emails().includes(info.email)) {
    return back({ error: `${info.email || 'That account'} is not one of the booking calendars (${emails().join(', ')}).` });
  }
  if (!info.refreshToken) {
    return back({ error: 'Google did not give a long-term key. Remove this app at myaccount.google.com/permissions, then connect again.' });
  }
  const scopes = info.scope.split(' ');
  if (!scopes.includes('https://www.googleapis.com/auth/calendar.events')) {
    return back({ error: 'Please tick the calendar permission boxes on the Google screen, then connect again.' });
  }
  await google.saveAccount(info.email, { refreshToken: info.refreshToken, scope: info.scope });
  back({ connected: info.email });
}

// ---------- admin ----------
async function adminStatus(req, res) {
  const settings = await settingsLib.load();
  const accounts = await google.getAccounts();
  const out = {
    googleConfigured: google.configured(),
    storage: store.useBlob() ? 'vercel-blob' : 'memory (not saved between restarts)',
    redirectUri: google.redirectUri(),
    calendars: emails().map((e) => ({ email: e, connected: !!accounts[e], connectedAt: accounts[e]?.connectedAt || null })),
    organizer: google.organizer(accounts),
    settings,
    methods: METHODS,
    problems: [],
    upcoming: [],
    openSlotCount: null,
  };
  if (out.googleConfigured && out.organizer) {
    try {
      const { slots, problems } = await openSlots(settings, accounts, Date.now());
      out.problems = problems;
      out.openSlotCount = slots.length;
      out.nextOpen = slots.slice(0, 5).map((t) => new Date(t).toISOString());
      const evs = await google.listBookings(out.organizer, Date.now() - DAY, Date.now() + 60 * DAY, null, accounts);
      out.upcoming = evs.map((e) => ({
        start: e.start.dateTime, summary: e.summary, method: e.extendedProperties?.private?.method,
        guestEmail: e.extendedProperties?.private?.guestEmail, link: e.htmlLink, meet: e.hangoutLink || null,
      }));
    } catch (err) {
      out.problems.push({ calendar: out.organizer, reason: err.message });
    }
  }
  send(res, 200, out);
}

async function route(req, res) {
  const url = new URL(req.url, 'http://x');
  const path = url.pathname.replace(/^.*?\/api\/?/, '').replace(/\/+$/, '');
  const m = req.method;

  if (m === 'GET' && path === 'config') return getConfig(req, res);
  if (m === 'GET' && path === 'slots') return getSlots(req, res);
  if (m === 'POST' && path === 'book') return book(req, res);
  if (m === 'GET' && path === 'oauth/callback') return oauthCallback(req, res, url);
  if (m === 'GET' && path === 'health') return send(res, 200, { ok: true });

  if (path.startsWith('admin/')) {
    if (!process.env.ADMIN_PASSWORD) return send(res, 503, { error: 'Set ADMIN_PASSWORD in the Vercel project to use this page.' });
    if (!isAdmin(req)) return send(res, 401, { error: 'Wrong password.' });
    if (m === 'GET' && path === 'admin/status') return adminStatus(req, res);
    if (m === 'POST' && path === 'admin/settings') {
      const saved = await settingsLib.save(await readBody(req));
      return send(res, 200, { ok: true, settings: saved });
    }
    if (m === 'POST' && path === 'admin/connect') {
      if (!google.configured()) return send(res, 503, { error: 'Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET first.' });
      const b = await readBody(req);
      const hint = emails().includes(String(b.email || '').toLowerCase()) ? String(b.email).toLowerCase() : undefined;
      return send(res, 200, { url: google.authUrl(signState({ t: 'connect' }), hint) });
    }
    if (m === 'POST' && path === 'admin/disconnect') {
      const b = await readBody(req);
      await google.removeAccount(String(b.email || '').toLowerCase());
      return send(res, 200, { ok: true });
    }
  }
  send(res, 404, { error: 'Not found' });
}

module.exports = async function handler(req, res) {
  try {
    await route(req, res);
  } catch (err) {
    console.error('[callwithjazmine]', err);
    if (!res.headersSent) {
      const notConnected = err && err.code === 'not_connected';
      send(res, notConnected ? 503 : 500, {
        error: notConnected ? 'Booking opens soon. Please check back in a little while.' : 'Something went wrong on our side. Please try again in a minute.',
      });
    }
  }
};
