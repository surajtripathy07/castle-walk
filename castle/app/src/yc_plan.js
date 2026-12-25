// Three lesson rooms made again: Transfiguration, Charms, Defence. Sizes, floor and furniture; yc_rooms.js draws from the same numbers.
// Furniture is [x, z, half width in x, half depth in z]; the floor is what is left and can be walked to from the door.
const floor = (kit, R, solid, home) => { const all = kit.carve(R, solid.map(([x, z, a, b]) => kit.around([x, z], a, b))), near = (p, q) => { const x = Math.min(p[1], q[1]) - Math.max(p[0], q[0]), z = Math.min(p[3], q[3]) - Math.max(p[2], q[2]); return x > .015 && z > .015 && Math.max(x, z) > .1; };
  const start = all.findIndex(r => home[0] > r[0] && home[0] < r[1] && home[2] > r[2] && home[2] < r[3]); if (start < 0) throw Error('yc_plan: home stands on furniture at ' + home); const got = new Set([start]), todo = [start]; while (todo.length) { const i = todo.pop(); all.forEach((r, j) => { if (!got.has(j) && near(all[i], r)) { got.add(j); todo.push(j); } }); } return all.filter((_, i) => got.has(i)); };
const room = (f, size) => (W, n, kit) => { const b = n.bounds, I = size || [b.x0 + .45, b.x1 - .45, b.z0 + .45, b.z1 - .45], y = n.y, R = [I[0] + .42, I[1] - .42, I[2] + .42, I[3] - .42], q = f(I, y); return { I, y, grid: 1, posts: [], ...q, rects: floor(kit, R, q.solid, q.home) }; };
// The block covers a desk for two and the bench behind it.
const pupil = ([fx, fz]) => ([x, z]) => [x - fx * .23, z - fz * .23, fx ? .48 : .62, fz ? .48 : .62], grid = (xs, zs) => xs.flatMap(x => zs.map(z => [x, z]));

// Straight rows either side of one aisle, and nothing on her desk but the cat. The map's room is two metres longer; thick wall takes the rest, so the desk is met sooner.
const transfiguration = room((I, y) => { const face = [1, 0], desks = grid([20.9, 22.9, 24.9, 26.9], [-79.0, -76.8, -73.2, -71.0]), desk = [29.5, -75], cage = [30.4, -71.2];
  return { face, desks, desk, seat: [30.5, -75], cage, cat: [desk[0] - .10, y + .82, desk[1] + .42], match: [desks[5][0] + .04, y + .765, desks[5][1] - .30], tea: [desks[13][0], y + .765, desks[13][1]], press: [25.5, I[2] + .24], books: [25.5, I[3] - .2],
    wins: { z0: [[22.5, 1.7, 3.3, 1.15], [28.5, 1.7, 3.3, 1.15]], z1: [[22.5, 1.7, 3.3, 1.15], [28.5, 1.7, 3.3, 1.15]] }, solid: [...desks.map(pupil(face)), [...desk, .42, .98], [30.5, -75, .25, .25], [...cage, .46, .46], [25.5, I[2] + .24, 1.3, .24], [25.5, I[3] - .2, 1.3, .2]], home: [27.6, y, -75], look: [29.6, y + 1.35, -74.8] }; }, [17.45, 31.7, -81.55, -68.45]);
// Fourteen desks for two. The tallest window stands straight ahead of the door, with the cushion cupboard beside it.
const charms = room((I, y) => { const face = [-1, 0], desks = [...grid([61.6, 63.5, 65.4, 67.3], [-35.9, -33.0, -30.1]), [69.2, -33.0], [69.2, -30.1]], desk = [58.6, -33], heap = [71.5, -28.55], cupboard = [I[1] - .3, -31.4], box = [60.4, -28.3];
  return { face, desks, desk, tower: [57.72, -33], heap, cupboard, box, pine: [desk[0] - .02, y + .82, desk[1] - .52], feather: [desk[0] + .1, y + .82, desk[1] + .35], wins: { z1: [[59.5, 1.8, 3.4, .95], [64.5, 1.8, 3.4, .95], [70.5, 2.3, 3.75, .62]] },
    solid: [...desks.map(pupil(face)), [...desk, .42, .95], [57.72, -33, .26, .32], [I[0] + .17, -36.8, .17, 1.45], [I[0] + .17, -29.4, .17, 1.3], [...heap, .7, .6], [...cupboard, .3, .95], [I[1] - .32, -32.75, .32, .42], [I[1] - .32, -30.05, .32, .42], [...box, .42, .42]], home: [70.7, y, -35.4], look: [65, y + 1.5, -31.6] }; });
// Two blocks of desks and a wide way between them; every teacher has left something behind.
const defence_class = room((I, y) => { const face = [0, -1], desks = grid([-79.9, -77.5, -74.5, -72.1], [-23.4, -21.3, -19.2]), desk = [-76, -26.9];
  return { face, desks, desk, seat: [-76, -27.9], cage: [desk[0] + .52, y + .82, desk[1] + .02], wheel: [-76, y + 3.15, -21.3], shelf: [I[0] + .22, -23.0], crate: [-69.3, -17.0], wins: { z0: [[-81.5, 1.5, 3.1, 1.1], [-70.5, 1.5, 3.1, 1.1]], x0: [[-25.5, 1.5, 3.1, 1.1], [-20.5, 1.5, 3.1, 1.1]] }, inner: [I[1], I[2] + 1.6],
    solid: [...desks.map(pupil(face)), [...desk, .98, .42], [-76, -27.9, .25, .25], [I[0] + .22, -23.0, .22, 1.25], [-69.3, -17.0, .5, .5], [I[1] - .24, I[2] + .24, .21, .21]], home: [-76, y, -22.8], look: [-76, y + 1.55, -27] }; });

export const rooms = {
  transfiguration: { theme: { real: 1, wall: [.62, .66, .66], fire: [1, .66, .36], wear: [.13, 0, .35, 1.9] }, plan: transfiguration },
  charms: { theme: { real: 1, wall: [.74, .72, .68], fire: [1, .70, .40], wear: [.09, 0, .2, 1.5], deco: [0, 0, 3, 0], lime: [.76, .75, .70], dye: [.34, .44, .62] }, plan: charms },
  defence_class: { theme: { real: 1, wall: [.50, .46, .44], fire: [1, .54, .24], wear: [.02, .1, .8, .5] }, plan: defence_class },
};
