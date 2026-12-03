'use strict';
// Google OAuth + Calendar REST calls (no SDK). Endpoints are overridable for tests.

const store = require('./store');
const { emails } = require('./settings');

const OAUTH = () => process.env.GOOGLE_OAUTH_BASE || 'https://oauth2.googleapis.com';
const ACCOUNTS = () => process.env.GOOGLE_ACCOUNTS_BASE || 'https://accounts.google.com';
const API = () => process.env.GOOGLE_API_BASE || 'https://www.googleapis.com';

const SCOPES = [
  'openid',
  'email',
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.freebusy',
];

function publicUrl() {
  return (process.env.PUBLIC_URL || 'https://www.aibuilderscamp.ph').replace(/\/+$/, '');
}
function redirectUri() {
  return `${publicUrl()}/callwithjazmine/api/oauth/callback`;
}
function configured() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function authUrl(state, loginHint) {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(),
    response_type: 'code',
    scope: SCOPES.join(' '),
    access_type: 'offline',
    prompt: 'consent select_account',
    include_granted_scopes: 'true',
    state,
  });
  if (loginHint) q.set('login_hint', loginHint);
  return `${ACCOUNTS()}/o/oauth2/v2/auth?${q}`;
}

async function postForm(url, params) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(params),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(`Google token error: ${data.error || res.status} ${data.error_description || ''}`.trim());
    err.code = data.error;
    throw err;
  }
  return data;
}

function decodeJwtPayload(jwt) {
  const part = String(jwt || '').split('.')[1] || '';
  return JSON.parse(Buffer.from(part.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
}

// Exchange an auth code. The id_token comes straight from Google's token endpoint over TLS,
// so its claims can be trusted without verifying the signature.
async function exchangeCode(code) {
  const data = await postForm(`${OAUTH()}/token`, {
    code,
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
    redirect_uri: redirectUri(),
    grant_type: 'authorization_code',
  });
  const claims = data.id_token ? decodeJwtPayload(data.id_token) : {};
  return {
    email: String(claims.email || '').toLowerCase(),
    emailVerified: claims.email_verified !== false,
    refreshToken: data.refresh_token || null,
    accessToken: data.access_token,
    expiresIn: data.expires_in,
    scope: data.scope || '',
  };
}

// ---- connected accounts ----
async function getAccounts() {
  return (await store.readJSON('accounts.json')) || {};
}
async function saveAccount(email, info) {
  const all = await getAccounts();
  all[email] = { ...info, connectedAt: new Date().toISOString() };
  await store.writeJSON('accounts.json', all);
  tokenCache.delete(email);
}
async function removeAccount(email) {
  const all = await getAccounts();
  delete all[email];
  await store.writeJSON('accounts.json', all);
  tokenCache.delete(email);
}

const tokenCache = new Map();
async function accessToken(email, accounts) {
  const hit = tokenCache.get(email);
  if (hit && hit.exp > Date.now() + 60000) return hit.token;
  const acct = (accounts || await getAccounts())[email];
  if (!acct || !acct.refreshToken) throw new Error(`${email} is not connected`);
  const data = await postForm(`${OAUTH()}/token`, {
    client_id: process.env.GOOGLE_CLIENT_ID,
    client_secret: process.env.GOOGLE_CLIENT_SECRET,
    refresh_token: acct.refreshToken,
    grant_type: 'refresh_token',
  });
  tokenCache.set(email, { token: data.access_token, exp: Date.now() + (data.expires_in || 3600) * 1000 });
  return data.access_token;
}

async function api(email, method, path, body, accounts) {
  const token = await accessToken(email, accounts);
  const res = await fetch(`${API()}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = (data.error && (data.error.message || data.error)) || res.status;
    const err = new Error(`Google Calendar error (${res.status}): ${msg}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Which connected account owns the events: the first CALENDAR_EMAILS entry that is connected.
function organizer(accounts) {
  return emails().find((e) => accounts[e]) || null;
}

// Busy intervals across every calendar in CALENDAR_EMAILS.
// A connected account is checked with its own token; an unconnected one is checked
// through the organizer's token (works when the calendar shares free/busy, e.g. same Workspace).
async function freeBusy(timeMinMs, timeMaxMs, accounts) {
  accounts = accounts || await getAccounts();
  const org = organizer(accounts);
  if (!org) throw Object.assign(new Error('No calendar connected yet'), { code: 'not_connected' });
  const groups = new Map(); // token owner -> calendar ids
  for (const e of emails()) {
    const owner = accounts[e] ? e : org;
    const id = accounts[e] ? 'primary' : e;
    if (!groups.has(owner)) groups.set(owner, []);
    groups.get(owner).push({ id, label: e });
  }
  const busy = [];
  const problems = [];
  await Promise.all([...groups].map(async ([owner, items]) => {
    const data = await api(owner, 'POST', '/calendar/v3/freeBusy', {
      timeMin: new Date(timeMinMs).toISOString(),
      timeMax: new Date(timeMaxMs).toISOString(),
      timeZone: 'UTC',
      items: items.map((i) => ({ id: i.id })),
    }, accounts);
    for (const i of items) {
      const cal = (data.calendars || {})[i.id] || {};
      if (cal.errors && cal.errors.length) problems.push({ calendar: i.label, reason: cal.errors.map((x) => x.reason).join(', ') });
      for (const b of cal.busy || []) busy.push(b);
    }
  }));
  return { busy, problems, organizer: org };
}

async function createEvent(owner, event, { meet } = {}, accounts) {
  const q = new URLSearchParams({ sendUpdates: 'all' });
  if (meet) q.set('conferenceDataVersion', '1');
  return api(owner, 'POST', `/calendar/v3/calendars/primary/events?${q}`, event, accounts);
}

async function deleteEvent(owner, eventId, accounts) {
  const token = await accessToken(owner, accounts);
  await fetch(`${API()}/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}?sendUpdates=none`, {
    method: 'DELETE', headers: { authorization: `Bearer ${token}` },
  });
}

async function listBookings(owner, timeMinMs, timeMaxMs, extra, accounts) {
  const q = new URLSearchParams({
    timeMin: new Date(timeMinMs).toISOString(),
    timeMax: new Date(timeMaxMs).toISOString(),
    singleEvents: 'true',
    orderBy: 'startTime',
    maxResults: '250',
    privateExtendedProperty: 'cwj=1',
  });
  if (extra) q.append('privateExtendedProperty', extra);
  const data = await api(owner, 'GET', `/calendar/v3/calendars/primary/events?${q}`, null, accounts);
  return (data.items || []).filter((e) => e.status !== 'cancelled');
}

module.exports = {
  SCOPES, configured, redirectUri, publicUrl, authUrl, exchangeCode,
  getAccounts, saveAccount, removeAccount, organizer, freeBusy, createEvent, deleteEvent, listBookings,
  _tokenCache: tokenCache,
};
