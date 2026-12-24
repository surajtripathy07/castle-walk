// Everything is placed from here, in metres, room centre on the floor at the origin.
// Angles are measured from +x towards +z. The portrait hole is at +z, so the castle's corridor lies beyond +z.
export const R = 6.8, WT = 1.15, H = 4.55, CEIL = 5.0;
// Furniture was first placed for a wider room (8.3); K brings those positions in, so the room is as crowded as the books have it.
export const K = R / 8.3;
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const deg = (d) => d * Math.PI / 180;
export const polar = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
export const norm2 = (x, y) => { const l = Math.hypot(x, y); return l < 1e-9 ? null : [x / l, y / l]; };
export const archPts = (hw, spring, apex, n = 14) => { const h = apex - spring, c = (h * h - hw * hw) / (2 * hw), R0 = hw + c, a1 = Math.atan2(h, c), o = []; for (let i = 0; i <= n; i++) { const a = a1 * i / n; o.push([-(Math.cos(a) * R0 - c), spring + Math.sin(a) * R0]); } for (let i = n - 1; i >= 0; i--) o.push([-o[i][0], o[i][1]]); return o; };
// Distance outside a pointed arch opening (negative inside), in the wall's own (s, y) plane.
export const archSd = (s, y, hw, spring, apex) => { if (y < spring) return Math.abs(s) - hw; const h = apex - spring, c = (h * h - hw * hw) / (2 * hw), R0 = hw + c; return Math.hypot(Math.abs(s) + c, y - spring) - R0; };

// The hearth faces west across the room, so an armchair before it has the boys' stair behind it (B4 c19).
export const FIRE = { a: 0, w: 1.3, h: 1.62, d: .95, breastW: 2.6, breastD: .62, mantel: 2.0, hearth: [2.35, 1.05] };
// The hole is a climb: its lip stands well above the floor (B1 c7).
export const HOLE = { a: deg(90), r: .74, cy: .80 + .74, lip: .80, len: WT + .05 };
// Boys' stair across the room from the hole (B2 c5); girls' stair nearer, both seen from the notice board (B5 c17).
export const DOORS = { girls: { a: deg(150), hw: .58, spring: 1.95, apex: 2.55 }, boys: { a: deg(214), hw: .58, spring: 1.95, apex: 2.55 } };
export const BOARD = { a: deg(121), w: 2.3, h: 1.4, y: .85 };
export const CLOCK = { a: deg(52), y: 3.05, r: .36 };
export const TAP = { a: deg(182), w: 2.7, y0: 1.05, y1: 3.85 };
// Tall windows on the grounds side; the middle one opens for an owl (B4 c14).
export const WINS = [deg(262), deg(296), deg(330)].map((a, i) => ({ a, hw: .78, ghw: .52, sill: .82, spring: 3.25, apex: 4.05, opens: i === 1 }));
export const OPENINGS = [
  // The fireplace is cut through the wall too: its box runs back past the wall's face.
  { kind: 'fire', a: FIRE.a, sd: (s, y) => Math.max(Math.abs(s) - FIRE.w - .05, y - FIRE.h - .45) },
  { kind: 'hole', a: HOLE.a, sd: (s, y) => Math.hypot(s, y - HOLE.cy) - HOLE.r },
  ...Object.entries(DOORS).map(([k, d]) => ({ kind: k, a: d.a, sd: (s, y) => archSd(s, y, d.hw + .04, d.spring, d.apex) })),
  ...WINS.map((w, i) => ({ kind: 'win' + i, a: w.a, sd: (s, y) => y < w.sill ? w.sill - y : archSd(s, y, w.hw, w.spring, w.apex) }))
];
// Signed distance to the nearest opening at a point of the inner wall, given its angle and height.
export function wallSd(a, y) { let d = 1e9; for (const o of OPENINGS) { let da = Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a)); d = Math.min(d, o.sd(da * R, y)); } return d; }

// Towards the moon: out through the middle window and up.
export const MOON = (() => { const v = [Math.cos(deg(304)), .52, Math.sin(deg(304))], l = Math.hypot(...v); return v.map(x => x / l); })();
// Probe volume of baked light: covers the room, the hole's tunnel and the foot of both stairs.
export const VOL = { n: [52, 18, 52], min: [-9.7, 0, -9.7], size: [19.4, 5.4, 19.4] };
export const FLOORMAP = { w: 512, h: 512, r: R + .1 };

// Armchairs: [x, z, yaw, kind, size, tint, sag]. kind 0 fat club chair, 1 wing chair, 2 low tub chair.
// Tints index the shader's palette: faded crimson, oxblood leather, old gold, moss brown, rose, tobacco.
export const CHAIRS = (() => { const o = [], r = rng(31), TINTS = [0, 1, 2, 5, 4, 3, 1, 0, 5], put = (x, z, yaw, kind, size, tint) => { const n = o.length; o.push([x * K, z * K, yaw, kind === 1 ? 1 : 0, size * (.94 + r() * .1), TINTS[(tint + n) % 9], .5 + r() * .5]); }; // squashy club chairs, one in three a wingback; reds and browns
  const faceTo = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);
  const F = [6.35, 0]; // the hearth front
  // Few chairs, in groups round the edge, so the middle stays open floor where the whole House gathers (B2 c5, B4 c17, B6 c24).
  // The good chairs by the fire (B1 c12, B5 c13).
  put(4.35, .1, faceTo(4.35, .1, F[0], F[1]) + .0, 0, 1.08, 0);
  put(4.75, -1.65, faceTo(4.75, -1.65, F[0], F[1]) - .1, 1, 1.02, 1);
  put(4.8, 1.75, faceTo(4.8, 1.75, F[0], F[1]) + .12, 0, 1.0, 2);
  // Third seat at the window table (B6 c25, B4 c23).
  put(-2.3, -6.9, faceTo(-2.3, -6.9, -.3, -6.6), 0, .97, 2);
  // The chair nearest the portrait hole, with its lamp (B1 c9).
  put(2.9, 6.9, faceTo(2.9, 6.9, 1.5, 0), 1, 1.0, 0);
  // By the windows (B1 c11, B4 c14, B6 c25).
  put(-.8, -5.95, faceTo(-.8, -5.95, 0, -8.5) + Math.PI, 0, 1.0, 5);
  put(1.85, -5.95, faceTo(1.85, -5.95, 2.5, -8.2) + Math.PI + .5, 2, .95, 2);
  // Corners to sit apart in (B3 c15, B1 c16).
  put(4.95, -4.75, faceTo(4.95, -4.75, 3.2, -4.2), 0, 1.02, 3);
  put(-6.7, -1.75, faceTo(-6.7, -1.75, 0, -.6), 0, 1.1, 1);
  put(-6.7, 1.2, faceTo(-6.7, 1.2, 0, 0) + .3, 2, .98, 0);
  put(-5.0, -5.4, faceTo(-5.0, -5.4, -2.6, -4.6), 0, 1.0, 5);
  put(3.3, -5.55, faceTo(3.3, -5.55, 3.45, -4.15), 1, .98, 4);
  return o; })();
// Small lopsided tables (B2 c5): [x, z, yaw, kind (0 round, 1 oblong), tilt].
export const TABLES = [[5.55, 3.3, .4, 0, .022], [-.55, -7.25, .2, 1, .018], [3.9, 6.3, -.3, 0, .015], [-6.9, -.3, 1.5, 1, .02], [-3.75, -6.0, .5, 0, .025], [3.45, -4.15, -.5, 1, .016], [3.15, 1.05, 0, 0, .01]].map(([x, z, ...t]) => [x * K, z * K, ...t]);
// The lamp on the table by the chair nearest the hole.
export const LAMP = [3.9 * K, 6.3 * K];
// Candle pools: [x, y, z]. On tables, the mantel and iron brackets between the windows.
// A candle on the wall of each stair well, above the fourth step, so the stairs can be seen winding up.
const wellCandle = (a) => { const lx = R + 1.15 + 1.35 - .25, lz = 1.22, c = Math.cos(a), s = Math.sin(a); return [c * lx - s * lz, 1.55, s * lx + c * lz]; };
// Wall brackets, by angle, in the gaps between windows, doors, board and tapestry.
export const SCONCES = [279, 313, 170, 104, 72, 138, 201, 238];
export const CANDLES = [wellCandle(deg(150)), wellCandle(deg(214)), ...[[5.2, .74, 3.47], [-.45, .74, -7.38], [-.72, .74, -7.15], [-6.8, .74, -.25], [3.36, .74, -4.05], [-3.67, .74, -6.08]].map(([x, y, z]) => [x * K, y, z * K]), [R - .88, 2.0, -1.8], [R - .88, 2.0, 1.8], ...SCONCES.map(d => [Math.cos(deg(d)) * (R - .28), 2.25, Math.sin(deg(d)) * (R - .28)])];
// Where the fire's light comes from, for the baker: a bed of embers and three tongues of flame.
export const FIREPTS = [[R - .22, .3, 0], [R - .28, .42, -.3], [R - .28, .42, .3], [R - .18, .68, 0], [R - .12, .92, -.08]];
// Rugs: [x, z, rx, rz, yaw, kind]. kind 0 the hearthrug, 1 the rug at the foot of the girls' stair, 2 the big faded middle rug.
export const RUGS = [[R - 3.0, 0, 1.4, 2.15, 0, 0], [Math.cos(deg(150)) * (R - 1.2), Math.sin(deg(150)) * (R - 1.2), .7, 1.05, deg(150), 1]];
export const SPIRAL = { r: 1.35, newel: .2, rise: .185, per: deg(22), out: 1.55 };
// The whole stair from this room up to a dormitory, counted in steps from the foot. At step `change` one page hands over to the other: from there only
// well wall, steps and candles are in view. `top` steps lead to the dormitory's landing, whose door is `land` radians further round.
// Candles stand on the well wall at these steps; the first is wellCandle above, the light of the rest is worked out in the shader, the same in both rooms.
export const STAIR = { change: 13, top: 37, land: .85, candles: [10.5, 17.5, 24.5, 31.5], candleY: 1.45, draw: [0, 40], wall: [0, 8.4] };
// No bend in the bright end of the light here; the dormitories use one (dlayout.js).
export const KNEE = 0;
export const GIFTS = [[.45, -3.5, .62], [-2.1, -4.1, .55], [2.35, -3.7, .55]]; // heaps of presents at Christmas: x, z, how far to keep off
