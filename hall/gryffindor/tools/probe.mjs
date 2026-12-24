// node tools/probe.mjs <roomDir> "<js returning a value>": evaluates in the loaded room and prints it.
import http from 'node:http'; import fs from 'node:fs'; import { chromium } from 'playwright-core';
const [dir, js] = process.argv.slice(2), srv = http.createServer((q, r) => { const f = dir + decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': f.endsWith('.js') ? 'text/javascript' : 'text/html' }); r.end(d || ''); }); }); await new Promise(r => srv.listen(0, '127.0.0.1', r));
const br = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal'] }), p = await br.newPage(); await p.goto(`http://127.0.0.1:${srv.address().port}/?shot`); await p.waitForFunction('window.ROOM_READY', null, { timeout: 90000 });
console.log(JSON.stringify(await p.evaluate(js))); await br.close(); srv.close();
