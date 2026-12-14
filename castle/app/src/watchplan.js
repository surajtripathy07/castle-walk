import { SKY } from './sky.js'; import { JUPITER, SWORD } from './stars.js';
// Where things stand on the Astronomy Tower, read by the floor the visitor walks on, by the builder and by the finger that taps a telescope.
export const PIVOT = 1.52, BACK = .78;
export function watch(t) { const at = (a, r) => [t.c[0] + Math.cos(a) * r, t.c[1] + Math.sin(a) * r], one = (id, a, r, dir) => { const p = at(a, r), l = Math.hypot(dir[0], dir[2]), h = [dir[0] / l, dir[2] / l]; return { id, at: p, dir, h, eye: [p[0] - h[0] * (BACK * l + .46), t.top, p[1] - h[1] * (BACK * l + .46)], yaw: Math.atan2(-h[0], -h[1]) }; };
  const scopes = [one('moon', 2.2, 4.1, SKY.moon), one('jupiter', 5.42, 4.15, JUPITER), one('sword', 6.2, 4.15, SWORD)], table = { at: at(3.5, 4.1), a: 3.5, stool: at(3.55, 3.42) }, home = at(4.5, 3.5);
  return { top: t.top, c: t.c, scopes, table, home: [home[0], t.top, home[1]], face: [t.c[0] + 40, t.top + 12, t.c[1] - 8], posts: [[t.c[0], t.c[1], 1.06], [...table.at, .78], [...table.stool, .2], ...scopes.map(s => [...s.at, .42])] }; }
