// Greenery and the wet things of a snowball afternoon, in the same single material as xq_geo.js.
import * as THREE from 'three';
import * as L from './layout.js';
import { ID, RIB, T, J, grid, tube, turned, pad, pies, holly, slim, jumper, scrap, parcel, tied, ribboned } from './xq_geo.js';
const FIR = 31, R = L.R, F0 = L.R - .62, rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
// Fir twigs: every needle is one long triangle, lit as if it belonged to a round bough.
export function Fir(seed = 1) {
  const p = [], n = [], uv = [], r = rng(seed * 733 + 3), a = V(), b = V(), c = V(), side = V(), q = V();
  const tri = (P, N, id, us) => { for (let i = 0; i < 3; i++) { p.push(...P[i]); n.push(N.x, N.y, N.z); uv.push(id * 8 + 4 + us[i][0], us[i][1]); } };
  return {
    r, twig(at, dir, len, out, k = 1) {
      const up = Math.abs(dir.y) > .9 ? V(1, 0, 0) : V(0, 1, 0), s1 = V().crossVectors(dir, up).normalize(), s2 = V().crossVectors(dir, s1), n0 = Math.round(len / .0040 / Math.sqrt(k)), tone = r();
      for (let i = 0; i < n0; i++) {
        const t = (i + r()) / n0, ph = i * 2.4 + r(), nl = (.030 + r() * .012) * k * (1 - .55 * t * t), lean = .55 + .5 * t; q.copy(dir).multiplyScalar(lean).addScaledVector(s1, Math.cos(ph)).addScaledVector(s2, Math.sin(ph) * .75).normalize();
        a.copy(at).addScaledVector(dir, t * len); a.y -= t * t * len * .12; side.crossVectors(q, out).normalize().multiplyScalar(.0021 * k); b.copy(a).addScaledVector(q, nl); c.copy(out).addScaledVector(q, .8).normalize(); const w = tone * .3 + r() * .7;
        tri([[a.x - side.x, a.y - side.y, a.z - side.z], [a.x + side.x, a.y + side.y, a.z + side.z], [b.x, b.y, b.z]], c, FIR, [[w, .1 + t * .3], [w, .1 + t * .3], [w, .75 + t * .25]]);
      }
      side.copy(s1).multiplyScalar(.0016 * k); b.copy(at).addScaledVector(dir, len); b.y -= len * .12; tri([[at.x - side.x, at.y - side.y, at.z - side.z], [at.x + side.x, at.y + side.y, at.z + side.z], [b.x, b.y, b.z]], out, ID.twig, [[0, 0], [.003, 0], [0, len]]);
    },
    geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); return g; } };
}
const cone = (k = 1) => { const pr = [[0, 0]]; for (let i = 0; i < 9; i++) { const t = i / 8, w = .021 * Math.sin(.5 + t * 2.4) * k; pr.push([w * .72, t * .06 * k], [w, t * .06 * k + .005 * k]); } pr.push([0, .068 * k]); return turned(pr, 12, ID.twig); };
const strip = (pts, wd, id, nrm) => { const c = new THREE.CatmullRomCurve3(pts), len = c.getLength(), n = Math.max(8, Math.round(len / .02)); return grid(2, n, (u, v) => { const p = c.getPoint(v), t = c.getTangent(v), s = nrm(v, t); return p.addScaledVector(s, (u - .5) * wd).toArray(); }, id, (u, v) => [(u - .5) * wd, v * len]); };
export function bow(id, k = 1) {
  const o = [], w = () => V(0, 0, 1), y = V(0, .2, 1).normalize();
  for (const s of [-1, 1]) { o.push(strip([[0, 0, .006], [.05, .035, .02], [.095, .02, .016], [.09, -.02, .02], [.045, -.012, .026], [0, 0, .012]].map(p => V(s * p[0] * k, p[1] * k, p[2] * k)), .032 * k, id, (v) => V(0, .35 * Math.cos(v * 6.28) , 1).normalize()));
    o.push(strip([[0, 0, .01], [.03, -.06, .02], [.045, -.13, .012], [.065, -.2, .02]].map(p => V(s * p[0] * k, p[1] * k, p[2] * k)), .03 * k, id, (v) => V(1, .3 * s, .35 * Math.sin(v * 5 + s)).normalize())); }
  o.push(grid(8, 6, (u, v) => [Math.cos(u * 6.283) * .017 * k * Math.sin(v * 3.14), Math.cos(v * 3.14) * .018 * k, .016 * k + Math.sin(u * 6.283) * .013 * k * Math.sin(v * 3.14)], id, (u, v) => [u * .03, v * .03])); return J(o);
}
// Twigs, sprigs and cones are laid down as places only; a few shapes are drawn many times, which keeps a room of greenery under a megabyte.
const SET = { fine: [], fine2: [], far: [], holly: [], cone: [] }, LEN = .17;
const lay = (k, at, z, y, s) => { const X = V().crossVectors(y, z).normalize(), Yy = V().crossVectors(z, X); SET[k].push(...new THREE.Matrix4().makeBasis(X.multiplyScalar(s), Yy.multiplyScalar(s), z.clone().multiplyScalar(s)).setPosition(at).elements); };
const Lay = (seed) => { const r = rng(seed * 733 + 3); return { r, twig: (at, dir, len, out, k = 1) => lay(k > 1.5 ? 'far' : r() < .5 ? 'fine' : 'fine2', at, dir.clone().normalize(), out, len / LEN) }; };
const one = (seed, k) => { const f = Fir(seed); f.twig(V(), V(0, 0, 1), LEN, V(0, 1, 0), k); return f.geo(); };
// A rope of fir along a path; `up` is the way it faces, so that nothing grows into the stone behind.
export function rope(path, { r = .08, step = .011, seed = 1, up = V(-1, .4, 0), ribbon = 0, dress = .42, k = 1 } = {}) {
  const c = new THREE.CatmullRomCurve3(path, false, 'catmullrom', .5), len = c.getLength(), f = Lay(seed), o = [], n = Math.round(len / step), rad = V(), dir = V(), s1 = V(), s2 = V(), rr = f.r; c.arcLengthDivisions = 400;
  for (let i = 0; i < n; i++) { const t = (i + rr() * .8) / n, p = c.getPointAt(t), tg = c.getTangentAt(t), u = up.isVector3 ? up : up(t); s1.crossVectors(tg, u).normalize(); s2.crossVectors(s1, tg); const a = (rr() - .5) * 3.7 + 1.571; rad.copy(s1).multiplyScalar(Math.cos(a)).addScaledVector(s2, Math.sin(a)); if (rad.dot(u) < -.15) continue;
    dir.copy(rad).multiplyScalar(.55 + rr() * .3).addScaledVector(tg, .9).normalize(); dir.y -= .16; dir.normalize(); f.twig(p, dir, r * (1.05 + rr() * .7), rad.clone(), k); }
  if (ribbon) { const turns = Math.round(len / .42), pts = []; for (let i = 0; i <= turns * 8; i++) { const t = i / (turns * 8), p = c.getPointAt(t), tg = c.getTangentAt(t), u = up.isVector3 ? up : up(t); s1.crossVectors(tg, u).normalize(); s2.crossVectors(s1, tg); const a = i / 8 * 6.283, q = r * (.62 + .1 * Math.sin(i * 1.7)); pts.push(p.addScaledVector(s1, Math.cos(a) * q).addScaledVector(s2, Math.max(-.2, Math.sin(a)) * q)); }
    o.push(strip(pts, .024, ribbon, (v, t) => V().crossVectors(t, up.isVector3 ? up : up(v)).cross(t).cross(t).normalize())); }
  const m = Math.round(len / dress); for (let i = 0; i < m; i++) { const t = (i + .5 + (rr() - .5) * .5) / m, p = c.getPointAt(t), tg = c.getTangentAt(t), u = (up.isVector3 ? up : up(t)).clone().normalize(); p.addScaledVector(u, r * .72).addScaledVector(tg, (rr() - .5) * .05); const z = V().crossVectors(tg, u).applyAxisAngle(u, rr() * 6); lay('holly', p, z, u, 1 + .3 * rr() + (k > 1.5 ? .7 : 0)); if (i % 2) lay('cone', p.clone().addScaledVector(tg, .06).addScaledVector(u, -.012), z, V().copy(tg).addScaledVector(u, .5).normalize(), .8 * (k > 1.5 ? 1.7 : 1)); }
  return o.length ? J(o) : null;
}
// Runs its pieces in the frame of the wall at angle a (x out of the room, z along the wall), then turns them there, laid pieces included.
const wall = (a, make) => { const m = new THREE.Matrix4().makeRotationY(-a), q = new THREE.Matrix4(), n = {}; for (const k in SET) n[k] = SET[k].length; const l = make().filter(Boolean); for (const k in SET) for (let i = n[k]; i < SET[k].length; i += 16) q.fromArray(SET[k], i).premultiply(m).toArray(SET[k], i); return l.length ? J(l).applyMatrix4(m) : null; };
// Hung by its cuff, back to the wall: x across, y down, thickness to +z.
const mitten = (id, s) => T(J([pad(10, 5, (u, v) => [(u * 2 - 1) * .036, v * .06], .02, id + RIB, .07, .06, 1), pad(12, 14, (u, v) => { const w = .043 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - .55) / .45) ** 2.4)) * (.88 + .12 * Math.min(1, v * 4)); return [(u * 2 - 1) * w, .055 + v * .125]; }, .032, id, .09, .125, 2),
  pad(8, 9, (u, v) => { const w = .016 * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - .5) / .5) ** 2)), a = .75; return [s * (.032 + Math.sin(a) * v * .062) + (u * 2 - 1) * w * Math.cos(a), .088 + Math.cos(a) * v * .062 - s * (u * 2 - 1) * w * Math.sin(a)]; }, .024, id, .035, .06, 3)]), 0, 0, 0, 0, Math.PI / 2);
const scarfOver = (h0, h1) => { const o = [], b = .058, w = .115; for (const [h, z] of [[h0, .02], [h1, .006]]) for (let y = 0, i = 0; y < h; y += b, i++) { const e = Math.min(h, y + b); o.push(grid(10, 6, (u, v) => { const yy = y + (e - y) * v; return [(u - .5) * w * (1 - .12 * Math.sin(yy * 9)), .004 - yy, z + .009 * Math.sin(u * 9 + yy * 4) + .008 * Math.sin(yy * 11)]; }, i % 2 ? ID.mustard : ID.scarlet, (u, v) => [(u - .5) * w, y + (e - y) * v])); }
  for (let i = 0; i < 16; i++) { const x = (i / 15 - .5) * w * .95; o.push(tube([[x, -h0 + .004, .02], [x + .003 * Math.sin(i * 3), -h0 - .03, .022], [x + .006 * Math.sin(i * 5), -h0 - .055, .02]], .0022, i % 2 ? ID.mustard : ID.scarlet, { seg: 4, sides: 3 })); } return J(o); };
const hide = (g) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setX(i, a.getX(i) + 2.6); return g; };
const boot = (lean = 0) => J([T(hide(turned([[.047, .06], [.05, .1], [.046, .15], [.053, .21], [.051, .222], [.057, .235], [.056, .262], [.05, .262], [.045, .2]], 20, ID.handle)), 0, 0, 0, 0, lean), pad3([.046, .052, .118], [0, .045, .058]), pad3([.047, .036, .05], [0, .042, .125]), pad3([.052, .013, .13], [0, .013, .057])]);
const pad3 = ([a, b, c], [x, y, z]) => grid(16, 12, (u, v) => { const f = u * 6.283, t = v * Math.PI * .9999, e = (k) => Math.sign(k) * Math.abs(k) ** .72; return [x + a * e(Math.cos(f)) * Math.sin(t) ** .8, y + b * e(Math.sin(f)) * Math.sin(t) ** .8, z - c * e(Math.cos(t))]; }, ID.handle, (u, v) => [2.6 + u * .3, v * .26]);
// Three floors of cards, leaning in pairs.
const cards = () => { const o = [], W = .058, H = .088, lean = .42, card = (x, y, z, ry, rx, rz) => o.push(T(J([grid(1, 1, (u, v) => [(u - .5) * W, (v - .5) * H, 0], ID.stars, (u, v) => [(u - .5) * W + .5, v * H])]), x, y, z, ry, rx, rz)), dy = H * Math.cos(lean), hw = H * Math.sin(lean) / 2;
  for (let f = 0; f < 4; f++) for (let i = 0; i < 4 - f; i++) { const x = (i - (3 - f) / 2) * hw * 4.15, y = f * (dy + .0015) + dy / 2; for (const s of [-1, 1]) card(x + s * hw, y, 0, Math.PI / 2, 0, 0), o[o.length - 1] = T(o[o.length - 1], -(x + s * hw), -y, 0), o[o.length - 1].rotateZ(s * lean).translate(x + s * hw, y, .002 * Math.sin(i * 9 + f)); if (i < 3 - f) card(x + hw * 2.07, y + dy / 2 + .001, 0, Math.PI / 2, 0, 0), o[o.length - 1] = T(o[o.length - 1], -(x + hw * 2.07), -(y + dy / 2 + .001), 0), o[o.length - 1].rotateZ(Math.PI / 2).translate(x + hw * 2.07, y + dy / 2 + .001, 0); }
  return J(o); };
const mallow = (x, y, z, a) => T(turned([[0, 0], [.013, 0], [.017, .004], [.0175, .021], [.013, .026], [0, .026]], 14, ID.white), x, y, z, a, .5 * Math.sin(a * 5));
export function buildXCommon() {
  const o = [], sill = [], M = L.FIRE.mantel, zx = L.FIRE.w + .66, x = F0 - .47;
  // The mantel: a rope along the edge of the shelf, falling at both ends.
  { const P = [V(x - .07, M - .62, -zx - .03), V(x - .08, M - .3, -zx - .05), V(x - .06, M - .02, -zx - .01)]; for (let i = 0; i <= 12; i++) { const z = -zx + .16 + i / 12 * (2 * zx - .32); P.push(V(x + .02 + .02 * Math.sin(i * 2.1), M + .03 + .014 * Math.sin(i * 1.3), z)); } P.push(V(x - .06, M - .02, zx + .01), V(x - .08, M - .3, zx + .05), V(x - .07, M - .62, zx + .03)); o.push(rope(P, { r: .105, step: .0062, seed: 4, up: V(-1, .55, 0), ribbon: ID.goldRibbon, dress: .4 }));
    for (const s of [-1, 1]) o.push(T(bow(ID.ribbon, 1.25), x - .15, M + .0, s * zx, -Math.PI / 2)); }
  // A line of wet things under it.
  { const lx = F0 - .5, z0 = 1.62, y = (z) => 1.9 - .045 * (1 - (z / z0) ** 2), hang = (g, z, ry = 0) => o.push(T(g, lx, y(z), z, -Math.PI / 2 + ry)), pts = []; for (let i = 0; i <= 14; i++) { const z = -z0 + i / 7 * z0; pts.push([lx, y(z), z]); } o.push(tube(pts, .0026, ID.string, { seg: 60, sides: 5 }));
    [[-1.3, ID.navy], [-.62, ID.mustard], [.02, ID.scarlet], [.62, ID.emerald]].forEach(([z, id], i) => { for (const s of [-1, 1]) { hang(mitten(id, s), z + s * .062, .12 * Math.sin(i * 5 + s)); hang(T(grid(1, 4, (u, v) => [(u - .5) * .009, .022 - v * .055, .03 + .004 * Math.sin(v * 3)], ID.fudge, (u, v) => [u * .01, v * .05])), z + s * .062); } }); hang(scarfOver(.52, .4), 1.28, .05); }
  // The twins' jumpers, pulled off and dropped on the rug by the fire, and the paper they came in.
  for (const [k, x, z, a] of [[0, L.RUGS[0][0] + .78, .66, -1.95], [1, L.RUGS[0][0] + .72, -.5, -1.3]]) { const g = T(jumper(ID.twins, 11 + k), x, .022, z, a), at = g.attributes.uv; if (k) for (let i = 0; i < at.count; i++) at.setX(i, at.getX(i) + 1); o.push(g); }
  for (const [id, x, z, a, k] of [[ID.stars, 4.62, 1.02, .6, 1.2], [ID.night, 4.1, -1.35, 2, 1.1], [ID.kraft, 4.42, -.98, 1.1, .8]]) o.push(T(scrap(id, 20 + a * 9, k, .05), x, .03, z, a));
  // A bunch under every wall candle.
  L.SCONCES.forEach((d, i) => o.push(wall(L.deg(d), () => { const f = Lay(20 + i), r = f.r; for (let j = 0; j < 26; j++) { const a = (j / 25 - .5) * 1.7 + (r() - .5) * .2; f.twig(V(R - .05, 1.96, 0), V(-.28 - r() * .3, -Math.cos(a), Math.sin(a) * .9).normalize(), .3 + r() * .2, V(-.9, .15, Math.sin(a) * .5).normalize(), 2.1); }
    for (const [y, z] of [[1.84, -.1], [1.8, .11], [1.68, 0]]) lay('holly', V(R - .2, y, z), V(0, 0, 1), V(-1, 0, 0), 2.1); return [T(bow(ID.ribbon, 1.6), R - .25, 1.93, 0, -Math.PI / 2)]; })));
  // Fir along the window ledges, round the feet of the candles.
  L.WINS.forEach((w, i) => { const P = []; for (let j = 0; j <= 6; j++) P.push(V(R + .3 + .03 * Math.sin(j * 2 + i), w.sill + .035, (j / 6 - .5) * 1.25)); o.push(wall(w.a, () => [rope(P, { r: .075, step: .012, seed: 14 + i, up: V(-.35, 1, 0), dress: .36 })])); });
  // What the hole looks out on: the far wall swagged from window to window, and the way up to each dormitory hung round.
  const on = (deg, y, off = .13) => V(Math.cos(L.deg(deg)) * (R - off), y, Math.sin(L.deg(deg)) * (R - off)), inward = (p) => V(-p.x, .06 * R, -p.z).normalize(), FAT = { r: .17, step: .017, k: 2.1, dress: .19 };
  const HANG = [197, 230, 262, 296, 330, 341]; for (let i = 0; i + 1 < HANG.length; i++) { const a = HANG[i], b = HANG[i + 1], w = b - a, P = []; for (let j = 0; j <= 10; j++) { const t = j / 10; P.push(on(a + w * t, 4.3 - .9 * (w / 34) * (1 - (2 * t - 1) ** 2))); } const c = new THREE.CatmullRomCurve3(P); o.push(rope(P, { ...FAT, seed: 31 + i, up: (t) => inward(c.getPointAt(t)), ribbon: ID.goldRibbon })); }
  for (const h of HANG.slice(0, 5)) o.push(wall(L.deg(h), () => { for (let j = 0; j < 3; j++) lay('holly', V(R - .3, 4.24 - (j % 2) * .1, (j - 1) * .13), V(0, 0, 1), V(-1, 0, 0), 2.6); return [T(bow(ID.ribbon, 2.6), R - .33, 4.3, 0, -Math.PI / 2)]; }));
  const arch = (a, hw, y0, ys, ya, seed) => o.push(wall(a, () => { const P = []; for (const y of [y0, (y0 + ys) / 2]) P.push(V(R - .09, y, -hw)); for (let j = 0; j <= 8; j++) { const t = j / 8 * 2 - 1; P.push(V(R - .09, ys + (ya - ys) * (1 - Math.abs(t) ** 1.7), t * hw)); } for (const y of [(y0 + ys) / 2, y0]) P.push(V(R - .09, y, hw)); return [rope(P, { ...FAT, r: .13, seed, up: V(-1, .02, 0), dress: .34 })]; }));
  L.WINS.forEach((w, i) => arch(w.a, w.hw + .1, w.sill + .1, w.spring, w.apex + .1, 41 + i)); Object.values(L.DOORS).forEach((q, i) => arch(q.a, q.hw + .13, .5, q.spring, q.apex + .12, 47 + i));
  // Presents left by the chairs, and the paper from the ones that could not wait.
  const gifts = (x, z, ry, l) => { const b = []; for (const [w, h, d, id, s, px, py, pz, r, tie] of l) b.push(T(J([parcel(w, h, d, id, s, 0), tie ? ribboned(w, h, d, s, tie, .03) : tied(w, h, d, s, {})]), px, py, pz, r)); o.push(T(J(b).scale(1.25, 1.25, 1.25), x, .004, z, ry)); };
  gifts(L.GIFTS[0][0], L.GIFTS[0][1], .2, [[.46, .3, .38, ID.stars, 51, 0, 0, 0, .1, ID.goldRibbon], [.32, .2, .26, ID.holly, 52, .04, .302, -.02, .5, ID.ribbon], [.3, .34, .3, ID.stripe, 53, .45, 0, .08, -.3, ID.ribbon], [.34, .14, .24, ID.night, 54, -.1, 0, .42, .35, ID.goldRibbon], [.2, .16, .2, ID.kraft, 55, .32, 0, .4, .8]]);
  gifts(L.GIFTS[1][0], L.GIFTS[1][1], -.4, [[.4, .34, .34, ID.holly, 56, 0, 0, 0, .2, ID.ribbon], [.5, .16, .3, ID.night, 57, .1, 0, .38, -.1, ID.goldRibbon], [.24, .2, .22, ID.stars, 58, .02, .342, 0, .6, ID.goldRibbon], [.26, .22, .26, ID.stripe, 59, -.4, 0, .1, .4, ID.ribbon]]);
  gifts(L.GIFTS[2][0], L.GIFTS[2][1], .5, [[.42, .26, .32, ID.stripe, 60, 0, 0, 0, .1, ID.ribbon], [.3, .3, .3, ID.stars, 61, .4, 0, -.05, -.3, ID.goldRibbon], [.26, .12, .2, ID.kraft, 62, 0, .262, 0, .5], [.3, .14, .22, ID.holly, 63, .1, 0, .36, .3, ID.ribbon]]);
  for (const [id, x, z, a, k] of [[ID.stars, -.75, -1.9, .4, 1.9], [ID.holly, 1.15, -1.5, 1.9, 1.7], [ID.stripe, -.2, .9, 2.7, 1.5], [ID.night, .75, 1.9, 1.2, 1.6], [ID.kraft, -1.5, -3.2, .3, 1.4], [ID.holly, -.95, 2.4, .9, 1.4], [ID.stars, 1.5, .5, 2.2, 1.5]]) o.push(T(scrap(id, 60 + a * 9, k, .07), x, .012, z, a));
  const cracker = (id, tie, x, z, a) => { const y = .034, end = (s) => turned([[.012, .1], [.034, .125], [.046, .165], [.043, .165], [.01, .11]], 14, id).scale(1, s, 1); o.push(T(J([turned([[.012, -.1], [.033, -.075], [.034, 0], [.033, .075], [.012, .1]], 14, id), end(1), end(-1), ...[-1, 1].map(s => turned([[.013, s * .1 - .012], [.017, s * .1], [.013, s * .1 + .012]], 10, tie))]).rotateX(Math.PI / 2).scale(1.2, 1.2, 1.2), x, y * 1.2, z, a)); };
  cracker(ID.stars, ID.goldRibbon, -.35, 1.75, .7); cracker(ID.holly, ID.ribbon, .35, .75, 2.2); cracker(ID.night, ID.goldRibbon, 1.0, -.6, 1.3); cracker(ID.stripe, ID.ribbon, -1.1, -.75, .2);
  // By the hearth: boots, and something to toast.
  for (const [bx, bz, a] of [[5.42, -2.02, 1.35], [5.44, -1.86, 1.5], [5.4, -1.62, 1.75], [5.43, -1.46, 1.6]]) o.push(T(boot(.04 * Math.sin(bz * 9)), bx, .055, bz, a));
  o.push(T(pies(), 5.42, .058, 1.72)); { const r = rng(77); o.push(T(turned([[0, .004], [.06, .004], [.085, .05], [.09, .052], [.064, 0], [0, 0]], 24, ID.tin), 5.36, .058, 1.36)); for (let i = 0; i < 11; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * .055; o.push(mallow(5.36 + Math.cos(a) * q, .066 + (i % 3) * .018, 1.36 + Math.sin(a) * q, r() * 6)); } }
  const out = { trim: slim(J(o.filter(Boolean))), cards: cards(), fine: one(3, 1), fine2: one(8, 1), far: one(5, 2.1), holly: slim(holly(4, 5, 1)), cone: cone(1) };
  for (const k in SET) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(SET[k]), 16)); out['at_' + k] = g; SET[k].length = 0; } return out;
}
