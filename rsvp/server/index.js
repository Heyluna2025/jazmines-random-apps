'use strict';

const http = require('http');
const { createApp } = require('./app');
const { createStore } = require('./store');
const { hostKey } = require('./config');
const event = require('../event');

const port = Number(process.env.PORT) || 3000;
const store = createStore();
http.createServer(createApp({ store, event, hostKey })).listen(port, () => {
  console.log(`RSVP page   http://localhost:${port}/`);
  console.log(`Host page   http://localhost:${port}/host/${hostKey}`);
  console.log(`Storage     ${store.kind}`);
});
