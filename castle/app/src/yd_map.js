// The dormitories of the other three houses, each behind a door its common room already had. Pure arithmetic with no imports, like under.js, which calls it.
const node = (id, part, level, y, x0, x1, z0, z1, h) => ({ id, name: id, part, level, kind: 'room', space: 'pocket', y, bounds: { x0, x1, z0, z1, y0: y, y1: y + h } });
const door = (id, from, to, ...p) => ({ id, from, to, kind: 'door', points: [p, p] });
// `was`: the common room's own box in map.json is a sketch; the wall the new door stands in has to be where the built wall is.
const ADD = [
  { needs: 'slytherin', id: 'yd_slytherin', was: { x0: -56, x1: -44, z0: -143, z1: -123 }, nodes: [node('yd_slytherin', 'yd_slytherin', -1, -5.04, -68, -56, -134, -123, 4.2)], links: [door('yd_sly', 'slytherin', 'yd_slytherin', -56, -5.04, -126)] },
  { needs: 'hufflepuff', id: 'yd_hufflepuff', was: { x0: -1.7, x1: 13.7, z0: -58.6, z1: -43 }, nodes: [node('yd_hufflepuff', 'yd_hufflepuff', -1, -5.04, 13.7, 24.7, -56.4, -45.4, 3.9)], links: [door('yd_huf', 'hufflepuff', 'yd_hufflepuff', 13.7, -5.04, -50.9)] },
  { needs: 'ravenclaw', id: 'yd_ravenclaw', was: { x0: -76.7, x1: -58.3, z0: 12, z1: 30.6 }, nodes: [node('yd_ravenstair', 'yd_ravenstair', 8, 60, -71.96, -69.36, 30.6, 36.2, 5.4), node('yd_ravenclaw', 'yd_ravenclaw', 8, 62.16, -76.56, -64.76, 36.2, 48, 7.4)], links: [door('yd_rav', 'ravenclaw', 'yd_ravenstair', -70.66, 60, 30.6), door('yd_rvtop', 'yd_ravenstair', 'yd_ravenclaw', -70.66, 62.16, 36.2)] },
];
export function dorms(out, opened) { for (const a of ADD) if (opened.has(a.needs) && opened.has(a.id)) { out.nodes = [...out.nodes.map(n => a.was && n.id === a.needs ? { ...n, bounds: { ...n.bounds, ...a.was } } : n), ...a.nodes]; out.links = [...out.links, ...a.links]; } return out; }
