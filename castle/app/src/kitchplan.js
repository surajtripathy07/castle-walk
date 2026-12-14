// The ground plan of the kitchens, read by the floor the visitor walks on and by the builder that fills them. The tables are the Great Hall's own, taken from its layout file, so the two rooms cannot drift apart.
import { TABLE_X, TABLE_Z0, TABLE_Z1, TABLE_HW, TABLE_Y } from '../../../hall/c/src/layout.js';
export const LINK = 'k29', DOOR = { w: 1.7, h: 2.35 };
// The painting on its hinge: half its width with the frame, its height, the picture inside the frame, and where in the picture the pear hangs (share of width and height, from the top left).
export const LEAF = { a: 1.15, h: 2.64, pic: [-.95, .95, .20, 2.44], pear: [.536, .582], size: [.150, .176] };
export const HIGH = 10.2, SPRING = 4.5, HEAP = 1.35, STEPS = .34;
export function kitchen(W) { const c = W.cells.get('kitchens'), q = W.places.get('hall'), [ox, , oz] = q.origin, k = Math.cos(q.yaw), s = Math.sin(q.yaw), at = (x, z) => [ox + x * k + z * s, oz - x * s + z * k], I = c.inner;
  const tables = TABLE_X.map(x => { const a = at(x, TABLE_Z0), b = at(x, TABLE_Z1); return { z: a[1], x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]) }; }).sort((a, b) => a.z - b.z), mid = (I[2] + I[3]) / 2, fire = { z: at(0, 0)[1], x: I[1] - 2.0, w: 9, mouth: 5, high: 3.1 };
  const w0 = I[0] + .45, e = tables[0].x1 + .35, w1 = tables[0].x0 - .35, e1 = fire.x - 5.2; return { y: c.y0, I, tables, hw: TABLE_HW, top: TABLE_Y, mid, fire, door: W.links.get(LINK).o?.at[2] ?? -20, west: [w0, w1], east: [e, e1], hearth: [e1 - .5, fire.x - 1.75, fire.z - 2.3, fire.z + 2.3] }; }
// Floor as strips: the lanes between the tables, the open ends they run into, and the bay before the fire.
export function strips(K, B) { const side = K.hw + STEPS + B + .03, l = [K.I[2] + HEAP + B, ...K.tables.flatMap(t => [t.z - side, t.z + side]), K.I[3] - HEAP - B], lanes = []; for (let i = 0; i < l.length; i += 2) lanes.push([l[i], l[i + 1]]); const x0 = K.west[0] + B, x1 = K.east[1] - B, z0 = l[0], z1 = l.at(-1);
  return { lanes, ends: [(K.west[0] + K.west[1]) / 2 + .6, (K.east[0] + K.east[1]) / 2], rects: [...lanes.map(([a, b]) => [x0 + HEAP, x1, a, b]), [x0 + HEAP, K.west[1] - B, z0, z1], [K.I[0] + B + .05, K.west[1] - B, K.door - 1.5, K.door + 1.5], [K.east[0] + B, x1, z0, z1], [K.hearth[0], K.hearth[1] - B, K.hearth[2], K.hearth[3]]] }; }
