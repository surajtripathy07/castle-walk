// Christmas in the three houses the castle builds itself, and round the four houses' doors. The books describe no decoration in any of these rooms, so each has one quiet thing in its own taste.
import { Kit, TONE, K as KIND } from './xkit.js'; import { doorShape } from './world.js'; import { hash } from './build.js';
const TAU = Math.PI * 2, { red, gold, silver, green, blue, white, copper } = TONE, BROWN = [.34, .21, .11], INK = [.05, .05, .055], YELLOW = [.62, .40, .05], NIGHT = [.03, .06, .20];
const later = (P, f) => (P.xo ||= []).push({ k: 'house', f });
const parcels = (K, T, list) => { for (const [x, z, size, yaw, paper, band, pat = 0, h = 0] of list) K.present(T(x, z, h), size, yaw, paper, band, pat); };
// ---------- Slytherin: the mantel in thin fir and silver, and costly paper beside the chairs set apart ----------
export const slytherinXmas = (P, q, y, cx, f) => later(P, (K) => {
  const at = (a, v, d) => f.at(cx + a * 1.24, v * 1.06, d), n = f.face, hook = [-2.36, -.79, .79, 2.36], lip = Array.from({ length: 37 }, (_, i) => at(-2.36 + i / 36 * 4.72, 2.16 - .36 * Math.sin((i % 12) / 12 * Math.PI) ** .8, -1.00));
  K.garland([at(-2.40, 1.18, -.94), at(-2.41, 1.6, -.97), ...lip, at(2.41, 1.6, -.97), at(2.40, 1.18, -.94)], { n, thick: 1.5, per: 104, holly: .7, cones: .6, baubles: 2.2, balls: [silver], tinsel: silver }); K.tinsel(lip.map((p, i) => [p[0], p[1] + .05 * Math.sin(i * 1.3), p[2] + n[2] * .05]), silver, .07);
  for (const a of hook) K.bunch(at(a, 2.15, -1.04), n, Math.abs(a) > 1 ? 1 : .8, { bow: silver, holly: 1, cones: 0 });
  const [a, b] = q.pair, T = (x, z, h) => [x, y + h, z], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
  parcels(K, T, [[mx + .10, mz - .62, [.44, .20, .32], .35, green, silver], [mx + .06, mz - .60, [.25, .13, .20], .9, INK, silver, 0, .20], [mx + .52, mz - .48, [.17, .30, .17], .15, silver, green], [mx - .36, mz - .50, [.30, .07, .22], -.4, INK, green]]);
  // A paper crown out of a cracker, for the skull on the long table.
  const t = q.tables[1], c = [t.x - .02, y + .78 + .245, t.z], g = K.g, st = g.p.length / 3, N = 28, col = [.05, .30, .13, 1];
  for (let i = 0; i <= N; i++) { const s = i / N * TAU, u = [Math.cos(s), 0, Math.sin(s)], top = .040 + (i % 4 === 2 ? .045 : i % 4 === 0 ? 0 : .022); for (const h of [0, top]) { g.p.push(c[0] + u[0] * .098, c[1] + h, c[2] + u[2] * .098); g.n.push(...u); g.k.push(KIND.CLOTH); g.c.push(...col); g.u.push(i / 8, h * 6); } }
  for (let i = 0; i < N; i++) { const k = st + i * 2; g.i.push(k, k + 1, k + 3, k, k + 3, k + 2, k, k + 3, k + 1, k, k + 2, k + 3); }
});
// ---------- Hufflepuff: a kissing ring of greenery and candles under the boss, the hearth beam, brown paper and pies ----------
export const hufflepuffXmas = (P, q, at, f) => later(P, (K) => {
  const n = f.face, r = .70, h = 2.40, ring = Array.from({ length: 33 }, (_, i) => at(Math.cos(i / 32 * TAU) * r, Math.sin(i / 32 * TAU) * r, h));
  K.garland(ring, { thick: .95, per: 88, holly: 2.6, cones: 1.2, ivy: .6, off: 0, shade: 0 });
  for (let i = 0; i < 4; i++) { const a = (i + .5) / 4 * TAU; K.ribbon([at(Math.cos(a) * r, Math.sin(a) * r, h), at(Math.cos(a) * .06, Math.sin(a) * .06, 3.04)], [0, 1, 0], .030, YELLOW); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.candle(at(Math.cos(a) * r, Math.sin(a) * r, h + .045), 1.1); }
  K.garland(Array.from({ length: 21 }, (_, i) => f.at(-1.42 + i / 20 * 2.84, 2.36 - .05 * Math.sin(i / 20 * Math.PI * 3) ** 2, -1.06)), { n, thick: .85, per: 80, holly: 2, cones: 2.2 });
  const c = q.chairs[3], t = q.tables[0]; parcels(K, at, [[c.x + .55, c.z - .55, [.36, .17, .28], .3, BROWN, red, 4], [c.x + .52, c.z - .52, [.24, .12, .20], .9, YELLOW, INK, 0, .17], [c.x + .95, c.z - .42, [.20, .24, .20], -.3, BROWN, red, 4], [c.x + .20, c.z - .86, [.30, .08, .24], .1, INK, YELLOW]]);
  const g = K.g; for (let j = 0; j < 7; j++) { const a = j / 6 * TAU, d = j === 6 ? 0 : .096, p = at(t.x + .47 + Math.cos(a) * d, t.z - .04 + Math.sin(a) * d, (t.h || .74) + .012 + (j === 6 ? .03 : 0)); for (const [R, y0, y1, col] of [[.043, 0, .024, [.50, .26, .075, 1]], [.030, .024, .031, [.60, .36, .13, 1]]]) { const st = g.p.length / 3; for (let i = 0; i <= 10; i++) { const s = i / 10 * TAU; for (const [k, v, ny] of [[.8, y0, 0], [1, y1, .4]]) { g.p.push(p[0] + Math.cos(s) * R * k, p[1] + v, p[2] + Math.sin(s) * R * k); g.n.push(Math.cos(s), ny, Math.sin(s)); g.k.push(KIND.CLOTH); g.c.push(...col); g.u.push(i, v); } } const m = g.p.length / 3; g.p.push(p[0], p[1] + y1 + .004, p[2]); g.n.push(0, 1, 0); g.k.push(KIND.CLOTH); g.c.push(...col); g.u.push(0, 0); for (let i = 0; i < 10; i++) { const k = st + i * 2; g.i.push(k, k + 1, k + 3, k, k + 3, k + 2, k + 1, m, k + 3); } } }
});
// ---------- Ravenclaw: folded paper stars let down on threads from the painted ones ----------
export const ravenclawXmas = (P, A, R) => later(P, (K) => {
  const g = K.g, paper = (c, s, yaw, tilt, col) => { const X = [Math.cos(yaw), 0, Math.sin(yaw)], Z = [-X[2], 0, X[0]], pt = (a, r, d) => { const u = Math.cos(a) * r, v = Math.sin(a) * r; return [c[0] + X[0] * u + Z[0] * d, c[1] + v, c[2] + X[2] * u + Z[2] * d]; };
    for (const e of [1, -1]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + tilt, b = a + TAU / 16, long = (j) => j % 2 ? .30 * s : (j % 4 ? .68 * s : s), p = [pt(a, long(i), 0), pt(b, long(i + 1), 0), pt(0, 0, e * s * .20)], u = p[1].map((v, k) => v - p[0][k]), w = p[2].map((v, k) => v - p[0][k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n) * (n[0] * Z[0] + n[2] * Z[2] > 0 ? e : -e), st = g.p.length / 3; for (const v of p) { g.p.push(...v); g.n.push(...n.map(x => x / l)); g.k.push(KIND.CLOTH); g.c.push(...col, 1); g.u.push(0, 0); } g.i.push(st, st + 1, st + 2, st, st + 2, st + 1); } };
  for (let i = 0; i < 28; i++) { const a = i * 2.39996, r = 1.0 + 5.6 * Math.sqrt((i + .5) / 28), h = 2.7 + 2.3 * hash('xqh' + i), s = .15 + .17 * hash('xqs' + i) ** 1.6, x = Math.cos(a) * r, z = Math.sin(a) * r, top = 4.9 + 4.5 * Math.sqrt(1 - (r / R) ** 2); K.tube([A(x, z, top), A(x, z, h + s)], .0022, KIND.CLOTH, [.50, .54, .62, 1], 3); paper(A(x, z, h), s, hash('xqy' + i) * TAU, TAU / 4, i % 7 === 4 ? [.36, .48, .78] : [.92, .90, .84]); }
  parcels(K, A, [[-.92, R - 1.75, [.32, .055, .24], .2, NIGHT, silver], [-.90, R - 1.74, [.25, .050, .19], .5, BROWN, blue, 4, .055], [-.91, R - 1.73, [.21, .040, .15], .05, silver, blue, 0, .105], [.88, R - 1.80, [.30, .07, .23], -.35, BROWN, blue, 4], [.90, R - 1.78, [.22, .045, .17], .1, NIGHT, copper, 0, .07]]);
});
// ---------- The doors. Slytherin's is a bare wall that keeps its secret, so it is left bare ----------
const round = (o, wall, n, k = 0) => { const s = n > 0 ? 1 : -1; return doorShape(o.w + .36 + k, o.h + .20 + k / 2, o.shape).filter(p => p[1] > .75).sort((a, b) => Math.atan2(b[1] - .7, b[0]) - Math.atan2(a[1] - .7, a[0])).map(([a, v]) => [o.at[0] + a, o.at[1] + v, wall + s * .05]); };
const DOORS = {
  fat_lady_corridor: (W, K) => { const o = W.links.get('k138').o, [x, y] = o.at, z = -103.65, n = [0, 0, 1], p = (a, v, d = .07) => [x + a, y + v, z + d];
    const line = [p(-1.50, 1.7), p(-1.52, 2.6), p(-1.50, 3.5), p(-1.42, 3.98, .10), ...Kit.hang(p(-1.42, 3.98, .10), p(0, 4.12, .12), .20, 8).slice(1), ...Kit.hang(p(0, 4.12, .12), p(1.42, 3.98, .10), .20, 8).slice(1), p(1.50, 3.5), p(1.52, 2.6), p(1.50, 1.7)];
    K.tinsel(line, gold, .075); K.tinsel(line.map((q, i) => [q[0], q[1] + .05 * Math.sin(i * 1.9), q[2] + .02]), red, .05); for (const [a, v] of [[-1.44, 4.0], [0, 4.14], [1.44, 4.0]]) K.bunch(p(a, v, .10), n, .95, { bow: gold, holly: 3, cones: 1 });
    // Boxes of chocolates, for a lady who has had company.
    const T = (a, d, h) => p(a, h, d); for (const [a, d, s, yaw, c, b, h] of [[1.50, .20, [.30, .055, .22], .25, [.42, .03, .10], gold, 0], [1.49, .20, [.27, .05, .20], -.1, [.30, .05, .28], gold, .055], [1.52, .55, [.24, .05, .24], .5, gold, red, 0]]) K.present(T(a, d, h), s, yaw, c, b, 0); },
  basement_turn: (W, K) => { const o = W.links.get('k30').o; K.garland(round(o, -42.3, 1), { n: [0, 0, 1], thick: .95, per: 80, holly: 1.6, cones: 1.6, ivy: .5, ribbon: YELLOW }); },
  raven_stair: (W, K) => { const o = W.links.get('k164').o; K.garland(round(o, 11.3, -1), { n: [0, 0, -1], thick: .7, per: 74, holly: .8, cones: .3, ribbon: blue, tinsel: silver }); },
};
export const doorsOf = (W, P) => P.cells.filter(c => DOORS[c.id]).map(c => ({ k: 'house', f: (K) => DOORS[c.id](W, K) }));
// A streamer strung this near her frame hangs across her face for anyone standing at the password.
export const hidesLady = (c, p) => c.id === 'fat_lady_corridor' && p[2] < -99;
