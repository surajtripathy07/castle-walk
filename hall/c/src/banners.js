// Four house banners drawn from scratch on a canvas atlas: lion rearing in profile, coiled snake, displayed eagle, frontal badger.
const W = 512, H = 1792, G = '#c99a3e', S = '#b9bec4', BZ = '#c98d50', YE = '#d9a92f';
const HOUSES = [{ a: '#6a141b', b: '#530e15', m: G, d: lion }, { a: '#17563a', b: '#10432c', m: S, d: snake }, { a: '#2a55b4', b: '#1f4398', m: BZ, d: eagle }, { a: '#c08f22', b: '#17140f', m: YE, d: badger }];
export function bannerAtlas() {
  const c = document.createElement('canvas'); c.width = W * 4; c.height = H; const x = c.getContext('2d');
  HOUSES.forEach((h, i) => { x.save(); x.beginPath(); x.rect(i * W, 0, W, H); x.clip(); x.translate(i * W, 0); ground(x, h, i); x.translate(W / 2, 660); x.scale(...[[1.04, 1.26], [1.12, 1.3], [1.05, 1.28], [1.22, 1.5]][i]); h.d(x, h); x.restore(); });
  return c;
}
function ground(x, h, i) {
  x.fillStyle = h.a; x.fillRect(0, 0, W, H);
  if (i === 3) { x.fillStyle = h.b; x.fillRect(92, 0, W - 184, H); } else { x.fillStyle = h.b; for (const q of [92, W - 172]) x.fillRect(q, 0, 80, H); }
  x.globalAlpha = .16; x.strokeStyle = h.m; x.lineWidth = 3; for (let r = 0; r < 24; r++) for (let k = -1; k < 5; k++) { const cx = k * 128 + (r % 2) * 64, cy = r * 80; x.beginPath(); x.moveTo(cx, cy - 34); x.quadraticCurveTo(cx + 26, cy, cx, cy + 34); x.quadraticCurveTo(cx - 26, cy, cx, cy - 34); x.stroke(); x.beginPath(); x.arc(cx, cy, 6, 0, 7); x.stroke(); } x.globalAlpha = 1;
  x.fillStyle = h.m; for (const q of [26, W - 38]) x.fillRect(q, 0, 12, H); for (const q of [48, W - 52]) x.fillRect(q, 0, 4, H);
  for (const y of [70, 1250]) { x.fillRect(38, y, W - 76, 10); x.fillRect(38, y + 120, W - 76, 10); for (let k = 0; k < 7; k++) { const cx = 76 + k * 60; x.beginPath(); x.moveTo(cx, y + 24); x.lineTo(cx + 22, y + 65); x.lineTo(cx, y + 106); x.lineTo(cx - 22, y + 65); x.fill(); } }
  for (let k = 0; k < 3; k++) { const y = 1440 + k * 90; x.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, r = q % 2 ? 12 : 34 - k * 6; x.lineTo(W / 2 + Math.sin(a) * r, y + Math.cos(a) * r); } x.fill(); }
}
const both = (x, f) => { f(); x.save(); x.scale(-1, 1); f(); x.restore(); };
function path(x, p, fill) { x.beginPath(); x.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) x.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); x.closePath(); x.fillStyle = fill; x.fill(); }
// Tapered limb through [x, y, radius] points; the dark under-stroke keeps overlapping limbs apart at a distance.
function limb(x, h, pts, gap = 8) {
  const at = (i, k) => pts[Math.max(0, Math.min(pts.length - 1, i))][k], N = 26;
  for (const [c, g] of [[h.b, gap], [h.m, 0]]) { x.fillStyle = c; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j <= N; j++) { const t = j / N, q = [0, 1, 2].map(k => { const a = at(i - 1, k), b = at(i, k), d = at(i + 1, k), e = at(i + 2, k); return .5 * (2 * b + (d - a) * t + (2 * a - 5 * b + 4 * d - e) * t * t + (3 * b - a - 3 * d + e) * t * t * t); }); x.beginPath(); x.arc(q[0], q[1], Math.max(1, q[2] + g), 0, 7); x.fill(); } }
}
function lock(x, c, px, py, a, l, w) { x.save(); x.translate(px, py); x.rotate(a); path(x, [0, -w, l * .55, -w * 1.25, l, w * .55, l * .5, w * 1.1, 0, w, -w * .6, 0, 0, -w], c); x.restore(); }
function paw(x, h, px, py, a) { x.save(); x.translate(px, py); x.rotate(a); for (const q of [-.62, -.05, .52]) { x.save(); x.rotate(q); path(x, [8, -11, 34, -14, 38, 0, 34, 12, 8, 11, 4, 0, 8, -11], h.m); path(x, [33, -6, 50, -8, 58, 6, 44, 4, 33, 7, 33, 0, 33, -6], '#f0dfb4'); x.restore(); } x.restore(); }
function lion(x, h) {
  limb(x, h, [[78, 150, 16], [150, 168, 12], [186, 96, 10], [150, 28, 10], [128, -36, 10], [166, -92, 9]]); for (const [a, l] of [[-2.5, 58], [-1.9, 78], [-1.3, 84], [-.7, 62]]) lock(x, h.m, 164, -84, a, l, 13);
  limb(x, h, [[20, 130, 46], [-52, 176, 30], [-38, 232, 18], [-92, 262, 15]]); paw(x, h, -94, 262, 2.85);
  limb(x, h, [[-34, -40, 34], [-92, -44, 25], [-130, -78, 17], [-160, -84, 16]]); paw(x, h, -160, -84, -2.9);
  limb(x, h, [[62, 128, 58], [34, 40, 46], [-6, -44, 70], [-18, -92, 60]]);
  limb(x, h, [[66, 124, 56], [40, 196, 36], [84, 250, 19], [50, 296, 16], [22, 300, 17]]); paw(x, h, 20, 300, 3.05);
  // Mane: rings laid from the outside in, each lock swept back and down, with its own dark edge so the rows read.
  for (const [n, rx, ry, l, w] of [[11, 66, 88, 78, 22], [10, 48, 64, 66, 20], [8, 28, 38, 52, 17]]) for (let k = 0; k < n; k++) { const a = -2.05 + k / (n - 1) * 4.1, px = -8 + Math.cos(a) * rx, py = -138 + Math.sin(a) * ry, d = a + .42 * (1 - Math.abs(a) / 2.4) + (a < 0 ? .25 : .1); lock(x, h.b, px, py, d, l + 12, w + 7); lock(x, h.m, px, py, d, l, w); }
  limb(x, h, [[-14, -14, 42], [-72, 42, 29], [-124, 28, 18], [-160, 8, 17]]); paw(x, h, -160, 8, -2.95);
  x.save(); x.translate(-2, -14);
  const head = [-6, -206, -20, -236, -62, -228, -92, -222, -104, -198, -138, -190, -152, -178, -160, -164, -146, -156, -126, -150, -104, -150, -116, -138, -138, -132, -134, -112, -108, -104, -78, -98, -62, -96, -52, -118, -30, -150, -6, -206];
  x.save(); x.lineJoin = 'round'; x.strokeStyle = h.b; x.lineWidth = 16; x.beginPath(); x.moveTo(head[0], head[1]); for (let i = 2; i < head.length; i += 4) x.quadraticCurveTo(head[i], head[i + 1], head[i + 2], head[i + 3]); x.stroke(); x.restore(); path(x, head, h.m);
  path(x, [-104, -150, -116, -160, -138, -158, -122, -146, -100, -138, -92, -144, -104, -150], h.b); path(x, [-128, -148, -124, -138, -118, -134, -116, -144, -116, -150, -122, -150, -128, -148], '#f0dfb4');
  path(x, [-158, -172, -152, -190, -136, -188, -140, -174, -158, -172], h.b); path(x, [-98, -192, -82, -206, -66, -192, -80, -182, -98, -192], h.b); x.strokeStyle = h.b; x.lineWidth = 6; x.beginPath(); x.moveTo(-104, -206); x.quadraticCurveTo(-82, -220, -56, -202); x.stroke();
  path(x, [-40, -208, -44, -258, -14, -262, 6, -236, -8, -204, -24, -194, -40, -208], h.b); path(x, [-33, -210, -34, -248, -14, -251, -4, -234, -14, -210, -24, -202, -33, -210], h.m); path(x, [-27, -214, -27, -238, -14, -240, -14, -224, -27, -214], h.b); x.restore();
}
function snake(x, h) {
  const pt = (t) => { const a = t * 3.1416 * 3.15; return [Math.sin(a) * (150 - t * 24) * Math.min(1, .35 + t * 2.2), 250 - t * 450]; }, N = 260, w = (t) => 4 + 34 * Math.pow(Math.sin(Math.min(1, t * 1.06) * 1.5708), .75);
  for (const [c, k] of [[h.b, 1.35], [h.m, 1]]) { x.fillStyle = c; for (let i = 0; i <= N; i++) { const t = i / N, [px, py] = pt(t); x.beginPath(); x.arc(px, py, w(t) * k, 0, 7); x.fill(); } }
  x.fillStyle = h.b; for (let i = 14; i < N - 8; i += 11) { const t = i / N, [px, py] = pt(t), [qx, qy] = pt(t + .004); x.save(); x.translate(px, py); x.rotate(Math.atan2(qy - py, qx - px)); const s = w(t) * .62; x.beginPath(); x.moveTo(-s * .55, 0); x.lineTo(0, -s); x.lineTo(s * .55, 0); x.lineTo(0, s); x.fill(); x.restore(); }
  const [hx, hy] = pt(1); x.save(); x.translate(hx, hy); x.rotate(-.25); x.scale(-1, 1); path(x, [-46, 30, -70, -34, -10, -54, 60, -62, 106, -22, 112, 4, 84, 12, 40, 16, 10, 40, -20, 56, -46, 30], h.m); x.fillStyle = h.b; x.beginPath(); x.arc(34, -24, 10, 0, 7); x.fill(); x.strokeStyle = h.b; x.lineWidth = 5; x.beginPath(); x.moveTo(104, 0); x.quadraticCurveTo(60, 4, 34, 14); x.stroke(); x.strokeStyle = h.m; x.lineWidth = 6; x.beginPath(); x.moveTo(106, -4); x.lineTo(142, -2); x.lineTo(164, -18); x.moveTo(142, -2); x.lineTo(166, 14); x.stroke(); x.restore();
}
function eagle(x, h) {
  both(x, () => { for (let r = 0; r < 2; r++) for (let k = 0; k < 8; k++) { const a = -.28 + k * .30, l = (r ? 120 : 210) - Math.abs(k - 3) * (r ? 5 : 9); x.save(); x.translate(40 + (7 - k) * 10, -40 + (7 - k) * -7); x.rotate(a - 1.9 + .0); x.rotate(1.5708 + .55); path(x, [-15, 0, -20, l * .7, 0, l, 20, l * .7, 15, 0], r ? h.b : h.m); if (r) { x.scale(.78, .92); path(x, [-15, 0, -20, l * .7, 0, l, 20, l * .7, 15, 0], h.m); } x.restore(); } path(x, [10, -60, 90, -140, 150, -120, 140, -70, 60, 10, 20, 40, 10, -60], h.m);
    for (let k = 0; k < 3; k++) { x.save(); x.translate(6 + k * 5, 110); x.rotate(-.10 - k * .24); path(x, [-14, 0, -24, 90, 0, 128, 24, 90, 14, 0], h.b); x.scale(.8, .95); path(x, [-14, 0, -24, 90, 0, 128, 24, 90, 14, 0], h.m); x.restore(); }
    x.strokeStyle = h.m; x.lineWidth = 12; x.lineCap = 'round'; x.beginPath(); x.moveTo(34, 96); x.lineTo(74, 138); x.moveTo(74, 138); x.lineTo(60, 166); x.moveTo(74, 138); x.lineTo(84, 168); x.moveTo(74, 138); x.lineTo(106, 152); x.stroke(); });
  path(x, [0, -120, 62, -80, 54, 20, 44, 110, 0, 142, -44, 110, -54, 20, -62, -80, 0, -120], h.m);
  x.strokeStyle = h.b; x.lineWidth = 5; for (let r = 0; r < 6; r++) for (let k = -2; k <= 2; k++) { const cx = k * 19 + (r % 2) * 9.5; if (Math.abs(cx) > 40) continue; x.beginPath(); x.arc(cx, -50 + r * 26, 10, .2, 2.94); x.stroke(); }
  path(x, [-34, -96, -44, -190, 14, -196, 60, -190, 92, -150, 96, -122, 78, -118, 60, -134, 40, -130, 40, -110, 34, -90, 0, -80, -34, -96], h.m); x.fillStyle = h.b; x.beginPath(); x.arc(26, -158, 9, 0, 7); x.fill(); x.strokeStyle = h.b; x.lineWidth = 4; x.beginPath(); x.moveTo(84, -134); x.quadraticCurveTo(62, -146, 44, -138); x.stroke();
}
// Only three tones and no shape thinner than the mask stripe, so it survives at 40 pixels wide.
function badger(x, h) {
  const ink = '#0d0b08', pale = '#efe5c6';
  both(x, () => { x.beginPath(); x.arc(92, -128, 36, 0, 7); x.fillStyle = h.m; x.fill(); x.beginPath(); x.arc(92, -126, 19, 0, 7); x.fillStyle = ink; x.fill(); });
  path(x, [0, -156, 112, -158, 128, -66, 128, 10, 74, 74, 52, 150, 0, 158, -52, 150, -74, 74, -128, 10, -128, -66, -112, -158, 0, -156], h.m);
  path(x, [0, -146, 104, -148, 117, -64, 117, 6, 64, 70, 44, 138, 0, 146, -44, 138, -64, 70, -117, 6, -117, -64, -104, -148, 0, -146], pale);
  both(x, () => { path(x, [30, -147, 86, -142, 92, -66, 92, 0, 48, 66, 34, 96, 26, 92, 34, 0, 26, -66, 22, -110, 30, -147], ink); x.beginPath(); x.arc(58, -34, 13, 0, 7); x.fillStyle = h.m; x.fill(); x.beginPath(); x.arc(56, -33, 6, 0, 7); x.fillStyle = ink; x.fill(); });
  path(x, [-34, 104, 0, 86, 34, 104, 26, 138, 0, 144, -26, 138, -34, 104], ink);
}
