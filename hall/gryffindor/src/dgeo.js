// Geometry only the dormitories need: the conical roof, the four-posters and their hangings, trunks, cabinets, the landing.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, lathe, surface, blob, merge, strip, buildSpiral } from './geo.js';
import * as L from './dlayout.js';
import { WHO } from './who.js';
const GIRLS = WHO === 'girls';

const { R, H, APEX, WT, BED } = L;
const withUv = (g, fu) => { const p = g.attributes.position, uv = g.attributes.uv; if (fu) for (let i = 0; i < uv.count; i++) uv.setXY(i, ...fu(uv.getX(i), uv.getY(i))); return strip(g, true); };

// ---------------------------------------------------------------- the roof
// A steep cone of boards on rafters, a wall plate round its foot, two tie beams across and a king post from the apex.
export function buildRoof(welded) { const r = roof(); if (welded) for (const k in r) r[k] = weld(r[k]); return r; }
function roof() {
  const boards = strip(surface(128, 12, (u, v) => { const a = -u * Math.PI * 2, r = (R + .05) * (1 - v * .995); return [Math.cos(a) * r, L.roofY(r), Math.sin(a) * r]; }));
  const beams = [], N = 20, slope = Math.atan2(APEX - H, R + .05);
  for (let i = 0; i < N; i++) { const a = (i + .5) / N * Math.PI * 2, r0 = R - .05, r1 = .14, y0 = L.roofY(r0) - .02, len = Math.hypot(r0 - r1, L.roofY(r1) - L.roofY(r0)); const b = box(0, len, 0, .17, -.065, .065, .015); b.rotateZ(Math.PI - slope); b.translate(r0, y0, 0); b.rotateY(-a); beams.push(b); }
  beams.push(lathe([[R + .05, H], [R - .2, H], [R - .2, H + .2], [R + .05, H + .2]], 96));
  const rm = 2.3, ym = L.roofY(rm) - .19; beams.push(lathe([[rm - .09, ym - .2], [rm + .09, ym - .2], [rm + .09, ym], [rm - .09, ym]], 64));
  for (const ry of [0, Math.PI / 2]) { const b = box(-R + .2, R - .2, H + .02, H + .24, -.1, .1, .015); b.rotateY(ry + .4); beams.push(b); }
  beams.push(box(-.11, .11, APEX - 2.3, APEX, -.11, .11, .015), lathe([[0, APEX - 2.55], [.09, APEX - 2.5], [.15, APEX - 2.4], [.14, APEX - 2.3], [0, APEX - 2.3]], 12));
  return { boards, beams: merge(beams) };
}

// ---------------------------------------------------------------- the landing at the top of the stair
// The spiral arrives at a landing before the door. Built in the door's own frame (door at +x on the wall).
export const stairFrame = () => new THREE.Matrix4().makeTranslation(L.STAIR_CX, -L.STAIR_Y, 0).multiply(new THREE.Matrix4().makeRotationY(-L.STAIR_DOOR));
export function buildLanding() {
  const S = L.SPIRAL, hw = L.DOORS.stair.hw, cx = L.STAIR_CX, rr = S.r + .02, a0 = Math.PI - 1.45, a1 = Math.PI + L.STAIR.land, q = (t, r, y) => [cx + Math.cos(t) * r, y, Math.sin(t) * r], P = [];
  const sp = buildSpiral([Math.PI - L.STAIR_DOOR, L.STAIR_Y, L.STAIR_Y + 2.62]), f = stairFrame(); sp.well.applyMatrix4(f); sp.steps.applyMatrix4(f);
  for (let j = 0; j < 14; j++) { const u0 = a0 + (a1 - a0) * j / 14, u1 = a0 + (a1 - a0) * (j + 1) / 14; P.push(...q(u0, S.newel, 0), ...q(u1, rr, 0), ...q(u0, rr, 0), ...q(u0, S.newel, 0), ...q(u1, S.newel, 0), ...q(u1, rr, 0)); }
  // The last riser, and a wall at the landing's far end, so nobody steps off into the well.
  for (const [t, y0, y1] of [[a1, -S.rise - .05, 0], [a0, 0, 3]]) P.push(...q(t, S.newel, y0), ...q(t, rr, y0), ...q(t, rr, y1), ...q(t, S.newel, y0), ...q(t, rr, y1), ...q(t, S.newel, y1));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  return { well: sp.well, steps: merge([sp.steps, g, box(R - .05, cx - S.r + .35, -.14, 0, -hw - .06, hw + .06, .01)]) };
}

// ---------------------------------------------------------------- the four-poster
// In the bed's own frame: x across, y up, z from the head board (0) toward the foot (BED.len).
const post = () => lathe([[0, 0], [.058, 0], [.062, .04], [.046, .1], [.046, .3], [.062, .36], [.04, .44], [.034, 1.35], [.046, 1.45], [.05, 1.5], [.032, 1.6], [.03, BED.post - .1], [.046, BED.post - .07], [.046, BED.post], [0, BED.post]], 12);
// A pillow with pinched corners, the dent a head has left, and creases running out from it.
function pillow() {
  const g = blob([0, 0, 0], [.34, .1, .19], .42, 0, 56, 26), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / .34, z = p.getZ(i) / .19, dx = x - .12, r = Math.hypot(dx * 1.5, z), up = p.getY(i) > 0; let y = p.getY(i) * (1 - .6 * Math.abs(x) ** 4) * (1 - .55 * Math.abs(z) ** 4); if (up) y += -.05 * Math.exp(-r * r * 3.2) + .007 * Math.sin(Math.atan2(z, dx) * 8 + r * 3) * Math.exp(-((r - .85) ** 2) * 7) + .004 * Math.sin(x * 19 + z * 6); p.setY(i, y); }
  g.computeVertexNormals(); return g.rotateX(.08);
}
export function buildBed() {
  const { hw, len } = BED, wood = [], linen = [], cover = [];
  for (const x of [-hw, hw]) for (const z of [.05, len - .05]) wood.push(post().translate(x, 0, z));
  for (const x of [-hw + .03, hw - .03]) wood.push(box(x - .03, x + .03, .26, .44, .05, len - .05, .01));
  wood.push(box(-hw, hw, .28, 1.22, .02, .07, .01), box(-hw - .02, hw + .02, 1.22, 1.3, .0, .09, .015), box(-hw, hw, .28, .62, len - .07, len - .03, .01), box(-hw - .01, hw + .01, .62, .67, len - .08, len - .02, .01));
  for (const x of [-hw, hw]) wood.push(box(x - .035, x + .035, BED.post - .14, BED.post - .06, .02, len - .02, .01));
  for (const z of [.05, len - .05]) wood.push(box(-hw, hw, BED.post - .14, BED.post - .06, z - .035, z + .035, .01));
  linen.push(blob([0, .5, len / 2 + .03], [hw - .07, .085, len / 2 - .08], .2, 0, 24, 10), pillow().translate(0, .655, .33));
  // The coverlet: flat on top, dropping over both sides, a little rumpled; turned down below the pillow.
  cover.push(surface(28, 26, (u, v) => { const t = (u - .5) * 2, s = Math.abs(t), p = s * .74, z = .58 + v * (len - .66); let x, y; if (p < .45) { x = p; y = .6 + .012 * Math.sin(v * 17 + u * 5) * Math.sin(v * 9); } else { const k = p - .45; x = .45 + .045 * Math.sin(Math.min(1, k / .08) * 1.57); y = .6 - k * .95; } return [Math.sign(t) * x, y, z + .01 * Math.sin(u * 13 + v * 4) * (p > .45 ? 1 : 0)]; }, true));
  linen.push(box(-hw + .06, hw - .06, .58, .63, .5, .62, .03));
  return { wood: merge(wood), linen: merge(linen), cover: withUv(cover[0], (u, v) => [u * 1.5, v * len]) };
}
// One curtain from the rail to the floor. mode 0 drawn, 1 gathered to the start, 2 gathered to the end, 3 torn down one side.
// s runs along the rail (0..len), d sticks out from it; uv.x counts folds so the shader can shade crests and hollows.
function curtain(len, mode, seed) {
  const top = BED.post - .1, bot = .03, rnd = L.rng(seed), ph = rnd() * 6, n = mode === 1 || mode === 2 ? 7 : len / .16;
  // Cloth never hangs in even pleats: the folds crowd in places and open out in others.
  const fold = (u) => u * n + .55 * Math.sin(u * 7 + ph) + .3 * Math.sin(u * 17 + ph * 2) + ph;
  const sheet = (u0, u1, f, nu, nv = 24) => { const g = surface(nu, nv, (u, v) => f(u0 + (u1 - u0) * u, v), true); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, fold(u0 + (u1 - u0) * uv.getX(i)), uv.getY(i)); return strip(g, true); };
  if (GIRLS && (mode === 1 || mode === 2)) {
    // The girls' are heavier cloth: broad soft folds that swell over the cord, are gripped by it, and spread again to the hem.
    const tie = .52, m = 5, W = .56, ease = (x) => x * x * (3 - 2 * x), soft = (u) => u * m + .22 * Math.sin(u * 6.283 + ph) + ph, w = (v) => v < tie ? W - (W - .13) * ease(Math.pow(v / tie, 1.25)) : .13 + (.30 - .13) * Math.pow((v - tie) / (1 - tie), .62), pouch = (v) => v < tie ? .075 * Math.sin(Math.PI * Math.pow(v / tie, 1.8)) : .035 * Math.sin(Math.PI * Math.pow((v - tie) / (1 - tie), .7));
    const g = surface(150, 44, (u, v) => { const k = w(v), f = soft(u) * 6.283 + .7 * Math.sin(v * 2.6 + ph) + .25 * Math.sin(v * 7 + u * 9), s = mode === 1 ? u * k : len - (1 - u) * k, near = Math.exp(-(((v - tie) / .035) ** 2)), a = (.034 + .022 * Math.abs(v - tie)) * (1 - .6 * near); return [s, top - v * (top - bot) - .05 * u * (v < tie ? Math.sin(Math.PI * v / tie) : 0), pouch(v) * (.6 + .4 * Math.sin(u * Math.PI)) + a * (Math.sin(f) + .28 * Math.sin(2 * f + 1.1 + v * 2))]; }, true), uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, soft(u) + (.7 * Math.sin(v * 2.6 + ph) + .25 * Math.sin(v * 7 + u * 9)) / 6.283, v); } return [strip(g, true)];
  }
  if (mode === 1 || mode === 2) {
    // Tied back: bunched at the post, pinched at a cord, flaring above and below.
    const tie = .45, w = (v) => v < tie ? .38 - (.38 - .09) * Math.pow(v / tie, .7) : .09 + (.22 - .09) * Math.pow((v - tie) / (1 - tie), .8);
    return [sheet(0, 1, (u, v) => { const k = w(v), s = mode === 1 ? u * k : len - (1 - u) * k, a = (.035 + .02 * Math.abs(v - tie) / tie) * (v < tie ? 1 : .8); return [s, top - v * (top - bot) + (v > .97 ? .02 : 0), a * Math.sin(fold(u) * 6.283)]; }, 84)];
  }
  const drawn = (u, v) => { const s = u * len, a = .036 * (.45 + .75 * v) * (.75 + .45 * Math.sin(u * 5 + ph)); return [s, top - v * (top - bot), a * Math.sin(fold(u) * 6.283)]; };
  if (mode === 0) return [sheet(0, 1, drawn, Math.ceil(len / .16 * 9))];
  // Torn (B3 c13): slashed, and ripped from the rail along part of its length, so you see in past the ragged edge; the loose cloth swings away from the bed.
  const cut = .62, saw = (x) => Math.abs((x % 1 + 1) % 1 - .5) * 2, jag = (v) => .03 * (saw(v * 3.1 + ph + .4 * Math.sin(v * 9)) - .5) + .012 * (saw(v * 11.7 + Math.sin(v * 23)) - .5) + .004 * Math.sin(v * 61);
  // Strips still held by the rail, each torn to its own length and turning a little as it hangs.
  const ribbon = (at, wide, long, turn) => sheet(at, at + wide, (u, v) => { const k = (u - at) / wide - .5, y = long * (1 - .16 * saw(k * 2.3 + at * 9)), a = turn * v + .3 * Math.sin(v * 4 + at * 20), half = wide * len * (1 - .45 * v) * k + jag(v + at) * .35; return [(at + wide / 2) * len + half * Math.cos(a) + .03 * v * Math.sin(v * 3 + at * 11), top - v * y, .02 + half * Math.sin(a) + .05 * v * v]; }, 8);
  return [sheet(0, cut, (u, v) => { const p = drawn(u, v); if (u > cut - .02) p[0] += jag(v) * len; return p; }, 80, 90),
    sheet(cut + .01, 1, (u, v) => { const p = drawn(u, v), k = Math.min(1, v / .82), open = Math.pow(k, 1.6), w = (u - cut) / (1 - cut), rip = top - 1.15 * Math.pow(w, .55) - .3 * saw(w * 2.7 + .1) * Math.min(1, w * 5) - .09 * saw(w * 8.3) - .035 * saw(w * 21); p[1] = rip - v * (rip - bot); if (u < cut + .06) p[0] += jag(v) * len; p[2] += .17 * open * (1 - w * .5); p[0] += .03 * open; p[1] -= .02 * open; return p; }, 110, 60),
    ribbon(.655, .075, .8, .5), ribbon(.745, .05, 1.35, -.6), ribbon(.81, .09, .62, .35), ribbon(.915, .06, 1.05, -.5)];
}
// All hangings for one bed: [left, right, foot] modes, the valance and the canopy.
export function buildHangings(hang, seed) {
  const { hw, len } = BED, out = [], o = .02;
  const side = (sx, mode, k) => curtain(len - .1, mode, seed + k).map(g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = p.getX(i), y = p.getY(i), d = p.getZ(i); p.setXYZ(i, sx * (hw + o) + sx * d, y, .05 + s); } return g; });
  out.push(...side(-1, hang[0], 1), ...side(1, hang[1], 2));
  out.push(...curtain(2 * hw, hang[2], seed + 3).map(g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = p.getX(i), y = p.getY(i), d = p.getZ(i); p.setXYZ(i, -hw + s, y, len + o + d); } return g; }));
  // Valance: a short pleated band round the three open sides, and the canopy cloth across the top.
  const vf = (s) => s / .11 + .5 * Math.sin(s * 8) + .25 * Math.sin(s * 21), val = (f, n, l) => { const g = surface(n, 3, (u, v) => f(u * l, BED.post + .01 - v * (.27 + .02 * Math.sin(u * l * 9)), (.004 + .014 * v) * Math.sin(vf(u * l) * 6.283)), true); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, vf(uv.getX(i) * l), uv.getY(i) * .15); return strip(g, true); };
  out.push(val((s, y, d) => [-hw - o - .02 - d, y, s], 120, len), val((s, y, d) => [hw + o + .02 + d, y, s], 120, len), val((s, y, d) => [-hw + s, y, len + o + .02 + d], 70, 2 * hw));
  out.push(withUv(new THREE.PlaneGeometry(2 * hw + .06, len + .06).rotateX(Math.PI / 2).translate(0, BED.post - .02, len / 2), () => [.62, .5]));
  return merge(out, true);
}
// ---------------------------------------------------------------- trunks, cabinets and small things
export function buildTrunk() { return { wood: merge([box(-.39, .39, .05, .43, -.25, .25, .02), box(-.4, .4, .43, .52, -.26, .26, .045), ...[-.34, .34].map(x => box(x - .04, x + .04, 0, .06, -.22, .22, .01))]), iron: merge([...[-.24, .24].map(x => box(x - .022, x + .022, .04, .535, -.265, .265, .004)), box(-.06, .06, .33, .46, .255, .27, .004), ...[-1, 1].map(s => box(s * .4 - .01, s * .4 + .01, .25, .3, -.08, .08, .004))]) }; }
export function buildCabinet() { const t = BED.cabTop; return { wood: merge([box(-.23, .23, .02, t - .03, -.2, .2, .015), box(-.25, .25, t - .03, t, -.22, .22, .008), box(-.19, .19, t - .23, t - .07, .2, .215, .006), ...[-1, 1].map(s => box(s * .2 - .025, s * .2 + .025, 0, .05, -.18, .18, .005))]), knob: lathe([[0, 0], [.018, 0], [.02, .012], [.012, .02], [0, .022]], 10).rotateX(Math.PI / 2).translate(0, t - .15, .214) }; }
// Pieces that stand against the wall: the wall at x = 0, the room towards -x, the width along z.
export const SHELF_ROWS = [.1, .56, 1.0];
export function buildPiece({ kind, w, d, h }) {
  const e = w / 2;
  if (kind === 'shelf') return { wood: merge([box(-d, 0, 0, h, -e, -e + .03, .006), box(-d, 0, 0, h, e - .03, e, .006), box(-.02, 0, .04, h, -e + .02, e - .02, 0), box(-d - .02, 0, h, h + .035, -e - .02, e + .02, .01), box(-d + .02, 0, 0, SHELF_ROWS[0], -e + .02, e - .02, .004), ...SHELF_ROWS.slice(1).map(y => box(-d + .005, 0, y - .025, y, -e + .02, e - .02, .004))]) };
  // The window seat: a panelled chest with a panelled back that runs up to the window's sill, two flat old cushions and two loose ones.
  const top = .1 + h, sill = L.WINS[0].sill, half = w / 4, wood = [box(-d, 0, .05, h - .08, -e, e, .015), box(-d - .02, 0, h - .08, h - .04, -e - .02, e + .02, .01), box(-d + .04, 0, 0, .06, -e + .03, e - .03, 0), box(-.03, 0, h - .06, sill - .03, -e, e, .004), box(-.12, .04, sill - .04, sill + .005, -e - .03, e + .03, .012)], cloth = [], loose = [];
  for (const s of [-1, 0, 1]) wood.push(box(-d - .008, -d + .01, .11, h - .13, s * w * .31 - w * .13, s * w * .31 + w * .13, .006), box(-.045, -.02, h + .12, sill - .12, s * w * .31 - w * .13, s * w * .31 + w * .13, .006));
  for (const s of [-1, 1]) { wood.push(box(-d, 0, h - .06, h + .2, s * e - .025, s * e + .025, .012)); const p = pad([d / 2 - .03, .055, half - .025], .75 + .2 * s); cloth.push(p.cloth.translate(-d / 2, h + .015, s * half)); loose.push(p.piping.translate(-d / 2, h + .015, s * half)); }
  for (const [s, t] of [[-1, .34], [1, .5]]) { const p = pad([.15, .06, .17], .35); for (const k of ['cloth', 'piping']) (k === 'cloth' ? loose : cloth).push(p[k].rotateZ(1.5708 - t).rotateY(s * .35).translate(-.15, top + .06, s * (e - .24))); }
  return { wood: merge(wood), cloth: merge(cloth, true), loose: merge(loose, true) };
}
// A stuffed cushion, flattened where it is sat on, with a cord sewn round its seam. uv is in metres, so the weave keeps its size.
function pad([a, b, c], sag) {
  const metres = (g) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getZ(i) + p.getY(i); uv[i * 2 + 1] = p.getX(i) + p.getY(i) * .7; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return strip(g, true); };
  const g = blob([0, 0, 0], [a, b, c], .3, 0, 44, 18, sag), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / a, z = p.getZ(i) / c, r = Math.hypot(x, z); if (p.getY(i) > 0) p.setY(i, p.getY(i) + .006 * Math.sin(Math.atan2(z, x) * 9 + r * 4) * Math.min(1, r * r) + .004 * Math.sin(x * 7 + z * 11)); } g.computeVertexNormals();
  const sp = (v) => Math.sign(v) * Math.pow(Math.abs(v), .3), ring = new THREE.CatmullRomCurve3(Array.from({ length: 48 }, (_, i) => { const t = i / 48 * Math.PI * 2; return new THREE.Vector3(a * 1.005 * sp(Math.cos(t)), .004 * Math.sin(t * 5), c * 1.005 * sp(Math.sin(t))); }), true);
  return { cloth: metres(g), piping: metres(new THREE.TubeGeometry(ring, 96, .008, 6, true)) };
}
export function buildJug(k = 1) { const g = merge([lathe([[0, 0], [.055, 0], [.07, .04], [.075, .1], [.058, .18], [.042, .22], [.048, .26], [.056, .275], [0, .275]], 20), new THREE.TorusGeometry(.055, .009, 6, 14, Math.PI).rotateZ(-Math.PI / 2).translate(.07, .16, 0)]); return g.scale(k, k, k); }
export function buildCactus() { const b = blob([0, .14, 0], [.055, .065, .055], .6, 0, 16, 10), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .14 * Math.max(0, Math.sin(x * 140) * Math.sin(y * 120) * Math.sin(z * 150)); p.setXYZ(i, x * k, .14 + (y - .14) * k, z * k); } b.computeVertexNormals(); return { pot: lathe([[0, 0], [.045, 0], [.06, .085], [.066, .09], [.066, .1], [0, .1]], 14), plant: strip(b) }; }
// A wicker basket with a big ginger cat asleep in it (Crookshanks sleeps in the girls' dormitory, B3 c4).
export function buildCatBasket() { const basket = lathe([[0, 0], [.27, 0], [.31, .06], [.33, .15], [.31, .16], [.29, .07], [.25, .04], [0, .04]], 28); const lump = (x, y, z, a, b, c, ry = 0) => blob([0, 0, 0], [a, b, c], .95, 0, 18, 12).rotateY(ry).translate(x, y, z), cat = [];
  // Curled nose to tail: one thick arc for the back and haunches, the head laid on the paws, two ears, the tail brought round in front.
  const back = new THREE.TorusGeometry(.115, .088, 14, 30, 4.5).rotateX(Math.PI / 2).rotateY(1.1); back.scale(1.1, 1.05, 1); back.translate(0, .115, 0); cat.push(strip(back));
  cat.push(lump(0, .1, 0, .1, .07, .1)); for (const t of [-1.1, -1.1 + 4.5]) cat.push(lump(Math.cos(t) * .126, .112, Math.sin(t) * .115, .09, .088, .09));
  cat.push(lump(.1, .16, -.16, .068, .056, .062), lump(.13, .145, -.205, .032, .025, .03)); for (const s of [-1, 1]) cat.push(strip(new THREE.ConeGeometry(.024, .05, 6).translate(.1 + s * .038, .225, -.15 - s * .008)));
  const tail = new THREE.TorusGeometry(.215, .03, 8, 24, 1.9).rotateX(Math.PI / 2).rotateY(.5); tail.translate(0, .1, 0); cat.push(strip(tail));
  return { basket, cat: merge(cat) }; }
// Pictures are loaded top row first, so v runs down.
// k: which half of the picture sheet.
export function buildPoster(k) { return withUv(new THREE.PlaneGeometry(.44, .605).rotateY(-Math.PI / 2), (u, v) => [(u * .99 + .005 + k) / 2, 1 - v]); }
// Sharing corners takes most of the cloth's and the beds' bulk out of graphics memory.
const weld = (g) => mergeVertices(g, 1e-4), put = (g, m, uv) => strip(g.clone(), uv).applyMatrix4(new THREE.Matrix4().fromArray(m));
// All the beds with their hangings, each part one piece. beds: [{ m: 16 numbers, hang, seed }].
export function buildBeds(beds) {
  const b = buildBed(), all = (g, uv) => weld(merge(beds.map(q => put(g, q.m, uv)), uv));
  return { wood: all(b.wood), linen: all(b.linen), cover: all(b.cover, true), hang: weld(merge(beds.map(q => put(buildHangings(q.hang, q.seed), q.m, true)), true)) };
}
// The same thing in several places, joined. name is one of the builders here.
export function buildMany(name, mats) { const g = MANY[name](), out = {}; for (const k in g) out[k] = weld(merge(mats.map(m => put(g[k], m)))); return out; }
const MANY = { buildTrunk, buildCabinet };
// A dormitory's builders and the shared ones in one module, which is how a host asks for them.
export * from './geo.js';
