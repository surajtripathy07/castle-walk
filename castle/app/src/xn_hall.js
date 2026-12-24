// Christmas in the Great Hall and the Entrance Hall. Called once by the Hall when the season is on; returns what must run every frame.
import { feast } from './xn_feast.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { greenery, rng } from './xn_art.js';
import { shaders } from './xn_shade.js';

const TX = 11.2, TUB = .62;
// Twelve trees, no two dressed alike. The last to come in stands in the far corner, still being dressed.
//          bay side height radius frost candles glints stars icicles berries gold(owls)
const TREES = [
  [1, -1, 13.6, 2.87, 0, 39, 40, 34, 0, 0, 0], [1, 1, 13.9, 2.81, .55, 21, 90, 0, 90, 0, 0],
  [2, -1, 14.4, 3.04, 0, 90, 20, 0, 0, 120, 6], [2, 1, 13.3, 2.75, 1, 0, 170, 0, 30, 0, 0],
  [3, -1, 13.8, 2.92, 0, 225, 0, 0, 0, 0, 0], [3, 1, 14.3, 2.92, 0, 105, 30, 30, 0, 50, 0],
  [4, -1, 13.5, 2.81, .8, 90, 90, 0, 80, 0, 0], [4, 1, 14.0, 2.92, 0, 195, 20, 0, 40, 0, 0],
  [5, -1, 14.3, 2.92, 0, 150, 40, 40, 0, 0, 0], [5, 1, 13.7, 2.87, .3, 165, 40, 0, 40, 60, 0],
  [7, -1, 14.5, 3.04, 0, 240, 30, 26, 0, 0, 0], [7, 1, 13.9, 2.92, 0, 51, 0, 0, 0, 0, 0]];

const strip = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'aC'].includes(k)) g.deleteAttribute(k); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]); return g; };
// Normals kept in bytes: with the greenery picture at 16 bits this is what holds the Hall inside its 3 MB.
const small = (g) => { const n = g.attributes.normal; if (!n || !(n.array instanceof Float32Array)) return; const a = new Int8Array(n.count * 4); for (let i = 0; i < n.count; i++) { a[i * 4] = n.getX(i) * 127; a[i * 4 + 1] = n.getY(i) * 127; a[i * 4 + 2] = n.getZ(i) * 127; } g.setAttribute('normal', new THREE.BufferAttribute(a, 4, true)); };
export const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set(c, i * 3); g.setAttribute('aC', new THREE.BufferAttribute(a, 3)); return strip(g); };
// A spray one metre long that starts at the trunk and hangs a little at its tip; folded along its spine so it has thickness from every side.
function spray(segs, wide, droop, uv) {
  const p = [], n = [], u = [], ix = []; for (let i = 0; i <= segs; i++) { const t = i / segs, y = .10 * Math.sin(t * 2.4) - droop * t * t; for (const s of [-1, 0, 1]) { p.push(t, y - (s ? .10 * (.4 + Math.sin(t * 3)) : 0), s * wide); const q = new THREE.Vector3(.35 + t * .3, .9, s * .55).normalize(); n.push(q.x, q.y, q.z); u.push(uv[0] + (uv[2] - uv[0]) * t, (uv[1] + uv[3]) / 2 + s * (uv[3] - uv[1]) / 2); } }
  for (let i = 0; i < segs; i++) for (const k of [0, 1]) { const a = i * 3 + k; ix.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aUv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; }
const BOUGH = [0, .008, .995, .325], FIR = [0, .675, .995, .992], HOLLY = [.01, .34, .49, .66], MISTLE = [.52, .345, .98, .66];

const smooth = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b), PEARL = [[.40, .43, .48], [.60, .62, .66], [.56, .58, .62]].map(c => new THREE.Vector3(...c));
let art = null;
export async function dress(K) {
  const { L, S, mat, scene, HX, hi, own, fu, glow, reduced } = K, sh = shaders(S.NOISE_LIB, S.LIGHT_LIB), r = rng(1991), T = (l) => HX.turn('Christmas ' + l);
  await T('greenery'); art ||= greenery(); const uGreen = { value: art }, calm = { uSway: { value: reduced ? 0 : 1 } };
  const O = new THREE.Object3D(); O.rotation.order = 'YXZ';
  const put = (o, layer) => { small(o.geometry); o.frustumCulled = false; o.layers.set(layer); scene.add(o); return o; };
  const greenMat = mat(sh.greenVert, sh.greenFrag, { alphaToCoverage: true }, {}, { uGreen, ...calm });
  // list: [x, y, z, heading, pitch, roll, length, width, frost, glow, berries]
  const greens = (g, list, layer = 1) => { const m = new THREE.InstancedMesh(g, greenMat, list.length), k = new Float32Array(list.length * 4); list.forEach((q, i) => { O.position.set(q[0], q[1], q[2]); O.rotation.set(0, 0, 0); O.quaternion.setFromEuler(new THREE.Euler(q[5] || 0, q[3], q[4], 'YZX')); O.scale.set(q[6], q[7] * .8, q[7]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); k.set([q[8] || 0, q[9] || 0, r(), q[10] || 0], i * 4); }); g.setAttribute('aK', new THREE.InstancedBufferAttribute(k, 4)); return put(m, layer); };
  const quads = (attrs, n) => { const b = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); for (const [k, a, s] of attrs) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(a), s)); g.instanceCount = n; return g; };

  const Q = new THREE.Quaternion(), EU = new THREE.Euler(), PT = new THREE.Vector3(), on = (b, t) => { const v = .10 * Math.sin(t * 2.4) - .22 * t * t, m = .0022, y = t < .667 ? v : m - (t - .667) / .333 * (m + .1525); return PT.set(t * b[6], y * b[7] * .8, 0).applyQuaternion(Q.setFromEuler(EU.set(b[5], b[3], b[4], 'YZX'))).add(O.position.set(b[0], b[1], b[2])).toArray(); };
  const boughs = [], hung = [], hungC = [], hungR = [], lamp = [], lampK = [], cores = [], owlAt = [], solids = [], bubbles = [], bubR = [];
  const hang = (x, y, z, s, kind) => { hung.push(x, y, z, s); hungC.push(1, 1, 1, kind); hungR.push(r()); };
  const light = (x, y, z, s, c, kind) => { lamp.push(x, y, z, s); lampK.push(...c, kind); };
  const candle = (x, y, z, c, s) => { hang(x, y, z, c * .5, 3); light(x, y, z, s, [c, 1, 1], 0); };
  const trees = [], COLD = [.75, .9, 1.25], GOLD = [1.5, 1.0, .42], RED = [1.6, .10, .04];
  for (const [bay, s, H, R, frost, nC, nG, nS, nI, nB, nO] of TREES) {
    // The last pair stands on the dais, at the ends of the high table, where even a narrow screen sees it from the doors.
    const top = bay === 7, by = top ? L.DAIS_Y : 0, cx = s * (top ? 8.9 : TX), cz = top ? -61.4 : L.BAY0 - (bay + .5) * L.BAY, y0 = 2.35 + by, outer = [], fresh = bay === 7 && s > 0; trees.push([cx, cz, H, R, by]);
    const at = (t) => R * 1.2 * Math.pow(1 - t, .86) * (.93 + .07 * Math.sin(t * 40)) + .10, N = hi ? 460 : 340;
    for (let i = 0; i < N; i++) { const t = Math.pow((i + .5) / N, 1.42), a = i * 2.39996 + r() * .5, len = Math.max(.42, at(t) * (.62 + r() * .46)), y = y0 + (H - .55 - y0) * t, up = .06 + t * .72 + (r() - .5) * .30;
      const reach = (len) => cx + Math.cos(a) * len * Math.cos(up); let l = len; while (Math.abs(reach(l)) > 12.92 && l > .3) l *= .9;
      outer.push([cx, y, cz, -a, up, (r() - .5) * 1.5, l, Math.min(.56, .24 + l * .15), frost * (.7 + r() * .5), nC ? (.26 + nC / 400) * (.7 + r() * .6) : .10, 0]); }
    // Owls sit on the longest bough near their place, and what would grow through them is cut back.
    for (let i = 0; i < nO; i++) { const y = [3.1, 3.9, 5.0, 6.3, 7.6, 4.4][i], a = (s < 0 ? 0 : Math.PI) + [-.50, .62, -.12, .42, -.30, 1.15][i], k = .92 + r() * .25; let best = null, far = -1; for (const b of outer) { const q = on(b, .92), d = Math.cos(a) * (q[0] - cx) + Math.sin(a) * (q[2] - cz) - Math.abs(q[1] - y) * 1.6 - Math.abs(Math.sin(a) * (q[0] - cx) - Math.cos(a) * (q[2] - cz)) * .8; if (d > far) { far = d; best = b; } }
      best[5] = 0; best[7] = Math.max(best[7], .5); const [x, h, z] = on(best, .92); owlAt.push([x, h + .012, z, a, k]); for (const b of outer) if (b !== best) for (let t = .45; t <= 1; t += .11) { const q = on(b, t); if (q[1] > h + .01 && q[1] < h + .62 && Math.hypot(q[0] - x, q[2] - z) < .24) { b[6] *= Math.max(.3, t - .22); break; } } }
    boughs.push(...outer); const tips = outer.map(b => on(b, .84));
    for (let i = 0; i < 30; i++) boughs.push([cx, y0 + .12 + r() * .25, cz, i * 2.4, -.42 + r() * .30, (r() - .5) * 1.2, .55 + r() * .75, .32, frost * .8, nC ? .22 : .08, 0]);
    for (let i = 0; i < 70; i++) { const t = Math.pow((i + r()) / 70, 1.2), l = at(t) * (.34 + r() * .2); boughs.push([cx, y0 + .3 + (H - 1.4 - y0) * t, cz, i * 2.4 + 1, (r() - .35) * 1.7, r() * 6, l, .22 + l * .22, frost * .3, .05, 0]); }
    for (let i = 0; i < 5; i++) boughs.push([cx, H - .75 + i * .06, cz, i * 1.3, 1.25 + r() * .2, 0, .85, .22, frost, .2, 0]);
    // A bough is flat, so from its own height the wood under a candle shows as nothing: a small upright sprig there keeps the candle joined.
    const under = (p) => { const b = outer[tips.indexOf(p)], a = on(b, .60), dx = p[0] - a[0], dy = p[1] - a[1], dz = p[2] - a[2], l = Math.hypot(dx, dy, dz); boughs.push([a[0], a[1] - .012, a[2], b[3], Math.atan2(dy, Math.hypot(dx, dz)), 1.35, l * 1.35, .20, b[8], b[9], 0]); };
    const seen = tips.filter(p => Math.abs(p[0]) < 12.4), pick = (k) => seen[Math.floor((k * .61803 % 1) * seen.length)]; let q = 1 + bay * 7 + s;
    for (let i = 0; i < nC; i++) { const p = pick(q++), c = .11 + r() * .03; candle(p[0], p[1] - .008, p[2], c, .20 * (.85 + r() * .4)); if (p[1] < by + 5.5) under(p); }
    for (let i = 0; i < nG; i++) { const p = pick(q++); light(p[0] + (r() - .5) * .12, p[1] - r() * .06, p[2] + (r() - .5) * .12, .085, frost || nI ? COLD : GOLD, frost || nI ? 1 : 2); }
    for (let i = 0; i < nS; i++) { const p = pick(q++), z = .075 + r() * .035; hang(p[0], p[1] - z * .8, p[2], z, 0); }
    for (let i = 0; i < nI; i++) { const p = pick(q++); hang(p[0], p[1] + .012, p[2], .08 + r() * .11, 1); }
    for (let i = 0; i < nB; i++) { const p = pick(q++); hang(p[0], p[1], p[2], .030 + r() * .010, 2); if (i % 2) light(p[0], p[1], p[2], .42, RED, 3); }
    if (fresh) for (let i = 0; i < 150; i++) { const p = pick(q++), fl = i < 46 ? 1 : 0; bubbles.push(p[0], p[1] + .05, p[2], .05 + r() * .075); bubR.push(r(), r(), r(), fl); }
    cores.push(new THREE.LatheGeometry([[.03, y0 + .35], [R * .10, y0 + 2.2], [R * .09, H * .6], [.03, H - .8]].map(q => new THREE.Vector2(...q)), 7).translate(cx, 0, cz));
    solids.push(paint(new THREE.CylinderGeometry(.10, .15, 2.4, 8, 1, true).translate(cx, 1.5 + by, cz), [.050, .034, .024]), paint(new THREE.CylinderGeometry(TUB, TUB * .82, .66, 18, 1).translate(cx, .33 + by, cz), [.17, .095, .045]), paint(new THREE.CylinderGeometry(TUB * .94, TUB * .94, .02, 18).translate(cx, .665 + by, cz), [.03, .022, .015]));
    for (const [y, q] of [[.14, .855], [.52, .97]]) solids.push(paint(new THREE.CylinderGeometry(TUB * q + .012, TUB * q + .004, .055, 18, 1, true).translate(cx, y + by, cz), [.05, .045, .04]));
    await T('tree');
  }

  // Festoons of holly along both walls, from pier to pier, and thick streamers crossing under the ceiling.
  const twigs = [], holly = [], mist = []; let gk = 0;
  const rope = (pts, len, fat, gl = .10, bunch = 1) => { const n = Math.ceil(len / (.13 * (hi ? 1 : 1.25)) / Math.max(1, fat * .8)); for (let i = 0; i < n; i++) { const t = (i + r()) / n, a = pts(t), b = pts(Math.min(1, t + .01)), c = pts(Math.max(0, t - .01)), dx = b[0] - c[0], dy = b[1] - c[1], dz = b[2] - c[2], h = Math.atan2(-dz, dx), v = Math.atan2(dy, Math.hypot(dx, dz)), back = gk % 2 ? Math.PI : 0;
      twigs.push([a[0], a[1], a[2], h + back + (r() - .5) * 1.1, (back ? -v : v) + (r() - .5) * .9, r() * 6.28, (.40 + r() * .18) * fat, (.17 + r() * .07) * fat, 0, gl, 0]);
      if (gk % 3 === 0) holly.push([a[0], a[1], a[2], r() * 6.28, (r() - .5) * 2.4, r() * 6.28, .30 * fat, .16 * fat, 0, gl * 1.4, .5]); if (bunch && gk % 29 === 11) mist.push([a[0], a[1] - .02, a[2], r() * 6.28, -Math.PI / 2, 0, .42 * fat, .21 * fat, 0, gl, 0]); gk++; } };
  const swag = (a, b, sag) => (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
  for (const s of [-1, 1]) for (let i = 0; i < L.BAYS; i++) { const z = L.BAY0 - i * L.BAY, x = s * 12.02; rope(swag([x, 5.6, z], [x, 5.6, z - L.BAY], 1.05), 9, 1.15, .06); }
  for (let i = 1; i < L.BAYS; i += 2) { const z = L.BAY0 - i * L.BAY; for (const s of [-1, 1]) rope(swag([s * 11.9, 13.2, z], [-s * 11.9, 13.2, z - L.BAY], 2.1), 26, 2.1, .05); }
  const arch = (hw, spring, top, z) => (t) => { const a = (t - .5) * 2, q = Math.abs(a), sg = Math.sign(a) || 1; if (q > .55) return [sg * hw, spring * (1 - (q - .55) / .45) + .5 * ((q - .55) / .45), z]; const u = q / .55; return [sg * hw * Math.sin(u * Math.PI / 2), spring + (top - spring) * Math.pow(Math.cos(u * Math.PI / 2), .75), z]; };
  rope(arch(3.05, 5.2, 9.0, -.55), 17, 1.35, .10); rope(arch(3.05, 5.2, 9.0, 1.95), 44, 1.9, .40);
  // Light the small flames throw: it multiplies what is already drawn, so the stone keeps its own pattern.
  const warm = [], pool = (x, y, z, w, h, k, turn) => { const g = new THREE.PlaneGeometry(2 * w, 2 * h); if (turn === 'x') g.rotateY(Math.PI / 2); else if (turn) g.rotateX(-Math.PI / 2); g.translate(x, y, z); g.setAttribute('aC', new THREE.Float32BufferAttribute(Array(4).fill(k), 1)); warm.push(g); };
  const candles = (f, n, dy, face = 1, dx = 0) => { for (let i = 0; i < n; i += 3) { const p = f((i + .5) / n); pool(p[0] + dx * 2, p[1] + .25, p[2] + .34 * face, 1.9, 1.9, 1.5, dx && 'x'); }
     for (let i = 0; i < n; i++) { const p = f((i + .5) / n), c = .12 + r() * .03; candle(p[0] + dx, p[1] + dy, p[2] + .16 * face, c, .28 * (.85 + r() * .4)); } };
  // The marble staircase: holly and tinsel wound round the rail, icicles that never melt under it.
  const E = L.ENT, sl = E.rise / E.run, rail = (x) => .92 + E.rise * .7 + Math.min(L.LANDING, Math.max(0, E.footX + .1 - x) * sl), railZ = E.stairZ + .12, X0 = E.footX - .1, X1 = E.x0 + .15;
  const along = (t) => { const x = X0 + (X1 - X0) * t, a = t * 62; return [x, rail(x) + .03 + Math.cos(a) * .15, railZ + Math.sin(a) * .17]; }; rope(along, 56, .85, .34, 0);
  for (let i = 0, n = 7; i < n; i++) for (const f of [-.24, .24]) { const a = X0 + (X1 - X0) * i / n, b = X0 + (X1 - X0) * (i + 1) / n, w = swag([a, rail(a) - .02, railZ + f], [b, rail(b) - .02, railZ + f], .34); rope(w, 2.6, .95, .34, 0); for (let j = 0; j < 9; j++) { const p = w(r()); light(p[0], p[1], p[2] + Math.sign(f) * .1, .06, j % 3 ? GOLD : COLD, 2); } }
  for (let i = 0; i < 260; i++) { const p = along(r()); light(p[0], p[1] + (r() - .5) * .1, p[2] + (r() - .5) * .1, .06, i % 3 ? GOLD : COLD, 2); }
  for (let i = 0; i < 118; i++) { const x = X0 + (X1 - X0) * (i + r() * .8) / 118; hang(x, rail(x) - .13, railZ - .05 + (i % 2) * .1, .05 + Math.pow(r(), 2) * .20, 1); if (i % 4 === 0) light(x, rail(x) - .2, railZ - .06, .07, COLD, 1); }
  const long = swag([-15.6, 5.5, E.z0 + .3], [-7.0, 5.3, E.z0 + .3], .55); rope(long, 11, 1.3, .30); candles(long, 9, .05); const near = swag([7.0, 5.3, E.z0 + .3], [12.6, 5.3, E.z0 + .3], .3); rope(near, 7, 1.3, .30);
  // From the corner of the porch round its side wall to the shoulder of the Hall's own arch.
  for (const s of [-1, 1]) { const side = swag([s * 6.74, 5.3, E.z0 + .25], [s * 6.74, 6.5, 2.1], .55), back = swag([s * 6.7, 6.5, 2.0], [s * 2.95, 6.3, 2.0], .45); rope(side, 5.2, 1.3, .30); rope(back, 4.6, 1.3, .30); candles(side, 4, .05, 0, -s * .16); candles(back, 4, .05); }
  // The front doors: green all round the arch, then on along the wall to both corners, with a fall of holly and mistletoe at every nail.
  const front = (t) => { const p = arch(3.62, 5.2, 10.3, 0)(t); return [E.x1 - .24, p[1], E.frontZ + p[0]]; }; rope(front, 22, 1.7, .40); candles(front, 27, .04, 0, -.18);
  for (const [a, b] of [[6.35, 8.05], [15.45, 17.2]]) { const w = swag([E.x1 - .24, 5.3, a], [E.x1 - .24, 5.3, b], .35); rope(w, 2.4, 1.3, .30); candles(w, 3, .05, 0, -.16); }
  const fall = (x, y, z, l = 1.7) => { rope((t) => [x, y + .1 - l * t, z], l * 1.6, 1.15, .32); for (let i = 0; i < 5; i++) holly.push([x, y, z, i * 1.26, .5, r() * 6, .52, .27, 0, .45, .6]); for (let i = 0; i < 6; i++) { const q = r(); light(x + (r() - .5) * .2, y - l * q, z + (r() - .5) * .2, .07, i % 3 ? GOLD : COLD, 2); } };
  for (const q of [[12.62, 5.25, E.z0 + .36], [12.62, 5.3, E.z1 - .34], [7.0, 5.3, E.z0 + .3], [-7.0, 5.3, E.z0 + .3], [7.55, 5.7, E.z1 - .3, .9], [2.35, 5.5, E.z1 - .3]]) fall(...q);
  const w1 = swag([2.4, 5.5, E.z1 - .25], [7.55, 5.7, E.z1 - .25], .32), w2 = swag([7.55, 5.7, E.z1 - .25], [12.7, 5.3, E.z1 - .25], .32); rope(w1, 6.5, 1.3, .30); rope(w2, 6.5, 1.3, .30); rope(arch(1.95, 2.9, 5.0, E.z1 - .22), 12, 1.1, .25);
  { const zL = E.z1 - .34, wall = (t) => { const x = X0 + (X1 - X0) * t; return [x, rail(x) + .35 - Math.abs(Math.sin(t * Math.PI * 5)) * .32, zL]; }; rope(wall, 20, 1.15, .34);
    for (let i = 0; i < 24; i++) { const t = r(), p = wall(t); light(p[0], p[1], p[2] - .15, .07, i % 3 ? GOLD : COLD, 2); }
    for (const [z, f] of [[railZ + .42, 1], [zL, -1]]) for (let i = 1; i < E.steps; i += 2) { const x = E.footX - (i - .5) * E.run, y = i * E.rise, c = .15 + r() * .13; candle(x, y, z, c, .30); if (i % 6 === 1) pool(x, y + .5, z, 1.6, 1.3, 1.1); } }
  const up = (t) => { const p = arch(1.95, 2.9, 5.0, 0)(t); return [E.x0 + .3, L.LANDING + p[1], E.upZ + p[0]]; }; rope(up, 16, 1.5, .34); candles(up, 17, .04);
  candles(arch(3.05, 5.2, 9.0, 1.95), 31, .04); candles((t) => [X0 + (X1 - X0) * t, rail(X0 + (X1 - X0) * t) + .10, railZ - .1], 17, .02); candles(w1, 7, .05, -1); candles(w2, 7, .05, -1); candles(near, 8, .05);
  for (const [x, z, , , y] of trees) rope((t) => [x + Math.cos(t * 17) * .17, y + .72 + t * 1.75, z + Math.sin(t * 17) * .17], 4.2, .8, .10, 0);
  // What the candles on the garlands throw up the high walls; strong, because it multiplies a stone that is almost black.
  for (const [x, z, k, turn] of [[-11.4, E.z0 + .32, 5], [9.9, E.z0 + .32, 6], [-11.5, E.z1 - .32, 5], [-2.5, E.z1 - .32, 5], [6.5, E.z1 - .32, 6], [E.x1 - .32, E.frontZ, 6, 'x'], [E.x0 + .32, E.frontZ, 5, 'x']]) pool(x, 11.2, z, 7.0, 6.6, k * 2.6, turn);
  for (const [x, z, H, R] of trees) { const y = z < -60 ? L.DAIS_Y : 0; pool(x * .97, y + .035, z, R * 1.5, R * 1.5, .9, true); }
  await T('garlands');

  const dark = new THREE.MeshBasicMaterial({ color: 0x010201 }); put(new THREE.Mesh(mergeGeometries(cores.map(g => strip(g))), dark), 0);
  const solid = (g, layer = 0, shine = 0) => put(new THREE.Mesh(g, mat(sh.solidVert, sh.solidFrag, {}, {}, { uShine: { value: shine } })), layer);
  solid(mergeGeometries(solids));
  put(new THREE.Mesh(quads([['aPos', hung, 4], ['aC', hungC, 4], ['aR', hungR, 1]], hungR.length), mat(sh.hungVert, sh.hungFrag)), 1);
  { const [cx, cz] = trees[11]; put(new THREE.Mesh(quads([['aPos', bubbles, 4], ['aR', bubR, 4]], bubR.length / 4), mat(sh.bubbleVert, sh.bubbleFrag, glow, {}, { uTree: { value: new THREE.Vector3(cx, 0, cz) } })), 1).renderOrder = 7; }

  put(new THREE.Mesh(mergeGeometries(warm), mat(sh.warmVert, sh.warmFrag, { transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })), 1).renderOrder = 5;
  const uAjar = { value: 0 }, flakes = (n, d) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, r), 3)); put(new THREE.Points(g, mat(sh.flakeVert, sh.flakeFrag, glow, d, { uAjar })), 1).renderOrder = 6; };
  flakes(hi ? 3200 : 1900, {}); flakes(170, { DOOR: 1 });
  // Snow blown in at the front doors. It lies highest against the wall on both sides and stays shallow where the visitor walks; the floor itself cuts its edge.
  { const g = new THREE.PlaneGeometry(4.6, 10, 40, 72).rotateX(-Math.PI / 2).translate(11.9, 0, 11.75), p = g.attributes.position, wob = (a, b) => Math.sin(a * 2.1 + b * 1.3) * .5 + Math.sin(a * 4.7 - b * 3.1 + 1.7) * .28 + Math.sin(a * 1.1 + b * 6.3) * .22;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.abs(z - 11.75), in_ = 14.2 - x; const side = Math.exp(-Math.pow((d - 2.9) / 1.0, 2)) * .30 * Math.exp(-in_ / 1.1), path = .075 * Math.exp(-Math.pow(d / 2.6, 2)) * Math.exp(-Math.pow(in_ / 3.0, 2)); p.setY(i, side + path + wob(x, z) * .018 - .020 - .004 * in_ - (d > 4.6 ? .05 : 0)); }
    g.computeVertexNormals(); put(new THREE.Mesh(paint(g, [.62, .68, .80]), mat(sh.solidVert, sh.solidFrag, { transparent: true, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }, { SNOW: 1 }, { uShine: { value: 0 } })), 0); }

  const ball = (rx, ry, rz, x, y, z, c, d = 10) => paint(new THREE.SphereGeometry(1, d, Math.round(d * .7)).scale(rx, ry, rz).translate(x, y, z), c);
  // list: [x, y, z, heading, size]
  const inst = (g, list, shine, tint, defs = {}) => { const m = new THREE.InstancedMesh(g, mat(sh.solidVert, sh.solidFrag, {}, defs, { uShine: { value: shine } }), list.length); list.forEach((q, i) => { O.position.set(q[0], q[1], q[2]); O.rotation.set(0, q[3], 0); O.scale.setScalar(q[4]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); if (tint) { const c = new Float32Array(list.length * 3); tint.forEach((t, i) => c.set(t, i * 3)); m.instanceColor = new THREE.InstancedBufferAttribute(c, 3); } return put(m, 1); };
  const say = (n, ...a) => { try { window.XSOUND?.[n](...a); } catch {} };
  const food = await feast({ L, hi, r, put, solid, inst, paint, ball, light, holly, mat, sh, calm, say, T });
  greens(spray(3, .5, .22, BOUGH), boughs); greens(spray(2, .5, .1, FIR), twigs); greens(spray(1, .5, 0, HOLLY), holly); greens(spray(1, .5, 0, MISTLE), mist);
  { const g = new THREE.BufferGeometry(), n = lamp.length / 4; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aPos', new THREE.Float32BufferAttribute(lamp, 4)); g.setAttribute('aK', new THREE.Float32BufferAttribute(lampK, 4)); g.setAttribute('aR', new THREE.Float32BufferAttribute(Array.from({ length: n }, r), 1)); put(new THREE.Points(g, mat(sh.lampVert, sh.lampFrag, glow)), 0).renderOrder = 6; }

  // Golden owls: a still body, and a head that turns to look at whoever is near.
  // A negative red marks a feathered part; the shader draws the plumage on it: -1 body, -2 wing and tail, -3 head.
  const OUT = [[.001, -.030], [.040, -.022], [.076, .02], [.102, .08], [.112, .15], [.106, .21], [.088, .265], [.060, .295], [.001, .31]];
  const owl = (fine) => { const part = (g, k) => { g.computeVertexNormals(); return paint(g, [-k, 0, 0]); }, shape = (g, fn) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i))); return g; };
    const trunk = part(new THREE.LatheGeometry(new THREE.SplineCurve(OUT.map(q => new THREE.Vector2(...q))).getPoints(18), fine), 1);
    const wing = (s) => part(shape(new THREE.SphereGeometry(1, 14, 16).scale(.088, .165, .026), (x, y, z) => { const t = Math.max(0, (y + .165) / .33); return [(x - .006) * (.34 + .86 * Math.sqrt(t)) - (1 - t) * .060, y, z * (.5 + .7 * t) - s * (x > 0 ? x * x * 3.5 : 0)]; }).rotateX(s * .13).translate(-.004, .115, s * .100), 2);
    const tail = part(shape(new THREE.SphereGeometry(1, 10, 10).scale(.012, .105, .045), (x, y, z) => [x + y * .25, y, z * (1.1 - y * 3.5)]).translate(-.082, -.055, 0), 2);
    const head = part(shape(new THREE.SphereGeometry(1, fine, fine - 8).rotateZ(Math.PI / 2).scale(.092, .094, .110), (x, y, z) => { const s = z < 0 ? -1 : 1, q = Math.hypot((z - s * .040) / .060, (y + .004) / .070), brow = Math.max(0, 1 - Math.abs(z) / .018); return [x < .02 ? x : q < 1 ? x * .82 + .016 * q * q + .014 * brow : q < 1.25 ? x + .005 : x, y, z]; }), 3);
    const eye = (s) => [ball(.012, .0190, .0190, .073, .003, s * .038, [.012, .007, .004], 14), ball(.003, .0042, .0042, .0840, .011, s * .038 + .005, [2.6, 2.4, 2.1], 6)];
    const beak = paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[.076, .002, 0], [.093, -.010, 0], [.096, -.028, 0]].map(q => new THREE.Vector3(...q))), 5, .0080, 7), [.42, .35, .20]), hook = paint(new THREE.ConeGeometry(.0080, .018, 7).rotateX(Math.PI).translate(.0955, -.035, 0), [.12, .09, .06]);
    return [mergeGeometries([trunk, wing(1), wing(-1), tail, ...[-1, 1].flatMap(s => [part(new THREE.SphereGeometry(1, 8, 6).scale(.026, .030, .024).translate(.042, -.010, s * .036), 1), ...[-1, 0, 1].map(k => ball(.017, .006, .0045, .066, -.036, s * .036 + k * .012, [.16, .11, .06], 6))])]), mergeGeometries([head, ...eye(1), ...eye(-1), beak, hook])]; };
  const [body, head] = owl(hi ? 40 : 32), NECK = .352;
  const gold = mat(sh.solidVert, sh.solidFrag, {}, { OWL: 1 }, { uShine: { value: .12 } }), bodies = new THREE.InstancedMesh(body.scale(.92, 1, .90), gold, owlAt.length), heads = new THREE.InstancedMesh(head.scale(1.10, 1.10, 1.10), gold, owlAt.length), turnTo = owlAt.map(() => 0);
  // They bend towards the floor, the more the higher they sit: from below an upright owl is all breast and no face.
  const seat = (m, i, dy, ry) => { const o = owlAt[i], bend = Math.min(.62, .16 + Math.max(0, o[1] - 2) * .085), out = Math.sin(bend) * dy * o[4]; O.position.set(o[0] + Math.cos(o[3]) * out, o[1] + Math.cos(bend) * dy * o[4], o[2] + Math.sin(o[3]) * out); O.rotation.set(0, -o[3] + ry, -bend * (dy ? 1.25 : 1)); O.scale.setScalar(o[4]); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
  owlAt.forEach((o, i) => { seat(bodies, i, 0, 0); seat(heads, i, NECK, 0); }); put(bodies, 1); put(heads, 1);

  // One very small grey owl, far too pleased with themselves, on top of the newel post.
  const [b2, h2] = owl(24);
  const pig = mergeGeometries([b2, h2.translate(.004, .335, 0), paint(new THREE.CylinderGeometry(.018, .018, .16, 9).rotateX(1.57).translate(.075, .004, 0), [.62, .53, .36])]).scale(.40, .36, .40), PIG = [E.footX + .22, 2.035, E.stairZ + .12], pigGo = put(new THREE.Mesh(pig, mat(sh.solidVert, sh.solidFrag, {}, { OWL: 2 }, { uShine: { value: 0 } })), 1); pigGo.position.set(...PIG); pigGo.scale.setScalar(1.35);
  let hoot = 6, twit = 3;

  return {
    hits: (x, z, R) => { for (const t of trees) if (Math.hypot(x - t[0], z - t[1]) < TUB + R) return true; return false; },
    tap: (nx, ny, cam) => food.tap(nx, ny, cam),
    food,
    step(time, dt, me, G) {
      uAjar.value = G.front?.userData.d || 0; // the castle writes there how far it has swung the two front leaves
      // By morning a ceiling that snows is pearl grey, not blue. Dusk keeps its colours: there the horizon is redder than blue. HX.day writes these afresh every frame.
      const hz = G.uDayH.value, m = G.uDayK.value * smooth(.6, 1.2, hz.z / Math.max(hz.x, .001)) * smooth(.24, .36, G.uCloud.value);
      if (m > 0) { G.uDayZ.value.lerp(PEARL[0], m); hz.lerp(PEARL[1], m); G.uDayCl.value.lerp(PEARL[2], m); G.uDaySC.value.multiplyScalar(1 - .92 * m); }
      food.step(time, dt, me, reduced);
      if (me.z > 2) { const d = Math.hypot(me.x - PIG[0], me.z - PIG[2]); if (d > 14) return; const k = reduced ? 0 : 1, b = time * 1.9, hop = Math.sin(Math.floor(b) * 7.3) > -.2 ? Math.max(0, Math.sin(b % 1 * Math.PI)) * .05 : 0; pigGo.position.y = PIG[1] + hop * k; pigGo.rotation.y = -Math.atan2(me.z - PIG[2], me.x - PIG[0]) + k * Math.sin(Math.floor(b * .5) * 4.1) * .5; pigGo.updateMatrix(); if (d < 7 && (twit -= dt) < 0) { twit = 5 + Math.random() * 8; say('twitter', ['hall', ...PIG]); } return; }
      if ((hoot -= dt) < 0) { hoot = 9 + Math.random() * 12; const n = owlAt.find(o => Math.hypot(me.x - o[0], me.z - o[2]) < 16); if (n) say('owl', ['hall', n[0], n[1], n[2]]); }
      owlAt.forEach((o, i) => { const near = Math.hypot(me.x - o[0], me.z - o[2]) < 14, w = near ? Math.atan2(-(me.z - o[2]), me.x - o[0]) + o[3] : Math.sin(Math.floor(time * .23 + i * 2.7) * 12.9 + i) * 1.3, a = Math.atan2(Math.sin(w), Math.cos(w)); turnTo[i] += (Math.max(-2.2, Math.min(2.2, a)) - turnTo[i]) * (1 - Math.exp(-dt * (near ? 5 : 3))); seat(heads, i, NECK, turnTo[i]); });
      heads.instanceMatrix.needsUpdate = true;
    } };
}
