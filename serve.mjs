// npm start: serves site/ to this computer. npm start -- --phone: also to other devices on the same network, so a phone can open it.
import http from 'node:http'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const root = path.join(import.meta.dirname, 'site'), phone = process.argv.includes('--phone'), port = +process.env.PORT || 8080;
const TYPE = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  let url; try { url = decodeURIComponent(req.url.split('?')[0]); } catch { res.writeHead(400); return res.end(); }
  let file = path.join(root, url);
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403); return res.end(); }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!url.endsWith('/')) { res.writeHead(302, { location: path.basename(url) + '/' }); return res.end(); }
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPE[path.extname(file)] || 'text/plain; charset=utf-8' }); fs.createReadStream(file).pipe(res);
});
server.on('error', (e) => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is busy. Try: PORT=8090 npm start` : e.message); process.exit(1); });
server.listen(port, phone ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`http://localhost:${port}`);
  if (phone) for (const a of Object.values(os.networkInterfaces()).flat()) if (a.family === 'IPv4' && !a.internal) console.log(`On a phone on the same Wi-Fi: http://${a.address}:${port}`);
});
