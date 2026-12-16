// The notice board and the loose papers, drawn once into one picture. Every word is ours; none is from the books.
import * as L from './layout.js';
export const SHEET_V = [.69, 1.0];
export function drawNotices(N = 1024) {
  const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), r = L.rng(12), k = N / 1024;
  g.fillStyle = '#5b3d22'; g.fillRect(0, 0, N, N);
  // cork
  for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${90 + r() * 70},${55 + r() * 45},${25 + r() * 25},${.25 + r() * .3})`; g.fillRect(r() * N, r() * 690 * k, 2 * k, 2 * k); }
  const paper = (x, y, w, h, rot, tone = '#d9c79c') => { g.save(); g.translate(x * k, y * k); g.rotate(rot); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 10 * k; g.shadowOffsetY = 5 * k; g.fillStyle = tone; g.fillRect(-w / 2 * k, -h / 2 * k, w * k, h * k); g.shadowColor = 'transparent'; const gr = g.createLinearGradient(0, -h / 2 * k, 0, h / 2 * k); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(90,60,20,.22)'); g.fillStyle = gr; g.fillRect(-w / 2 * k, -h / 2 * k, w * k, h * k); return { done() { g.restore(); } }; };
  const text = (s, x, y, size, opt = {}) => { g.fillStyle = opt.col || '#2a1a0e'; g.font = `${opt.italic ? 'italic ' : ''}${opt.bold ? 'bold ' : ''}${size * k}px Georgia, "Times New Roman", serif`; g.textAlign = opt.align || 'center'; g.fillText(s, x * k, y * k); };
  const pin = (x, y, col = '#8a1a12') => { g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc((x + 3) * k, (y + 4) * k, 7 * k, 0, 7); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(x * k, y * k, 6.5 * k, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.arc((x - 2) * k, (y - 2) * k, 2 * k, 0, 7); g.fill(); };
  const lines = (x, y, w, n, lh = 14) => { g.strokeStyle = 'rgba(40,25,12,.75)'; g.lineWidth = 1.6 * k; for (let i = 0; i < n; i++) { g.beginPath(); let px = x - w / 2; g.moveTo(px * k, (y + i * lh) * k); const end = x - w / 2 + w * (.6 + .4 * r()); while (px < end) { px += 3; g.lineTo(px * k, (y + i * lh + Math.sin(px * .9 + i) * 2.2 * r()) * k); if (r() < .07) { px += 6; g.moveTo(px * k, (y + i * lh) * k); } } g.stroke(); } };
  let p;
  // the board is crowded: older slips half covered, curled and torn, layered under the rest
  for (let i = 0; i < 16; i++) { const x = 40 + r() * 944, y = 30 + r() * 620, w = 90 + r() * 120, h = 70 + r() * 110; p = paper(x, y, w, h, (r() - .5) * .3, ['#cdb98a', '#d8c79e', '#bfa877', '#e0d2ae'][i % 4]); g.save(); g.translate(0, -h / 2 + 22); lines(0, 0, w - 30, Math.max(2, (h / 16) | 0), 14); g.restore();
    if (r() < .5) { g.fillStyle = 'rgba(30,18,8,.7)'; g.beginPath(); g.moveTo(w / 2 * k, -h / 2 * k); g.lineTo((w / 2 - 22) * k, -h / 2 * k); g.lineTo(w / 2 * k, (-h / 2 + 26) * k); g.fill(); } p.done(); pin(x + (r() - .5) * 30, y - h / 2 + 10, ['#8a1a12', '#24406a', '#b08a20', '#2a6a2a'][i % 4]); }
  p = paper(640, 640, 220, 90, .04, '#e4d6b2'); text('Has anyone seen', 0, -12, 17, { italic: true }); text('my Charms notes?', 0, 14, 17, { italic: true }); p.done(); pin(640, 600);
  p = paper(90, 620, 150, 110, -.1, '#d0bd8f'); text('Wizard chess', 0, -16, 17, { bold: true }); text('challengers wanted', 0, 10, 14, { italic: true }); p.done(); pin(90, 572, '#24406a');
  p = paper(180, 150, 250, 190, -.04); text('QUIDDITCH', 0, -50, 30, { bold: true }); text('Practice on Saturday', 0, -12, 21, { italic: true }); text('seven o\'clock, before breakfast', 0, 16, 17); text('bring your own broom', 0, 44, 17, { italic: true }); p.done(); pin(180, 62);
  p = paper(470, 175, 280, 260, .03, '#e2d3ad'); text('HOGSMEADE', 0, -80, 34, { bold: true, col: '#5a1208' }); text('the visit is on the last', 0, -38, 19); text('Saturday of the month', 0, -14, 19); lines(0, 24, 200, 4, 18); text('Permission slips to your Head of House', 0, 108, 13, { italic: true }); p.done(); pin(470, 52); pin(470, 302, '#b08a20');
  p = paper(760, 130, 210, 170, .06, '#cdbb8e'); text('LOST', 0, -42, 30, { bold: true }); text('one toad', 0, -10, 22, { italic: true }); text('answers to nothing', 0, 18, 16); text('please return him', 0, 42, 16); p.done(); pin(760, 52, '#24406a');
  p = paper(905, 330, 170, 230, -.05); text('FOR SALE', 0, -78, 22, { bold: true }); lines(0, -48, 130, 8, 16); text('ask in the dormitory', 0, 96, 12, { italic: true }); p.done(); pin(905, 222);
  p = paper(215, 420, 300, 200, .025, '#e8dcb8'); text('Chocolate Frog cards', 0, -58, 22, { italic: true }); text('to swap', 0, -30, 20, { italic: true }); lines(0, -2, 240, 4, 17); text('see me by the fire', 0, 80, 14); p.done(); pin(110, 330); pin(330, 335, '#b08a20');
  p = paper(560, 470, 250, 220, -.02, '#d4c398'); text('A reminder', 0, -78, 22, { bold: true }); text('from the caretaker\'s office:', 0, -52, 15, { italic: true }); lines(0, -22, 200, 6, 17); p.done(); pin(560, 366, '#24406a');
  p = paper(820, 560, 230, 170, .05, '#dccb9f'); text('TESTERS WANTED', 0, -40, 22, { bold: true, col: '#6a1a0a' }); text('a small fee paid', 0, -10, 17, { italic: true }); text('no questions asked', 0, 14, 17, { italic: true }); text('apply to the twins', 0, 50, 15); p.done(); pin(820, 480, '#2a6a2a');
  p = paper(360, 620, 190, 120, -.07, '#c8b585'); text('Gobstones', 0, -18, 22, { italic: true }); text('Thursdays, after supper', 0, 14, 15); p.done(); pin(360, 565);
  // loose papers for the tables: an essay, a page of star charts, a scorched snap card
  const sx = (i) => i * 256, sy = 708, sw = 256, sh = 316;
  g.fillStyle = '#d9c597'; g.fillRect(sx(1), sy, sw, sh); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,80,30,${r() * .08})`; g.fillRect(sx(1) + r() * sw, sy + r() * sh, 4, 4); } g.save(); g.translate(sx(1) + 128, sy + 30); lines(0, 0, 200, 16, 17); g.restore();
  g.fillStyle = '#d3be8c'; g.fillRect(sx(2), sy, sw, sh); g.strokeStyle = 'rgba(40,25,12,.7)'; g.lineWidth = 1.5; g.beginPath(); g.arc(sx(2) + 128, sy + 130, 90, 0, 7); g.stroke(); for (let i = 0; i < 40; i++) { g.fillStyle = '#2a1a0e'; g.beginPath(); g.arc(sx(2) + 128 + (r() - .5) * 160, sy + 130 + (r() - .5) * 160, 1.5 + r() * 2, 0, 7); g.fill(); } g.save(); g.translate(sx(2) + 128, sy + 250); lines(0, 0, 200, 4, 15); g.restore();
  g.fillStyle = '#e8dcc0'; g.fillRect(sx(0), sy, sw, sh); g.strokeStyle = '#6a1208'; g.lineWidth = 8; g.strokeRect(sx(0) + 14, sy + 14, sw - 28, sh - 28); g.fillStyle = '#6a1208'; g.font = 'bold 90px Georgia, serif'; g.textAlign = 'center'; g.fillText('7', sx(0) + 128, sy + 190); const sg = g.createRadialGradient(sx(0) + 200, sy + 60, 5, sx(0) + 200, sy + 60, 140); sg.addColorStop(0, 'rgba(10,5,0,.95)'); sg.addColorStop(.5, 'rgba(60,30,5,.6)'); sg.addColorStop(1, 'rgba(60,30,5,0)'); g.fillStyle = sg; g.fillRect(sx(0), sy, sw, sh);
  g.fillStyle = '#1c120a'; g.fillRect(sx(3), sy, sw, sh);
  return c;
}
