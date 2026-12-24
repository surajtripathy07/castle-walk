// node tools/ground.mjs [boys|girls]: without a browser, floods out from the middle of a dormitory over every spot the visitor may stand on (2 cm apart) and compares them with
// the room's own numbers, worked out here separately: no spot beyond the wall except through the doorway, none inside a bed, trunk or cabinet. Then it breaks the rules on purpose and must notice.
import { build } from 'esbuild'; import { dormAlias } from './dorm-alias.mjs'; import { makeSpiral } from '../src/spiral.js'; import { makeGround } from '../src/dground.js';
const b = await build({ entryPoints: [import.meta.dirname + '/../src/dlayout.js'], bundle: true, write: false, format: 'esm', plugins: [dormAlias(process.argv[2] || 'boys')] }), L = await import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].text).toString('base64'));
const flood = (change = (g) => g) => {
  const md = { ku: L.STAIR_DOOR }, spiral = makeSpiral(L.SPIRAL, L.STAIR, { a: L.DOORS.stair.a, cx: L.STAIR_CX, door: L.STAIR_DOOR, y: L.STAIR_Y }, md), g = change(makeGround(L, spiral)), D = .02, N = 500, seen = new Uint8Array(N * N), st = [[N / 2, N / 2]], da = L.DOORS.stair.a, out = { spots: 0, wall: 0, bed: 0, trunk: 0, cabinet: 0, piece: 0, door: false, gaps: new Set() }; seen[N / 2 * N + N / 2] = 1;
  while (st.length) { const [i, j] = st.pop(), x = (i - N / 2) * D, z = (j - N / 2) * D, r = Math.hypot(x, z); out.spots++;
    const along = Math.cos(da) * x + Math.sin(da) * z, across = Math.abs(-Math.sin(da) * x + Math.cos(da) * z);
    if (r > L.R - .3 && !(along > 0 && across < L.DOORS.stair.hw - .1)) out.wall++; if (along > L.R + .3) { out.door = true; continue; }
    L.BEDS.forEach((b) => { const ux = Math.cos(b.a), uz = Math.sin(b.a), fromWall = L.BED.HEAD_R - (x * ux + z * uz), side = -x * uz + z * ux; if (fromWall > 3) return; if (Math.abs(side) < L.BED.hw + .1 && fromWall < L.BED.len + .1) out.bed++; if (Math.abs(side) < .39 + .1 && Math.abs(fromWall - L.BED.trunkZ) < .25 + .1) out.trunk++; if (Math.abs(side - L.BED.cabX) < .23 + .1 && fromWall < L.BED.cabZ + .2 + .1) out.cabinet++; });
    if (L.PIECES.some(p => Math.cos(p.a) * x + Math.sin(p.a) * z > L.R - .05 - p.d - .1 && Math.abs(Math.cos(p.a) * z - Math.sin(p.a) * x) < p.w / 2 + .1) || L.ROUNDS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + .1)) out.piece++;
    if (r > L.R - .6) out.gaps.add(Math.floor(((Math.atan2(z, x) * 180 / Math.PI + 360) % 360) / 60));
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= N || v >= N || seen[v * N + u]) continue; seen[v * N + u] = 1; if (g.ok((u - N / 2) * D, (v - N / 2) * D)) st.push([u, v]); } }
  return { ...out, gaps: out.gaps.size }; };
let bad = 0; const say = (ok, n, o) => { if (!ok) bad++; console.log(ok ? 'PASS' : 'FAIL', n, '|', JSON.stringify(o)); }, clean = (o) => !o.wall && !o.bed && !o.trunk && !o.cabinet && !o.piece;
const o = flood(); say(clean(o) && o.door && o.gaps >= 4, 'every reachable spot is open floor; the door and the spaces between the beds are reachable', o);
const or = (g, f) => ({ ...g, ok: (x, z) => g.ok(x, z) || f(x, z) }), leakWall = flood((g) => or(g, (x, z) => Math.hypot(x, z) < L.R + .2 && !g.blocks(x, z))), leakBed = flood((g) => or(g, (x, z) => Math.hypot(x, z) < L.R - .34));
say(leakWall.wall > 0, 'a wall that lets him through is caught', leakWall); say(leakBed.bed > 0 && leakBed.trunk > 0 && leakBed.cabinet > 0 && (!L.PIECES.length || leakBed.piece > 0), 'furniture that lets him through is caught', leakBed);
process.exit(bad ? 1 : 0);
