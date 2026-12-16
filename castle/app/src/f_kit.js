// What the secret ways share. The sweeping of a passage, the carving and the being carried are batch C's; the rest is here.
import { frame } from './build.js'; import { hash } from './world.js'; import { tube, tunnel, carved, carried, keepOut, swung, plank, slab, puff, TAU, mix, cl, dim, ease } from './c_kit.js';
export { hash, tube, tunnel, carved, carried, keepOut, swung, plank, slab, puff, TAU, mix, cl, dim, ease };
// The wall of a cell at one of its doors. s runs along it from the middle of the doorway, d goes into the wall, away from the cell.
export const faceOf = (W, id, link) => { const o = W.links.get(link).o, i = o.cells[0] === id ? 0 : 1, e = i ? -1 : 1, n = [o.n[0] * e, o.n[1] * e], t = o.thick[i]; return { ...frame([o.at[0] - n[0] * t, o.at[1], o.at[2] - n[1] * t], Math.abs(n[0]) > .5 ? [0, 1] : [1, 0], n), o, deep: t }; };
export const yawTo = (f) => Math.atan2(f[0], f[2] ?? f[1]);
// A leaf's own frame: x along it, y up, its face towards +z.
export const frameOf = () => ({ at: (a, y, d = 0) => [a, y, -d], n: [0, -1], s: [1, 0], face: [0, 0, 1] });
