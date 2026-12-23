// What stands in the way of the light: a place's own finished mesh counted into small cells. Each cell of air beside stone keeps two numbers, how much
// open space it sees close by and what part of the torchlight owed to it arrives, so pillars, brackets, furniture and joints shade the stone behind them.
const DIRS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) { const l = Math.hypot(x, y, z); DIRS.push([x / l, y / l, z / l, l]); }
const MOST = 60000, REACH = .85, LAMP = .42;
export function occlusion(rooms, geo, lights, blocked, align) {
  const b = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9]; for (const r of rooms) for (let i = 0; i < 6; i += 2) { b[i] = Math.min(b[i], r[i]); b[i + 1] = Math.max(b[i + 1], r[i + 1]); }
  for (let i = 0; i < 6; i += 2) { b[i] -= .4; b[i + 1] += .4; }
  const vol = (b[1] - b[0]) * (b[3] - b[2]) * (b[5] - b[4]), h = Math.max(.16, Math.cbrt(vol / MOST));
  // The grid is laid so that the floor and the near wall fall on a cell's edge: a flat wall then shades itself nowhere.
  const lo = [0, 1, 2].map(i => align[i] - Math.ceil((align[i] - b[i * 2]) / h) * h), n = lo.map((v, i) => Math.ceil((b[i * 2 + 1] - v) / h)), [X, Y, Z] = n, N = X * Y * Z, solid = new Uint8Array(N);
  const cell = (x, y, z) => { const i = Math.floor((x - lo[0]) / h), j = Math.floor((y - lo[1]) / h), k = Math.floor((z - lo[2]) / h); return i < 0 || j < 0 || k < 0 || i >= X || j >= Y || k >= Z ? -1 : i + X * (j + Y * k); };
  const { p, n: nn, i: ix } = geo, sink = h * .55;
  for (let t = 0; t < ix.length; t += 3) {
    const a = ix[t] * 3, c = ix[t + 1] * 3, d = ix[t + 2] * 3, ux = p[c] - p[a], uy = p[c + 1] - p[a + 1], uz = p[c + 2] - p[a + 2], vx = p[d] - p[a], vy = p[d + 1] - p[a + 1], vz = p[d + 2] - p[a + 2];
    const q = ix[t] * 4, nl = Math.hypot(nn[q], nn[q + 1], nn[q + 2]) || 1, sx = nn[q] / nl * sink, sy = nn[q + 1] / nl * sink, sz = nn[q + 2] / nl * sink;
    const nu = Math.max(1, Math.ceil(Math.max(Math.hypot(ux, uy, uz), Math.hypot(vx, vy, vz), Math.hypot(ux - vx, uy - vy, uz - vz)) / (h * .6)));
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nu - i; j++) { const s = i / nu, w = j / nu, m = cell(p[a] + ux * s + vx * w - sx, p[a + 1] + uy * s + vy * w - sy, p[a + 2] + uz * s + vz * w - sz); if (m >= 0) solid[m] = 1; }
  }
  const free = (x, y, z, dx, dy, dz, len, from, to) => { const st = h * .5, m = Math.floor(len / st); for (let i = 1; i <= m; i++) { const s = i * st; if (s < from || s > to) continue; const c = cell(x + dx * s, y + dy * s, z + dz * s); if (c < 0) return 1; if (solid[c]) return 0; } return 1; };
  const raw = new Float32Array(N * 2).fill(-1), near = lights.map(l => [...l]), shake = [[0, 0, 0], [.13, .05, .1], [-.12, .1, -.09], [.02, -.12, .06]];
  for (let k = 0, o = 0; k < Z; k++) for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++, o++) {
    if (solid[o]) continue; let beside = false;
    for (let c = Math.max(0, k - 1); c <= Math.min(Z - 1, k + 1) && !beside; c++) for (let e = Math.max(0, j - 1); e <= Math.min(Y - 1, j + 1) && !beside; e++) for (let a = Math.max(0, i - 1); a <= Math.min(X - 1, i + 1); a++) if (solid[a + X * (e + Y * c)]) { beside = true; break; }
    if (!beside) continue;
    const x = lo[0] + (i + .5) * h, y = lo[1] + (j + .5) * h, z = lo[2] + (k + .5) * h; let open = 0, nx = 0, ny = 0, nz = 0;
    for (const d of DIRS) { const R = Math.max(REACH, h * 3); let f = 1; for (let s = h * .8; s <= R; s += h * .8) { const c = cell(x + d[0] * s, y + d[1] * s, z + d[2] * s); if (c >= 0 && solid[c]) { f = s / R * .55; break; } } open += f; nx += d[0] * f; ny += d[1] * f; nz += d[2] * f; }
    const nl = Math.hypot(nx, ny, nz) || 1; let got = 0, owed = 1e-5;
    for (const l of near) { const u = l[0] - x, v = l[1] - y, w = l[2] - z, d2 = u * u + v * v + w * w; if (d2 > 170) continue; const d = Math.sqrt(d2), far = 1 - d2 / 170, face = Math.max(0, (u * nx + v * ny + w * nz) / (d * nl)), e = l[3] * far * far * (.15 + face) / (d2 * .62 + .7); if (e < .004) continue; if (blocked(x, y, z, l)) continue; owed += e; let f = 0; for (const q of shake) { const a = u + q[0], b2 = v + q[1], c = w + q[2], D = Math.hypot(a, b2, c); f += free(x, y, z, a / D, b2 / D, c / D, D, h * .9, D - LAMP); } got += e * f / 4; }
    // Deep in a doorway's lining no lamp is in sight, yet the leaf and the far jamb send light back: without this floor a way out seen from a finished room stands in a black ring.
    const deep = Math.min(...rooms.map(r => Math.hypot(Math.max(r[0] - x, 0, x - r[1]), Math.max(r[2] - y, 0, y - r[3]), Math.max(r[4] - z, 0, z - r[5])))), least = .5 * Math.min(1, Math.max(0, deep / h - .8));
    raw[o * 2] = Math.max(least, Math.min(1, open / DIRS.length * 1.72)); raw[o * 2 + 1] = Math.max(least, owed > 1e-4 ? got / owed : 1);
  }
  // Softened among neighbours in the air, then carried two cells on so that a look-up between cells never meets an empty one.
  let cur = raw; for (let pass = 0; pass < 3; pass++) { const next = new Float32Array(cur), only = pass > 0; for (let k = 1, X2 = X * Y; k < Z - 1; k++) for (let j = 1; j < Y - 1; j++) for (let i = 1, o = 1 + X * (j + Y * k); i < X - 1; i++, o++) { if (only === (cur[o * 2] >= 0)) continue; let a = 0, b2 = 0, s = 0; for (const [q, w] of [[o, only ? 0 : 2], [o - 1, 1], [o + 1, 1], [o - X, 1], [o + X, 1], [o - X2, 1], [o + X2, 1]]) if (w && cur[q * 2] >= 0) { a += cur[q * 2] * w; b2 += cur[q * 2 + 1] * w; s += w; } if (s) { next[o * 2] = a / s; next[o * 2 + 1] = b2 / s; } } cur = next; }
  const D = new Uint8Array(N * 2); for (let i = 0; i < N * 2; i++) D[i] = cur[i] < 0 ? 255 : Math.round(cur[i] * 255);
  return { D, n, lo, size: n.map(v => v * h), h };
}
