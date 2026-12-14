// Building kit: walls, roofs, towers, arches. Everything it draws it also knows as a solid, so windows and checks can ask "is this point inside?"
export const LV = [0, 5.04, 12.24, 19.44, 26.64, 33.84, 41.04, 48.24];
export const M = { stone: 0, roof: 1, rock: 2, grass: 3, wood: 4 };
const hash = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
export { hash };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };

export class Mesh {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; }
  tri(a, b, c, col, m, nor) { const n = nor || norm(cross(sub(b, a), sub(c, a))); for (const v of [a, b, c]) { this.p.push(...v); this.n.push(...n); this.c.push(...col); this.m.push(m); } }
  quad(a, b, c, d, col, m = 0, nor) { const n = nor || norm(cross(sub(c, a), sub(d, b))); this.tri(a, b, c, col, m, n); this.tri(a, c, d, col, m, n); }
  // Straight-sided box; skip is a string of faces to leave out: l r f b t d
  box(x0, x1, y0, y1, z0, z1, col, m = 0, skip = 'd') {
    if (!skip.includes('f')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, m);
    if (!skip.includes('b')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, m);
    if (!skip.includes('l')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, m);
    if (!skip.includes('r')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, m);
    if (!skip.includes('t')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, m);
    if (!skip.includes('d')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, m);
  }
  get tris() { return this.p.length / 9; }
}

export class Kit {
  constructor(map, style, ground) { this.map = map; this.s = style; this.ground = ground; this.g = new Mesh(); this.parts = []; this.walls = []; this.win = []; this.nodes = map.nodes.filter(n => n.level !== -9 && n.kind !== 'courtyard'); this.N = Object.fromEntries(map.nodes.map(n => [n.id, n.bounds])); this.seed = 1; }
  rnd() { return hash(this.seed++, 3.7); }
  tint(col, k = .05) { const d = 1 + (this.rnd() - .5) * 2 * k; return col.map(v => v * d); }
  hull(ids, pad = 1.6) { const b = ids.map(i => this.N[i]); return { x0: Math.min(...b.map(q => q.x0)) - pad, x1: Math.max(...b.map(q => q.x1)) + pad, z0: Math.min(...b.map(q => q.z0)) - pad, z1: Math.max(...b.map(q => q.z1)) + pad }; }
  low(x0, x1, z0, z1) { let m = 1e9; for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) m = Math.min(m, this.ground(x0 + (x1 - x0) * i / 4, z0 + (z1 - z0) * j / 4)); return m; }
  add(p) { this.parts.push(p); return p; }
  solidAt(x, y, z, skip) { for (const p of this.parts) if (p !== skip && !p.thin && x >= p.bx0 && x <= p.bx1 && z >= p.bz0 && z <= p.bz1 && y >= p.by0 && y <= p.by1 && p.inside(x, y, z)) return p; return null; }

  // A range: walls, base, string courses, parapet or roof.
  range(name, f, y1, o = {}) {
    const s = { ...this.s, ...o }, g = this.g, { x0, x1, z0, z1 } = f; const y0 = o.y0 ?? this.low(x0, x1, z0, z1) - 3; const col = this.tint(s.stone, .035), open = s.open || '';
    const bt = s.batter || 0, bh = Math.min(s.batterH || 14, (y1 - y0) * .5); // a leaning foot
    const faces = [['f', [x0, z1], [x1, z1], [0, 1]], ['r', [x1, z1], [x1, z0], [1, 0]], ['b', [x1, z0], [x0, z0], [0, -1]], ['l', [x0, z0], [x0, z1], [-1, 0]]];
    const yb = Math.max(y0, (o.y0 ?? this.low(x0, x1, z0, z1))) + bh;
    for (const [k, a, b, n] of faces) { if (open.includes(k)) continue;
      const tx = (b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1]), tz = (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (bt) { const q = (p, e) => [p[0] + n[0] * bt + tx * bt * e, p[1] + n[1] * bt + tz * bt * e]; const A = q(a, -1), B = q(b, 1); g.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [b[0], yb, b[1]], [a[0], yb, a[1]], col); g.quad([a[0], yb, a[1]], [b[0], yb, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col); }
      else g.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col);
      this.walls.push({ a, b, n, y0: y0 + 3, y1, name, s, k });
    }
    if (o.y0 !== undefined) g.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col.map(v => v * .5));
    const r = s.roof || { t: 'flat' }, H = r.t === 'flat' ? 0 : r.h, ax = r.ax || (x1 - x0 > z1 - z0 ? 'x' : 'z');
    const part = this.add({ name, kind: 'range', fill: !!o.fill, f, y0, y1, H, ax, bx0: x0, bx1: x1, bz0: z0, bz1: z1, by0: y0, by1: y1 + H + (H ? 0 : .01),
      inside: (x, y, z) => { if (y <= y1) return true; if (!H) return false; const d = ax === 'x' ? Math.abs(z - (z0 + z1) / 2) / ((z1 - z0) / 2) : Math.abs(x - (x0 + x1) / 2) / ((x1 - x0) / 2); let top = y1 + H * (1 - d); if (r.t === 'hip') { const e = ax === 'x' ? Math.min(x - x0, x1 - x) / ((z1 - z0) / 2) : Math.min(z - z0, z1 - z) / ((x1 - x0) / 2); top = Math.min(top, y1 + H * Math.max(0, e) * (r.hipK || 1)); } return y <= top; } });
    for (const yy of s.bands || []) if (yy > y0 + 4 && yy < y1 - 1) this.band(f, yy, .35, .5, s.trim, open);
    this.roofOn(f, y1, r, s, col, open);
    if (s.but) for (const [k, a, b, n] of faces) if ((s.butSides || 'frbl').includes(k) && !open.includes(k)) this.buttresses(a, b, n, y0, Math.min(y1 - 1, s.butTop || 1e9), s.but, s, part);
    return part;
  }
  band(f, y, d, h, col, open = '') { this.g.box(f.x0 - d, f.x1 + d, y, y + h, f.z0 - d, f.z1 + d, col, 0, open); }

  roofOn(f, y1, r, s, col, open = '') {
    const g = this.g, { x0, x1, z0, z1 } = f;
    if (r.t === 'flat') { g.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], s.lead, M.roof); if (r.para !== 0) this.parapet([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], y1, s, r, open); return; }
    const rc = this.tint(r.col || s.slate, .07), ax = r.ax || (x1 - x0 > z1 - z0 ? 'x' : 'z'), H = r.h, o = r.over ?? .5, e = y1 - o * H / ((ax === 'x' ? z1 - z0 : x1 - x0) / 2), top = y1 + H;
    // Work in (u along ridge, v across) and map back.
    const u0 = ax === 'x' ? x0 : z0, u1 = ax === 'x' ? x1 : z1, v0 = ax === 'x' ? z0 : x0, v1 = ax === 'x' ? z1 : x1, vm = (v0 + v1) / 2, P = (u, y, v) => ax === 'x' ? [u, y, v] : [v, y, u];
    const Q = (a, b, c, d, cc, m) => ax === 'x' ? g.quad(a, b, c, d, cc, m) : g.quad(d, c, b, a, cc, m), T = (a, b, c, cc, m) => ax === 'x' ? g.tri(a, b, c, cc, m) : g.tri(c, b, a, cc, m);
    if (r.t === 'hip') { const k = (v1 - v0) / 2 / (r.hipK || 1), a = u0 + k, b = u1 - k; const aa = a < b ? a : (u0 + u1) / 2, bb = a < b ? b : (u0 + u1) / 2;
      Q(P(u0 - o, e, v1 + o), P(u1 + o, e, v1 + o), P(bb, top, vm), P(aa, top, vm), rc, M.roof); Q(P(u1 + o, e, v0 - o), P(u0 - o, e, v0 - o), P(aa, top, vm), P(bb, top, vm), rc, M.roof);
      T(P(u0 - o, e, v0 - o), P(u0 - o, e, v1 + o), P(aa, top, vm), rc, M.roof); T(P(u1 + o, e, v1 + o), P(u1 + o, e, v0 - o), P(bb, top, vm), rc, M.roof); }
    else { const ov = r.crow || r.cope ? -.5 : .3; Q(P(u0 - ov, e, v1 + o), P(u1 + ov, e, v1 + o), P(u1 + ov, top, vm), P(u0 - ov, top, vm), rc, M.roof); Q(P(u1 + ov, e, v0 - o), P(u0 - ov, e, v0 - o), P(u0 - ov, top, vm), P(u1 + ov, top, vm), rc, M.roof);
      for (const [u, d] of [[u0, -1], [u1, 1]]) { if (r.noGable && r.noGable.includes(d < 0 ? '0' : '1')) continue;
        const A = P(u, y1, v0), B = P(u, y1, v1), C = P(u, top, vm); d < 0 ? T(A, B, C, col, 0) : T(B, A, C, col, 0);
        if (r.crow) { const k = r.crow; for (let i = 0; i < k; i++) for (const sd of [-1, 1]) { const w = (v1 - v0) / 2, va = vm + sd * w * (1 - i / k), vb = vm + sd * w * (1 - (i + 1) / k); const ya = y1 + H * i / k - .5, yb = y1 + H * (i + 1) / k + .9; const [l, h] = va < vb ? [va, vb] : [vb, va], un = d < 0 ? [u - .25, u + .75] : [u - .75, u + .25]; ax === 'x' ? g.box(un[0], un[1], ya, yb, l, h, col) : g.box(l, h, ya, yb, un[0], un[1], col); } ax === 'x' ? g.box(u - .7, u + .7, top, top + 1.8, vm - .9, vm + .9, col) : g.box(vm - .9, vm + .9, top, top + 1.8, u - .7, u + .7, col); }
        if (r.cope) { for (const sd of [-1, 1]) { const w = (v1 - v0) / 2 + .4, a = P(u - d * .9, y1 + .2, vm + sd * w), b = P(u + d * .3, y1 + .2, vm + sd * w), c = P(u + d * .3, top + 1, vm), e2 = P(u - d * .9, top + 1, vm); (sd * d > 0) === (ax === 'x') ? g.quad(b, a, e2, c, s.trim, 0) : g.quad(a, b, c, e2, s.trim, 0); const f1 = P(u + d * .3, y1 - .9, vm + sd * w), f2 = P(u + d * .3, top - .4, vm); (sd * d > 0) === (ax === 'x') ? g.quad(f1, b, c, f2, s.trim, 0) : g.quad(b, f1, f2, c, s.trim, 0); } }
        if (r.rose || r.gableWin) this.win.push(this.mk(P(u, r.rose ? y1 + H * .3 : y1 + H * .12, vm), ax === 'x' ? [d, 0] : [0, d], r.rose ? Math.min(H * .42, (v1 - v0) * .42) : 1.6, r.rose ? Math.min(H * .42, (v1 - v0) * .42) : 3.4, r.rose ? 2 : 0, { node: null, name: 'gable' })); } }
    const L = Math.abs(u1 - u0); if (r.dorm && L > 9) for (const sd of [-1, 1]) { const n = Math.floor(L / r.dorm); for (let i = 0; i < n; i++) this.dormer(P, ax, u0 + L * (i + .5) / n, vm, sd, (v1 - v0) / 2, y1, H, s, rc, r.dormW || 2.2); }
    if (r.crest) for (let i = 0, n = Math.floor(L / 2.4); i < n; i++) { const u = u0 + L * (i + .5) / n; const a = P(u - .5, top - .2, vm), b = P(u + .5, top - .2, vm), c = P(u, top + 1, vm); g.tri(a, b, c, s.lead, M.roof); g.tri(b, a, c, s.lead, M.roof); }
  }
  dormer(P, ax, u, vm, sd, half, y1, H, s, rc, w) { const g = this.g, t = .22, v = vm + sd * half * (1 - t), y = y1 + H * t - .4, h = 2.6, rh = w * .9, back = half * (h + rh) / H; const yy = k => y + k; const a = P(u - w / 2, yy(0), v), b = P(u + w / 2, yy(0), v), c = P(u + w / 2, yy(h), v), d = P(u - w / 2, yy(h), v), t0 = P(u, yy(h + rh), v), tb = P(u, yy(h + rh), v - sd * back), cb = P(u + w / 2, yy(h), v - sd * back * h / (h + rh)), db = P(u - w / 2, yy(h), v - sd * back * h / (h + rh));
    const flip = (sd > 0) === (ax === 'x'); const q = (A, B, C, D, cc, m) => flip ? g.quad(A, B, C, D, cc, m) : g.quad(D, C, B, A, cc, m), tr = (A, B, C, cc, m) => flip ? g.tri(A, B, C, cc, m) : g.tri(C, B, A, cc, m);
    q(a, b, c, d, s.stone, 0); tr(d, c, t0, s.stone, 0); tr(b, cb, c, s.stone, 0); tr(a, d, db, s.stone, 0); q(c, cb, tb, t0, rc, M.roof); q(db, d, t0, tb, rc, M.roof);
    this.win.push(this.mk(P(u, yy(.5), v), ax === 'x' ? [0, sd] : [sd, 0], w * .55, 2.1, 0, { node: null, name: 'dormer' })); }

  // Battlements round a loop of corners.
  parapet(pts, y, s, r = {}, open = '') { const g = this.g, h = r.ph || 1.1, mh = r.mh || 1.3, t = .7, ov = r.ov || 0, step = r.step || 3.2; const col = s.paraCol || s.stone; const ks = ['f', 'r', 'b', 'l'];
    for (let i = 0; i < pts.length; i++) { if (pts.length === 4 && open.includes(ks[i])) continue; const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .5) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; const o = [-tz, tx]; // outward, for loops that run front, right, back, left
      const slab = (u0, u1, ya, yb, lid) => { const A = [a[0] + tx * u0, a[1] + tz * u0], B = [a[0] + tx * u1, a[1] + tz * u1];
        const A1 = [A[0] + o[0] * ov, A[1] + o[1] * ov], B1 = [B[0] + o[0] * ov, B[1] + o[1] * ov], A2 = [A[0] + o[0] * (ov - t), A[1] + o[1] * (ov - t)], B2 = [B[0] + o[0] * (ov - t), B[1] + o[1] * (ov - t)];
        g.quad([A1[0], ya, A1[1]], [B1[0], ya, B1[1]], [B1[0], yb, B1[1]], [A1[0], yb, A1[1]], col); g.quad([B2[0], ya, B2[1]], [A2[0], ya, A2[1]], [A2[0], yb, A2[1]], [B2[0], yb, B2[1]], col); g.quad([A1[0], yb, A1[1]], [B1[0], yb, B1[1]], [B2[0], yb, B2[1]], [A2[0], yb, A2[1]], col);
        if (lid) { g.quad([A2[0], ya, A2[1]], [A1[0], ya, A1[1]], [A1[0], yb, A1[1]], [A2[0], yb, A2[1]], col); g.quad([B1[0], ya, B1[1]], [B2[0], ya, B2[1]], [B2[0], yb, B2[1]], [B1[0], yb, B1[1]], col); }
        if (ov && !lid) { const C = [A[0], A[1]], D = [B[0], B[1]]; g.quad([C[0], ya - ov * 1.5, C[1]], [D[0], ya - ov * 1.5, D[1]], [B1[0], ya, B1[1]], [A1[0], ya, A1[1]], s.trim); } };
      slab(0, L, y, y + h); const n = Math.max(1, Math.round(L / step)), w = L / n; for (let k = 0; k < n; k++) slab(w * (k + .22), w * (k + .78), y + h, y + h + mh, true); } }

  buttresses(a, b, n, y0, y1, o, s, self) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / o.step)), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, g = this.g; for (let i = o.ends === 0 ? 1 : 0; i <= (o.ends === 0 ? k - 1 : k); i++) { const u = Math.min(L - o.w / 2, Math.max(o.w / 2, L * i / k)), cx = a[0] + tx * u, cz = a[1] + tz * u; if (this.solidAt(cx + n[0] * o.d * .8, y1 - 2, cz + n[1] * o.d * .8, self)) continue; this.later ??= []; this.later.push(() => { if (this.solidAt(cx + n[0] * o.d * .8, y1 - 2, cz + n[1] * o.d * .8, self)) return; this.buttress(cx, cz, n, [tx, tz], y0, y1, o, s); }); } }
  buttress(cx, cz, n, t, y0, y1, o, s) { const g = this.g, w = o.w / 2, st = [[y0, y0 + (y1 - y0) * .5, o.d], [y0 + (y1 - y0) * .5, y1 - o.d * .6, o.d * .62]]; const P = (u, y, d) => [cx + t[0] * u + n[0] * d, y, cz + t[1] * u + n[1] * d];
    st.forEach(([ya, yb, d], i) => { const nd = i ? 0 : st[1][2], rise = (d - nd) * 1.5; g.quad(P(-w, ya, d), P(w, ya, d), P(w, yb, d), P(-w, yb, d), s.stone); g.quad(P(w, ya, d), P(w, ya, 0), P(w, yb, 0), P(w, yb, d), s.stone); g.quad(P(-w, ya, 0), P(-w, ya, d), P(-w, yb, d), P(-w, yb, 0), s.stone); g.quad(P(-w, yb, d), P(w, yb, d), P(w, yb + rise, nd), P(-w, yb + rise, nd), s.trim); });
    if (o.pin) this.pinnacle(cx + n[0] * o.d * .3, cz + n[1] * o.d * .3, y1 - 1, o.w * .85, o.pin, s); }
  pinnacle(x, z, y, w, h, s) { const g = this.g, r = w / 2, a = y + h * .42, t = [x, y + h, z], c = s.trim; g.box(x - r, x + r, y, a, z - r, z + r, s.stone, 0, 'dt'); const e = r * 1.15; const q = [[x - e, a, z + e], [x + e, a, z + e], [x + e, a, z - e], [x - e, a, z - e]]; for (let i = 0; i < 4; i++) g.tri(q[i], q[(i + 1) % 4], t, c, 0); }
  chimney(x, z, y0, y1, w = 1.6, d = 1.2, col) { const g = this.g, c = this.tint(col || this.s.chim || this.s.stone, .06); g.box(x - w / 2, x + w / 2, y0, y1, z - d / 2, z + d / 2, c, 0); g.box(x - w / 2 - .2, x + w / 2 + .2, y1 - .9, y1 - .4, z - d / 2 - .2, z + d / 2 + .2, c, 0, ''); const n = Math.max(1, Math.round(w / .9)); for (let i = 0; i < n; i++) g.box(x - w / 2 + w * (i + .25) / n, x - w / 2 + w * (i + .75) / n, y1, y1 + 1, z - .25, z + .25, [.42, .25, .18], 0); this.smoke ??= []; this.smoke.push([x, y1 + 1, z]); }

  // Round or many-sided tower. prof: [[y, r], ...] from bottom to top.
  drum(name, cx, cz, prof, o = {}) { const s = { ...this.s, ...o }, g = this.g, n = o.n || s.n || 16, col = this.tint(s.stone, .04), ph = o.phase ?? Math.PI / n; const ring = (y, r) => Array.from({ length: n }, (_, i) => { const a = ph + i / n * Math.PI * 2; return [cx + Math.sin(a) * r, y, cz + Math.cos(a) * r]; });
    const gy = o.y0 ?? this.low(cx - prof[0][1], cx + prof[0][1], cz - prof[0][1], cz + prof[0][1]) - 3; prof = [[gy, prof[0][1]], ...prof]; const R = prof.map(p => ring(p[0], p[1]));
    for (let k = 0; k + 1 < prof.length; k++) { if (Math.abs(prof[k][0] - prof[k + 1][0]) < .01 && Math.abs(prof[k][1] - prof[k + 1][1]) < .01) continue; const flare = prof[k + 1][1] > prof[k][1] + .2 && k > 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quad(R[k][i], R[k][j], R[k + 1][j], R[k + 1][i], flare ? s.trim : col); } }
    const [yt, rt] = prof.at(-1); const top = o.top || { t: 'battle' }; let H = 0;
    if (top.t === 'crook') { H = top.h; const rc = this.tint(top.col || s.slate, .07), ov = rt + (top.over ?? .9), la = top.lean ?? 1, dir = top.dir ?? hash(cx, cz) * 6.28, off = (y, r, q) => ring(y, r).map(p => [p[0] + Math.sin(dir) * q * la, p[1], p[2] + Math.cos(dir) * q * la]); // a short roof whose timbers have settled to one side
      const Q = [off(yt - .5, ov, 0), off(yt + H * .3, rt * .74, rt * .05), off(yt + H * .68, rt * .36, rt * .2)], tip = [cx + Math.sin(dir) * rt * .38 * la, yt + H, cz + Math.cos(dir) * rt * .38 * la], un = ring(yt - .9, rt); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quad(un[j], un[i], Q[0][i], Q[0][j], s.trim); for (let q = 0; q < 2; q++) g.quad(Q[q][i], Q[q][j], Q[q + 1][j], Q[q + 1][i], rc, M.roof); g.tri(Q[2][i], Q[2][j], tip, rc, M.roof); } }
    else if (top.t === 'battle') { const fl = ring(yt, rt); for (let i = 1; i + 1 < n; i++) g.tri(fl[0], fl[i], fl[i + 1], s.lead, M.roof, [0, 1, 0]); this.crown(cx, cz, rt, yt, n, ph, s, top); }
    else if (top.t !== 'none') { H = top.h; const rc = this.tint(top.col || s.slate, .07), ov = rt + (top.over ?? .7); const pr = top.t === 'bell' ? [[yt - .5, ov], [yt + H * .18, rt * .86], [yt + H * .36, rt * .74], [yt + H * .52, rt * .42], [yt + H * .62, rt * .2], [yt + H, 0]] : top.t === 'dome' ? [[yt - .3, ov], [yt + H * .3, rt * .9], [yt + H * .55, rt * .62], [yt + H * .7, rt * .25], [yt + H, 0]] : [[yt - .6, ov], [yt + H * .14, rt * .84], [yt + H, 0]];
      const under = ring(yt - .6, rt); const r0 = ring(pr[0][0], ov); for (let i = 0; i < n; i++) g.quad(under[(i + 1) % n], under[i], r0[i], r0[(i + 1) % n], s.trim); const Q = pr.map(p => ring(p[0], p[1])); for (let k = 0; k + 1 < pr.length; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n; k + 2 === pr.length ? g.tri(Q[k][i], Q[k][j], [cx, yt + H, cz], rc, top.stone ? 0 : M.roof) : g.quad(Q[k][i], Q[k][j], Q[k + 1][j], Q[k + 1][i], rc, top.stone ? 0 : M.roof); }
      if (top.fin !== 0) { const f = top.fin || 2.2; g.box(cx - .14, cx + .14, yt + H - .4, yt + H + f, cz - .14, cz + .14, [.12, .11, .1], 0); } }
    const rAt = y => { for (let k = 0; k + 1 < prof.length; k++) if (y <= prof[k + 1][0]) { const t = (y - prof[k][0]) / (prof[k + 1][0] - prof[k][0] || 1); return prof[k][1] + (prof[k + 1][1] - prof[k][1]) * Math.max(0, t); } return H ? rt * Math.max(0, 1 - (y - yt) / H) : 0; };
    const rm = Math.max(...prof.map(p => p[1])), k = Math.cos(Math.PI / n); const part = this.add({ name, kind: 'drum', fill: !!o.fill, cx, cz, rAt, yt, H, bx0: cx - rm, bx1: cx + rm, bz0: cz - rm, bz1: cz + rm, by0: gy, by1: yt + H, inside: (x, y, z) => Math.hypot(x - cx, z - cz) <= rAt(y) * k });
    for (const [y, w] of o.rings || []) { const r = rAt(y), A = ring(y, r + .35), B = ring(y + (w || .5), r + .35), C = ring(y + (w || .5) + .3, r), D = ring(y - .3, r); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.quad(D[i], D[j], A[j], A[i], s.trim); g.quad(A[i], A[j], B[j], B[i], s.trim); g.quad(B[i], B[j], C[j], C[i], s.trim); } }
    this.drums ??= []; this.drums.push({ name, cx, cz, rAt, n, ph, y0: gy + 3, yt, rows: o.rows, s, part, every: o.every || 2, off: o.off || 0 }); return part; }
  crown(cx, cz, r, y, n, ph, s, o = {}) { const ov = o.ov ?? .6, pts = Array.from({ length: n }, (_, i) => { const a = ph + i / n * Math.PI * 2; return [cx + Math.sin(a) * r, cz + Math.cos(a) * r]; }); this.parapet(pts, y, s, { ov, step: 9, ph: o.ph || 1.2, mh: o.mh || 1.4 }); }
  // Small turret hung on a corner on a tapering corbel.
  turret(name, x, z, r, y, h, top, o = {}) { const c = o.corb ?? r * 2.4; return this.drum(name, x, z, [[y - c, .2], [y, r], [y + h, r]], { y0: y - c - .01, n: o.n || 8, top, fill: true, every: o.every || 2, rows: o.rows || [[y + h * .45, .7, 1.7, 1]], rings: o.rings || [[y, .3]], ...o }); }

  // Stair turret: runs from the ground up past the roofs, with a slit every storey.
  stair(x, z, r, y, top, o = {}) { const sl = []; for (let q = 6; q < y - 5; q += 7.2) sl.push([q, .7, 2.1, 4, 1]); return this.drum('Stair turret', x, z, [[o.foot ?? 0, r], [y, r]], { n: 8, fill: true, rows: [...sl, [y - 3.4, .8, 2.4, 2, 0]], rings: [[y - 4.6, .35], [y - .5, .4]], top, ...o }); }

  // Open arches carrying something: wall line a->b, thickness d to each side.
  arcade(name, a, b, hd, y0, ySpring, y1, n, pier, s0 = {}) { const s = { ...this.s, ...s0 }, g = this.g, L = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz, nz = tx, w = (L - pier * (n + 1)) / n, col = this.tint(s.stone, .03), rise = Math.min(y1 - ySpring - 1.2, w * (s.pointed === false ? .5 : .85)), K = 4; const P = (u, y, d) => [a[0] + tx * u + nx * d, y, a[1] + tz * u + nz * d];
    const curve = t => s.pointed === false ? Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2)) : Math.sqrt(Math.max(0, 1 - Math.min(1, Math.abs(2 * t - 1)) ** 1.8));
    for (let i = 0; i <= n; i++) { const u = i * (w + pier); for (const d of [1, -1]) { const q = [P(u, y0, hd * d), P(u + pier, y0, hd * d), P(u + pier, y1, hd * d), P(u, y1, hd * d)]; d > 0 ? g.quad(...q, col) : g.quad(...q.reverse(), col); } g.quad(P(u + pier, y0, hd), P(u + pier, y0, -hd), P(u + pier, ySpring, -hd), P(u + pier, ySpring, hd), col); g.quad(P(u, y0, -hd), P(u, y0, hd), P(u, ySpring, hd), P(u, ySpring, -hd), col);
      if (i < n) for (let k = 0; k < 2 * K; k++) { const t0 = k / (2 * K), t1 = (k + 1) / (2 * K), ua = u + pier + w * t0, ub = u + pier + w * t1, ya = ySpring + rise * curve(t0), yb = ySpring + rise * curve(t1); g.quad(P(ua, ya, hd), P(ub, yb, hd), P(ub, y1, hd), P(ua, y1, hd), col); g.quad(P(ub, yb, -hd), P(ua, ya, -hd), P(ua, y1, -hd), P(ub, y1, -hd), col); g.quad(P(ua, ya, -hd), P(ub, yb, -hd), P(ub, yb, hd), P(ua, ya, hd), col.map(v => v * .7)); } }
    const ex = Math.abs(nx) * hd, ez = Math.abs(nz) * hd; return this.add({ name, kind: 'arcade', fill: true, bx0: Math.min(a[0], b[0]) - ex, bx1: Math.max(a[0], b[0]) + ex, bz0: Math.min(a[1], b[1]) - ez, bz1: Math.max(a[1], b[1]) + ez, by0: y0, by1: y1, inside: (x, y, z) => { const u = (x - a[0]) * tx + (z - a[1]) * tz, m = ((u % (w + pier)) + (w + pier)) % (w + pier); if (m < pier) return true; return y > ySpring + rise * curve((m - pier) / w); } }); }
  flyer(x, z, n, len, yLow, yHigh, s) { const g = this.g, w = .6, t = [-n[1], n[0]]; const P = (d, y, u) => [x + n[0] * d + t[0] * u, y, z + n[1] * d + t[1] * u]; const K = 4; for (let i = 0; i < K; i++) { const a = i / K, b = (i + 1) / K, top = q => yHigh + (yLow - yHigh) * q, bot = q => yHigh - 1.6 + (yLow - yHigh - 4) * q * q; const A = len * a, B = len * b; g.quad(P(A, bot(a), w), P(B, bot(b), w), P(B, top(b), w), P(A, top(a), w), s.stone); g.quad(P(B, bot(b), -w), P(A, bot(a), -w), P(A, top(a), -w), P(B, top(b), -w), s.stone); g.quad(P(A, top(a), w), P(B, top(b), w), P(B, top(b), -w), P(A, top(a), -w), s.trim); g.quad(P(B, bot(b), w), P(A, bot(a), w), P(A, bot(a), -w), P(B, bot(b), -w), s.stone); } }

  mk(p, n, w, h, type, info) { return { p, n, w, h, type, ...info }; }
  nodeAt(x, y, z) { let best = null; for (const q of this.nodes) { const b = q.bounds; if (x > b.x0 - .01 && x < b.x1 + .01 && z > b.z0 - .01 && z < b.z1 + .01 && y > b.y0 - .2 && y < b.y1 + .2) if (!best || (b.x1 - b.x0) * (b.z1 - b.z0) < (best.bounds.x1 - best.bounds.x0) * (best.bounds.z1 - best.bounds.z0)) best = q; } return best; }
  clear(p, n, y, h, d = 1) { for (const yy of [y + .2, y + h]) for (const dd of [d, d + 2.2]) if (this.solidAt(p[0] + n[0] * dd, yy, p[1] + n[1] * dd)) return false; return y > this.ground(p[0] + n[0] * 1.5, p[1] + n[1] * 1.5) + .7; }

  finish() { for (const f of this.later || []) f(); this.windows(); return this; }
  windows() { const bayD = this.s.bay || 5; this.forced = []; this.buried = [];
    // 1. Windows the map itself names: they must come out in open air.
    const dirs = { front: [0, 1], back: [0, -1], right: [1, 0], left: [-1, 0], north: [-1, 0], south: [1, 0], east: [0, -1], west: [0, 1] }; const want = [];
    for (const l of this.map.landmarks) if (/window/i.test(l.name) && this.N[l.place]) { const b = this.N[l.place], d = [['right', Math.abs(l.x - b.x1)], ['left', Math.abs(l.x - b.x0)], ['front', Math.abs(l.z - b.z1)], ['back', Math.abs(l.z - b.z0)]].sort((p, q) => p[1] - q[1])[0][0]; want.push({ what: l.name, place: l.place, p: [l.x, l.z], n: dirs[d], y: l.y }); }
    for (const q of this.map.nodes) for (const [e, t] of Object.entries(q.ends || {})) if (/window/i.test(t)) { const b = q.bounds, n = dirs[e], p = [n[0] > 0 ? b.x1 : n[0] < 0 ? b.x0 : (b.x0 + b.x1) / 2, n[1] > 0 ? b.z1 : n[1] < 0 ? b.z0 : (b.z0 + b.z1) / 2]; want.push({ what: t, place: q.id, p, n, y: b.y0 }); }
    for (const w of want) { let d = 0; while (d < 4.6 && this.solidAt(w.p[0] + w.n[0] * (d + .06), w.y + 2.4, w.p[1] + w.n[1] * (d + .06))) d += .1; const P = [w.p[0] + w.n[0] * d, w.p[1] + w.n[1] * d]; if (d >= 4.6 || !this.clear(P, w.n, w.y + 1.2, 2.5, .4)) { this.buried.push(w); continue; } const part = this.solidAt(P[0] - w.n[0] * .3, w.y + 2.4, P[1] - w.n[1] * .3); const round = part && part.kind === 'drum'; this.forced.push({ ...w, P, d }); this.win.push(this.mk([P[0] + w.n[0] * (round ? .3 : 0), w.y + 1.2, P[1] + w.n[1] * (round ? .3 : 0)], w.n, 1.9, 3.5, 0, { node: w.place, name: w.what, named: true, lit: 1 })); }
    // 2. Every bay of every outer wall: look inside to see what is there.
    for (const w of this.walls) { const L = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), tx = (w.b[0] - w.a[0]) / L, tz = (w.b[1] - w.a[1]) / L, n = Math.max(1, Math.floor((L - 1.2) / (w.s.bay || bayD))); if (L < 3 || w.s.blind) continue;
      for (let i = 0; i < n; i++) { const u = L * (i + .5) / n, P = [w.a[0] + tx * u, w.a[1] + tz * u]; let hall = null;
        for (let l = 0; l < 9; l++) { const fy = l < 8 ? LV[l] : 55.44, y = fy + 1.2; if (y + 3 > w.y1 || y < w.y0 - 2) continue; let node = null; for (const d of [2, 3, 4.2]) if ((node = this.nodeAt(P[0] - w.n[0] * d, fy + 2, P[1] - w.n[1] * d))) break;
          if (hall && fy < hall.bounds.y1) continue; const big = node && (node.id === 'great_hall' || node.id === 'entrance_hall' || node.id === 'library'); let W = w.s.ww || 1.7, H = w.s.wh || 3.3, type = w.s.wt ?? 0, yy = y;
          if (big) { hall = node; if (node.id === 'great_hall') { W = Math.min(3.6, L / n * .5); H = 11.5; yy = 2.6; type = 3; } else if (node.id === 'library') { H = 5; W = 2.2; type = 3; } }
          if (node && /stair|spiral/.test(node.kind)) { W = 1; H = 2.6; type = 1; } if (node && node.kind === 'solid' && !/range/.test(node.id)) { W = .8; H = 2; type = 1; }
          if (!node) { if (hash(Math.round(P[0] * 3), l, Math.round(P[1] * 3)) < (w.s.blank ?? .25)) continue; W *= .82; H *= .84; }
          if (l < 2 && w.n[1] > 0 && Math.abs(P[0]) < 6.5 && P[1] > -2) continue;
          if (!this.clear(P, w.n, yy, H, .4)) continue; if (this.forced.some(f => Math.abs(f.P[0] - P[0]) + Math.abs(f.P[1] - P[1]) < 2.8 && Math.abs(f.y - fy) < 2)) continue;
          this.win.push(this.mk([P[0], yy, P[1]], w.n, W, H, type, { node: node ? node.id : null, name: w.name, lv: l })); } } }
    // 3. Towers: a row for each room, slits for the stair between.
    for (const t of this.drums || []) { const rows = t.rows || []; for (const [y, W, H, ev, type] of rows) { const r0 = t.rAt(y), r1 = t.rAt(y + H); for (let i = 0; i < t.n; i++) { if ((i + t.off) % (ev || t.every)) continue; const a = t.ph + (i + .5) / t.n * Math.PI * 2, n = [Math.sin(a), Math.cos(a)], k = Math.cos(Math.PI / t.n), r = Math.max(r0, r1) * k; const P = [t.cx + n[0] * r, t.cz + n[1] * r]; if (!this.clear(P, n, y, H, .5)) continue; if (this.forced.some(f => Math.hypot(f.P[0] - P[0], f.P[1] - P[1]) < 2.4 && Math.abs(f.y + 1.2 - y) < 3)) continue; let node = null; for (const d of [2, 3, 4]) if ((node = this.nodeAt(P[0] - n[0] * d, y + 1, P[1] - n[1] * d))) break; this.win.push(this.mk([P[0], y, P[1]], n, W, H, type ?? 0, { node: node ? node.id : null, name: t.name, tower: 1 })); } } }
    this.win = this.win.filter(w => !this.solidAt(w.p[0] + w.n[0] * 1.2, w.p[1] + w.h / 2, w.p[2] + w.n[1] * 1.2)); // something built later may stand in front
    let k = 0; for (const w of this.win) { const q = hash(++k, 1.3), no = w.node && this.map.nodes.find(z => z.id === w.node); const corr = no && /corridor|landing|hall|threshold|stair/.test(no.kind); w.lit ??= w.node === 'great_hall' || w.node === 'entrance_hall' ? 1.25 : corr ? (q < .72 ? .5 + q * .6 : 0) : no ? (q < .6 ? .5 + q * .9 : 0) : q < .33 ? .45 + q * 1.8 : 0; w.hue = hash(k, 9.1); }
  }
}
