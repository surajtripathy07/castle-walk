// Counts every byte WebGL is asked to hold, by wrapping the calls that allocate. Nominal sizes: drivers add padding, tile memory may save some of the MSAA.
const BPP = { 0x8058: 4, 0x8C43: 4, 0x8051: 4, 0x1908: 4, 0x1907: 4, 0x8229: 1, 0x822B: 2, 0x8057: 2, 0x8056: 2, 0x822D: 2, 0x822F: 4, 0x822E: 4, 0x8230: 8, 0x881A: 8, 0x8814: 16, 0x8C3A: 4, 0x8059: 4, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x8CAD: 8, 0x8D62: 2, 0x8D48: 1, 0x9274: .5 };
export function trackGL(gl) {
  const tex = new Map(), buf = new Map(), rb = new Map(), bound = new Map(), bb = new Map(); let unit = 0, curRb = null; const S = { tex: 0, buf: 0, rb: 0, peak: 0, unknown: new Set() };
  const top = () => { const t = S.tex + S.buf + S.rb; if (t > S.peak) S.peak = t; }, set = (m, k, key, n) => { if (!k) return; S[key] += n - (m.get(k) || 0); m.set(k, n); top(); }, bpp = (f) => { if (!(f in BPP)) S.unknown.add(f.toString(16)); return BPP[f] || 4; };
  const wrap = (n, f) => { const o = gl[n].bind(gl); gl[n] = (...a) => { const r = o(...a); f(a, r); return r; }; }, slot = (t) => unit + ':' + (t >= 0x8515 && t <= 0x851A ? 0x8513 : t), levels = (w, h, d, l, b, faces = 1) => { let s = 0; for (let i = 0; i < l; i++) s += Math.max(1, w >> i) * Math.max(1, h >> i) * d * b; return s * faces; };
  wrap('activeTexture', ([u]) => { unit = u; }); wrap('bindTexture', ([t, x]) => bound.set(slot(t), x));
  wrap('texStorage2D', ([t, l, f, w, h]) => { const x = bound.get(slot(t)); keep(x, w, h); set(tex, x, 'tex', levels(w, h, 1, l, bpp(f), t === 0x8513 ? 6 : 1)); });
  wrap('texStorage3D', ([t, l, f, w, h, d]) => set(tex, bound.get(slot(t)), 'tex', levels(w, h, d, l, bpp(f))));
  const parts = new Map(); wrap('texImage2D', (a) => { const x = bound.get(slot(a[0])); if (!x) return; const long = a.length > 6, w = long ? a[3] : a[5].width, h = long ? a[4] : a[5].height, p = parts.get(x) || new Map(); if (!a[1]) keep(x, w, h); p.set(a[0] + ':' + a[1], w * h * bpp(a[2])); parts.set(x, p); let s = 0; for (const v of p.values()) s += v; set(tex, x, 'tex', s); });
  wrap('texImage3D', (a) => { const x = bound.get(slot(a[0])); set(tex, x, 'tex', a[3] * a[4] * a[5] * bpp(a[2])); });
  wrap('bindBuffer', ([t, b]) => bb.set(t, b)); wrap('bindVertexArray', () => bb.delete(0x8893)); wrap('bufferData', ([t, d]) => set(buf, bb.get(t), 'buf', typeof d === 'number' ? d : d ? d.byteLength : 0));
  wrap('bindRenderbuffer', ([, r]) => { curRb = r; }); wrap('renderbufferStorage', ([, f, w, h]) => { keep(curRb, w, h); set(rb, curRb, 'rb', w * h * bpp(f)); }); wrap('renderbufferStorageMultisample', ([, s, f, w, h]) => { keep(curRb, w, h); set(rb, curRb, 'rb', w * h * bpp(f) * Math.max(1, s)); });
  const del = (n, m, k) => wrap(n, ([x]) => { if (x && m.has(x)) { S[k] -= m.get(x); m.delete(x); } parts.delete(x); }); del('deleteTexture', tex, 'tex'); del('deleteBuffer', buf, 'buf'); del('deleteRenderbuffer', rb, 'rb');
  const held = new Map() /* what is drawn into: its width and height */, dims = new Map(), keep = (x, w, h) => { if (x) dims.set(x, [w, h]); };
  wrap('framebufferTexture2D', (a) => { if (a[3]) held.set(a[3], tex); }); wrap('framebufferRenderbuffer', (a) => { if (a[3]) held.set(a[3], rb); });
  for (const n of ['deleteTexture', 'deleteRenderbuffer']) wrap(n, ([x]) => { held.delete(x); dims.delete(x); });
  // The share that grows with the window: everything drawn into that has the picture's own shape, at any scale.
  const view = (W, H) => { let s = 0; for (const [x, m] of held) { const d = dims.get(x); if (d && d[0] > 64 && Math.abs(d[0] * H - d[1] * W) <= 2 * Math.max(W, H)) s += m.get(x) || 0; } return s / 1048576; };
  const mb = (n) => +(n / 1048576).toFixed(1); return { view, get mb() { return { tex: mb(S.tex), geo: mb(S.buf), msaa: mb(S.rb), total: mb(S.tex + S.buf + S.rb), peak: mb(S.peak) }; }, get list() { return [["tex", tex], ["buf", buf], ["rb", rb]].map(([k, m]) => k + " " + [...m.values()].sort((a, b) => b - a).slice(0, 24).map(mb).join(" ")); }, resetPeak() { S.peak = S.tex + S.buf + S.rb; }, unknown: S.unknown };
}
