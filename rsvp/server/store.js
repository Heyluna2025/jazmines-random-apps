'use strict';

// Where replies are kept. Upstash Redis when its credentials are present
// (Vercel injects them), otherwise memory mirrored to a JSON file.

const fs = require('fs');
const path = require('path');

const KEY = 'rsvp:replies';

class MemoryStore {
  constructor({ file } = {}) {
    this.kind = 'memory';
    this.file = file || null;
    this.map = new Map();
    if (this.file) {
      try {
        for (const [id, reply] of Object.entries(JSON.parse(fs.readFileSync(this.file, 'utf8')))) this.map.set(id, reply);
      } catch { /* first run */ }
    }
  }

  async all() { return [...this.map.values()]; }
  async get(id) { return this.map.get(id) || null; }

  async put(id, reply) {
    this.map.set(id, reply);
    if (!this.file) return;
    try {
      fs.mkdirSync(path.dirname(this.file), { recursive: true });
      fs.writeFileSync(this.file, JSON.stringify(Object.fromEntries(this.map), null, 2));
    } catch { /* read-only disk: keep serving from memory */ }
  }
}

class RedisStore {
  constructor({ url, token, fetchImpl = fetch }) {
    this.kind = 'redis';
    this.url = url.replace(/\/+$/, '');
    this.token = token;
    this.fetch = fetchImpl;
  }

  async cmd(...args) {
    const res = await this.fetch(this.url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok || body.error) throw new Error(`Redis ${args[0]} failed: ${body.error || res.status}`);
    return body.result;
  }

  async all() {
    const flat = (await this.cmd('HGETALL', KEY)) || [];
    const out = [];
    for (let i = 1; i < flat.length; i += 2) {
      try { out.push(JSON.parse(flat[i])); } catch { /* skip a bad row */ }
    }
    return out;
  }

  async get(id) {
    const raw = await this.cmd('HGET', KEY, id);
    try { return raw ? JSON.parse(raw) : null; } catch { return null; }
  }

  async put(id, reply) { await this.cmd('HSET', KEY, id, JSON.stringify(reply)); }
}

function createStore(env = process.env) {
  const url = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL;
  const token = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN;
  if (url && token) return new RedisStore({ url, token });
  const file = env.DATA_FILE || (env.VERCEL ? '/tmp/rsvp-replies.json' : path.join(__dirname, '..', 'data', 'replies.json'));
  return new MemoryStore({ file });
}

module.exports = { MemoryStore, RedisStore, createStore };
