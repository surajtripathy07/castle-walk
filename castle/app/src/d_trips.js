// Ways across the grounds for the signpost: each place has a line of points from the foot of the front steps. A trip walks back along the line the visitor is nearest to as far as the two lines share, then out along the other.
import { WAYDOWN, BELOW, LOOKOUT } from './d_boatway.js'; import { DRIVE, PLAN, LOOK } from './d_where.js'; import { WOODS } from './d_forest.js'; import { XMAS } from './season.js';
const FOOT = [0, 22], H = PLAN.hut, toHut = [FOOT, [-100, 62], [-250, 122], [H.x + 14, H.z]], round = [...toHut, [H.x + 7, H.z + 8.5], [H.x - 10, H.z + 12], [H.x - 31, H.z + 12], [H.x - 31.4, H.z + 6.6]] /* round the corner of the pumpkin patch's fence, which reaches x - 28.2 and z + 8.9, and so past the first point of the Forest's own path */;
export const SPOTS = [
  ...(XMAS ? [{ id: 'garden', name: 'The rose garden', pts: [FOOT, [5.6, 23], [10.5, 25.6], [17, 24.6], [23.5, 26.8], [27, 31.5], [29.2, 35.8]], near: .5, look: -2.76 /* the fountain ahead, with the fairies round it */ }] : []),
  { id: 'doors', name: 'The front doors', pts: [FOOT, [0, 9], [0, 2.4]] },
  { id: 'lookback', name: 'The turn of the drive', pts: [FOOT, ...DRIVE.slice(1, 4), LOOK], look: -.34 /* the visitor is turned to face the castle */ },
  { id: 'hut', name: "The gamekeeper's cabin", pts: [...toHut, [H.x + 13, H.z - 2.3]], near: .4 /* in line with the open door, clear of the boots beside it */, look: Math.PI / 2 /* the foot of the cabin's front steps, which run out to about x + 11.2, facing its door */ },
  { id: 'patch', name: 'The pumpkin patch', pts: [...round.slice(0, -2), [H.x - 14, H.z + 11.6]], look: .33 /* over the pumpkins, the cabin behind the visitor */ },
  { id: 'clearing', name: 'The Forest: the clearing', pts: [...round, ...WOODS.A.slice(1)] },
  { id: 'hollow', name: 'The Forest: the hollow', pts: [...round, ...WOODS.A.slice(1, 4), ...WOODS.B.slice(1)], look: 2.454, near: .6 },
  { id: 'paddock', name: 'The paddock', pts: [FOOT, ...DRIVE.slice(1, 6), [-290, 393.2], [-306, 385.9], [-339.4, 352.2], [-339.8, 340.2], [-342.5, 338.5], [-349.4, 338.3], [-349.6, 341.6]], look: Math.PI - .12 /* in the open gate, the nearest of them ahead */ },
  { id: 'beech', name: 'The beech by the lake', pts: [FOOT, [-100, 62], [-226, 76]] },
  { id: 'willow', name: 'The Whomping Willow', pts: [FOOT, [-60, 100], [-156, 176]] },
  { id: 'glass', name: 'Greenhouse three', pts: [FOOT, [-60, 22], [-150, 18], [-148, -30], [-144, -52], [-133.5, -54], [-133.5, -60.8], [-138.2, -60.8]] /* squared round the greenhouse's corner: the old slanting stretch cut through its foot */, look: Math.PI / 2 /* just inside, along the benches */ },
  { id: 'pitch', name: 'The Quidditch pitch', pts: [FOOT, [67.5, 150], [67.5, 170], [70, 178], [69, 188]], look: 3.11 /* past the near hoops, facing the far ones */ },
  { id: 'gates', name: 'The gates', pts: [FOOT, ...DRIVE.slice(1, -1), [DRIVE.at(-1)[0] + 5.2, DRIVE.at(-1)[1] - 4.7]] },
  { id: 'boats', name: 'The boats under the castle', pts: [FOOT, ...WAYDOWN], under: BELOW + 1 /* from this point on the line is below ground, with lawn over it */, look: LOOKOUT /* along the boats to the tunnel */ }];
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export function routeTo(me, id) { const to = SPOTS.find(s => s.id === id); if (!to) return null; let from = null, fi = 0, bd = 1e9; for (const s of SPOTS) s.pts.forEach((p, i) => { if ((i >= (s.under ?? 1e9)) !== !!me.under || (s.under && i > BELOW - 3 && !me.under && me.z < p[1] - 6) /* the rock of the mouth is between */) return; const d = Math.hypot(p[0] - me.x, p[1] - me.z); if (d < bd - .01 || (d < bd + .01 && s === to)) { bd = d; from = s; fi = i; } });
  let k = 0; while (k < from.pts.length && k < to.pts.length && same(from.pts[k], to.pts[k])) k++; /* k: how many points the two lines share */
  if (fi < k) return to.pts.slice(Math.min(fi, to.pts.length - 1)); const back = from.pts.slice(Math.max(k - 1, 0), fi + 1).reverse(); return [...back, ...to.pts.slice(k)]; }
