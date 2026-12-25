// The spiders' hollow as a shape in the land: a round floor, a ridge about it, a low place in the ridge where the path comes over and a run where the car does.
// The land's own sheet has a corner every 14 m, too coarse to hold a hollow, so the part of it round here is cut fine and pressed down before anything is stood on it: feet, trees, snow and shade all read the same sheet.
export const HOLLOW = { x: -650, z: 296, floor: -.5, R: 17, crest: 27, rim: 44 };
const { x: CX, z: CZ, floor: F, R, crest: RC, rim: RE } = HOLLOW;
const unit = (x, z) => { const l = Math.hypot(x, z); return [x / l, z / l]; }, turnBy = ([x, z], a) => [x * Math.cos(a) - z * Math.sin(a), x * Math.sin(a) + z * Math.cos(a)];
/* from the middle toward the path, and toward the car's run; the run lies 145 degrees round, so the car comes down behind the web and to the right of a visitor who faces it */
export const IN = unit(-604 - CX, 240 - CZ), RUN = turnBy(IN, -145 * Math.PI / 180);
const from = (d, r) => [CX + d[0] * r, CZ + d[1] * r];
export const STAND = from(IN, 17.2), PATH_END = [from(IN, 30), STAND];
export const CAR_WAY = [[-672, 182], [-695, 205], [-710, 235], [-716, 262], [-712, 282], [-703, 297], from(RUN, 44), from(RUN, 27), from(RUN, 16)];
const c01 = (v) => Math.max(0, Math.min(1, v)), ss = (v) => { v = c01(v); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t;
const hsh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const vn = (x, z, s) => { const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b); return lerp(lerp(hsh(i, j, s), hsh(i + 1, j, s), u), lerp(hsh(i, j + 1, s), hsh(i + 1, j + 1, s), u), v); };
const off = (dx, dz, d) => Math.abs(Math.atan2(dx * d[1] - dz * d[0], dx * d[0] + dz * d[1])), bank = (u) => { u = c01(u); return u < .3 ? u * u / .6 / .85 : (u - .15) / .85; };

// land(x, z): the height before any digging
export function dugHeight(x, z, land) { const dx = x - CX, dz = z - CZ, r = Math.hypot(dx, dz), h = land(x, z); if (r >= RE) return h; const a = Math.atan2(dz, dx);
  const inn = r > 1 ? 1 - ss((off(dx, dz, IN) * Math.max(r, 14) - 2.2) / 5) : 0, run = r > 1 ? 1 - ss((off(dx, dz, RUN) * Math.max(r, 14) - 2.6) / 4) : 0;
  const wob = 1.6 * (vn(Math.cos(a) * 3 + 9, Math.sin(a) * 3 + 9, 3) - .5) * (1 - Math.max(inn, run)), foot = R + wob, k = [dx / Math.max(r, .01), dz / Math.max(r, .01)], at = land(CX + k[0] * RC, CZ + k[1] * RC), edge = land(CX + k[0] * RE, CZ + k[1] * RE);
  const plain = Math.max(F + 6.3 + 1.6 * vn(a * 2 + 20, 1, 4), Math.min(F + 11.5, at)), low = lerp(plain, F + 3.4, inn), top = lerp(low, lerp(F, edge, (RC - R) / (RE - R)), run);
  const rough = (.5 - vn(x * .9, z * .9, 5)) * .5 * ss((r - R) / 4) * (1 - ss((r - 36) / 8)) * (1 - .8 * Math.max(inn, run)) + .22 * (vn(x * .35, z * .35, 6) - .5) * (1 - ss((r - 14) / 6));
  if (r < RC) return lerp(F, top, lerp(bank((r - foot) / (RC - foot)), c01((r - foot) / (RC - foot)), run)) + rough;
  const u = (r - RC) / (RE - RC); return lerp(top, h, lerp(ss(u) * .6 + u * .4, u, run)) + rough * (1 - u); }

const N = 11, HOLE = 24.5; // each of the land's faces here becomes N by N; inside HOLE metres the hollow's own floor (y_web.js) is drawn instead of the land's paint
export function dig(s) { const { p, n, ck, lu, tu, ix } = s, P = Array.from(p), C = Array.from(ck), L = Array.from(lu), T = Array.from(tu), Nn = Array.from(n), keep = [], fine = [], seen = [], tris = [], key = new Map();
  const land = (x, z) => { for (const t of tris) { const u = ((t[4] - t[7]) * (x - t[6]) + (t[6] - t[3]) * (z - t[7])) / t[9], v = ((t[7] - t[1]) * (x - t[6]) + (t[0] - t[6]) * (z - t[7])) / t[9]; if (u > -1e-5 && v > -1e-5 && u + v < 1.00001) return u * t[2] + v * t[5] + (1 - u - v) * t[8]; } return F; };
  const mine = []; for (let t = 0; t < ix.length; t += 3) { const q = [ix[t], ix[t + 1], ix[t + 2]], c = q.map(o => [p[o * 3] - CX, p[o * 3 + 2] - CZ]), near = Math.min(...c.map(e => Math.hypot(...e))); if (near < 90) { const [a, b, d] = q.map(o => [p[o * 3], p[o * 3 + 2], p[o * 3 + 1]]), D = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]); if (Math.abs(D) > 1e-9) tris.push([...a, ...b, ...d, D]); }
    if (c.some((e, i) => { const f = c[(i + 1) % 3], x = f[0] - e[0], z = f[1] - e[1], u = c01(-(e[0] * x + e[1] * z) / (x * x + z * z)); return Math.hypot(e[0] + x * u, e[1] + z * u) < RE + .5; })) mine.push(q); else keep.push(...q); }
  for (const [a, b, d] of mine) { const at = (i, j) => { const u = i / N, v = j / N, w = 1 - u - v, mix = (A, o, e, k) => A[a * k + e] * w + A[b * k + e] * u + A[d * k + e] * v, x = mix(p, 0, 0, 3), z = mix(p, 0, 2, 3), id = Math.round(x * 50) + ',' + Math.round(z * 50); let o = key.get(id); if (o !== undefined) return o; o = P.length / 3; key.set(id, o); P.push(x, dugHeight(x, z, land), z); const e = .35, g = [dugHeight(x - e, z, land) - dugHeight(x + e, z, land), 2 * e, dugHeight(x, z - e, land) - dugHeight(x, z + e, land)], l = Math.hypot(...g), rim = Math.hypot(x - CX, z - CZ) > RE - 1; for (let k = 0; k < 3; k++) Nn.push(rim ? Math.round(mix(n, 0, k, 3)) : Math.round(g[k] / l * 127)); C.push(ck[a * 4], ck[a * 4 + 1], ck[a * 4 + 2], ck[a * 4 + 3]); L.push(Math.round(mix(lu, 0, 0, 2)), Math.round(mix(lu, 0, 1, 2))); T.push(x, z); return o; };
    for (let i = 0; i < N; i++) for (let j = 0; j < N - i; j++) { fine.push(at(i, j), at(i + 1, j), at(i, j + 1)); if (i + j < N - 1) fine.push(at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)); } }
  for (let t = 0; t < fine.length; t += 3) if ([0, 1, 2].some(e => Math.hypot(P[fine[t + e] * 3] - CX, P[fine[t + e] * 3 + 2] - CZ) > HOLE)) seen.push(fine[t], fine[t + 1], fine[t + 2]);
  HOLLOW.sheet = { P, N: Nn, ix: fine }; return { p: new Float32Array(P), n: new Int8Array(Nn), ck: new Uint8Array(C), lu: new Uint16Array(L), tu: new Float32Array(T), ix: keep.concat(fine), seen: keep.concat(seen) }; }

// The hollow's heights on a half-metre grid, for the many feet that ask for them every frame.
export const FLOOR = { n: 192, x0: CX - 48, z0: CZ - 48, s: .5, h: null };
export function floorFrom(groundAt) { const f = FLOOR; f.h = new Float32Array(f.n * f.n); for (let j = 0; j < f.n; j++) for (let i = 0; i < f.n; i++) f.h[j * f.n + i] = groundAt(f.x0 + i * f.s, f.z0 + j * f.s); }
export const heightAt = (x, z) => { const f = FLOOR, u = Math.max(0, Math.min(f.n - 1.001, (x - f.x0) / f.s)), v = Math.max(0, Math.min(f.n - 1.001, (z - f.z0) / f.s)), i = u | 0, j = v | 0, a = u - i, b = v - j, o = j * f.n + i, h = f.h; return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + f.n] * (1 - a) + h[o + f.n + 1] * a) * b; };
