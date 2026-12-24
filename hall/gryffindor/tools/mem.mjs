// node tools/mem.mjs <roomDir> [readyExpr] [poseJS] [page]: (page: index.html by default, or boys.html, girls.html)
// GPU bytes a room asks WebGL to hold, alone, at the S22 Ultra's shape (384x824 CSS, phone path).
// Counted by wrapping the allocating calls (tools/gltrack.js, the castle's own counter), so the figure is comparable with the castle's 239 MB line.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright-core';
const [dir, ready = 'window.ROOM_READY', pose = '', page = ''] = process.argv.slice(2);
const T = { html: 'text/html', js: 'text/javascript' }, srv = http.createServer((q, r) => { const f = path.join(dir, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': T[f.split('.').pop()] || 'application/octet-stream' }); r.end(d || ''); }); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const track = fs.readFileSync(path.join(import.meta.dirname, 'gltrack.js'), 'utf8').replace('export function', 'function');
const br = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await br.newContext({ viewport: { width: 384, height: 824 }, deviceScaleFactor: 3.75, hasTouch: true, isMobile: true }), p = await ctx.newPage();
await p.addInitScript(`${track}\nconst _gc = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, o) { const g = _gc.call(this, k, o); if (g && /webgl2/.test(k) && !g.__t) { g.__t = trackGL(g); window.__MEM = g.__t; } return g; };`);
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await p.goto(`http://127.0.0.1:${srv.address().port}/${page}?shot`); await p.waitForFunction(ready, null, { timeout: 120000 });
if (pose) await p.evaluate(pose); await p.waitForTimeout(1500);
console.log(JSON.stringify({ dir, page: page || 'index.html', mb: await p.evaluate(() => window.__MEM.mb), top: await p.evaluate(() => window.__MEM.list), errs: errs.slice(0, 5) }, null, 1));
await br.close(); srv.close();
