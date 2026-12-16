// The kitchen's workers: small and thin, in a tea towel or an old pillowcase tied on like a toga. They stand on stools along
// the tables, high enough to work at them, off the walking lanes, so nobody has to step round them; none of them moves.
import { M, hash } from './build.js'; import { puff } from './tearoom.js'; import { set } from './kitchens.js';
export const STOOL = .40;
const SKINS = [[.42, .41, .35], [.45, .41, .36], [.38, .39, .35], [.47, .44, .38]], CLOTHS = [[.66, .63, .56], [.58, .55, .49], [.62, .62, .60], [.55, .50, .44], [.60, .58, .52]], STRIPES = [[.42, .18, .15], [.20, .26, .38], [.45, .40, .25]];
const EYE = [.64, .63, .55], IRIS = [.24, .21, .14];
const add = (a, b) => a.map((v, i) => v + b[i]), sc = (a, k) => a.map(v => v * k), norm = (a) => sc(a, 1 / Math.hypot(...a)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const limb = (g, p, q, w, t, col, m = M.PLAIN, sg = [7, 5]) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], l = Math.hypot(...d); puff(g, sc(add(p, q), .5), [w, l / 2, t], Math.atan2(d[0], d[2]), 1, m, col, sg, Math.atan2(Math.hypot(d[0], d[2]), d[1])); };
// A bat's ear: a broad base on the side of the skull, tapering to a point, swept back and down, a little cupped, with a
// thin rim so it has an edge and not a blade. Both faces are built, the inner one darker.
function ear(g, base, e, len, droop, col) { const out = norm([-.75, -droop, e * .6]), v = norm(add([0, 1, 0], sc(out, -dot([0, 1, 0], out)))), n = sc(norm(cross(out, v)), e), L = len;
  const rim = [[0, .065], [.05, .085], [.12, .08], [.2, .055], [.27, .02], [.31, -.015], [.25, -.035], [.17, -.05], [.09, -.06], [0, -.05]].map(([u, w]) => [u * L / .31, w * (.6 + L)]), cup = (u, w) => .022 * Math.sin(Math.PI * Math.min(1, u / L)) * (1 - Math.abs(w) * 6);
  const P = (u, w, s) => add(add(add(base, sc(out, u)), sc(v, w)), sc(n, cup(u, w) + s * .006));
  for (const s of [1, -1]) { const c = s > 0 ? col.map(x => x * .78) : col, nn = sc(n, s), mid = g.v(P(L * .38, 0, s), nn, [0, 0], M.PLAIN, c), r = rim.map(([u, w]) => g.v(P(u, w, s), nn, [u, w], M.PLAIN, c)); for (let i = 0; i < r.length - 1; i++) s > 0 ? g.tri(mid, r[i], r[i + 1]) : g.tri(mid, r[i + 1], r[i]); }
  for (let i = 1; i < rim.length - 2; i++) limb(g, P(...rim[i], 0), P(...rim[i + 1], 0), .008, .008, col.map(x => x * .9)); }
// A head with a skull, a brow, a long drooping nose and a narrow jaw, built facing +x round H.
function head(g, H, r, sk) { const dk = sk.map(v => v * .8);
  puff(g, add(H, [-.025, .025, 0]), [.10, .09, .08], 0, 1, M.PLAIN, sk, [16, 11]);
  puff(g, add(H, [.04, .036, 0]), [.035, .018, .06], 0, 1, M.PLAIN, sk, [12, 7]);
  puff(g, add(H, [.045, -.025, 0]), [.05, .06, .05], 0, 1, M.PLAIN, sk, [14, 9]);
  puff(g, add(H, [.05, -.08, 0]), [.036, .03, .028], 0, 1, M.PLAIN, sk, [12, 7]);
  for (const e of [-1, 1]) puff(g, add(H, [.03, -.045, e * .043]), [.03, .035, .016], 0, 1, M.PLAIN, sk.map(v => v * .93), [10, 6]);
  const nl = .07 + .04 * r('n'), tip = add(H, [.085 + nl, -.035 - nl * .3, 0]); limb(g, add(H, [.085, .02, 0]), tip, .016, .014, sk, M.PLAIN, [10, 6]); puff(g, tip, [.015, .014, .014], 0, 1, M.PLAIN, sk, [10, 6]);
  for (const e of [-1, 1]) { const ey = add(H, [.082, .008, e * .036]); puff(g, ey, [.015, .014, .017], 0, 1, M.PLAIN, EYE, [10, 7]); puff(g, add(ey, [.011, -.001, 0]), [.005, .0065, .0065], 0, 1, M.PLAIN, IRIS, [8, 5]); puff(g, add(ey, [.003, .01, 0]), [.019, .009, .021], 0, 1, M.PLAIN, sk.map(v => v * .85), [10, 6]); puff(g, add(ey, [.004, -.015, 0]), [.014, .005, .018], 0, 1, M.PLAIN, sk.map(v => v * .85), [8, 5]); }
  puff(g, add(H, [.094, -.066, 0]), [.006, .004, .026], 0, 1, M.PLAIN, sk.map(v => v * .5), [5, 3]); }
// Built facing +x, feet at the origin, then scaled to its own height. pose: 0 hands on the table, 1 still with hands together, 2 a dish held up.
function elf(g, pose, id, k) { const r = (s) => hash(id + s), a0 = g.p.length, sk = SKINS[Math.floor(r('s') * 4)].map(v => v * (.92 + .16 * r('t'))), cl = CLOTHS[Math.floor(r('c') * 5)].map(v => v * (.82 + .2 * r('d')));
  for (const e of [-1, 1]) { puff(g, [.045, .016, e * .06], [.075, .016, .03], 0, 1, M.PLAIN, sk, [6, 3]); limb(g, [0, .03, e * .055], [.01, .17, e * .055], .02, .02, sk); puff(g, [.012, .17, e * .055], [.026, .026, .026], 0, 1, M.PLAIN, sk, [5, 3]); limb(g, [.01, .17, e * .055], [0, .3, e * .05], .022, .022, sk); }
  // The cloth: a pillowcase with holes for the arms, or a tea towel knotted on one shoulder; longer or shorter, and on some a stripe near the hem.
  const hem = .2 + .1 * r('h'), w = .13 + .03 * r('f'), knot = r('k') < .5 ? -1 : 1, seg = r('p') < .5 ? 7 : 9; g.lathe([[0, .6], [.07, .605], [.1, .58], [w - .02, .5], [w, .36], [w + .02, hem + .03], [w + .015, hem], [0, hem]], seg, [0, 0, 0], M.CLOTH, cl); puff(g, [.0, .6, knot * .085], [.04, .03, .035], 0, 1, M.CLOTH, cl.map(v => v * .85), [5, 3]);
  if (r('b') < .4) g.lathe([[w + .013, hem + .04], [w + .014, hem + .07]], seg, [0, 0, 0], M.CLOTH, STRIPES[Math.floor(r('e') * 3)]);
  const bow = pose === 1 ? .12 : 0; limb(g, [0, .58, 0], [.02 + bow * .3, .67 - bow * .1, 0], .02, .02, sk); const H = [.03 + bow * .6, .76 - bow * .25, 0]; head(g, H, r, sk);
  const len = .22 + .06 * r('el'), droop = .2 + .35 * r('dr'); for (const e of [-1, 1]) ear(g, add(H, [-.02, .025, e * .07]), e, len, droop, sk);
  const hand = pose === 0 ? (e) => [.25, (TOP - STOOL + .02) / k, e * .13] : pose === 1 ? (e) => [.08, .4, e * .03] : (e) => [.2, .55, e * .1];
  for (const e of [-1, 1]) { const s = [0, .57, e * .11], h = hand(e), m = add(sc(add(s, h), .5), [-.03, -.04, e * .012]); limb(g, s, m, .016, .016, sk); limb(g, m, h, .014, .014, sk); puff(g, h, [.04, .012, .02], 0, 1, M.PLAIN, sk, [5, 3]); }
  if (pose === 2) g.lathe([[0, .565], [.15, .565], [.17, .59], [.16, .595], [0, .58]], 12, [.2, 0, 0], M.POLISH, [.80, .82, .85]);
  for (let i = a0; i < g.p.length; i++) g.p[i] *= k; }
const TOP = .8;
// On stools along both sides of every table, most stools taken, some left empty.
export function elves(g, K, y) { let n = 0; for (const [ti, t] of K.tables.entries()) for (const e of [-1, 1]) for (let x = t.x0 + 1.1 + ti * .35; x < t.x1 - .8; x += 2.45) { const id = ti + ':' + e + ':' + x.toFixed(2), h = hash('elf' + id); if (h < .38) continue; const pose = h < .72 ? 0 : h < .88 ? 1 : 2, k = .9 + .18 * hash('ez' + id), at = [x + (hash('ex' + id) - .5) * .3, y + STOOL, t.z + e * (K.hw + .17)];
    set(g, at, e * Math.PI / 2, 0, () => elf(g, pose, 'ek' + id, k)); n++; } return n; }
