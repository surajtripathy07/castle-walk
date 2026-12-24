// node tools/build.mjs <outdir>: packs src/inputs into script files and bundles the pages: the common room (index.html, room.js)
// and the two dormitories (boys.html, girls.html).
import { build } from 'esbuild'; import fs from 'node:fs'; import path from 'node:path'; import { dormAlias } from './dorm-alias.mjs';
const out = process.argv[2], here = path.join(import.meta.dirname, '../src'), inp = path.join(here, 'inputs'); fs.mkdirSync(out + '/assets', { recursive: true }); const b = (f) => fs.readFileSync(f).toString('base64'), man = [], bman = [], gman = [];
const put = (name, o, lists = [man, bman, gman]) => { const s = `Object.assign(window.ROOM_ASSETS,${JSON.stringify(o)});`; fs.writeFileSync(`${out}/assets/${name}`, s); for (const l of lists) l.push([name, s.length]); }, T = (o) => Object.fromEntries(Object.entries(o).map(([k, n]) => [k, b(`${inp}/${n}.webp`)]));
const light = (dir) => ({ vol: b(dir + '/vol.bin'), floorMap: b(dir + '/floor.png'), floorMax: JSON.parse(fs.readFileSync(dir + '/bake.json')).floorMax });
put('stone.js', T({ rock_d: 'rock_d', rock_n: 'rock_n' })); put('wood.js', T({ wood_d: 'wood_table_worn_d', wood_n: 'wood_table_worn_n', floor_d: 'floor_d', floor_n: 'floor_n' })); put('cloth.js', T({ cloth_n: 'cloth_n', wool_n: 'wool_n' })); put('light.js', light(inp), [man]); put('boyslight.js', light(inp + '/boys'), [bman]); put('girlslight.js', light(inp + '/girls'), [gman]);
// One entry a room: its script, page, assets, title and opening words.
const ROOMS = [
  { page: 'index', entry: 'page.js', out: 'room.js', man },
  { page: 'boys', entry: 'dpage.js', out: 'boys.js', man: bman, plugins: [dormAlias('boys')], title: 'The boys’ dormitory', beds: 'five' },
  { page: 'girls', entry: 'dpage.js', out: 'girls.js', man: gman, plugins: [dormAlias('girls')], title: 'The girls’ dormitory', beds: 'three' }
];
// The stand-in host is the castle's file; a copy is kept in src so the room rebuilds from its own folder.
{ const host = path.join(here, '../../../castle/host.js'); if (fs.existsSync(host)) fs.copyFileSync(host, path.join(here, 'host.js')); }
const tpl = fs.readFileSync(path.join(here, 'index.template.html'), 'utf8');
for (const r of ROOMS) {
  await build({ entryPoints: [path.join(here, r.entry)], bundle: true, minify: true, format: 'iife', target: 'es2021', outfile: `${out}/${r.out}`, legalComments: 'inline', logLevel: 'warning', plugins: r.plugins || [] });
  let s = tpl.replace('__MANIFEST__', JSON.stringify(r.man)).replace('src="room.js"', `src="${r.out}"`);
  if (r.title) s = s.replace('<title>Gryffindor Tower</title>', `<title>${r.title}</title>`).replace(/aria-label="Crouched[^"]*"/, `aria-label="A round tower room with ${r.beds} four-poster beds."`).replace('>Climbing the tower<', '>Up the spiral stair<');
  fs.writeFileSync(`${out}/${r.page}.html`, s);
}
