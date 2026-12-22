import { M, hash } from './build.js'; import { puff } from './tearoom.js';

const TAU = Math.PI * 2;

// The top room of the owl tower: perches in rings up the wall and on into the roof, owls on them, nearly all asleep, and straw over the floor with a few small bones in it. Nothing stands on the floor, so three people and more have it all.
export function roost(g, t, wins) {
  const [cx, cz] = t.c, y = t.top, roof = t.top + t.topH, C = (a, r, h) => [cx + Math.cos(a) * r, h, cz + Math.sin(a) * r];
  const blocked = (a) => (((t.end - a) % TAU + TAU) % TAU) < t.hole + .12 || wins.some(w => Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))) < .2);
  const coneR = (h) => { const r0 = t.r1 + .05, r1 = t.r1 * .55, h0 = roof - 4.4, h1 = roof - 1.4; return h < h0 ? t.r1 : r0 + (r1 - r0) * (h - h0) / (h1 - h0); };
  const beam = (p, q, w, col) => { const d = [q[0] - p[0], q[2] - p[2]], l = Math.hypot(...d), n = [-d[1] / l * w, d[0] / l * w], c = (o, e, v) => [o[0] + n[0] * e, o[1] + v, o[2] + n[1] * e]; g.quad(c(p, -1, w), c(q, -1, w), c(q, 1, w), c(p, 1, w), M.WOOD, col, [0, 1, 0]); g.quad(c(p, 1, -w), c(q, 1, -w), c(q, -1, -w), c(p, -1, -w), M.WOOD, col, [0, -1, 0]); for (const e of [-1, 1]) g.quad(c(p, e, -w), c(q, e, -w), c(q, e, w), c(p, e, w), M.WOOD, col, [n[0] * e / w, 0, n[1] * e / w]); };
  const FEATHER = [[.42, .32, .22], [.36, .30, .26], [.50, .40, .28], [.28, .22, .17], [.55, .52, .48]];
  let n = 0; const live = [];
  // Levels: the lowest is above the head of anyone walking under it, the rest go up into the roof.
  for (const [i, h] of [2.3, 2.95, 3.6, 4.25, 4.85, 5.45, 6.0, 6.5].map((h, i) => [i, y + h])) {
    const r = coneR(h + .1) - .32, steps = Math.max(10, Math.round(r * TAU / .9)), col = [.30, .22, .15].map(v => v * (1 - i * .05));
    for (let k = 0; k < steps; k++) { const a = k / steps * TAU + i * .21, b = (k + 1) / steps * TAU + i * .21; if (blocked(a) || blocked(b) || i < 4 && (blocked((a + b) / 2))) continue;
      beam(C(a, r, h), C(b, r, h), .03, col); if (k % 2 === 0) beam(C(a, r, h - .04), C(a, coneR(h) - .02, h - .04), .025, col);
      // owls along this length, nearly all with heads sunk into their shoulders
      for (const u of [.09, .25, .42, .58, .75, .91]) { const s = hash('owl' + i + k + u); if (s > .88) continue; const e = a + (b - a) * u, p = C(e, r, h + .03), in_ = Math.atan2(cz - p[2], cx - p[0]), big = .8 + .5 * hash('sz' + n), col2 = s < .05 ? [.88, .88, .86] : FEATHER[Math.floor(hash('c' + n) * FEATHER.length)], awake = hash('w' + n) < .08, yaw = Math.PI / 2 - in_; n++;
        // a handful low enough to be watched are left out here and drawn moving by owls.js
        if (i < 4 && live.length < 12 && hash('lv' + n) < .065) { live.push({ p, yaw, big, col: col2, white: s < .05 }); continue; }
        puff(g, [p[0], p[1] + .13 * big, p[2]], [.09 * big, .14 * big, .085 * big], yaw, 1, M.CLOTH, col2, [7, 5]);
        puff(g, [p[0] + Math.cos(in_) * .01, p[1] + (awake ? .3 : .26) * big, p[2] + Math.sin(in_) * .01], [.075 * big, .065 * big, .07 * big], yaw, 1, M.CLOTH, col2.map(v => v * 1.08), [7, 5]);
        if (awake) for (const e2 of [-1, 1]) { const q = [p[0] + Math.cos(in_) * .065 * big - Math.sin(in_) * e2 * .03 * big, p[1] + .31 * big, p[2] + Math.sin(in_) * .065 * big + Math.cos(in_) * e2 * .03 * big]; puff(g, q, [.017, .017, .017], 0, 1, M.POLISH, [.95, .72, .12], [5, 3]); } } } }
  // Straw over the floor, thickest against the wall where it has been swept.
  for (let k = 0; k < 48; k++) { const a = t.end + k / 48 * (TAU - t.hole - .05), b = t.end + (k + 1) / 48 * (TAU - t.hole - .05), c = [.39, .33, .21].map(v => v * (.85 + .3 * hash('fl' + k))); g.quad(C(a, t.r0 * .9, y + .003), C(a, t.r1, y + .003), C(b, t.r1, y + .003), C(b, t.r0 * .9, y + .003), M.CLOTH, c, [0, 1, 0]); }
  for (let k = 0; k < 2600; k++) { const a = hash('sa' + k) * TAU; if (blocked(a)) continue; const rr = t.r0 + .15 + (t.r1 - t.r0 - .2) * Math.sqrt(hash('sr' + k)), p = C(a, rr, y + .004 + hash('sy' + k) * .02), d = hash('sd' + k) * TAU, l = .10 + .12 * hash('sl' + k), w = .009, q = [p[0] + Math.cos(d) * l, p[1], p[2] + Math.sin(d) * l], s = [-Math.sin(d) * w, Math.cos(d) * w], c = (hash('so' + k) < .3 ? [.50, .47, .41] : [.60, .51, .33]).map(v => v * (.7 + .5 * hash('sc' + k)));
    g.quad([p[0] - s[0], p[1], p[2] - s[1]], [q[0] - s[0], q[1], q[2] - s[1]], [q[0] + s[0], q[1], q[2] + s[1]], [p[0] + s[0], p[1], p[2] + s[1]], M.CLOTH, c, [0, 1, 0]); }
  // Droppings splashed white under the perches, and moulted feathers in the straw.
  for (let k = 0; k < 160; k++) { const a = hash('da' + k) * TAU; if (blocked(a)) continue; const p = C(a, t.r1 - .15 - .7 * Math.pow(hash('dr' + k), 2), y + .022), r = .02 + .05 * hash('dz' + k), d = hash('dd' + k) * TAU, e = .5 + .5 * hash('de' + k), u = [Math.cos(d) * r, Math.sin(d) * r], v = [-Math.sin(d) * r * e, Math.cos(d) * r * e], c = [.74, .73, .69].map(x => x * (.75 + .3 * hash('dc' + k)));
    g.quad([p[0] - u[0] - v[0], p[1], p[2] - u[1] - v[1]], [p[0] + u[0] - v[0], p[1], p[2] + u[1] - v[1]], [p[0] + u[0] + v[0], p[1], p[2] + u[1] + v[1]], [p[0] - u[0] + v[0], p[1], p[2] - u[1] + v[1]], M.CLOTH, c, [0, 1, 0]); }
  for (let k = 0; k < 40; k++) { const a = hash('fa' + k) * TAU; if (blocked(a)) continue; const p = C(a, t.r0 + .3 + (t.r1 - t.r0 - .4) * hash('fr' + k), y + .024), d = hash('fd' + k) * TAU, l = .07 + .06 * hash('fz' + k), w = .018, q = [p[0] + Math.cos(d) * l, p[1], p[2] + Math.sin(d) * l], s = [-Math.sin(d) * w, Math.cos(d) * w], c = FEATHER[Math.floor(hash('fc' + k) * FEATHER.length)];
    g.quad([p[0] - s[0] * .3, p[1], p[2] - s[1] * .3], [q[0] - s[0], q[1], q[2] - s[1]], [q[0] + s[0], q[1], q[2] + s[1]], [p[0] + s[0] * .3, p[1], p[2] + s[1] * .3], M.CLOTH, c, [0, 1, 0]); }
  // Small bones of mice and voles, left where they fell under the perches.
  for (let k = 0; k < 14; k++) { const a = hash('ba' + k) * TAU; if (blocked(a)) continue; const p = C(a, t.r1 - .35 - .5 * hash('br' + k), y + .012); puff(g, p, k % 4 ? [.035, .008, .008] : [.02, .016, .025], hash('bd' + k) * TAU, 1, M.PLAIN, [.80, .76, .66], [5, 3]); }
  return { n, live, c: [cx, cz], r: t.r1, y, wins: wins.map(a => [a, y + 1.15 + 1.35]) };
}
