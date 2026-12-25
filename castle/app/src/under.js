// Places the map keeps in worlds of their own (`worlds` in map.json), laid far below the castle so that one walker, one light and one set of doors serve them too. They join the castle by no doorway: nothing below is fetched until the visitor is down there, and nothing above is kept.
// Runs wherever compile() runs, so the page, the builder thread and the offline walker agree. Everything here is plain arithmetic.
import { dorms } from './yd_map.js';
export const LEVEL = -2, CHAMBER = [-90, -95, -6], TRAP = [89, -45, -30];
const node = (id, part, o, x0, x1, z0, z1, y0, y1) => ({ id, name: id, part, level: LEVEL, kind: 'room', space: 'pocket', y: o[1] + y0, bounds: { x0: o[0] + x0, x1: o[0] + x1, z0: o[2] + z0, z1: o[2] + z1, y0: o[1] + y0, y1: o[1] + y1 } });
const link = (id, from, to, o, x, y, z) => ({ id, from, to, kind: 'door', points: [[o[0] + x, o[1] + y, o[2] + z], [o[0] + x, o[1] + y, o[2] + z]] });
// Cells that share a first cell are one place: built, lit and loaded together.
const C = (id, part, ...b) => node(id, part, CHAMBER, ...b), T = (id, ...b) => node(id, id, TRAP, ...b);
const NODES = [
  C('cos_pipe', 'cos_pipe', -4, 4, -8, 2, 0, 4), C('cos_bones', 'cos_bones', -3, 3, -44, -8, 0, 3.5), C('cos_skin', 'cos_bones', -3, 24, -50, -44, 0, 5), C('cos_rock', 'cos_bones', 24, 30, -50, -44, 0, 5), C('cos_turns', 'cos_bones', 30, 41, -78, -44, 0, 3.5), C('cos_wall', 'cos_bones', 30, 46, -84, -78, 0, 7), C('cos_long', 'cos_long', 28, 54, -188, -84, 0, 24),
  T('td_snare', -6, 6, -8, 4, 0, 12), T('td_slope', -1.8, 1.8, -28, -8, 0, 3), T('td_keys', -9, 9, -50, -28, -2, 12), T('td_chess', -12, 12, -76, -50, -2, 10), T('td_troll', -6, 6, -88, -76, -2, 6), T('td_potions', -5, 5, -98, -88, -2, 4), T('td_mirror', -10, 10, -118, -98, -2, 8)];
const c = (id, a, b, ...p) => link(id, a, b, CHAMBER, ...p), t = (id, a, b, ...p) => link(id, a, b, TRAP, ...p);
const LINKS = [c('u_pipe', 'cos_pipe', 'cos_bones', 0, 0, -8), c('u_bend', 'cos_bones', 'cos_skin', 0, 0, -44), c('u_rock', 'cos_skin', 'cos_rock', 24, 0, -47), c('u_gap', 'cos_rock', 'cos_turns', 30, 0, -47), c('u_turn', 'cos_turns', 'cos_wall', 32.5, 0, -78), c('u_wall', 'cos_wall', 'cos_long', 41, 0, -84),
  t('u_snare', 'td_snare', 'td_slope', 0, 0, -8), t('u_slope', 'td_slope', 'td_keys', 0, -2, -28), t('u_keys', 'td_keys', 'td_chess', 0, -2, -50), t('u_chess', 'td_chess', 'td_troll', 0, -2, -76), t('u_troll', 'td_troll', 'td_potions', 0, -2, -88), t('u_fire', 'td_potions', 'td_mirror', 0, -2, -98)];
// The Ravenclaw room stands wider than the tower that carries it, so it is set beside the stair head, its door where the stair arrives; the map draws it on top of the stair.
const RAVEN = { x0: -76.7, x1: -58.3, z0: 12, z1: 30.6, y0: 60, y1: 74 };
export function extend(map, opened) { if (map.below) return map; const has = (n) => opened.has(n.id), N = NODES.filter(has), ids = new Set(N.map(n => n.id)), out = { ...map, below: true, nodes: [...map.nodes, ...N], links: [...map.links, ...LINKS.filter(l => ids.has(l.from) && ids.has(l.to))] };
  if (opened.has('ravenclaw')) { out.nodes = out.nodes.map(n => n.id === 'ravenclaw' ? { ...n, bounds: RAVEN } : n); out.links = out.links.map(l => l.id === 'k164' ? { ...l, points: [[-67.5, 60, 12], [-67.5, 60, 12]] } : l); } return dorms(out, opened); }
