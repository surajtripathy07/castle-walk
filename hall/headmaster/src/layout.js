// Everything is placed from here, in metres, room centre on the floor at the origin.
// Angles are measured from +x towards +z. The oak door is at +z, so the stair head and the castle lie beyond +z.
// The room is sized from its fullest scene (B5 c27: nine people and a fight).
export const R = 7.0, WT = 1.2, H = 7.0, CEIL = 9.3;
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const deg = (d) => d * Math.PI / 180;
export const polar = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];
export const archPts = (hw, spring, apex, n = 14) => { const h = apex - spring, c = (h * h - hw * hw) / (2 * hw), R0 = hw + c, a1 = Math.atan2(h, c), o = []; for (let i = 0; i <= n; i++) { const a = a1 * i / n; o.push([-(Math.cos(a) * R0 - c), spring + Math.sin(a) * R0]); } for (let i = n - 1; i >= 0; i--) o.push([-o[i][0], o[i][1]]); return o; };
// Distance outside a pointed arch opening (negative inside), in the wall's own (s, y) plane.
export const archSd = (s, y, hw, spring, apex) => { if (y < spring) return Math.abs(s) - hw; const h = apex - spring, c = (h * h - hw * hw) / (2 * hw), R0 = hw + c; return Math.hypot(Math.abs(s) + c, y - spring) - R0; };

// The fire is on the east wall: a man can step out of it (B5 c37), and Fudge stands beside it (B5 c27).
export const FIRE = { a: 0, w: 1.15, h: 1.5, d: .95, breastW: 2.3, breastD: .55, mantel: 1.9, hearth: [2.0, .95] };
// The oak door: tall and wide enough for Hagrid (B2 c12, B6 c29). It opens inward and to the east, so the perch stands behind it (B2 c12).
export const DOOR = { a: deg(90), hw: .72, spring: 2.3, apex: 3.05, len: .5, open: 1.52 };
// Tall windows over the grounds, on the west (B5 c37, B6 c23).
export const WINS = [deg(152), deg(180), deg(208)].map((a) => ({ a, hw: .9, ghw: .62, sill: 1.15, spring: 4.7, apex: 5.8 }));
export const OPENINGS = [
  // The fireplace is cut through the wall too: its box runs back past the wall's face.
  { kind: 'fire', a: FIRE.a, sd: (s, y) => Math.max(Math.abs(s) - FIRE.w - .05, y - FIRE.h - .45) },
  { kind: 'door', a: DOOR.a, sd: (s, y) => archSd(s, y, DOOR.hw + .04, DOOR.spring, DOOR.apex) },
  ...WINS.map((w, i) => ({ kind: 'win' + i, a: w.a, sd: (s, y) => y < w.sill ? w.sill - y : archSd(s, y, w.hw, w.spring, w.apex) }))
];
// Signed distance to the nearest opening at a point of the inner wall, given its angle and height.
export function wallSd(a, y) { let d = 1e9; for (const o of OPENINGS) { let da = Math.atan2(Math.sin(a - o.a), Math.cos(a - o.a)); d = Math.min(d, o.sd(da * R, y)); } return d; }

// Towards the moon: out through the middle window and up, so its light lies in long lancets across the open floor.
export const MOON = (() => { const v = [Math.cos(deg(177)), .5, Math.sin(deg(177))], l = Math.hypot(...v); return v.map(x => x / l); })();
// The stair head outside the door: a small round landing where somebody can stand and hear the room (B4 c28).
export const LAND = { r: 1.55, c: R + DOOR.len + 1.55, h: 3.6 };
// Probe volume of baked light: the room up into the dome, and the landing.
export const VOL = { n: [44, 26, 52], min: [-8.4, -.2, -8.4], size: [16.8, 9.8, 19.8] };
export const FLOORMAP = { w: 512, h: 512, r: R + .1 };

// The middle of the room is open floor with one carpet on it (B5 c27). Nothing may stand inside CLEAR.
export const CARPET = { r: 3.3 };
export const CLEAR = { x: 0, z: .4, r: 3.2 };
// The enormous claw-footed desk (B2 c12), the high-backed chair behind it (B5 c22), two chairs before it (B4 c30).
export const DESK = { x: 0, z: -4.35, w: 2.7, d: 1.3, h: .8 };
export const SEAT = { x: 0, z: -5.8 };
export const CHAIRS = [[-.82, -3.3, Math.PI + .14], [.82, -3.3, Math.PI - .14]];
// Spindle-legged tables for the silver instruments (B2 c12), at the wall; one is beside the door (B5 c37).
// Two stand by the wall under lamps; two flank the desk, where they are seen at once from the door.
export const TABLES = [[31, 6.08], [124, 6.08], [243, 5.05], [297, 5.05]].map(([d, r]) => { const a = deg(d); return [Math.cos(a) * r, Math.sin(a) * r, a]; });
// Fawkes's golden perch, behind the door and beside it (B2 c12, B4 c30), and the black cabinet beside the perch (B5 c37).
export const PERCH = { x: Math.cos(deg(70)) * 5.6, z: Math.sin(deg(70)) * 5.6, h: 1.52, turn: .9 };
export const CAB = { a: deg(57), w: 1.15, h: 2.05, d: .76, basinY: 1.0 };
// On the wall behind the desk: the Hat's shelf, and beside it the sword's glass case (B2 c12, B4 c30).
export const SHELF = { a: deg(251), y: 1.7, w: .74, d: .34 };
export const CASE = { a: deg(288.5), y: 1.6, w: 1.4, h: .44, d: .25 };
// Wall lamps, lit in the evening (B6 c17), in the gaps between frames.
export const LAMPS = [34, 122, 234, 322].map(d => { const a = deg(d); return [Math.cos(a) * (R - .3), 2.2, Math.sin(a) * (R - .3), a]; });
export const CANDLE = [DESK.x - .78, DESK.h + .02, DESK.z + .12];
export const TORCH = [-1.05, 2.1, LAND.c + .95];

// Portraits: [angle, centre height, width, who]. Height is 1.2 x width. Three tiers, some very near the ceiling (B5 c22).
// who: a key from the paintings list, or null for the next unnamed one. Named ones follow the books:
// the corpulent red-nosed wizard behind the desk (B5 c27), Phineas (B5 c22), Everard and Dilys near the ceiling (B5 c22), Dippet (B5 c37).
export const PORTRAITS = (() => { const o = [], r = rng(41), put = (d, y, w, who = null, extra = {}) => o.push({ a: deg(d), y, w, h: w * 1.2, who, ...extra });
  put(270, 3.75, 1.9, 'fortescue');
  put(0, 3.35, 1.3, null, { breast: 1 });
  for (const d of [76, 64, 52, 40, 28, 340, 328, 316, 304, 290, 240, 228, 104, 116, 128]) put(d, 3.14 + (r() - .5) * .1, 1.14 + r() * .14, d === 304 ? 'phineas' : null);
  for (const d of [22, 38, 54, 70, 90, 106, 122, 235, 251, 289, 303, 317, 332]) put(d, 5.02 + (r() - .5) * .12, 1.28 + r() * .16, d === 251 ? 'dippet' : d === 303 ? 'everard' : d === 317 ? 'dilys' : null);
  return o; })();
// Where the fire's light comes from, for the baker: a bed of embers and three tongues of flame.
export const FIREPTS = [[R - .2, .3, 0], [R - .26, .42, -.3], [R - .26, .42, .3], [R - .16, .68, 0], [R - .1, .92, -.08]];
// People of the fullest scene, for the plan drawing and the walk test: [name, x, z, state]. B5 c27, as the text places them.
export const SCENE_C27 = [['Dumbledore', 0, -5.6, 'sits'], ['McGonagall', 1.25, -5.3, 'stands'], ['Fudge', 5.0, 1.25, 'stands'], ['Kingsley', 1.45, 6.3, 'stands'], ['Dawlish', -1.45, 6.3, 'stands'], ['Percy', -5.6, 2.4, 'stands'], ['Harry', -.2, .5, 'stands'], ['Umbridge', .6, .9, 'stands'], ['Marietta', .4, -.3, 'stands']];
