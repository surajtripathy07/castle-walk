// Ways across the grounds for the signpost: each place has a line of points from the foot of the front steps. A trip walks back along the line the visitor is nearest to as far as the two lines share, then out along the other.
import { DRIVE, PLAN, LOOK } from './d_where.js'; import { WOODS } from './d_forest.js';
const FOOT = [0, 22], H = PLAN.hut, toHut = [FOOT, [-100, 62], [-250, 122], [H.x + 14, H.z]], round = [...toHut, [H.x + 7, H.z + 8.5], [H.x - 10, H.z + 12], [H.x - 29, H.z + 9], WOODS.A[0]];
export const SPOTS = [
  { id: 'doors', name: 'The front doors', pts: [FOOT, [0, 9], [0, 2.4]] },
  { id: 'lookback', name: 'The turn of the drive', pts: [FOOT, ...DRIVE.slice(1, 4), LOOK], look: -.34 /* the visitor is turned to face the castle */ },
  { id: 'hut', name: "The gamekeeper's cabin", pts: [...toHut, [H.x + 9.5, H.z]] },
  { id: 'patch', name: 'The pumpkin patch', pts: [...round.slice(0, -2), [H.x - 14, H.z + 11.6]], look: .33 /* over the pumpkins, the cabin behind the visitor */ },
  { id: 'clearing', name: 'The Forest: the clearing', pts: [...round, ...WOODS.A.slice(1)] },
  { id: 'hollow', name: 'The Forest: the hollow', pts: [...round, ...WOODS.A.slice(1, 4), ...WOODS.B.slice(1)] },
  { id: 'beech', name: 'The beech by the lake', pts: [FOOT, [-100, 62], [-226, 76]] },
  { id: 'willow', name: 'The Whomping Willow', pts: [FOOT, [-60, 100], [-156, 176]] },
  { id: 'glass', name: 'Greenhouse three', pts: [FOOT, [-60, 22], [-150, 18], [-148, -30], [-144, -53], [-133, -60.8], [-138.2, -60.8]], look: Math.PI / 2 /* just inside, along the benches */ },
  { id: 'pitch', name: 'The Quidditch pitch', pts: [FOOT, [67.5, 150], [67.5, 170], [70, 178], [69, 188]], look: 3.11 /* past the near hoops, facing the far ones */ },
  { id: 'gates', name: 'The gates', pts: [FOOT, ...DRIVE.slice(1, -1), [DRIVE.at(-1)[0] + 5.2, DRIVE.at(-1)[1] - 4.7]] }];
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export function routeTo(me, id) { const to = SPOTS.find(s => s.id === id); if (!to) return null; let from = null, fi = 0, bd = 1e9; for (const s of SPOTS) s.pts.forEach((p, i) => { const d = Math.hypot(p[0] - me.x, p[1] - me.z); if (d < bd - .01 || (d < bd + .01 && s === to)) { bd = d; from = s; fi = i; } });
  let k = 0; while (k < from.pts.length && k < to.pts.length && same(from.pts[k], to.pts[k])) k++; /* k: how many points the two lines share */
  if (fi < k) return to.pts.slice(Math.min(fi, to.pts.length - 1)); const back = from.pts.slice(Math.max(k - 1, 0), fi + 1).reverse(); return [...back, ...to.pts.slice(k)]; }
