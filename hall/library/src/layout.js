// The library in its own frame, in metres. The door is at the origin; you walk in toward -z. Every other file takes its numbers from here.
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const H = 9, WALL = .4, EYE = 1.62, RAD = .27;
// Edge for edge the castle's own round arch (2.2 by 3.0): any difference shows as a black rim round the way out.
export const DOOR = { hw: 1.1, spring: 1.9, apex: 3.0 };
export const FRONT = { hw: 9, z1: -12.4 };                       // the reading end, narrower than the stacks
export const STACK = { n: 28, z0: -14, pitch: 1.95, t: .58, h: 4.7, aisle: 1.9, banks: [[1.9, 17.4], [19.4, 34.8]], hw: 36.2 };
export const BACK = -68.6, ARCH = { hw: 1.45, spring: 2.5, apex: 3.9 };   // the wall with the roped arch
export const RS = { hw: 7.4, z0: -69, z1: -85, h: 5.6, n: 6, zc: -71.3, pitch: 2.1, t: .56, sh: 4.7, x0: .98, x1: 6.2 };
export const rangeZ = (i) => STACK.z0 - STACK.pitch * i;
// Row r runs between range r-1 and range r; row 0 is against the front wall, row 28 against the back.
export const rowZ = (r) => STACK.z0 + STACK.pitch / 2 - STACK.pitch * r;
export const rsZ = (i) => RS.zc - RS.pitch * i;
export const WINS = [-3.7, -6.5, -9.3].map(z => ({ z, hw: .62, sill: .95, spring: 5.2, apex: 6.5 }));
export const MOON = (() => { const v = [-.80, .44, -.15], l = Math.hypot(...v); return v.map(a => a / l); })();
export const TABLE = { x: -6.1, z: -6.3, hw: .62, hl: 2.3, h: .77 }, TABLE2 = { ...TABLE, x: 5.7, z: -6.1 };
export const HIDE = { x: -3.35, z0: -4.1, z1: -9.3, t: .34, h: 2.7 };     // one thin case with gaps, to stand behind and watch the table
// Side on, at the mouth of the main aisle: whoever sits there has the door, the table and the whole aisle in view.
// Heights of the shelf boards, and how far apart the uprights stand.
export const BOARDS = (() => { const o = [.14]; for (const h of [.46, .43, .39, .37, .35, .34, .33, .32, .31, .30, .30, .30, .30]) o.push(o[o.length - 1] + h); return o; })();
export const BAY = 1.1;
export const DESK = { x: 1.62, z: -10.5, hw: .42, hd: .95, h: .82 };
export const CASES = [ { axis: 'x', at: 8.98, a: -1.6, b: -11.8, dir: -1, h: 4.7 }, { axis: 'z', at: -.42, a: 1.9, b: 8.6, dir: -1, h: 4.7 }, { axis: 'z', at: -.42, a: -8.6, b: -1.9, dir: -1, h: 4.7 } ].map(c => ({ ...c, t: .32 }));
export const STAND = { x0: -1.5, x1: 1.5, z: -84.5, d: .5, h: .46 };      // the deep bottom shelf at the very end, where the black book is
// Oil lamps on the ends of the shelves along the main aisle: about every third range, now one side, now the other.
export const ENDL = (() => { const r = rng(12), o = []; for (let m = 0; m < 14; m++) { const i = m === 13 ? 27 : m * 2 + (r() < .5 ? 0 : 1), s = m % 2 ? 1 : -1; o.push([s * (STACK.aisle - .33), 2.18, rangeZ(i), s]); } o.push([.33 - STACK.aisle, 2.18, rangeZ(27), -1]); return o; })();
// At most one lamp in a row on each bank, and none in many: x, y, z, strength. Index row*4 + side*2 + bank.
export const ROWL = (() => { const r = rng(77), o = []; for (let q = 0; q <= STACK.n; q++) for (let s = 0; s < 2; s++) for (let b = 0; b < 4; b++) { const on = q !== 0, [x0, x1] = STACK.banks[b >> 1], bay = (b % 2 ? 8 : 1) + Math.floor(r() * 5), x = x0 + .4 + 1.1 * (bay + 0) , f = q === STACK.n ? 1 : r() < .5 ? 1 : -1; o.push({ on, x: (s ? 1 : -1) * Math.min(x, x1 - 1), y: 2.05 + r() * .3, z: rowZ(q) + f * .38, f, k: .7 + r() * .4 }); } return o; })();
export const TLAMPS = [[TABLE.x + .05, TABLE.h + .43, TABLE.z - 1.15, 1], [TABLE.x - .1, TABLE.h + .43, TABLE.z + 1.3, .8], [DESK.x + .12, DESK.h + .43, DESK.z - .62, 1.1], [TABLE2.x + .06, TABLE2.h + .43, TABLE2.z - .9, .85], [TABLE2.x - .1, TABLE2.h + .43, TABLE2.z + 1.25, .75],
  // Wall lamps: one each side of the way out, one on the right-hand wall. The fifth number is the side its bracket is on.
  [1.57, 2.18, -.42, .8, 1], [-1.57, 2.18, -.42, .8, -1], [8.49, 2.18, -5.1, .8, 1]];
export const CHAIRS = [[TABLE.x + 1.02, TABLE.z - 1.0, 1.45], [TABLE.x + 1.0, TABLE.z + .75, 1.75], [TABLE.x - 1.02, TABLE.z - .3, -1.6], [DESK.x + .82, DESK.z + .1, 1.62], [TABLE2.x - 1.0, TABLE2.z - .7, -1.75], [TABLE2.x + 1.0, TABLE2.z + .3, 1.5], [TABLE2.x + 1.04, TABLE2.z - 1.3, 1.35]];
export const LADDERS = [[1.46, rangeZ(5), 1], [-1.46, rangeZ(14), -1], [1.46, rangeZ(20), 1]];
// Solid boxes for the visitor: x0, x1, z0, z1.
export const SOLID = (() => { const o = [], box = (a, b, c, d) => o.push([Math.min(a, b), Math.max(a, b), Math.min(c, d), Math.max(c, d)]);
  for (let i = 0; i < STACK.n; i++) for (const [a, b] of STACK.banks) for (const s of [-1, 1]) box(s * a, s * b, rangeZ(i) - STACK.t / 2, rangeZ(i) + STACK.t / 2);
  for (let i = 0; i < RS.n; i++) for (const s of [-1, 1]) box(s * RS.x0, s * RS.x1, rsZ(i) - RS.t / 2, rsZ(i) + RS.t / 2);
  for (const T of [TABLE, TABLE2]) box(T.x - T.hw, T.x + T.hw, T.z - T.hl, T.z + T.hl); box(HIDE.x - HIDE.t / 2, HIDE.x + HIDE.t / 2, HIDE.z0, HIDE.z1); box(DESK.x - DESK.hw, DESK.x + DESK.hw, DESK.z - DESK.hd, DESK.z + DESK.hd);
  for (const c of CASES) c.axis === 'x' ? box(c.at - c.t, 9.2, c.a, c.b) : box(c.a, c.b, c.at - c.t, 0); box(-3.6, 3.6, -84.62, -85.2); box(STAND.x0, STAND.x1, STAND.z + STAND.d / 2, -85);
  for (const [x, z] of CHAIRS) box(x - .24, x + .24, z - .24, z + .24); for (const [x, z, s] of LADDERS) box(x - .02 * s, s * 1.95, z - .27, z + .27); return o; })();
export const ROPE = { z: BACK + .16, half: .34 };
const inside = (x, z) => { const r = RAD;
  if (z > -WALL - r && Math.abs(x) < DOOR.hw - r) return z < .1;
  if (z <= -WALL - r && z > FRONT.z1) return Math.abs(x) < FRONT.hw - r;
  if (z <= FRONT.z1 && z > BACK + r) return (z < FRONT.z1 - r || Math.abs(x) < FRONT.hw - r) && Math.abs(x) < STACK.hw - r;
  if (z <= BACK + r && z > RS.z0 - r) return Math.abs(x) < ARCH.hw - r;
  return z <= RS.z0 - r && z > RS.z1 + r && Math.abs(x) < RS.hw - r; };
export function open(x, z) { if (!inside(x, z)) return false; for (const b of SOLID) { const dx = Math.max(b[0] - x, 0, x - b[1]), dz = Math.max(b[2] - z, 0, z - b[3]); if (dx * dx + dz * dz < RAD * RAD) return false; } return true; }
