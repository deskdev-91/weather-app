// 仅用于本地预览/自检的静态服务器：node serve.js [dir] [port]
const http = require('http');
const fs = require('fs');
const path = require('path');

const dir = path.resolve(process.argv[2] || '.');
const port = Number(process.argv[3] || 4174);
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]);
  if (p === '/') p = '/index.html';
  // 预览时模拟桌面宿主的 /cn-api 代理（中国天气网）
  if (p === '/cn-api') {
    const code = (new URL(req.url, 'http://127.0.0.1').searchParams.get('code') || '').trim();
    if (!/^\d{6,12}$/.test(code)) { res.writeHead(400); res.end('bad code'); return; }
    fetch('http://t.weather.itboy.net/api/weather/city/' + code)
      .then(r => r.text())
      .then(t => { res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(t); })
      .catch(() => { res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' }); res.end('{"status":"502"}'); });
    return;
  }
  const file = path.join(dir, p);
  if (!file.startsWith(dir)) { res.writeHead(403); res.end(); return; }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(buf);
  });
}).listen(port, '127.0.0.1', () => console.log('serving ' + dir + ' on ' + port));
