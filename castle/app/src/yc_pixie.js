// How the loose pixie sits and flies: plain sums, no drawing, so that tools/yc_clay.mjs and tools/yc_pixpath.mjs can try them without a browser.
import { mix, cl, ease } from './yc_kit.js'; import { hash } from './build.js'; import { PIXIE } from './yc_beasts.js';
export const K = 1.4;
const add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], lerp = (a, b, k) => a.map((v, i) => mix(v, b[i], k)), step = (x, a, b) => ease((x - a) / (b - a));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), side = (yaw, x, z) => [x * Math.cos(yaw) + z * Math.sin(yaw), 0, -x * Math.sin(yaw) + z * Math.cos(yaw)];
// yaw, then lean toward +z, then roll: the columns of the turned axes
const frame = (yaw, lean, roll = 0) => { const s = Math.sin(yaw), c = Math.cos(yaw), S = Math.sin(lean), C = Math.cos(lean), a = Math.cos(roll), b = Math.sin(roll), X = [c, 0, -s], Y = [s * S, C, c * S], Z = [s * C, -S, c * C]; return [add(X.map(v => v * a), Y, b), add(Y.map(v => v * a), X, -b), Z]; }, on = (F, v) => [0, 1, 2].map(i => F[0][i] * v[0] + F[1][i] * v[1] + F[2][i] * v[2]);
// a bone from its joint `a` toward `b`, its front kept toward `f`
const along = (a, b, f) => { const Y = unit(sub(a, b)), X = unit(cross(Y, f)); return [X, Y, cross(X, Y)]; };
// two bones l1 and l2 from `a` reaching for `b`, bent toward `pole`; too far, and the hand or foot comes along
const reach = (a, b, l1, l2, pole) => { let d = sub(b, a), l = len(d); const m = cl(l, Math.abs(l1 - l2) * 1.02, (l1 + l2) * .995); d = unit(d); b = add(a, d, m); const x = (m * m + l1 * l1 - l2 * l2) / (2 * m), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)); return [add(add(a, d, x), unit(add(pole, d, -dot(pole, d))), h), b]; };

// Where it sits: the point under its feet, which way the feet point (and whether they may point the other way), and the way it leaves.
export const perches = (q) => { const w = q.wheel, rim = (a, out) => ({ p: [w[0] + Math.cos(a) * .95, w[1] + Math.cos(a) * .95 * .13 + .034, w[2] + Math.sin(a) * .95], f: Math.atan2(Math.cos(a), Math.sin(a)), both: 1, out: out || [Math.cos(a) * 1.25, .42, Math.sin(a) * 1.25], wide: .016 }), c = q.cage, s = Math.sin(.25), k = Math.cos(.25);
  return [rim(2.02, [-2.6, .42, 1.1]), { p: [c[0] + s * .062, c[1] + .4155, c[2] + k * .062], f: .25, both: 1, out: [-1.1, .9, 1.0], wide: .0190 }, { p: [q.I[0] + .368, q.y + 2.055, q.shelf[1] + .6], f: Math.PI / 2, both: 0, out: [.95, .45, .1], wide: .021 }, rim(3.28)]; };
export const along3 = (A, B, e) => { const a = A.p, b = B.p, c = add(a, A.out), d = add(b, B.out), u = 1 - e; return [0, 1, 2].map(i => u * u * u * a[i] + 3 * u * u * e * c[i] + 3 * u * e * e * d[i] + e * e * e * b[i]); };
export const lasts = (A, B) => 1.0 + .19 * span(A, B);
export const span = (A, B) => { let l = 0, p = A.p; for (let i = 1; i <= 12; i++) { const q = along3(A, B, i / 12); l += len(sub(q, p)); p = q; } return l; };

const OFF = .15; // seconds of crouching before it pushes off
// `k` runs from 0 (about to leave A) to 1 (settled on B); `eye` is where the visitor's eyes are. Returns { part: [place, axes] } and leaves in T.show which lids and mouth are worn.
export function pose(A, B, k, T, eye, dt) {
  const t = T.t, tic = Math.floor(t * .7), q0 = ease(cl((t * .7 - tic) * 6)), face = (n, w) => (mix(hash(n + (tic - 1)), hash(n + tic), q0) * 2 - 1) * w, dart = (n, rate, w) => { const u = t * rate, i = Math.floor(u); return (mix(hash(n + (i - 1)), hash(n + i), ease(cl((u - i) / rate / .11))) * 2 - 1) * w; };
  if (T.A !== A || T.B !== B) { T.A = A; T.B = B; T.s = lasts(A, B); } const s0 = k * T.s, gone = k < .5, cock = gone ? step(s0, 0, .11) : 0;
  // Off the perch at full speed: only the few hundredths in which the legs stretch are spent gathering it.
  const x0 = cl((k - OFF / T.s) / (.94 - OFF / T.s)), x = x0 * x0 * 1.045 / (x0 + .045), e = 1.5 * x * (1 - x) ** 2 + x * x * (3 - 2 * x), down = 1 - step(k, .84, .95), air = step(s0, OFF, OFF + .13) * down, P = k < .5 ? A : B, z = Math.sin(e * Math.PI), at = along3(A, B, e), ahead = sub(along3(A, B, Math.min(1, e + .03)), along3(A, B, Math.max(0, e - .03))), dive = Math.atan2(ahead[1], Math.hypot(ahead[0], ahead[2]));
  for (let i = 0; i < 3; i++) at[i] += air * z * .07 * Math.sin(t * [9, 13, 11][i] + i);
  // The straight way often leads through the visitor's face: it is pushed over and round the head instead.
  { const o = add(sub(at, eye), [0, .3, 0]), m = step(s0, OFF, OFF + .30) * down * Math.max(0, 1 - len(o) / 1.1) * .9; unit(o).forEach((v, i) => { at[i] += v * m; }); }
  const see = Math.atan2(eye[0] - at[0], eye[2] - at[2]), go = Math.atan2(ahead[0], ahead[2]);
  if (T.F === undefined || k >= .5 && T.P !== P) { T.F = P.f + (P.both && Math.abs(wrap(see - P.f)) > 1.6 ? Math.PI : 0); T.f = T.F; T.P = P; T.hop = 1; }
  if (P.both && air < .01 && k >= 1 && Math.abs(wrap(see - T.F)) > 1.95) { T.F += Math.PI; T.hop = 0; }
  if (T.hop < 1) T.hop = Math.min(1, T.hop + dt / .28); T.f += wrap(T.F - T.f) * (T.hop < 1 ? ease(T.hop) : 1);
  const jump = Math.sin(T.hop * Math.PI) * .035, sit = T.f + cl(wrap(see - T.f) * .55, -.6, .6), want = air > .15 || gone ? go : sit; T.yaw = T.yaw === undefined ? want : T.yaw + wrap(want - T.yaw) * Math.min(1, dt * (gone ? 18 : 11)); const turn = wrap(want - T.yaw);
  // Crouched it breathes and shifts its weight; it sinks before it leaps, and lands a little too deep.
  const laugh = T.mouth === 2 && !gone ? Math.sin(t * 34) : 0, sink = (gone ? step(s0, 0, .12) * (1 - step(s0, OFF, OFF + .06)) : 0) + step(k, .90, .95) * (1 - step(k, .95, 1)), sway = (1 - air) * Math.sin(t * .8) * .0035, hipH = mix(.0215 + .0014 * Math.sin(t * 2.6) + .0007 * laugh - .0095 * sink, .062, air), hipZ = mix(-.0110 - .004 * sink, 0, air);
  const lean = mix(.52 + .05 * Math.sin(t * .9) + dart('le', .9, .06) + .34 * sink, cl(1.25 - dive * .8, .45, 1.9), air), F = frame(T.yaw, lean, air * cl(-turn * 1.2, -.6, .6)), root = add(at, [0, (jump + .0098 * K), 0]), hip = add(add(root, side(T.f, sway, hipZ), K), [0, hipH * K, 0]), body = add(hip, on(F, [0, -.022, 0]), -K), R = {};
  const J = (v) => add(body, on(F, v), K); R.pixie = [body, F];
  { const n = J(PIXIE.neck), y = T.yaw + cl(wrap(see - T.yaw), -1.2, 1.2) * (1 - Math.max(air * .85, cock * .6)), dip = Math.atan2(n[1] - eye[1], Math.hypot(eye[0] - n[0], eye[2] - n[2])); T.y = T.y === undefined ? y : T.y + wrap(y - T.y) * Math.min(1, dt * (gone ? 14 : 7)); R.ph = [n, frame(T.y + face('fy', .22) + dart('dy', 1.9, .32) * (1 - air), mix(cl(dip, -.3, .95), lean * .45, air) + face('fx', .12) + dart('dx', 1.55, .13) + .035 * laugh, (face('fz', .38) + dart('dz', 1.2, .20)) * (1 - air))];
    // It cackles as it goes. A blink every second or three, sometimes two together; the grin comes between the other two mouths.
    const m = Math.floor(t * .85), h = hash('mo' + m), next = k < 1 ? k < .7 ? 2 : 1 : h < .34 ? 0 : h < .70 ? 1 : 2; if (T.mouth === undefined) T.mouth = 1; if (next !== T.mouth) { T.shift = (T.shift || 0) + dt; if (Math.abs(next - T.mouth) < 2) { T.mouth = next; T.shift = 0; } else if (T.shift > .02) { T.mouth = 1; T.shift = -.04; } }
    const w = t / 1.7, b = Math.floor(w), u = (w - b) * 1.7 - 1.2 * hash('bk' + b), shut = u > 0 && u < .12 || hash('bl' + b) > .6 && u > .24 && u < .35; T.show = { pl: shut, m0: T.mouth === 0, m1: T.mouth === 1, m2: T.mouth === 2 }; for (const v of ['pl', 'm0', 'm1', 'm2']) R[v] = R.ph; }
  for (const s of [-1, 1]) { const S = s < 0 ? 'l' : 'r', [lx, ly, lz] = PIXIE.leg, [ax, ay, az] = PIXIE.arm, h = J([s * lx, ly, lz]), kick = Math.sin(t * 15 + s * 1.5) * (gone ? 1.6 : 1), fr = side(T.f, 0, 1), stand = add(add(gone ? A.p : at, [0, (.0098 + .0004) * K + jump, 0]), side(T.f, s * P.wide, 0), K), trail = J([s * .009, ly - .058, -.020 + .012 * kick]);
    const [kn, an] = reach(h, lerp(stand, trail, gone ? step(s0, OFF + .05, OFF + .17) : air), PIXIE.thigh * K, PIXIE.shin * K, add(add(side(T.f, s * mix(.80, .2, air), 1), [0, .55, 0]), F[2], air)); R['t' + S] = [h, along(h, kn, F[2])]; R['s' + S] = [kn, along(kn, an, F[2])]; const tf = air > .5 ? along([0, 0, 0], unit(add(on(F, [0, -.55, 0]), F[2], .35)), on(F, [0, -1, .2])) : null; const flat = [side(T.f, 1, 0), [0, 1, 0], fr]; R['f' + S] = [an, tf || flat];
    // The left hand rests on the knee; the right one has remarks to make. Before a leap both are thrown up, and from the push on they beat, hard at first; there are no wings to do it.
    const a = J([s * ax, ay, az]), rude = add(a, add(add(side(T.y, s * (.022 + face('ra' + s, .014) + dart('rw' + s, 2.3, .005)), .030 + face('rb' + s, .012)), [0, .012 + face('rc' + s, .024) + dart('rv' + s, 2.7, .006), 0]), side(T.y, .005 * Math.sin(t * 16) * (hash('rd' + tic) > .45), 0)), K), rest = add(add(kn, F[2], .008 * K), [0, .010 * K, 0]), cocked = J([s * .042, .050, -.016]), busy = (n) => +(hash('re' + s + n) > (s > 0 ? .30 : .68)), wing = gone ? mix(1, .45, step(s0, OFF + .5, OFF + 1)) : .45 * down, beat = (.5 + .5 * Math.cos((s0 - OFF) * 34 + s * .25)) * wing, back = J(lerp([s * .032, -.018, -.016], [s * .046, .052, .010], beat));
    const [el, wr] = reach(a, lerp(lerp(lerp(rest, rude, mix(busy(tic - 1), busy(tic), q0)), cocked, cock), back, gone ? step(s0, OFF, OFF + .05) : air), PIXIE.upper * K, PIXIE.fore * K, add(side(T.yaw, s * 1.0, -.5), [0, -.35, 0])); R['u' + S] = [a, along(a, el, F[2])]; R['h' + S] = [el, along(el, wr, side(T.y, 0, 1))]; }
  return R;
}
