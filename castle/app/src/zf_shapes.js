// Shapes for the rooms under the trapdoor, made by the builder thread (no three.js here).
import { M, hash } from './build.js'; import { tube, TAU, mix, cl, dim } from './c_kit.js';

export const card = (Mesh) => { const g = new Mesh(); g.quad([-1, 0, 0], [1, 0, 0], [1, 1, 0], [-1, 1, 0], M.PLAIN, [1, 1, 1], [0, 0, 1]); return g.done(); };
// The inside of a room as five plain faces, for light thrown on it by something that moves.
export const shellOf = (Mesh, [x0, x1, y0, y1, z0, z1], e = .02) => { const g = new Mesh(), a = x0 + e, b = x1 - e, c = z0 + e, d = z1 - e, y = y0 + e; const F = (p, n) => g.quad(...p, M.PLAIN, [1, 1, 1], n); /* the floor runs on into the doorways */ F([[a, y, c - .5], [b, y, c - .5], [b, y, d + .5], [a, y, d + .5]], [0, 1, 0]); F([[a, y, c], [b, y, c], [b, y1, c], [a, y1, c]], [0, 0, 1]); F([[a, y, d], [b, y, d], [b, y1, d], [a, y1, d]], [0, 0, -1]); F([[a, y, c], [a, y, d], [a, y1, d], [a, y1, c]], [1, 0, 0]); F([[b, y, c], [b, y, d], [b, y1, d], [b, y1, c]], [-1, 0, 0]); return g.done(); };

// ---------- one winged key ----------
// Metal has aU [0, 0]; a feather has aU [side, how far out along the wing], and its root line runs along x.
export const winged = (Mesh) => { const g = new Mesh(), S = [.86, .80, .66], part = (l, col) => g.lathe(l, 7, [0, 0, 0], M.BRASS, col), mark = (b, f) => { for (let i = b; i < g.p.length / 3; i++) { const u = f(i); g.u[i * 2] = u[0]; g.u[i * 2 + 1] = u[1]; } };
  part([[0, -.30], [.016, -.295], [.018, -.10], [.018, .02], [.030, .03], [.030, .05], [.019, .06], [.019, .085], [.027, .092], [.016, .11]], S);
  for (const [y, w] of [[-.285, .085], [-.235, .055], [-.195, .075]]) g.box(.012, .012 + w, y, y + .028, -.010, .010, M.BRASS, S);
  tube(g, Array.from({ length: 13 }, (_, i) => { const a = i / 12 * TAU; return [Math.sin(a) * (.062 + .012 * Math.cos(a * 2)), .165 - Math.cos(a) * .058, 0]; }), .013, M.BRASS, S, { n: 6 }); mark(0, () => [0, 0]);
  for (const e of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < (r ? 5 : 8); i++) { const n = r ? 5 : 8, k = i / (n - 1), b = g.p.length / 3, root = (r ? .02 : .03) + k * (r ? .10 : .17), len = r ? .085 : mix(.13, .21, Math.sin(k * 2.2)), a = mix(-1.45, r ? -.75 : -.12, k), w = r ? .024 : .026, c = [Math.cos(a), Math.sin(a)], col = [1, 1, 1].map(() => r ? 1 : .80 - .25 * (i % 2));
    for (let j = 0; j <= 3; j++) { const t = j / 3, ww = w * [.45, 1, .85, .08][j], x = root + c[0] * len * t, y = .055 + .030 * Math.sin(k * 3) + c[1] * len * t; for (const s of [-1, 1]) g.v([e * (x - c[1] * ww * s), y + c[0] * ww * s, r * .006 + .012 * t * t], [0, 0, 1], [0, 0], M.CLOTH, dim(col, 1 - .25 * t)); }
    for (let j = 0; j < 3; j++) { const q = b + j * 2; g.tri(q, q + 1, q + 3); g.tri(q, q + 3, q + 2); } mark(b, (v) => [e, Math.abs(g.p[v * 3])]); }
  return g.done(); };

// ---------- the seven bottles ----------
// aU [height of this point over the liquid's top, 1 for a cork]; glass is cut finely because its edges are what is seen.
export const rank = (BOTTLES, size, gap) => { let x = 0; const at = BOTTLES.map(([, , pr], i) => { const r = Math.max(...pr.map(p => p[0])) * size; x += (i ? gap : 0) + r; const c = x; x += r; return c; }); return at.map(c => c - x / 2); };
export const bottleGlass = (Mesh, BOTTLES, size = 1, xs = BOTTLES.map((_, i) => -1.14 + i * .38)) => { const g = new Mesh(); BOTTLES.forEach(([, col, pr], i) => { const at = [xs[i], 0, 0]; pr = pr.map(p => p.map(v => v * size)); const top = pr.at(-1)[1], nk = pr.at(-2)[0], level = top * (.42 + .22 * hash('lv' + i)), fine = [pr[0]]; for (let k = 1; k < pr.length; k++) for (let j = 1; j <= 4; j++) { const P = (q) => pr[cl(q, 0, pr.length - 1)], t = j / 4, cr = (a, b, c, d) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3); fine.push([Math.max(0, cr(P(k - 2)[0], P(k - 1)[0], P(k)[0], P(k + 1)[0])), mix(P(k - 1)[1], P(k)[1], t)]); }
    let b = g.p.length / 3; g.lathe(fine, 22, at, M.POLISH, col); for (let v = b; v < g.p.length / 3; v++) { g.u[v * 2] = g.p[v * 3 + 1] - level; g.u[v * 2 + 1] = 0; } b = g.p.length / 3; g.lathe([[nk * .82, top - .02], [nk * .9, top + .03], [0, top + .035]], 10, at, M.PLAIN, [.42, .29, .17]); for (let v = b; v < g.p.length / 3; v++) { g.u[v * 2] = 0; g.u[v * 2 + 1] = 1; } }); return g.done(); };
