// What stands in the gamekeeper's one room. Everything the gamekeeper uses is made to the gamekeeper's size, about twice a man's height and far broader, so a visitor's eye (1.6 m) is level with the visitor's table top.
// Local metres: x from the back wall (-5.6, the Forest side, where the fire is) to the front wall (+5.6, the door toward the castle); z from -4.1 to +4.1; y up from the floor.
import { hsh, tint, ST, WX, WY, WZ, CLOTH, BRASS, IRON, FLAME, MATTE, GLOW, EMBER, CHAR, IN } from './h_kit.js';
// One table of sizes, each a man's thing doubled (a little more across, for the gamekeeper's breadth).
export const SIZE = { tableTop: 1.48, tableLen: 2.8, tableWid: 1.8, seat: .95, chairBack: 2.4, chairWid: 1.15, bedLen: 4.6, bedWid: 2.6, bedTop: 1.3, mug: [.17, .34], kettle: .42, peg: 3.35, coat: 2.75, latch: 2.0 };
export const SPOT = { fire: [-4.3, 1.0, -1.5], lantern: [1.4, 2.85, -1.5], table: [-.8, .7], hearthZ: [-2.8, -.2], breastZ: [-3.7, .7] };

export async function furnish({ K, cx, cz, F, hx, hz, top, ridge, turn }) {
  const at = (x = 0, y = 0, z = 0, a = 0) => K.at(cx + x, F + y, cz + z, a), rects = [], circles = [], boxes = [];
  const oak = [.15, .095, .05], dark = [.085, .055, .032], pale = [.27, .2, .12], iron = [.03, .03, .032], copper = [.62, .26, .1], brass = [.6, .42, .14];
  const roofY = (z) => ridge - .12 - Math.abs(z) * (ridge - top) / (hz + .4);

  // ---- The fire: a rubble breast on the back wall, an opening a visitor could walk into, an oak lintel, a raised stone hearth.
  { at(); const [o0, o1] = SPOT.hearthZ, [b0, b1] = SPOT.breastZ, oy = 2.3, face = -4.6, back = -5.58; let y = 0, row = 0;
    while (y < 6.9) { const h = .34 + .16 * hsh(row, 1), y1 = y + h, lim = (7.6 - y1) / .733, z0 = Math.max(b0, -lim), z1 = Math.min(b1, lim); if (z1 - z0 < .9) break; let z = z0, i = 0;
      while (z < z1 - .01) { let w = .42 + .5 * hsh(row * 7 + i, 2); if (z1 - z - w < .3) w = z1 - z; const za = z, zb = z + w; z = zb; i++;
        const inOpen = y < oy && zb > o0 + .02 && za < o1 - .02, lintel = y1 > oy && y < oy + .42 && zb > o0 - .3 && za < o1 + .3; if (lintel) continue; if (inOpen) { if (za < o0 - .05 || zb > o1 + .05) { /* a stone that crosses the jamb is cut back to it */ const ca = za < o0 ? za : o1, cb = za < o0 ? o0 : zb; K.rbox(back, face + .04 * hsh(row, i), y, y1 - .015, ca, cb - .012, .035, tint([.2, .18, .155], .7 + .45 * hsh(row, i + 9)), ST | IN, 'x'); } continue; }
        const end = za <= z0 + .01 || zb >= z1 - .01 || (y < oy && (Math.abs(zb - o0) < .02 || Math.abs(za - o1) < .02)), soot = y > oy && y < oy + 1.5 && zb > o0 && za < o1 ? .62 : 1;
        if (end || y1 > 3.4) K.box(end ? back : face - .3, face + .05 * hsh(row, i + 3), y, y1 - .02, za, zb - .02, tint([.2, .18, .155], (.68 + .5 * hsh(row, i + 9)) * soot), ST | IN, 'x'); else K.rbox(face - .3, face + .05 * hsh(row, i + 3), y, y1 - .015, za, zb - .012, .04, tint([.2, .18, .155], (.68 + .5 * hsh(row, i + 9)) * soot), ST | IN, 'x'); }
      y = y1; row++; }
    // mortar and shadow behind the stones, the firebox, the lintel beam and the mantel stone
    K.quad([face - .28, 0, b0 + .03], [face - .28, 0, o0], [face - .28, 6.4, o0], [face - .28, 6.4, b0 + .03], [.03, .027, .024], ST | IN); K.quad([face - .28, 0, o1], [face - .28, 0, b1 - .03], [face - .28, 6.4, b1 - .03], [face - .28, 6.4, o1], [.03, .027, .024], ST | IN); K.quad([face - .28, oy, o0], [face - .28, oy, o1], [face - .28, 6.4, o1], [face - .28, 6.4, o0], [.03, .027, .024], ST | IN);
    K.quad([back + .06, .14, o0], [back + .06, .14, o1], [back + .06, oy, o1], [back + .06, oy, o0], [.016, .012, .01], ST | IN); K.quad([back + .06, oy - .01, o0], [face - .28, oy - .01, o0], [face - .28, oy - .01, o1], [back + .06, oy - .01, o1], [.012, .01, .009], ST | IN);
    K.rbox(face - .34, face + .12, oy, oy + .42, o0 - .32, o1 + .32, .05, [.1, .062, .034], WZ | IN); K.rbox(face - .1, face + .34, oy + .47, oy + .6, b0 + .25, b1 - .25, .03, [.17, .155, .135], ST | IN);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const xa = i ? -4.6 : back + .06, xb = i ? -3.72 : -4.6, za = i ? b0 + .5 + j * (b1 - b0 - .5) / 4 : o0 + j * (o1 - o0) / 4, zb = i ? b0 + .5 + (j + 1) * (b1 - b0 - .5) / 4 : o0 + (j + 1) * (o1 - o0) / 4; K.rbox(xa, xb - .012, 0, .13 + .012 * hsh(i, j), za, zb - .012, .03, tint([.15, .14, .125], .75 + .4 * hsh(i * 5 + j, 4)), ST | IN, 'y'); }
    rects.push([-5.7, -4.5, b0 - .05, b1 + .05]);
    // firedogs, logs, the bed of embers and the flames
    const fz = (o0 + o1) / 2, cards = []; K.surf(8, 10, (u, v) => { const x = -5.45 + u * .75, z = fz - 1.05 + v * 2.1, e = Math.sin(u * 3.1416) * Math.sin(v * 3.1416); return [x, .15 + .16 * e * (.7 + .6 * hsh(Math.round(u * 8), Math.round(v * 10))), z]; }, [1, .3, .04], EMBER | IN);
    for (const s of [-1, 1]) { const z = fz + s * .62; K.box(-5.35, -4.72, .14, .3, z - .03, z + .03, iron, IRON | IN); K.box(-4.78, -4.72, .14, .78, z - .03, z + .03, iron, IRON | IN); K.lathe(-4.75, z, [[.78, .03], [.83, .06], [.9, .055], [.94, .02]], iron, IRON | IN, 6); }
    const logF = (A, B, r) => { const n = 5, pts = [], rr = []; for (let i = 0; i <= n; i++) { const q = i / n; pts.push([A[0] + (B[0] - A[0]) * q + .02 * Math.sin(q * 9 + r * 40), A[1] + (B[1] - A[1]) * q + .015 * Math.sin(q * 7 + r * 20), A[2] + (B[2] - A[2]) * q]); rr.push(r * (.9 + .2 * hsh(i, r * 100))); } K.tube(pts, rr, [.03, .02, .012], CHAR | IN, 8); };
    logF([-5.22, .44, fz - .98], [-5.18, .46, fz + .92], .15); logF([-4.93, .43, fz - .82], [-4.98, .45, fz + 1.0], .13); logF([-5.14, .68, fz - .72], [-5.0, .73, fz + .64], .12); logF([-5.3, .62, fz + .2], [-4.85, .9, fz + .5], .08);
    for (let i = 0; i < 11; i++) { const z = fz - .8 + 1.6 * (i + .5) / 11 + .1 * (hsh(i, 5) - .5), x = -5.08 + .26 * (hsh(i, 6) - .5), h = (.75 + .75 * hsh(i, 7)) * (1 - Math.abs(z - fz) * .35), w = .5 + .35 * hsh(i, 8); cards.push([x, .42 + .12 * hsh(i, 10), z, w, h, 1.5708 + (hsh(i, 9) - .5) * .9, hsh(i, 12) * 7]); }
    for (let i = 0; i < 4; i++) cards.push([-5.08, .45, fz - .6 + i * .4, .6, .8 + .3 * hsh(i, 13), (hsh(i, 14) - .5) * .8, 3 + i * 1.7]); // seen from the side too
    furnish.cards = cards.map(c => [cx + c[0], F + c[1], cz + c[2], c[3], c[4], c[5], c[6]]);
    await turn('grounds: cabin hearth');
    // the copper kettle on its crane: a pot that would hold a bucket of water
    const kz = fz + .15, ky = 1.0, r = SIZE.kettle; K.tube([[-5.3, .14, o0 + .16], [-5.3, 2.05, o0 + .16]], .035, iron, IRON | IN, 6); K.tube([[-5.3, 1.98, o0 + .16], [-5.1, 2.02, o0 + .7], [-5.0, 2.0, kz]], .028, iron, IRON | IN, 6); K.tube([[-5.3, 1.3, o0 + .16], [-5.14, 1.95, o0 + .62]], .02, iron, IRON | IN, 5);
    K.tube([[-5.0, 2.0, kz], [-5.0, ky + .93, kz]], .014, iron, IRON | IN, 5);
    { const rings = [[ky, .07], [ky + .012, r * .6]]; for (let i = 0; i <= 11; i++) { const th = -.92 + i * 2.3 / 11; rings.push([ky + .3 + .3 * Math.sin(th), r * Math.pow(Math.cos(th), .8)]); } rings.push([ky + .6, r * .2], [ky + .615, r * .22], [ky + .65, .05], [ky + .7, .065], [ky + .73, .02]);
      // dulled copper, knocked about, black with soot where the flames lick it
      K.lathe(-5.0, kz, rings, (j, q) => tint(copper, (j < 4 ? .05 : j < 8 ? .05 + .09 * (j - 3) : .42) * (.78 + .3 * hsh(Math.floor(q * 11 + j * .37), Math.floor(j / 2)))), IRON | IN, 28); }
    K.tube([[-5.0, ky + .2, kz + r * .8], [-5.0, ky + .3, kz + r * 1.2], [-5.0, ky + .45, kz + r * 1.42], [-5.0, ky + .58, kz + r * 1.56], [-5.0, ky + .62, kz + r * 1.66]], [.085, .072, .056, .046, .04], tint(copper, .4), IRON | IN, 10); { const pts = []; for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12; pts.push([-5.0, ky + .6 + Math.sin(a) * .33, kz - Math.cos(a) * r * .62]); } K.tube(pts, .02, tint(brass, .3), IRON | IN, 6); } }
  await turn('grounds: cabin fire');

  // ---- The table before the fire: scrubbed planks on turned legs, its top at a visitor's collarbone.
  { const [tx, tz] = SPOT.table, a = SIZE.tableWid / 2, b = SIZE.tableLen / 2, h = SIZE.tableTop; at(tx, 0, tz, Math.PI / 2);
    for (let i = 0; i < 4; i++) { const x0 = -a + i * a / 2, c = tint(pale, .82 + .3 * hsh(i, 31)); K.rbox(x0 + .004, x0 + a / 2 - .004, h - .13, h + .004 * hsh(i, 2), -b - .05 * hsh(i, 3), b + .05 * hsh(i, 4), .045, c, WX | IN); }
    for (const s of [-1, 1]) { K.rbox(s * (a - .2) - .04, s * (a - .2) + .04, h - .38, h - .13, -b + .22, b - .22, .015, oak, WX | IN, 'Y'); K.rbox(-a + .22, a - .22, h - .38, h - .13, s * (b - .2) - .04, s * (b - .2) + .04, .015, oak, WZ | IN, 'Y'); }
    for (const i of [-1, 1]) for (const j of [-1, 1]) K.lathe(i * (a - .2), j * (b - .2), [[0, .1], [.06, .13], [.2, .13], [.3, .09], [.5, .12], [.72, .15], [.95, .1], [1.04, .13], [1.1, .14], [h - .13, .14]], oak, WY | IN, 9, false);
    for (const j of [-1, 1]) K.rbox(-a + .26, a - .26, .24, .36, j * (b - .2) - .05, j * (b - .2) + .05, .02, dark, WZ | IN); K.rbox(-.06, .06, .25, .35, -b + .24, b - .24, .02, dark, WX | IN);
    rects.push([tx - b, tx + b, tz - a, tz + a]); boxes.push([tx - b, h - .13, tz - a, tx + b, h, tz + a, 1]);
    // on it: the teapot, three mugs the size of buckets, a plate of rock cakes
    const mug = (x, z, c, k, turnA) => { const [r, mh] = SIZE.mug; at(tx + x, h + .004, tz + z, turnA); K.lathe(0, 0, [[0, r * .86], [.02, r * .9], [mh * .5, r * .96], [mh, r], [mh + .012, r * .97], [mh, r * .9], [mh * .7, r * .88], [mh * .68, 0]], (j) => tint(c, j > 4 ? .35 : 1), k | IN, 12, false); const pts = []; for (let i = 0; i <= 6; i++) { const q = Math.PI * i / 6; pts.push([r * .96 + Math.sin(q) * .12, mh * .5 - Math.cos(q) * mh * .32, 0]); } K.tube(pts, .022, c, k | IN, 5); };
    mug(.55, -.5, [.5, .47, .4], MATTE, .5); mug(-.9, .3, [.44, .4, .33], MATTE, 2.4); mug(.95, .35, [.36, .36, .38], BRASS, 4.1);
    at(tx - .3, h + .004, tz - .15, 2.2); K.lathe(0, 0, [[0, .16], [.03, .2], [.14, .29], [.26, .3], [.36, .24], [.42, .15], [.44, .13], [.46, .14], [.5, .1], [.53, .03], [.57, .045], [.6, .015]], [.2, .085, .04], BRASS | IN, 12); K.tube([[.27, .17, 0], [.4, .24, 0], [.47, .37, 0], [.52, .4, 0]], [.055, .045, .035, .03], [.2, .085, .04], BRASS | IN, 6); { const pts = []; for (let i = 0; i <= 6; i++) { const q = Math.PI * i / 6; pts.push([-.27 - Math.sin(q) * .14, .24 - Math.cos(q) * .13, 0]); } K.tube(pts, .025, [.2, .085, .04], BRASS | IN, 5); }
    at(tx + .3, h + .004, tz + .2); K.lathe(0, 0, [[0, .16], [.015, .3], [.035, .33], [.04, .32], [.022, .28], [.02, 0]], [.5, .48, .42], MATTE | IN, 12, false); for (let i = 0; i < 6; i++) { const q = i * 1.05, rr = i ? .17 : 0, x = Math.cos(q) * rr, z = Math.sin(q) * rr, s = .085 + .03 * hsh(i, 51); K.lathe(x, z, [[.02, s * .6], [.02 + s * .5, s], [.02 + s * 1.0, s * .8], [.02 + s * 1.3, s * .3]], tint([.24, .15, .08], .8 + .4 * hsh(i, 52)), MATTE | IN, 6); } }
  await turn('grounds: cabin table');

  // ---- Chairs a visitor has to climb: the seat at his waist, the top rail far over his head.
  const chair = (x, z, a, cloak) => { at(x, 0, z, a); const w = SIZE.chairWid / 2, s = SIZE.seat, bk = SIZE.chairBack, d = .5;
    for (let i = 0; i < 3; i++) K.rbox(-w + i * 2 * w / 3 + .004, -w + (i + 1) * 2 * w / 3 - .004, s - .09, s, -d, d, .02, tint(oak, .85 + .3 * hsh(i + x, 61)), WZ | IN);
    for (const i of [-1, 1]) { K.rbox(i * (w - .08) - .065, i * (w - .08) + .065, 0, s - .09, -d + .03, -d + .16, .018, dark, WY | IN, 'Y'); K.rbox(i * (w - .08) - .07, i * (w - .08) + .07, 0, bk, d - .15, d - .01, .02, dark, WY | IN); K.rbox(i * (w - .08) - .03, i * (w - .08) + .03, .3, .4, -d + .16, d - .15, .012, dark, WZ | IN); }
    K.rbox(-w + .15, w - .15, .42, .52, -d + .06, -d + .13, .012, dark, WX | IN); for (const [y, hh] of [[1.3, .16], [1.72, .16], [2.14, .22]]) K.rbox(-w + .15, w - .15, y, y + hh, d - .12, d - .05, .02, tint(oak, .9), WX | IN);
    for (const i of [-1, 1]) K.lathe(i * (w - .08), d - .08, [[bk, .07], [bk + .05, .09], [bk + .11, .06], [bk + .13, .02]], dark, WY | IN, 6);
    if (cloak) { K.surf(12, 16, (u, v) => { const xx = (u - .5) * 2 * (w + .06), over = v * 4.3, fold = .05 * Math.sin(u * 19 + 1) + .03 * Math.sin(u * 41); let y, zz; if (over < 1.15) { y = 1.3 + over; zz = d - .17 - fold * (1.2 - over) * .8; } else if (over < 1.55) { const q = (over - 1.15) / .4 * Math.PI; y = bk + .03 + Math.sin(q) * .1; zz = d - .08 - Math.cos(q) * .1; } else { y = bk + .03 - (over - 1.55) * (1 + .08 * Math.sin(u * 7)); zz = d + .03 + fold * Math.min(1, (over - 1.55) * .8) + .05 * (over - 1.55); } return [xx * (1 + .05 * Math.sin(v * 9)), Math.max(.06, y), zz]; }, [.04, .033, .03], CLOTH | IN); }
    circles.push([x, z, .62]); const co = Math.cos(a), si = Math.sin(a), bx = x + (d - .08) * si, bz = z + (d - .08) * co; boxes.push([x - .5, s - .09, z - .5, x + .5, s, z + .5, 1], [bx - (Math.abs(co) * w + .08), 1.25, bz - (Math.abs(si) * w + .08), bx + (Math.abs(co) * w + .08), bk, bz + (Math.abs(si) * w + .08), cloak ? .8 : .55]); };
  chair(SPOT.table[0] + SIZE.tableLen / 2 + .38, SPOT.table[1], -Math.PI / 2); chair(SPOT.table[0] - .1, SPOT.table[1] + SIZE.tableWid / 2 + .3, .1); chair(-4.3, 1.45, .45, true);
  await turn('grounds: cabin chairs');

  // ---- The bed in the corner by the door: a small room of its own, under a patchwork quilt that hangs to the boards.
  { const L = SIZE.bedLen, W = SIZE.bedWid, bx = hx - .12 - L / 2, bz = hz - .06 - W / 2, bt = SIZE.bedTop; at(bx, 0, bz);
    for (const [i, hgt] of [[1, 2.55], [-1, 1.75]]) for (const j of [-1, 1]) { K.tube([[i * (L / 2 - .16), 0, j * (W / 2 - .16)], [i * (L / 2 - .16) + .02 * j, hgt, j * (W / 2 - .16)]], [.17, .14], tint(oak, .8), WY | IN, 8); K.lathe(i * (L / 2 - .16) + .02 * j, j * (W / 2 - .16), [[hgt, .14], [hgt + .08, .17], [hgt + .17, .1], [hgt + .2, .03]], tint(oak, .8), WY | IN, 8); }
    for (let i = 0; i < 4; i++) K.rbox(L / 2 - .23, L / 2 - .12, .55 + i * .46, .55 + i * .46 + .44, -W / 2 + .2, W / 2 - .2, .03, tint(oak, .8 + .3 * hsh(i, 71)), WZ | IN); for (let i = 0; i < 2; i++) K.rbox(-L / 2 + .12, -L / 2 + .23, .5 + i * .5, .5 + i * .5 + .48, -W / 2 + .2, W / 2 - .2, .03, tint(oak, .85 + .2 * hsh(i, 72)), WZ | IN);
    for (const j of [-1, 1]) K.rbox(-L / 2 + .2, L / 2 - .2, .5, .92, j * (W / 2 - .16) - .06, j * (W / 2 - .16) + .06, .03, oak, WX | IN);
    K.rbox(-L / 2 + .24, L / 2 - .24, .86, bt - .1, -W / 2 + .2, W / 2 - .2, .1, [.3, .27, .22], CLOTH | IN, 'y');
    // the quilt: squares of old cloth, each a little pillowed, falling over the side and the foot
    const P = .46, hang = .82, cols = [[.36, .07, .06], [.07, .13, .26], [.3, .2, .06], [.08, .19, .1], [.3, .12, .17], [.2, .19, .16], [.34, .26, .17], [.12, .08, .16]], sLen = L - .9 + hang, rLen = W - .36 + hang, ns = Math.round(sLen / P * 2), nr = Math.round(rLen / P * 2);
    const sheet = (u, v) => { const s = u * sLen - hang, r = v * rLen - hang, puff = .035 * Math.abs(Math.sin(Math.PI * (s + hang) / P)) * Math.abs(Math.sin(Math.PI * (r + hang) / P)); let x = -L / 2 + .2 + Math.max(0, s), z = -W / 2 + .14 + Math.max(0, r), y = bt + puff + .03 * Math.sin(s * 1.3) * Math.sin(r * 1.7); const ds = Math.max(0, -s), dr = Math.max(0, -r);
      if (ds > 0) { const q = Math.min(1, ds / .22); x -= .1 * Math.sin(q * 1.57) + .02 * Math.sin(r * 7) * ds; y -= .1 * (1 - Math.cos(q * 1.57)) + Math.max(0, ds - .22) * (1 + .05 * Math.sin(r * 5)); } if (dr > 0) { const q = Math.min(1, dr / .22); z -= .1 * Math.sin(q * 1.57) + (.03 * Math.sin(s * 6) + .02 * Math.sin(s * 13)) * dr; y -= .1 * (1 - Math.cos(q * 1.57)) + Math.max(0, dr - .22) * (1 + .04 * Math.sin(s * 4)); } return [x, Math.max(.05, y), z]; };
    K.flat = true; K.surf(ns, nr, sheet, (u, v) => { const i = Math.floor(u * sLen / P), j = Math.floor(v * rLen / P), c = cols[Math.floor(hsh(i * 7 + 1, j * 3 + 2) * cols.length)]; return tint(c, .75 + .4 * hsh(i, j + 40)); }, CLOTH | IN); K.flat = false;
    // the pillow
    K.surf(10, 8, (u, v) => { const a = u * 6.2832, b = (v - .5) * 3.1416, e = Math.pow(Math.abs(Math.cos(b)), .6); return [L / 2 - .78 + Math.cos(a) * e * .42, bt + .2 + Math.sin(b) * .17, Math.sin(a) * e * .95]; }, [.42, .39, .33], CLOTH | IN);
    rects.push([bx - L / 2, bx + L / 2 + .2, bz - W / 2, bz + W / 2 + .2]); boxes.push([bx - L / 2 + .1, 0, bz - W / 2 + .1, bx + L / 2, bt, bz + W / 2, 1]); }
  await turn('grounds: cabin bed');

  // ---- The dresser beside the bed: drawers below, shelves above with the jugs.
  { const x0 = -1.45, x1 = .5, z1 = hz - .04, z0 = z1 - .55, hgt = 3.0; at(); K.rbox(x0, x1, 0, 1.55, z0, z1, .025, dark, WX | IN, 'Zy'); K.rbox(x0 - .05, x1 + .05, 1.55, 1.63, z0 - .06, z1, .02, oak, WX | IN, 'Z');
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const a = x0 + .08 + j * (x1 - x0 - .16) / 2, b = a + (x1 - x0 - .16) / 2 - .05, y = .12 + i * .47; K.rbox(a, b, y, y + .42, z0 - .025, z0 + .02, .018, tint(oak, .85 + .3 * hsh(i, j + 80)), WX | IN, 'Z'); K.lathe((a + b) / 2, z0 - .03, [[y + .17, .0], [y + .18, .045], [y + .24, .045], [y + .25, 0]], tint(brass, .6), BRASS | IN, 6, false); }
    for (const x of [x0, x1 - .07]) K.rbox(x, x + .07, 1.63, hgt, z0 + .3, z1, .015, dark, WY | IN, 'Z'); for (const y of [2.25, hgt - .08]) K.rbox(x0, x1, y, y + .07, z0 + .26, z1, .015, oak, WX | IN, 'Z'); K.quad([x0, 1.63, z1 - .03], [x1, 1.63, z1 - .03], [x1, hgt, z1 - .03], [x0, hgt, z1 - .03], tint(dark, .6), WY | IN);
    const jug = (x, y, s, c) => { K.lathe(x, z1 - .22, [[y, .1 * s], [y + .03 * s, .14 * s], [y + .16 * s, .17 * s], [y + .3 * s, .12 * s], [y + .38 * s, .1 * s], [y + .42 * s, .125 * s], [y + .41 * s, .1 * s], [y + .3 * s, 0]], c, MATTE | IN, 10, false); const pts = []; for (let i = 0; i <= 5; i++) { const q = Math.PI * i / 5; pts.push([x + (.13 + Math.sin(q) * .09) * s, y + (.24 - Math.cos(q) * .13) * s, z1 - .22]); } K.tube(pts, .018 * s, c, MATTE | IN, 5); };
    jug(x0 + .4, 1.63, 1.25, [.5, .48, .43]); jug(x0 + 1.05, 1.63, 1.0, [.2, .28, .38]); jug(x0 + .5, 2.32, 1.0, [.42, .2, .12]); for (let i = 0; i < 3; i++) K.lathe(x0 + 1.0 + i * .3, z1 - .09 - i * .012, [[2.32, .03], [2.34, .05]], [.5, .47, .4], MATTE | IN, 4, false);
    for (let i = 0; i < 3; i++) { at(x0 + 1.02 + i * .3, 2.6, z1 - .1, 0); K.surf(8, 1, (u, v) => { const q = u * 6.2832; return [Math.cos(q) * .24 * (v ? 1 : .0), Math.sin(q) * .24 * (v ? 1 : .0), v ? 0 : -.03]; }, tint([.5, .47, .4], .9 + .1 * i), MATTE | IN); } at();
    rects.push([x0 - .05, x1 + .05, z0 - .05, z1 + .2]); boxes.push([x0, 0, z0, x1, hgt, z1, 1]); }

  // ---- The boarhound's basket by the fire, with its cushion and blanket.
  { const bx = -3.6, bz = -3.3; at(bx, 0, bz); K.lathe(0, 0, [[0, .56], [.1, .68], [.3, .75], [.42, .77], [.47, .74], [.42, .7], [.2, .63], [.16, 0]], (j, q) => tint([.34, .23, .11], (j > 4 ? .5 : 1) * (.75 + .5 * ((Math.floor(q * 4.5) + j) % 2))), MATTE | IN, 28, false);
    K.surf(10, 6, (u, v) => { const q = u * 6.2832, rr = v * .63; return [Math.cos(q) * rr, .2 + .14 * Math.cos(v * 1.45) + .02 * Math.sin(q * 3) * v, Math.sin(q) * rr]; }, [.5, .13, .09], CLOTH | IN);
    K.surf(8, 6, (u, v) => { const xx = -.5 + u * 1.0, drop = Math.max(0, v - .45) * 1.1; return [.5 + v * .5 - drop * .25 + .05 * Math.sin(u * 7 + 1), .5 - drop + .04 * Math.sin(u * 11) + (v < .45 ? -.25 * (.45 - v) : 0), -xx - .04 * Math.sin(v * 9)]; }, (u, v) => (Math.floor(u * 6) + Math.floor(v * 6)) % 2 ? [.16, .3, .14] : [.5, .42, .22], CLOTH | IN);
    circles.push([bx, bz, .56]); /* less than the rim: the straight line from the door to the fire stays free */ }
  await turn('grounds: cabin dresser');

  // ---- From the rafters: hams, a brace of pheasants, brass pots, a hank of long white hair. All high enough for the visitor to walk under, so far over a visitor's head.
  { at(); const tieY = top - .22;
    // a ham: the broad cut end down, the shank up with its bone and a loop of string, the rind smoked unevenly; none hangs quite straight
    const ham = (x, z, len, drop, a) => { const y1 = tieY, yt = y1 - drop, R = len * .29, prof = [[0, .0], [.03, .62], [.1, .9], [.24, 1], [.42, .93], [.6, .7], [.76, .42], [.88, .22], [.95, .16], [1, .12]], lean = .1 * (hsh(x, z) - .5) * 2;
      at(x, yt - len, z, a); K.tube([[0, len + drop, 0], [lean * len * .2, len * 1.0, 0]], .012, [.3, .26, .17], MATTE | IN, 4, false);
      K.surf(prof.length * 2 - 2, 12, (u, v) => { const fi = u * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(fi)), q = fi - i, t = prof[i][0] + (prof[i + 1][0] - prof[i][0]) * q, r = (prof[i][1] + (prof[i + 1][1] - prof[i][1]) * q) * R, an = v * 6.2832, bulge = 1 + .16 * Math.sin(an + 1) * (1 - t); return [Math.cos(an) * r * bulge + lean * t * len + .05 * len * Math.sin(t * 3.3), t * len, Math.sin(an) * r * .64]; },
        (u, v) => u < .06 ? [.3, .075, .06] : u > .93 ? [.55, .5, .4] : tint([.3, .15, .06], .55 + .7 * hsh(Math.floor(u * 9 + v * 3), Math.floor(v * 7 + x)) * (.6 + .4 * Math.sin(v * 6.28 + x))), MATTE | IN);
      K.tube([[lean * len * .9 - .07, len * .9, 0], [lean * len * .9 + .07, len * .93, .02]], .02, [.3, .26, .17], MATTE | IN, 5); at(); };
    ham(-1.4, -3.1, 1.0, .3, .4); ham(-1.4, -2.25, 1.15, .62, 1.9); ham(-1.4, 1.2, .9, .4, 2.7); ham(1.4, -3.2, 1.05, .5, .9); ham(1.4, .7, .95, .75, 4.0);
    await turn('grounds: cabin hams');
    // a cock pheasant hung by the neck: small red-faced head, green neck with its white ring, russet body, folded wings, the long barred tail straight down
    const bird = (x, z, drop, a, sc, hen) => { const y1 = tieY, body = hen ? [.3, .22, .12] : [.38, .15, .05]; at(x, y1 - drop, z, a); K.tube([[0, drop, 0], [0, .0, 0]], .007, [.3, .26, .17], MATTE | IN, 4, false); const S = (q) => q * sc;
      K.surf(6, 5, (u, v) => { const an = u * 6.2832, b = (v - .5) * 3.1416; return [S(.03) + Math.cos(an) * Math.cos(b) * S(.045), S(-.03) + Math.sin(b) * S(.055), Math.sin(an) * Math.cos(b) * S(.04)]; }, hen ? [.3, .22, .12] : [.5, .05, .04], MATTE | IN); K.tube([[S(.07), S(-.035), 0], [S(.13), S(-.06), 0]], [S(.014), S(.002)], [.55, .5, .35], MATTE | IN, 4);
      K.tube([[S(.02), S(-.07), 0], [0, S(-.2), 0], [S(-.02), S(-.3), 0]], [S(.035), S(.045), S(.07)], hen ? [.28, .2, .11] : [.03, .13, .09], MATTE | IN, 7); if (!hen) K.tube([[0, S(-.215), 0], [S(-.005), S(-.245), 0]], S(.052), [.75, .73, .68], MATTE | IN, 7, false);
      K.surf(8, 8, (u, v) => { const an = u * 6.2832, b = (v - .5) * 3.1416, w = Math.cos(b); return [S(-.03) + Math.cos(an) * w * S(.12) + S(.03) * Math.sin(b), S(-.5) + Math.sin(b) * S(.26), Math.sin(an) * w * S(.095)]; }, (u, v) => tint(body, .6 + .6 * hsh(Math.floor(u * 8), Math.floor(v * 8))), MATTE | IN);
      for (const s of [-1, 1]) K.surf(3, 5, (u, v) => [S(-.05) + (u - .5) * S(.2) * Math.sin(v * 2.6 + .3), S(-.3) - v * S(.5), s * (S(.1) - S(.03) * v + S(.015) * Math.sin(u * 3))], (u, v) => Math.floor(v * 7 + u * 2) % 2 ? tint(body, .45) : tint(body, .85), MATTE | IN);
      for (const s of [-1, 0, 1]) K.surf(2, 6, (u, v) => [S(-.06) + (u - .5) * S(.07) * (1 - v * .7), S(-.72) - v * S(s ? .62 : .95), s * S(.035) * (1 + v) + S(.02) * v], (u, v) => Math.floor(v * 13) % 2 ? [.34, .25, .13] : [.1, .065, .04], MATTE | IN);
      for (const s of [-1, 1]) K.tube([[S(.04), S(-.68), s * S(.04)], [S(.1), S(-.84), s * S(.05)], [S(.12), S(-.9), s * S(.07)]], S(.011), [.3, .27, .22], MATTE | IN, 4); at(); };
    bird(1.4, -.55, .55, .3, 1.5); bird(1.4, -.2, .8, 2.9, 1.4, true); bird(-1.4, -.55, .65, 1.2, 1.5); bird(-1.4, -.22, .45, -1.0, 1.45, true);
    await turn('grounds: cabin birds');
    const pot = (x, z, r, drop) => { const y0 = tieY - drop; K.tube([[x, tieY, z], [x, y0 + r * 1.7, z]], .01, iron, IRON | IN, 4, false); at(x, y0, z, hsh(x, z) * 6); K.lathe(0, 0, [[0, r * .7], [.02, r * .8], [r * .7, r], [r * .74, r * 1.04], [r * .7, r * .95], [.05, r * .74], [.04, 0]], (j) => tint(brass, j > 3 ? .45 : 1), BRASS | IN, 12, false); const pts = []; for (let i = 0; i <= 6; i++) { const q = Math.PI * i / 6; pts.push([-Math.cos(q) * r, r * .72 + Math.sin(q) * r * 1.0, 0]); } K.tube(pts, .012, tint(brass, .6), BRASS | IN, 4); at(); };
    pot(-4.2, 1.35, .2, .75); pot(-4.2, 1.85, .27, .55); pot(-4.2, 2.45, .16, .9);
    { const x = 1.4, z = 2.45, y1 = top - .22; K.tube([[x, y1, z], [x, y1 - .12, z]], .02, dark, WY | IN, 5); K.surf(6, 14, (u, v) => { const q = v * 6.2832, w = .1 + .02 * Math.sin(u * 6.28), yy = y1 - .16 - .75 * (1 - Math.cos(q)) * .5 * (1.5 + .2 * u); return [x + Math.sin(q) * (.13 + .05 * u) + (u - .5) * w, yy, z + (u - .5) * .1 + .03 * Math.sin(q * 2 + u * 5)]; }, [.82, .82, .8], GLOW | IN); } }
  await turn('grounds: cabin rafters');

  // ---- By the fire-side wall near the door: the visitor's overcoat on its peg, big as a tent; the haversack below the front wall.
  { const py = SIZE.peg, len = SIZE.coat; at(hx - .06, 0, .4, -Math.PI / 2); K.tube([[0, py, 0], [0, py + .05, .3]], .045, dark, WZ | IN, 6);
    K.surf(18, 14, (u, v) => { const xx = (u - .5), wide = 1.0 + .55 * Math.min(1, v * 6) + .25 * v, fold = Math.abs(Math.sin(u * 3.1416 * 4.5 + .4)) * (.05 + .13 * v) + .06 * Math.sin(u * 3.1416) * (1 - v), neck = Math.max(0, 1 - v * 7); return [xx * wide * (1 - .55 * neck), py + .12 - v * len - neck * .1 * Math.abs(xx) * 2 - .25 * Math.min(1, v * 6) * Math.abs(xx) * 1.2, .1 + fold + .2 * neck * (1 - Math.abs(xx) * 2) + .12 * Math.sin(u * 3.1416)]; }, (u, v) => tint([.05, .043, .038], .8 + .5 * Math.abs(Math.sin(u * 3.1416 * 4.5 + .4))), CLOTH | IN);
    for (const s of [-1, 1]) K.tube([[s * .72, py - .22, .2], [s * .98, py - 1.1, .22], [s * 1.02, py - 2.05, .2]], [.2, .19, .15], [.05, .043, .038], CLOTH | IN, 7); for (let i = 0; i < 2; i++) K.rbox(-.6 + i * .78, -.18 + i * .78, py - len * .62, py - len * .62 + .06, .3, .36, .02, [.035, .03, .027], CLOTH | IN);
    at(4.95, 0, -3.72); K.lathe(0, 0, [[0, .28], [.1, .36], [.45, .38], [.8, .32], [1.0, .22], [1.08, .15], [1.12, .18], [1.2, .15], [1.22, .04]], (j, q) => tint([.17, .15, .1], .8 + .25 * Math.sin(q * 3 + j)), CLOTH | IN, 10); circles.push([4.95, -3.72, .36]); }

  // ---- The pink umbrella, flowered, furled, leaning on the chimney breast beside the fire, where the light finds it.
  { at(); const A = [-4.12, .15, .22], B = [-4.46, 1.85, .46], d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], P = (t) => [A[0] + d[0] * t, A[1] + d[1] * t, A[2] + d[2] * t]; K.tube([P(0), P(.05)], [.008, .014], brass, BRASS | IN, 5);
    const prof = [[.05, .02], [.09, .05], [.2, .075], [.4, .085], [.58, .075], [.68, .05], [.72, .035], [.74, .02]], s1 = [-.9, 0, -.42], s2 = [.05, 1, 0];
    K.flat = true; K.surf(prof.length - 1, 16, (u, v) => { const j = Math.min(prof.length - 2, Math.floor(u * (prof.length - 1))), f = u * (prof.length - 1) - j, t = prof[j][0] + (prof[j + 1][0] - prof[j][0]) * f, r = (prof[j][1] + (prof[j + 1][1] - prof[j][1]) * f) * (1 + .22 * Math.cos(v * 6.2832 * 8)), q = v * 6.2832 + t * 2.5, c = P(t); return [c[0] + (Math.cos(q) * .42 + Math.sin(q) * .9) * r * .9, c[1] + Math.sin(q) * .1 * r, c[2] + (Math.cos(q) * .9 - Math.sin(q) * .42) * r * .9]; }, (u, v) => { const i = Math.floor(u * 7), j = Math.floor(v * 16), f = hsh(i * 3 + 1, j * 5 + 2); return f > .82 ? [.95, .8, .82] : f > .7 ? [.7, .12, .3] : f > .64 ? [.25, .4, .15] : tint([.8, .27, .45], .85 + .25 * hsh(i, j)); }, CLOTH | IN); K.flat = false;
    K.tube([P(.72), P(.76)], .03, [.6, .16, .3], CLOTH | IN, 6); K.tube([P(.74), P(.9), [B[0] + .0, B[1] + .08, B[2] + .0], [B[0] + .06, B[1] + .15, B[2] + .07], [B[0] + .14, B[1] + .1, B[2] + .16], [B[0] + .15, B[1] + .0, B[2] + .18]], [.016, .02, .024, .025, .025, .022], [.22, .12, .05], WY | IN, 6); circles.push([-4.3, .34, .2]); }

  // ---- The lantern on its chain from the beam: it lights the door end and the bed.
  { const [lx, ly, lz] = SPOT.lantern; at(lx, 0, lz); K.tube([[0, top - .22, 0], [0, ly + .42, 0]], .01, iron, IRON | IN, 4, false); K.lathe(0, 0, [[ly + .3, .17], [ly + .36, .1], [ly + .42, .03], [ly + .44, .05]], iron, IRON | IN, 6); K.lathe(0, 0, [[ly - .26, .13], [ly - .22, .16], [ly - .19, .16]], iron, IRON | IN, 6); for (let i = 0; i < 4; i++) { const q = i * 1.5708 + .785; K.tube([[Math.cos(q) * .15, ly - .2, Math.sin(q) * .15], [Math.cos(q) * .15, ly + .3, Math.sin(q) * .15]], .011, iron, IRON | IN, 4, false); }
    K.lathe(0, 0, [[ly - .19, .035], [ly - .06, .035], [ly - .055, .008], [ly - .03, .006]], [.5, .42, .28], GLOW | IN, 7); /* an open cage with a candle stub; its flame is two of the fire's own sheets */ for (const a of [.4, 1.97]) furnish.cards.push([cx + lx, F + ly - .07, cz + lz, .17, .3, a, 11 + a]); }
  at(); await turn('grounds: cabin small things');
  return { rects, circles, boxes };
}
