// Christmas things for the four houses, all in one material: uv.x = id * 8 + 4 + metres, uv.y = metres. xq_shade.js reads the id.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
export const ID = { kraft: 0, string: 1, emerald: 2, maroon: 3, twins: 4, sockL: 5, sockR: 6, stars: 7, night: 8, holly: 9, stripe: 10, white: 11, cat: 12, flute: 13, frog: 14, orange: 15, ribbon: 16, pie: 17, tin: 18, handle: 19, twig: 20, mustard: 21, violet: 22, card: 23, gold: 24, fudge: 25, scarlet: 26, navy: 27, leaf: 28, berry: 29, goldRibbon: 30 };
export const SHEET = 32, RIB = 64;
const rng = (s) => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
const E = new THREE.Euler();
export const T = (g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
export const slim = (g) => mergeVertices(g, 2e-4);
export const J = (l) => mergeGeometries(l.flat(9).filter(Boolean).map(g => g.index ? g.toNonIndexed() : g));
// A grid whose uv is given in metres by q(u, v).
export function grid(nu, nv, f, id, q) {
  const p = [], uv = [], ix = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, w = q(u, v); p.push(...f(u, v)); uv.push(id * 8 + 4 + w[0], w[1]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export function tube(pts, r, id, { seg = 24, sides = 5, closed = false } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed, 'catmullrom', .5), F = c.computeFrenetFrames(seg, closed), len = c.getLength(), rad = typeof r === 'function' ? r : () => r;
  return grid(sides, seg, (u, v) => { const o = c.getPointAt(Math.min(1, v)), k = Math.min(seg, Math.round(v * seg)), a = -u * 6.2832, R = rad(v); return o.addScaledVector(F.normals[k], Math.cos(a) * R).addScaledVector(F.binormals[k], Math.sin(a) * R).toArray(); }, id, (u, v) => [u * rad(v) * 6.28, v * len]);
}
export const turned = (pts, seg, id) => { let L = 0; const s = pts.map((p, i) => L += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), n = pts.length - 1; return grid(seg, n, (u, v) => { const p = pts[Math.round(v * n)], a = -u * 6.2832; return [Math.cos(a) * p[0], p[1], Math.sin(a) * p[0]]; }, id, (u, v) => { const k = Math.round(v * n); return [(u - .5) * 6.28 * Math.max(...pts.map(p => p[0])), s[k]]; }); };
// A wrapped box standing on y = 0: hard folds, faces that dent and swell, the ends folded to points.
export function parcel(w, h, d, id, seed = 1, soft = 0) {
  const r = rng(seed * 7919 + 11), ph = [r() * 9, r() * 9, r() * 9], out = [];
  const bend = (x, y, z) => { const fx = 1 - (2 * x / w) ** 4, fy = 1 - (2 * y / h - 1) ** 4, fz = 1 - (2 * z / d) ** 4, a = .0016 * (Math.sin(x * 60 + ph[0] + z * 31) + Math.sin(z * 71 + y * 47 + ph[1])), s = soft * Math.min(w, h, d), sw = soft ? 1 + .35 * Math.sin(x * 23 + ph[2]) * Math.sin(z * 19 + ph[0]) : 1; return [x + Math.sign(x) * (Math.abs(x) > w / 2 - 1e-4 ? (a + s * .35 * sw) * fy * fz : 0), y + (y > h - 1e-4 ? (a + s * sw) * fx * fz : 0) * 1 - (soft ? soft * h * .35 * (y / h) * (1 - fx * fz) : 0), z + Math.sign(z) * (Math.abs(z) > d / 2 - 1e-4 ? (a + s * .5 * sw) * fx * fy : 0)]; };
  const face = (o, a, b, A, B) => { const n = Math.max(3, Math.round(A / .035)), m = Math.max(3, Math.round(B / .035)), ox = r() * 2 - 1, oy = r(); out.push(grid(n, m, (u, v) => bend(...o.map((c, i) => c + a[i] * u + b[i] * v)), id, (u, v) => [ox + u * A, oy + v * B])); };
  const X = w / 2, Z = d / 2;
  face([-X, h, Z], [w, 0, 0], [0, 0, -d], w, d); face([-X, 0, Z], [w, 0, 0], [0, h, 0], w, h); face([X, 0, -Z], [-w, 0, 0], [0, h, 0], w, h); face([X, 0, Z], [0, 0, -d], [0, h, 0], d, h); face([-X, 0, -Z], [0, 0, d], [0, h, 0], d, h);
  for (const s of [-1, 1]) {
    const at = (z, y, k) => { const p = bend(s * X, y, z); p[0] += s * k; return p; }, tri = (y0, y1, k0, k1, over) => grid(6, 4, (u, v) => { const ww = Z * (1 - v * Math.min(.96, Math.abs(y1 - y0) / Z)); return at((u * 2 - 1) * ww * -s, y0 + (y1 - y0) * v, k0 + (k1 - k0) * v); }, id, (u, v) => [u * d + over * .3, v * (y1 - y0) + over * .17]);
    const m = Math.min(h * .62, Z * .98); out.push(tri(0, m, .001, .0035, 1), tri(h, h - m, .002, .007, 2));
  }
  return J(out);
}
const loopOf = (w, h, d, at, ax, e = .0025) => { const b = (ax === 'x' ? w : d) / 2 + e, c = Math.min(b, h) * .12, P = [[-b, 0], [-b, h - c], [-b + c * .4, h - c * .1], [-b + c, h + e], [b - c, h + e], [b - c * .4, h - c * .1], [b, h - c], [b, 0]]; return P.map(([s, y]) => ax === 'x' ? [s, y, at] : [at, y, s]); };
// String both ways round and a slack bow; two strands, as real string is tied.
export function tied(w, h, d, seed = 1, { x = 0, z = 0, bow = .055, swell = 0 } = {}) {
  const r = rng(seed * 31 + 5), o = [], top = h + .003 + swell;
  for (const k of [-.0022, .0024]) { const a = loopOf(w, h + swell, d, z + k, 'x', .003 + swell * .4), b = loopOf(w, h + swell, d, x + k + .001, 'z', .0035 + swell * .5); o.push(tube(a, .0019, ID.string, { seg: 40, sides: 4 }), tube(b, .0019, ID.string, { seg: 40, sides: 4 })); }
  if (bow) { for (const s of [-1, 1]) { const y = .012 + r() * .01, t = (r() - .5) * .5, R = (a, b, c) => [x + a * Math.cos(t) - c * Math.sin(t), top + b, z + a * Math.sin(t) + c * Math.cos(t)]; o.push(tube([R(0, .004, 0), R(s * bow * .5, y + .006, -.02), R(s * bow, y * .6, -.006), R(s * bow * .75, .004, .018), R(0, .006, .002)], .0021, ID.string, { seg: 20, sides: 4 }), tube([R(0, .005, 0), R(s * bow * .45, .008, .025), R(s * bow * (.9 + r() * .5), .002, .045 + r() * .03)], .002, ID.string, { seg: 12, sides: 4 })); } o.push(T(new THREE.IcosahedronGeometry(.0065, 1), x, top + .003, z)); const k = o.at(-1), n = k.attributes.uv; for (let i = 0; i < n.count; i++) n.setXY(i, ID.string * 8 + 4 + n.getX(i) * .03, n.getY(i) * .03); }
  return J(o);
}
// A flat ribbon both ways and a made bow.
export function ribboned(w, h, d, seed = 1, id = ID.ribbon, wd = .02) {
  const o = [], band = (ax) => { const P = loopOf(w, h, d, 0, ax, .002).map(p => new THREE.Vector3(...p)), c = new THREE.CatmullRomCurve3(P, false, 'catmullrom', .2), L = c.getLength(), side = ax === 'x' ? [0, 0, 1] : [-1, 0, 0]; o.push(grid(2, 40, (u, v) => { const p = c.getPointAt(v); return [p.x + side[0] * (u - .5) * wd, p.y, p.z + side[2] * (u - .5) * wd]; }, id, (u, v) => [(u - .5) * wd, v * L])); };
  band('x'); band('z'); const r = rng(seed * 17 + 3), y0 = h + .004, tw = .5 + r() * .5;
  const strip3 = (pts, a) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), L = c.getLength(); return T(grid(2, 14, (u, v) => { const p = c.getPointAt(v), k = wd * .62 * (.35 + .65 * Math.sin(Math.min(1, v * 1.02) * 3.14) ** .5); return [p.x, p.y, p.z + (u - .5) * 2 * k]; }, id, (u, v) => [(u - .5) * wd, v * L]), 0, y0, 0, a); };
  for (const a of [tw, tw + 3.14]) { o.push(strip3([[0, 0, 0], [.03, .032, .002], [.062, .03, 0], [.066, .008, 0], [.03, .003, 0], [0, .003, 0]], a)); const c = new THREE.CatmullRomCurve3([[0, .002, 0], [.035, .01, .01], [.07, .001, .02], [.1, .004, .024]].map(p => new THREE.Vector3(...p))); o.push(T(grid(2, 10, (u, v) => { const p = c.getPointAt(v); return [p.x + (v > .95 ? -.012 * (1 - Math.abs(u - .5) * 2) : 0), p.y, p.z + (u - .5) * wd * .95]; }, id, (u, v) => [(u - .5) * wd, v * .11]), 0, y0, 0, a + 1.1)); }
  o.push(T(grid(8, 5, (u, v) => [Math.cos(u * 6.283) * .011 * Math.sin(v * 3.14), Math.cos(v * 3.14) * .009, Math.sin(u * 6.283) * .013 * Math.sin(v * 3.14)], id, (u, v) => [(u - .5) * wd, v * .02]), 0, y0 + .008, 0)); return J(o);
}
export const tag = (id = ID.card) => grid(3, 2, (u, v) => [(u - .5) * .07, .004 * Math.sin(u * 3) + .002, (v - .5) * .04], id, (u, v) => [(u - .5) * .07, (v - .5) * .04]);
// A pillow of cloth lying down, thicker in the middle: f(u, v) gives the outline in x, z.
export const pad = (nu, nv, f, t, id, W, L, seed = 0) => grid(nu, nv, (u, v) => { const [x, z] = f(u, v), e = Math.pow(Math.max(0, 1 - Math.abs(2 * u - 1) ** 5), .5) * Math.pow(Math.max(0, 1 - Math.abs(2 * v - 1) ** 9), .5); return [x, .002 + e * (t + .010 * Math.sin(x * 31 + z * 17 + seed) + .008 * Math.sin(z * 43 - x * 12 + seed * 2)), z]; }, id, (u, v) => [(u - .5) * W, v * L]);
// A hand-knitted jumper laid out flat on y = 0, neck towards -z, arms crossing the front a little.
export function jumper(id, seed = 1) {
  const o = [], w = .215, L = .5, sh = (v) => w * (v < .12 ? .74 + .26 * Math.sqrt(v / .12) : 1 - .04 * Math.sin(v * 3.1));
  o.push(pad(24, 26, (u, v) => [(u * 2 - 1) * sh(v), -L / 2 + v * L + .02 * Math.max(0, .12 - v) * 0], .042, id, w * 2, L, seed));
  o.push(T(pad(24, 5, (u, v) => [(u * 2 - 1) * (w * .95 - .004 * v), v * .065], .03, id + RIB, w * 2, .065, seed + 1), 0, .004, L / 2 - .012));
  for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[s * w * .78, 0, -L / 2 + .06], [s * (w + .055), 0, -L / 2 + .17], [s * (w + .1), 0, -L / 2 + .33], [s * (w + .085 - (s > 0 ? .05 : 0)), 0, -L / 2 + .5]].map(p => new THREE.Vector3(...p))), len = c.getLength();
    const arm = (v0, v1, r0, r1, t, i) => pad(12, 20, (u, v) => { const k = v0 + (v1 - v0) * v, p = c.getPointAt(k), q = c.getTangentAt(k), r = r0 + (r1 - r0) * v; return [p.x - q.z * (u * 2 - 1) * r * -s * -1, p.z + q.x * (u * 2 - 1) * r]; }, t, i, r0 * 2, len * (v1 - v0), seed + s);
    const a = arm(0, .88, .085, .06, .04, id), b = arm(.85, 1, .056, .05, .034, id + RIB), lift = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)), k = Math.max(0, Math.min(1, (w + .01 - x) / .06)); p.setY(i, p.getY(i) + .012 * k); if (id === ID.twins) g.attributes.uv.setX(i, g.attributes.uv.getX(i) + 3); } g.computeVertexNormals(); return g; }; o.push(lift(a), lift(b)); }
  // the neck: a rolled rib, and the inside of the back seen through it
  const nk = (r) => { const p = []; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; p.push([Math.cos(a) * r, .036 + .01 * Math.sin(a), -L / 2 + .035 + Math.sin(a) * r * .5]); } return p; }; o.push(tube(nk(.085), .017, id + RIB, { seg: 30, sides: 7, closed: true }));
  return J(o);
}
// Folded in three, for a parcel just opened.
export function folded(id, w = .3, d = .22, h = .075, seed = 1) { const f = (y, t, k) => T(pad(18, 12, (u, v) => { const p = (a) => Math.sign(a) * Math.abs(a) ** .8; return [p(u * 2 - 1) * w / 2 * k, p(v * 2 - 1) * d / 2 * k]; }, t, id, w, d, seed + y * 90), 0, y, 0); return J([f(0, h * .5, 1), f(h * .4, h * .55, .97), T(tube([[-.075, 0, 0], [-.05, .006, .03], [0, .008, .042], [.05, .006, .03], [.075, 0, 0], [.04, .01, -.02], [-.04, .01, -.02]], .012, id + RIB, { seg: 26, sides: 6, closed: true }), 0, h * .93, -d * .2)]); }
// A sock hung by its top: it leans over an edge, foot down.
export function sock(id, s = 1) { const c = [[0, 0, 0], [0, -.09, .006], [0, -.18, .004], [s * .012, -.235, .006], [s * .06, -.265, .01], [s * .115, -.268, .012], [s * .15, -.262, .012]], C = new THREE.CatmullRomCurve3(c.map(p => new THREE.Vector3(...p))), F = 34; return J([0, 1].map(k => grid(10, F, (u, v) => { const t = k ? v * .16 : .15 + v * .85, p = C.getPointAt(t), q = C.getTangentAt(t), a = u * 6.283, heel = Math.exp(-(((t - .57) / .09) ** 2)) * .016, w = (.041 + heel - .004 * t + (k ? .003 : 0)) * (t > .93 ? Math.sqrt(Math.max(0, 1 - ((t - .93) / .07) ** 2)) : 1); return [p.x + q.y * Math.cos(a) * w, p.y - q.x * Math.cos(a) * w, p.z + Math.sin(a) * w * .3]; }, k ? id + RIB : id, (u, v) => [(u - .5) * .17, (k ? v * .16 : .15 + v * .85) * .4])) ); }
export const pompomHat = (id) => J([T(turned([[.095, 0], [.105, .012], [.105, .05], [.098, .058]], 28, id + RIB), 0, 0, 0), turned([[.1, .045], [.104, .07], [.1, .1], [.088, .13], [.066, .155], [.036, .17], [.0, .175]], 28, id)]);
// Whatever reaches past z = edge falls over it.
export const drape = (g, edge, top = 0) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) - top, d = p.getZ(i) - edge; if (d > -.03) { const a = Math.min(1.5708, (d + .03) / .04), rr = .0255, e = Math.max(0, d + .03 - .04); p.setXYZ(i, p.getX(i), top + rr * (Math.cos(a) - 1) + y * Math.cos(a) - e, edge - .03 + rr * Math.sin(a) + y * Math.sin(a)); } } g.computeVertexNormals(); return g; };
// A torn, crumpled sheet: the shader tears its edge and shows the bare back.
export function scrap(id, seed = 1, k = 1, up = .035) { const r = rng(seed * 53 + 7), P = Array.from({ length: 7 }, () => [r() * 6.28, 14 + r() * 26, r() * 6]), curl = r() * .8; return grid(18, 14, (u, v) => { const x = (u - .5) * .32 * k, z = (v - .5) * .24 * k; let h = 0; for (const [a, f, p] of P) { const q = (x * Math.cos(a) + z * Math.sin(a)) * f / k + p; h += Math.abs((q / 3.14) % 2 - 1) - .5; } return [x * .93, .004 + Math.max(0, up * (.35 + h * .32)) + curl * up * (2 * Math.abs(u - .5)) ** 3, z * .93]; }, id + SHEET, (u, v) => [(u - .5) * .32, (v - .5) * .24]); }
export const pies = () => { const o = [T(turned([[0, .002], [.15, .002], [.158, .05], [.163, .052], [.16, .055], [.153, .05], [.146, .008], [0, .008]], 32, ID.tin))], pie = () => turned([[.028, 0], [.036, .022], [.04, .025], [.035, .029], [.02, .032], [0, .033]], 16, ID.pie); for (let i = 0; i < 7; i++) { const a = i * 1.047; o.push(T(pie(), i ? Math.cos(a) * .088 : 0, .01, i ? Math.sin(a) * .088 : 0, i)); } o.push(T(pie(), .04, .042, .035, 1, .1), T(pie(), -.045, .042, -.01, 2, -.08)); return J(o); };
export const frogBox = () => { const w = .15, h = .045, o = [[ID.frog, 0, h * .55, .5], [ID.frog, h * .5, h, .52]].map(([id, a, b, k]) => { const g = []; for (let i = 0; i < 6; i++) { const t = i * 1.047, u = t + 1.047, p = (q, y) => [Math.cos(q) * w * k, y, Math.sin(q) * w * k], L = w * k; g.push(grid(1, 1, (s, v) => { const A = p(t, 0), B = p(u, 0); return [A[0] + (B[0] - A[0]) * s, a + (b - a) * v, A[2] + (B[2] - A[2]) * s]; }, id, (s, v) => [(s - .5) * L + 1, v * (b - a)]), grid(1, 1, (s, v) => { const A = p(t, b), B = p(u, b); return [(A[0] + (B[0] - A[0]) * s) * v, b, (A[2] + (B[2] - A[2]) * s) * v]; }, id, (s, v) => { const A = p(t, 0), B = p(u, 0); return [(A[0] + (B[0] - A[0]) * s) * v, (A[2] + (B[2] - A[2]) * s) * v]; })); } return J(g); }); return J(o); };
// Laid with its holes upward, on a handful of the paper it came in.
export const fluteG = () => J([T(scrap(ID.kraft, 21, 1.15, .035), .01, .0, .01, .25), T(turned([[0, -.15], [.0190, -.15], [.0230, -.146], [.0212, -.12], [.0240, -.06], [.0218, .0], [.0245, .07], [.0230, .12], [.0272, .125], [.0264, .148], [.0190, .15], [.0130, .14]], 16, ID.flute), 0, .052, 0, .06, 0, -Math.PI / 2)]);
export function broom(seed = 3) {
  const r = rng(seed * 991), o = [tube([[-.88, .012, 0], [-.6, .004, 0], [-.2, -.004, 0], [.2, 0, 0], [.36, .006, 0]], (v) => .0155 - .003 * v + (v < .015 ? -.006 : 0) + .002, ID.handle, { seg: 48, sides: 12 })];
  for (let i = 0; i < 150; i++) { const a = r() * 6.283, k = Math.sqrt(r()), l = .4 + r() * .13 - k * .05, R = .012 + k * .02, B = (.028 + k * .055), jy = (r() - .5) * .02, c = Math.cos(a), s = Math.sin(a) * .8; o.push(tube([[.27, R * c, R * s], [.36, (R + .012) * c, (R + .012) * s], [.36 + l * .45, B * c + jy, B * s], [.36 + l, B * .55 * c + jy * 2, B * .5 * s]], (v) => .0024 * (1.15 - v * .75), ID.twig, { seg: 7, sides: 3 })); }
  for (const x of [.285, .325]) o.push(T(turned([[.026, -.008], [.034, -.006], [.034, .006], [.026, .008]], 20, ID.gold), x, 0, 0, 0, 0, Math.PI / 2)); return J(o);
}
// Holly: leaves with drawn-out points, folded along the rib, and berries at the joint.
export function holly(n = 3, seed = 1, k = 1) { const r = rng(seed * 41 + 9), o = []; for (let i = 0; i < n; i++) { const L = .055 * k * (.85 + r() * .35), a = i / n * 6.283 + r() * .7, up = .15 + r() * .5; o.push(T(grid(4, 12, (u, v) => { const s = (u - .5) * 2, sp = Math.abs(Math.sin(v * Math.PI * 3.5)), w = .36 * L * Math.sin(Math.min(1, v * 1.02) * 3.14) ** .6 * (.62 + .5 * (1 - sp) ** 1.6); return [v * L, Math.abs(s) * w * .45 + Math.sin(v * 3) * .1 * L + (Math.abs(s) > .9 ? .05 * L * (1 - sp) : 0), s * w]; }, ID.leaf, (u, v) => [(u - .5) * .04, v * L]), 0, 0, 0, a, 0, up)); }
  for (let i = 0; i < 3; i++) { const a = r() * 6.28; o.push(T(turned([[0, -.0055 * k], [.004 * k, -.004 * k], [.0057 * k, 0], [.004 * k, .004 * k], [0, .0055 * k]], 8, ID.berry), Math.cos(a) * .008 * k, .008 * k, Math.sin(a) * .008 * k)); } return J(o); }

// Crookshanks curled up asleep, nose under the visitor's tail: ginger, more fur than cat. In the shader's id 12, uv.x is how light the hair is (below zero: dark) and uv.y is where a stripe falls, plus 4 for each step paler. The visitor lies in a ring round y, rump at angle 0, shoulders at 4.3, head at 5.4.
export function crookshanks() {
  const r = rng(7741), P = [], N = [], U = [], V = (x, y, z) => new THREE.Vector3(x, y, z), put = (p, n, x, y) => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(ID.cat * 8 + 4 + x, y); };
  const ball = (c, s, { n = 0, len = .03, w = .0055, flow = [0, -1, 0], pale = 0, x = .45, up = .35, skip = null, seg = 16, stripe = 9, tilt = 0, band = null } = {}) => {
    const m = new THREE.Matrix4().makeRotationZ(tilt).setPosition(...c), F = V(...flow).normalize(), at = (d) => V(d.x * s[0], d.y * s[1], d.z * s[2]).applyMatrix4(m), nn = (d) => V(d.x / s[0], d.y / s[1], d.z / s[2]).transformDirection(m), st = (p) => Math.sin(p.z * stripe * 6 + p.x * 9) * .9 + 4 * pale;
    const D = (u, v) => V(Math.sin(v * Math.PI) * Math.cos(u * 6.2832), Math.cos(v * Math.PI), Math.sin(v * Math.PI) * Math.sin(u * 6.2832)), h = seg / 2;
    for (let j = 0; j < h; j++) for (let i = 0; i < seg; i++) for (const [a, b] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) { const d = D((i + a) / seg, (j + b) / h), p = at(d); put(p, nn(d), x, x < 0 ? 0 : st(p)); }
    for (let k = 0; k < n; k++) { const y = 1 - 2 * r(), a = r() * 6.2832, q = Math.sqrt(1 - y * y), d = V(q * Math.cos(a), y, q * Math.sin(a)), p = at(d), m_ = nn(d); if (skip?.(p)) continue; const f = F.clone().addScaledVector(V(r() - .5, r() - .5, r() - .5), .7), t = f.addScaledVector(m_, -f.dot(m_)).normalize().addScaledVector(m_, up).normalize(), side = V().crossVectors(t, m_).normalize(), l = len * (.6 + .8 * r()), k_ = .30 + .25 * r(), e = p.clone().addScaledVector(t, l), N_ = m_.clone().addScaledVector(t, .25).normalize(), sy = st(p); p.addScaledVector(m_, -.003); put(p.clone().addScaledVector(side, w), m_, k_, sy); put(p.clone().addScaledVector(side, -w), m_, k_, sy); put(e, N_, k_ + .45, sy); }
  };
  const seg = [], ang = (p) => Math.atan2(p.z, p.x), at = (a, R, y) => [Math.cos(a) * R, y, Math.sin(a) * R], buried = (own) => (p) => seg.some((s) => s !== own && Math.hypot((p.x - s.c[0]) / s.r[0], (p.y - s.c[1]) / s.r[1], (p.z - s.c[2]) / s.r[2]) < .93), rings = (p) => Math.sin(ang(p) * 13 + Math.sin(p.y * 40) * .5);
  const add = (c, r, o) => seg.push({ c, r, o });
  for (let i = 0; i < 12; i++) { const t = i / 11, a = .05 + t * 4.35, k = 1 + .14 * Math.sin(t * 3.14) - .10 * t; add(at(a, .118, .118 + .012 * k), [.098 * k, .104 * k, .098 * k], { n: 1150, len: .034, flow: [Math.sin(a) + Math.cos(a) * .5, -.35, -Math.cos(a) + Math.sin(a) * .5], up: .28, band: rings }); }
  add([0, .105, 0], [.07, .07, .07], { n: 300, len: .03, flow: [1, 0, 0] });
  const H = 5.32, hx = Math.cos(H), hz = Math.sin(H), brow = (p) => Math.sin((-p.x * hz + p.z * hx) * 150) * (p.y > .21 ? 1 : 0);
  add(at(4.85, .112, .138), [.086, .085, .086], { n: 1000, len: .036, flow: [-Math.cos(4.85), .1, -Math.sin(4.85)], up: .3 });
  add(at(H, .108, .168), [.088, .080, .088], { n: 1900, len: .022, flow: [-hx * .8, .5, -hz * .8], up: .3, w: .0045, band: brow });
  // The tail comes round the outside from the rump and lies over the nose.
  for (let i = 0; i < 17; i++) { const t = i / 16, a = .30 - t * 2.05, f = Math.sin(Math.min(1, .28 + t * .95) * 2.75) ** .5; add(at(a, .196 + .016 * Math.sin(t * 3.14), .098 + .040 * Math.sin(t * 3.0)), [.050 * f + .008, .052 * f + .008, .050 * f + .008], { n: 520, len: .042, flow: [Math.sin(a), .12, -Math.cos(a)], up: .55, pale: t > .86 ? .8 : .15, band: (p) => Math.sin(ang(p) * 17) }); }
  for (const s of seg) ball(s.c, s.r, { seg: 14, ...s.o, skip: buried(s) });
  // Ears, and two shut eyes just above the tail; w() measures across, up and out from the middle of the head.
  const w = (x, y, d) => V(hx * (.108 + d) - hz * x, .168 + y, hz * (.108 + d) + hx * x), o = [];
  for (const e of [-1, 1]) {
    const n = V(hx, .5, hz).normalize(), base = [w(e * .020, .062, .004), w(e * .070, .044, .004), w(e * .048, .050, -.024)], tip = w(e * .062, .118, -.004); for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) for (const q of [base[a], base[b], tip]) put(q, n, .55, 0);
    for (const q of [w(e * .029, .064, .0068), w(e * .063, .052, .0068), w(e * .059, .104, .0005)]) put(q, n, .62, 4.);
    ball(w(e * .045, .050, -.004).toArray(), [.024, .014, .024], { n: 220, len: .024, flow: [-hx * .3, 1, -hz * .3], up: .35, w: .0035 });
    const lid = tube([-1, -.5, 0, .5, 1].map((k) => { const x = e * .036 + k * .017, y = .034 - .007 * (1 - k * k) + e * k * .003; return w(x, y, .092 * Math.sqrt(Math.max(0, 1 - (x / .092) ** 2 - (y / .084) ** 2)) + .004).toArray(); }), .0024, ID.cat, { seg: 8, sides: 4 }), q = lid.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, ID.cat * 8 + 2, 0); o.push(lid);
  }
  // Tinsel round the visitor's neck, just behind the ears.
  const na = 4.70, nc = at(na, .114, .140), radial = V(Math.cos(na), 0, Math.sin(na)), up = V(0, 1, 0), along = V(-Math.sin(na), 0, Math.cos(na));
  for (let i = 0; i < 1150; i++) { const a = r() * 6.2832, out = radial.clone().multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a)), l = .012 + r() * .020, root = V(...nc).addScaledVector(out, .105 + r() * .010).addScaledVector(along, (r() - .5) * .020), end = root.clone().addScaledVector(out, l * (.3 + r() * .7)).addScaledVector(along, (r() - .5) * 2 * l).addScaledVector(V().crossVectors(out, along), (r() - .5) * 2 * l); o.push(tube([root.toArray(), end.toArray()], .0014, ID.goldRibbon, { seg: 1, sides: 3 })); }
  const cat = new THREE.BufferGeometry(); cat.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); cat.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); cat.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  // The blanket drawn up over the visitor's back and rump, in the visitor's own frame so it follows the ring of the visitor.
  const lay = (u, v) => { const a = .62 + u * 2.35 + .10 * Math.sin(v * 5), R = .305 - v * (.150 + .012 * Math.sin(u * 9)), k = Math.max(0, 1 - ((R - .12) / .135) ** 2), end = Math.min(1, Math.min(u, 1 - u) * 9), f = .006 * Math.sin(u * 23 + v * 4) + .004 * Math.sin(u * 41 - v * 7); return [Math.cos(a) * R, Math.max(.128 + .136 * Math.sqrt(k), .062 + .118 * (Math.max(0, R - .10) / .235) ** 1.8) - .008 * (1 - end) + f, Math.sin(a) * R]; };
  const rim = [...Array.from({ length: 9 }, (_, i) => lay(0, i / 8)), ...Array.from({ length: 40 }, (_, i) => lay((i + 1) / 40, 1)), ...Array.from({ length: 8 }, (_, i) => lay(1, 1 - (i + 1) / 8))];
  return J([cat, o, grid(64, 20, lay, ID.emerald, (u, v) => [u * .62, v * .24]), tube(rim, .0085, ID.emerald, { seg: 130, sides: 6 })]);
}
// The visitor's basket: woven willow, and a knitted blanket pushed over the side where the visitor gets in.
export function catBasket() {
  const o = [], ring = (R, y, w, wob, id) => o.push(tube(Array.from({ length: 72 }, (_, i) => { const a = i / 72 * 6.2832, k = R + wob * Math.cos(a * 18); return [Math.cos(a) * k, y, Math.sin(a) * k]; }), w, id, { seg: 108, sides: 4, closed: true }));
  for (let j = 0; j < 8; j++) ring(.268 + .052 * Math.sin(j / 7 * 1.5), .012 + j * .0185, .0105, j % 2 ? .0075 : -.0075, ID.string);
  for (let i = 0; i < 36; i++) { const a = i / 36 * 6.2832; o.push(tube([[.262, .0, 1], [.300, .07, 1], [.322, .158, 1]].map(([R, y]) => [Math.cos(a) * R, y, Math.sin(a) * R]), .0055, ID.twig, { seg: 4, sides: 4 })); }
  for (const k of [0, 3.1416]) o.push(tube(Array.from({ length: 96 }, (_, i) => { const a = i / 96 * 6.2832, b = a * 22 + k; return [Math.cos(a) * (.323 + .008 * Math.cos(b)), .164 + .008 * Math.sin(b), Math.sin(a) * (.323 + .008 * Math.cos(b))]; }), .0095, ID.string, { seg: 176, sides: 4, closed: true }));
  o.push(grid(96, 26, (u, v) => { const a = u * 6.2832, sp = Math.max(0, Math.cos(a - 1.9)) ** .7 * .9 + .12 * Math.max(0, Math.sin(a * 3)), R = .318 + .10 * sp, r = v * R, f = Math.sin(a * 9 + Math.sin(a * 2) * 2) * .5 + Math.sin(a * 17 + 1) * .3, k = Math.max(0, r - .10), over = Math.max(0, r - .345), y = r < .345 ? .062 + .118 * Math.min(1, k / .235) ** 1.8 + .012 * f * Math.min(1, k / .1) + .006 * Math.sin(r * 60 + a * 3) : .192 + .008 * f - over * 1.2 * sp; return [Math.cos(a) * (Math.min(r, .352 + over * .25) + .006 * f * (r > .3 ? 1 : 0)), y, Math.sin(a) * (Math.min(r, .352 + over * .25) + .006 * f * (r > .3 ? 1 : 0))]; }, ID.emerald, (u, v) => { const a = u * 6.2832; return [Math.cos(a) * v * .36, Math.sin(a) * v * .36 + 1]; }));
  return J(o);
}
const M = (e, l) => J(l).applyMatrix4(new THREE.Matrix4().fromArray(e));
// The boys' dormitory: q = { bed: {who: matrix}, trunk: {who: matrix} }. On a trunk y starts at its lid.
export function buildXBoys(q) {
  const o = [], TOP = .537, trunk = (w, l) => o.push(M(q.trunk[w], l.map(g => g.translate(0, TOP, 0)))), bed = (w, l) => o.push(M(q.bed[w], l)), P = parcel;
  const box = (w, h, d, id, s, x, y, z, ry = 0, tie = 'string', soft = 0) => J([P(w, h, d, id, s, soft), tie === 'string' ? tied(w, h, d, s, { swell: soft * Math.min(w, h, d) }) : tie ? ribboned(w, h, d, s, tie) : null]).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  const gran = [box(.3, .16, .24, ID.stripe, 26, .13, 0, -.07, .04, ID.ribbon), box(.2, .07, .16, ID.kraft, 28, .16, .163, -.06, .5), T(turned([[.05, 0], [.062, .02], [.078, .11], [.07, .135], [.03, .155], [.022, .165], [.034, .19], [.06, .22], [.066, .235]], 18, ID.kraft), -.2, 0, -.04), T(tube([[.026, 0, 0], [0, .001, .026], [-.026, 0, 0], [0, -.001, -.026]], .003, ID.string, { closed: true, sides: 4 }), -.2, .163, -.04), box(.18, .05, .13, ID.night, 29, -.08, 0, .16, -.25, ID.goldRibbon)];
  trunk('harry', [box(.26, .15, .2, ID.stars, 3, -.2, 0, -.13, .12, ID.goldRibbon), T(frogBox(), -.2, .152, -.12, .4), box(.27, .13, .21, ID.kraft, 4, .19, 0, -.05, -.14, 'string', .12), box(.16, .06, .12, ID.holly, 6, .20, .146, -.06, .35, ID.ribbon)]);
  bed('harry', [T(scrap(ID.kraft, 5, 2.1, .02), .08, .612, 1.62, .3), T(jumper(ID.emerald, 2), .13, .622, 1.66, -.1), T(sock(ID.sockL, 1), .06, .69, 2.075, -.06), T(sock(ID.sockR, 1), .25, .685, 2.075, .1)]);
  trunk('ron', [drape(T(jumper(ID.maroon, 5), -.02, .0, .1, .09), .262), box(.2, .12, .16, ID.holly, 10, -.27, .0, -.15, .2, ID.ribbon)]);
  bed('ron', [T(pompomHat(ID.orange), .27, .6, 1.84, .4, -.12), T(pies(), -.2, .605, 1.8), T(sock(ID.maroon, -1), .3, .685, 2.075, .05), T(sock(ID.maroon, -1), .16, .685, 2.078, -.08), T(scrap(ID.night, 8, 1.3, .06), .05, .61, 1.4, .8), T(scrap(ID.stars, 9, 1.2, .07), -.3, .008, 2.98, 2)]);
  trunk('dean', [box(.34, .2, .26, ID.night, 14, -.18, 0, -.06, .1, ID.goldRibbon), box(.2, .1, .15, ID.stripe, 15, -.17, .205, -.06, .7, ID.ribbon), box(.3, .06, .24, ID.kraft, 16, .2, 0, -.05, -.12), box(.16, .13, .13, ID.holly, 17, .2, .065, -.06, .3), box(.24, .07, .1, ID.stars, 18, .02, 0, .17, .12, 'string', .15)]);
  trunk('seamus', [box(.44, .11, .28, ID.holly, 21, -.08, 0, -.08, -.05, ID.ribbon), box(.3, .09, .2, ID.stars, 22, -.02, .115, -.08, .3, 'string', .2), box(.13, .13, .13, ID.kraft, 23, .28, 0, -.1, .4), box(.3, .055, .1, ID.night, 24, .12, 0, .15, -.2, ID.goldRibbon)]);
  trunk('neville', gran);
  // One more at each foot, on the boards by the trunk where nobody walks.
  bed('dean', [box(.2, .24, .2, ID.kraft, 41, -.56, .0, 2.32, .3)]); bed('seamus', [box(.26, .16, .18, ID.stripe, 42, .55, .0, 2.34, -.25, ID.ribbon)]); bed('neville', [box(.22, .13, .2, ID.stars, 43, .56, .0, 2.36, .2, ID.goldRibbon)]);
  return { pile: slim(J(o)) };
}
// The girls' dormitory: tidier piles, a holly sprig under one bow, books by the weight of them, and the cat, apart from the rest because the visitor breathes.
export function buildXGirls(q) {
  const o = [], TOP = .537, trunk = (w, l) => o.push(M(q.trunk[w], l.map(g => g.translate(0, TOP, 0)))), bed = (w, l) => o.push(M(q.bed[w], l));
  const box = (w, h, d, id, s, x, y, z, ry = 0, tie = 'string', soft = 0) => J([parcel(w, h, d, id, s, soft), tie === 'string' ? tied(w, h, d, s, { swell: soft * Math.min(w, h, d) }) : ribboned(w, h, d, s, tie)]).applyMatrix4(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
  trunk('hermione', [box(.27, .085, .2, ID.kraft, 51, -.16, 0, -.03, .08), box(.24, .06, .18, ID.night, 52, -.155, .088, -.035, -.06, ID.goldRibbon), box(.19, .045, .14, ID.kraft, 53, -.15, .151, -.03, .22), T(jumper(ID.violet, 7), .2, .0, .04, -.12), T(holly(3, 5, 1.1), -.16, .2, -.03, .6)]);
  trunk('lavender', [box(.2, .17, .2, ID.stars, 54, -.24, 0, -.04, .25, ID.goldRibbon), box(.3, .07, .22, ID.white, 55, .14, 0, -.03, -.07, ID.ribbon), box(.13, .09, .13, ID.stripe, 56, .12, .073, -.04, .4, ID.goldRibbon), T(holly(3, 8, .9), .14, .073, .08, 1.2)]);
  trunk('parvati', [box(.34, .09, .24, ID.night, 57, .02, 0, -.03, .05, ID.goldRibbon), box(.22, .07, .16, ID.holly, 58, -.02, .093, -.03, -.3, ID.ribbon), box(.09, .06, .09, ID.stars, 59, -.31, 0, .06, .5, ID.goldRibbon)]);
  bed('lavender', [T(scrap(ID.white, 15, 1.1, .05), .36, .008, 2.96, .7)]); bed('hermione', [T(sock(ID.scarlet, 1), -.1, .685, 2.075, .05)]);
  if (q.basket) o.push(M(q.basket, [catBasket()]));
  return { pile: slim(J(o)), cat: q.basket && slim(M(q.basket, [T(crookshanks(), 0, .012, 0, .92)])) };
}
export const buildXOpen = (w, h, d, seed) => ({ wrap: parcel(w, h, d, ID.kraft, seed), string: J([tied(w, h, d, seed), ...(w > .8 ? [-.38, .36].map(x => tube(loopOf(w, h, d, w * x, 'z'), .0021, ID.string, { seg: 40, sides: 4 })) : [])]) });
export const buildXFlute = () => fluteG();
export const buildXBroom = () => broom();
