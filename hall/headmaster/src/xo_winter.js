// The headmaster's office at Christmas: how the light sits, the fir and holly, and the candles in the snowy windows.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from './layout.js'; import { box, strip, F0, buildCandle } from './geo.js'; import { CANDLE_R } from './xo_snow.js';

const SNOWLIGHT = { rain: 0, snow: 1, moon: .32, moonCol: [.44, .62, 1], pens: .05 };
export const WINTER = {
  night: { ...SNOWLIGHT, sky: 6.6, skyCol: [.17, .33, .72], fire: 1.15, fireK: 7.4, exposure: 4.0, lamp: 1, lampK: 5.4 },
  fire: { ...SNOWLIGHT, sky: 3.2, skyCol: [.22, .32, .62], fire: 1.05, fireK: 5.8, moon: 0 },
};
export const WIN_XMAS = 'Snow, coming down thick and slow out of a low sky. It has banked deep on the ledge outside. Far below, the hut has one window lit.';
const DAY_SKY = 1.7; // the join multiplies LOOK.sky by 4.5 at full day, which the night's strong snowlight would turn to glare

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ID = { fir: 0, stem: 1, leaf: 2, berry: 3, cone: 4 }, LEN = .17;
const soup = (p, n, uv) => { const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, z)); return g; };
const mark = (g, id, y = .5) => { g = g.index ? g.toNonIndexed() : g; const N = g.attributes.position.count, u = new Float32Array(N * 2); for (let i = 0; i < N; i++) { u[i * 2] = id; u[i * 2 + 1] = typeof y === 'function' ? y(i, g) : y; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
// One twig along +z, its outer side +y; every needle is a single long triangle.
function twig(seed, needles = 21) {
  const p = [], n = [], uv = [], r = L.rng(seed), a = V(), b = V(), q = V(), side = V(), c = V();
  for (let i = 0; i < needles; i++) { const t = (i + r()) / needles, ph = i * 2.4 + r(), nl = (.046 + r() * .014) * (1 - .5 * t * t); q.set(Math.cos(ph), Math.sin(ph) * .75, .6 + .6 * t).normalize(); a.set(0, -t * t * .02, t * LEN); side.crossVectors(q, V(0, 1, 0)).normalize().multiplyScalar(.0052); b.copy(a).addScaledVector(q, nl); c.set(0, 1, 0).addScaledVector(q, .8).normalize(); const w = r() * .5;
    p.push(a.x - side.x, a.y - side.y, a.z - side.z, a.x + side.x, a.y + side.y, a.z + side.z, b.x, b.y, b.z); for (let k = 0; k < 3; k++) { n.push(c.x, c.y, c.z); uv.push(ID.fir, k < 2 ? w * .3 : .45 + w); } }
  p.push(-.003, 0, 0, .003, 0, 0, 0, -.02, LEN); for (let k = 0; k < 3; k++) { n.push(0, 1, 0); uv.push(ID.stem, .5); }
  return soup(p, n, uv);
}
function leaf(len, turn, lift) { const p = [], ix = [], uv = [], nv = 7; for (let j = 0; j <= nv; j++) for (let i = -1; i <= 1; i++) { const v = j / nv, spine = j % 2 ? 1 : .62, w = .36 * len * Math.sin(Math.min(1, .04 + v * .96) * Math.PI) ** .6 * (i ? spine : 1); p.push(v * len, Math.abs(i) * w * .42 + Math.sin(v * 3) * .1 * len, i * w); uv.push(ID.leaf, Math.abs(i)); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < 2; i++) { const a = j * 3 + i; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g.applyMatrix4(new THREE.Matrix4().makeRotationY(turn).multiply(new THREE.Matrix4().makeRotationZ(lift))).toNonIndexed(); }
function holly() { const r = L.rng(31), o = []; for (let i = 0; i < 4; i++) o.push(leaf(.082 * (.85 + r() * .3), i * 1.57 + r() * .6, .15 + r() * .45)); for (const [x, z, k] of [[.004, .012, 1], [-.013, -.004, .9], [.012, -.009, .95]]) o.push(mark(strip(new THREE.SphereGeometry(.0105 * k, 6, 4).translate(x, .017 * k, z)), ID.berry)); for (const g of o) g.deleteAttribute('color'); return mergeGeometries(o); }

const wallAt = (a, s, r, y) => { const t = a + s / r; return V(Math.cos(t) * r, y, Math.sin(t) * r); };
const basis = (at, y, z, s) => { const X = V().crossVectors(y, z).normalize(), Y = V().crossVectors(z, X); return new THREE.Matrix4().makeBasis(X.multiplyScalar(s), Y.multiplyScalar(s), z.clone().multiplyScalar(s)).setPosition(at); };
// A rope of fir along a path. `up` is the way it faces, so nothing grows into the stone behind.
function rope(set, path, up, { r = .08, step = .012, dress = .4, seed = 1, berry = 1.05 } = {}) {
  const c = new THREE.CatmullRomCurve3(path, false, 'catmullrom', .5), len = c.getLength(), rr = L.rng(seed * 71 + 5), n = Math.round(len / step), s1 = V(), s2 = V();
  const frame = (t) => { const p = c.getPointAt(t), g = c.getTangentAt(t), u = up(t).normalize(); s1.crossVectors(g, u).normalize(); s2.crossVectors(s1, g); return [p, g, u]; };
  for (let i = 0; i < n; i++) { const [p, g, u] = frame((i + rr() * .8) / n), a = (rr() - .5) * 3.5 + Math.PI / 2, rad = V().addScaledVector(s1, Math.cos(a)).addScaledVector(s2, Math.sin(a)); if (rad.dot(u) < -.1) continue; const dir = rad.clone().multiplyScalar(.55 + rr() * .3).addScaledVector(g, .9).normalize(); dir.y -= .16; dir.normalize(); set.fir[i % 2].push(basis(p, rad, dir, r * (1.05 + rr() * .7) / LEN)); }
  const m = Math.round(len / dress); for (let i = 0; i < m; i++) { const [p, g, u] = frame((i + .5 + (rr() - .5) * .5) / m); p.addScaledVector(u, r * .7); set.holly.push(basis(p, u, V().crossVectors(g, u).normalize().applyAxisAngle(u, rr() * 6), berry + .4 * rr())); }
}

export async function dress({ add, inst, sprites, rk, M, HX, LOOK, MOOD, flameVert, flameFrag }) {
  const set = { fir: [[], []], holly: [] }, top = L.FIRE.mantel, end = L.FIRE.w + .74, x = F0 - .37;
  { const p = [V(x + .05, top - .50, -end - .02), V(x + .03, top - .24, -end - .04), V(x, top - .0, -end + .02)]; for (let i = 0; i <= 10; i++) p.push(V(x + .02 * Math.sin(i * 2.1), top + .045 + .012 * Math.sin(i * 1.3), -end + .2 + i / 10 * (2 * end - .4))); p.push(V(x, top - .0, end - .02), V(x + .03, top - .24, end + .04), V(x + .05, top - .50, end + .02)); rope(set, p, () => V(-1, .6, 0), { r: .20, step: .0145, dress: .34, seed: 4 }); }
  L.WINS.forEach((w, i) => { const p = []; for (let j = 0; j <= 6; j++) p.push(wallAt(w.a, (j / 6 - .5) * 1.42, L.R + .08 + .03 * Math.sin(j * 2 + i), w.sill + .03)); rope(set, p, () => V(-Math.cos(w.a) * .35, 1, -Math.sin(w.a) * .35), { r: .135, step: .0150, dress: .40, seed: 14 + i }); });
  // Round the door's arch, wide of the leaf's swing.
  { const d = L.DOOR, p = L.archPts(d.hw + .17, d.spring, d.apex + .17, 8).map(([s, y]) => wallAt(d.a, s, L.R - .05, y)); p.unshift(wallAt(d.a, -d.hw - .18, L.R - .05, d.spring - .28)); p.push(wallAt(d.a, d.hw + .18, L.R - .05, d.spring - .28)); rope(set, p, () => V(0, .12, -1), { r: .20, step: .0155, dress: .40, seed: 23 }); }
  // Over the frame behind the desk, falling a little way down each side of it and clear of the face. The picture hangs on a chord of the round wall and leans, so its gilt top stands well out.
  { const y = 5.13, h = 1.13, z = -6.6; rope(set, [[-h - .06, y - .72], [-h - .04, y - .36], [-h + .02, y - .04], [-h * .5, y - .02], [0, y + .06], [h * .5, y - .02], [h - .02, y - .04], [h + .04, y - .36], [h + .06, y - .72]].map(([x, yy]) => V(x, yy, z)), () => V(0, .5, 1), { r: .22, step: .0150, dress: .42, seed: 37, berry: 1.35 }); }
  // Two long garlands round the wall: one between the tiers of portraits, clear of every face, one along the cap of the panelling. Both stop short of the windows and the chimney.
  const lit = [], round = (d0, d1, r, y, sag, opt) => { const n = Math.max(2, Math.round((d1 - d0) / 7)), p = []; for (let i = 0; i <= n * 2; i++) p.push(new THREE.Vector3(...L.polar(L.deg(d0 + (d1 - d0) * i / n / 2), r, y - (i % 2 ? sag : 0)))); rope(set, p, (t) => { const a = L.deg(d0 + (d1 - d0) * t); return V(-Math.cos(a), .45, -Math.sin(a)); }, opt); return p.filter((_, i) => i % 2 === 0); };
  [[19, 134], [226, 259], [281, 341]].forEach(([a, b], i) => lit.push(...round(a, b, 6.60, 4.06, .07, { r: .28, step: .034, dress: .62, seed: 51 + i, berry: 2.0 })));
  [[15, 43], [100, 139], [221, 345]].forEach(([a, b], i) => round(a, b, 6.86, 1.15, .02, { r: .24, step: .039, dress: .80, seed: 61 + i, berry: 1.5 }));
  await HX.turn('fir');
  const green = rk(3, { USE_UV: 1, XGREEN: 1 }); const boughs = [inst(twig(7), green, set.fir[0]), inst(twig(19), green, set.fir[1]), inst(holly(), green, set.holly)];

  const cd = buildCandle(), wax = [], dish = [], flames = [];
  L.WINS.forEach((w, i) => [[-.40, 1.05], [-.13, 1.7], [.17, .8], [.42, 1.35]].forEach(([s, h], j) => { const k = h * (1 + .12 * Math.sin(i * 3 + j)), p = wallAt(w.a, s + .03 * Math.sin(i * 5 + j * 3), CANDLE_R + .05 * Math.sin(j * 4 + i), w.sill + .002); wax.push(cd.wax.clone().scale(1.2, k, 1.2).translate(p.x, p.y, p.z)); dish.push(cd.dish.clone().scale(1.1, .8, 1.1).translate(p.x, p.y, p.z)); flames.push([p.x, p.y + .11 * k, p.z, 1.1]); }));
  const stand = (p, h, k = 1) => { wax.push(cd.wax.clone().scale(1.2 * k, h, 1.2 * k).translate(p.x, p.y, p.z)); dish.push(cd.dish.clone().scale(1.1 * k, .8, 1.1 * k).translate(p.x, p.y, p.z)); flames.push([p.x, p.y + .11 * h, p.z, 1.1]); };
  for (const [z, h] of [[-1.55, 1.5], [-1.28, .95], [-.62, 1.2], [.60, 1.0], [1.25, 1.6], [1.52, 1.1]]) stand(V(F0 - .17, top + .002, z), h);
  for (const p of lit) stand(V(p.x * .985, p.y + .07, p.z * .985), 1.05, .8);
  add(mergeGeometries(wax), M.wax); add(mergeGeometries(dish), M.brass); sprites(flames, flameVert, flameFrag);
  const night = LOOK.sky, day = () => HX.light?.()?.day || 0; return { inMirror(on) { for (const b of boughs) b.visible = on; }, step() { LOOK.sky = night + (DAY_SKY - night) * day(); },
    // Under a snowing sky no clear sunbeam comes in; the join sets the sun afresh in every step, so this follows it.
    overcast(sun) { sun.value *= 1 - .85 * day(); } };
}
