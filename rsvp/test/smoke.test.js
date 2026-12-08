'use strict';

const test = require('node:test');
const assert = require('node:assert');
const http = require('http');
const { createApp } = require('../server/app');
const { MemoryStore, RedisStore } = require('../server/store');

const EVENT = {
  title: 'Test Night', start: '2027-01-16T18:00:00+08:00', end: '2027-01-16T21:00:00+08:00', timeZone: 'Asia/Manila',
  rsvpBy: '2027-01-09', maxPartySize: 4, capacity: 5, showGuestCount: true,
};
const BEFORE = Date.parse('2027-01-01T00:00:00Z');

async function serve(options = {}) {
  const clock = { t: BEFORE };
  const store = options.store || new MemoryStore();
  const app = createApp({ store, event: { ...EVENT, ...options.event }, hostKey: 'secret', now: () => clock.t });
  const server = http.createServer(app);
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = async (path, body) => {
    const res = await fetch(base + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined);
    const text = await res.text();
    let json = null;
    try { json = JSON.parse(text); } catch { /* not json */ }
    return { status: res.status, json, text, headers: res.headers };
  };
  return { call, clock, store, close: () => server.close() };
}

const yes = (extra = {}) => ({ name: 'Ana Cruz', email: 'ana@example.com', attending: true, guests: 2, note: 'No peanuts', ...extra });

test('a guest replies, changes the reply, and the host sees one row', async () => {
  const s = await serve();
  try {
    assert.equal((await s.call('/api/rsvp', yes())).status, 200);
    let ev = (await s.call('/api/event')).json;
    assert.equal(ev.going, 2);
    assert.equal(ev.event.capacity, undefined, 'capacity stays private');

    const again = await s.call('/api/rsvp', yes({ email: 'ANA@example.com', guests: 3 }));
    assert.equal(again.json.updated, true);
    const list = (await s.call('/api/host/secret/list')).json;
    assert.equal(list.replies.length, 1);
    assert.deepEqual(list.totals, { replies: 1, yes: 1, no: 0, guests: 3 });

    await s.call('/api/rsvp', yes({ attending: false }));
    assert.equal((await s.call('/api/event')).json.going, 0);
  } finally { s.close(); }
});

test('bad input is refused with a readable message', async () => {
  const s = await serve();
  try {
    assert.equal((await s.call('/api/rsvp', yes({ name: '' }))).status, 400);
    assert.equal((await s.call('/api/rsvp', yes({ email: 'nope' }))).status, 400);
    assert.equal((await s.call('/api/rsvp', yes({ attending: 'yes' }))).status, 400);
    const big = await s.call('/api/rsvp', yes({ guests: 9 }));
    assert.equal(big.status, 400);
    assert.match(big.json.error, /between 1 and 4/);
  } finally { s.close(); }
});

test('capacity is enforced, and a guest can still shrink their own party', async () => {
  const s = await serve();
  try {
    assert.equal((await s.call('/api/rsvp', yes({ guests: 4 }))).status, 200);
    const over = await s.call('/api/rsvp', yes({ email: 'ben@example.com', guests: 2 }));
    assert.equal(over.status, 409);
    assert.match(over.json.error, /Only 1 seat is left/);
    assert.equal((await s.call('/api/rsvp', yes({ email: 'ben@example.com', guests: 1 }))).status, 200);
    assert.equal((await s.call('/api/event')).json.full, true);
    assert.equal((await s.call('/api/rsvp', yes({ guests: 2 }))).status, 200);
    assert.equal((await s.call('/api/rsvp', yes({ email: 'cy@example.com', attending: false }))).status, 200);
  } finally { s.close(); }
});

test('replies close at the end of the deadline day in the event time zone', async () => {
  const s = await serve();
  try {
    s.clock.t = Date.parse('2027-01-09T23:00:00+08:00');
    assert.equal((await s.call('/api/rsvp', yes())).status, 200);
    s.clock.t = Date.parse('2027-01-10T00:00:30+08:00');
    assert.equal((await s.call('/api/rsvp', yes())).status, 403);
    assert.equal((await s.call('/api/event')).json.closed, true);
  } finally { s.close(); }
});

test('the host list needs the key, and the CSV is safe to open in a spreadsheet', async () => {
  const s = await serve();
  try {
    await s.call('/api/rsvp', yes({ name: '=HYPERLINK("x")', note: 'He said "hi", twice' }));
    assert.equal((await s.call('/api/host/wrong/list')).status, 404);
    assert.equal((await s.call('/api/host/wrong/csv')).status, 404);
    const file = await s.call('/api/host/secret/csv');
    assert.equal(file.status, 200);
    assert.match(file.headers.get('content-type'), /text\/csv/);
    assert.match(file.text, /"'=HYPERLINK\(""x""\)"/);
    assert.match(file.text, /"He said ""hi"", twice"/);
  } finally { s.close(); }
});

test('a bot that fills the hidden field is ignored', async () => {
  const s = await serve();
  try {
    assert.equal((await s.call('/api/rsvp', yes({ website: 'http://spam' }))).status, 200);
    assert.equal((await s.call('/api/host/secret/list')).json.replies.length, 0);
  } finally { s.close(); }
});

test('pages are served and paths cannot escape public/', async () => {
  const s = await serve();
  try {
    assert.match((await s.call('/')).text, /Will you be there/);
    assert.match((await s.call('/host/anything')).text, /Guest list/);
    assert.equal((await s.call('/..%2Fevent.js')).status, 404);
    assert.equal((await s.call('/api/nope')).status, 404);
  } finally { s.close(); }
});

test('the Redis store speaks the Upstash REST protocol', async () => {
  const hash = new Map();
  const fake = http.createServer((req, res) => {
    let raw = '';
    req.on('data', (c) => { raw += c; });
    req.on('end', () => {
      if (req.headers.authorization !== 'Bearer tok') { res.writeHead(401); return res.end('{"error":"unauthorized"}'); }
      const [cmd, , field, value] = JSON.parse(raw);
      let result = null;
      if (cmd === 'HSET') { hash.set(field, value); result = 1; }
      if (cmd === 'HGET') result = hash.get(field) || null;
      if (cmd === 'HGETALL') result = [...hash].flat();
      res.end(JSON.stringify({ result }));
    });
  });
  await new Promise((r) => fake.listen(0, r));
  const store = new RedisStore({ url: `http://127.0.0.1:${fake.address().port}/`, token: 'tok' });
  const s = await serve({ store });
  try {
    await s.call('/api/rsvp', yes());
    await s.call('/api/rsvp', yes({ email: 'ben@example.com', attending: false }));
    const list = (await s.call('/api/host/secret/list')).json;
    assert.equal(list.storage, 'redis');
    assert.deepEqual(list.totals, { replies: 2, yes: 1, no: 1, guests: 2 });
    await assert.rejects(new RedisStore({ url: `http://127.0.0.1:${fake.address().port}`, token: 'bad' }).all());
  } finally { s.close(); fake.close(); }
});
