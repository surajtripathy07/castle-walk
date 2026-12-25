// Tools for the Chamber's stonework: any surface given as a function of two numbers, scaled snakes, and skins that know where their own hollows are.
import { skin } from './sculpt.js'; import { TAU, mix, cl } from './c_kit.js';
export const SCALED = 29, HOARY = 30, DEEPFLOOR = 31;
// A material has five bits, all spent, so inside the bathroom's walls the shader reads two of them as china and looking-glass.
export const GLAZE = SCALED, OLDGLASS = HOARY;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a);
export const norm = (a) => { const l = len(a) || 1; return a.map(v => v / l); };
export const spline = (keys, t) => { let i = 1; while (i < keys.length - 1 && keys[i][0] < t) i++; const a = keys[i - 1], b = keys[i], k = cl((t - a[0]) / (b[0] - a[0]), 0, 1), s = k * k * (3 - 2 * k); return a.length === 2 ? mix(a[1], b[1], s) : a.slice(1).map((v, j) => mix(v, b[j + 1], s)); };

export function surf(g, nu, nv, at, m, col, { flip = false, wrap = false, uv = null, ao = null } = {}) {
  const P = [], id = [], q = (i, j) => P[j][wrap ? (i + nu) % nu : cl(i, 0, nu)];
  for (let j = 0; j <= nv; j++) { P.push([]); for (let i = 0; i <= nu; i++) P[j].push(at(i / nu, j / nv)); }
  for (let j = 0; j <= nv; j++) { id.push([]); for (let i = 0; i <= nu; i++) { const n = norm(cross(sub(q(i + 1, j), q(i - 1, j)), sub(P[Math.min(nv, j + 1)][i], P[Math.max(0, j - 1)][i]))), p = P[j][i]; id[j].push(g.v(p, flip ? n.map(v => -v) : n, uv ? uv(i / nu, j / nv) : [0, 0], m, typeof col === 'function' ? col(i / nu, j / nv, p) : col, ao ? ao(i / nu, j / nv) : 1)); } }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const [a, b, c, d] = [id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j + 1][i]]; if (flip) { g.tri(a, c, b); g.tri(a, d, c); } else { g.tri(a, b, c); g.tri(a, c, d); } }
}

// pts run from tail to head; the pattern's lengthwise count follows the girth, so scales keep their shape as the body thins.
export function snake(g, pts, r, { round = 16, scales = 20, col = [.40, .46, .41], hug = null, loose = 0 } = {}) {
  let u = null, along = 0; const N = pts.length, base = [];
  for (let i = 0; i < N; i++) { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(N - 1, i + 1)], t = norm(sub(c, a)); if (!u) u = norm(cross(Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], t)); else { const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = norm(u.map((v, k) => v - t[k] * d)); } const v = cross(t, u), q = r(i / (N - 1)); if (i) along += len(sub(pts[i], pts[i - 1])) * scales / (TAU * q) * .5;
    for (let k = 0; k <= round; k++) { const w = k / round * TAU, n = [0, 1, 2].map(j => u[j] * Math.cos(w) + v[j] * Math.sin(w)), shade = hug ? hug(pts[i], n) : 1; base.push(g.v([0, 1, 2].map(j => pts[i][j] + n[j] * q), n, [k / round * scales / 4, loose * 100 - (along % 256) / 4], SCALED, col, shade)); } }
  const w = round + 1; for (let i = 0; i < N - 1; i++) for (let k = 0; k < round; k++) { const a = base[i * w + k], b = base[i * w + k + 1], c = base[(i + 1) * w + k + 1], d = base[(i + 1) * w + k]; g.tri(a, b, c); g.tri(a, c, d); }
}

const cut = new Map();
// `key` keeps a figure that is set down many times from being carved many times.
export function hewnSkin(g, key, f, lo, hi, h, place, m, col, { reach = [.12, .35, .8], turnN = null, flip = false, uv = (q) => [q[0] + q[2], q[1]] } = {}) {
  if (!cut.has(key)) { const s = skin(f, lo, hi, h); s.ao = s.P.map((p, i) => { let a = 1; for (const d of reach) a *= mix(1, cl(f(p.map((v, k) => v + s.N[i][k] * d)) / d, 0, 1), .55); return a; }); cut.set(key, s); }
  const { P, N, T, ao } = cut.get(key), b = g.p.length / 3; P.forEach((p, i) => g.v(place(p), turnN ? turnN(N[i]) : N[i], uv(p), m, typeof col === 'function' ? col(p, N[i]) : col, ao[i])); for (const t of T) flip ? g.tri(b + t[0], b + t[2], b + t[1]) : g.tri(b + t[0], b + t[1], b + t[2]);
}
