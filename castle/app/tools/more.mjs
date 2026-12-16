// Finds the rooms that register themselves: every src/*_plan.js and src/*_rooms.js. Writes the two lists the castle imports, so a new file needs no edit anywhere else.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const src = path.join(import.meta.dirname, '../src');
export async function gather() {
  const files = (end) => fs.readdirSync(src).filter(f => f.endsWith(end) && !f.startsWith('more_')).sort(), seen = new Map(), P = files('_plan.js'), R = files('_rooms.js');
  for (const f of P) { if (/^\s*import /m.test(fs.readFileSync(src + '/' + f, 'utf8'))) throw Error(f + ' must not import anything: a plan is read before the rest of the castle exists'); const { rooms } = await import(pathToFileURL(src + '/' + f)); if (!rooms) throw Error(f + ' must export rooms'); for (const id in rooms) { if (seen.has(id)) throw Error(`${id} is planned twice: ${seen.get(id)} and ${f}`); if (typeof rooms[id].plan !== 'function') throw Error(`${f}: ${id} has no plan`); seen.set(id, f); } }
  const write = (name, l) => { const s = '// Written by tools/more.mjs; do not edit.\n' + l.map((f, i) => `import { rooms as r${i} } from './${f}';\n`).join('') + `export const ${name === 'more_plans' ? 'PLANS' : 'BUILDS'} = ${name === 'more_plans' ? '' : '() => ('}{ ${l.map((_, i) => `...r${i}`).join(', ')} }${name === 'more_plans' ? '' : ')'};\n`, at = `${src}/${name}.js`; if (!fs.existsSync(at) || fs.readFileSync(at, 'utf8') !== s) fs.writeFileSync(at, s); };
  write('more_plans', P); write('more_rooms', R);
  const { BUILDS } = await import(pathToFileURL(src + '/build.js')).then(() => import(pathToFileURL(src + '/more_rooms.js'))), b = BUILDS(); for (const id of seen.keys()) if (typeof b[id]?.build !== 'function') throw Error(`${id} has a plan but no build`); for (const id in b) if (!seen.has(id)) throw Error(`${id} has a build but no plan`); return [...seen.keys()];
}
if (process.argv[1] === import.meta.filename) console.log('rooms that register themselves:', (await gather()).join(', ') || 'none');
