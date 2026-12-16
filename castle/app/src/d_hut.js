// The gamekeeper's cabin: one log room on a stone footing at the edge of the Forest, the front door toward the castle, the back door to the garden, the chimney on the Forest side; behind it the pumpkin patch, the vegetable rows and the tethering post.
// Every size is the visitor's: the visitor is about twice a man's height and far broader. The door is 3.7 m high and its latch is at 2 m; what stands inside is in h_room.js.
// Local metres from PLAN.hut: x from the back wall (Forest) to the front wall (castle), z across, y up from the floor.
import * as THREE from 'three'; import { STONE, WOOD, PLAIN, IRON as D_IRON, ROUGH, makeKit, propMaterial } from './d_kit.js'; import { PLAN } from './d_where.js';
import { kit, cabinMaterial, flames, hsh, tint, ST, WX, WY, WZ, CLOTH, BRASS, IRON, FLAME, MATTE, GLOW, IN } from './h_kit.js'; import { furnish, SPOT, SIZE } from './h_room.js';
// hx, hz: half the room inside. t: wall. top: wall height. door: [half width, height] of the front door. front, back: where the doors stand along their walls. smoke, hearth: chimney top and fire, local.
export const HUT = { hx: 5.6, hz: 4.1, t: .4, top: 4.5, ridge: 7.8, door: [.95, 3.7], front: -2.3, back: 3.0, backHalf: .9, patch: [-19.5, 3, 8, 5.5], veg: [-15, -9, 5, 3], smoke: [-6.6, 9.6, -1.5], hearth: [-5.0, -1.5], porch: 1.6 };
const R = .35; // the walker's own half width, as in the grounds

export async function hut({ G, far, g0, turn = async () => { } }) {
  // The cabin's outdoor things go into a kit and mesh of their own rather than the grounds' shared one, so joining them is a slice of this maker and not added to the grounds' last one.
  const KO = makeKit();
  const { x: cx, z: cz } = PLAN.hut, { hx, hz, t, top, ridge } = HUT, [dw, dh] = HUT.door, zF = HUT.front, zB = HUT.back, bw = HUT.backHalf, pd = HUT.porch, pb = 1.2;
  // The floor is a step above the ground at the back door; the land falls away toward the castle, so the front door stands at the head of a flight.
  const F = HUT.floor = g0(cx - hx - t - .6, cz + zB) + .2;
  const B = (x0, x1, y0, y1, z0, z1, col, k, skip) => KO.box(cx + x0, cx + x1, F + y0, F + y1, cz + z0, cz + z1, col, k, skip), P = (x, y, z) => [cx + x, F + y, cz + z];
  const KX = kit(), KN = kit(), KF = kit(), stone = [.13, .125, .115], logC = [.1, .07, .045], logIn = [.088, .062, .041], board = [.1, .072, .047];
  const block = (x0, x1, z0, z1) => G.walls.push([cx + x0, cx + x1, cz + z0, cz + z1]);

  // ---- Footing: a ring of stone under the logs. It has no top: the first log sits on it and the boards lie inside it, so nothing shares a plane with the floor.
  for (const s of [-1, 1]) { B(-hx - t - .12, hx + t + .12, -3.4, 0, Math.min(s * hz, s * (hz + t + .12)), Math.max(s * hz, s * (hz + t + .12)), stone, STONE, 'Yy'); B(Math.min(s * hx, s * (hx + t + .12)), Math.max(s * hx, s * (hx + t + .12)), -3.4, 0, -hz, hz, stone, STONE, 'YyzZ'); }
  G.floors.push([cx - hx - t, cx + hx + t, cz - hz - t, cz + hz + t, F, 1]);
  await turn('grounds: cabin footing');
  // ---- The floor: boards laid toward the fire, each its own piece with a dark joint round it, over one dark sheet a finger lower.
  { KN.at(cx, F, cz); KN.quad([-hx, -.014, hz], [hx, -.014, hz], [hx, -.014, -hz], [-hx, -.014, -hz], [.012, .009, .007], WX | IN, [0, 1, 0]); let z = -hz, row = 0;
    const wear = (x, z) => Math.min(1, Math.max(0, 1 - Math.hypot(x - 4.6, z - zF) / 2.6) + Math.max(0, 1 - Math.hypot((x + 3.2) * .8, z + 1.5) / 2.4) + .5 * Math.max(0, 1 - Math.hypot(x + 4.9, z - zB) / 2) + .35 * Math.max(0, 1 - Math.abs(z - zF) / 1.2) * (x > -3 ? 1 : 0));
    while (z < hz - .01) { let w = .2 + .09 * hsh(row, 11); if (hz - z - w < .2) w = hz - z; let x = -hx - 2.5 * hsh(row, 12); while (x < hx) { const l = 2.4 + 2.2 * hsh(row * 13 + Math.round(x * 3), 14), xa = Math.max(-hx, x) + .005, xb = Math.min(hx, x + l) - .005, c = tint([.15, .1, .058], .7 + .5 * hsh(row * 5 + Math.round(x * 7), 15)), z0 = z + .005, z1 = z + w - .005;
        if (xb > xa) KN.surf(Math.max(1, Math.ceil((xb - xa) / .55)), 1, (u, v) => [xa + (xb - xa) * u, 0, z1 - (z1 - z0) * v], (u, v) => { const X = xa + (xb - xa) * u, Z = z1 - (z1 - z0) * v, k = wear(X, Z) * (.6 + .5 * hsh(Math.round(X * 2), row)), soot = Math.max(0, 1 - Math.hypot(X + 3.9, (Z + 1.5) * .6) / 1.3); return [c[0] + (.23 - c[0]) * k * .55 - c[0] * soot * .5, c[1] + (.19 - c[1]) * k * .55 - c[1] * soot * .5, c[2] + (.14 - c[2]) * k * .55 - c[2] * soot * .5]; }, WX | IN); x += l; } z += w; row++; } }
  await turn('grounds: cabin floor');
  // ---- Walls of whole logs, laid crosswise at the corners. A wall is drawn in its own frame: u along it, w outward.
  const yX = Array.from({ length: 11 }, (_, i) => .2 + i * .41), yZ = Array.from({ length: 11 }, (_, i) => -.005 + i * .41), lr = .235;
  const WALLS = [
    { a: Math.PI / 2, ox: hx + t / 2, oz: 0, half: hz, ys: yX, k: WZ, open: [[-zF - dw, -zF + dw, -1, dh, 'door'], [-3.3, -2.1, 1.5, 2.9, 'drawn']] },   // front: u = -z
    { a: -Math.PI / 2, ox: -hx - t / 2, oz: 0, half: hz, ys: yX, k: WZ, open: [[zB - bw, zB + bw, -1, dh, 'door'], [.98, 1.78, 1.55, 2.75, 'open']] },    // back: u = z
    { a: Math.PI, ox: 0, oz: -hz - t / 2, half: hx, ys: yZ, k: WX, open: [[-2.3, -1.1, 1.5, 2.9, 'open']] },                                                // the fire-side long wall: u = -x
    { a: 0, ox: 0, oz: hz + t / 2, half: hx, ys: yZ, k: WX, open: [] }];
  const panes = [];
  for (const W of WALLS) { await turn('grounds: cabin wall'); KX.at(cx + W.ox, F, cz + W.oz, W.a); KN.at(cx + W.ox, F, cz + W.oz, W.a); KF.at(cx + W.ox, F, cz + W.oz, W.a); let li = 0;
    for (const y of W.ys) { li++; if (li % 4 === 0) await turn('grounds: cabin logs'); let cuts = [[-W.half - t, W.half + t]]; for (const o of W.open) if (y + .2 > o[2] && y - .2 < o[3]) cuts = cuts.flatMap(([a, b]) => o[0] > a && o[1] < b ? [[a, o[0]], [o[1], b]] : [[a, b]]);
      const cO = tint(logC, .75 + .45 * hsh(li, W.a + 3)), cI = tint(logIn, .72 + .5 * hsh(li, W.a + 7));       const rv = (U) => lr * (.93 + .16 * hsh(Math.round(U * .77), li + W.a * 3)) , yv = (U) => y + .014 * Math.sin(U * 1.1 + li * 2.3);
      for (const [a, b] of cuts) { const n = Math.max(1, Math.ceil((b - a) / 1.3)); KX.surf(n, 4, (u, v) => { const q = (v - .5) * Math.PI, U = a + (b - a) * u, r = rv(U); return [U, yv(U) + Math.sin(q) * r, Math.cos(q) * r]; }, (u, v) => tint(cO, .8 + .4 * hsh(Math.round((a + (b - a) * u) * 1.4), li)), W.k); const ia = Math.max(a, -W.half), ib = Math.min(b, W.half), ni = Math.max(1, Math.ceil((ib - ia) / 1.3)); if (ib > ia + .01) KN.surf(ni, 4, (u, v) => { const q = (v - .5) * Math.PI, U = ia + (ib - ia) * u, r = rv(U); return [U, yv(U) + Math.sin(q) * r, -Math.cos(q) * r]; }, (u, v) => tint(cI, .8 + .4 * hsh(Math.round((ia + (ib - ia) * u) * 1.4), li + 5)), W.k | IN);
        // clay and moss pressed into the joint above this log
        if (y < 4.0) { const ym = y + .205, n2 = Math.max(1, Math.ceil((b - a) / 1.1)); for (let i = 0; i < n2; i++) { const ua = a + (b - a) * i / n2, ub = a + (b - a) * (i + 1) / n2, m = hsh(Math.round(ua * 3), li + 9); KX.quad([ua, ym - .06, .135], [ub, ym - .06, .135], [ub, ym + .06, .135], [ua, ym + .06, .135], m > .7 ? [.05, .075, .035] : tint([.15, .135, .11], .7 + .5 * m), MATTE, [0, 0, 1]); if (ub > -W.half && ua < W.half) KN.quad([Math.max(ua, -W.half), ym - .06, -.135], [Math.min(ub, W.half), ym - .06, -.135], [Math.min(ub, W.half), ym + .06, -.135], [Math.max(ua, -W.half), ym + .06, -.135], tint([.12, .105, .085], .7 + .5 * m), MATTE | IN, [0, 0, -1]); } } }
      for (const s of [-1, 1]) KX.tube([[s * (W.half + t - .02), y, 0], [s * (W.half + t + .3 + .12 * hsh(li, s + W.a)), y, 0]], lr - .01, tint(cO, 1.25), W.k, 8); }
    if (W.k === WX) { KX.rbox(-W.half - t, W.half + t, 4.28, 4.5, 0, .15, .03, tint(logC, .9), WX, 'z'); KN.rbox(-W.half, W.half, 4.28, 4.56, -.15, 0, .03, tint(logIn, .7), WX | IN, 'Z'); }
    for (const o of W.open) { const [u0, u1, y0, y1, kind] = o, wo = t / 2 + .07, fr = .13, fc = tint(board, 1.15), fi = tint(logIn, .8);
      if (kind === 'door') { for (const [a, b] of [[u0 - fr, u0], [u1, u1 + fr]]) { KX.rbox(a, b, 0, y1 + fr, 0, wo, .02, fc, WY, 'z'); KN.rbox(a, b, 0, y1 + fr, -wo, 0, .02, fi, WY | IN, 'Z'); } KX.rbox(u0 - fr - .1, u1 + fr + .1, y1, y1 + .22, 0, wo + .03, .02, fc, WX, 'z'); KN.rbox(u0 - fr - .1, u1 + fr + .1, y1, y1 + .22, -wo - .03, 0, .02, fi, WX | IN, 'Z'); KN.rbox(u0, u1, 0, .05, -t / 2 - .04, t / 2 + .1, .02, tint(logIn, .9), WX | IN, 'y'); continue; }
      for (const [a, b, c, d] of [[u0 - fr, u0, y0 - fr, y1 + fr], [u1, u1 + fr, y0 - fr, y1 + fr], [u0, u1, y0 - fr, y0], [u0, u1, y1, y1 + fr]]) { KX.rbox(a, b, c, d, 0, wo, .018, fc, WY, 'z'); KN.rbox(a, b, c, d, -wo, 0, .018, fi, WY | IN, 'Z'); }
      KN.rbox(u0 - fr - .06, u1 + fr + .06, y0 - fr - .05, y0 - fr + .01, -wo - .16, -wo + .02, .012, fi, WX | IN); // the sill, deep enough for a jug
      KX.box((u0 + u1) / 2 - .022, (u0 + u1) / 2 + .022, y0, y1, .02, .065, tint(board, .8), WY); KX.box(u0, u1, (y0 + y1) / 2 - .022, (y0 + y1) / 2 + .022, .02, .065, tint(board, .8), WY);
      // curtains on a rod: thin stuff, so the fire shows through them from outside
      const wc = -wo - .1, ry = y1 + .2, gap = kind === 'drawn' ? .09 : .56, wid = u1 - u0 + .3, check = (u, v) => (Math.floor(u * 9) + Math.floor(v * 12)) % 2 ? [.46, .13, .09] : [.5, .4, .25];
      KN.tube([[u0 - .28, ry, wc], [u1 + .28, ry, wc]], .022, tint(logIn, .7), W.k | IN, 5); KN.flat = true;
      for (const s of [-1, 1]) { const e0 = s < 0 ? u0 - .15 : u1 + .15 - wid * (1 - gap) / 2, e1 = e0 + wid * (1 - gap) / 2; KN.surf(12, 6, (u, v) => [e0 + (e1 - e0) * u + .02 * Math.sin(v * 5 + u * 3) * v, ry - .02 - v * (y1 - y0 + .55), wc - .03 - (.035 + .03 * v) * Math.sin(u * 3.1416 * (kind === 'drawn' ? 7 : 9) + s) - .01 * v], check, GLOW | IN); } KN.flat = false;
      KF.quad([u0, y0, -.03], [u1, y0, -.03], [u1, y1, -.03], [u0, y1, -.03], [.62, .3, .1], FLAME | IN, [0, 0, 0]); panes.push([W, (u0 + u1) / 2, (y0 + y1) / 2]); } }
  await turn('grounds: cabin walls');

  // ---- Gables of upright boards, the roof of split shingles with deep eaves, and inside it the beams the visitor hangs things from.
  { KX.at(cx, F, cz); KN.at(cx, F, cz); const sl = (ridge - top) / (hz + t), ov = .85, exF = hx + t + .75, exB = hx + t + .5, roofY = (z) => ridge - Math.abs(z) * sl;
    for (const s of [-1, 1]) { const xo = s * (hx + t / 2 + .09), xi = s * (hx + t / 2 - .09), n = 20; for (let i = 0; i < n; i++) { const za = -(hz + t) + 2 * (hz + t) * i / n, zb = za + 2 * (hz + t) / n, c = tint(board, .8 + .35 * hsh(i, s + 20)); KX.quad([xo, top - .1, za + .012], [xo, top - .1, zb - .012], [xo, roofY(zb - .012), zb - .012], [xo, roofY(za + .012), za + .012], c, WY, [s, 0, 0]); KN.quad([xi, top - .1, za + .012], [xi, top - .1, zb - .012], [xi, roofY(zb) - .1, zb - .012], [xi, roofY(za) - .1, za + .012], tint(logIn, .55 + .3 * hsh(i, s + 21)), WY | IN, [-s, 0, 0]); }
      KX.quad([xo - s * .02, top - .1, -(hz + t)], [xo - s * .02, top - .1, hz + t], [xo - s * .02, ridge, .001], [xo - s * .02, ridge, -.001], [.01, .008, .006], WY, [s, 0, 0]); KN.quad([xi + s * .02, top - .1, -(hz + t)], [xi + s * .02, top - .1, hz + t], [xi + s * .02, ridge - .1, .001], [xi + s * .02, ridge - .1, -.001], [.01, .008, .006], WY | IN, [-s, 0, 0]);
      KX.rbox(Math.min(xo, xo + s * .07), Math.max(xo, xo + s * .07), top - .16, top + .04, -(hz + t), hz + t, .015, tint(board, 1.1), WZ); }
    for (const s of [-1, 1]) { // one slope: courses of shingles from the eave up, each lapped over the one below
      const zE = s * (hz + t + ov), yE = top - ov * sl, len = Math.hypot(hz + t + ov, ridge - yE), nrm = [0, 1 / Math.hypot(1, sl), s * sl / Math.hypot(1, sl)], nc = 15, at = (q, lift = 0) => [zE - s * (hz + t + ov) * q, yE + (ridge - yE) * q + lift]; void len;
      for (let i = 0; i < nc; i++) { let x = -exB, j = 0; while (x < exF - .01) { let w = .34 + .3 * hsh(i * 31 + j, s + 40); if (exF - x - w < .2) w = exF - x; const q0 = i / nc - .012 * hsh(i * 17 + j, 41), q1 = (i + 1.25) / nc, [z0, y0] = at(Math.max(0, q0), .07), [z1, y1] = at(Math.min(1, q1), .012), c = tint([.085, .072, .058], .65 + .6 * hsh(i * 7 + j, s + 42)); KX.quad([x + .008, y0, z0], [x + w - .008, y0, z0], [x + w - .008, y1, z1], [x + .008, y1, z1], c, WY, nrm); KX.quad([x + .008, y0 - .06, z0 + s * .02], [x + w - .008, y0 - .06, z0 + s * .02], [x + w - .008, y0, z0], [x + .008, y0, z0], tint(c, .6), WY); x += w; j++; } }
      // the roof's underside: dark boards between the rafters; and the edge boards at eave and gable
      KX.quad([-exB, yE - .02, zE], [exF, yE - .02, zE], [exF, ridge - .02, 0], [-exB, ridge - .02, 0], [.03, .022, .015], WY, [0, -nrm[1], -nrm[2]]);
      KN.quad([-hx, top - .12, s * (hz + .0)], [hx, top - .12, s * (hz + .0)], [hx, ridge - .14, 0], [-hx, ridge - .14, 0], [.05, .034, .02], WX | IN, [0, -nrm[1], -nrm[2]]);
      for (const xg of [-exB, exF]) KX.beam([xg, yE + .02, zE], [xg, ridge - .06, s * .02], .07, .16, tint(board, .9), WY, [1, 0, 0]);
      for (const x of [-4.2, -2.8, -1.4, 0, 1.4, 2.8, 4.2]) KN.beam([x, top - .05, s * (hz - .02)], [x, ridge - .28, s * .06], .16, .2, tint(logIn, .6), WY | IN, [1, 0, 0]);
      KN.beam([-hx, top + (ridge - top) * .5 - .16, s * hz * .5], [hx, top + (ridge - top) * .5 - .16, s * hz * .5], .18, .18, tint(logIn, .55), WX | IN); }
    KX.rbox(-exB, exF, ridge - .02, ridge + .1, -.14, .14, .03, [.06, .05, .04], WX);
    for (const x of [-4.2, -1.4, 1.4, 4.2]) { KN.rbox(x - .16, x + .16, top - .22, top + .1, -hz, hz, .035, tint(logIn, .62 + .2 * hsh(x, 50)), WZ | IN); KN.rbox(x - .09, x + .09, top + .1, ridge - .4, -.09, .09, .02, tint(logIn, .55), WY | IN); for (const s of [-1, 1]) KN.beam([x, top + .1, s * 2.0], [x, ridge - 1.0, s * .1], .12, .12, tint(logIn, .5), WY | IN, [1, 0, 0]); }
    KN.rbox(-hx, hx, ridge - .46, ridge - .22, -.12, .12, .03, tint(logIn, .5), WX | IN); }
  await turn('grounds: cabin roof');

  // ---- The chimney outside the back wall: rubble, broad at the foot, stepped in to a stack that clears the ridge.
  { KX.at(cx, F, cz); const [b0, b1] = SPOT.breastZ, xo = -hx - t - 1.2, xi = -hx - t + .02; let y = g0(cx - hx - t - .6, cz - 1.5) - F - .4, row = 0; while (y < 9.4) { const h = .36 + .2 * hsh(row, 60), y1 = Math.min(9.4, y + h), k = y1 < 3.2 ? 0 : Math.min(1, (y1 - 3.2) / 2.2), z0 = b0 + .6 + k * 1.15, z1 = b1 - .6 - k * 1.15, xa = xo + k * .18; let z = z0, i = 0;
      while (z < z1 - .01) { let w = .45 + .5 * hsh(row * 7 + i, 61); if (z1 - z - w < .3) w = z1 - z; KX.box(xa - .06 * hsh(row, i + 62), xi, y, y1 - .015, z, z + w - .015, tint([.16, .15, .135], .7 + .5 * hsh(row, i + 63)), ST, 'X'); z += w; i++; } y = y1; row++; }
    KX.rbox(xo - .02, xi + .1, 9.4, 9.62, -2.72, -.28, .04, [.12, .115, .105], ST); block(-hx - t - 1.25, -hx - t, b0 + .55, b1 - .55); }

  // ---- What stands inside
  KN.at(cx, F, cz); const room = await furnish({ K: KN, cx, cz, F, hx, hz, top, ridge, turn });

  // ---- Outside the front door, as the visitor keeps them: a crossbow leaning on the logs and a pair of galoshes a child could stand in.
  { KX.at(cx + hx + t + .1, F - .035, cz + zF + dw + .4, 0); const wood = [.16, .1, .05];
    KX.beam([.16, .02, 0], [.02, 1.7, .0], .1, .07, wood, WY, [0, 0, 1]); KX.beam([.15, .02, 0], [.19, .42, 0], .16, .09, wood, WY, [0, 0, 1]); { const pts = []; for (let i = 0; i <= 8; i++) { const q = (i / 8 - .5) * 2; pts.push([.05 + .16 * q * q, 1.55 - .1 * q * q, q * .62]); } KX.tube(pts, [.022, .03, .036, .04, .042, .04, .036, .03, .022], [.1, .07, .04], WZ, 5); KX.tube([pts[0], [.1, 1.1, 0], pts[8]], .006, [.4, .38, .3], MATTE, 3, false); }
    for (const [x, z, a] of [[.42, -.2, .3], [.58, .18, -.2]]) { KX.at(cx + hx + t + x, F - .035, cz + zF + dw + .4 + z, a); KX.lathe(0, 0, [[0, .17], [.06, .19], [.5, .17], [.68, .2], [.7, .19], [.66, .15], [.1, .14], [.08, 0]], (j) => tint([.03, .035, .03], j > 4 ? .4 : 1), MATTE, 9, false); KX.surf(6, 4, (u, v) => { const q = u * 3.1416; return [-.02 + v * .42, .01 + Math.sin(q) * (.2 - .06 * v) * (1 - .25 * v), Math.cos(q) * (.18 - .03 * v)]; }, [.03, .035, .03], MATTE); } }
  await turn('grounds: cabin outside');

  // ---- Landings and steps. The landings are slabs a thumb below the sill, so no two faces share a plane at the doors.
  const stair = (s, zc, hw, depth, most = 14) => { const x0 = s * (hx + t + .12), xe = s * (hx + t + depth), sw = hw - .5, go = .46; B(Math.min(x0, xe), Math.max(x0, xe), -3.4, -.035, zc - hw, zc + hw, stone.map(c => c * 1.05), ROUGH, 'y');
    let n = 1; for (; n < most; n++) if ((F - .035 - g0(cx + xe + s * n * go, cz + zc)) / n <= .2) break; const rise = Math.min(.2, (F - .035 - g0(cx + xe + s * n * go, cz + zc)) / n);
    // a few rough stones to each step, none quite level with its neighbour
    for (let i = 0; i < n; i++) { const a = xe + s * i * go, b = xe + s * (i + 1) * go, y = -.035 - (i + 1) * rise; let z = zc - sw - .1 * hsh(i, 71), q = 0; while (z < zc + sw) { const z1 = Math.min(zc + sw + .1 * hsh(i, 72), z + .55 + .8 * hsh(i, 73 + q)), lip = .05 * hsh(i, 80 + q), d = .022 * (hsh(i, 90 + q) - .5); B(Math.min(a, b + s * lip), Math.max(a, b + s * lip), -3.4, y + d, z + .012, z1 - .012, stone.map(c => c * (.8 + .5 * hsh(i, 100 + q))), ROUGH, 'y'); z = z1; q++; } }
    const xs = xe + s * n * go, top0 = F - .035 - n * rise; G.floors.push([cx + Math.min(xe, xs), cx + Math.max(xe, xs), cz + zc - sw, cz + zc + sw, (x) => F - .035 - Math.min(n, Math.floor(Math.abs(x - cx - xe) / go) + 1) * rise, 1]); G.floors.push([cx + Math.min(x0, xe), cx + Math.max(x0, xe), cz + zc - hw, cz + zc + hw, F - .035, 1]);
    // Where the land falls away faster than a few steps can follow, earth is banked up to the foot of them and a trodden way runs down the bank.
    let end = xs; if (top0 - g0(cx + xs, cz + zc) > .12) { const fall = .23, sm = (a, b, v) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); }, bank = (X, Z) => { const w = 1 - sm(sw + .7, sw + 3.4, Math.abs(Z - cz - zc)); return w * (top0 - .01 - Math.max(0, s * (X - cx - xs)) * fall) + (1 - w) * (g0(X, Z) - .35); };
      while (Math.abs(end - xs) < 14 && bank(cx + end, cz + zc) > g0(cx + end, cz + zc) - .05) end += s * .5; end += s * .5; const xa = Math.min(x0, end), xb = Math.max(x0, end), za = zc - sw - 3.4, zb = zc + sw + 3.4, nx = Math.ceil((xb - xa) / .7), nz = 20;
      for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const X0 = cx + xa + (xb - xa) * i / nx, X1 = cx + xa + (xb - xa) * (i + 1) / nx, Z0 = cz + za + (zb - za) * j / nz, Z1 = cz + za + (zb - za) * (j + 1) / nz, zm = Math.abs((Z0 + Z1) / 2 - cz - zc), k = .93 + .14 * hsh(i * 7 + j, 120), col = zm < .75 ? [.036 * k, .031 * k, .022 * k] : [.02 * k, .028 * k, .014 * k]; if (bank((X0 + X1) / 2, (Z0 + Z1) / 2) < g0((X0 + X1) / 2, (Z0 + Z1) / 2) - .6) continue; KO.quad([X0, bank(X0, Z1), Z1], [X1, bank(X1, Z1), Z1], [X1, bank(X1, Z0), Z0], [X0, bank(X0, Z0), Z0], col, ROUGH, [0, 1, 0]); }
      G.floors.push([cx + xa, cx + xb, cz + za, cz + zb, (X, Z) => Math.max(g0(X, Z), bank(X, Z)), 1]); HUT.bank = [xa, xb, za, zb]; }
    // a log rail on each side of the landing
    for (const q of [-1, 1]) { const z = zc + q * (hw - .1); for (const x of [x0 + s * .15, xe - s * .12]) KO.drum(cx + x, cz + z, [[F - .04, .09], [F + 1.25, .075]], [.08, .06, .04], WOOD, 6); KO.limb(P(x0 + s * .1, 1.1, z), P(xe - s * .08, 1.12, z), .06, .055, [.085, .062, .042], WOOD, 6); KO.limb(P(x0 + s * .1, .55, z), P(xe - s * .08, .57, z), .05, .05, [.085, .062, .042], WOOD, 6); block(Math.min(x0, xe), Math.max(x0, xe), z - .08, z + .08); }
    return end; };
  const frontEnd = stair(1, zF, 1.75, pd, 4), backEnd = stair(-1, zB, 1.5, pb); HUT.frontEnd = frontEnd; HUT.backEnd = backEnd;
  // solid walls for the walker outside and the broom: the four sides with the two doorways left open
  block(-hx - t, hx + t, -hz - t, -hz); block(-hx - t, hx + t, hz, hz + t); block(hx, hx + t, -hz, zF - dw); block(hx, hx + t, zF + dw, hz); block(-hx - t, -hx, -hz, zB - bw); block(-hx - t, -hx, zB + bw, hz);
  // a rain barrel under the fire-side window, where the visitor washes
  { const x = cx + 1.7, z = cz - hz - t - .62, y = g0(x, z); KO.drum(x, z, [[y - .2, .46], [y + .5, .56], [y + 1.05, .56], [y + 1.5, .47]], [.07, .055, .04], WOOD, 12); for (const h of [.3, 1.25]) KO.drum(x, z, [[y + h, .57], [y + h + .07, .57]], [.02, .02, .022], D_IRON, 12, false); KO.drum(x, z, [[y + 1.42, .44], [y + 1.43, .0]], [.01, .014, .02], PLAIN, 12); G.posts.push([x, z, .58]); }
  await turn('grounds: cabin steps');
  // ---- The doors. Each leaf is one solid slab with boards planted on both faces, ledged and braced inside, hung on iron straps, with a ring to lift the latch at the height of the visitor's hand.
  const mat = cabinMaterial(far), doors = [];
  const leaf = (len, inner) => { const K = kit(), h = dh - .05, n = 6, bw_ = len / n, c0 = [.085, .058, .036]; K.box(-.035, .035, .02, h, .0, len - .012, tint(c0, .35), WY | IN);
    for (const side of [-1, 1]) { const k = side === inner ? WY | IN : WY, xa = side > 0 ? .035 : -.052, xb = side > 0 ? .052 : -.035; for (let i = 0; i < n; i++) K.rbox(xa, xb, .02, h, i * bw_ + .004, (i + 1) * bw_ - .016, .006, tint(side === inner ? [.12, .08, .046] : c0, .78 + .4 * hsh(i, len + side)), k, side > 0 ? 'x' : 'X');
      if (side === inner) { for (const y of [.42, h * .5, h - .42]) K.rbox(side > 0 ? .052 : -.1, side > 0 ? .1 : -.052, y - .12, y + .12, .05, len - .06, .012, [.1, .066, .038], WZ | IN, side > 0 ? 'x' : 'X'); for (const [ya, yb] of [[.54, h * .5 - .12], [h * .5 + .12, h - .54]]) K.beam([side * .076, ya, len - .16], [side * .076, yb, .16], .048, .2, [.095, .062, .036], WY | IN, [1, 0, 0]);
        // the latch bar and its keeper, and the bolt
        K.rbox(side > 0 ? .1 : -.14, side > 0 ? .14 : -.1, SIZE.latch - .05, SIZE.latch + .05, len - .62, len - .02, .01, [.14, .095, .05], WZ | IN); K.box(side > 0 ? .1 : -.16, side > 0 ? .16 : -.1, SIZE.latch - .09, SIZE.latch + .09, len - .34, len - .28, [.03, .03, .032], IRON | IN); K.tube([[side * .12, 2.45, len - .5], [side * .12, 2.45, len - .04]], .022, [.03, .03, .032], IRON | IN, 6); for (const z of [len - .46, len - .2]) K.box(side > 0 ? .1 : -.15, side > 0 ? .15 : -.1, 2.4, 2.5, z - .03, z + .03, [.03, .03, .032], IRON | IN); }
      else { for (const y of [.5, h * .5, h - .5]) { K.box(side > 0 ? .052 : -.068, side > 0 ? .068 : -.052, y - .055, y + .055, .0, len * .72, [.028, .028, .03], IRON); K.tri([side * .06, y - .055, len * .72], [side * .06, y + .055, len * .72], [side * .06, y, len * .72 + .16], [.028, .028, .03], IRON, [side, 0, 0]); K.tube([[side * .06, y - .09, .015], [side * .06, y + .09, .015]], .03, [.028, .028, .03], IRON, 6); }
        // the ring: an iron plate, a ring as wide as a dinner plate
        K.box(side > 0 ? .052 : -.066, side > 0 ? .066 : -.052, SIZE.latch - .16, SIZE.latch + .16, len - .4, len - .16, [.028, .028, .03], IRON); const pts = []; for (let i = 0; i <= 12; i++) { const q = i / 12 * 6.2832; pts.push([side * (.085 + .012 * Math.cos(q)), SIZE.latch - .13 + Math.cos(q) * .13, len - .28 + Math.sin(q) * .13]); } K.tube(pts, .016, [.05, .05, .052], IRON, 5, false); K.tube([[side * .06, SIZE.latch + .02, len - .28], [side * .1, SIZE.latch + .02, len - .28]], .02, [.03, .03, .032], IRON, 5); } }
    return K; };
  for (const [s, zc, half, hz_, inner, base, swing] of [[1, zF, dw, zF - dw, -1, 0, -1.62], [-1, zB, bw, zB + bw, -1, Math.PI, -1.56]]) { const K = leaf(half * 2, inner), m = new THREE.Mesh(K.geometry(), mat); m.position.set(cx + s * (hx + t / 2), F + .05, cz + hz_); m.rotation.y = base; m.frustumCulled = false; m.onBeforeRender = () => { mat.uniforms.uAjar.value = 1; mat.uniformsNeedUpdate = true; }; m.onAfterRender = () => { mat.uniforms.uAjar.value = 0; mat.uniformsNeedUpdate = true; }; far.S.add(m); far.hideInMirror.push(m); doors.push({ m, s, zc, half, len: half * 2, hx: s * (hx + t / 2), hz: hz_, base, swing, open: 0, want: 0, held: 0, push: 0, pts: [] }); }
  await turn('grounds: cabin leaves');
  const leafPts = (d) => { const a = d.base + d.swing * d.open * d.open * (3 - 2 * d.open), dx = Math.sin(a), dz = Math.cos(a); d.a = a; d.pts = [.32, .78, 1.24, 1.7].filter(q => q < d.len).map(q => [d.hx + dx * q, d.hz + dz * q, .2]); }; for (const d of doors) leafPts(d);
  await turn('grounds: cabin doors');

  // ---- The meshes: the outside always; the inside only near, with warm panes standing in for it from far off.
  const mk = (K) => { const m = new THREE.Mesh(K.geometry(), mat); m.frustumCulled = false; far.S.add(m); far.hideInMirror.push(m); return m; }, outer = mk(KX); await turn('grounds: cabin mesh'); const inner = mk(KN); await turn('grounds: cabin mesh'); const glow = mk(KF); G.hutInner = inner; glow.visible = false; const fire = flames(far, furnish.cards); far.S.add(fire); far.hideInMirror.push(fire); HUT.tris = KX.count() + KN.count() + KF.count(); G.hutTris = [KX.count(), KN.count(), KF.count()];
  { const U = mat.uniforms; U.uRoom.value.set(cx, cz, hx + t / 2, hz + t / 2); U.uRoof.value.set(F, F + ridge, (ridge - top) / (hz + t)); U.uFire.value.set(cx + SPOT.fire[0], F + SPOT.fire[1], cz + SPOT.fire[2]); U.uLan.value.set(cx + SPOT.lantern[0], F + SPOT.lantern[1], cz + SPOT.lantern[2]); room.boxes.slice(0, 8).forEach((b, i) => { U.uB0.value[i].set(cx + b[0], F + b[1], cz + b[2], 1); U.uB1.value[i].set(cx + b[3], F + b[4], cz + b[5], b[6]); });
    panes.slice(0, 3).forEach(([W, u, y], i) => { const co = Math.cos(W.a), si = Math.sin(W.a); U.uPane.value[i].set(cx + W.ox + u * co, F + y, cz + W.oz - u * si); }); }
  await turn('grounds: cabin meshes');
  // firelight falls out of the front window and the door onto the landing
  G.lamps.push({ p: [cx + hx + t + 1.0, F + 1.9, cz + 2.6, 7], c: [.5, .22, .07] });

  // ---- Walking. Inside the walls and on the landings the cabin answers for itself: walls, furniture, and the two leaves wherever they stand.
  const inPorch = (x, z) => (x >= hx + t && x < hx + t + pd && Math.abs(z - zF) < 1.75) || (x <= -hx - t && x > -hx - t - pb && Math.abs(z - zB) < 1.5);
  const zone = { noMirror: true,
    in: (X, Z) => { const x = X - cx, z = Z - cz; return (Math.abs(x) < hx + t && Math.abs(z) < hz + t) || inPorch(x, z); },
    floor: () => F,
    free: (X, Z, OX, OZ) => { const x = X - cx, z = Z - cz, ox = OX - cx, oz = OZ - cz; if (!zone.in(X, Z)) return true;
      const roomOK = Math.abs(x) < hx - .06 - R && Math.abs(z) < hz - .06 - R, fDoor = x > hx - R - .45 && x < hx + t + .02 && Math.abs(z - zF) < dw - R + .04, bDoor = x < -hx + R + .45 && x > -hx - t - .02 && Math.abs(z - zB) < bw - R + .04, fPorch = x >= hx + t && Math.abs(z - zF) < 1.75 - .18 - R, bPorch = x <= -hx - t && Math.abs(z - zB) < 1.5 - .18 - R;
      if (!(roomOK || fDoor || bDoor || fPorch || bPorch)) return false;
      for (const r of room.rects) if (x > r[0] - R * .8 && x < r[1] + R * .8 && z > r[2] - R * .8 && z < r[3] + R * .8) return false;
      for (const q of room.circles) if ((x - q[0]) ** 2 + (z - q[1]) ** 2 < (q[2] + R * .8) ** 2) return false;
      if (x > hx + t && z > zF + dw + .2 && x < hx + t + .75) return false; // the crossbow and the boots
      // a leaf stops the visitor unless it has swung onto the visitor: then the visitor may only step away from it
      for (const d of doors) for (const q of d.pts) { const dn = Math.hypot(x - q[0], z - q[1]), dol = Math.hypot(ox - q[0], oz - q[1]); if (dn < q[2] + R * .7 && !(dol < q[2] + R * .7 && dn >= dol - 1e-4)) { if (d.held < 0) d.push = .12; return false; } }
      return true; } };
  G.zones.push(zone);
  // A door opens as the visitor comes up to it from either side and shuts behind the visitor. A tap shuts an open one or opens a shut one; one the visitor has shut opens again when the visitor leans on it, so it can never hold the visitor.
  G.live.push((dt, time) => { const mx = G.me.x - cx, mz = G.me.z - cz, dist = Math.hypot(mx, mz), near = dist < 26, show = near && (zone.in(G.me.x, G.me.z) || doors.some(d => d.open > 0) || (Math.abs(mx) < hx + t + 4 && Math.abs(mz) < hz + t + 4)) /* outside, with both doors shut, the lit panes stand in for the room until the visitor is close enough to look in */; if (inner.visible !== show) { inner.visible = fire.visible = show; glow.visible = !show; }
    mat.uniforms.uFl.value = fire.material.uniforms.uFl.value = .94 + .04 * Math.sin(time * 6.1) + .025 * Math.sin(time * 14.7) + .03 * Math.sin(time * 2.3);
    if (!near) return; mat.uniforms.uFire.value.set(cx + SPOT.fire[0] + .05 * Math.sin(time * 7.7), F + SPOT.fire[1] + .06 * Math.sin(time * 11.3), cz + SPOT.fire[2] + .09 * Math.sin(time * 5.9));
    for (const d of doors) { const dd = Math.hypot(mx - d.hx, mz - d.zc); if (dd > 6.5) d.held = 0; if (d.push > 0) { d.push -= dt; d.lean = (d.lean || 0) + dt; if (d.lean > .55) { d.held = 0; d.lean = 0; } } else d.lean = 0;
      const auto = dd < 3.3 ? 1 : dd > 4.7 ? 0 : d.want; d.want = d.held ? (d.held > 0 ? 1 : 0) : auto; if (d.open === d.want) continue; d.open = Math.min(1, Math.max(0, d.open + Math.sign(d.want - d.open) * dt / 1.1)); leafPts(d); d.m.rotation.y = d.a; } });
  // A tap on a leaf: the ray from the eye through the touched point against the leaf's own plane.
  G.tap = (px, py, w = innerWidth, h = innerHeight) => { const o = G.cam.position, dir = new THREE.Vector3(px / w * 2 - 1, 1 - py / h * 2, .5).unproject(G.cam).sub(o).normalize(); let best = null, bt = 9;
    for (const d of doors) { const inv = d.m.matrixWorld.clone().invert(), lo = o.clone().applyMatrix4(inv), ld = dir.clone().transformDirection(inv); if (Math.abs(ld.x) < 1e-4) continue; const tt = -lo.x / ld.x, y = lo.y + ld.y * tt, z = lo.z + ld.z * tt; if (tt > .2 && tt < bt && y > 0 && y < dh && z > -.1 && z < d.len + .1) { bt = tt; best = d; } }
    if (!best) return false; best.held = best.want ? -1 : 1; best.lean = 0; return true; };
  G.hutDoors = doors; HUT.zone = zone;

  // ---- Behind the cabin, on the Forest's side: the pumpkin patch inside a rough fence, the vegetable rows, and the post where a hippogriff is tethered.
  const soil = (px, pz, a, b, col) => { const nx = 6, nz = 5; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const xa = px - a + 2 * a * i / nx, xb = px - a + 2 * a * (i + 1) / nx, za = pz - b + 2 * b * j / nz, zb = pz - b + 2 * b * (j + 1) / nz, h = (x, z) => g0(x, z) + .06; KO.quad([xa, h(xa, zb), zb], [xb, h(xb, zb), zb], [xb, h(xb, za), za], [xa, h(xa, za), za], col, ROUGH, [0, 1, 0]); } };
  { const [ox, oz, a, b] = HUT.patch, px = cx + ox, pz = cz + oz; soil(px, pz, a, b, [.035, .028, .02]);
    for (let i = 0; i < 17; i++) { const x = px + (hsh(i, 1) * 2 - 1) * (a - 1.2), zr = hsh(i, 2) * 2 - 1, z = pz + (zr < 0 ? -1 : 1) * (2.0 + Math.abs(zr) * (b - 3.2)), /* a way is kept clear across the middle, gap to gap */ r = i < 3 ? .85 + .3 * hsh(i, 4) : .28 + .42 * hsh(i, 3), y = g0(x, z), c = [.42 + .1 * hsh(i, 6), .17 + .04 * hsh(i, 7), .03]; KO.drum(x, z, [[y, r * .5], [y + r * .25, r * .92], [y + r * .6, r], [y + r * .95, r * .8], [y + r * 1.15, r * .35], [y + r * 1.2, .05]], c, PLAIN, 10); KO.limb([x, y + r * 1.15, z], [x + .08, y + r * 1.15 + .2, z + .05], .05, .03, [.06, .08, .03], WOOD, 4); if (r > .5) G.posts.push([x, z, r * .9]);
      for (let q = 0; q < 2; q++) { const lx = x + (hsh(i, 20 + q) - .5) * 2.4, lz = z + (hsh(i, 30 + q) - .5) * 2.4, ly = g0(lx, lz); KO.drum(lx, lz, [[ly + .02, .05], [ly + .2, .42], [ly + .26, .05]], [.035, .075, .03], PLAIN, 6); } }
    await turn('grounds: cabin pumpkins');
    // fence: split posts and two rails, with a gap toward the back door and one toward the Forest
    const post = (x, z, h = 1.25) => { const y = g0(x, z); KO.drum(x, z, [[y - .2, .09], [y + h, .07]], [.07, .055, .04], WOOD, 5); }, run = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.3)); for (let i = 0; i <= n; i++) post(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n); for (let i = 0; i < n; i++) { const A = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], C = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n]; for (const h of [.5, 1.0]) KO.limb([A[0], g0(...A) + h, A[1]], [C[0], g0(...C) + h + (hsh(i, h) - .5) * .12, C[1]], .045, .04, [.075, .06, .045], WOOD, 4); } G.walls.push([Math.min(x0, x1) - .05, Math.max(x0, x1) + .05, Math.min(z0, z1) - .05, Math.max(z0, z1) + .05]); };
    const X0 = px - a - .6, X1 = px + a + .6, Z0 = pz - b - .6, Z1 = pz + b + .6; run(X0, Z0, X1, Z0); run(X0, Z1, X1, Z1); run(X0, Z0, X0, pz - 1.2); run(X0, pz + 1.2, X0, Z1); run(X1, Z0, X1, pz - 1.1); run(X1, pz + 1.1, X1, Z1);
    // the tethering post, taller than the fence, with its iron ring
    const tx = X1 + 1.5, tz = Z1 - 1; post(tx, tz, 2.3); KO.drum(tx + .1, tz, [[g0(tx, tz) + 1.7, .1], [g0(tx, tz) + 1.74, .1]], [.02, .02, .02], D_IRON, 6); G.posts.push([tx, tz, .12]); }
  await turn('grounds: cabin fence');
  { const [ox, oz, a, b] = HUT.veg, px = cx + ox, pz = cz + oz; soil(px, pz, a, b, [.04, .032, .022]); for (let i = 0; i < 6; i++) for (let j = 0; j < 9; j++) { const x = px - a + .8 + i * (2 * a - 1.6) / 5, z = pz - b + .5 + j * (2 * b - 1) / 8, y = g0(x, z), r = .16 + .1 * hsh(i, j); KO.drum(x, z, [[y + .03, r * .6], [y + r, r], [y + r * 1.6, r * .5]], i % 3 === 1 ? [.05, .10, .05] : [.04, .085, .035], PLAIN, 6); } }
  await turn('grounds: cabin garden');
  { const m = new THREE.Mesh(KO.geometry(), propMaterial(far, { moon: 1, lamps: G.lamps.filter(l => !l.shade), side: THREE.DoubleSide })); m.frustumCulled = false; far.S.add(m); far.hideInMirror.push(m); G.hutTris.push(KO.count()); }
  await turn('grounds: cabin outdoor mesh');
  PLAN.names.push(["The gamekeeper's cabin", 'One room, a fire always going, and a door on the Forest side as well.', cx, cz, 14], ['The pumpkin patch', 'They grow to the size of boulders here by the end of October.', cx + HUT.patch[0], cz + HUT.patch[1], 10.5]);
}
// No grass through the floor, the soil or the steps.
PLAN.bares.push((X, Z) => { const x = X - PLAN.hut.x, z = Z - PLAN.hut.z; return (x > -HUT.hx - 2.6 && x < HUT.hx + 6.5 && Math.abs(z) < HUT.hz + 1.4) || (HUT.bank && x > HUT.bank[0] && x < HUT.bank[1] && z > HUT.bank[2] && z < HUT.bank[3]) || (Math.abs(x - HUT.patch[0]) < HUT.patch[2] && Math.abs(z - HUT.patch[1]) < HUT.patch[3]) || (Math.abs(x - HUT.veg[0]) < HUT.veg[2] && Math.abs(z - HUT.veg[1]) < HUT.veg[3]); });
