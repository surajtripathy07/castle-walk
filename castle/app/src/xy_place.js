// Where the glass stands, for the stone (xy_rooms.js) and for what is drawn in it (xy_glass.js). It leans across the canted corner and looks at the door and the windows at once.
const h = Math.SQRT1_2, LEAN = [.40, .062];
export const ROOM = 'erised_room', LINK = 'k116', OUTSIDE = 'back_gallery4', Y = 26.64, INNER = [50, 57.55, -71.55, -62.25], TOP = 4.95;
export const CORNER = { c: [52, Y, -69.55], s: [h, -h], n: [-h, -h], half: 2.83 };
export const GLASS = { w: .86, foot: .42, spring: 3.35, top: 4.12 }, DESK = { at: [54.425, Y, -68.086], yaw: -Math.PI * 3 / 4, H: .76, D: .55 }, WINDOW = { ww: 1.5, wh: 2.9, sill: 1.05, s: [-64.7, -69.0] };
// s along the wall, y up, d out from it; everything of the mirror's leans back with it.
export const lean = (y) => LEAN[0] - LEAN[1] * y;
export const at = (s, y, d = 0) => { const o = lean(y) + d; return [CORNER.c[0] + CORNER.s[0] * s - CORNER.n[0] * o, Y + y, CORNER.c[2] + CORNER.s[1] * s - CORNER.n[1] * o]; };
// The glass's edge from the lower left round the top to the lower right: straight sides, then a flat pointed arch.
export const edge = (out = 0, n = 18) => { const w = GLASS.w + out, p = [[-w, GLASS.foot - out]], a = GLASS.spring, H = GLASS.top + out - a; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI; p.push([-Math.cos(t) * w, a + H * Math.pow(Math.sin(t), .82)]); } p.push([w, GLASS.foot - out]); return p; };
