// The dormitories at the top of the two stairs: round rooms under a tower's conical roof. The shell, the door and the stair are the same
// in both (the girls' room is never described, so it follows the boys' in form, B3 c13); the windows, beds, rugs and big pieces are each room's own. Same units and angles as layout.js;
// the shared modules (geo.js, shaders.js, bake.mjs) are bundled against this file in place of layout.js.
// Spelled '../src/' because the plain './layout.js' is swapped for this very file when a dormitory is bundled.
export { rng, deg, polar, norm2, archPts, archSd } from '../src/layout.js';
import { WHO } from './who.js';
import { deg, archSd, SPIRAL as SP, STAIR as ST, DOORS as ROOM_DOORS, WT as ROOM_WT } from '../src/layout.js';

const GIRLS = WHO === 'girls';

export const R = 4.6, WT = ROOM_WT, H = 3.4, APEX = 8.1;
// The shared shell code reads CEIL for the top of the room; here that is the apex of the cone.
export const CEIL = APEX;
export const K = 1;
// Things a dormitory has none of; the shared geometry names them.
export const BOARD = null, CLOCK = null, TAP = null, CHAIRS = [], TABLES = [];

// No fire in a dormitory (B4 c12: warming pans, not a grate). A negative width cuts nothing and darkens nothing.
export const FIRE = { a: 0, w: -1, h: -1, d: 0, breastW: 0, breastD: 0, mantel: 0, hearth: [0, 0] };
export const FIREPTS = [];
// No portrait hole either. The shell code always builds one, so it is buried far under the floor and given no size.
// len stays above zero because the reveal divides by it.
export const HOLE = { a: deg(270), r: .001, cy: -100, lip: 0, len: .001 };
// One door, at the stair side; you come up the stair and in through it.
export const DOORS = { stair: { ...ROOM_DOORS.boys, a: deg(90) } };
// High, narrow windows between the beds (B2 c5). All the same size: the moon and glass shaders read the first one's numbers.
export const WINS = (GIRLS ? [deg(208), deg(270), deg(335)] : [deg(180), deg(240), deg(300)]).map((a) => ({ a, hw: .4, ghw: .28, sill: 1.4, spring: 2.45, apex: 2.92, opens: false }));
export const OPENINGS = [
  ...Object.entries(DOORS).map(([k, d]) => ({ kind: k, a: d.a, sd: (s, y) => archSd(s, y, d.hw + .04, d.spring, d.apex) })),
  ...WINS.map((w, i) => ({ kind: 'win' + i, a: w.a, sd: (s, y) => y < w.sill ? w.sill - y : archSd(s, y, w.hw, w.spring, w.apex) }))
];
export function wallSd(a, y) { let d = 1e9; for (const o of OPENINGS) { const da = Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a)); d = Math.min(d, o.sd(da * R, y)); } return d; }
// Height of the roof's underside at a distance from the centre.
export const roofY = (r) => H + (APEX - H) * Math.max(0, 1 - r / (R + .05));

// Towards the moon: out through the middle window and up.
export const MOON = (() => { const v = [Math.cos(deg(GIRLS ? 262 : 246)), .5, Math.sin(deg(GIRLS ? 262 : 246))], l = Math.hypot(...v); return v.map(x => x / l); })();
// Probes cover the room up to the apex and the stair landing beyond the door (+z).
export const VOL = { n: [29, 22, 37], min: [-5.4, 0, -5.4], size: [10.8, 8.3, 14.0] };
export const FLOORMAP = { w: 256, h: 256, r: R + .1, soften: 5 };
// The same stair as the common room's, from a little below the change step up to the landing. The change step is STAIR.change from the foot, STAIR.down below this landing.
export const SPIRAL = SP, STAIR = { ...ST, down: ST.top - ST.change, draw: [2, ST.top], wall: [0, (ST.top + 1) * SP.rise + 3] };
export const STAIR_CX = R + WT + SP.r - .25, STAIR_DOOR = ST.top * SP.per + ST.land, STAIR_Y = (ST.top + 1) * SP.rise;

// Five four-posters, heads to the wall like spokes (B1 c7). Harry's is the nearest the door with nothing in between (B3 c13); Ron's is next to it
// (B5 c11), torn on the side that faces Harry, with clear floor between for the boys to stand round. The window between them has a sill deep enough for an owl.
// Hangings per side [-x, +x, foot] in the bed's own frame (+x is the side of higher angle): 0 drawn, 1 tied to the head post (or the -x post, at the foot), 2 tied to the other, 3 torn.
const BOYS_BEDS = [
  { a: deg(30), who: 'dean', hang: [1, 1, 1] },
  { a: deg(150), who: 'harry', hang: [1, 1, 2] },
  { a: deg(210), who: 'ron', hang: [3, 0, 2] },
  { a: deg(270), who: 'neville', hang: [1, 0, 1] },
  { a: deg(330), who: 'seamus', hang: [0, 1, 2] }
];
// Three beds for the girls, drawn well apart, with a window seat straight ahead of the door and a bookcase on the right.
const GIRLS_BEDS = [
  { a: deg(308), who: 'lavender', hang: [1, 1, 1] },
  { a: deg(184), who: 'hermione', hang: [1, 1, 2] },
  { a: deg(232), who: 'parvati', hang: [0, 1, 2] }
];
export const BEDS = GIRLS ? GIRLS_BEDS : BOYS_BEDS;
// Big pieces against the wall, w along it and d out from it; and round things on the floor. Nobody walks through either.
export const PIECES = GIRLS ? [{ kind: 'seat', a: deg(270), w: 1.15, d: .46, h: .46 }, { kind: 'shelf', a: deg(8), w: 1.2, d: .32, h: 1.5 }] : [];
export const ROUNDS = GIRLS ? [{ kind: 'cat', x: .98, z: .95, r: .34 }] : [];
// Bed frame: head board at HEAD_R from the centre; local +z runs from the head toward the middle of the room.
export const BED = { hw: .56, len: 2.1, post: 2.3, HEAD_R: R - .12, trunkZ: 2.42, cabX: .95, cabZ: .32, cabTop: .745 };
export const bedFrame = (a) => { const yaw = Math.atan2(-Math.cos(a), -Math.sin(a)), hx = Math.cos(a) * BED.HEAD_R, hz = Math.sin(a) * BED.HEAD_R; return { yaw, hx, hz, toWorld: (x, z) => [hx + Math.cos(yaw) * x + Math.sin(yaw) * z, hz - Math.sin(yaw) * x + Math.cos(yaw) * z], toLocal: (wx, wz) => { const dx = wx - hx, dz = wz - hz; return [Math.cos(yaw) * dx - Math.sin(yaw) * dz, Math.sin(yaw) * dx + Math.cos(yaw) * dz]; } }; };

// The lamp on the first bed's cabinet (Dean's, or Lavender's); candles on two others (Harry's and Neville's, B5 c11); one on the landing wall beyond the door.
const cab = (i) => { const f = bedFrame(BEDS[i].a); const [x, z] = f.toWorld(BED.cabX, BED.cabZ); return [x, z]; };
export const LAMP = cab(0);
const landing = (() => { const a = DOORS.stair.a, cx = STAIR_CX, lx = cx + Math.cos(Math.PI - .95) * (SPIRAL.r - .08), lz = Math.sin(Math.PI - .95) * (SPIRAL.r - .08); return [Math.cos(a) * lx - Math.sin(a) * lz, 1.55, Math.sin(a) * lx + Math.cos(a) * lz]; })();
// The first entry burns all night, so the way down is always lit (B1 c9); the rest are the room's candles.
export const CANDLES = [landing, [cab(1)[0], BED.cabTop, cab(1)[1]], [cab(GIRLS ? 2 : 3)[0], BED.cabTop, cab(GIRLS ? 2 : 3)[1]]];
export const WELL_CANDLES = 1;
// Light for the baker: [x, y, z, group, strength, size]. Groups: 0 the landing's candle (the slot the common room gives its fire), 1 lamp, 2 sky, 3 candles.
// The stair's last candle reaches the landing, so the baker needs it too.
function topStep() { const k = ST.candles.at(-1), th = Math.PI + STAIR_DOOR - k * SP.per, lx = STAIR_CX + Math.cos(th) * (SP.r - .12), lz = Math.sin(th) * (SP.r - .12), a = DOORS.stair.a; return [Math.cos(a) * lx - Math.sin(a) * lz, (k + 1) * SP.rise + ST.candleY + .14 - STAIR_Y, Math.sin(a) * lx + Math.cos(a) * lz, 0, .09, .03]; }
export const BAKE_LAMPS = [[LAMP[0], BED.cabTop + .36, LAMP[1], 1, .5, .05], ...CANDLES.map((c, i) => [c[0], c[1] + .14, c[2], i < WELL_CANDLES ? 0 : 3, .09, .03]), topStep()];
// Above the cone nothing is ever seen; those probes are filled from their neighbours.
export const bakeOutside = (p) => { const r = Math.hypot(p.x, p.z); return r < R + .02 && p.y > roofY(r) + .05; };
// Two small flames must light a whole room at the common room's exposure, so the baked light is turned up and its bright end bent over by this much.
export const KNEE = .8;
// Rugs: [x, z, rx, rz, yaw]. The floor shader draws slot 0 as the common room's singed hearthrug, so it is parked out of the room.
const PARKED = [60, 60, .01, .01, 0, 0];
export const RUGS = GIRLS ? [PARKED, [0, .15, 1.45, 1.45, 0, 1], PARKED] : [PARKED, [Math.cos(deg(180)) * 3.0, Math.sin(deg(180)) * 3.0, .5, .75, deg(180), 1], [0, -.1, 1.05, .72, deg(10), 2]];
