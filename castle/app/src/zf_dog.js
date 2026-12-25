// The three-headed dog's shapes (B1 c9, c16), made off the main thread. zf_live.js gives them fur and movement.
// Every corner's two texture numbers are spare here, so they carry [length of fur, how far it follows the jaw]; on the bits they carry [which bit, jaw].
import { M } from './build.js'; import { limb, egg, melt, skin } from './sculpt.js'; import { puff, tube, mix, cl } from './c_kit.js';
const st = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const COAT = [.40, .275, .18], DARK = [.115, .085, .07], TAN = [.60, .42, .26], LIP = [.055, .042, .045];
const blend = (a, b, k) => a.map((v, i) => mix(v, b[i], k));
export const BIT = { eye: 0, nose: 1, tongue: 2, tooth: 3, drool: 4, gum: 5 };

const flesh = (g, f, lo, hi, h, paint) => { const { P, N, T } = skin(f, lo, hi, h), b = g.p.length / 3; P.forEach((p, i) => { const q = paint(p, N[i]); g.v(p, N[i], [q.fur, q.jaw || 0], M.CLOTH, q.col, q.ao ?? 1); }); for (const t of T) g.tri(b + t[0], b + t[1], b + t[2]); return g; };

// Muzzle toward +z. The mouth is cut as a real slit so that the jaw can drop without tearing the cheek.
const SLIT = -.205;
const headShape = (p) => { const b = [Math.abs(p[0]), p[1], p[2]], L = (a, c, r, s) => limb(p, a, c, r, s), l = (a, c, r, s) => limb(b, a, c, r, s);
  let d = egg(p, [0, .08, -.02], [.35, .31, .40]); const add = (e, k = .08) => { d = melt(d, e, k); };
  add(L([0, .0, .26], [0, -.045, .84], .205, .135), .12); add(l([.075, -.07, .46], [.075, -.10, .86], .115, .085), .06); add(l([.115, -.14, .40], [.10, -.155, .78], .085, .06), .05);
  add(l([.23, -.04, .10], [.17, -.10, .42], .15, .08), .08); add(l([.07, .235, .27], [.215, .225, .20], .075, .055), .06); add(egg(p, [0, .31, -.16], [.055, .06, .26]), .08);
  add(L([0, -.24, .02], [0, -.285, .50], .17, .10), .07); add(L([0, -.285, .50], [0, -.275, .80], .10, .078), .05);
  add(l([.24, .27, -.10], [.40, .33, -.16], .095, .075), .06); add(l([.40, .33, -.16], [.485, .10, -.04], .075, .07), .05); add(l([.485, .10, -.04], [.475, -.10, .04], .068, .035), .04);
  add(L([0, -.02, -.20], [0, -.10, -.75], .33, .42), .16); add(L([0, -.10, -.75], [0, -.14, -2.3], .42, .60), .2); for (const k of [0, 1, 2]) add(L([-.2, -.33 - k * .03, -.32 - k * .2], [.2, -.33 - k * .03, -.32 - k * .2], .11, .11), .09);
  const cut = (e, k = .03) => { d = -melt(-d, e, k); };
  cut(egg(b, [.155, .165, .385], [.062, .050, .075])); cut(Math.max(limb([p[0] * .35, p[1], p[2]], [0, SLIT, .42], [0, SLIT + .005, 1.1], .030, .040), -(p[2] - .33)), .02); cut(egg(b, [.052, .055, .985], [.022, .018, .03]), .01); cut(egg(p, [0, .235, .42], [.03, .06, .14]), .05); return d; };
const headPaint = (p, n) => { const x = Math.abs(p[0]), y = p[1], z = p[2], muzzle = st(.30, .60, z), low = y < SLIT, inMouth = z > .36 && Math.abs(y - SLIT) < .075 && Math.abs(n[1]) > .5 && (low ? n[1] > 0 : n[1] < 0) && x < .15;
  const brindle = Math.sin(z * 17 + Math.sin(y * 9 + x * 5) * 1.6) * .5 + .5; let col = blend(COAT, DARK, .25 + .45 * brindle * (1 - muzzle));
  col = blend(col, DARK, .85 * st(.45, .85, z)); col = blend(col, TAN, .7 * st(.055, .02, Math.hypot(x - .115, y - .275, (z - .30) * .8)) + .5 * st(.0, -.1, y) * st(.6, .2, Math.abs(z - .1))); col = blend(col, DARK, .8 * st(.13, .07, Math.hypot(x - .155, y - .165, (z - .36) * .8))); if (x > .38 && z > -.4) col = blend(col, DARK, .6);
  const lip = z > .34 && Math.abs(y - SLIT) < .065 ? 1 : 0; if (lip) col = LIP; if (inMouth) col = [.20, .055, .06];
  let fur = mix(.42, .13, muzzle); fur = mix(fur, 1, st(-.25, -.8, z)); if (x > .36 && z > -.4) fur = .24; fur *= st(.05, .10, Math.hypot(x - .155, y - .165, z - .40)); fur *= 1 - st(.92, .98, z) * (low ? 0 : 1); if (lip || inMouth) fur = 0;
  return { col, fur, jaw: low ? st(.02, .40, z) : 0, ao: mix(1, .55, st(.05, -.45, y)) }; };

const legShape = (p) => { const L = (a, c, r, s) => limb(p, a, c, r, s); let d = L([0, .20, -.04], [0, .75, -.10], .17, .175); const add = (e, k = .06) => { d = melt(d, e, k); };
  add(L([0, .75, -.10], [0, 1.45, -.06], .175, .27), .14); add(L([0, 1.45, -.06], [0, 2.3, .06], .27, .50), .2); add(egg(p, [0, .15, .10], [.27, .15, .25]), .1); add(egg(p, [.0, .62, -.27], [.06, .07, .06]), .06);
  for (const [x, z, r] of [[-.205, .24, .088], [-.072, .34, .098], [.072, .34, .098], [.205, .24, .088]]) { add(L([x * .8, .17, z - .16], [x, .10, z], r * .95, r), .035); } for (const x of [-.138, 0, .138]) d = -melt(-d, L([x, .24, .26 - Math.abs(x) * .4], [x, .03, .50], .010, .022), .03); return Math.max(d, -p[1] - .002); };
const legPaint = (p) => ({ col: blend(blend(COAT, TAN, .55 * st(.7, .1, p[1])), DARK, .30 + .35 * (.5 + .5 * Math.sin(p[1] * 13 + p[2] * 7)) * st(.3, .9, p[1])), fur: mix(.16, 1, st(.35, 1.5, p[1])), ao: mix(.45, 1, st(0, .16, p[1])) });

const bodyShape = (p) => { const b = [Math.abs(p[0]), p[1], p[2]]; let d = egg(p, [0, 2.15, -.1], [1.62, 1.75, 1.55]); const add = (e, k = .3) => { d = melt(d, e, k); }; add(egg(p, [0, 2.05, -2.2], [1.6, 1.62, 2.4]), .5); add(egg(b, [1.0, 2.5, .45], [.66, 1.05, .85])); add(egg(p, [0, 1.75, 1.05], [.75, .95, .55]), .4); add(limb(p, [0, 3.72, -3], [0, 3.86, .2], .20, .26), .4); add(limb(b, [.62, 3.1, .2], [.72, 3.0, 1.3], .75, .60), .35); add(limb(p, [0, 3.35, .2], [0, 3.35, 1.3], .75, .62), .35); return d; };
const bodyPaint = (p, n) => ({ col: blend(blend(COAT, TAN, .4 * st(1.6, .8, p[1])), DARK, .25 + .4 * (.5 + .5 * Math.sin(p[2] * 6 + Math.sin(p[1] * 4) * 1.5)) + .3 * st(3, 3.9, p[1])), fur: 1, ao: mix(.35, 1, st(.4, 2.6, p[1])) });

const bits = (Mesh) => { const g = new Mesh(), tag = (id, jaw, make) => { const a = g.u.length; make(); for (let i = a; i < g.u.length; i += 2) { g.u[i] = id; g.u[i + 1] = typeof jaw === 'function' ? jaw(g.p[i / 2 * 3 + 1]) : jaw; } };
  for (const e of [-1, 1]) tag(BIT.eye, 0, () => puff(g, [e * .155, .158, .352], [.066, .066, .066], 0, 1, M.WET, [.9, .8, .6], [18, 12]));
  tag(BIT.nose, 0, () => { puff(g, [0, .045, .955], [.078, .058, .062], 0, .8, M.WET, [.035, .03, .032], [18, 12]); });
  tag(BIT.gum, 0, () => puff(g, [0, SLIT + .055, .58], [.115, .022, .30], 0, .9, M.WET, [.26, .07, .08], [14, 6])); tag(BIT.gum, 1, () => puff(g, [0, SLIT - .055, .55], [.10, .022, .26], 0, .9, M.WET, [.22, .06, .07], [14, 6]));
  tag(BIT.tongue, 1, () => puff(g, [0, SLIT - .028, .60], [.066, .020, .25], 0, .9, M.WET, [.52, .17, .19], [12, 8]));
  const tooth = (x, y, z, l, r, up_, lean = 0) => tag(BIT.tooth, up_ ? 1 : 0, () => { const s = up_ ? 1 : -1; tube(g, [[x, y - s * .02, z], [x * 1.02, y + s * l * .5, z + lean * .4 + .006], [x * 1.03, y + s * l, z + lean]], (t) => r * (1 - t * .93), M.WET, (t) => blend([.34, .22, .13], [.80, .76, .64], cl(t * 1.7, 0, 1)), { n: 7 }); });
  for (const e of [-1, 1]) { tooth(e * .096, SLIT + .045, .835, .128, .0195, 0, -.034); tooth(e * .074, SLIT - .040, .872, .088, .0155, 1, -.022); for (let i = 0; i < 3; i++) tooth(e * (.018 + i * .022), SLIT + .035, .905 - i * .012, .030, .0085, 0); for (let i = 0; i < 3; i++) { tooth(e * (.112 + i * .008), SLIT + .03, .72 - i * .085, .040 + i * .008, .015, 0); tooth(e * (.092 + i * .008), SLIT - .035, .74 - i * .085, .034 + i * .006, .013, 1); } }
  for (const [x, z, l, r] of [[.125, .74, .42, .0060], [-.13, .66, .62, .0065], [.10, .84, .24, .0045], [-.085, .86, .30, .0050]]) tag(BIT.drool, 0, () => tube(g, Array.from({ length: 9 }, (_, i) => [x, SLIT - .02 - l * i / 8, z]), (t) => r * (1.5 - 1.1 * Math.sin(t * 2.6) + (t > .9 ? .9 : 0)), M.WET, (t) => [t, .8, .8], { n: 5 }));
  return g; };
export const dogPieces = (W, Mesh) => ({ zHead: flesh(new Mesh(), headShape, [-.68, -.95, -2.5], [.68, .52, 1.12], .046, headPaint).done(), zBits: bits(Mesh).done(), zLeg: flesh(new Mesh(), legShape, [-.62, -.04, -.62], [.62, 2.35, .62], .058, legPaint).done(), zBody: flesh(new Mesh(), bodyShape, [-1.9, .3, -3.2], [1.9, 4.3, 2.2], .125, bodyPaint).done() });
