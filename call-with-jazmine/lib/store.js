'use strict';
// Tiny JSON store. On Vercel it uses a *private* Vercel Blob store (BLOB_READ_WRITE_TOKEN);
// locally and in tests it keeps data in memory.

const PREFIX = 'callwithjazmine/';
const memory = new Map();

function useBlob() {
  return !!process.env.BLOB_READ_WRITE_TOKEN;
}

async function readJSON(key) {
  if (!useBlob()) return memory.has(key) ? JSON.parse(memory.get(key)) : null;
  const { get } = require('@vercel/blob');
  let res;
  try {
    res = await get(PREFIX + key, { access: 'private', useCache: false });
  } catch (err) {
    if (/not.?found/i.test(String(err && (err.name + err.message)))) return null;
    throw err;
  }
  if (!res || res.statusCode !== 200) return null;
  const text = await new Response(res.stream).text();
  return JSON.parse(text);
}

async function writeJSON(key, value) {
  const body = JSON.stringify(value);
  if (!useBlob()) { memory.set(key, body); return; }
  const { put } = require('@vercel/blob');
  await put(PREFIX + key, body, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  });
}

async function remove(key) {
  if (!useBlob()) { memory.delete(key); return; }
  const { del } = require('@vercel/blob');
  try { await del(PREFIX + key); } catch (_) { /* already gone */ }
}

function _resetMemory() { memory.clear(); }

module.exports = { readJSON, writeJSON, remove, useBlob, _resetMemory };
