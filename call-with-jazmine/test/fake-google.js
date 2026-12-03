'use strict';
// A small stand-in for Google's OAuth and Calendar APIs, enough for the tests and local preview.
const http = require('http');

function fakeJwt(claims) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  return `${b({ alg: 'none' })}.${b(claims)}.sig`;
}

function startFakeGoogle() {
  const state = {
    events: [],           // events on the organizer's primary calendar
    busy: {},             // email -> [{start,end}] extra busy blocks
    codes: {},            // auth code -> email
    tokens: {},           // access token -> email
    calls: [],
  };
  let seq = 0;
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('utf8');
    const json = (code, data) => { res.writeHead(code, { 'content-type': 'application/json' }); res.end(JSON.stringify(data)); };
    state.calls.push(`${req.method} ${url.pathname}`);

    if (url.pathname === '/token') {
      const p = new URLSearchParams(raw);
      if (p.get('grant_type') === 'authorization_code') {
        const email = state.codes[p.get('code')];
        if (!email) return json(400, { error: 'invalid_grant' });
        return json(200, {
          access_token: `at-${email}`, refresh_token: `rt-${email}`, expires_in: 3600,
          scope: 'openid email https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.freebusy',
          id_token: fakeJwt({ email, email_verified: true }),
        });
      }
      if (p.get('grant_type') === 'refresh_token') {
        const email = String(p.get('refresh_token')).replace(/^rt-/, '');
        state.tokens[`at-${email}`] = email;
        return json(200, { access_token: `at-${email}`, expires_in: 3600 });
      }
      return json(400, { error: 'unsupported_grant_type' });
    }

    const auth = String(req.headers.authorization || '').replace(/^Bearer /, '');
    const who = auth.replace(/^at-/, '');
    if (!auth) return json(401, { error: { message: 'no auth' } });

    if (url.pathname === '/calendar/v3/freeBusy' && req.method === 'POST') {
      const body = JSON.parse(raw);
      const calendars = {};
      for (const item of body.items) {
        const email = item.id === 'primary' ? who : item.id;
        const busy = [...(state.busy[email] || [])];
        // The organizer's own events (and invites to the others) are busy too.
        for (const e of state.events) {
          if (e.organizer === email || e.attendees.some((a) => a.email === email)) busy.push({ start: e.start.dateTime, end: e.end.dateTime });
        }
        calendars[item.id] = { busy };
      }
      return json(200, { calendars });
    }

    const evPath = '/calendar/v3/calendars/primary/events';
    if (url.pathname === evPath && req.method === 'POST') {
      const body = JSON.parse(raw);
      const ev = {
        ...body, id: `ev${++seq}`, status: 'confirmed', organizer: who, created: new Date(Date.now() + seq).toISOString(),
        htmlLink: `https://calendar.google.com/event?eid=ev${seq}`,
      };
      if (url.searchParams.get('conferenceDataVersion') === '1' && body.conferenceData) {
        ev.hangoutLink = `https://meet.google.com/abc-defg-${seq}`;
      }
      state.events.push(ev);
      return json(200, ev);
    }
    if (url.pathname === evPath && req.method === 'GET') {
      const min = Date.parse(url.searchParams.get('timeMin'));
      const max = Date.parse(url.searchParams.get('timeMax'));
      const props = url.searchParams.getAll('privateExtendedProperty').map((s) => s.split('='));
      const items = state.events
        .filter((e) => e.organizer === who)
        .filter((e) => Date.parse(e.end.dateTime) > min && Date.parse(e.start.dateTime) < max)
        .filter((e) => props.every(([k, v]) => (e.extendedProperties?.private || {})[k] === v))
        .sort((a, b) => Date.parse(a.start.dateTime) - Date.parse(b.start.dateTime));
      return json(200, { items });
    }
    if (url.pathname.startsWith(evPath + '/') && req.method === 'DELETE') {
      const id = decodeURIComponent(url.pathname.slice(evPath.length + 1));
      state.events = state.events.filter((e) => e.id !== id);
      res.writeHead(204); return res.end();
    }
    json(404, { error: { message: 'not found' } });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => {
    const base = `http://127.0.0.1:${server.address().port}`;
    resolve({ server, base, state });
  }));
}

module.exports = { startFakeGoogle };
