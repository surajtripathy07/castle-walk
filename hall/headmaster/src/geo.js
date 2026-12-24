import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as L from './layout.js';
export * from './objects.js';

const { R, WT, H, CEIL } = L;
export const strip = (g, uv = false) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (k !== 'position' && k !== 'normal' && !(uv && k === 'uv')) o.deleteAttribute(k); if (uv && !o.attributes.uv) o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(o.attributes.position.count * 2), 2)); return o; };
export const merge = (list, uv = false) => mergeGeometries(list.filter(Boolean).map(g => strip(g, uv)));
export const box = (x0, x1, y0, y1, z0, z1, r = .01) => { const w = x1 - x0, h = y1 - y0, d = z1 - z0; const g = r ? new RoundedBoxGeometry(w, h, d, 1, Math.min(r, w / 2.1, h / 2.1, d / 2.1)) : new THREE.BoxGeometry(w, h, d); return strip(g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)); };
export const lathe = (pts, seg, at = [0, 0, 0], a = .7) => strip(toCreasedNormals(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), seg), a).translate(...at));
const M4 = new THREE.Matrix4(), E = new THREE.Euler();
const place = (g, x, y, z, ry = 0, rx = 0, rz = 0) => g.applyMatrix4(M4.makeRotationFromEuler(E.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
// Quad grid from a parametric surface, smooth shaded.
export function surface(nu, nv, f, keepUv = false) {
  const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...f(i / nu, j / nv)); uv.push(i / nu, j / nv); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i; ix.push(a, a + 1, a + nu + 2, a, a + nu + 2, a + nu + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); if (!keepUv) g.deleteAttribute('uv'); return g;
}
// A pillowed block: a superellipsoid whose faces swell a little, as stuffing does. h = half sizes; e < .5 is boxy.
export function blob(c, h, e = .32, tilt = 0, nu = 22, nv = 12, sag = 0) {
  const sp = (v, k) => Math.sign(v) * Math.pow(Math.abs(v), k);
  const g = surface(nu, nv, (u, v) => { const th = -Math.PI + 2 * Math.PI * u, ph = -Math.PI / 2 + Math.PI * v; let x = h[0] * sp(Math.cos(ph), e) * sp(Math.sin(th), e), y = h[1] * sp(Math.sin(ph), e), z = h[2] * sp(Math.cos(ph), e) * sp(Math.cos(th), e); if (sag && y > 0) y -= sag * (1 - (x / h[0]) ** 2) * (1 - (z / h[2]) ** 2) * h[1]; return [x, y, z]; });
  g.rotateX(tilt).translate(...c); return g;
}

// ---------------------------------------------------------------- the shell
// The inner wall as a cylinder; openings are cut by the shader from the same numbers (L.wallSd), so this stays a plain grid.
export function buildWall(na = 200, ny = 6) { return strip(surface(na, ny, (u, v) => { const a = u * Math.PI * 2; return [Math.cos(a) * R, v * H, Math.sin(a) * R]; }).scale(1, 1, 1)); }
// For the baker only: the same wall with real holes, so light really passes through the windows and the doors.
export function bakeWall() { const tris = [], na = 720, ny = 46; for (let j = 0; j < ny; j++) for (let i = 0; i < na; i++) { const a0 = i / na * Math.PI * 2, a1 = (i + 1) / na * Math.PI * 2, y0 = j / ny * H, y1 = (j + 1) / ny * H; if (L.wallSd((a0 + a1) / 2, (y0 + y1) / 2) < 0) continue; const P = (a, y) => [Math.cos(a) * R, y, Math.sin(a) * R]; tris.push(...P(a0, y0), ...P(a1, y0), ...P(a1, y1), ...P(a0, y0), ...P(a1, y1), ...P(a0, y1)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris, 3)); g.computeVertexNormals(); return g; }
// The outer skin, so nothing leaks: a closed drum beyond the wall's thickness.
export function buildOuter() { return merge([strip(surface(64, 1, (u, v) => { const a = -u * Math.PI * 2; return [Math.cos(a) * (R + WT + 1.8), -0.2 + v * (CEIL + .6), Math.sin(a) * (R + WT + 1.8)]; }))]); }

// A reveal through the wall's thickness for an opening, from its 2D outline in the wall's (s, y) plane. Splay widens it towards the room.
function reveal(a, outline, depth, splay = 0, z0 = 0) { const n = outline.length, pos = []; const P = (s, y, d) => { const k = 1 + splay * (1 - d / depth), ss = s * k, ang = a + ss / R, r = R + d + z0; return [Math.cos(ang) * r + 0, y, Math.sin(ang) * r]; };
  for (let i = 0; i < n - 1; i++) { const [s0, y0] = outline[i], [s1, y1] = outline[i + 1]; pos.push(...P(s0, y0, 0), ...P(s0, y0, depth), ...P(s1, y1, depth), ...P(s0, y0, 0), ...P(s1, y1, depth), ...P(s1, y1, 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return toCreasedNormals(g, .5); }
export function buildGlass() { const out = []; for (const w of L.WINS) { const d = .72, ang = (s) => w.a + s / R; const g = surface(10, 16, (u, v) => { const s = (u - .5) * 2 * w.ghw, y = w.sill + v * (w.apex - .12 - w.sill), r = R + d; return [Math.cos(ang(s)) * r, y, Math.sin(ang(s)) * r]; }, true); const n = g.attributes.uv; const ai = new Float32Array(n.count).fill(L.WINS.indexOf(w)); g.setAttribute('aWin', new THREE.BufferAttribute(ai, 1)); out.push(g); } return mergeGeometries(out.map(g => g.index ? g.toNonIndexed() : g)); }
export function buildFloor() { return strip(new THREE.CircleGeometry(R + .02, 96).rotateX(-Math.PI / 2), true); }
// ---------------------------------------------------------------- the hearth
// Built in a frame where +x runs into the wall, at angle 0; the chimney breast's face is at x = F0.
export const F0 = R - L.FIRE.breastD;
export function buildHearth() {
  const f = L.FIRE, bw = f.breastW, stone = [], soot = [], iron = [], logs = [];
  const zc = (z) => Math.sqrt(Math.max(0, R * R - z * z)) + .4;
  // Breast: two piers beside the opening and the wall of stone above it, up to the ceiling.
  stone.push(box(F0, zc(bw), 0, CEIL, -bw, -f.w - .32, .02), box(F0, zc(bw), 0, CEIL, f.w + .32, bw, .02), box(F0, zc(1.4), f.h + .38, CEIL, -f.w - .34, f.w + .34, .02));
  // Jambs: thick dressed stone standing proud of the breast, a lintel across them, and a deep mantel shelf on two corbels.
  for (const sg of [-1, 1]) { const z0 = sg > 0 ? f.w : -f.w - .42, z1 = sg > 0 ? f.w + .42 : -f.w; stone.push(box(F0 - .24, F0 + .05, 0, f.h + .08, z0, z1, .03), box(F0 - .3, F0 - .2, 0, .22, z0 - .03, z1 + .03, .02), box(F0 - .38, F0 - .2, f.mantel - .42, f.mantel - .12, sg > 0 ? f.w + .08 : -f.w - .34, sg > 0 ? f.w + .34 : -f.w - .08, .03)); }
  stone.push(box(F0 - .24, F0 + .05, f.h + .06, f.mantel - .12, -f.w - .42, f.w + .42, .03), box(F0 - .27, F0 - .22, f.h + .2, f.h + .26, -f.w - .3, f.w + .3, .01));
  stone.push(box(F0 - .46, F0 + .02, f.mantel - .12, f.mantel, -f.w - .66, f.w + .66, .03));
  // The hearthstone, a step proud of the floor, cracked into three slabs.
  for (let i = 0; i < 3; i++) stone.push(box(F0 - f.hearth[1], F0 + .02, 0, .055, -f.hearth[0] + i * 2 * f.hearth[0] / 3 + .006, -f.hearth[0] + (i + 1) * 2 * f.hearth[0] / 3 - .006, .012));
  // The firebox: back, sides and throat, all blackened.
  const bx = F0 + f.d; soot.push(box(bx, bx + .2, 0, f.h + .5, -f.w - .1, f.w + .1, 0), box(F0, bx, 0, f.h + .5, -f.w - .2, -f.w, 0), box(F0, bx, 0, f.h + .5, f.w, f.w + .2, 0), box(F0 + .25, bx + .1, f.h, f.h + .55, -f.w - .1, f.w + .1, 0), box(F0, bx, -.02, .0, -f.w, f.w, 0));
  // Fire basket and andirons.
  const bar = (x0, y0, z0, x1, y1, z1, r = .016) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6); g.translate(0, a.distanceTo(b) / 2, 0); g.applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(), b.clone().sub(a), Math.abs(b.z - a.z) > .9 * a.distanceTo(b) ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1)).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); g.translate(a.x, a.y, a.z); return strip(g); };
  // A plain iron fire basket: bars across the front stacked like a ladder on its side, a floor of bars, short legs.
  const gx0 = F0 + .2, gx1 = F0 + .72, gy = .22; for (const y of [gy, gy + .09, gy + .18, gy + .27]) iron.push(bar(gx0 - (y - gy) * .12, y, -.7, gx0 - (y - gy) * .12, y, .7, .013));
  for (let i = 0; i < 6; i++) { const z = -.6 + i * .24; iron.push(bar(gx0, gy, z, gx1, gy, z, .011), bar(gx0, gy, z, gx0 - .032, gy + .27, z, .01)); }
  for (const z of [-.7, .7]) iron.push(bar(gx0, gy, z, gx1, gy, z, .016), bar(gx0, 0, z, gx0, gy + .3, z, .018), bar(gx1, 0, z, gx1, gy + .12, z, .016));
  for (const z of [-.8, .8]) { iron.push(lathe([[0, 0], [.07, 0], [.06, .03], [.02, .06], [.025, .38], [.045, .42], [.03, .48], [0, .5]], 10, [F0 - .05, 0, z])); iron.push(bar(F0 - .05, .06, z, F0 + .7, .06, z, .02)); }
  // Logs: split oak, three across and one on top, charred where the flames lick.
  const log = (x, y, z, len, r, ry, rz) => { const g = new THREE.CylinderGeometry(r * .92, r, len, 11, 4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + .08 * Math.sin(a * 5 + p.getY(i) * 3) + .05 * Math.sin(a * 11); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); g.rotateZ(Math.PI / 2); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return strip(g); };
  logs.push(log(F0 + .46, gy + .1, -.18, 1.05, .085, 1.48, .05), log(F0 + .38, gy + .1, .2, .95, .075, 1.62, -.04), log(F0 + .58, gy + .12, .02, 1.1, .09, 1.56, .02), log(F0 + .45, gy + .27, .0, .9, .07, 1.3, .12), log(F0 + .3, gy + .23, -.32, .6, .055, .9, .3));
  const bed = blob([F0 + .46, gy + .05, 0], [.27, .07, .7], .45, 0, 24, 8); // the embers lie in the basket, not on the floor under it
  return { stone: merge(stone), soot: merge(soot), iron: merge(iron), logs: merge(logs), bed: strip(bed) };
}
// An oak door leaf of planks with iron straps, hinged at its left edge (local x = 0), facing +x.
export function buildDoor(hw, spring, apex) {
  const o = [[0, 0], [2 * hw, 0], ...L.archPts(hw, spring, apex, 10).map(([s, y]) => [s + hw, y]).slice(1), [0, 0]];
  const sh = new THREE.Shape(L.archPts(hw - .02, spring, apex - .02, 12).map(([s, y]) => new THREE.Vector2(s + hw, y)).concat([new THREE.Vector2(2 * hw - .02, 0), new THREE.Vector2(.02, 0)]));
  const leaf = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 6 }); leaf.translate(0, 0, -.035);
  const straps = []; for (const y of [.35, 1.35, spring + .2]) straps.push(box(.02, 2 * hw * .82, y, y + .055, .045, .06, .004)); straps.push(lathe([[0, 0], [.05, 0], [.04, .012], [.012, .016], [0, .016]], 10, [2 * hw - .16, 1.0, .05]).rotateX(Math.PI / 2).translate(0, 0, 0));
  return { leaf: strip(leaf), iron: merge(straps) };
}
export function buildCandle() { return { wax: lathe([[0, .0], [.022, 0], [.022, .1], [.018, .108], [0, .11]], 10), dish: lathe([[0, 0], [.06, 0], [.065, .01], [.03, .014], [.025, .03], [.03, .035], [0, .035]], 14) }; }
export function buildLamp() { return { brass: lathe([[0, 0], [.08, 0], [.085, .015], [.04, .03], [.03, .14], [.07, .19], [.075, .22], [.05, .26], [.03, .27], [0, .27]], 18), glass: lathe([[.032, .27], [.045, .31], [.05, .36], [.03, .42], [.028, .52], [0, .52]], 14) }; }
export function buildSconce() { return merge([box(-.02, .02, -.18, .18, -.05, .05, .005), box(-.24, .0, -.012, .012, -.012, .012, .002), lathe([[0, 0], [.055, 0], [.06, .012], [.02, .018], [0, .02]], 12, [-.24, .0, 0])]); }
export function buildBook() { return box(-.5, .5, 0, 1, -.5, .5, .04); }
export function buildSheet() { return strip(new THREE.PlaneGeometry(1, 1, 3, 3).rotateX(-Math.PI / 2), true); }

// ================================================================ the headmaster's office
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const rod = (a, b, r = .01, seg = 6) => { const A = V3(...a), B = V3(...b), len = A.distanceTo(B), g = new THREE.CylinderGeometry(r, r, len, seg); g.translate(0, len / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), B.clone().sub(A).normalize())); g.translate(A.x, A.y, A.z); return strip(g); };
const ball = (r, at = [0, 0, 0], w = 12, h = 8) => strip(new THREE.SphereGeometry(r, w, h).translate(...at));
const ring = (r, tube, at = [0, 0, 0], rx = 0, rz = 0, arc = Math.PI * 2, seg = 40) => { const g = new THREE.TorusGeometry(r, tube, 6, seg, arc); g.rotateX(rx); g.rotateZ(rz); g.translate(...at); return strip(g); };
const turnY = (g, a) => { g.rotateY(a); return g; };
const move = (g, x, y, z) => { g.translate(x, y, z); return g; };
// Put a piece built at the wall's angle 0 (its +x running into the wall) at angle a.
const toWall = (g, a) => { g.rotateY(-a); return g; };

// Moulded courses round the room: a plinth at the floor and a deep cornice under the dome.
export function buildCourses() {
  const rg = (prof, seg = 128) => lathe(prof.map(([r, y]) => [R - r, y]), seg);
  return merge([rg([[0, H - .5], [.06, H - .44], [.07, H - .36], [.2, H - .22], [.26, H - .08], [.3, H], [0, H]])]);
}
export function buildOpenings() {
  const stone = [], sill = [];
  for (const w of L.WINS) { const k = w.hw / w.ghw - 1;
    stone.push(reveal(w.a, [[-w.ghw, w.sill], ...L.archPts(w.ghw, w.spring - .05, w.apex - .12, 14).map(p => [p[0], p[1]]), [w.ghw, w.sill]].reverse(), .72, k));
    const g = box(-.14, .78, w.sill - .08, w.sill, -w.hw - .07, w.hw + .07, .015); g.rotateY(-w.a); g.translate(Math.cos(w.a) * (R - .1), 0, Math.sin(w.a) * (R - .1)); sill.push(g); }
  const d = L.DOOR; stone.push(reveal(d.a, [[-d.hw, 0], ...L.archPts(d.hw, d.spring, d.apex, 12), [d.hw, 0]].reverse(), d.len + .02, .0));
  // the threshold: one worn slab through the wall's thickness
  sill.push(box(-d.hw, d.hw, -.06, .004, R - .06, R + d.len + .04, .0));
  return { stone: merge(stone), sill: merge(sill) };
}
// The dome: a stone shell springing from the cornice, with ribs that meet at a boss.
export function buildDome() {
  const prof = (t) => [R * Math.cos(t * Math.PI / 2), H + (CEIL - H) * Math.sin(t * Math.PI / 2)];
  const shell = strip(surface(96, 16, (u, v) => { const a = u * Math.PI * 2, [r, y] = prof(v); return [Math.cos(a) * r, y, Math.sin(a) * r]; }));
  const ribs = []; const N = 12; for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI * 2, pts = []; for (let j = 0; j <= 14; j++) { const [r, y] = prof(j / 14 * .97); pts.push(V3(Math.cos(a) * (r - .05), y - .05, Math.sin(a) * (r - .05))); } ribs.push(strip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .13, 6))); }
  ribs.push(lathe([[0, CEIL - .5], [.2, CEIL - .46], [.42, CEIL - .3], [.5, CEIL - .18], [.5, CEIL], [0, CEIL]], 24));
  return { shell, ribs: merge(ribs) };
}
// The stair head beyond the door: a round well, the top of a winding stair and the flat stone where it lets you off.
export function buildLanding() {
  const { r, c, h } = L.LAND, d = L.DOOR, gap = Math.asin((d.hw + .06) / r), a0 = -Math.PI / 2, stone = [], steps = [];
  stone.push(strip(surface(48, 4, (u, v) => { const a = a0 + gap + u * (Math.PI * 2 - 2 * gap); return [Math.cos(a) * r, -2.4 + v * (h + 2.4), c + Math.sin(a) * r]; })));
  stone.push(lathe([[0, -2.4], [.17, -2.4], [.17, h], [0, h]], 14, [0, 0, c]));
  stone.push(strip(new THREE.CircleGeometry(r + .05, 32).rotateX(Math.PI / 2).translate(0, h, c)));
  // the flat wall round the door on this side, and the jambs that join it to the well
  { const sh = new THREE.Shape([[-1.0, 0], [1.0, 0], [1.0, h], [-1.0, h]].map(p => new THREE.Vector2(...p))); sh.holes.push(new THREE.Path([[-d.hw, 0], ...L.archPts(d.hw, d.spring, d.apex, 12), [d.hw, 0]].map(p => new THREE.Vector2(...p)))); stone.push(strip(new THREE.ShapeGeometry(sh, 8).translate(0, 0, R + d.len))); }
  for (const s of [-1, 1]) stone.push(box(s > 0 ? d.hw + .06 : -1.0, s > 0 ? 1.0 : -d.hw - .06, 0, h, R + d.len, R + d.len + .3, 0));
  const q = (t, rr, y) => [Math.cos(t) * rr, y, c + Math.sin(t) * rr], wedge = (t0, t1, y, drop) => { const P = [], k = 5; for (let j = 0; j < k; j++) { const u0 = t0 + (t1 - t0) * j / k, u1 = t0 + (t1 - t0) * (j + 1) / k; P.push(...q(u0, .17, y), ...q(u1, r, y), ...q(u0, r, y), ...q(u0, .17, y), ...q(u1, .17, y), ...q(u1, r, y)); } P.push(...q(t0, .17, y - drop), ...q(t0, r, y), ...q(t0, r, y - drop), ...q(t0, .17, y - drop), ...q(t0, .17, y), ...q(t0, r, y), ...q(t1, .17, y - drop), ...q(t1, r, y - drop), ...q(t1, r, y), ...q(t1, .17, y - drop), ...q(t1, r, y), ...q(t1, .17, y)); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g; };
  const A = L.deg(200), B = L.deg(340), per = L.deg(22); steps.push(wedge(A, B, 0, .3));
  for (let i = 1; i <= 10; i++) steps.push(wedge(B + (i - 1) * per, B + i * per, -i * .19, .25));
  return { stone: merge(stone), steps: merge(steps) };
}
// The oak door's furniture: a brass griffin for a knocker on the outside (B2 c11), a knob on the inside (B5 c37). Leaf frame: hinge at x = 0, the outside is -z.
export function buildDoorBrass() { const hw = L.DOOR.hw, k = [], S = 1.25, cx = hw + .03, cy = 1.62;
  // The griffin (B2 c12): its head in profile as on a coat of arms, modelled as one rounded casting: a height field raised inside the
  // outline (a great hooked beak, a heavy brow over a sunk eye, one long pricked ear, a ruff of neck feathers), smooth all over. A heavy ring hangs from the beak.
  const O = [[.075, -.1], [.07, -.03], [.06, .03], [.075, .07], [.105, .15], [.045, .09], [.02, .1], [-.02, .095], [-.05, .08], [-.075, .06], [-.11, .045], [-.14, .02], [-.15, -.02], [-.14, -.045], [-.125, -.02], [-.1, -.005], [-.06, .0], [-.1, -.02], [-.105, -.035], [-.07, -.035], [-.04, -.05], [-.035, -.08], [-.045, -.11], [-.02, -.095], [-.01, -.125], [.01, -.1], [.025, -.13], [.045, -.1], [.06, -.125]];
  const inside = (x, y) => { let c = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) { const [xi, yi] = O[i], [xj, yj] = O[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
  const seg = (x, y, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - ax - dx * t, y - ay - dy * t); };
  const edge = (x, y) => { let d = 1; for (let i = 0, j = O.length - 1; i < O.length; j = i++) d = Math.min(d, seg(x, y, O[j][0], O[j][1], O[i][0], O[i][1])); return d; };
  const bump = (d, w) => Math.exp(-d * d / (w * w));
  const height = (x, y) => { const d = edge(x, y), t = Math.min(1, d / .034); let h = .03 * Math.sqrt(1 - (1 - t) * (1 - t));
    h += .009 * bump(seg(x, y, -.09, .05, .0, .07), .012);                       // the brow
    h -= .012 * bump(Math.hypot(x + .045, y - .038), .011);                      // the eye's socket
    h += .006 * bump(Math.hypot(x + .045, y - .038), .0045);                     // the eye
    h -= .006 * bump(seg(x, y, -.078, .058, -.072, .0), .006);                   // where beak meets head
    h += .006 * bump(seg(x, y, -.085, .03, -.14, -.01), .012);                   // the beak's ridge
    h -= .005 * bump(seg(x, y, .062, .075, .095, .135), .007);                   // the ear's hollow
    h += .008 * bump(Math.hypot(x - .02, y + .01), .035);                        // the cheek
    if (y < -.015 && x > -.05) h += .0045 * Math.abs(Math.sin((x * 1.4 - y) * 85)) * Math.min(1, (-.015 - y) / .03) * t;   // the ruff's feathers
    return h; };
  { const N = 84, x0 = -.16, x1 = .115, y0 = -.14, y1 = .16, id = new Map(), pos = [], ix = [], at = (i, j) => [x0 + (x1 - x0) * i / N, y0 + (y1 - y0) * j / N];
    const vid = (i, j) => { const key = i * 1000 + j; if (!id.has(key)) { const [x, y] = at(i, j), inn = inside(x, y); id.set(key, pos.length / 3); pos.push(cx + x * S, cy + y * S, -.038 - (inn ? height(x, y) * S : 0)); } return id.get(key); };
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const [xa, ya] = at(i + .5, j + .5); if (!inside(xa, ya) && edge(xa, ya) > .004) continue; const a = vid(i, j), b = vid(i + 1, j), c = vid(i + 1, j + 1), d = vid(i, j + 1); ix.push(a, c, b, a, d, c); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(ix); q.computeVertexNormals(); k.push(q.toNonIndexed()); }
  k.push(lathe([[0, 0], [.15, 0], [.16, .007], [.145, .014], [0, .016]], 32).rotateX(-Math.PI / 2).translate(cx - .02, cy + .005, -.024), ring(.068 * S, .0105, [cx - .128 * S, cy - .1 * S, -.062], 0, 0, Math.PI * 2, 30));
  const knob = merge([lathe([[0, 0], [.03, 0], [.03, .01], [.012, .02], [.012, .05], [.036, .065], [.04, .085], [.025, .1], [0, .102]], 14).rotateX(Math.PI / 2).translate(2 * hw - .12, 1.05, .04)]);
  return { knocker: merge(k), knob }; }

// ---------------------------------------------------------------- the desk and the chairs
// A claw gripping a ball: the foot of the desk (B2 c12). Stands on the floor at the origin.
function clawFoot(s = 1) { const g = [ball(.07 * s, [0, .07 * s, 0], 14, 10)];
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), sn = Math.sin(a); const toe = blob([0, 0, 0], [.02 * s, .06 * s, .026 * s], .8, 0, 8, 6); toe.rotateZ(.55); toe.translate(.06 * s, .1 * s, 0); toe.rotateY(-a); g.push(toe); const nail = strip(new THREE.ConeGeometry(.012 * s, .045 * s, 5)); nail.rotateZ(2.6); nail.translate(.085 * s, .045 * s, 0); nail.rotateY(-a); g.push(nail); }
  g.push(lathe([[0, .1], [.05, .1], [.062, .15], [.085, .2], [.095, .26], [.07, .3], [0, .3]].map(([r, y]) => [r * s, y * s]), 12)); return merge(g); }
export function buildDesk() { const { w, d, h } = L.DESK, wood = [], brass = [];
  wood.push(box(-w / 2, w / 2, h - .075, h, -d / 2, d / 2, .018), box(-w / 2 + .05, w / 2 - .05, h - .12, h - .075, -d / 2 + .05, d / 2 - .05, .01));
  for (const s of [-1, 1]) { const x0 = s > 0 ? w / 2 - .86 : -w / 2 + .1, x1 = s > 0 ? w / 2 - .1 : -w / 2 + .86; wood.push(box(x0, x1, .3, h - .12, -d / 2 + .1, d / 2 - .1, .012), box(x0 - .02, x1 + .02, .26, .32, -d / 2 + .08, d / 2 - .08, .012));
    // drawers on the headmaster's side, panels on the visitors'
    for (let i = 0; i < 3; i++) { const y0 = .34 + i * .115, y1 = y0 + .1; wood.push(box(x0 + .05, x1 - .05, y0, y1, -d / 2 + .085, -d / 2 + .1, .006)); brass.push(ball(.014, [(x0 + x1) / 2, (y0 + y1) / 2, -d / 2 + .075], 8, 6)); }
    wood.push(box(x0 + .07, x1 - .07, .38, h - .18, d / 2 - .1, d / 2 - .085, .01));
    for (const z of [-d / 2 + .16, d / 2 - .16]) for (const x of [x0 + .07, x1 - .07]) wood.push(move(clawFoot(1), x, 0, z)); }
  wood.push(box(-w / 2 + .86, w / 2 - .86, .42, h - .12, d / 2 - .2, d / 2 - .16, .008));
  return { wood: merge(wood), brass: merge(brass) }; }
// The high-backed chair behind the desk (B5 c22): faces +z.
export function buildSeat() { const wood = [], up = [];
  for (const [x, z] of [[-.33, -.3], [.33, -.3], [-.33, .3], [.33, .3]]) wood.push(lathe([[0, 0], [.04, 0], [.045, .04], [.03, .08], [.036, .3], [.045, .42], [.04, .46], [0, .46]], 10, [x, 0, z]));
  wood.push(box(-.38, .38, .42, .5, -.34, .34, .015));
  const sh = new THREE.Shape([[-.36, .5], ...L.archPts(.36, 1.72, 2.12, 10), [.36, .5]].map(p => new THREE.Vector2(...p))), back = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 6 }); back.translate(0, 0, -.38); wood.push(strip(back));
  for (const s of [-1, 1]) { wood.push(lathe([[0, .5], [.035, .5], [.03, 1.7], [.045, 1.74], [.05, 1.8], [.03, 1.86], [.012, 1.95], [0, 1.97]], 10, [s * .38, 0, -.345]), box(s * .38 - .035, s * .38 + .035, .72, .78, -.33, .32, .015), lathe([[0, .5], [.028, .5], [.022, .72], [0, .72]], 8, [s * .38, 0, .28])); }
  up.push(blob([0, .53, .0], [.33, .05, .3], .5, 0, 20, 10, .3), blob([0, 1.15, -.3], [.27, .52, .035], .45, 0, 20, 12));
  return { wood: merge(wood), up: merge(up) }; }
// A plain straight chair for a visitor (B4 c30): faces +z.
export function buildChair() { const wood = [], up = [];
  for (const [x, z] of [[-.2, -.19], [.2, -.19], [-.2, .2], [.2, .2]]) wood.push(lathe([[0, 0], [.022, 0], [.026, .2], [.02, .3], [.026, .44], [0, .44]], 8, [x, 0, z]));
  wood.push(box(-.24, .24, .44, .48, -.23, .24, .012), box(-.2, .2, .2, .225, -.2, -.18, .004), box(-.2, .2, .2, .225, .19, .21, .004));
  for (const s of [-1, 1]) wood.push(lathe([[0, .48], [.022, .48], [.018, 1.0], [.028, 1.04], [0, 1.07]], 8, [s * .2, 0, -.2]));
  wood.push(box(-.2, .2, .92, 1.0, -.215, -.19, .008), box(-.2, .2, .66, .7, -.21, -.19, .006)); for (const x of [-.1, 0, .1]) wood.push(box(x - .02, x + .02, .7, .92, -.208, -.192, .004));
  up.push(blob([0, .5, .01], [.21, .03, .2], .5, 0, 16, 8, .3)); return { wood: merge(wood), up: merge(up) }; }
// A spindle-legged table (B2 c12): a small round top on three thin turned legs.
export function buildTable() { const g = [lathe([[0, .755], [.36, .755], [.375, .765], [.38, .78], [.37, .79], [0, .79]], 36), lathe([[0, .7], [.06, .7], [.1, .755], [0, .755]], 16), ring(.265, .009, [0, .3, 0], Math.PI / 2, 0, Math.PI * 2, 32)];
  for (let i = 0; i < 3; i++) { const leg = lathe([[0, 0], [.012, 0], [.016, .03], [.01, .06], [.013, .25], [.02, .29], [.012, .33], [.014, .6], [.022, .66], [.014, .71], [.018, .76], [0, .76]], 8); leg.rotateZ(.2); leg.translate(.335, 0, 0); leg.rotateY(i * 2.094 + .5); g.push(leg); }
  return merge(g); }

// ---------------------------------------------------------------- the silver instruments
// Eight of them, two to a table. Each key is `i<n>_<part>`; how each part moves is written in scene.js (INSTR), so this stays plain geometry.
export function buildInstruments() { const o = {}, base = (r = .08, h = .2) => lathe([[0, 0], [r, 0], [r * 1.06, .012], [r * .5, .028], [r * .2, .05], [r * .16, h - .02], [r * .34, h - .008], [0, h]], 16);
  // 0 the armillary: rings within rings, each turning its own way
  o.i0_base = merge([base(.085, .2), ring(.185, .007, [0, .4, 0], 0, 0, Math.PI, 28), rod([-.185, .4, 0], [-.185, .2, 0], .006), rod([.185, .4, 0], [.185, .2, 0], .006), rod([-.185, .2, 0], [.185, .2, 0], .006)]);
  o.i0_a = merge([ring(.16, .006, [0, 0, 0], Math.PI / 2), ball(.014, [.16, 0, 0])]); o.i0_b = merge([ring(.135, .005, [0, 0, 0], 0, .5), ball(.012, [0, .135, 0])]); o.i0_c = merge([ring(.11, .005, [0, 0, 0], 1.1, 0), ball(.03, [0, 0, 0]), ball(.011, [.11, 0, 0])]);
  // 1 a tall vessel wound with a fine tube, that breathes out small puffs of smoke
  { const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * 6.283 * 3.5, rr = .1 - .062 * t; pts.push(V3(Math.cos(a) * rr, .06 + t * .4, Math.sin(a) * rr)); }
    o.i1_base = merge([lathe([[0, 0], [.07, 0], [.076, .016], [.055, .04], [.082, .11], [.07, .2], [.032, .3], [.02, .42], [.032, .445], [.024, .47], [.012, .475], [.012, .455], [0, .455]], 18), strip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, .0055, 5))]);
    o.i1_cap = merge([rod([0, 0, 0], [0, .05, 0], .003), ...[0, 1, 2].map(i => { const g = box(.0, .045, .03, .05, -.001, .001, 0); g.rotateY(i * 2.094); return g; })]); }
  // 2 the lunascope (B5 c37): a small glass on a tripod, with a crescent
  o.i2_base = merge([...[0, 1, 2].map(i => rod([Math.cos(i * 2.094) * .11, 0, Math.sin(i * 2.094) * .11], [0, .24, 0], .006)), ball(.018, [0, .24, 0])]);
  o.i2_tube = merge([move(strip(new THREE.CylinderGeometry(.028, .018, .3, 12).rotateZ(Math.PI / 2 - .6)), .0, .1, 0), move(strip(new THREE.CylinderGeometry(.034, .034, .03, 12).rotateZ(Math.PI / 2 - .6)), .125, .185, 0), rod([0, 0, 0], [0, .1, 0], .007), ring(.07, .008, [-.02, .2, 0], 0, 0, Math.PI * 1.1, 16)]);
  // 3 a whirligig: cups on arms, spinning, and a smaller set below turning the other way
  o.i3_base = merge([base(.07, .12), rod([0, .12, 0], [0, .42, 0], .005)]);
  const cups = (n, len, cr) => merge([...Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return merge([rod([0, 0, 0], [Math.cos(a) * len, 0, Math.sin(a) * len], .0035), turnY(move(strip(new THREE.SphereGeometry(cr, 10, 6, 0, Math.PI)), len, 0, 0), -a)]); }), ball(.012)]);
  o.i3_top = cups(4, .12, .026); o.i3_low = cups(3, .07, .016);
  // 4 the orrery: small worlds on arms round a stem
  o.i4_base = merge([base(.075, .16), rod([0, .16, 0], [0, .46, 0], .006), ball(.032, [0, .48, 0])]);
  const arm = (len, y, br) => merge([rod([0, y, 0], [len, y, 0], .0035), rod([len, y, 0], [len, y + .03, 0], .003), ball(br, [len, y + .03 + br, 0])]);
  o.i4_a = arm(.2, .22, .022); o.i4_b = arm(.15, .28, .03); o.i4_c = arm(.105, .34, .016); o.i4_d = arm(.065, .4, .012);
  // 5 a pendulum under an arch
  o.i5_base = merge([box(-.13, .13, 0, .02, -.05, .05, .006), ring(.12, .007, [0, .26, 0], 0, 0, Math.PI, 20), rod([-.12, .02, 0], [-.12, .26, 0], .007), rod([.12, .02, 0], [.12, .26, 0], .007)]);
  o.i5_pend = merge([rod([0, 0, 0], [0, -.26, 0], .003), ball(.03, [0, -.28, 0])]);
  // 6 a balance with two pans
  o.i6_base = merge([base(.07, .34), ball(.012, [0, .345, 0])]);
  o.i6_beam = merge([rod([-.16, 0, 0], [.16, 0, 0], .004), ...[-1, 1].map(s => merge([rod([s * .16, 0, 0], [s * .16, -.13, 0], .0022), lathe([[0, 0], [.05, .012], [.055, .02], [.05, .014], [0, .004]], 14, [s * .16, -.14, 0])]))]);
  // 7 a top that never falls, under a glass bell
  o.i7_base = lathe([[0, 0], [.1, 0], [.105, .012], [.095, .024], [0, .026]], 20);
  o.i7_top = lathe([[0, 0], [.004, .01], [.05, .05], [.052, .06], [.012, .075], [.006, .12], [0, .122]], 14);
  o.i7_glass = lathe([[.088, 0], [.088, .14], [.07, .2], [.04, .235], [.012, .245], [.012, .26], [0, .262]], 20);
  return o; }

// ---------------------------------------------------------------- the perch and the bird
export function buildPerch() { const h = L.PERCH.h;
  const gold = merge([lathe([[0, 0], [.2, 0], [.21, .02], [.12, .05], [.04, .09], [.026, .38], [.04, .42], [.024, .46], [.021, h - .06], [.036, h - .03], [.03, h], [0, h + .02]], 16), strip(new THREE.CylinderGeometry(.022, .022, .74, 10).rotateZ(Math.PI / 2).translate(0, h, 0)), ball(.036, [-.38, h, 0]), ball(.036, [.38, h, 0]),
    lathe([[.03, .62], [.3, .64], [.33, .68], [.34, .7], [.31, .695], [.03, .655]], 28), ...[0, 1, 2].map(i => rod([0, .5, 0], [Math.cos(i * 2.094) * .26, .64, Math.sin(i * 2.094) * .26], .008))]);
  const ash = (() => { const g = surface(24, 6, (u, v) => { const a = u * 6.283, r = .04 + v * .26, y = .7 + .035 * (1 - v) * (1 + .5 * Math.sin(a * 3 + 1)) - .01; return [Math.cos(a) * r, y, Math.sin(a) * r]; }); return strip(g); })();
  return { gold, ash }; }
// Fawkes asleep, head under his wing (B5 c22): swan-sized, facing +z. Built round the bar at the origin; uv.x runs across a feather, uv.y along it.
export function buildFawkes() { const body = [], plumes = [];
  // He sleeps upright on the bar, breast forward (+z), head turned back and tucked under one wing (B5 c22), the long tail hanging behind and below.
  body.push(blob([0, .2, -.03], [.115, .2, .15], 1, .42, 26, 16), blob([0, .33, .05], [.085, .11, .09], 1, -.2, 20, 12), strip(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, .32, .08], [0, .41, .075], [0, .455, .02], [0, .455, -.05]].map(p => V3(...p))), 14, .062, 10)), blob([0, .455, -.095], [.056, .054, .07], 1, .3, 16, 12), blob([0, .1, -.12], [.08, .1, .1], 1, .9, 16, 10));
  for (const s of [-1, 1]) body.push(blob([s * .112, .21, -.05], [.034, .19, .13], 1, .5, 18, 12));
  const feet = merge([...[-1, 1].flatMap(s => [-1, 0, 1].map(k => strip(new THREE.TorusGeometry(.03, .0075, 6, 14, 4.4).rotateY(Math.PI / 2).rotateX(-.75).translate(s * .05 + k * .02, -.022, 0)))), strip(new THREE.ConeGeometry(.026, .1, 10).rotateX(-2.05).translate(0, .425, -.185))]);
  const feather = (i, f) => { const q = surface(3, 16, f, true), uv = q.attributes.uv; for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) + i * 2); plumes.push(q.toNonIndexed()); };
  // the tail: seven long plumes, close together, hanging well below the bar
  const N = 7; for (let i = 0; i < N; i++) { const k = (i - (N - 1) / 2) / ((N - 1) / 2), len = 1.05 - .3 * Math.abs(k) + (i % 2) * .1; feather(i, (u, v) => { const w = (.016 + .024 * Math.sin(Math.min(1, v * 1.15) * Math.PI)) * (1 - .2 * v); return [k * (.03 + v * .12) + (u - .5) * 2 * w, .08 - v * v * len * .9 - v * .1, -.17 - v * .22 * (1 - .45 * v) - .03 * Math.abs(k) + (u - .5) * (u - .5) * .03]; }); }
  // the long wing feathers, crossed over the root of the tail
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) feather(10 + (s > 0 ? 3 : 0) + i, (u, v) => { const w = .012 + .02 * Math.sin(Math.min(1, v * 1.1 + .05) * Math.PI); return [s * (.13 - v * (.1 + i * .03)) + (u - .5) * 2 * w * .6, .2 - i * .05 - v * .36, -.1 - v * (.14 + i * .02) + (u - .5) * w]; });
  // the folded wings' coverts: two rows of long feathers lying down each side
  for (const s of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) feather(24 + (s > 0 ? 8 : 0) + r * 4 + i, (u, v) => { const w = .022 * Math.sin(Math.min(1, v * 1.05 + .06) * Math.PI); const z = .04 - i * .045 - v * .09, y = .34 - r * .11 - v * .17 - i * .012; return [s * (.15 - .25 * (z + .05) ** 2 - (y - .2) ** 2 * .5 + .004 * r) , y, z + (u - .5) * 2 * w]; });
  // a crest of three golden feathers lying back from the head
  for (let i = 0; i < 3; i++) feather(18 + i, (u, v) => { const w = .016 * Math.sin(Math.min(1, v * 1.1 + .08) * Math.PI); return [(i - 1) * (.014 + v * .05) + (u - .5) * 2 * w, .5 + v * .09 - v * v * .12, -.09 + v * .17]; });
  return { body: merge(body), feet, plumes: mergeGeometries(plumes.map(q => { for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; })) }; }
// The oak panelling of the low wall, below the windows' sills: a curved strip with a moulded cap, left open at the fire and the door.
export function buildPanel() { const out = [], prof = [[R - .012, 0], [R - .05, .0], [R - .05, .16], [R - .035, .18], [R - .035, 1.0], [R - .06, 1.02], [R - .075, 1.06], [R - .06, 1.09], [R - .012, 1.1]];
  for (const [a0, a1] of [[21, 50.5], [63.5, 81.5], [98.5, 339]].map(q => q.map(d => d * Math.PI / 180))) { const n = Math.ceil((a1 - a0) / .03); out.push(surface(n, prof.length - 1, (u, v) => { const a = a0 + (a1 - a0) * u, p = prof[Math.round(v * (prof.length - 1))]; return [Math.cos(a) * p[0], p[1], Math.sin(a) * p[0]]; })); }
  return toCreasedNormals(mergeGeometries(out.map(q => { q.deleteAttribute('uv'); return q.toNonIndexed(); })), .5); }

// ---------------------------------------------------------------- the cabinet and the basin
// Built at the wall's angle 0: the back at x = 0, the front at x = -d. Doors hinge on the outer edges (see scene.js for how they swing).
export function buildCabinet() { const { w, h, d, basinY } = L.CAB, t = .03, g = [];
  g.push(box(-d, 0, 0, .1, -w / 2, w / 2, .004), box(-.02, 0, .1, h, -w / 2, w / 2, 0), box(-d, 0, .1, h, -w / 2, -w / 2 + t, .004), box(-d, 0, .1, h, w / 2 - t, w / 2, .004), box(-d - .01, 0, h - t, h, -w / 2, w / 2, .004), box(-d + .01, 0, .1, .1 + t, -w / 2, w / 2, 0), box(-d + .03, 0, basinY - .04, basinY, -w / 2 + t, w / 2 - t, 0));
  g.push(box(-d - .05, .0, h, h + .05, -w / 2 - .04, w / 2 + .04, .012), box(-d - .03, .0, h + .05, h + .1, -w / 2 - .02, w / 2 + .02, .01));
  for (const [x, z] of [[-d + .05, -w / 2 + .05], [-d + .05, w / 2 - .05]]) g.push(ball(.045, [x, .0, z], 10, 6));
  const door = merge([box(-.014, .014, .12, h - .04, 0, w / 2 - .004, .006), box(-.022, -.01, .22, h - .14, .07, w / 2 - .075, .004)]);
  const knob = ball(.016, [-.03, 1.05, w / 2 - .05], 8, 6);
  // the Pensieve (B4 c30): a shallow stone basin, runes round its rim
  const basin = lathe([[0, 0], [.2, 0], [.29, .045], [.335, .115], [.335, .15], [.305, .15], [.285, .085], [.18, .05], [0, .045]], 44, [-d / 2, basinY, 0], 1.2);
  const stuff = strip(new THREE.CircleGeometry(.298, 40).rotateX(-Math.PI / 2).translate(-d / 2, basinY + .118, 0), true);
  return { carcass: merge(g), door, knob, basin, stuff }; }

// ---------------------------------------------------------------- the Hat and the sword
// The Hat's shelf, built at the wall's angle 0 with the wall at x = 0.
export function buildShelf() { const { y, w, d } = L.SHELF;
  const wood = merge([box(-d, 0, y - .035, y, -w / 2, w / 2, .008), ...[-1, 1].map(s => { const sh = new THREE.Shape([[0, 0], [-d + .05, 0], [-d + .08, -.03], [-.06, -.2], [0, -.24]].map(p => new THREE.Vector2(...p))); const g = new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: false }); g.translate(0, y - .035, s * (w / 2 - .09) - .0175); return strip(g); })]);
  // The Sorting Hat (B2 c12): patched, frayed, its point fallen over; a wide brim and a rip near it
  const hat = surface(36, 22, (u, v) => { const a = u * Math.PI * 2; let r, yy; if (v < .22) { const k = v / .22; r = (.235 - k * .1) * (1 + (1 - k) * (.05 * Math.sin(a * 23) + .035 * Math.sin(a * 41 + 1) + .05 * Math.sin(a * 2 + .5))); yy = .012 + .016 * Math.sin(a * 3 + 1) * (1 - k) + k * .02; } else { const k = (v - .22) / .78; r = .135 * Math.pow(1 - k, .8) + .004; yy = .032 + k * .36; }
    const fold = 1 + .16 * Math.sin(a * 5 + yy * 22) * Math.min(1, yy * 6) + .08 * Math.sin(a * 2 + 2) + .05 * Math.sin(a * 9 - yy * 40) * Math.min(1, yy * 6); let x = Math.cos(a) * r * fold, z = Math.sin(a) * r * fold * .92; const bend = Math.max(0, yy - .14); z += bend * bend * 2.6; yy -= bend * bend * 1.5; x += .03 * Math.sin(yy * 14) * Math.min(1, bend * 6); return [x - d / 2 - .01, y + yy, z - .03]; });
  return { wood, hat: strip(hat) }; }
// The sword's glass case (B2 c12), built at the wall's angle 0 with the wall at x = 0: the sword lies along z.
export function buildCase() { const { y, w, h, d } = L.CASE, e = .012, brass = [], glass = [];
  const wood = merge([box(-.03, 0, y - .06, y + h + .06, -w / 2 - .05, w / 2 + .05, .008), box(-d - .02, 0, y - .04, y, -w / 2 - .02, w / 2 + .02, .008), ...[-1, 1].map(s => box(-d * .7, 0, y - .2, y - .04, s * (w / 2 - .2) - .02, s * (w / 2 - .2) + .02, .008))]);
  for (const s of [-1, 1]) { brass.push(box(-d, -d + e, y, y + h, s * w / 2 - e / 2, s * w / 2 + e / 2, 0), box(-d, 0, y + h - e, y + h, s * w / 2 - e / 2, s * w / 2 + e / 2, 0)); }
  brass.push(box(-d, -d + e, y + h - e, y + h, -w / 2, w / 2, 0), box(-d, -d + e, y, y + e, -w / 2, w / 2, 0));
  glass.push(strip(new THREE.PlaneGeometry(w, h).rotateY(-Math.PI / 2).translate(-d, y + h / 2, 0)), strip(new THREE.PlaneGeometry(d, w).rotateX(-Math.PI / 2).rotateY(0).translate(-d / 2, y + h, 0)), ...[-1, 1].map(s => strip(new THREE.PlaneGeometry(d, h).translate(-d / 2, y + h / 2, s * w / 2))));
  // the sword on two small rests, its hilt set with rubies the size of eggs
  // the sword on two small rests: a tapering blade of diamond section, a cross-guard, a wound grip, rubies the size of eggs in the hilt
  const sy = y + .21, sx = -d * .5, z0 = -.3, z1 = .62;
  const blade = surface(4, 14, (u, v) => { const k = v < .86 ? 1 - v * .42 : (1 - .86 * .42) * (1 - (v - .86) / .14), hw = .03 * k + .0005, ht = .0065 * k + .0003, c = Math.round(u * 4) % 4; return [sx + (c === 1 ? ht : c === 3 ? -ht : 0), sy + (c === 0 ? hw : c === 2 ? -hw : 0), z0 + (z1 - z0) * v]; }).toNonIndexed(); blade.computeVertexNormals(); for (const k of Object.keys(blade.attributes)) if (!['position', 'normal'].includes(k)) blade.deleteAttribute(k);
  const guard = surface(10, 12, (u, v) => { const t = (v - .5) * 2, a = u * Math.PI * 2, r = .013 * (1 - .45 * Math.abs(t)) + .004; return [sx + Math.cos(a) * r, sy + t * .135, z0 - .012 + Math.sin(a) * r * 1.2 + t * t * .03]; });
  const hilt = merge([strip(guard), strip(new THREE.CylinderGeometry(.014, .017, .15, 12).rotateX(Math.PI / 2).translate(sx, sy, z0 - .095)), ...[0, 1, 2, 3, 4, 5].map(i => ring(.0165, .003, [sx, sy, z0 - .035 - i * .024], 0, 0, Math.PI * 2, 10)), lathe([[0, 0], [.02, .004], [.034, .03], [.03, .055], [.012, .07], [0, .072]], 14).rotateX(-Math.PI / 2).translate(sx, sy, z0 - .165),
    ...[-.12, .34].map(z => merge([box(sx - .02, sx + .02, y, sy - .034, z - .008, z + .008, .003), box(sx - .022, sx + .022, sy - .04, sy - .028, z - .022, z + .022, .003)]))]);
  const egg = (r, at) => blob(at, [r * .8, r, r * .8], .9, 0, 12, 8);
  const rubies = merge([egg(.036, [sx - .012, sy, z0 - .205]), egg(.036, [sx + .012, sy, z0 - .205]), egg(.026, [sx, sy + .14, z0 + .018]), egg(.026, [sx, sy - .14, z0 + .018]), egg(.03, [sx - .012, sy, z0 - .012]), egg(.03, [sx + .012, sy, z0 - .012])]);
  return { wood, brass: merge(brass), glass: merge(glass), blade, hilt, rubies }; }

// ---------------------------------------------------------------- the portraits
// Each picture is a flat panel hung on the round wall, leaning out a little at the top as hung pictures do.
// list: [{ a, y, w, h, breast, cell: [u0, v0, du, dv], eyes: [lx, ly, rx, ry, ew], skin: [r, g, b] }]
export function buildPortraits(list) { const pos = [], uv = [], cell = [], eA = [], eB = [], id = [], frames = [];
  const prof = [[-.014, .004], [.0, .03], [.02, .046], [.036, .03], [.056, .048], [.082, .064], [.1, .042], [.106, -.03]];
  list.forEach((p, n) => { const rr = p.breast ? F0 - .035 : Math.sqrt((R - .02) ** 2 - (p.w / 2 + .12) ** 2) - .045 - p.h * .03, c = V3(Math.cos(p.a) * rr, p.y, Math.sin(p.a) * rr), t = V3(-Math.sin(p.a), 0, Math.cos(p.a)), nin = V3(-Math.cos(p.a), 0, -Math.sin(p.a)), up = V3(0, 1, 0).addScaledVector(nin, p.breast ? .02 : .055).normalize();
    const P = (u, v, o = 0, dep = 0) => c.clone().addScaledVector(t, (u - .5) * p.w + Math.sign(u - .5) * o).addScaledVector(up, (.5 - v) * p.h + Math.sign(.5 - v) * o).addScaledVector(nin, dep);
    for (const [u, v] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) { pos.push(...P(u, v).toArray()); uv.push(u, v); cell.push(...p.cell); eA.push(p.eyes[0], p.eyes[1], p.eyes[2], p.eyes[3]); eB.push(p.eyes[4], ...p.skin); id.push(n); }
    const k = p.w / .95, cs = [[0, 0], [1, 0], [1, 1], [0, 1]], fp = []; for (let s = 0; s < 4; s++) { const a = cs[s], b = cs[(s + 1) % 4]; for (let j = 0; j < prof.length - 1; j++) { const [o0, d0] = prof[j], [o1, d1] = prof[j + 1], A = P(a[0], a[1], o0 * k, d0 * k), B = P(b[0], b[1], o0 * k, d0 * k), C = P(b[0], b[1], o1 * k, d1 * k), D = P(a[0], a[1], o1 * k, d1 * k); fp.push(...A.toArray(), ...C.toArray(), ...B.toArray(), ...A.toArray(), ...D.toArray(), ...C.toArray()); } }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); frames.push(toCreasedNormals(fg, .7)); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aCell', new THREE.Float32BufferAttribute(cell, 4)); g.setAttribute('aEyeA', new THREE.Float32BufferAttribute(eA, 4)); g.setAttribute('aEyeB', new THREE.Float32BufferAttribute(eB, 4)); g.setAttribute('aId', new THREE.Float32BufferAttribute(id, 1)); g.computeVertexNormals();
  return { canvas: g, frames: merge(frames) }; }
// A wall lamp: a brass arm, a font and a glass chimney. Built at the wall's angle 0, the wall at x = 0, the flame at (-.22, .1, 0).
export function buildWallLamp() { return { brass: merge([box(-.025, 0, -.16, .16, -.05, .05, .006), rod([0, -.06, 0], [-.22, -.06, 0], .009), lathe([[0, -.07], [.05, -.07], [.055, -.05], [.03, -.03], [.04, .0], [.02, .02], [0, .02]], 14, [-.22, 0, 0])]), glass: lathe([[.03, .02], [.045, .07], [.04, .14], [.026, .2], [.026, .27]], 14, [-.22, 0, 0]) }; }
// A quill in its inkpot, for the desk.
export function buildQuill() { const pot = lathe([[0, 0], [.032, 0], [.036, .02], [.03, .045], [.016, .05], [.018, .058], [0, .058]], 12), q = surface(2, 10, (u, v) => { const w = .018 * Math.sin(Math.min(1, v * 1.2) * Math.PI) * (v > .12 ? 1 : .15); return [(u - .5) * 2 * w + v * .1, .04 + v * .3, v * v * .06]; }, true); return { pot, quill: q.toNonIndexed() }; }
