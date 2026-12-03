'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { startFakeGoogle } = require('./fake-google');

const time = require('../lib/time');
const { sanitize, DEFAULTS } = require('../lib/settings');

// ---------- pure time math ----------
test('zonedToUtc handles Manila (UTC+8) and New York DST', () => {
  assert.equal(new Date(time.zonedToUtc(2026, 12, 3, 19, 0, 'Asia/Manila')).toISOString(), '2026-12-03T11:00:00.000Z');
  assert.equal(new Date(time.zonedToUtc(2026, 7, 1, 9, 0, 'America/New_York')).toISOString(), '2026-07-01T13:00:00.000Z');
  assert.equal(new Date(time.zonedToUtc(2026, 12, 1, 9, 0, 'America/New_York')).toISOString(), '2026-12-01T14:00:00.000Z');
});

test('candidateSlots cuts the daily window into 15-minute slots and honours notice', () => {
  const s = sanitize({ windows: [{ start: '19:00', end: '20:00' }], minNoticeHours: 0, daysAhead: 1 });
  const now = Date.parse('2026-12-03T00:00:00Z'); // 8 AM Manila
  const slots = time.candidateSlots(s, now).map((t) => new Date(t).toISOString());
  assert.deepEqual(slots.slice(0, 4), [
    '2026-12-03T11:00:00.000Z', '2026-12-03T11:15:00.000Z', '2026-12-03T11:30:00.000Z', '2026-12-03T11:45:00.000Z',
  ]);
  assert.equal(slots.length, 8); // today + tomorrow, 4 each
  const late = Date.parse('2026-12-03T11:20:00Z');
  assert.equal(time.candidateSlots(s, late)[0], Date.parse('2026-12-03T11:30:00Z'));
});

test('candidateSlots skips days that are off and blocked dates', () => {
  const s = sanitize({ days: [1], minNoticeHours: 0, daysAhead: 7, blockedDates: [] });
  const now = Date.parse('2026-12-03T00:00:00Z'); // Thursday
  const days = new Set(time.candidateSlots(s, now).map((t) => time.ymd(time.zonedParts(t, 'Asia/Manila'))));
  assert.deepEqual([...days], ['2026-12-07']); // only Monday
  const s2 = sanitize({ days: [1], minNoticeHours: 0, daysAhead: 7, blockedDates: ['2026-12-07'] });
  assert.equal(time.candidateSlots(s2, now).length, 0);
});

test('filterBusy removes overlapping slots, with buffer', () => {
  const s = sanitize({ bufferMinutes: 0 });
  const a = Date.parse('2026-12-03T11:00:00Z');
  const slots = [a, a + 15 * 60000, a + 30 * 60000, a + 45 * 60000];
  const busy = [{ start: '2026-12-03T11:10:00Z', end: '2026-12-03T11:20:00Z' }];
  assert.deepEqual(time.filterBusy(slots, busy, s), [a + 30 * 60000, a + 45 * 60000]);
  assert.deepEqual(time.filterBusy(slots, busy, sanitize({ bufferMinutes: 15 })), [a + 45 * 60000]);
});

test('settings sanitize drops bad input', () => {
  const s = sanitize({ windows: [{ start: '20:00', end: '19:00' }, { start: 'x' }], zoomLink: 'javascript:alert(1)', methodsPH: ['messenger', 'evil'], timezone: 'Not/AZone' });
  assert.deepEqual(s.windows, []);
  assert.equal(s.zoomLink, '');
  assert.deepEqual(s.methodsPH, ['messenger']);
  assert.equal(s.timezone, DEFAULTS.timezone);
});

// ---------- full flow against a fake Google ----------
test('end to end: connect calendars, list slots, book, block doubles', async (t) => {
  const g = await startFakeGoogle();
  Object.assign(process.env, {
    GOOGLE_OAUTH_BASE: g.base, GOOGLE_API_BASE: g.base, GOOGLE_ACCOUNTS_BASE: g.base,
    GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'csecret', ADMIN_PASSWORD: 'pw123',
    BOOK_RATE_LIMIT: '1000', PUBLIC_URL: 'https://www.aibuilderscamp.ph', CALENDAR_EMAILS: 'jazmine@gotoluna.com,hey@gotoluna.com',
  });
  delete process.env.BLOB_READ_WRITE_TOKEN;
  const { createServer } = require('../dev');
  const server = createServer();
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(() => { server.close(); g.server.close(); });

  const api = async (path, opts = {}) => {
    const res = await fetch(`${base}/callwithjazmine/api/${path}`, {
      method: opts.body ? 'POST' : 'GET', redirect: 'manual',
      headers: { 'content-type': 'application/json', ...(opts.admin ? { 'x-admin-key': opts.admin } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const text = await res.text();
    let data = null; try { data = JSON.parse(text); } catch (_) { /* redirect */ }
    return { status: res.status, data, location: res.headers.get('location') };
  };

  // Pages are served
  const page = await fetch(`${base}/callwithjazmine`);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /Book a 15-minute call/);

  // Not ready before connecting
  let r = await api('config');
  assert.equal(r.data.ready, false);
  assert.deepEqual(r.data.methods.ph.map((m) => m.id), ['messenger']);
  assert.deepEqual(r.data.methods.overseas.map((m) => m.id), ['meet', 'whatsapp']); // zoom hidden: no link yet
  assert.equal((await api('slots')).status, 503);

  // Admin needs the password
  assert.equal((await api('admin/status', { admin: 'nope' })).status, 401);
  r = await api('admin/status', { admin: 'pw123' });
  assert.equal(r.status, 200);
  assert.equal(r.data.redirectUri, 'https://www.aibuilderscamp.ph/callwithjazmine/api/oauth/callback');

  // Open the whole day so the test never depends on the clock
  r = await api('admin/settings', { admin: 'pw123', body: { windows: [{ start: '00:00', end: '23:45' }], minNoticeHours: 0, daysAhead: 3, zoomLink: 'https://us06web.zoom.us/j/123?pwd=x', messengerLink: 'https://m.me/jazmine' } });
  assert.equal(r.status, 200);

  // OAuth: a forged state is refused
  r = await api('oauth/callback?code=c1&state=bogus');
  assert.match(r.location, /error=/);

  // OAuth: a stranger's account is refused
  const connect = async (email) => {
    const start = await api('admin/connect', { admin: 'pw123', body: { email } });
    const u = new URL(start.data.url);
    assert.equal(u.searchParams.get('access_type'), 'offline');
    assert.equal(u.searchParams.get('redirect_uri'), 'https://www.aibuilderscamp.ph/callwithjazmine/api/oauth/callback');
    const code = `code-${email}`;
    g.state.codes[code] = email;
    return api(`oauth/callback?code=${encodeURIComponent(code)}&state=${encodeURIComponent(u.searchParams.get('state'))}`);
  };
  r = await connect('stranger@example.com');
  assert.match(new URL(r.location).searchParams.get('error'), /not one of the booking calendars/);

  r = await connect('jazmine@gotoluna.com');
  assert.match(r.location, /connected=jazmine%40gotoluna.com/);
  r = await connect('hey@gotoluna.com');
  assert.match(r.location, /connected=hey%40gotoluna.com/);

  r = await api('config');
  assert.equal(r.data.ready, true);
  assert.deepEqual(r.data.methods.overseas.map((m) => m.id), ['meet', 'zoom', 'whatsapp']);

  // Busy time on hey@ removes slots
  r = await api('slots');
  assert.equal(r.status, 200);
  const slots = r.data.slots;
  assert.ok(slots.length > 10);
  const target = slots[4];
  g.state.busy['hey@gotoluna.com'] = [{ start: target, end: new Date(Date.parse(target) + 15 * 60000).toISOString() }];
  r = await api('slots');
  assert.ok(!r.data.slots.includes(target), 'busy slot on hey@ is hidden');
  assert.equal((await api('book', { body: { start: target, name: 'Ana', email: 'ana@example.com', region: 'overseas', method: 'meet' } })).status, 409);
  g.state.busy = {};

  // Validation
  r = await api('book', { body: { start: target, name: 'A', email: 'bad', region: 'overseas', method: 'meet' } });
  assert.equal(r.status, 400);
  assert.ok(r.data.fields.name && r.data.fields.email);
  r = await api('book', { body: { start: target, name: 'Ana', email: 'ana@example.com', region: 'ph', method: 'meet' } });
  assert.equal(r.status, 400, 'PH guests cannot pick Meet by default');
  r = await api('book', { body: { start: target, name: 'Ana', email: 'ana@example.com', region: 'overseas', method: 'whatsapp', phone: '12' } });
  assert.equal(r.data.fields.phone !== undefined, true);
  r = await api('book', { body: { start: '2026-01-01T00:07:00Z', name: 'Ana', email: 'ana@example.com', region: 'overseas', method: 'meet' } });
  assert.equal(r.status, 409, 'a time outside the windows is refused');

  // Book a Meet call
  r = await api('book', { body: { start: target, name: 'Ana Cruz', email: 'Ana@Example.com', region: 'overseas', method: 'meet', topic: 'AI for my bakery', tz: 'America/New_York' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.match(r.data.meetLink, /^https:\/\/meet\.google\.com\//);
  const ev = g.state.events[0];
  assert.equal(ev.organizer, 'jazmine@gotoluna.com');
  assert.deepEqual(ev.attendees.map((a) => a.email).sort(), ['ana@example.com', 'hey@gotoluna.com', 'jazmine@gotoluna.com']);
  assert.match(ev.description, /AI for my bakery/);
  assert.equal(ev.extendedProperties.private.guestEmail, 'ana@example.com');
  assert.ok(g.state.calls.some((c) => c === 'POST /calendar/v3/calendars/primary/events'));

  // Slot now gone; same person can't book twice
  r = await api('slots');
  assert.ok(!r.data.slots.includes(target));
  r = await api('book', { body: { start: slots[8], name: 'Ana', email: 'ana@example.com', region: 'overseas', method: 'meet' } });
  assert.equal(r.status, 409);
  assert.equal(r.data.code, 'already_booked');

  // Someone else can't take the same slot
  r = await api('book', { body: { start: target, name: 'Ben', email: 'ben@example.com', region: 'overseas', method: 'zoom' } });
  assert.equal(r.status, 409);

  // WhatsApp and Messenger bookings carry the contact details
  r = await api('book', { body: { start: slots[8], name: 'Ben', email: 'ben@example.com', region: 'overseas', method: 'whatsapp', phone: '+1 (415) 555-0100' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.whatsappNumber, '+14155550100');
  assert.match(g.state.events[1].location, /WhatsApp call to \+14155550100/);
  r = await api('book', { body: { start: slots[9], name: 'Carla', email: 'carla@example.ph', region: 'ph', method: 'messenger', messenger: 'facebook.com/carla' } });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.messengerLink, 'https://m.me/jazmine');
  assert.match(g.state.events[2].description, /Messenger: facebook\.com\/carla/);

  // Daily cap
  await api('admin/settings', { admin: 'pw123', body: { windows: [{ start: '00:00', end: '23:45' }], minNoticeHours: 0, daysAhead: 3, maxPerDay: 1 } });
  r = await api('slots');
  const bookedDays = new Set(g.state.events.map((e) => time.ymd(time.zonedParts(Date.parse(e.start.dateTime), 'Asia/Manila'))));
  assert.ok(r.data.slots.every((s) => !bookedDays.has(time.ymd(time.zonedParts(Date.parse(s), 'Asia/Manila')))));

  // Admin sees upcoming calls
  r = await api('admin/status', { admin: 'pw123' });
  assert.equal(r.data.upcoming.length, 3);
  assert.deepEqual(r.data.calendars.map((c) => c.connected), [true, true]);

  // Honeypot
  r = await api('book', { body: { website: 'spam', start: slots[10] } });
  assert.equal(r.status, 200);
  assert.equal(g.state.events.length, 3);
});
