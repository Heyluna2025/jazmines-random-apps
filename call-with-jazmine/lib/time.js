'use strict';
// Time-zone math without dependencies. All instants are epoch milliseconds (UTC).

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;

const partsCache = new Map();
function formatter(tz) {
  if (!partsCache.has(tz)) {
    partsCache.set(tz, new Intl.DateTimeFormat('en-US', {
      timeZone: tz, hourCycle: 'h23',
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
    }));
  }
  return partsCache.get(tz);
}

// Wall-clock fields of an instant in a time zone.
function zonedParts(ms, tz) {
  const out = {};
  for (const p of formatter(tz).formatToParts(new Date(ms))) out[p.type] = p.value;
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(out.weekday);
  return {
    year: +out.year, month: +out.month, day: +out.day,
    hour: +out.hour, minute: +out.minute, second: +out.second, weekday: wd,
  };
}

// Offset (ms) of tz from UTC at an instant: local = utc + offset.
function tzOffset(ms, tz) {
  const p = zonedParts(ms, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(ms / 1000) * 1000;
}

// Instant for a wall-clock time in tz.
function zonedToUtc(year, month, day, hour, minute, tz) {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  let ms = guess - tzOffset(guess, tz);
  const off2 = tzOffset(ms, tz);
  ms = guess - off2;
  return ms;
}

function parseHHMM(s) {
  const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(String(s || '').trim());
  if (!m) return null;
  return { hour: +m[1], minute: +m[2] };
}

function ymd(p) {
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

// Candidate slot starts (ms) between `fromMs` and `fromMs + days`, using the
// weekly windows in settings. Does not look at calendars.
function candidateSlots(settings, nowMs) {
  const tz = settings.timezone;
  const slot = settings.slotMinutes * MIN;
  const earliest = nowMs + settings.minNoticeHours * 60 * MIN;
  const today = zonedParts(nowMs, tz);
  const out = [];
  for (let i = 0; i <= settings.daysAhead; i++) {
    // Walk calendar days in tz: noon UTC of the local date + i days avoids DST edge cases.
    const base = Date.UTC(today.year, today.month - 1, today.day + i, 12);
    const d = new Date(base);
    const y = d.getUTCFullYear(), mo = d.getUTCMonth() + 1, da = d.getUTCDate();
    const weekday = d.getUTCDay();
    if (!settings.days.includes(weekday)) continue;
    const dateKey = ymd({ year: y, month: mo, day: da });
    if ((settings.blockedDates || []).includes(dateKey)) continue;
    for (const w of settings.windows) {
      const a = parseHHMM(w.start), b = parseHHMM(w.end);
      if (!a || !b) continue;
      const startMs = zonedToUtc(y, mo, da, a.hour, a.minute, tz);
      let endMs = zonedToUtc(y, mo, da, b.hour, b.minute, tz);
      if (endMs <= startMs) continue;
      for (let t = startMs; t + slot <= endMs; t += slot) {
        if (t >= earliest) out.push(t);
      }
    }
  }
  return [...new Set(out)].sort((x, y) => x - y);
}

// Remove slots that overlap a busy interval (with buffer minutes on both sides).
function filterBusy(slots, busy, settings) {
  const slot = settings.slotMinutes * MIN;
  const buf = (settings.bufferMinutes || 0) * MIN;
  const intervals = busy
    .map((b) => [Date.parse(b.start) - buf, Date.parse(b.end) + buf])
    .filter(([s, e]) => Number.isFinite(s) && Number.isFinite(e));
  return slots.filter((t) => !intervals.some(([s, e]) => t < e && t + slot > s));
}

// Enforce a cap on bookings per local day (counts existing booked calls).
function applyDailyCap(slots, bookedStarts, settings) {
  const cap = settings.maxPerDay;
  if (!cap) return slots;
  const tz = settings.timezone;
  const counts = {};
  for (const s of bookedStarts) {
    const k = ymd(zonedParts(s, tz));
    counts[k] = (counts[k] || 0) + 1;
  }
  return slots.filter((t) => (counts[ymd(zonedParts(t, tz))] || 0) < cap);
}

module.exports = { MIN, DAY, zonedParts, tzOffset, zonedToUtc, parseHHMM, ymd, candidateSlots, filterBusy, applyDailyCap };
