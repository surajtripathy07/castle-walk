import * as THREE from 'three';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as L from './layout.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const strip = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); return o; };
export const merge = (list) => mergeGeometries(list.map(strip));
export const box = (x0, x1, y0, y1, z0, z1, r = 0.02) => {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0;
  const g = r ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d);
  return strip(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
};
export const lathe = (pts, seg, at = [0, 0, 0]) => strip(toCreasedNormals(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), 0.7).translate(...at));

// Runs a moulding profile [offset from path, depth towards viewer] along a 2D path, mitred at each corner.
export function sweep(path, profile, map, closed = false) {
  const n = path.length, nor = [];
  for (let i = 0; i < n; i++) {
    const a = path[closed ? (i + n - 1) % n : Math.max(0, i - 1)], b = path[i], c = path[closed ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const t1 = L.norm2(b[0] - a[0], b[1] - a[1]), t2 = L.norm2(c[0] - b[0], c[1] - b[1]);
    const u = t1 || t2, w = t2 || t1, n1 = [-u[1], u[0]], n2 = [-w[1], w[0]], m = L.norm2(n1[0] + n2[0], n1[1] + n2[1]) || n1;
    const k = 1 / Math.max(0.35, m[0] * n1[0] + m[1] * n1[1]); nor.push([m[0] * k, m[1] * k]);
  }
  const at = (i, j) => { const p = path[i % n], q = nor[i % n], f = profile[j]; return map(p[0] + q[0] * f[0], p[1] + q[1] * f[0], f[1]); };
  const turn = (i) => { const p = path[(i + n - 1) % n], q = path[i % n], r = path[(i + 1) % n], u = L.norm2(q[0] - p[0], q[1] - p[1]), w = L.norm2(r[0] - q[0], r[1] - q[1]); return u && w ? u[0] * w[0] + u[1] * w[1] : 1; };
  // Creased normals are solved per run between sharp corners; solved across an arch apex they smear one side's light on to the other.
  const runs = [[]]; for (let i = 0; i < (closed ? n : n - 1); i++) { if (i && turn(i) < .9) runs.push([]); const pos = runs[runs.length - 1]; for (let j = 0; j < profile.length - 1; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); pos.push(...a, ...b, ...c, ...a, ...c, ...d); } }
  return merge(runs.map(pos => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return toCreasedNormals(g, 0.75); }));
}
const roll = (n0, d0, r, a0, a1, k = 5) => Array.from({ length: k + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / k; return [n0 + Math.cos(a) * r, d0 + Math.sin(a) * r]; });
const rod = (r, d = 0, k = 8) => roll(0, d, r, 0, Math.PI * 2, k);
const seg = (a, b, n = 1) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]);

// Path runs right to left so the sweep's left-hand normal points away from the opening.
const opening = (hw, y0, spring, sharp, n = 12, cx = 0) => [[-hw, y0], ...L.archPoints(hw, spring, sharp, n), [hw, y0]].map(([x, y]) => [x + cx, y]);
const JAMB = [[0, -.95], [0, -.62], [.05, -.62], ...roll(.13, -.56, .08, Math.PI, 0.2, 5), [.24, -.5], [.24, -.3], ...roll(.33, -.24, .09, Math.PI, 0.1, 5), [.46, -.2], [.46, -.03], ...roll(.55, .0, .1, Math.PI, 0, 6), [.65, -.02]];

function flat(outer, holes, map) {
  const s = new THREE.Shape(outer.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
  const g = new THREE.ShapeGeometry(s).toNonIndexed(), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...map(p.getX(i), p.getY(i), 0));
  g.computeVertexNormals(); return strip(g);
}
function windowParts(w, map, cx = 0, lights = 3) {
  const trim = [], sharp = 1, apex = L.archApex(w.hw, w.spring, sharp);
  trim.push(sweep(opening(w.hw, w.sill - .45, w.spring, sharp, 12, cx), JAMB, map));
  trim.push(sweep([[cx - w.hw - .7, w.sill - .45], [cx + w.hw + .7, w.sill - .45]], [[.5, -.95], [.02, .02], ...roll(-.06, .08, .09, 1.2, -1.6, 5), [-.2, 0]], map));
  const M = [[-.07, -.97], [-.07, -.84], [-.03, -.76], [.03, -.76], [.07, -.84], [.07, -.97]], lw = 2 * w.hw / lights;
  for (let i = 1; i < lights; i++) trim.push(sweep([[cx - w.hw + i * lw, w.sill - .1], [cx - w.hw + i * lw, w.spring - .5 + (lights === 3 ? .65 : 0)]], M, map));
  for (const ty of [w.sill + (w.spring - w.sill) * .42]) trim.push(sweep([[cx - w.hw, ty], [cx + w.hw, ty]], M, map));
  for (let i = 0; i < lights; i++) { const c = cx - w.hw + (i + .5) * lw, mid = lights === 3 && i === 1;
    trim.push(sweep(L.archPoints(lw / 2, w.spring - .55 + (mid ? .7 : 0), .8, 6).map(([x, y]) => [x + c, y]), M, map));
    trim.push(sweep(L.archPoints(lw / 2, w.sill + (w.spring - w.sill) * .42 - .75, .8, 6).map(([x, y]) => [x + c, y]), M, map)); }
  const circ = (x, y, r, k = 18) => sweep(Array.from({ length: k }, (_, i) => [x + Math.cos(-i / k * 6.2832) * r, y + Math.sin(-i / k * 6.2832) * r]), M, map, true);
  const oy = apex - w.hw * .62; trim.push(circ(cx, oy, w.hw * .3)); for (let i = 0; i < 4; i++) trim.push(circ(cx + Math.cos(i * 1.5708 + .785) * w.hw * .13, oy + Math.sin(i * 1.5708 + .785) * w.hw * .13, w.hw * .12, 10));
  for (const s of [-1, 1]) trim.push(circ(cx + s * w.hw * .5, w.spring + w.hw * .38, w.hw * .2, 12));
  return { trim, hole: opening(w.hw + .62, w.sill - .45, w.spring, sharp, 12, cx), glass: flat(opening(w.hw + .02, w.sill - .2, w.spring, sharp, 12, cx), [], (x, y) => map(x, y, -.93)) };
}

// A row of four-sided carved points along a path. Profile offsets match sweep(): n away from the opening, d out of the wall.
function dogtooth(path, step, w, n0, d0, tipN, tipD, map, keep = () => true) {
  const pos = []; let carry = step / 2;
  for (let i = 0; i < path.length - 1; i++) { const a = path[i], b = path[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], nn = [-t[1], t[0]];
    for (; carry < len; carry += step) { const c = [a[0] + t[0] * carry, a[1] + t[1] * carry]; if (!keep(c)) continue; const inward = Math.abs(tipN) > Math.abs(tipD);
      const P = (u, v, n, d) => map(c[0] + t[0] * u + nn[0] * n, c[1] + t[1] * u + nn[1] * n, d + v), q = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([u, v]) => inward ? P(u, v, n0, d0) : P(u, 0, n0 + v, d0)), tip = P(0, 0, n0 + tipN, d0 + tipD);
      const m = [0, 1, 2].map(k => (q[0][k] + q[2][k]) / 2), out = [0, 1, 2].map(k => tip[k] - m[k]);
      for (let k = 0; k < 4; k++) { const A = q[k], C = q[(k + 1) % 4], e = [0, 1, 2].map(j => C[j] - A[j]), f = [0, 1, 2].map(j => tip[j] - A[j]), N = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], mid = [0, 1, 2].map(j => (A[j] + C[j]) / 2 - m[j]); N[0] * (mid[0] + out[0]) + N[1] * (mid[1] + out[1]) + N[2] * (mid[2] + out[2]) > 0 ? pos.push(...A, ...C, ...tip) : pos.push(...C, ...A, ...tip); } }
    carry -= len; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}
// Low relief: a fan from a raised centre to a flat outline, faceted like cut stone.
function facet(outline, cx, cy, z0, z1, map) { const pos = []; outline.forEach((p, i) => { const q = outline[(i + 1) % outline.length]; pos.push(...map(cx, cy, z1), ...map(cx + p[0], cy + p[1], z0), ...map(cx + q[0], cy + q[1], z0)); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; }
const starPts = (n, r0, r1, rot = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = rot + i * Math.PI / n, r = i % 2 ? r1 : r0; return [Math.sin(a) * -r, Math.cos(a) * r]; });

export function buildArchitecture() {
  const out = {}, B = L.BAY / 2, TOP = 22;
  const wm = (a, b, d) => [-d, b, a];
  {
    const w = windowParts(L.WIN, wm), trim = [...w.trim];
    out.bayWall = merge([flat([[-B, 0], [B, 0], [B, TOP], [-B, TOP]], [w.hole], wm)]); out.bayGlass = w.glass;
    trim.push(sweep([[-B, 0], [B, 0]], [[0, .34], [.5, .34], [.56, .3], [.62, .18], ...roll(.7, .1, .08, 1.5, 3, 4), [.8, 0]], wm));
    trim.push(sweep([[-B, 4.75], [B, 4.75]], [[0, 0], [.04, .1], ...roll(.14, .12, .1, 1.4, -.5, 5).reverse(), [.34, .22], [.42, .22], [.5, 0]], wm));
    for (let i = 0; i < 4; i++) { const c = -2.55 + i * 1.7;
      trim.push(sweep(L.archPoints(.72, 2.9, .9, 8).map(([x, y]) => [x + c, y]), [[-.06, 0], [-.06, .1], ...roll(.02, .12, .07, 3, .2, 5), [.1, .07], [.16, .1], [.2, 0]], wm));
      for (const s of (i ? [1] : [-1, 1])) { trim.push(lathe([[.07, .8], [.12, .82], [.12, .9], [.075, .96], [.065, 1], [.065, 2.62], [.08, 2.64], [.07, 2.7], [.13, 2.86], [.14, 2.95]], 8, [-.1, 0, c + s * .85])); } }
    out.bayTrim = merge(trim);
  }
  {
    const t = [box(-.42, .1, 0, TOP, -.62, .62, .06), box(-.95, .1, 0, .55, -.95, .95, .05), box(-.88, .1, .55, .72, -.88, .88, .07)];
    const shaft = (x, z, r, y1) => { t.push(lathe([[r * 1.5, .7], [r * 1.55, .78], [r * 1.3, .86], [r * 1.2, .92], [r * 1.35, .99], [r, 1.06], [r, 5.3], [r * 1.22, 5.35], [r * 1.22, 5.48], [r, 5.53], [r, y1 - .75], [r * 1.18, y1 - .72], [r * 1.18, y1 - .64], [r, y1 - .6], [r * 1.12, y1 - .4], [r * 1.65, y1 - .12], [r * 1.75, y1 - .1], [r * 1.75, y1], [0, y1]], 14, [x, 0, z])); };
    shaft(-.52, 0, .24, 11.2); shaft(-.4, .42, .15, 11.2); shaft(-.4, -.42, .15, 11.2); shaft(-.14, .72, .12, 12.2); shaft(-.14, -.72, .12, 12.2);
    out.pier = merge(t);
  }
  {
    const arch = L.archPoints(12.35, 11.15, .34, 26), P = [[-.22, -.55], [-.28, -.4], ...roll(-.3, -.2, .13, 1.9, 4.4, 5).reverse(), [-.42, -.16], ...roll(-.5, 0, .17, 4.4, 1.9, 6), [-.42, .16], ...roll(-.3, .2, .13, 4.4, 1.9, 5), [-.28, .4], [-.22, .55], [.1, .6]];
    const id = (x, y, d) => [x, y, d], low = ([, y]) => y > 12 && y < 25.5;
    out.rib = merge([sweep(arch, P, id), ...[-1, 1].map(q => dogtooth(arch, .52, .085, -.36, q * .30, -.13, 0, id, low))]);
    const dl = Math.hypot(12.35, L.BAY / 2), da = L.archPoints(dl, 11.3, .30, 24), P2 = P.map(([a, d]) => [a * .55, d * .42]);
    out.diag = merge([-1, 1].map(s => sweep(da, P2, (x, y, d) => [x / dl * 12.35, y, s * x / dl * L.BAY / 2 + d])));
    const half = L.archPoints(L.BAY / 2, 12.2, .55, 10); out.wallRib = sweep(half, [[-.1, 0], [-.1, .14], ...roll(0, .16, .12, 3, .2, 5), [.16, .1], [.22, 0]], wm);
  }
  {
    const em = (a, b, d) => [a, b, -72 + d], fm = (a, b, d) => [-a, b, -d], om = (a, b, d) => [a, b, 1.2 + d], W = 13;
    const ends = L.ENDWIN.map(w => windowParts(w, em, w.x, w.x ? 3 : 4));
    const rect = [[-W, 0], [W, 0], [W, TOP], [-W, TOP]];
    // The Entrance Hall is behind this wall, so its windows are blind: the same tracery, pressed shallow, over carved panels.
    const bm = (a, b, d) => fm(a, b, d * .36), fw = L.ENDWIN.slice(1).map(w => windowParts(w, bm, w.x, 3));
    const dh = opening(L.DOOR_HW + .8, 0, L.DOOR_SPRING, .6), DJ = [[0, -.62], [0, -.3], ...roll(.1, -.26, .1, 3.1, .2, 5), [.24, -.22], [.24, -.08], ...roll(.36, -.04, .12, 3.1, .2, 5), [.5, -.02], [.5, .1], ...roll(.64, .12, .12, 3, .1, 5), [.8, .1], [.84, 0], [.84, -.05], [1.5, -.05]];
    const stars = L.ENDWIN.slice(1).flatMap(w => [-1, 0, 1].flatMap(i => [[starPts(8, .34, .15), 9.75 + (i ? 0 : .35)], [starPts(4, .34, .13), 7.1]].map(([p, y]) => facet(p, w.x + i * 1.2, y, -.335, -.20, fm))));
    const stops = [-1, 1].flatMap(q => [box(q * 4 - .2, q * 4 + .2, 4.66, 5.34, -.30, .05, .05), facet(starPts(4, .17, .065), q * 4, 5.0, .295, .37, fm)]);
    out.endWall = merge([...fw.map(e => e.glass), ...L.ENDWIN.slice(1).map(w => flat([[w.x - 2.9, 5.2], [w.x + 2.9, 5.2], [w.x + 2.9, 15.6], [w.x - 2.9, 15.6]], [], (a, b) => [a, b, .345])), flat(rect, ends.map(e => e.hole), em), flat(rect, [dh, ...fw.map(e => e.hole)], fm), flat([[-9, 0], [9, 0], [9, 13], [-9, 13]], [dh], om),
      ...[-13, 13].flatMap(x => [[-2, 0], [-72, -70]].map(([z0, z1]) => flat([[z0, 0], [z1, 0], [z1, TOP], [z0, TOP]], [], (a, b) => [x, b, a])))]);
    out.endTrim = merge([...stars, ...stops, ...ends.flatMap(e => e.trim), ...fw.flatMap(e => e.trim),
      ...[fm, om].flatMap(m => [sweep(opening(L.DOOR_HW, 0, L.DOOR_SPRING, .6), DJ, m)]),
      sweep([[-W, 4.75], [W, 4.75]], [[0, 0], [.04, .1], ...roll(.14, .12, .1, 1.4, -.5, 5).reverse(), [.34, .22], [.42, .22], [.5, 0]], em),
      ...[[-W, -4], [4, W]].map(([a, b]) => sweep([[a, 4.75], [b, 4.75]], [[0, 0], [.04, .1], [.2, .24], [.42, .22], [.5, 0]], fm))]);
    {
      const pa = L.archPoints(L.DOOR_HW, L.DOOR_SPRING, .6, 16), t = [], disc = (x, y, r) => sweep(Array.from({ length: 30 }, (_, i) => [x + Math.cos(-i / 30 * 6.2832) * r, y + Math.sin(-i / 30 * 6.2832) * r]), [[-.09, 0], [-.09, .07], ...roll(0, .09, .07, 3, .2, 5), [.09, .06], [.11, 0]], om, true);
      t.push(sweep(pa, [[.84, 0], [.84, .07], [.90, .03], [1.06, .03], [1.10, .10], ...roll(1.17, .13, .07, 3, .1, 5), [1.25, .08], [1.27, 0]], om), dogtooth(pa, .235, .075, .98, .03, 0, .13, om));
      for (const q of [-1, 1]) {
        for (const [n, z, r] of [[.1, -.26, .1], [.36, -.04, .12], [.64, .12, .12]]) { const at = [q * (L.DOOR_HW + n), 0, 1.2 + z]; t.push(lathe([[r, 4.62], [r * 1.35, 4.66], [r * 1.35, 4.72], [r * 1.05, 4.76], [r * 1.15, 4.92], [r * 1.75, 5.1], [r * 1.85, 5.12], [r * 1.85, 5.24], [r, 5.26]], 14, at), lathe([[r * 2, 0], [r * 2, .22], [r * 1.5, .3], [r * 1.6, .38], [r * 1.1, .48], [r, .5]], 14, at)); for (let k = 0; k < 7; k++) { const a = -.3 + k / 6 * 3.74, l = new THREE.SphereGeometry(1, 8, 6); l.scale(.035, .12, .03).rotateX(.35).rotateY(1.5708 - a).translate(at[0] + Math.cos(a) * r * 1.45, 4.98, at[2] + Math.sin(a) * r * 1.45); t.push(strip(l)); } }
        // Label stops and spandrel roundels: the moon on one side, the floor's eight-point star on the other.
        const X = q * 3.92, Y = 8.45; t.push(disc(X, Y, .66), disc(q * 3.56, 4.98, .24), facet(starPts(4, .2, .07), q * 3.56, 4.98, .02, .10, om), ...(q > 0 ? [facet(starPts(8, .56, .25), X, Y, .02, .20, om)] : [])); for (let k = 0; k < 4; k++) t.push(facet(starPts(4, .11, .035), X + q * [.95, .55, -.2, .9][k] * .55, Y + [-1.15, -1.55, 1.05, 1.0][k], .01, .05, om));
        if (q < 0) { const sh = new THREE.Shape(); sh.absarc(0, 0, .47, 1.0, 5.28, false); sh.absarc(.22, 0, .40, 4.95, 1.33, true); t.push(strip(new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelSize: .05, bevelThickness: .07, bevelSegments: 3, curveSegments: 24 }).translate(X, Y, 1.21)), facet(starPts(5, .16, .07), X + .27, Y + .02, .01, .09, om)); }
      }
      t.push(facet(starPts(8, .30, .14), 0, L.archApex(L.DOOR_HW, L.DOOR_SPRING, .6) + .60, .16, .34, om)); out.portal = merge(t); out.portalTrim = sweep(opening(L.DOOR_HW, 0, L.DOOR_SPRING, .6), DJ, om);
    }
    out.endGlass = merge(ends.map(e => e.glass));
  }
  {
    const s = []; for (let i = 0; i < L.DAIS_STEPS; i++) s.push(box(-13, 13, i * L.DAIS_RISE - (i ? 0 : .1), (i + 1) * L.DAIS_RISE, -72.2, L.DAIS_Z - i * L.DAIS_TREAD, .025));
    out.dais = merge(s);
  }
  {
    const E = L.ENT, X = E.vest, t = [], tr = [], mb = [], Y1 = L.LANDING, LX = L.LANDING_X;
    // Each wall's map takes (along, up, out of the wall) so openings and mouldings are drawn once.
    const far = (a, b, d) => [-a, b, E.z1 - d], west = (a, b, d) => [E.x0 + d, b, -a], east = (a, b, d) => [E.x1 - d, b, a], near = (a, b, d) => [a, b, E.z0 + d];
    const grown = (hw, y0, sp, sh, g, cx) => { const R = hw * (1 + sh) + g, h2 = hw + g; return opening(h2, y0, sp, R / h2 - 1, 12, cx); };
    const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    const tunnel = (hw, y0, sp, map, d0, d1) => { const p = opening(hw, y0, sp, .6, 12, 0), pos = [], N = Math.ceil(Math.abs(d1 - d0) / 1.5); for (let k = 0; k < N; k++) for (let i = 0; i < p.length - 1; i++) { const z0 = d0 + (d1 - d0) * k / N, z1 = d0 + (d1 - d0) * (k + 1) / N, A = map(...p[i], z0), B2 = map(...p[i + 1], z0), C = map(...p[i + 1], z1), D = map(...p[i], z1); pos.push(...A, ...B2, ...C, ...A, ...C, ...D); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return toCreasedNormals(g, .6); };
    for (const s of [-1, 1]) { t.push(flat([[0, 0], [E.z0 - 1.2, 0], [E.z0 - 1.2, 13], [0, 13]], [], (a, b) => [s * X, b, 1.2 + a])); t.push(lathe([[.42, 0], [.42, .5], [.3, .62], [.24, .7], [.24, 6.8], [.3, 6.9], [.45, 7.2], [.45, 7.35], [0, 7.35]], 12, [s * (X - .25), 0, 4.6])); t.push(box(s * X - .3, s * X + .3, 0, 13, E.z0 - .3, E.z0 + .22, .04)); }
    t.push(sweep(L.archPoints(X - .3, 7.3, .1, 14), [[-.2, -.3], ...roll(-.22, 0, .22, 4.4, 1.9, 6), [-.2, .3], [.2, .3]], (x, y, d) => [x, y, 4.6 + d]), flat([[-X, 1.2], [X, 1.2], [X, E.z0], [-X, E.z0]], [], (a, b) => [a, 12.6, b]));
    const H = L.HOUR, hole = (cx) => opening(H.hw, H.y0, H.spring, .6, 12, cx);
    t.push(flat(rect(E.x0, -X, 0, E.top), L.HOURS.map(h => hole(h.x)), near), flat(rect(X, E.x1, 0, E.top), [], near), flat(rect(-X, X, 12.6, E.top), [], near));
    t.push(flat(rect(-E.x1, -E.x0, 0, E.top), [grown(E.corHW, 0, 2.9, .6, .64, 0)], far));
    t.push(flat(rect(-E.z1, -E.z0, 0, E.top), [grown(E.upHW, Y1, Y1 + 2.6, .6, .64, -E.upZ)], west));
    t.push(flat(rect(E.z0, E.z1, 0, E.top), [opening(L.DOOR_HW + .8, 0, L.DOOR_SPRING, .6, 12, E.frontZ)], east));
    t.push(flat(rect(E.x0, E.x1, E.z0, E.z1), [], (a, b) => [a, E.top, b]));
    const cor = (a, b, d) => far(a, b, d), up = (a, b, d) => west(a - E.upZ, b, d);
    t.push(tunnel(E.corHW, 0, 2.9, cor, -.94, -(E.corEnd - E.z1)), flat(opening(E.corHW, 0, 2.9, .6), [], (a, b) => [a, b, E.corEnd]));
    t.push(tunnel(E.upHW, Y1, Y1 + 2.6, up, -.94, E.upEnd - E.x0), flat(opening(E.upHW, Y1, Y1 + 2.6, .6), [], (a, b) => [E.upEnd, b, E.upZ + a]));
    for (const h of L.HOURS) { const m = (a, b, d) => near(a + h.x, b, d), n0 = opening(H.hw, H.y0, H.spring, .6);
      t.push(tunnel(H.hw, H.y0, H.spring, m, .02, -H.depth), flat(n0, [], (a, b) => m(a, b, -H.depth)));
      tr.push(box(h.x - H.hw - .16, h.x + H.hw + .16, H.y0 - .14, H.y0, E.z0 - H.depth - .12, E.z0 + .17, .03), sweep(n0, [[0, -.10], [0, .04], ...roll(.07, .06, .06, 3, .2, 5), [.15, .04], [.17, .09], [.22, .07], [.23, 0]], m), facet(starPts(8, .17, .075), h.x, L.archApex(H.hw, H.spring, .6) + .46, .01, .09, near)); }
    out.entrance = merge(t);
    tr.push(sweep(opening(E.corHW, 0, 2.9, .6), JAMB, cor), sweep(opening(E.upHW, Y1, Y1 + 2.6, .6), JAMB, up));
    for (const z of [-4.5, -8, -11.5]) tr.push(sweep(opening(E.corHW, 0, 2.9, .6), [[.1, -.2], [-.12, -.16], [-.16, 0], [-.12, .16], [.1, .2]], (a, b, d) => cor(a, b, z + d)));
    for (const z of [-3.4, -6.8]) tr.push(sweep(opening(E.upHW, Y1, Y1 + 2.6, .6), [[.1, -.2], [-.12, -.16], [-.16, 0], [-.12, .16], [.1, .2]], (a, b, d) => up(a, b, z + d)));
    const base = [[0, 0], [0, .12], [.34, .12], [.4, .08], [.44, 0]], run = (p0, p1, m) => { tr.push(sweep([[p0, 0], [p1, 0]], base, m)); for (const p of [p0, p1]) tr.push(flat(base.map(([n, d]) => [d, n]), [], (d, b) => m(p, b, d))); };
    run(E.x0, -X - .3, near); run(X + .3, E.x1, near); run(-E.x1, -2.5, far); run(2.5, -E.footX, far); run(-9.0 + 2.1, -E.z0, west); run(-E.stairZ, -9.0, west); run(E.z0, E.frontZ - 3.5, east); run(E.frontZ + 3.5, E.z1, east);
    for (const [x, z] of L.ENT_COLS) tr.push(lathe([[.40, 0], [.40, .4], [.28, .55], [.2, .62], [.2, 5.2], [.27, 5.28], [.27, 5.4], [.2, 5.46], [.2, E.top]], 12, [x, 0, z]));
    for (let i = 0; i < E.steps; i++) mb.push(box(E.x0, E.footX - i * E.run + .03, (i + 1) * E.rise - .05, (i + 1) * E.rise, E.stairZ - .04, E.z1, .016), box(E.x0, E.footX - i * E.run, i * E.rise, (i + 1) * E.rise - .05, E.stairZ, E.z1, 0));
    const sl = E.rise / E.run, slope = (h) => [[E.footX + .1, h + E.rise * .7], [LX, Y1 + h + E.rise * .7], [E.x0 - .03, Y1 + h + E.rise * .7]].map(([x, y]) => [-x, y]), side = (z) => (a, b, d) => [-a, b, z + d];
    for (const z of [E.stairZ + .12, E.z1 - .16]) { mb.push(sweep(slope(.92), [[0, -.14], [.06, -.15], [.12, -.08], [.14, 0], [.12, .08], [.06, .15], [0, .14], [0, -.14]], side(z)), sweep(slope(.02), [[0, -.12], [.07, -.12], [.07, .12], [0, .12]], side(z)));
      const N = Math.round((E.footX - E.x0) / .26); for (let i = 1; i < N; i++) { const x = E.footX - i * .26, flightY = (E.footX - x) * sl, y = Math.min(Y1, flightY) + .12, under = Math.min(Y1, flightY + .1 * sl) + .92 + E.rise * .7 + .02, k = (under - y) / .86; mb.push(lathe([[.065, 0], [.065, .07], [.035, .1], [.05, .2], [.068, .32], [.05, .45], [.03, .56], [.035, .72], [.06, .76], [.06, .86]].map(([r, v]) => [r, v * k]), 10, [x, y, z])); } }
    for (const z of [E.stairZ + .12, E.z1 - .3]) for (const [x, y] of [[E.footX + .22, 0], [LX, Y1]]) mb.push(box(x - .22, x + .22, y, y + 1.35, z - .22, z + .22, .03), box(x - .28, x + .28, y + 1.35, y + 1.45, z - .28, z + .28, .03), lathe([[.17, 1.45], [.17, 1.48], [.13, 1.52], [.09, 1.56], ...Array.from({ length: 19 }, (_, i) => { const a = -1.15 + i / 18 * 2.72; return [Math.max(0, Math.cos(a)) * .235, 1.80 + Math.sin(a) * .235]; })], 36, [x, y, z]));
    // A smooth string over the raw step ends, with a raised raking panel.
    const skin = (h0, d) => flat([[-E.footX - .04, 0], [-E.x0, 0], [-E.x0, Y1 + h0], [-LX, Y1 + h0], [-E.footX - .04, h0 + .1]], [], (a, b) => [-a, b, E.stairZ - d]); mb.push(skin(.04, .07));
    mb.push(sweep([[-E.footX + 1.6, .35], [-E.x0 - .5, .35], [-E.x0 - .5, Y1 - .45], [-LX + .2, Y1 - .45], [-E.footX + 1.6, .42]].reverse(), [[-.05, 0], [-.04, .04], [.04, .04], [.05, 0]], (a, b, d) => [-a, b, E.stairZ - .07 - d], true));
    for (let i = 0; i < 12; i++) tr.push(box(E.x0 - (i + 1) * .86 + .006, E.x0 - i * .86 - .006 + (i ? 0 : .04), Y1 - .3, Y1 + .004, E.upZ - (i < 2 ? 2.4 : 2), E.upZ + (i < 2 ? 2.4 : 2), .012)); out.entranceTrim = merge(tr); out.marble = merge(mb);
  }
  {
    // One small closed door, set on the face of a wall behind its own moulded frame; every passage that ends, ends at one of these.
    const hw = .85, sp = 2.05, N = 4, o = opening(hw, 0, sp, .6), z = .07, apex = L.archApex(hw, sp, .6), top = (x) => { const R = hw * 1.6, c = R - hw; return sp + Math.sqrt(Math.max(0, R * R - (Math.abs(x) + c) ** 2)); };
    const wood = []; for (let i = 0; i < N; i++) { const x0 = -hw + i * 2 * hw / N + .005, x1 = x0 + 2 * hw / N - .01, pts = [[x0, .02], [x1, .02]]; for (let k = 0; k <= 6; k++) { const x = x1 + (x0 - x1) * k / 6; pts.push([x, top(x)]); } wood.push(flat(pts, [], (a, b) => [a, b, z])); } wood.push(flat(o, [], (a, b) => [a, b, z - .03])); out.smallWood = merge(wood);
    const fe = []; for (const y of [.55, 1.95]) { fe.push(box(-hw + .03, hw - .22, y - .055, y + .055, z, z + .03, .01)); for (let i = 0; i < 6; i++) fe.push(new THREE.SphereGeometry(.028, 8, 5).translate(-hw + .12 + i * .25, y, z + .035)); for (const d of [-1, 1]) fe.push(sweep(Array.from({ length: 12 }, (_, i) => { const u = i / 11, r = .15 * (1 - .75 * u), a = u * 4.6; return [hw - .25 + r * Math.sin(a), y + d * (.15 - r * Math.cos(a))]; }), rod(.018, 0, 6), (a, b, d2) => [a, b, z + .02 + d2])); }
    fe.push(new THREE.TorusGeometry(.10, .017, 8, 20).translate(hw - .2, 1.18, z + .05), new THREE.SphereGeometry(.04, 8, 6).translate(hw - .2, 1.28, z + .03)); out.smallIron = merge(fe);
    const fr = [sweep(o, [[0, 0], [0, .16], [.05, .2], ...roll(.13, .2, .07, 3, .2, 5), [.22, .14], [.3, .12], [.34, .05], [.34, 0]], (a, b, d) => [a, b, d]), box(-hw - .35, hw + .35, 0, .035, 0, .34, .01)]; out.smallFrame = merge(fr);
    const num = []; const bar = (x0, y0, x1, y1, w) => { const l = Math.hypot(x1 - x0, y1 - y0); num.push(new THREE.BoxGeometry(w, l, .05).rotateZ(-Math.atan2(x1 - x0, y1 - y0)).translate((x0 + x1) / 2, (y0 + y1) / 2, .09)); };
    bar(-.26, -.17, -.02, .17, .055); bar(-.26, .17, -.02, -.17, .055); bar(.17, -.17, .17, .17, .06); for (const y of [-.17, .17]) bar(.08, y, .26, y, .04); out.eleven = box(-.46, .46, -.29, .29, 0, .07, .02).translate(0, apex + .72, 0); out.elevenNum = merge(num.map(strip)).translate(0, apex + .72, 0);
  }
  return out;
}

// Four giant hourglasses: brass frame, blown glass, and the cut stones heaped in each bulb. Returns gem placements rather than merged gems.
export function buildHourglass(dense) {
  const H = L.HOUR, y0 = H.glass0, h = H.glassH, cap = (y, s) => lathe([[0, 0], [.53, 0], [.55, .02], [.55, .06], [.50, .085], [.47, .13], [.40, .165], [0, .165]].map(([r, v]) => [r, v * s]), 40, [0, y, 0]), N = 48;
  const post = (x, z) => lathe([[.05, 0], [.05, .08], [.03, .12], [.026, h * .25], [.045, h * .27], [.026, h * .29], [.024, h * .49], [.055, h * .5], [.024, h * .51], [.026, h * .71], [.045, h * .73], [.026, h * .75], [.03, h - .12], [.05, h - .08], [.05, h]], 12, [x, y0, z]);
  const ring = (t, r) => new THREE.TorusGeometry(L.hourR(t) + .008, r, 8, 40).rotateX(Math.PI / 2).translate(0, y0 + t * h, 0);
  const frame = merge([cap(y0 - .165, 1), cap(y0 + h + .165, -1), post(.47, -.16), post(-.47, -.16), post(0, -.49), ring(.5, .022), ring(.02, .018), ring(.98, .018), lathe([[.16, 0], [.10, .03], [.05, .09], [.09, .15], [.10, .20], [.06, .27], [.015, .33], [0, .40]], 24, [0, y0 + h + .165, 0])]);
  const glass = lathe(Array.from({ length: N + 1 }, (_, i) => [L.hourR(i / N), y0 + i / N * h]), 40);
  const gem = new THREE.LatheGeometry([[0, -1], [1, .1], [.62, .55], [0, .55]].map(p => new THREE.Vector2(...p)), 6).toNonIndexed(); gem.computeVertexNormals();
  // Two heaps per glass: earned points below, rounded on top; the rest waiting above, hollowed where they drain.
  const r = L.rng(41), span = (fill) => [[.045, .045 + fill * .38, 1], [.53, .98 - fill * .40, -1]], crown = (k, q) => k > 0 ? .10 * (1 - q * q) : -.13 * (1 - q);
  const heaps = L.HOURS.map(({ fill }) => { const out = [], s = .040 * Math.sqrt(620 / dense);
    for (const [t0, t1, k] of span(fill)) for (let i = 0; i < dense; i++) { const top = i < dense * .3, t = top ? t1 : t0 + (t1 - t0) * Math.pow(r(), .8), R = Math.min(L.hourR(t), L.hourR(t - .02)) - s; if (R < .012) continue; const q = top ? Math.sqrt(r()) : .84 + .16 * r(), a = r() * 6.2832;
      out.push([Math.cos(a) * R * q, y0 + t * h + (top ? crown(k, q) + (r() - .5) * .03 : 0), Math.sin(a) * R * q, r() * 6.3, r() * 6.3, r() * 6.3, s * (.8 + r() * .45)]); }
    return out; });
  const cores = L.HOURS.map(({ fill }) => merge(span(fill).map(([t0, t1, k]) => { const p = [[0, y0 + t0 * h]]; for (let i = 0; i <= 6; i++) { const t = t0 + (t1 - t0) * i / 6; p.push([Math.max(.01, L.hourR(t) - .075), y0 + t * h - .02]); } for (const q of [.6, .3, 0]) p.push([q * L.hourR(t1), y0 + t1 * h + crown(k, q) - .03]); const g = new THREE.LatheGeometry(p.map(v => new THREE.Vector2(...v)), 28).toNonIndexed(); return g; })));
  return { frame: strip(frame), glass, gem: strip(gem), heaps, cores };
}
// Light escaping round a shut door: a bright hairline under it, a spill across the floor, and slits beside it. uv.y 0 is at the door.
export function buildLeak(hw, z, reach, y, slits, top, seams = []) {
  const g = [], quad = (a, b, c, d, kind) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3)); q.setAttribute('aK', new THREE.Float32BufferAttribute([0, 0, kind, 1, 0, kind, 1, 1, kind, 0, 0, kind, 1, 1, kind, 0, 1, kind], 3)); g.push(q); };
  const W = hw * 1.5; quad([-W, y, z], [W, y, z], [W, y, z + reach], [-W, y, z + reach], 0); quad([-hw, y - .012, z + .012], [hw, y - .012, z + .012], [hw, y + .03, z + .012], [-hw, y + .03, z + .012], 1);
  for (const x of slits) quad([x - .16, y, z + .02], [x + .16, y, z + .02], [x + .16, top, z + .02], [x - .16, top, z + .02], 2);
  for (const x of seams) quad([x - .05, y, z - .02], [x + .05, y, z - .02], [x + .05, top - .1, z - .02], [x - .05, top - .1, z - .02], 3); return mergeGeometries(g);
}

export function buildFurniture(q) {
  const o = {}, len = L.TABLE_Z0 - L.TABLE_Z1, zc = (L.TABLE_Z0 + L.TABLE_Z1) / 2, hw = L.TABLE_HW;
  const tb = [];
  for (let i = 0; i < 4; i++) tb.push(box(-hw + i * hw / 2 + .0015, -hw + (i + 1) * hw / 2 - .0015, .725, .8, -len / 2, len / 2, .004));
  for (const s of [-1, 1]) { tb.push(box(s * .5 - .03, s * .5 + .03, .62, .725, -len / 2 + .3, len / 2 - .3, .01));
    tb.push(box(s * L.BENCH_OFF - .17, s * L.BENCH_OFF + .17, .41, .46, -len / 2 + .1, len / 2 - .1, .018)); }
  tb.push(box(-.06, .06, .16, .26, -len / 2 + .6, len / 2 - .6, .015));
  for (let i = 0; i <= 15; i++) { const z = len / 2 - .7 - i * (len - 1.4) / 15; tb.push(box(-.4, .4, 0, .09, z - .07, z + .07, .02), box(-.46, .46, .62, .73, z - .06, z + .06, .02));
    for (const s of [-1, 1]) { tb.push(lathe([[.05, .09], [.085, .14], [.085, .2], [.045, .25], [.08, .38], [.085, .44], [.05, .56], [.07, .6], [.07, .64]], 10, [s * .24, 0, z])); tb.push(box(s * L.BENCH_OFF - .13, s * L.BENCH_OFF + .13, 0, .42, z - .03, z + .03, .012)); } }
  o.table = merge(tb).translate(0, 0, zc);
  const y0 = L.DAIS_Y, ht = [box(-L.HIGH_HX, L.HIGH_HX, .78, .86, -.55, .55, .015), box(-L.HIGH_HX + .2, L.HIGH_HX - .2, .05, .78, .3, .36, .01)];
  for (let i = 0; i <= 12; i++) ht.push(box(-7.7 + i * 15.4 / 12 - .07, -7.7 + i * 15.4 / 12 + .07, .02, .78, .28, .44, .03)); ht.push(box(-7.9, 7.9, 0, .14, .26, .46, .03), box(-7.9, 7.9, .68, .78, .28, .43, .02));
  o.high = merge(ht).translate(0, y0, L.HIGH_Z);
  o.cloth = buildCloth().translate(0, y0, L.HIGH_Z); o.clothTop = box(-L.HIGH_HX - .02, L.HIGH_HX + .02, .858, .872, -.5, .585, .006).translate(0, y0, L.HIGH_Z);
  const gothicBack = (w, h, k) => [sweep([[w, .5], ...L.archPoints(w, h, 1, 8).reverse(), [-w, .5]].reverse(), rod(k, 0, 8), (a, b, d) => [a, b, d]), flat([[-w, .5], [w, .5], ...L.archPoints(w, h, 1, 8).reverse()], [], (a, b) => [a, b, 0])];
  const chair = (w, h, k = .045) => [...gothicBack(w, h, k), box(-w, w, .44, .5, 0, .52, .02), ...[-1, 1].flatMap(s => [box(s * w - .035, s * w + .035, 0, h, -.04, .04, .015), box(s * w - .035, s * w + .035, 0, .7, .44, .51, .015), box(s * w - .045, s * w + .045, .68, .73, 0, .54, .015), lathe([[.0, h + .22], [.05, h + .16], [.03, h + .1], [.055, h + .04], [.04, h]], 8, [s * w, 0, 0])])];
  const inner = (w, h) => [-1, 1].flatMap(s => [sweep([[-w * .4, .62], ...L.archPoints(w * .4, h - w * .9, 1, 6), [w * .4, .62]].map(([x, y]) => [x + s * w * .46, y]), rod(.016, .02, 5), (a, b, d) => [a, b, d])]).concat(sweep(Array.from({ length: 14 }, (_, i) => [Math.cos(-i / 14 * 6.2832) * w * .26, h + w * .62 + Math.sin(-i / 14 * 6.2832) * w * .26]), rod(.016, .02, 5), (a, b, d) => [a, b, d], true));
  o.chair = merge([...chair(.3, 1.35), ...inner(.3, 1.35)]); { const t = chair(.50, 2.15, .075), [back] = t.splice(1, 1); o.throne = merge([...t, ...inner(.50, 2.15)]); o.throneBack = strip(back); } 
  const S = q ? 28 : 16;
  o.plate = lathe([[0, .012], [.075, .012], [.085, .016], [.098, .024], [.128, .027], [.134, .031], [.136, .026], [.1, .012], [.08, 0], [0, 0]], S);
  o.goblet = lathe([[0, .012], [.0, .0], [.042, 0], [.044, .006], [.02, .014], [.009, .026], [.008, .05], [.016, .058], [.008, .066], [.01, .076], [.03, .09], [.041, .115], [.043, .15], [.046, .178], [.043, .178], [.038, .12], [.0, .095]], Math.round(S * .7));
  o.jug = lathe([[0, 0], [.07, 0], [.075, .012], [.04, .03], [.05, .05], [.1, .1], [.115, .16], [.1, .22], [.055, .28], [.05, .33], [.07, .37], [.064, .37], [.044, .33], [0, .3]], S);
  o.bowl = lathe([[0, .09], [.0, 0], [.09, 0], [.09, .012], [.03, .03], [.03, .06], [.12, .085], [.2, .13], [.235, .16], [.22, .16], [.12, .1], [0, .09]], S);
  o.cutlery = merge([box(-.004, .004, 0, .006, -.1, .06, 0), box(-.011, .011, 0, .005, .06, .11, 0)]);
  {
    const arm = (r, y1) => sweep(Array.from({ length: 12 }, (_, i) => { const a = i / 11 * Math.PI; return [r * (1 - Math.cos(a)) / 2, y1 - .04 - Math.sin(a) * .13 - (1 - i / 11) * .10]; }), rod(.011, 0, 6), (a, b, d) => [a, b, d]);
    const cup = (x, y) => lathe([[0, y - .04], [.016, y - .035], [.02, y - .015], [.046, y - .006], [.048, y], [.024, y + .004], [.024, y + .03], [0, y + .03]], 12, [x, 0, 0]);
    const p = [lathe([[0, 0], [.12, 0], [.125, .012], [.09, .03], [.035, .05], [.02, .09], [.04, .13], [.018, .17], [.016, .32], [.038, .37], [.018, .41], [.014, .54], [.03, .57], [0, .58]], 16)];
    for (const r of [.16, .30]) { const y = r > .2 ? .46 : .52, a = arm(r, y); p.push(a, a.clone().rotateY(Math.PI), cup(r, y), cup(-r, y)); } p.push(cup(0, .60)); o.candelabrum = merge(p);
    o.torch = merge([box(-.05, .05, -.55, .3, -.14, .14, .03), box(-.42, 0, -.06, 0, -.03, .03, .01), box(-.36, 0, -.42, -.36, -.025, .025, .01), lathe([[0, -.5], [.03, -.46], [.05, -.2], [.10, .02], [.17, .2], [.185, .22], [.17, .23], [.12, .08], [0, .04]], 12, [-.42, 0, 0]), lathe([[.175, .10], [.2, .12], [.175, .14]], 12, [-.42, 0, 0])]);
    o.bannerPole = merge([new THREE.CylinderGeometry(.04, .04, 2.5, 12).rotateX(Math.PI / 2), new THREE.SphereGeometry(.09, 12, 8).translate(0, 0, 1.28), new THREE.SphereGeometry(.09, 12, 8).translate(0, 0, -1.28), box(0, .5, -.03, .03, -.03, .03, .01)]);
  }
  const leaf = [], N = 5, W = L.DOOR_HW;
  for (let i = 0; i < N; i++) leaf.push(box(i * W / N + .006, (i + 1) * W / N - .006, .035, 9, -.07, .07, .018));
  for (const y of [.35, 2.9, 5.1]) leaf.push(box(.02, W - .02, y - .17, y + .17, .04, .13, .03), box(.02, W - .02, y - .17, y + .17, -.13, -.04, .03));
  leaf.push(box(.02, W - .012, .035, 9, -.03, .03, 0));
  o.leaf = merge(leaf);
  // Closes the seam and sill of doors that never open: a cover strip on the hall side, a solid backing outside.
  o.seal = merge([box(-.07, .07, .035, 9, .05, .115, .02), box(-W - .5, W + .5, -.02, 9, -.30, -.20, 0)]);
  const iron = [], inX = (y) => y < L.DOOR_SPRING ? 0 : W + 1.5 - Math.sqrt(16 - (y - L.DOOR_SPRING) ** 2);
  const stud = (x, y, z, r) => iron.push(new THREE.SphereGeometry(r, 8, 6).scale(1, 1, .75).translate(x, y, z));
  // Forged scroll: leaves the strap along its length, then winds in on itself and thins to the tip.
  const curl = (x, y, dx, dy, k, z) => { const pts = Array.from({ length: 16 }, (_, i) => { const t = i / 15, r = 1 - .78 * t, a = t * 5.0; return [x + dx * k * r * Math.sin(a) * 1.15, y + dy * k * (1 - r * Math.cos(a))]; }); iron.push(sweep(pts, [[-.032, 0], [-.026, .03], [.026, .03], [.032, 0]], (a1, b1, d) => [a1, b1, z + Math.sign(z) * d]), sweep(pts, [[.032, 0], [-.032, 0]], (a1, b1, d) => [a1, b1, z + Math.sign(z) * d])); stud(...pts[15], z, .05); };
  for (const s of [-1, 1]) { const z = s * .09;
    for (const y of [.95, 4.0, 6.35]) { const x0 = inX(y) + (y > 5 ? .1 : 0), x1 = 2.12, n = Math.round((x1 - x0) / .27);
      iron.push(box(x0, x1, y - .085, y + .085, z - .035, z + .035, .016), box(x0, x1, y - .035, y + .035, z - .05, z + .05, .012));
      for (const d of [-1, 1]) { for (const x of y > 5 ? [1.0, 1.62] : [.42, 1.02, 1.62]) curl(x, y + d * .06, 1, d, .21, z); curl(1.98, y + d * .02, 1, d, .17, z); }
      iron.push(facet([[.28, 0], [0, .11], [-.2, 0], [0, -.11]].map(([a1, b1]) => s > 0 ? [a1, b1] : [a1, -b1]), x1 + .05, y, s * .10, s * .16, (a1, b1, d) => [a1, b1, d])); for (let i = 0; i <= n; i++) stud(x0 + .07 + i * (x1 - x0 - .14) / n, y, s * .14, .042); }
    iron.push(new THREE.TorusGeometry(.23, .032, 10, 32).translate(2.14, 1.86, s * .18), lathe([[0, .10], [.05, .09], [.07, .05], [.13, .04], [.15, 0]], 16).rotateX(s * 1.5708).translate(2.14, 2.1, s * .08)); const st = starPts(8, .24, .15).map(([a1, b1]) => s > 0 ? [a1, b1] : [-a1, b1]); iron.push(facet(st, 2.14, 2.1, s * .085, s * .13, (a1, b1, d) => [a1, b1, d]));
    for (let i = 0; i < N; i++) for (const y of [.35, 1.95, 2.45, 2.9, 3.35, 4.75, 5.1, 5.55, 7.1, 7.65, 8.2]) { const x = (i + .5) * W / N; if (x < inX(y) + .16 || (x > 1.9 && y > 1.5 && y < 2.4)) continue; stud(x, y, s * (y === .35 || y === 2.9 || y === 5.1 ? .135 : .075), .036); } }
  o.iron = merge(iron);
  o.candle = lathe([[0, .985], [.6, .975], [.86, 1.0], [1, .985], [1, .0], [.9, -.015], [0, -.015]], q ? 9 : 6);
  return o;
}

const BANNER_W = 2.0, BANNER_H = 7.2;
// A short drop of house cloth over the end of a table, cut from the emblem part of the same artwork.
export function buildPennant() { const g = new THREE.PlaneGeometry(.52, .66, 1, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < 4; i++) { const v = .5 - p.getY(i) / .66; u.setXY(i, u.getX(i), .175 + v * .39); } g.translate(0, -.33, 0); return g; }
// Hangs in the z/y plane facing -x, swallow-tailed; uv carries the artwork.
export function buildBanner() {
  const nu = 40, nv = 60, p = [], uv = [], idx = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, tail = v * (BANNER_H - .9 + .9 * Math.abs(u * 2 - 1)); const s = u * 2 - 1, k = .25 + v * .75; p.push(-(Math.sin(s * 8.2 + Math.sin(v * 3) * .5) * .045 + Math.sin(s * 3.1 + 1) * .07) * k - .02 * Math.sin(v * 9), -tail, -s * BANNER_W / 2 * (1 - .05 * k)); uv.push(u, tail / BANNER_H); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function buildCloth() {
  const X = L.HIGH_HX + .02, panel = (len, nx, at, seed) => { const ny = 16, p = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const x = (i / nx - .5) * len, t = j / ny, a = x + seed; const ph = a * 17 + 1.3 * Math.sin(a * 1.13) + .9 * Math.sin(a * 2.9 + 1) + t * .6 * Math.sin(a * 2.2); const ridge = .5 + .5 * Math.sin(ph), fine = .5 + .5 * Math.sin(ph * 2.3 + 2); const dep = Math.pow(t, .75) * (.105 * ridge + .022 * fine * t) * (.7 + .3 * Math.sin(a * 1.3)); p.push(...at(x, .872 - Math.min(1, t * 1.02) * (.845 - .022 * ridge), dep + Math.sin(Math.min(1, t * 12) * 1.5708) * .012)); }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + nx + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  return merge([panel(2 * X, 900, (x, y, d) => [x, y, .575 + d], 0), panel(1.08, 60, (x, y, d) => [X + d, y, .04 - x], 3), panel(1.08, 60, (x, y, d) => [-X - d, y, .04 + x], 7)]);
}
