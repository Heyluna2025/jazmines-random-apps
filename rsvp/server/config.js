'use strict';

// HOST_KEY is the secret part of the host page address, /host/<HOST_KEY>.
// Local runs fall back to "local"; a deployment without one has no host page.
const hostKey = process.env.HOST_KEY || (process.env.VERCEL ? '' : 'local');

module.exports = { hostKey };
