'use strict';

// Vercel entry point: one function serves every /api route (see vercel.json).
// Pages come straight from public/ through the CDN.

const { createApp } = require('../server/app');
const { createStore } = require('../server/store');
const { hostKey } = require('../server/config');
const event = require('../event');

module.exports = createApp({ store: createStore(), event, hostKey });
