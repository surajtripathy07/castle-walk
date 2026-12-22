// Shared by the tests: a static server that can imitate a phone connection, a closed frame, and Chrome on the real GPU.
import http from 'node:http'; import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path'; import { chromium } from 'playwright-core';
const TYPE = { html: 'text/html', js: 'text/javascript', json: 'application/json', bin: 'application/octet-stream' };
export const NET = { none: null, '4g': { mbps: 9, rtt: 170 }, slow4g: { mbps: 1.6, rtt: 150 } };
export async function serve(roots, { net = null, cors = false, gzip = false } = {}) {
  const packed = new Map(); /* gzip: text files go out compressed, as the website sends them */
  const st = { net, bytes: 0, reqs: [], inflight: 0 }; let free = 0;
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]);
    if (u === '/frame') { const src = new URL(q.url, 'http://x').searchParams.get('src'); r.writeHead(200, { 'content-type': 'text/html' }); return r.end(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><link rel=icon href="data:,"><body style="margin:0;background:#000"><iframe sandbox="allow-scripts" src="${src}" style="border:0;display:block;width:100vw;height:100vh"></iframe>`); }
    const m = u.match(/^\/([^/]+)\/(.*)$/), f = m && roots[m[1]] && path.join(roots[m[1]], m[2] || 'index.html'); if (!f || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
    let d = fs.readFileSync(f); const h = { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream', 'cache-control': 'max-age=3600', 'content-security-policy': "default-src 'none'; script-src 'self' 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'self'; worker-src blob: 'self'; frame-src 'self'" };
    if (cors) h['access-control-allow-origin'] = '*'; if (gzip && /\.(js|html|json)$/.test(f) && /gzip/.test(q.headers['accept-encoding'] || '')) { if (!packed.has(f)) packed.set(f, zlib.gzipSync(d, { level: 9 })); d = packed.get(f); h['content-encoding'] = 'gzip'; } st.bytes += d.length; st.reqs.push([Date.now(), u, d.length]);
    if (!st.net) { r.writeHead(200, h); return r.end(d); }
    // One shared pipe: every byte queues behind the bytes asked for before it, as on a radio link.
    const rate = st.net.mbps * 125, STEP = 16384; setTimeout(() => { r.writeHead(200, h); let o = 0; const send = () => { if (r.destroyed) return; const n = Math.min(STEP, d.length - o), now = performance.now(); free = Math.max(free, now) + n / rate; o += n; const part = d.subarray(o - n, o); setTimeout(() => { if (r.destroyed) return; r.write(part); o < d.length ? send() : r.end(); }, free - now); }; send(); }, st.net.rtt); });
  await new Promise(r => srv.listen(0, '127.0.0.1', r)); return { st, base: `http://127.0.0.1:${srv.address().port}`, close: () => { srv.closeAllConnections(); srv.close(); } };
}
export const DESK = { viewport: { width: 1440, height: 900 } }, PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true };
// Chrome 159 shrinks a phone-emulated frame that lives in its own process to a third of its width, so the frame is kept in the page's process.
export const launch = () => chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--js-flags=--expose-gc', '--disable-site-isolation-trials'] });
export async function open(br, sv, src, size, { cpu = 1 } = {}) {
  if (size.isMobile) src += (src.includes('#') ? ',' : '#') + 'dpr3'; /* a frame in its own process is not told the emulated pixel ratio */ const c = await br.newContext(size), p = await c.newPage(), bad = []; p.on('console', m => /error|warning/.test(m.type()) && bad.push(m.text().slice(0, 300))); p.on('pageerror', e => bad.push('PAGEERROR ' + e.message + (e.stack || '').slice(0, 400))); p.on('request', r => /^(http:\/\/127|data:|blob:)/.test(r.url()) || bad.push('EXTERNAL ' + r.url()));
  await p.goto(`${sv.base}/frame?src=${encodeURIComponent(src)}`); const f = p.frames().find(x => x !== p.mainFrame()); let s; try { s = await c.newCDPSession(f); } catch { s = await c.newCDPSession(p); } if (cpu > 1) await s.send('Emulation.setCPUThrottlingRate', { rate: cpu }); return { c, p, f, s, bad };
}
export const heap = async (s) => { await s.send('HeapProfiler.enable'); for (let i = 0; i < 3; i++) await s.send('HeapProfiler.collectGarbage'); const h = await s.send('Runtime.getHeapUsage'); return { js: +(h.usedSize / 1e6).toFixed(1), buffers: +((h.backingStorageSize || 0) / 1e6).toFixed(1), embedder: +((h.embedderHeapUsedSize || 0) / 1e6).toFixed(1) }; };
export const until = async (f, expr, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await f.evaluate(`!!(${expr})`)) return true; await new Promise(r => setTimeout(r, 100)); } throw new Error('timeout: ' + expr); };
