'use strict';

// The whole backend as one (req, res) handler: it runs as a Vercel function
// (api/index.js) and behind a plain Node server (server/index.js).

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');
const MAX_REPLIES = 5000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon' };

class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const idFor = (email) => crypto.createHash('sha256').update(email).digest('hex').slice(0, 24);

function sameKey(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

// The instant replies close: the end of the rsvpBy day in the event's time zone.
function closesAt(event) {
  if (!event.rsvpBy) return null;
  const offset = (String(event.start).match(/(Z|[+-]\d\d:\d\d)$/) || ['Z'])[0];
  const t = Date.parse(`${event.rsvpBy}T23:59:59${offset}`);
  return Number.isNaN(t) ? null : t;
}

function tally(replies) {
  const t = { replies: replies.length, yes: 0, no: 0, guests: 0 };
  for (const r of replies) {
    if (r.attending) { t.yes += 1; t.guests += r.guests; } else t.no += 1;
  }
  return t;
}

function checkReply(input, event) {
  const name = clean(input.name, 80);
  const email = clean(input.email, 120).toLowerCase();
  if (name.length < 2) throw new HttpError(400, 'Please enter your name.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (typeof input.attending !== 'boolean') throw new HttpError(400, 'Please choose whether you are coming.');
  const max = Math.max(1, Number(event.maxPartySize) || 1);
  let guests = 0;
  if (input.attending) {
    guests = Number(input.guests);
    if (!Number.isInteger(guests) || guests < 1 || guests > max) throw new HttpError(400, `Party size must be between 1 and ${max}.`);
  }
  return { name, email, attending: input.attending, guests, note: clean(input.note, 400) };
}

function csv(replies) {
  // A leading quote stops spreadsheets from running a cell as a formula.
  const cell = (v) => {
    let s = String(v == null ? '' : v);
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const rows = [['Name', 'Email', 'Coming', 'Party size', 'Note', 'First replied', 'Last changed']];
  for (const r of replies) {
    rows.push([r.name, r.email, r.attending ? 'Yes' : 'No', r.guests, r.note, new Date(r.firstAt).toISOString(), new Date(r.at).toISOString()]);
  }
  return '\ufeff' + rows.map((row) => row.map(cell).join(',')).join('\r\n') + '\r\n';
}

function readJson(req) {
  if (req.body && typeof req.body === 'object') return Promise.resolve(req.body); // Vercel parsed it
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > 10000) { reject(new HttpError(413, 'That reply is too long.')); req.destroy(); } else chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch { reject(new HttpError(400, 'Could not read that reply.')); }
    });
    req.on('error', reject);
  });
}

function send(res, status, body, headers = {}) {
  const isText = typeof body === 'string' || Buffer.isBuffer(body);
  res.writeHead(status, { 'Content-Type': isText ? 'text/plain; charset=utf-8' : 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(isText ? body : JSON.stringify(body));
}

function sendFile(res, file) {
  fs.readFile(file, (err, data) => {
    if (err) return send(res, 404, 'Not found');
    send(res, 200, data, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  });
}

function createApp({ store, event, hostKey, now = Date.now }) {
  const closing = closesAt(event);
  const isClosed = () => closing !== null && now() > closing;

  async function publicEvent() {
    const t = tally(await store.all());
    const { capacity, ...shown } = event;
    return {
      event: shown,
      closed: isClosed(),
      full: capacity > 0 && t.guests >= capacity,
      going: event.showGuestCount ? t.guests : null,
    };
  }

  async function reply(req) {
    const input = await readJson(req);
    if (input.website) return { ok: true }; // a bot filled the hidden field
    if (isClosed()) throw new HttpError(403, 'Replies for this event are closed.');
    const r = checkReply(input, event);
    const id = idFor(r.email);
    const all = await store.all();
    const earlier = all.find((x) => x.id === id);
    if (!earlier && all.length >= MAX_REPLIES) throw new HttpError(503, 'The guest list is full. Please contact the host.');
    if (r.attending && event.capacity > 0) {
      const taken = tally(all.filter((x) => x.id !== id)).guests;
      const left = event.capacity - taken;
      if (r.guests > left) throw new HttpError(409, left > 0 ? `Only ${left} ${left === 1 ? 'seat is' : 'seats are'} left.` : 'Sorry, every seat is taken.');
    }
    const at = now();
    await store.put(id, { id, ...r, firstAt: earlier ? earlier.firstAt : at, at });
    return { ok: true, updated: Boolean(earlier), reply: { name: r.name, attending: r.attending, guests: r.guests } };
  }

  return async function handler(req, res) {
    try {
      const url = new URL(req.url, 'http://localhost');
      const p = url.pathname.replace(/\/+$/, '') || '/';

      if (p === '/api/event' && req.method === 'GET') return send(res, 200, await publicEvent());
      if (p === '/api/rsvp' && req.method === 'POST') return send(res, 200, await reply(req));

      const host = p.match(/^\/api\/host\/([^/]+)\/(list|csv)$/);
      if (host && req.method === 'GET') {
        if (!hostKey || !sameKey(decodeURIComponent(host[1]), hostKey)) throw new HttpError(404, 'Not found');
        const replies = (await store.all()).sort((a, b) => b.at - a.at);
        if (host[2] === 'csv') {
          return send(res, 200, csv(replies), { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="rsvp-list.csv"' });
        }
        return send(res, 200, { title: event.title, capacity: event.capacity || 0, totals: tally(replies), replies, storage: store.kind });
      }
      if (p.startsWith('/api/')) throw new HttpError(404, 'Not found');

      // Pages. On Vercel the CDN serves these; this is for local runs.
      if (req.method !== 'GET' && req.method !== 'HEAD') throw new HttpError(405, 'Method not allowed');
      if (p === '/') return sendFile(res, path.join(PUBLIC_DIR, 'index.html'));
      if (/^\/host\/[^/]+$/.test(p)) return sendFile(res, path.join(PUBLIC_DIR, 'host.html'));
      const file = path.normalize(path.join(PUBLIC_DIR, p));
      if (!file.startsWith(PUBLIC_DIR + path.sep)) throw new HttpError(404, 'Not found');
      return sendFile(res, file);
    } catch (err) {
      if (err instanceof HttpError) return send(res, err.status, { error: err.message });
      console.error(err);
      return send(res, 500, { error: 'Something went wrong on our side. Please try again in a minute.' });
    }
  };
}

module.exports = { createApp, closesAt, tally, csv, idFor };
