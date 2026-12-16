// Gathers the front page, the built castle and the licence notices into site/, which any plain web server can serve.
import fs from 'node:fs';
const at = (p) => new URL(p, import.meta.url);
fs.rmSync(at('site'), { recursive: true, force: true });
fs.cpSync(at('castle/app/dist'), at('site/inside'), { recursive: true });
fs.mkdirSync(at('site/outside'), { recursive: true }); fs.writeFileSync(at('site/outside/index.html'), '<!doctype html><html lang="en"><meta charset="utf-8"><title>Castle walk</title><meta http-equiv="refresh" content="0;url=../"><link rel="canonical" href="https://surajtripathi.info/castle-walk/"><p><a href="../">The castle has moved here</a></p></html>\n'); // an old address
for (const f of ['LICENSE', 'THIRD_PARTY.md']) fs.copyFileSync(at(f), at('site/' + f));
fs.cpSync(at('front'), at('site'), { recursive: true });
{ const p = at('site/inside/index.html'); fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replace('</body>', () => '<script src="../count.js" defer></script>\n</body>')); } // visits are counted on the website, never in a build used elsewhere
