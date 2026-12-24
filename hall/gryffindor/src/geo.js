import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as L from './layout.js';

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

// Moulded courses round the room: a plinth at the floor and a cornice under the beams.
export function buildCourses() {
  const ring = (prof, seg = 128) => lathe(prof.map(([r, y]) => [R - r, y]), seg);
  // The plinth stops at each doorway. LatheGeometry turns the other way and starts at +z, hence the quarter turn.
  const doors = Object.values(L.DOORS).map(d => [d.a - (d.hw + .04) / R, d.a + (d.hw + .04) / R]).sort((p, q) => p[0] - q[0]), plinth = (prof) => merge(doors.map(([, from], i) => { const to = doors[(i + 1) % doors.length][0] + (i + 1 === doors.length ? Math.PI * 2 : 0), g = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(R - r, y)), 64, Math.PI / 2 - to, to - from); return strip(toCreasedNormals(g, .7)); }));
  return merge([plinth([[-.02, 0], [.07, 0], [.075, .2], [.05, .24], [.0, .26]]), ring([[0, H - .42], [.05, H - .36], [.06, H - .3], [.16, H - .2], [.2, H - .08], [.22, H], [0, H]])]);
}
// A reveal through the wall's thickness for an opening, from its 2D outline in the wall's (s, y) plane. Splay widens it towards the room.
function reveal(a, outline, depth, splay = 0, z0 = 0) { const n = outline.length, pos = []; const P = (s, y, d) => { const k = 1 + splay * (1 - d / depth), ss = s * k, ang = a + ss / R, r = R + d + z0; return [Math.cos(ang) * r + 0, y, Math.sin(ang) * r]; };
  for (let i = 0; i < n - 1; i++) { const [s0, y0] = outline[i], [s1, y1] = outline[i + 1]; pos.push(...P(s0, y0, 0), ...P(s0, y0, depth), ...P(s1, y1, depth), ...P(s0, y0, 0), ...P(s1, y1, depth), ...P(s1, y1, 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return toCreasedNormals(g, .5); }
export function buildOpenings() {
  const stone = [], glass = [], sill = [];
  for (const w of L.WINS) { const o = [[w.ghw, w.sill], ...L.archPts(w.ghw, w.spring - .05, w.apex - .12, 14).slice(0).reverse().map(p => [p[0], p[1]]).reverse(), [-w.ghw, w.sill]]; const k = w.hw / w.ghw - 1;
    stone.push(reveal(w.a, [[-w.ghw, w.sill], ...L.archPts(w.ghw, w.spring - .05, w.apex - .12, 14).map(p => [p[0], p[1]]), [w.ghw, w.sill]].reverse(), .72, k));
    // The sill: a deep flat stone an owl can stand on (B4 c14), a little proud of the wall.
    const sa = w.a, sx = Math.cos(sa), sz = Math.sin(sa), g = box(-.12, .78, w.sill - .07, w.sill, -w.hw - .06, w.hw + .06, .015); g.rotateY(-sa); g.translate(sx * (R - .1), 0, sz * (R - .1)); sill.push(g);
    glass.push(o); }
  // The hole: a round tunnel through the wall, with a moulded rim on the room side.
  const h = L.HOLE, circ = Array.from({ length: 41 }, (_, i) => { const t = i / 40 * Math.PI * 2; return [Math.cos(t) * h.r, h.cy + Math.sin(t) * h.r]; }); stone.push(reveal(h.a, circ, h.len, 0));
  const rim = lathe([[h.r, 0], [h.r + .05, 0], [h.r + .13, -.04], [h.r + .17, -.02], [h.r + .2, .0], [h.r + .2, .02], [h.r, .02]], 40, [0, 0, 0], .5); rim.rotateX(Math.PI / 2); rim.translate(0, h.cy, 0); rim.rotateY(-h.a + Math.PI / 2); rim.translate(Math.cos(h.a) * (R - .0), 0, Math.sin(h.a) * (R - .0)); stone.push(rim);
  for (const d of Object.values(L.DOORS)) { stone.push(reveal(d.a, [[-d.hw, 0], ...L.archPts(d.hw, d.spring, d.apex, 12), [d.hw, 0]].reverse(), WT + .1, .08)); }
  // The room's floor stops at the wall and the stair's begins .85 m beyond it; a dormitory's landing has its own floor.
  if (Object.keys(L.DOORS).length > 1) for (const d of Object.values(L.DOORS)) { const g = box(R - .07, R + WT - .1, -.1, .014, -d.hw - .12, d.hw + .12, .012); g.rotateY(-d.a); stone.push(g); }
  return { stone: merge(stone), sill: merge(sill), glass };
}
// Leaded glass panes at the outer face of each window; the view beyond is drawn by the glass shader.
export function buildGlass() { const out = []; for (const w of L.WINS) { const d = .72, ang = (s) => w.a + s / R; const g = surface(10, 16, (u, v) => { const s = (u - .5) * 2 * w.ghw, y = w.sill + v * (w.apex - .12 - w.sill), r = R + d; return [Math.cos(ang(s)) * r, y, Math.sin(ang(s)) * r]; }, true); const n = g.attributes.uv; const ai = new Float32Array(n.count).fill(L.WINS.indexOf(w)); g.setAttribute('aWin', new THREE.BufferAttribute(ai, 1)); out.push(g); } return mergeGeometries(out.map(g => g.index ? g.toNonIndexed() : g)); }

// The ceiling: oak beams running in from stone corbels to a ring beam, planks above.
export function buildCeiling() {
  const planks = strip(new THREE.CircleGeometry(R + .05, 96).rotateX(Math.PI / 2).translate(0, CEIL, 0)), beams = [], corb = [];
  const N = 16; for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI * 2; const b = box(1.0, R + .05, CEIL - .36, CEIL, -.13, .13, .02); b.rotateY(-a); beams.push(b); const c = merge([box(R - .38, R + .05, H - .02, H + .08, -.17, .17, .02), box(R - .26, R + .05, H - .32, H - .02, -.14, .14, .02)]); c.rotateY(-a); corb.push(c); }
  beams.push(lathe([[1.15, CEIL - .4], [1.15, CEIL - .02], [.92, CEIL - .02], [.92, CEIL - .4]], 48));
  beams.push(lathe([[0, CEIL - .62], [.16, CEIL - .6], [.3, CEIL - .5], [.36, CEIL - .4], [.5, CEIL - .36], [.6, CEIL - .3], [.6, CEIL], [0, CEIL]], 24));
  return { planks, beams: merge(beams), corbels: merge(corb) };
}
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
  const bx = F0 + f.d; soot.push(box(bx, bx + .2, 0, f.h + .5, -f.w - .1, f.w + .1, 0), box(F0, bx, 0, f.h + .5, -f.w - .2, -f.w, 0), box(F0, bx, 0, f.h + .5, f.w, f.w + .2, 0), box(F0 + .25, bx + .1, f.h, f.h + .55, -f.w - .1, f.w + .1, 0), box(F0, bx, -.02, .015, -f.w, f.w, 0));
  // Fire basket and andirons.
  const bar = (x0, y0, z0, x1, y1, z1, r = .016) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), 6); g.translate(0, a.distanceTo(b) / 2, 0); g.applyMatrix4(new THREE.Matrix4().lookAt(new THREE.Vector3(), b.clone().sub(a), Math.abs(b.z - a.z) > .9 * a.distanceTo(b) ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1)).multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2))); g.translate(a.x, a.y, a.z); return strip(g); };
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

// ---------------------------------------------------------------- doors and stairs
// The stair in the frame of the door at its foot, newel at the origin; L.STAIR says which steps and how much wall this room draws.
// doorway: [angle, y0, y1] where the wall is left open for this room's door.
export function buildSpiral(doorway) {
  const S = L.SPIRAL, T = L.STAIR, [a0, d0, d1] = doorway, [w0, w1] = T.wall, gap = Math.asin((Object.values(L.DOORS)[0].hw + .05) / (S.r + .02)) + .04, rr = S.r + .02, well = [], g = [];
  const drum = (from, span, y0, y1) => { if (y1 - y0 > .01) well.push(strip(surface(96, 2, (u, v) => { const a = from + u * span; return [Math.cos(a) * rr, y0 + v * (y1 - y0), Math.sin(a) * rr]; }))); };
  drum(a0, Math.PI * 2, w0, d0); drum(a0 + gap, Math.PI * 2 - 2 * gap, d0, d1); drum(a0, Math.PI * 2, d1, w1);
  well.push(lathe([[S.newel, w0], [S.newel, w1]], 20), strip(new THREE.CircleGeometry(S.r + .05, 32).rotateX(-Math.PI / 2).translate(0, w0 + .002, 0)), strip(new THREE.CircleGeometry(S.r + .05, 32).rotateX(Math.PI / 2).translate(0, w1, 0)));
  // One wedge per step; the shader can melt their tops into a ramp. aStep holds the step's number.
  const q = (t, r, yy) => [Math.cos(t) * r, yy, Math.sin(t) * r];
  for (let i = T.draw[0]; i < T.draw[1]; i++) { const a = Math.PI - i * S.per, y = (i + 1) * S.rise, w = new THREE.BufferGeometry(), P = [], k = 5; for (let j = 0; j < k; j++) { const t0 = a - j / k * S.per, t1 = a - (j + 1) / k * S.per; for (const [A, B, C] of [[q(t0, S.newel, y), q(t0, rr, y), q(t1, rr, y)], [q(t0, S.newel, y), q(t1, rr, y), q(t1, S.newel, y)]]) P.push(...A, ...B, ...C); } P.push(...q(a, S.newel, y - S.rise - .05), ...q(a, rr, y - S.rise - .05), ...q(a, rr, y), ...q(a, S.newel, y - S.rise - .05), ...q(a, rr, y), ...q(a, S.newel, y)); w.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); w.computeVertexNormals(); w.setAttribute('aStep', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3).fill(i), 1)); g.push(w); }
  return { well: merge(well), steps: mergeGeometries(g) };
}
// The stair well beyond a door of the common room, in a frame where the door is at +x on the room's wall.
export function buildStair() { const cx = R + WT + L.SPIRAL.r - .25, s = buildSpiral([Math.PI, 0, 2.62]); return { cx, well: s.well.translate(cx, 0, 0), steps: s.steps.translate(cx, 0, 0) }; }
// Where the candles on the well wall stand, in the same frame as buildSpiral.
export const stairCandles = () => L.STAIR.candles.filter(k => k < L.STAIR.draw[1]).map(k => { const a = Math.PI - k * L.SPIRAL.per, r = L.SPIRAL.r - .12; return [Math.cos(a) * r, (k + 1) * L.SPIRAL.rise + L.STAIR.candleY, Math.sin(a) * r]; });
// An oak door leaf of planks with iron straps, hinged at its left edge (local x = 0), facing +x.
export function buildDoor(hw, spring, apex) {
  const o = [[0, 0], [2 * hw, 0], ...L.archPts(hw, spring, apex, 10).map(([s, y]) => [s + hw, y]).slice(1), [0, 0]];
  const sh = new THREE.Shape(L.archPts(hw - .02, spring, apex - .02, 12).map(([s, y]) => new THREE.Vector2(s + hw, y)).concat([new THREE.Vector2(2 * hw - .02, 0), new THREE.Vector2(.02, 0)]));
  const leaf = new THREE.ExtrudeGeometry(sh, { depth: .07, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 1, curveSegments: 6 }); leaf.translate(0, 0, -.035);
  const straps = []; for (const y of [.35, 1.35, spring + .2]) straps.push(box(.02, 2 * hw * .82, y, y + .055, .045, .06, .004)); straps.push(lathe([[0, 0], [.05, 0], [.04, .012], [.012, .016], [0, .016]], 10, [2 * hw - .16, 1.0, .05]).rotateX(Math.PI / 2).translate(0, 0, 0));
  return { leaf: strip(leaf), iron: merge(straps) };
}

// ---------------------------------------------------------------- armchairs
// Three shapes of squashy chair; a person sitting faces +z. Pieces in upholstery and in wood.
export function buildChair(kind) {
  const up = [], wood = [];
  if (kind === 0) { // low, wide, deep club chair, big enough for two, the cushions slumped
    up.push(blob([0, .22, -.02], [.52, .16, .47], .3, 0, 26, 12), blob([0, .42, .08], [.36, .1, .38], .45, 0, 26, 14, .5), blob([0, .62, -.37], [.42, .27, .12], .38, -.32, 26, 14), blob([0, .62, -.25], [.33, .2, .1], .5, -.38, 24, 14));
    for (const s of [-1, 1]) up.push(blob([s * .44, .36, .0], [.11, .17, .46], .42), blob([s * .46, .54, .03], [.14, .1, .47], .75, 0, 22, 14));
  } else if (kind === 1) { // wing chair, tall back, leather or velvet
    up.push(blob([0, .25, -.02], [.43, .16, .42], .28), blob([0, .43, .06], [.3, .08, .34], .36, 0, 22, 12, .3), blob([0, .82, -.33], [.36, .48, .1], .3, -.12), blob([0, .72, -.25], [.28, .3, .07], .42, -.14));
    for (const s of [-1, 1]) up.push(blob([s * .37, .48, .03], [.07, .17, .4], .38), blob([s * .38, .63, .02], [.09, .06, .41], .6), blob([s * .39, .98, -.18], [.07, .28, .17], .34, -.1));
  } else { // low tub chair, the back wrapping round
    up.push(blob([0, .23, 0], [.42, .15, .42], .3), blob([0, .4, .07], [.3, .08, .32], .38, 0, 22, 12, .4));
    // the back is three fat cushions round the rear half, so the front stays open
    // each cushion is turned to follow the round of the seat
    for (const k of [-1, -.5, 0, .5, 1]) { const a = -Math.PI / 2 + k * 1.25, g = blob([0, 0, 0], [.16, .2 - Math.abs(k) * .06, .09], .42); g.rotateY(-a - Math.PI / 2); g.translate(Math.cos(a) * .33, .58 - Math.abs(k) * .08, Math.sin(a) * .33 - .02); up.push(g); }
  }
  for (const [x, z] of [[-.36, -.34], [.36, -.34], [-.36, .34], [.36, .34]]) wood.push(box(x - .028, x + .028, 0, .12, z - .028, z + .028, .006));
  return { up: merge(up), wood: merge(wood) };
}

// ---------------------------------------------------------------- tables and small things
export function buildTable(kind) {
  if (kind === 0) return merge([lathe([[0, .7], [.47, .7], [.48, .715], [.47, .745], [0, .745]], 40), lathe([[0, .05], [.05, .05], [.08, .1], [.05, .16], [.045, .4], [.07, .48], [.05, .55], [.04, .64], [.09, .69], [0, .7]], 14), ...[0, 1, 2].map(i => { const a = i * 2.094, g = box(-.03, .03, .02, .09, 0, .36, .015); g.rotateY(a); return g; })]);
  const legs = [-1, 1].flatMap(sx => [-1, 1].map(sz => lathe([[0, 0], [.03, 0], [.035, .05], [.025, .12], [.028, .4], [.036, .5], [.03, .6], [.035, .66], [0, .66]], 10, [sx * .48, 0, sz * .24])));
  return merge([box(-.58, .58, .66, .73, -.32, .32, .01), box(-.5, .5, .58, .66, -.26, .26, .005), ...legs]);
}
export function buildCandle() { return { wax: lathe([[0, .0], [.022, 0], [.022, .1], [.018, .108], [0, .11]], 10), dish: lathe([[0, 0], [.06, 0], [.065, .01], [.03, .014], [.025, .03], [.03, .035], [0, .035]], 14) }; }
export function buildLamp() { return { brass: lathe([[0, 0], [.08, 0], [.085, .015], [.04, .03], [.03, .14], [.07, .19], [.075, .22], [.05, .26], [.03, .27], [0, .27]], 18), glass: lathe([[.032, .27], [.045, .31], [.05, .36], [.03, .42], [.028, .52], [0, .52]], 14) }; }
export function buildSconce() { return merge([box(-.02, .02, -.18, .18, -.05, .05, .005), box(-.24, .0, -.012, .012, -.012, .012, .002), lathe([[0, 0], [.055, 0], [.06, .012], [.02, .018], [0, .02]], 12, [-.24, .0, 0])]); }
export function buildBoard() { const f = L.BOARD; return { frame: merge([box(-.16, .04, -.05, f.h + .05, -f.w / 2 - .05, f.w / 2 + .05, .01)]), cork: strip(new THREE.PlaneGeometry(f.w, f.h).rotateY(-Math.PI / 2).translate(-.162, f.h / 2, 0), true) }; }
export function buildClock() { const c = L.CLOCK; return { case: lathe([[0, -.05], [c.r + .06, -.05], [c.r + .07, -.02], [c.r + .04, .02], [c.r, .015], [0, .015]], 40).rotateZ(Math.PI / 2), face: strip(new THREE.CircleGeometry(c.r, 40).rotateY(-Math.PI / 2).translate(-.02, 0, 0), true), hand: box(-.004, .004, -.01, 1, -.008, .008, .002) }; }
export function buildTapestry() { const t = L.TAP; return surface(60, 30, (u, v) => { const a = t.a + (u - .5) * t.w / R, r = R - .06 - .025 * Math.sin(u * 40) * (1 - v * .5); return [Math.cos(a) * r, t.y1 - v * (t.y1 - t.y0), Math.sin(a) * r]; }, true); }
// Chess: a board and the pieces as turned profiles. Index matches the shader's piece set.
export function buildChess() {
  const P = [[[0, 0], [.022, 0], [.022, .006], [.012, .012], [.008, .03], [.013, .036], [.01, .042], [0, .05]], [[0, 0], [.024, 0], [.024, .006], [.016, .012], [.014, .045], [.019, .05], [.019, .062], [0, .062]], [[0, 0], [.024, 0], [.024, .006], [.014, .014], [.011, .04], [.016, .05], [.012, .066], [.004, .074], [0, .076]], [[0, 0], [.025, 0], [.025, .007], [.014, .014], [.01, .055], [.017, .062], [.012, .078], [0, .08]], [[0, 0], [.027, 0], [.027, .007], [.015, .015], [.011, .06], [.019, .068], [.014, .086], [.006, .09], [0, .095]], [[0, 0], [.027, 0], [.027, .007], [.015, .015], [.011, .065], [.019, .072], [.014, .092], [.004, .095], [.004, .108], [0, .11]]];
  return { board: box(-.21, .21, 0, .025, -.21, .21, .006), pieces: P.map(p => lathe(p, 12)) };
}
export function buildBook() { return box(-.5, .5, 0, 1, -.5, .5, .04); }
export function buildSheet() { return strip(new THREE.PlaneGeometry(1, 1, 3, 3).rotateX(-Math.PI / 2), true); }
// A knitted elf hat: a lumpy cone with a bobble (B5 c13).
export function buildHat() { const g = lathe([[0, 0], [.09, 0], [.095, .02], [.085, .06], [.06, .13], [.035, .19], [.015, .23], [0, .24]], 12); const b = new THREE.SphereGeometry(.03, 8, 6); b.translate(0, .25, 0); return merge([g, b]); }
export function buildScarf() { return surface(40, 4, (u, v) => { const t = u * 2 - 1, x = (v - .5) * .2, y = .62 + .1 * Math.cos(t * 1.4) - Math.max(0, Math.abs(t) - .55) * 1.5, z = t * .2 + .02 * Math.sin(u * 30); return [x + .02 * Math.sin(u * 17), Math.max(.05, y), z * (Math.abs(t) > .55 ? .5 : 1)]; }, true); }
export function buildFork() { return merge([box(-.006, .006, 0, .95, -.006, .006, .002), box(-.03, .03, .93, .95, -.004, .004, .001), ...[-.025, 0, .025].map(x => box(x - .003, x + .003, .95, 1.05, -.003, .003, .001)), lathe([[0, 0], [.015, 0], [.016, .14], [0, .15]], 8)]); }
export function buildPortraitBack() { const h = L.HOLE, w = h.r + .16, g = [box(-.05, 0, h.cy - w, h.cy + w, -w, w, 0)]; for (const t of [-1, 1]) g.push(box(-.1, -.05, h.cy - w, h.cy + w, t * w - (t > 0 ? .08 : -.0), t * w + (t > 0 ? .0 : .08), .01), box(-.1, -.05, t > 0 ? h.cy + w - .08 : h.cy - w, t > 0 ? h.cy + w : h.cy - w + .08, -w, w, .01)); g.push(box(-.09, -.05, h.cy - .03, h.cy + .03, -w, w, .005), box(-.09, -.05, h.cy - w, h.cy + w, -.03, .03, .005)); return merge(g); }

export { buildXBoys, buildXGirls, buildXOpen, buildXFlute, buildXBroom } from './xq_geo.js';
export { buildXCommon } from './xq_cgeo.js';
