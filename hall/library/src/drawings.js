// What is inside the books that can be taken. Every drawing and every word is ours. All are drawn on one canvas, two pages wide.
export const PAGE = { w: 768, h: 536 };
const { w: W, h: H } = PAGE, INK = '#2a190d', TAU = Math.PI * 2, clamp = (x) => Math.min(1, Math.max(0, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const FONT = '"Iowan Old Style","Palatino Linotype",Palatino,Georgia,serif', HAND = '"Snell Roundhand","Segoe Script","Dancing Script",cursive';
const h1 = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

function words(g, title, lines, x, y, size = 33) {
  g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = `600 40px ${FONT}`; title.forEach((s, i) => g.fillText(s, x, y + i * 44, 336));
  const y0 = y + title.length * 44; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 60, y0 - 18); g.quadraticCurveTo(x, y0 - 8, x + 60, y0 - 18); g.stroke();
  g.font = `italic ${size}px ${FONT}`; lines.forEach((s, i) => g.fillText(s, x, y0 + 32 + i * 40, 336));
}
const wash = (g, c, a = .5) => { g.globalAlpha = a; g.fillStyle = c; g.fill(); g.globalAlpha = 1; };
const pen = (g, w = 2.4) => { g.strokeStyle = INK; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(); };

function leaf(g, x, y, a, s, c = '#4c7a34') {
  if (s < .5) return; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(s * .3, -s * .42, s * .8, -s * .3, s, 0); g.bezierCurveTo(s * .75, s * .24, s * .3, s * .34, 0, 0); wash(g, c, .62); pen(g, 2);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(s * .86, -s * .02); for (let i = 1; i < 5; i++) { const q = s * i * .18; g.moveTo(q, 0); g.lineTo(q + s * .12, -s * .15); g.moveTo(q, 0); g.lineTo(q + s * .12, s * .12); } pen(g, 1.1); g.restore();
}
function plant(g, t) {
  words(g, ['The Creeping', 'Inkvine'], ['Grows while you look.', 'So look away', 'now and then.'], 196, 92);
  const p = ease(0, 1, t / 13) * .75 + clamp(t / 13) * .25, X = (u) => u < .5 ? 640 - 90 * Math.sin(u * 7) - 90 * u : 640 - 90 * Math.sin(3.5) - 45 - (u - .5) * 1010, Y = (u) => u < .5 ? 470 - 800 * u + 30 * Math.sin(u * 14) : 70 + 30 * Math.sin(7) + ease(.5, 1, u) * 410 - 40 * Math.sin((u - .5) * 13), sway = (u) => 3 * Math.sin(t * 1.4 + u * 9);
  g.beginPath(); for (let i = 0; i < 7; i++) { g.moveTo(640, 470); g.bezierCurveTo(640 + (i - 3) * 14, 488, 640 + (i - 3) * 24, 486, 640 + (i - 3) * 27 + 5 * Math.sin(i * 3), 512 + 5 * Math.cos(i * 5)); } pen(g, 1.8);
  // Up the right page, across the fold, then down between the words and the foot of the left page.
  const n = Math.max(2, Math.floor(p * 90)); g.beginPath(); for (let i = 0; i <= n; i++) { const u = i / 90; g[i ? 'lineTo' : 'moveTo'](X(u) + sway(u) * u, Y(u)); } g.strokeStyle = '#3e6a2c'; g.lineWidth = 8; g.lineCap = 'round'; g.globalAlpha = .75; g.stroke(); g.globalAlpha = 1; pen(g, 2);
  for (let k = 1; k < 19; k++) { const u = k / 19, s = ease(u, u + .13, p) * (u < .5 ? 70 : 46) * (.8 + .4 * h1(k)); const a = Math.atan2(Y(u + .01) - Y(u), X(u + .01) - X(u)) + (k % 2 ? 1 : -1) * 1.05 + .06 * Math.sin(t * 1.7 + k); leaf(g, X(u) + sway(u) * u, Y(u), a, s, k % 3 ? '#4c7a34' : '#7a8a30'); }
  const f = ease(.86, 1, p); if (f > 0) { const x = X(1) + sway(1), y = Y(1); for (let i = 0; i < 7; i++) { g.save(); g.translate(x, y); g.rotate(i / 7 * TAU + t * .05); g.beginPath(); g.ellipse(23 * f, 0, 21 * f, 9 * f, 0, 0, TAU); wash(g, '#a8322c', .8); pen(g, 1.6); g.restore(); } g.beginPath(); g.arc(x, y, 8 * f, 0, TAU); wash(g, '#d79a2a', 1); pen(g, 1.6); }
}

const KETTLE = [[-58, -20], [-40, 38], [30, 38], [48, -20], [-6, -34], [-58, -20], [-92, -46], [48, -20], [30, -74], [-34, -72]];
function stars(g, t) {
  words(g, ['The Winter', 'Sky'], ['with the Kettle rising.', '', 'It turns. If it stops,', 'please tell somebody.'], 192, 118, 32);
  const cx = 574, cy = 268, R = 168; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fillStyle = '#17244a'; g.fill(); pen(g, 3); g.beginPath(); g.arc(cx, cy, R + 13, 0, TAU); pen(g, 1.6);
  g.save(); g.translate(cx, cy); g.rotate(-t * .09); g.beginPath(); for (let i = 0; i < 72; i++) { const a = i / 72 * TAU, r = R + (i % 6 ? 6 : 0); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * (R + 13), Math.sin(a) * (R + 13)); } pen(g, 1.6);
  g.strokeStyle = '#8fa3d6'; g.lineWidth = 1; g.globalAlpha = .45; for (const r of [56, 112]) { g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } g.globalAlpha = 1;
  g.fillStyle = '#f7efd2'; for (let i = 0; i < 120; i++) { const a = h1(i) * TAU, r = Math.sqrt(h1(i + 200)) * (R - 8), s = .8 + 1.5 * h1(i + 400) ** 3 + .4 * Math.sin(t * 2 + i); g.beginPath(); g.arc(Math.cos(a) * r, Math.sin(a) * r, Math.max(.5, s), 0, TAU); g.fill(); }
  const draw = (l, x, y, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.strokeStyle = '#e9d79a'; g.lineWidth = 1.8 / k; g.beginPath(); l.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](...q)); g.stroke(); g.fillStyle = '#fff6d6'; for (const q of l) { g.beginPath(); g.arc(q[0], q[1], 4.6 / k, 0, TAU); g.fill(); } g.restore(); };
  draw(KETTLE, 18, -72, .1, .8); draw([[-60, 0], [-20, -16], [14, 6], [52, -10], [80, 18], [52, 34]], -60, 62, 2.2, .75); draw([[0, -40], [22, 0], [0, 40], [-22, 0], [0, -40]], 84, 60, .6, .8); g.restore();
  g.beginPath(); g.moveTo(cx, cy - R - 28); g.lineTo(cx - 9, cy - R - 8); g.lineTo(cx + 9, cy - R - 8); g.closePath(); wash(g, '#a8322c', .9); pen(g, 1.6);
}

// A sleeping dragon: one tapering tube wound round itself, its chin on its tail.
function dragon(g, t) {
  const br = Math.sin(t * 1.15), swell = 1 + .055 * br, N = 120, P = [];
  for (let i = 0; i <= N; i++) { const u = i / N, a = -2.62 + u * 6.75, k = 1 - .30 * ease(.5, 1, u) + .1 * ease(.2, 0, u); P.push([392 + Math.cos(a) * 250 * k, 232 + Math.sin(a) * 112 * k, 6 + 70 * Math.sin(Math.min(1, u * 1.18) * Math.PI) ** 1.25 * (1 + (swell - 1) * 2.2 * Math.sin(u * Math.PI)) + (u < .5 ? 16 * ease(0, .16, u) * (1 - u) : 0)]); }
  const nrm = (i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, tube = (a, b) => { g.beginPath(); for (let i = a; i <= b; i++) { const [x, y] = nrm(i); g[i > a ? 'lineTo' : 'moveTo'](P[i][0] + x * P[i][2], P[i][1] + y * P[i][2]); } for (let i = b; i >= a; i--) { const [x, y] = nrm(i); g.lineTo(P[i][0] - x * P[i][2], P[i][1] - y * P[i][2]); } g.closePath(); };
  const paper = '#d9c594', part = (a, b) => { for (let i = a + 2; i < b - 1; i += 4) { const [x, y] = nrm(i), r = P[i][2], s = 5 + r * .22; const bx = P[i][0] + x * r, by = P[i][1] + y * r, dx = y, dy = -x; g.beginPath(); g.moveTo(bx - dx * s * .6, by - dy * s * .6); g.lineTo(bx + x * s * 1.25 + dx * s * .3, by + y * s * 1.25 + dy * s * .3); g.lineTo(bx + dx * s * .6, by + dy * s * .6); wash(g, '#7c2f22', .8); pen(g, 1.6); }
    tube(a, b); g.fillStyle = paper; g.fill(); wash(g, '#8a3a28', .55); for (const s of [1, -1]) { g.beginPath(); for (let i = a; i <= b; i++) { const [x, y] = nrm(i); g[i > a ? 'lineTo' : 'moveTo'](P[i][0] + s * x * P[i][2], P[i][1] + s * y * P[i][2]); } pen(g, 2.6); }
    g.beginPath(); for (let i = a + 1; i < b; i += 2) { const [x, y] = nrm(i), r = P[i][2]; for (let q = -.55; q < .85; q += 9 / Math.max(9, r)) { const px = P[i][0] + x * r * q, py = P[i][1] + y * r * q; g.moveTo(px - y * 3, py + x * 3); g.quadraticCurveTo(px + x * 4, py + y * 4, px + y * 3, py - x * 3); } } pen(g, .9);
    g.beginPath(); for (let i = a; i <= b; i++) { const [x, y] = nrm(i), r = P[i][2] * -.66; g[i > a ? 'lineTo' : 'moveTo'](P[i][0] + x * r, P[i][1] + y * r); } pen(g, 1.3); };
  part(52, N); part(0, 60);
  const paw = (x, y, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.beginPath(); g.moveTo(40, -62); g.bezierCurveTo(-34, -72, -66, -14, -34, 18); g.lineTo(-74, 22); g.bezierCurveTo(-92, 24, -92, 40, -74, 40); g.lineTo(10, 40); g.bezierCurveTo(56, 36, 70, -30, 40, -62); g.fillStyle = paper; g.fill(); wash(g, '#8a3a28', .66); pen(g, 2.6); g.beginPath(); for (let i = 0; i < 3; i++) { g.moveTo(-84 + i * 15, 38); g.lineTo(-94 + i * 15, 48); g.lineTo(-74 + i * 15, 40); } g.moveTo(-34, 18); g.quadraticCurveTo(-18, 24, 0, 16); pen(g, 1.8); g.restore(); };
  paw(520, 306, -.12, 1 + .012 * br); paw(330, 262, .1, .62);
  g.save(); g.translate(388, 168 - 3 * br); g.scale(1, 1 + .03 * br); g.beginPath(); g.moveTo(-96, -22); g.bezierCurveTo(-40, -104, 80, -112, 176, -52); g.bezierCurveTo(140, -48, 128, -30, 122, -6); g.bezierCurveTo(92, -26, 66, -14, 52, 12); g.bezierCurveTo(22, -14, -10, -6, -24, 20); g.bezierCurveTo(-46, -8, -74, -14, -96, -22); g.fillStyle = paper; g.fill(); wash(g, '#6b2a20', .7); pen(g, 2.6); g.beginPath(); for (const [x, y, cx, cy] of [[176, -52, 40, -92], [122, -6, 30, -66], [52, 12, -10, -50], [-24, 20, -50, -30]]) { g.moveTo(-96, -22); g.quadraticCurveTo(cx, cy, x, y); } pen(g, 1.5); g.restore();
  const hx = P[N][0], hy = P[N][1] + 1.5 * br; g.save(); g.translate(hx + 8, hy + 6); g.rotate(.12); g.scale(1.25, 1.25);
  g.beginPath(); g.moveTo(-26, -20); g.bezierCurveTo(-52, -40, -70, -40, -88, -30); g.bezierCurveTo(-68, -28, -52, -18, -38, -4); g.closePath(); wash(g, '#cdb27c', 1); pen(g, 2);
  g.beginPath(); g.moveTo(-36, -8); g.bezierCurveTo(-30, -34, 6, -36, 26, -22); g.bezierCurveTo(50, -14, 76, -14, 92, -4); g.bezierCurveTo(100, 4, 94, 14, 82, 15); g.bezierCurveTo(50, 20, 10, 26, -18, 20); g.bezierCurveTo(-34, 14, -40, 4, -36, -8); g.fillStyle = paper; g.fill(); wash(g, '#8a3a28', .62); pen(g, 2.6);
  g.beginPath(); g.moveTo(90, 6); g.bezierCurveTo(60, 10, 40, 8, 14, 12); g.moveTo(2, -12); g.quadraticCurveTo(14, -4, 26, -11); g.moveTo(4, -15); g.quadraticCurveTo(14, -23, 28, -15); g.moveTo(80, -3); g.quadraticCurveTo(85, -7, 88, -2); for (let i = 0; i < 4; i++) { g.moveTo(34 + i * 12, 9); g.lineTo(37 + i * 12, 15); g.lineTo(40 + i * 12, 9); } pen(g, 1.8); g.restore();
  for (let k = 0; k < 3; k++) { const c = (t * .18 + k / 3) % 1; g.beginPath(); const x = hx + 128 + 30 * c, y = hy + 2 - 74 * c; g.arc(x, y, 5 + 13 * c, .4 + c * 3, 5.2 + c * 3); g.globalAlpha = Math.sin(c * Math.PI) * .7; pen(g, 2.2); g.globalAlpha = 1; }
  g.fillStyle = INK; g.textAlign = 'center'; g.font = `600 38px ${FONT}`; g.fillText('Dragon, asleep', 196, 468, 336); g.font = `italic 32px ${FONT}`; g.fillText('Drawn from life, from', 574, 450, 336); g.fillText('quite far away.', 574, 490, 336);
}

function potion(g, t) {
  words(g, ['A Cure for', 'Hiccups'], ['Stir nine times.', 'Hiccup.', 'Begin again.'], 192, 150);
  const cx = 552, cy = 356, hue = 95 + 60 * Math.sin(t * .22), liq = `hsl(${hue} 45% 40%)`, body = () => { g.beginPath(); g.moveTo(cx - 96, cy - 74); g.bezierCurveTo(cx - 128, cy + 20, cx - 84, cy + 92, cx, cy + 92); g.bezierCurveTo(cx + 84, cy + 92, cx + 128, cy + 20, cx + 96, cy - 74); };
  for (let i = 0; i < 5; i++) { const x = cx - 56 + i * 28, h = 26 + 12 * Math.sin(t * 7 + i * 2.1); g.beginPath(); g.moveTo(x - 13, 508); g.quadraticCurveTo(x - 12, 508 - h * .6, x + 3 * Math.sin(t * 5 + i), 508 - h * 1.35); g.quadraticCurveTo(x + 14, 508 - h * .5, x + 13, 508); wash(g, '#c4551c', .75); pen(g, 1.5); } g.beginPath(); g.moveTo(cx - 92, 510); g.lineTo(cx + 92, 510); pen(g, 3);
  g.save(); body(); g.closePath(); g.clip(); g.beginPath(); g.moveTo(cx - 140, cy + 100); for (let x = -140; x <= 140; x += 8) g.lineTo(cx + x, cy - 34 + 4 * Math.sin(x * .06 + t * 3) + 2.5 * Math.sin(x * .13 - t * 4)); g.lineTo(cx + 140, cy + 100); wash(g, liq, .72);
  for (let i = 0; i < 16; i++) { const c = (t * (.22 + .2 * h1(i)) + h1(i + 30)) % 1; g.beginPath(); g.arc(cx - 76 + 152 * h1(i + 60) + 5 * Math.sin(t * 3 + i), cy + 84 - 116 * c, (3 + 9 * h1(i + 9)) * (.5 + .5 * c), 0, TAU); wash(g, '#efe3bb', .55); pen(g, 1.5); } g.restore(); body(); pen(g, 4);
  g.beginPath(); g.ellipse(cx, cy - 74, 104, 15, 0, 0, TAU); g.moveTo(cx - 108, cy - 20); g.arc(cx - 122, cy - 24, 15, .4, 5.6); g.moveTo(cx + 108, cy - 20); g.arc(cx + 122, cy - 24, 15, 2.8, 8.2); pen(g, 3);
  const s = Math.sin(t * 2.1) * 44; g.beginPath(); g.moveTo(cx + s * .4, cy - 40); g.lineTo(cx + 34 + s, cy - 214); pen(g, 8); g.beginPath(); g.moveTo(cx + s * .4, cy - 40); g.lineTo(cx + 34 + s, cy - 214); g.strokeStyle = '#b08a54'; g.lineWidth = 4; g.stroke();
  for (let i = 0; i < 4; i++) { const c = (t * .13 + i / 4) % 1; g.beginPath(); g.arc(cx - 66 + i * 34 + 14 * Math.sin(c * 6 + i), cy - 92 - 150 * c, 6 + 12 * c, 0, TAU * .8); g.globalAlpha = .6 * Math.sin(c * Math.PI); pen(g, 2); g.globalAlpha = 1; }
}

const LINES = [['Oh. A reader.', 'I was not expecting', 'anybody.'], ['Clean hands?', 'Hold them up.', 'Hmm.'], ['There is nothing', 'written in me.', 'I like it that way.']];
function blank(g, t) {
  const D = 8.5, k = Math.floor(t / D) % LINES.length, u = t % D; let n = Math.floor(u * 15) + 5; g.globalAlpha = 1 - ease(D - 1.3, D - .2, u); g.fillStyle = '#1c2036'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `42px ${HAND}`;
  LINES[k].forEach((s, i) => { const q = s.slice(0, Math.max(0, n)); if (q) g.fillText(q, 446, 206 + i * 62, 290); n -= s.length + 5; }); g.globalAlpha = 1;
}

function snail(g, t) {
  words(g, ['The Common', 'Snail'], ['At full speed.'], 192, 118); g.font = `italic 32px ${FONT}`; ['Nothing happens on', 'the next page either.'].forEach((s, i) => g.fillText(s, 576, 132 + i * 40, 336));
  const x = 90 + (t * 15) % 640, q = Math.sin(t * 2.4), y = 452; g.beginPath(); g.moveTo(34, y + 4); g.lineTo(x - 60, y + 4); g.strokeStyle = '#8d9a86'; g.lineWidth = 9; g.globalAlpha = .5; g.lineCap = 'round'; g.stroke(); g.globalAlpha = 1; g.beginPath(); g.moveTo(24, y + 9); g.lineTo(744, y + 9); pen(g, 1.4);
  g.beginPath(); g.moveTo(x - 82 - 5 * q, y + 6); g.bezierCurveTo(x - 40, y - 16, x + 10, y - 20, x + 40, y - 26); g.bezierCurveTo(x + 56, y - 60, x + 84 + 3 * q, y - 60, x + 86 + 3 * q, y - 34); g.bezierCurveTo(x + 86, y - 8, x + 70, y + 6, x + 50, y + 6); g.closePath(); wash(g, '#b79a62', .8); pen(g, 2.6);
  for (const s of [0, 1]) { const ex = x + 74 + s * 16 + 5 * Math.sin(t * 1.3 + s * 2), ey = y - 92 + 7 * Math.sin(t * .9 + s); g.beginPath(); g.moveTo(x + 70 + s * 9, y - 54); g.quadraticCurveTo(x + 70 + s * 14, y - 74, ex, ey); pen(g, 3); g.beginPath(); g.arc(ex, ey, 5, 0, TAU); g.fillStyle = INK; g.fill(); }
  g.beginPath(); g.arc(x - 8, y - 56 + q, 56, 0, TAU); g.fillStyle = '#d9c594'; g.fill(); wash(g, '#9c5a26', .65); pen(g, 3); g.beginPath(); for (let i = 0; i <= 90; i++) { const a = .7 + i / 90 * TAU * 2.6, r = 54 * (1 - i / 92); g[i ? 'lineTo' : 'moveTo'](x - 8 + Math.cos(a) * r, y - 56 + q + Math.sin(a) * r); } pen(g, 2.8);
  g.beginPath(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; g.moveTo(x - 8 + Math.cos(a) * 54, y - 56 + q + Math.sin(a) * 54); g.lineTo(x - 8 + Math.cos(a + .1) * 42, y - 56 + q + Math.sin(a + .1) * 42); } pen(g, 1.1);
}

function eye(g, t) {
  const cx = W / 2, cy = 212, b = t % 5.3, blink = 1 - ease(.0, .12, b) * (1 - ease(.14, .32, b)), op = ease(.3, 1.6, t) * blink, px = 104 * Math.max(-1, Math.min(1, 3 * Math.sin(t * .5 + .7))), py = 10 * Math.sin(t * .37), up = -150 * op + 14, dn = 96 * op + 14;
  const lids = () => { g.beginPath(); g.moveTo(cx - 262, cy + 18); g.bezierCurveTo(cx - 130, cy + up, cx + 130, cy + up, cx + 262, cy + 6); g.bezierCurveTo(cx + 130, cy + dn, cx - 130, cy + dn, cx - 262, cy + 18); };
  g.save(); lids(); g.clip(); g.fillStyle = '#efe4c4'; g.fillRect(0, 0, W, H); g.beginPath(); for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, y = cy - 40 + i * 6; g.moveTo(cx + s * 250, y); g.quadraticCurveTo(cx + s * 200, y + 8 * Math.sin(i), cx + s * (150 - 20 * h1(i)), y + 14 * Math.sin(i * 2)); } g.strokeStyle = '#a8443a'; g.lineWidth = 1.4; g.stroke();
  g.beginPath(); g.arc(cx + px, cy + py, 84, 0, TAU); wash(g, '#6d7a2a', .85); pen(g, 4); g.beginPath(); for (let i = 0; i < 70; i++) { const a = i / 70 * TAU, r = 40 + 14 * h1(i); g.moveTo(cx + px + Math.cos(a) * r, cy + py + Math.sin(a) * r); g.lineTo(cx + px + Math.cos(a) * 81, cy + py + Math.sin(a) * 81); } pen(g, 1.6);
  g.beginPath(); g.arc(cx + px, cy + py, 34 + 5 * Math.sin(t * .8), 0, TAU); g.fillStyle = '#0d0805'; g.fill(); g.beginPath(); g.arc(cx + px + 22, cy + py - 26, 10, 0, TAU); g.fillStyle = '#fff8e2'; g.fill(); g.restore(); lids(); pen(g, 5);
  const Q = (u, m) => [(1 - u) ** 3 * (cx - 262) + 3 * (1 - u) ** 2 * u * (cx - 130) + 3 * (1 - u) * u * u * (cx + 130) + u ** 3 * (cx + 262), (1 - u) ** 3 * (cy + 18) + 3 * (1 - u) * u * (cy + m) + u ** 3 * (cy + 6)]; g.beginPath(); for (let i = 1; i < 26; i++) { const u = i / 26, [x, y] = Q(u, up), [x2, y2] = Q(u, dn), a = (u - .5) * 60; g.moveTo(x, y); g.quadraticCurveTo(x + a * .3, y - 20, x + a, y - 34 - 10 * h1(i)); g.moveTo(x2, y2); g.lineTo(x2 + a * .4, y2 + 14); } pen(g, 2.4);
  g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(cx - 236 + k * 14, cy - 34 - k * 15); g.bezierCurveTo(cx - 120, cy + up - 34 - k * 13, cx + 120, cy + up - 34 - k * 13, cx + 240 - k * 14, cy - 42 - k * 15); } pen(g, 1.4);
  g.fillStyle = INK; g.textAlign = 'center'; g.font = `600 38px ${FONT}`; g.fillText('On Being Read', 192, 440, 336); g.font = `italic 32px ${FONT}`; g.fillText('It has been reading', 576, 432, 336); g.fillText('you since the door.', 576, 472, 336);
}

export const DRAW = { plant, stars, dragon, potion, blank, snail, eye };
export function draw(g, name, t) { const p = g.createLinearGradient(0, 0, W, 0); p.addColorStop(0, '#cdb682'); p.addColorStop(.12, '#dfcb9a'); p.addColorStop(.46, '#dcc895'); p.addColorStop(.5, '#b39a69'); p.addColorStop(.54, '#dcc895'); p.addColorStop(.88, '#e2cf9f'); p.addColorStop(1, '#cbb27c'); g.fillStyle = p; g.fillRect(0, 0, W, H); g.save(); DRAW[name](g, t); g.restore(); }
