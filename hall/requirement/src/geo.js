import * as THREE from 'three';
import { toCreasedNormals, mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as L from './layout.js';

const strip = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal') o.deleteAttribute(k); return o; };
export const merge = (list) => mergeGeometries(list.map(strip));
export const box = (x0, x1, y0, y1, z0, z1, r = 0.01) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0; const g = r ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d); return strip(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); };
export const lathe = (pts, seg, at = [0, 0, 0]) => strip(toCreasedNormals(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), 0.7).translate(...at));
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

const creased = (g, a = .6) => strip(toCreasedNormals(g, a));
const tube = (pts, r, n = 80, k = 6, closed = false) => strip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), n, r, k, closed));
function flat(outer, holes, map) {
  const s = new THREE.Shape(outer.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
  const g = new THREE.ShapeGeometry(s).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...map(p.getX(i), p.getY(i))); g.computeVertexNormals(); return strip(g);
}
// Quad grid from a parametric surface, smooth shaded.
export function surface(nu, nv, f, keepUv = false) {
  const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (!keepUv) g.deleteAttribute('uv'); return g;
}
const arch = (hw, y0, spring, apex, n = 14) => [[-hw, y0], ...L.archPts(hw, spring, apex, n), [hw, y0]];

export function buildRoom() {
  const R = L.ROOM, o = {}, rock = [], trim = [];
  const vault = L.vaultPts(R.x, R.spring, R.apex, 16);
  rock.push(strip(surface(vault.length - 1, 1, (u, v) => { const p = vault[Math.round(u * (vault.length - 1))]; return [p[0], p[1], R.z0 + (R.z1 - R.z0) * v]; })));
  for (const s of [-1, 1]) rock.push(strip(surface(1, 1, (u, v) => [s * R.x, v * R.spring, R.z0 + (R.z1 - R.z0) * (s > 0 ? u : 1 - u)])));
  rock.push(flat([[-R.x, 0], ...L.vaultPts(R.x, R.spring, R.apex, 16), [R.x, 0]], [], (x, y) => [x, y, R.z1]));
  rock.push(flat([[-R.x, 0], [-L.DOOR.hw - .02, 0], ...L.archPts(L.DOOR.hw + .02, L.DOOR.spring, L.DOOR.apex, 12), [L.DOOR.hw + .02, 0], [R.x, 0], ...L.vaultPts(R.x, R.spring, R.apex, 16).reverse()], [], (x, y) => [x, y, R.z0]));
  const PIER = (z) => { const g = []; for (const s of [-1, 1]) { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; g.push(box(...X(5.50, 6.25), 0, R.spring, z - .25, z + .25, .03), box(...X(5.40, 6.25), 0, .34, z - .32, z + .32, .04), box(...X(5.45, 6.25), .34, .46, z - .28, z + .28, .05), box(...X(5.38, 6.25), R.spring - .14, R.spring, z - .34, z + .34, .04), box(...X(5.44, 6.25), R.spring - .26, R.spring - .14, z - .29, z + .29, .05)); g.push(lathe([[.0, .46], [.13, .46], [.14, .5], [.105, .56], [.10, 3.0], [.125, 3.02], [.11, 3.06], [.16, 3.16], [0, 3.16]], 14, [s * 5.50, 0, z])); } return g; };
  const RIB = [[.0, -.26], [.10, -.26], [.13, -.20], ...roll(.10, -.15, .055, 1.2, -1.2, 4), [.04, -.09], ...roll(.0, -.0, .10, 1.45, -1.45, 6).map(([a, b]) => [a - .06, b]), [.04, .09], ...roll(.10, .15, .055, 1.2, -1.2, 4), [.13, .20], [.10, .26], [.0, .26]];
  for (const z of L.PIER_Z) { trim.push(...PIER(z)); trim.push(sweep(L.vaultPts(5.52, R.spring, R.apex - .36, 14), RIB.map(([a, b]) => [-a + .12, b]), (x, y, d) => [x, y, z + d * .9])); }
  trim.push(box(-.12, .12, R.apex - .34, R.apex + .1, R.z1, R.z0, .05)); for (const s of [-1, 1]) trim.push(box(s > 0 ? 5.95 : -6.25, s > 0 ? 6.25 : -5.95, R.spring - .10, R.spring + .06, R.z1, R.z0, .04));
  const FR = [[0, -.02], [0, .05], [.05, .05], ...roll(.11, .05, .06, Math.PI, 0, 6), [.2, .04], [.26, .0]]; trim.push(sweep(arch(L.DOOR.hw, 0, L.DOOR.spring, L.DOOR.apex), FR, (x, y, d) => [x, y, R.z0 - d]));
  trim.push(sweep(arch(L.DOOR.hw + .004, 0, L.DOOR.spring, L.DOOR.apex, 12), [[0, 0], [0, .3], [0, .58]], (x, y, d) => [x, y, -.06 - d]));
  o.rock = merge(rock); o.trim = merge(trim);
  return o;
}
export const CASE = { w: 3.0, h: 3.06, d: .42, shelves: [.22, .70, 1.14, 1.56, 1.96, 2.34, 2.70] };
export function buildCase() {
  const g = [], { w, h, d, shelves } = CASE, hw = w / 2;
  g.push(box(-hw, hw, 0, .16, 0, d + .03, .015), box(-hw, hw, .155, .20, 0, d + .015, .012), box(-hw, hw, 0, h, 0, .02, 0)); for (const x of [-hw, -.03, hw - .06]) g.push(box(x, x + .06, .16, h - .12, 0, d, .008));
  for (const x of [-hw - .01, -.05, hw - .09]) { g.push(box(x, x + .10, .2, h - .14, d - .01, d + .022, .012)); for (const k of [.03, .05, .07]) g.push(box(x + k - .005, x + k + .005, .42, h - .44, d + .018, d + .030, .004)); g.push(box(x - .006, x + .106, .2, .36, d - .01, d + .034, .012), box(x - .006, x + .106, h - .36, h - .28, d - .01, d + .034, .012)); }
  for (const y of shelves.slice(1)) g.push(box(-hw + .05, hw - .05, y - .030, y, .02, d - .012, .006));
  const C = [[0, 0], [.02, 0], [.02, .03], [.05, .035], [.08, .07], [.085, .10], [.12, .11], [.15, .15], [.18, .15], [.18, 0]]; g.push(sweep([[-hw - .02, 0], [hw + .02, 0]], C, (x, y, dd) => [x, h - .14 + y, d + dd])); g.push(box(-hw - .02, hw + .02, h - .14, h + .04, 0, d + .005, .004));
  // Pierced pointed arcade under the cornice, so the case has a silhouette and not just an edge.
  for (let i = 0; i < 10; i++) { const x = -hw + .12 + (i + .5) * (w - .24) / 10, q = (w - .24) / 20; g.push(sweep(L.archPts(q * .86, h - .36, h - .20, 5), [[0, -.012], [.012, .012], [.03, .012], [.036, -.012]], (a, b, dd) => [a + x, b, d - .004 + dd])); }
  return merge(g);
}
export function caseProxy() { const g = [], { w, h, d, shelves } = CASE, hw = w / 2; g.push(box(-hw, hw, 0, h, 0, .16, 0), box(-hw, hw, 0, .2, 0, d, 0), box(-hw, hw, h - .14, h, 0, d + .1, 0)); for (const x of [-hw, -.03, hw - .06]) g.push(box(x, x + .06, .16, h, 0, d, 0)); for (const y of shelves.slice(1)) g.push(box(-hw, hw, y - .03, y, .02, d - .01, 0)); return merge(g); }
// Unit book: width x, height y, depth z with the rounded spine at +z.
export function buildBook() {
  const prof = [[-.5, 0], [-.5, .9]]; for (let i = 0; i <= 5; i++) { const a = Math.PI * (1 - i / 5); prof.push([Math.cos(a) * .5, .9 + Math.sin(a) * .10]); } prof.push([.5, 0]);
  const p = [], q = (a, b, c, d) => p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < prof.length - 1; i++) { const a = prof[i], b = prof[i + 1]; q([a[0], 0, a[1]], [b[0], 0, b[1]], [b[0], 1, b[1]], [a[0], 1, a[1]]); }
  for (let i = 1; i < prof.length - 1; i++) p.push(prof[0][0], 1, prof[0][1], prof[i][0], 1, prof[i][1], prof[i + 1][0], 1, prof[i + 1][1]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); return creased(g, 1.0);
}
// Returns [x, y, z, yaw, lean, w, h, d, seed] in case space.
export function shelfBooks(seed) {
  const r = L.rng(seed), o = [], { w, d, shelves } = CASE;
  for (let s = 0; s < shelves.length; s++) { const y = s ? shelves[s] : .20, top = (shelves[s + 1] || CASE.h - .34) - .045; for (const [x0, x1] of [[-w / 2 + .075, -.045], [.045, w / 2 - .075]]) { let x = x0, run = 0, seedC = r(); 
    while (x < x1 - .02) { if (run <= 0) { run = 3 + (r() * 9 | 0); seedC = r(); if (r() < .24) { const gap = .03 + r() * .20; if (r() < .45 && x + .27 < x1) { let yy = y; const n = 1 + (r() * 4 | 0), bw = .20 + r() * .05; for (let i = 0; i < n; i++) { const t = .025 + r() * .035; if (yy + t > top) break; o.push([x + bw / 2 + (r() - .5) * .02, yy + t / 2, .20, 1.5708 + (r() - .5) * .3, 1.5708, t, bw, .17, r()]); yy += t; } x += bw + .025; continue; } x += gap; } }
      const big = r() < .12, t = big ? .05 + r() * .04 : .018 + r() * r() * .05, h = Math.min(top - y, (.20 + seedC * .12 + (r() - .5) * .05) * (big ? 1.15 : 1)), dp = .18 + r() * .06, end = run === 1 && r() < .5, lean = end ? -(.10 + r() * .16) : (r() - .5) * .015; if (x + t > x1) break;
      o.push([x + t / 2 + (end ? h * Math.sin(-lean) * .5 : 0), y, .10 + r() * .035, (r() - .5) * .04, lean, t, h, dp, Math.min(.999, Math.max(0, seedC + (r() - .5) * .1))]); x += t + .0015 + (end ? h * Math.sin(-lean) : 0); run--; } } }
  return o;
}
export function buildCushion(v) {
  const r = L.rng(40 + v), n = 40, dent = [(r() - .5) * .5, (r() - .5) * .5], ph = [r() * 6, r() * 6, r() * 6];
  const edge = (u, w) => [u * (1 - .10 * (1 - w * w)) * 1, w * (1 - .10 * (1 - u * u))];
  const H = (u, w) => { const t = Math.pow(Math.max(0, (1 - u ** 4) * (1 - w ** 4)), .48), c = Math.atan2(w, u), q = Math.hypot(u, w); const wr = Math.sin(c * 13 + ph[0] + q * 3) * .035 * Math.max(0, q - .35) + Math.sin(u * 5 + ph[1]) * Math.sin(w * 6 + ph[2]) * .035; const dn = .40 * Math.exp(-((u - dent[0]) ** 2 + (w - dent[1]) ** 2) * 4.2); const fold = .05 * Math.exp(-(((u - dent[0]) * Math.sin(ph[0]) + (w - dent[1]) * Math.cos(ph[0])) ** 2) * 60) * t; return t * (1 - dn * .8 + wr) - fold; };
  const top = surface(n, n, (a, b) => { const u = a * 2 - 1, w = 1 - b * 2, e = edge(u, w); return [e[0], .34 + H(u, w) * .70, e[1]]; }), bot = surface(16, 16, (a, b) => { const u = a * 2 - 1, w = b * 2 - 1, e = edge(u, w); return [e[0], Math.max(0, .34 - H(u, w) * .9), e[1]]; });
  const rim = []; for (let s = 0; s < 4; s++) for (let i = 0; i < 12; i++) { const t = i / 12 * 2 - 1, q = [[t, -1], [1, t], [-t, 1], [-1, -t]][s], e = edge(...q); rim.push([e[0], .34 + Math.sin(i * 1.9 + s) * .012, e[1]]); }
  const tass = []; for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) tass.push(lathe([[0, .10], [.035, .09], [.04, .05], [.022, .02], [.05, -.10], [.058, -.24], [0, -.24]], 7).rotateX(1.35).rotateY(Math.atan2(x, z)).translate(x * 1.03, .22, z * 1.03));
  return { body: merge([top, bot]), trim: merge([tube(rim, .026, 72, 6, true), ...tass]) };
}
export function buildTorch() {
  const g = []; g.push(box(-.045, .045, -.42, .02, -.015, .012, .01), lathe([[0, 0], [.03, .0], [.022, .03], [.02, .30], [.038, .34], [.070, .46], [.076, .47], [.060, .47], [.035, .40], [0, .40]], 12).rotateX(.30).translate(0, -.42, .10)); for (const y of [-.30, -.12]) g.push(tube([[0, y, 0], [.02, y - .02, .06], [0, y + .0, .12]], .010, 10, 5)); g.push(lathe([[.078, -.012], [.088, 0], [.078, .012]], 14).rotateX(.30).translate(0, .015, .235)); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + .78; g.push(tube([[Math.cos(a) * .07, .0, .235 + Math.sin(a) * .07], [Math.cos(a) * .10, .07, .235 + Math.sin(a) * .10], [Math.cos(a) * .075, .14, .24 + Math.sin(a) * .075]], .006, 8, 5)); } return merge(g);
}
export function buildMirror() {
  const m = L.MIRROR, g = [], sp = m.h - 1.15, path = arch(m.hw, .28, sp, m.h); const P = [[-.03, 0], [0, .02], ...roll(.04, .03, .035, Math.PI, 0, 5), [.09, .02], [.10, .0], ...roll(.16, .03, .06, Math.PI, 0, 6), [.24, .02], [.26, -.06]];
  g.push(sweep(path, P, (x, y, d) => [x, y, m.z + d]), box(-m.hw - .30, m.hw + .30, 0, .20, m.z - .35, m.z + .16, .03), box(-m.hw - .22, m.hw + .22, .20, .30, m.z - .3, m.z + .10, .03)); for (let i = 0; i < 26; i++) { const k = i / 25 * (path.length - 1), a = path[Math.floor(k)], b = path[Math.min(path.length - 1, Math.floor(k) + 1)], f = k % 1, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; if (y > .4) g.push(new THREE.SphereGeometry(.022, 8, 6).translate(x * 1.085, y + (y > sp ? .07 : 0), m.z + .05)); }
  g.push(lathe([[0, 0], [.10, .02], [.06, .07], [.09, .13], [.03, .22], [.045, .27], [0, .33]], 10, [0, m.h + .20, m.z]));
  return { frame: merge(g), glass: flat(arch(m.hw, .28, sp, m.h), [], (x, y) => [x, y, m.z + .006]) };
}
export function buildDetectors() {
  const w = [], gold = [], z0 = -19.6, r = L.rng(21); for (const s of [-1, 1]) { const X = (a, b) => s > 0 ? [a, b] : [-b, -a]; for (const y of [.12, .85, 1.35, 1.85, 2.35]) w.push(box(...X(1.72, 3.48), y, y + .04, z0, z0 + .46, .008)); for (const x of [1.72, 3.42]) w.push(box(...X(x, x + .06), 0, 2.72, z0, z0 + .47, .01)); w.push(box(...X(1.66, 3.54), 2.70, 2.78, z0, z0 + .52, .02), box(...X(1.72, 3.48), 0, 2.7, z0, z0 + .02, 0)); }
  const aerial = (x, y, z, k, n) => { for (let w = 0; w < 4; w++) { const p = [[x, y + .03, z]]; let a = r() * 6.28, up = .10 + r() * .08; for (let i = 0; i < n; i++) { a += (r() - .35) * 3.4; up = Math.max(.05, Math.min(.42, up + (r() - .40) * .20)); const q = (.03 + .15 * r()) * (1 - up * .9); p.push([x + Math.cos(a) * q * k, y + up * k, z + Math.sin(a) * q * k * .7]); } const loose = p[p.length - 1]; p.push([loose[0] + (r() - .5) * .16 * k, loose[1] + (.03 + r() * .10) * k, loose[2] + r() * .05]); gold.push(tube(p, (.0034 + .0014 * r()) * Math.sqrt(k), n * 8, 5)); gold.push(new THREE.SphereGeometry(.011 * k, 8, 6).translate(...p[p.length - 1])); } gold.push(lathe([[0, 0], [.06 * k, 0], [.055 * k, .015], [.012, .03], [.008, .07], [0, .07]], 12, [x, y, z])); };
  const sh = z0 + .25; aerial(-2.15, 1.89, sh, 1.15, 9); aerial(2.95, 1.39, sh, 1.2, 10); aerial(2.1, .89, sh, 1.1, 8); aerial(-3.1, .89, sh, 1.2, 9); aerial(2.62, 2.39, sh, 1.0, 7);
  const glass = [], extra = [], taken = [[-2.15, 1.89], [2.95, 1.39], [2.1, .89], [-3.1, .89], [2.62, 2.39], [-2.55, 1.39], [3.05, 1.89], [-2.0, 1.39], [-2.95, 1.89], [-2.55, 2.39], [2.45, 1.39], [2.5, 1.89], [3.1, .89], [-2.35, .89], [-3.15, 1.39], ...L.GLOWS.filter(g => g[2] === -19.12).map(g => [g[0], g[1] - .22])];
  const kinds = [(x, y, z, k) => { glass.push(new THREE.SphereGeometry(.075 * k, 20, 14).translate(x, y + .135 * k, z)); gold.push(lathe([[0, 0], [.065 * k, 0], [.058 * k, .012], [.020, .025], [.030 * k, .060 * k], [.058 * k, .078 * k], [.050 * k, .082 * k], [0, .065 * k]], 16, [x, y, z])); },
    (x, y, z, k) => extra.push([x, y, z, k * (.55 + r() * .6)]),
    (x, y, z, k) => { const h = .30 * k; glass.push(lathe([[0, .02], [.05 * k, .03], [.055 * k, .10 * k], [.010, h / 2], [.055 * k, h - .10 * k], [.05 * k, h - .03], [0, h - .02]], 16, [x, y, z])); for (const q of [0, h - .018]) gold.push(lathe([[0, 0], [.072 * k, 0], [.072 * k, .018], [0, .018]], 16, [x, y + q, z])); for (let i = 0; i < 3; i++) { const a = i * 2.094 + x * 9; gold.push(tube([[x + Math.cos(a) * .062 * k, y, z + Math.sin(a) * .062 * k], [x + Math.cos(a) * .062 * k, y + h, z + Math.sin(a) * .062 * k]], .0055, 2, 5)); } },
    (x, y, z, k) => { let h = 0; for (let i = 0; i < 2 + (r() * 2 | 0); i++) { const t = .05 + r() * .04, a = .075 * k * (1 - i * .16); w.push(box(x - a, x + a, y + h, y + h + t, z - a * .8, z + a * .8, .006)); gold.push(box(x - .010, x + .010, y + h + t * .35, y + h + t * .75, z + a * .8 - .002, z + a * .8 + .006, .002)); h += t + .002; } },
    (x, y, z, k) => { const t = lathe([[0, 0], [.018, 0], [.018, .10], [.024, .102], [.024, .115], [.026, .12], [.026, .24], [.034, .243], [.034, .27], [0, .27]], 14); t.scale(k, k, k).rotateZ(-.95).rotateY(.5).translate(x - .09 * k, y + .10 * k, z); gold.push(t, lathe([[0, 0], [.05 * k, 0], [.045 * k, .010], [.008, .02], [.008, .16 * k], [0, .16 * k]], 12, [x, y, z])); },
    (x, y, z, k) => { const R = .115 * k; gold.push(strip(new THREE.TorusGeometry(R, .008, 8, 36).rotateY(.25).translate(x, y + R + .05, z)), strip(new THREE.TorusGeometry(R * .62, .004, 6, 30).rotateY(.25).translate(x, y + R + .05, z)), box(x - .05 * k, x + .05 * k, y, y + .018, z - .03, z + .03, .004), box(x - .008, x + .008, y, y + .06, z - .006, z + .006, .002)); for (let i = 0; i < 4; i++) { const a = r() * 6.28; gold.push(tube([[x, y + R + .05, z], [x + Math.cos(a) * R * .97, y + R + .05 + Math.sin(a) * R, z - Math.cos(a) * R * .25]], .003, 2, 4)); } },
    (x, y, z, k) => { glass.push(lathe([[0, 0], [.04 * k, 0], [.052 * k, .03], [.052 * k, .12 * k], [.018, .17 * k], [.016, .21 * k], [0, .21 * k]], 16, [x, y, z])); gold.push(lathe([[0, 0], [.022, 0], [.024, .02], [.010, .035], [0, .05]], 10, [x, y + .20 * k, z])); }];
  for (const s of [-1, 1]) [.16, .89, 1.39, 1.89, 2.39].forEach((y, q) => { for (let i = 0; i < 9; i++) { const x = s * (1.88 + i * .178 + (r() - .5) * .04); if (taken.some(t => Math.abs(t[1] - y) < .1 && Math.abs(t[0] - x) < .165)) continue; kinds[(i * 3 + q * 5 + (s > 0 ? 2 : 0) + (r() * 2 | 0)) % 7](x, y, z0 + (i % 2 ? .17 : .31), q === 0 ? 1.15 : .82 + r() * .22); } });
  const ring = (R, t, x, y, z, rx, ry) => gold.push(strip(new THREE.TorusGeometry(R, t, 6, 40).rotateX(rx).rotateY(ry).translate(x, y, z))); for (const [x, y, k] of [[-2.55, 1.39, 1], [3.05, 1.89, .8]]) { ring(.13 * k, .006, x, y + .22 * k, sh, 0, .4); ring(.11 * k, .005, x, y + .22 * k, sh, 1.2, .2); ring(.09 * k, .005, x, y + .22 * k, sh, .4, 1.3); gold.push(new THREE.SphereGeometry(.03 * k, 12, 8).translate(x, y + .22 * k, sh), lathe([[0, 0], [.07 * k, 0], [.06 * k, .015], [.012, .03], [.012, .09 * k], [0, .09 * k]], 14, [x, y, sh])); }
  const tops = [[-2.0, 1.39, 1], [-2.95, 1.89, 1.2], [-2.55, 2.39, .9], [2.45, 1.39, .8], [2.5, 1.89, 1.25], [3.1, .89, 1.1], [-2.35, .89, 1.4], [-3.15, 1.39, .7]].map(([x, y, k]) => [x, y, sh + .06, k]).concat(extra);
  return { wood: merge(w), gold: merge(gold), glass: merge(glass), tops, top: lathe([[0, 0], [.008, .012], [.03, .05], [.085, .095], [.092, .108], [.085, .118], [.05, .126], [.02, .135], [.012, .15], [.012, .20], [.020, .212], [.012, .226], [0, .23]], 22) };
}
export function buildProps() {
  const o = {}, wood = [], paper = [], iron = [];
  const ld = []; for (const s of [-1, 1]) ld.push(box(s * .22 - .02, s * .22 + .02, 0, 3.15, -.03, .03, .008)); for (let i = 0; i < 9; i++) ld.push(lathe([[0, -.22], [.016, -.22], [.018, 0], [.016, .22], [0, .22]], 7).rotateZ(1.5708).translate(0, .28 + i * .33, 0)); o.ladder = merge(ld).rotateX(-.20);
  o.wand = lathe([[0, -.17], [.011, -.168], [.013, -.14], [.0095, -.12], [.0125, -.10], [.0095, -.075], [.0105, -.06], [.0065, -.05], [.0055, .05], [.0028, .17], [0, .171]], 10);
  const page = (s) => surface(14, 8, (u, v) => { const x = u * .20; return [s * x, .012 + .030 * Math.sin(Math.min(1, u * 1.25) * 2.6) * (1 - u * .35) + (s > 0 ? .004 : 0), (v - .5) * .28 * s]; }, true); o.pages = mergeGeometries([page(1), page(-1)]); o.cover = merge([box(-.212, .212, 0, .008, -.15, .15, .003)]);
  o.curl = surface(14, 14, (u, v) => { const x = (u - .5) * .36, y = (.5 - v) * .52; return [x, y, .012 + .09 * Math.pow(v, 6) * (1 - u * .5) + .05 * Math.pow(u, 8) * Math.pow(v, 2) + .004 * Math.sin(v * 9)]; }, true);
  o.bottle = lathe([[0, 0], [.036, 0], [.040, .01], [.040, .13], [.034, .16], [.016, .19], [.014, .235], [.018, .238], [.018, .25], [.012, .25]], 16); o.mug = merge([lathe([[0, 0], [.042, 0], [.046, .01], [.044, .10], [.047, .105], [.040, .105], [.038, .015], [0, .015]], 16), tube([[.044, .085, 0], [.078, .075, 0], [.076, .035, 0], [.043, .025, 0]], .007, 12, 6)]);
  const sc = [[-.62, .012, .34], [-.42, .02, .30], [-.28, .10, .20], [-.14, .268, .10], [.02, .300, .02], [.16, .275, -.08], [.30, .14, -.14], [.38, .03, -.16], [.52, .014, -.10], [.70, .012, -.16], [.84, .012, -.30], [.86, .013, -.46]], cv = new THREE.CatmullRomCurve3(sc.map(p => new THREE.Vector3(...p)));
  // Laid over the cushion it belongs to, following that cushion's own profile.
  const SC = L.CUSHIONS[L.SCARF], over = (x) => { const q = Math.abs(x) / (SC[2] * .95); return q < 1 ? .01 + SC[3] * 1.35 * (.34 + .70 * Math.pow(1 - q ** 4, .48)) + .012 : .012; };
  o.scarf = surface(150, 8, (u, v) => { const p = cv.getPoint(u); p.x *= 1.15; p.y = (over(p.x - .035) + over(p.x) + over(p.x + .035)) / 3; const t = cv.getTangent(u), n = new THREE.Vector3(-t.z, 0, t.x).normalize(), w = (v - .5) * .21 * (1 - .18 * Math.sin(u * 9)); return [p.x + n.x * w, p.y + .010 * Math.sin(v * 12 + u * 14) + .012 * Math.sin(v * 3.14), p.z + n.z * w]; }, true);
  o.quill = merge([tube([[0, 0, 0], [.01, .09, .005], [.04, .20, .012], [.085, .29, .02]], .0018, 16, 4), surface(10, 4, (u, v) => { const x = .02 + u * .07, y = .09 + u * .21; return [x + (v - .5) * .042 * Math.sin(u * 3.0 + .1), y - (v - .5) * .03 * Math.sin(u * 3.0 + .1), .012 + .006 * Math.sin(v * 5)]; })]); o.ink = lathe([[0, 0], [.028, 0], [.030, .006], [.028, .035], [.014, .045], [.014, .055], [.018, .058], [.010, .058]], 12);
  o.whistle = merge([new THREE.CylinderGeometry(.020, .020, .026, 20).rotateX(1.5708).translate(0, .020, 0), box(.002, .062, .022, .040, -.012, .012, .003), box(.012, .022, .039, .0425, -.012, .012, .001), strip(new THREE.TorusGeometry(.009, .0022, 6, 16).translate(-.027, .022, 0))]);
  o.cord = tube([[-.034, .020, .002], [-.055, .004, .020], [-.02, .003, .050], [.045, .003, .040], [.070, .003, .062], [.074, -.012, .078], [.072, -.075, .080], [.066, -.115, .079]], .0028, 40, 6);
  o.board = merge([box(-.34, .34, -.44, .44, -.035, 0, .008), ...[[-.34, .34, .40, .46], [-.34, .34, -.46, -.40]].map(a => box(a[0] - .03, a[1] + .03, a[2], a[3], -.03, .018, .008)), ...[[-.37, -.31], [.31, .37]].map(a => box(a[0], a[1], -.45, .45, -.03, .016, .008))]); o.pin = new THREE.SphereGeometry(.009, 8, 6);
  return o;
}
export function buildCorridor() {
  const C = L.COR, rock = [], trim = [], iron = [], W = L.WIN, hz = C.z / 2, va = L.archPts(hz, C.spring, C.apex, 10);
  rock.push(strip(surface(va.length - 1, 1, (u, v) => { const p = va[Math.round(u * (va.length - 1))]; return [-C.x + 2 * C.x * v, p[1], hz + p[0]]; }))); rock.push(strip(surface(1, 1, (u, v) => [C.x - 2 * C.x * u, v * C.spring, C.z])));
  rock.push(flat([[0, 0], ...va.map(([x, y]) => [x + hz, y]), [C.z, 0]], [], (a, y) => [-C.x, y, a]));
  const op = (hw) => [[-hw, W.sill], ...L.archPts(hw, W.spring, W.apex, 10), [hw, W.sill]].map(([a, y]) => [a + W.z, y]); rock.push(flat([[0, 0], ...va.map(([x, y]) => [x + hz, y]), [C.z, 0]], [op(W.hw + .25)], (a, y) => [C.x, y, a]));
  const J = [[0, .42], [0, .10], [.04, .06], ...roll(.10, .04, .05, Math.PI, .2, 4), [.17, .0], [.25, -.02], [.27, .04]]; trim.push(sweep(op(W.hw), J, (a, y, d) => [C.x + d, y, a])); trim.push(box(C.x - .10, C.x + .45, W.sill - .16, W.sill, W.z - W.hw - .3, W.z + W.hw + .3, .03));
  const M = [[-.035, .30], [-.035, .24], [0, .20], [.035, .24], [.035, .30]], mm = (a, y, d) => [C.x + d, y, a]; trim.push(sweep([[W.z, W.sill], [W.z, W.spring + .55]], M, mm)); for (const s of [-1, 1]) trim.push(sweep(L.archPts(W.hw / 2, W.spring - .1, W.spring + .62, 7).map(([a, y]) => [a + W.z + s * W.hw / 2, y]), M, mm)); trim.push(sweep(Array.from({ length: 16 }, (_, i) => [W.z + Math.cos(-i / 16 * 6.2832) * .20, W.spring + .78 + Math.sin(-i / 16 * 6.2832) * .20]), M, mm, true));
  const RIB = [[.0, -.16], [.05, -.16], [.09, -.08], ...roll(.10, 0, .06, 1.3, -1.3, 5), [.09, .08], [.05, .16], [0, .16]]; for (const x of [-7.3, -3.9, 3.9, 7.3]) { trim.push(sweep(va.map(([a, y]) => [a * .99 + hz, y]), RIB.map(([a, b]) => [-a, b]), (a, y, d) => [x + d, y, a])); for (const [z, s] of [[0, 1], [C.z, -1]]) trim.push(lathe([[0, -.42], [.03, -.40], [.05, -.30], [.10, -.16], [.15, -.08], [.17, 0], [0, 0]], 10, [x, C.spring + .04, z + s * .02])); }
  for (const s of [0, 1]) trim.push(sweep([[-C.x, C.spring - .10], [C.x, C.spring - .10]], [[0, -.1], [.0, .05], [.03, .06], ...roll(.07, .05, .045, -1.4, 1.4, 5), [.13, .05], [.16, .02], [.17, -.1]], (x, y, d) => [x, y, s ? C.z - d : d + .02]));
  trim.push(sweep([[-C.x, 0], [C.x, 0]], [[.22, 0], [.20, .05], [.16, .06], [0, .07]], (x, y, d) => [x, y, C.z - d]));
  const vase = lathe([[0, 0], [.26, 0], [.28, .05], [.22, .10], [.20, .16], [.34, .42], [.44, .78], [.43, 1.05], [.30, 1.32], [.20, 1.46], [.19, 1.58], [.27, 1.70], [.25, 1.71], [.17, 1.60]], 40, [-5.9, 0, .72]);
  const rod = merge([tube([[-3.35, 3.46, 3.47], [0, 3.45, 3.47], [3.35, 3.46, 3.47]], .022, 20, 8), ...[-3.38, 3.38].map(x => lathe([[0, -.07], [.04, -.03], [.045, .0], [.03, .04], [.012, .06], [0, .09]], 10).rotateZ(x > 0 ? -1.5708 : 1.5708).translate(x, 3.46, 3.47))]);
  return { rock: merge(rock), trim: merge(trim), vase, rod, glass: flat(op(W.hw + .02), [], (a, y) => [C.x + .27, y, a]) };
}
export function buildCandles() { const wax = [], dish = []; for (const [x, z, h, r, y0 = 0] of L.CANDLES) { const i0 = wax.length; wax.push(lathe([[0, .012], [r * 1.25, .012], [r * 1.1, .02], [r, .03], [r, h - .006], [r * .86, h + .004], [r * .6, h - .006], [0, h - .010]], 14, [x, y0, z])); wax.push(tube([[r, h - .004, 0], [r * 1.16, h * .7, .002], [r * 1.12, h * .35, 0]].map(([a, y]) => [x + a * Math.cos(x * 40), y0 + y, z + a * Math.sin(x * 40)]), .0045, 8, 5)); for (const g of wax.slice(i0)) { const n = g.attributes.position.count, uv = new Float32Array(n * 2); for (let k = 0; k < n; k++) uv[k * 2] = y0 + h; g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); } } for (const i of [1, 5, 7, 9, 11]) { const c = L.CANDLES[i]; dish.push(lathe([[0, 0], [.17, 0], [.21, .014], [.215, .018], [.205, .018], [.165, .008], [0, .008]], 30, [c[0] + [.0, 0, .02, .02, .02, .02, .02, -.05, 0, -.05, 0, -.05][i] * 1.0, .004, c[1] + .05])); } const keepUv = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!/^(position|normal|uv)$/.test(k)) o.deleteAttribute(k); return o; }; return { wax: mergeGeometries(wax.map(keepUv)), dish: merge(dish) }; }
export const wallGrid = (hi) => { const g = new THREE.PlaneGeometry(2 * L.COR.x, L.COR.spring, hi ? 360 : 200, hi ? 90 : 50).translate(0, L.COR.spring / 2, 0); return g; };
export const doorPatch = (hi) => new THREE.PlaneGeometry(2.6, 3.3, hi ? 200 : 120, hi ? 250 : 150).translate(0, 1.65, 0);
// aF: +1 carved front, -1 carved back, 0 edge. Origin at the hinge.
export function buildLeaf(hi) {
  const D = L.DOOR, nu = hi ? 110 : 60, nv = hi ? 200 : 110, top = (x) => L.archY(x, D.hw, D.spring, D.apex), all = [], f = [];
  for (const s of [1, -1]) { const g = surface(nu, nv, (u, v) => { const x = (u * 2 - 1) * D.hw * .998 * s; return [x, .006 + v * (top(x) - .008), 0]; }).toNonIndexed(); all.push(g); f.push(new Float32Array(g.attributes.position.count).fill(s)); }
  const e = arch(D.hw * .998, .006, D.spring, D.apex - .002, 14), g = sweep(e, [[0, -.05], [0, -.12]], (x, y, d) => [x, y, d]); all.push(g); f.push(new Float32Array(g.attributes.position.count)); const m = merge(all); m.setAttribute('aF', new THREE.BufferAttribute(Float32Array.from(f.flatMap(a => [...a])), 1)); return m;
}
export function buildHandle() { return merge([lathe([[0, 0], [.048, 0], [.046, .010], [.030, .016], [.020, .022], [.016, .045], [0, .045]], 20).rotateX(1.5708), strip(new THREE.TorusGeometry(.058, .0085, 8, 32).rotateX(.12).translate(0, -.050, .036)), new THREE.SphereGeometry(.018, 12, 8).translate(0, .004, .040), box(-.020, .020, -.19, -.125, 0, .008, .004), lathe([[0, 0], [.012, 0], [.008, .006], [0, .008]], 8).rotateX(1.5708).translate(0, .075, 0)]); }
