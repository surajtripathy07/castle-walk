// Gathers the two built pages and the licence notices into site/, which any plain web server can serve.
import fs from 'node:fs';
const at = (p) => new URL(p, import.meta.url);
fs.rmSync(at('site'), { recursive: true, force: true });
fs.cpSync(at('castle/app/dist'), at('site/inside'), { recursive: true });
fs.mkdirSync(at('site/outside'), { recursive: true }); fs.copyFileSync(at('castle/outside/f.html'), at('site/outside/index.html'));
for (const f of ['LICENSE', 'THIRD_PARTY.md']) fs.copyFileSync(at(f), at('site/' + f));
fs.writeFileSync(at('site/index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Castle walk</title><link rel="icon" href="data:,">
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;gap:14px;padding:24px;box-sizing:border-box;background:#050608;color:#efe3c8;font:18px/1.45 Georgia,serif;text-align:center}h1{font-weight:400;font-size:40px;margin:0}a{color:#e9c98a;display:block;padding:12px;font-size:22px}p{max-width:36ch;margin:0 auto;font-size:15px;color:#b3a582}</style>
<h1>Castle walk</h1><nav><a href="inside/">Walk inside</a><a href="outside/">See it from outside</a></nav>
<p>An unofficial, non-commercial fan project. Not affiliated with or endorsed by J.K. Rowling or Warner Bros.</p></html>
`);
