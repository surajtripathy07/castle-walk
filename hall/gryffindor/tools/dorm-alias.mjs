// The dormitories share geo.js, shaders.js and bake.mjs with the common room; in their bundles those modules
// read the dormitory's layout and scene instead. dlayout.js itself still reaches the real layout.js for its helpers.
import path from 'node:path';
export const dormAlias = (who) => ({ name: 'dorm-alias', setup(b) {
  const src = path.join(import.meta.dirname, '../src'), to = { layout: 'dlayout.js', scene: 'dscene.js', who: who === 'girls' ? 'who-girls.js' : 'who.js' };
  b.onResolve({ filter: /^\.\.?\/(layout|scene|who)\.js$|^\.\.\/src\/(layout|scene)\.js$/ }, (a) => { const k = a.path.match(/(\w+)\.js$/)[1]; return a.path === '../src/layout.js' && /dlayout\.js$/.test(a.importer) ? undefined : { path: path.join(src, to[k]) }; });
} });
