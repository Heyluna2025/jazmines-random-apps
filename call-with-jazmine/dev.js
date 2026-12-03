'use strict';
// Local preview: node dev.js  →  http://localhost:3000/callwithjazmine
// Serves the static page and the API the same way vercel.json does.
const http = require('http');
const fs = require('fs');
const path = require('path');
const handler = require('./api/index');

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url, 'http://x');
    let p = url.pathname;
    if (p === '/' || p === '/callwithjazmine/') { res.writeHead(302, { location: '/callwithjazmine' }); return res.end(); }
    if (p.startsWith('/callwithjazmine/api/')) return handler(req, res);
    if (p === '/callwithjazmine') p = '/callwithjazmine/index.html';
    if (p === '/callwithjazmine/admin') p = '/callwithjazmine/admin.html';
    const file = path.join(__dirname, path.normalize(p).replace(/^(\.\.[/\\])+/, ''));
    if (!file.startsWith(path.join(__dirname, 'callwithjazmine')) || !fs.existsSync(file)) { res.statusCode = 404; return res.end('Not found'); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
}

if (require.main === module) {
  const port = +process.env.PORT || 3000;
  createServer().listen(port, () => console.log(`http://localhost:${port}/callwithjazmine`));
}
module.exports = { createServer };
