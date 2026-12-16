// Batch b: the studies and classrooms of the upper floors. Sizes, floor and furniture places; b_rooms.js draws from the same numbers.
// `size` gives the inner walls; without it they stand .45 m inside the map's. Furniture is [x, z, half width in x, half depth in z]; the floor is what is left, less any scrap of it that cannot be walked to from the door.
const inner = (n, size) => size || [n.bounds.x0 + .45, n.bounds.x1 - .45, n.bounds.z0 + .45, n.bounds.z1 - .45];
function floor(kit, R, solid, home, extra = []) {
  const all = [...kit.carve(R, solid.map(([x, z, a, b]) => kit.around([x, z], a, b))), ...extra], near = (p, q) => { const x = Math.min(p[1], q[1]) - Math.max(p[0], q[0]), z = Math.min(p[3], q[3]) - Math.max(p[2], q[2]); return x > .015 && z > .015 && Math.max(x, z) > .1; };
  const start = all.findIndex(r => home[0] > r[0] && home[0] < r[1] && home[2] > r[2] && home[2] < r[3]); if (start < 0) throw Error('b_plan: home stands on furniture at ' + home); const got = new Set([start]), todo = [start]; while (todo.length) { const i = todo.pop(); all.forEach((r, j) => { if (!got.has(j) && near(all[i], r)) { got.add(j); todo.push(j); } }); } return all.filter((_, i) => got.has(i)); }
const room = (f, size) => (W, n, kit) => { const I = inner(n, size), y = n.y, R = [I[0] + .42, I[1] - .42, I[2] + .42, I[3] - .42], q = f(I, y, R); return { I, y, grid: 1, posts: [], ...q, rects: floor(kit, R, q.solid, q.home, q.extra) }; };
// A desk for two and its bench: the pupils look along [fx, fz]. The block covers both.
const pupil = ([fx, fz]) => ([x, z]) => [x - fx * .23, z - fz * .23, fx ? .48 : .62, fz ? .48 : .62];
const grid = (xs, zs) => xs.flatMap(x => zs.map(z => [x, z]));
const way = (k, w = 1.4) => ({ [k]: { w, h: 2.6 } });

// Small and low, with the fire straight ahead and a deep window bay beside it. The map's room is larger; the books call it small, so thick wall takes the rest.
const mcgonagall = room((I, y, R) => { const desk = [-45.75, -6.5], guests = [[-46.9, -7.1], [-46.9, -5.95]], witness = [-50.75, -9.3], easy = [-48.2, -4.9], fire = [-46.2, I[3]], bay = { s: -49.85, w: 2.0, h: 2.7, deep: 2.0 };
  return { desk, guests, witness, easy, fire, bay, solid: [[...desk, .48, .95], [desk[0] + .78, desk[1], .25, .25], ...guests.map(p => [...p, .2, .2]), [...witness, .22, .22], [...easy, .4, .4], [fire[0], I[3] - .7, 1.5, .72], [I[0] + .18, -6.2, .2, 2.0], [I[1] - .18, -6.4, .2, 3.1]], extra: [[bay.s - bay.w / 2 + .38, bay.s + bay.w / 2 - .38, I[3] - .45, I[3] + bay.deep - .85]], home: [-47.75, y, -8.6], look: [-47.6, y + 1.2, I[3]] }; }, [-51.55, -44.4, -10.05, -2.9]);
// A tent with a red lamp in the middle and a wide bare floor; everything that stands is round the edge.
const slughorn = room((I, y) => { const chair = [49.4, -131.9], seats = [[47.1, -132.5], [47.2, -131.3], [47.9, -130.1], [49.2, -129.6], [50.6, -129.9]], desk = [50.5, -126.2], feast = [43.6, -132.45], band = [38.6, -131.5];
  return { chair, seats, pouf: [48.5, -131.2], desk, feast, band, lamp: [44, -128.5], solid: [[...chair, .48, .48], [48.5, -131.2, .28, .28], ...seats.map(p => [...p, .27, .27]), [...desk, .5, 1.0], [...feast, 2.3, .45], [...band, 1.75, 1.6], [37.6, -125.4, .75, .75], [I[1] - .2, -124.7, .2, .95]], drinks: [37.6, -125.4], home: [44, y, -124.6], look: [44, y + 1.9, -130] }; });
// Long rows to the blackboard, each running to a window at its end; space before the teacher's desk for a lesson after hours.
const history = room((I, y) => { const face = [1, 0], desks = grid([-58.2, -56.4, -54.6, -52.8], [-53.9, -52.5, -50.2, -48.8]), desk = [-48.5, -50.6];
  return { face, desks, desk, seat: [-47.6, -50.6], wins: { z0: [[-57.4, 1.5, 3.0, 1.05], [-54.2, 1.5, 3.0, 1.05], [-51.0, 1.5, 3.0, 1.05]] }, solid: [...desks.map(pupil(face)), [...desk, .42, 1.0], [-47.6, -50.6, .25, .25], [-47.3, -46.1, .55, .45], [I[0] + .2, -50.2, .2, 4.65], [-57.4, I[3] - .17, 1.15, .2]], crate: [-47.3, -46.1], home: [-53, y, -45.9], look: [-47, y + 1.5, -50.6] }; });
// One tall window straight ahead. Everything else is made for somebody very small.
const flitwick = room((I, y) => { const desk = [-68.1, -33.2], chair = [-65.6, -30.1];
  return { desk, chair, wins: { z1: [[-66, 1.7, 3.1, .85]] }, cushions: [[-63.2, -34.4], [-62.9, -33.3], [-63.6, -32.4]], solid: [[...desk, .42, .85], [desk[0] - .85, desk[1], .42, .42], [...chair, .22, .22], [-70.1, -33.5, .22, 4.4], [-61.9, -33.5, .22, 4.4], [-62.95, -33.4, .75, 1.35], [-67.4, -29.1, .3, .3]], steps: [-67.4, -29.1], home: [-66, y, -37.3], look: [-66, y + 1.9, -28.5] }; }, [-70.3, -61.7, -38.55, -28.45]);
// Two sides of a class face each other over one long table of Muggle things.
const muggle_studies = room((I, y) => { const left = [-35.0, -32.9, -30.8].map(z => [-43.1, z]), right = [-35.0, -32.9, -30.8].map(z => [-34.9, z]), table = [-39, -33.2];
  return { left, right, table, desk: [-35.0, -29.0], wins: { x0: [[-33.9, 1.4, 2.5, 1.2], [-30.6, 1.4, 2.5, 1.2]] }, lever: [-36.2, 1.35], bulb: [-39, -30.6], solid: [...left.map(pupil([1, 0])), ...right.map(pupil([-1, 0])), [...table, .55, 2.0], [...[-35.0, -29.0], .95, .42], [I[1] - .2, -37.2, .2, .85]], home: [-38, y, -37.3], look: [-39, y + 1.2, -31] }; });
const cabinet_room = room((I, y) => ({ at: [-49.0, I[2] + .62], wins: { x0: [[-24.75, .7, 2.6, 1.3], [-19.25, .7, 2.6, 1.3]] }, sheets: [[-42.2, -24.4, .9, .5], [-41.4, -20.0, .45, .45], [-43.9, -24.8, .4, .4]], solid: [[-49.0, I[2] + .62, 1.4, .62], [-42.2, -24.4, .9, .5], [-41.4, -20.0, .45, .45], [-43.9, -24.8, .4, .4]], home: [-48.5, y, -19.8], look: [-49.0, y + 1.6, I[2]] }));
// Desks stacked to one side; two left out, one of them to sit on.
const empty_classroom1 = room((I, y) => { const loose = [[-33.9, -49.6], [-31.6, -51.4]], stack = [[-38.6, -53.3], [-38.6, -51.6], [-38.6, -49.9], [-38.6, -48.2]];
  return { loose, stack, rocker: [-32.3, -48.6], wins: { z0: [[-36.4, 1.4, 2.8, 1.2], [-33, 1.4, 2.8, 1.2], [-29.6, 1.4, 2.8, 1.2]] }, solid: [...stack.map(p => [...p, .55, .8]), ...loose.map(p => [...p, .62, .45]), /* room for it to fall over */ [-32.3, -49.07, .25, .72], [-27.2, -53.6, .6, .6], [-27.3, -46.0, .5, .9]], home: [-33, y, -46.2], look: [-34, y + 1.0, -51] }; });
// A horseshoe of tables round an open floor, its mouth to the door and the blackboard.
const classroom2 = room((I, y) => ({ tables: [[43.6, -70.6, 3.1, .4], [47.2, -67.4, .4, 2.2]], wins: { x1: [[-69.6, 1.4, 2.9, 1.2], [-65.6, 1.4, 2.9, 1.2]], z0: [[41.2, 1.4, 2.9, 1.2], [45.8, 1.4, 2.9, 1.2]] }, solid: [[43.6, -70.85, 3.1, .7], [47.45, -67.4, .7, 2.2], [37.0, -71.6, .45, .45]], home: [43, y, -63.9], look: [38, y + 1.7, -67.8] }));
// Short rows, and one desk drawn out by the door for a secret.
const witch_class = room((I, y) => { const face = [-1, 0], desks = grid([26.2, 28.1, 30.0], [-70.9, -68.9, -65.9]), desk = [23.2, -68.2], map = [33.2, -66.6];
  return { face, desks, desk, map, wins: { x1: [[-70.2, 1.5, 3.0, 1.1], [-66.4, 1.5, 3.0, 1.1]] }, solid: [...desks.map(pupil(face)), [...desk, .42, .95], [...map, .62, .42], [23.9, I[2] + .2, 1.55, .2]], home: [32, y, -64.0], look: [33.2, y + .9, -66.8] }; });
// Single desks in two wings beside a floor laid with the nine-square, the wheel of numbers beyond it.
const arithmancy = room((I, y) => { const desks = grid([41.9, 43.5], [-130.9, -129.0, -127.1, -125.2]).concat(grid([52.5, 54.1], [-130.9, -129.0, -127.1, -125.2]));
  return { desks, wheel: [48, -131.75], wins: { z0: [[43.4, 1.5, 3.1, 1.1], [52.6, 1.5, 3.1, 1.1]] }, solid: [...desks.map(([x, z]) => [x, z + .2, .42, .46]), [48, -131.75, 1.05, .42]], home: [48, y, -124.7], look: [48, y + 1.3, -131.7] }; });
// The last door: chairs up on the tables, no light but the moon's.
const slughorn_class = room((I, y) => { const desks = grid([98.6, 100.8, 103.0], [-125.0, -122.9, -117.9, -115.8]);
  return { desks, leaf: -120.5, wins: { x1: [[-120.5, 1.7, 3.3, 1.0]] }, solid: desks.map(([x, z]) => [x, z, .42, .72]), home: [97.4, y, -120.5], look: [106, y + 1.4, -120.5] }; });
const sinistra = room((I, y) => { const table = [-23.4, -45.8]; return { table, r: 1.35, scope: [-28.0, -42.9], desk: [-28.2, -49.4], /* a hidden stair stands behind most of the wall the moon is on, so one narrow window there and two wide ones west */ wins: { x0: [[-46.6, 1.8, 3.2, .9], [-42.9, 1.8, 3.2, .9]], z1: [[-17.75, 1.0, 3.0, .9]] }, stools: [[-25.3, -46.9], [-21.6, -47.0], [-23.4, -47.95]], solid: [[...table, 1.2, 1.2], [-28.0, -42.9, .5, .5], [-28.2, -49.4, .45, .95], [-25.3, -46.9, .2, .2], [-21.6, -47.0, .2, .2], [-23.4, -47.95, .2, .2], [-18.6, -51.2, 1.9, .2], [-17.2, -48.4, .35, .35]], moon: [-17.2, -48.4], home: [-17.9, y, -41.6], look: [-23.6, y + 1.6, -45.8] }; });
// The stone stands just inside the door; low tables keep a ring about the open floor.
const runes = room((I, y) => { const stone = [91.6, -50.9], tables = [[88.6, -47.6], [92.6, -46.6], [96.4, -46.6], [99.6, -48.6]];
  return { stone, tables, desk: [99.6, -51.9], wins: { z1: [[90.4, 1.4, 2.9, 1.1], [94.5, 1.4, 2.9, 1.1], [98.5, 1.4, 2.9, 1.1]] }, solid: [[...stone, .62, .5], ...tables.map(p => [...p, 1.05, 1.05]), [99.6, -51.9, .95, .42], [I[1] - .2, -49.0, .2, 3.45]], home: [94.2, y, -52.2], look: [91.6, y + 1.3, -49.6] }; });

const T = (fire, dark, moon, damp = 0) => ({ fire, wear: [dark, damp, .2, moon] });
export const rooms = {
  mcgonagall: { name: ["Professor McGonagall's study", 'Harry came here expecting the worst, and was given a biscuit.', 'B5 c12'], list: [1, "Professor McGonagall's study"], theme: T([1, .54, .22], .07, 1.0), ways: way('k82', 1.2), plan: mcgonagall },
  slughorn: { name: ["Slughorn's office", 'His Christmas party filled it, vampire and all. Harry brought Luna.', 'B6 c15'], list: [6, "Slughorn's office"], theme: T([1, .30, .15], .12, .3), ways: way('k132'), plan: slughorn },
  history: { name: ['History of Magic', 'Binns died, and came to work the next day as usual.', 'B1 c8'], list: [1, 'History of Magic'], theme: T([.95, .76, .50], .10, 1.5), ways: way('k86'), plan: history },
  flitwick: { name: ["Professor Flitwick's office", 'Sirius was locked in here to wait for the dementors. He left by the window.', 'B3 c21'], list: [7, "Professor Flitwick's office"], theme: T([1, .64, .34], .09, 1.4), ways: way('k152', 1.2), plan: flitwick },
  muggle_studies: { name: ['Muggle Studies', 'Hermione took it for a year, though she grew up with all of this.', 'B3 c4, c22'], list: [1, 'Muggle Studies'], theme: T([1, .70, .40], .10, .9), ways: way('k83'), plan: muggle_studies },
  cabinet_room: { name: ['The Vanishing Cabinet', 'The twins put Montague in head first. It was weeks before he was right again.', 'B5 c28'], list: [1, 'Vanishing Cabinet'], theme: T([1, .58, .30], .10, 1.5), ways: way('k85'), plan: cabinet_room },
  empty_classroom1: { name: ['An empty classroom', 'Harry shut this door and said that Sirius was taken.', 'B5 c32'], list: [1, 'Empty classroom'], theme: T([1, .76, .50], .05, 2.0), ways: way('k87', 1.2), plan: empty_classroom1 },
  classroom2: { name: ['A spare classroom', 'An empty blackboard is more than Peeves can resist.', 'B1 c9'], list: [2, 'Spare classroom'], theme: T([1, .56, .20], .09, 1.0), ways: way('k95'), plan: classroom2 },
  witch_class: { name: ['The classroom by the witch', "Fred and George gave Harry the Marauder's Map in here.", 'B3 c10'], list: [3, 'Classroom by the witch'], theme: T([.86, .72, .60], .12, 2.0), ways: way('k108', 1.2), plan: witch_class },
  arithmancy: { name: ['Arithmancy', "Professor Vector's subject, and Hermione's favourite.", 'B3 c12, B4 c13'], list: [5, 'Arithmancy'], theme: T([1, .78, .46], .10, 1.2), ways: way('k124'), plan: arithmancy },
  slughorn_class: { name: ['The last classroom', 'Harry listened at this keyhole while Snape and Malfoy quarrelled inside.', 'B6 c15'], list: [6, 'Last classroom'], theme: T([1.35, .86, .46], .02, 2.4), ways: way('k133', 1.2), plan: slughorn_class },
  sinistra: { name: ["Professor Sinistra's room", "She teaches Astronomy, and sets long essays on Jupiter's moons.", 'B5 c14'], list: [6, "Professor Sinistra's room"], theme: T([.98, .70, .42], .09, 1.8), ways: way('k134', 1.2), plan: sinistra },
  runes: { name: ['Ancient Runes', 'Hermione took one rune for another in her exam, and was furious.', 'B5 c31'], list: [7, 'Ancient Runes'], theme: T([.86, .84, .50], .10, 1.5), ways: way('k154'), plan: runes },
};
