'use strict';
const store = require('./store');
const { parseHHMM } = require('./time');

const METHODS = {
  meet: 'Google Meet',
  zoom: 'Zoom',
  whatsapp: 'WhatsApp call',
  messenger: 'Messenger call',
};

const DEFAULTS = {
  timezone: 'Asia/Manila',
  // Every day, one window. Up to 3 windows a day; 15-minute slots inside them.
  days: [0, 1, 2, 3, 4, 5, 6],
  windows: [{ start: '19:00', end: '20:00' }],
  slotMinutes: 15,
  bufferMinutes: 0,
  minNoticeHours: 3,
  daysAhead: 14,
  maxPerDay: 0, // 0 = no cap beyond the window itself
  blockedDates: [],
  methodsPH: ['messenger'],
  methodsOverseas: ['meet', 'zoom', 'whatsapp'],
  zoomLink: '',
  messengerLink: '',
  whatsappNumber: '',
  headline: 'Book a 15-minute call with Jazmine',
  intro: 'Pick a time that works for you. I open a short window every day for quick calls with builders, students and partners.',
};

function emails() {
  return (process.env.CALENDAR_EMAILS || 'jazmine@gotoluna.com,hey@gotoluna.com')
    .split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
}

function cleanList(list, allowed) {
  return [...new Set((Array.isArray(list) ? list : []).filter((m) => allowed.includes(m)))];
}

function validTz(tz) {
  if (typeof tz !== 'string' || !tz) return false;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (_) { return false; }
}

function sanitize(input) {
  const s = { ...DEFAULTS, ...(input || {}) };
  const out = { ...DEFAULTS };
  if (typeof s.timezone === 'string' && validTz(s.timezone)) out.timezone = s.timezone;
  const days = (Array.isArray(s.days) ? s.days : []).map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  out.days = [...new Set(days)].sort();
  out.windows = (Array.isArray(s.windows) ? s.windows : [])
    .map((w) => ({ start: String(w && w.start || ''), end: String(w && w.end || '') }))
    .filter((w) => { const a = parseHHMM(w.start), b = parseHHMM(w.end); return a && b && (b.hour * 60 + b.minute) > (a.hour * 60 + a.minute); })
    .slice(0, 3);
  const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d; };
  out.slotMinutes = [10, 15, 20, 30, 45, 60].includes(Number(s.slotMinutes)) ? Number(s.slotMinutes) : 15;
  out.bufferMinutes = int(s.bufferMinutes, 0, 60, 0);
  out.minNoticeHours = int(s.minNoticeHours, 0, 168, DEFAULTS.minNoticeHours);
  out.daysAhead = int(s.daysAhead, 1, 60, DEFAULTS.daysAhead);
  out.maxPerDay = int(s.maxPerDay, 0, 50, 0);
  out.blockedDates = (Array.isArray(s.blockedDates) ? s.blockedDates : [])
    .map(String).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 200);
  const keys = Object.keys(METHODS);
  out.methodsPH = cleanList(s.methodsPH, keys);
  out.methodsOverseas = cleanList(s.methodsOverseas, keys);
  const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  out.zoomLink = /^https:\/\/([a-z0-9-]+\.)*zoom\.us\//i.test(str(s.zoomLink, 500)) ? str(s.zoomLink, 500) : '';
  out.messengerLink = /^https:\/\/(m\.me|(www\.)?facebook\.com|(www\.)?messenger\.com)\//i.test(str(s.messengerLink, 300)) ? str(s.messengerLink, 300) : '';
  out.whatsappNumber = str(s.whatsappNumber, 30).replace(/[^\d+]/g, '');
  out.headline = str(s.headline, 120) || DEFAULTS.headline;
  out.intro = str(s.intro, 600);
  return out;
}

async function load() {
  return sanitize(await store.readJSON('settings.json'));
}

async function save(input) {
  const clean = sanitize(input);
  await store.writeJSON('settings.json', clean);
  return clean;
}

// Methods actually offered: Zoom needs a link configured.
function offered(settings, region) {
  const list = region === 'ph' ? settings.methodsPH : settings.methodsOverseas;
  return list.filter((m) => m !== 'zoom' || settings.zoomLink);
}

module.exports = { METHODS, DEFAULTS, sanitize, load, save, emails, offered };
