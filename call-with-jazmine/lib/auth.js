'use strict';
const crypto = require('crypto');

function secret() {
  return crypto.createHash('sha256')
    .update(`cwj|${process.env.GOOGLE_CLIENT_SECRET || ''}|${process.env.ADMIN_PASSWORD || ''}`)
    .digest();
}

function sha(s) {
  return crypto.createHash('sha256').update(String(s)).digest();
}

// Admin requests carry the password in the x-admin-key header (kept in the tab's sessionStorage).
function isAdmin(req) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) return false;
  const given = req.headers['x-admin-key'];
  if (!given) return false;
  return crypto.timingSafeEqual(sha(given), sha(pw));
}

function b64url(buf) {
  return Buffer.from(buf).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function signState(payload) {
  const body = b64url(JSON.stringify({ ...payload, exp: Date.now() + 15 * 60 * 1000, n: b64url(crypto.randomBytes(9)) }));
  const mac = b64url(crypto.createHmac('sha256', secret()).update(body).digest());
  return `${body}.${mac}`;
}

function verifyState(state) {
  const [body, mac] = String(state || '').split('.');
  if (!body || !mac) return null;
  const want = b64url(crypto.createHmac('sha256', secret()).update(body).digest());
  if (want.length !== mac.length || !crypto.timingSafeEqual(Buffer.from(want), Buffer.from(mac))) return null;
  try {
    const data = JSON.parse(Buffer.from(body.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!data.exp || data.exp < Date.now()) return null;
    return data;
  } catch (_) { return null; }
}

module.exports = { isAdmin, signState, verifyState };
