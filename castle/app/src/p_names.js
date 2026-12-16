// Where the paintings the books name hang, and what they say to somebody who stops. Imports nothing, so any file may read it first.
// k = wall, s = place along it, w = wall kept free, pic = name or museum number in p_pictures.js, size = the longer side in metres, y = height of the lower edge.
const hang = (k, s, w, pic, size, y, frame) => ['canvas', { k, s, w, pic, size, y, frame }];
export const P_DRESS = {
  // The two neighbours in the corridor the fireworks came down.
  west2: [hang('z1', -68.2, 2.5, 'meadow', 1.95, 1.25, 1), hang('z1', -65.5, 2.3, 'cards', 1.75, 1.25, 3)],
  south3: [hang('z0', 50, 3.1, 'monks', 2.45, 1.05, 2)],
  east_landing7: [hang('z0', 11.9, 2.6, 'hound', 2.0, 1.2, 3)],
  front_gallery6: [hang('z1', -7.35, 2.8, 'wigs', 2.2, 1.05, 0)],
  // The map's own painted things, where a museum had one that fits.
  gallery2: [hang('x1', -76, 2.5, '148368', 1.9, 1.3, 2)], back_left6: [hang('z1', -20, 2.5, '163456', 1.9, 1.3, 0)], link1: [hang('x0', -28, 2.5, '135428', 1.9, 1.3, 3)],
  north7: [hang('z0', -86, 2.4, '140408', 1.8, 1.3, 3)], backrow6: [hang('z0', 62, 2.5, '140152', 1.9, 1.3, 0)], north4: [hang('z0', -96, 2.5, '148364', 1.9, 1.3, 1)], gallery4: [hang('x0', -72, 1.7, '143195', 1.5, 1.3, 2)],
};
// On round walls: [place along the turn counted from the foot, or from the head if negative, picture, size, height of the lower edge over the step, frame].
export const P_ROUND = { crinoline: [[1.17, 'crinolines', 2.5, 1.35, 0], [-.95, 'sinister', 1.7, 1.45, 3]] };
// For taps, as THINGS in places.js: cell, x, z, how wide, how tall, name, line.
export const P_THINGS = [
  ['west2', -68.2, -10.9, 1, 2.8, 'A witch in a meadow', 'She has left room for a quick way out, ever since the fireworks.'], ['west2', -65.5, -10.9, .9, 2.8, 'Two wizards at cards', 'They had to stand up once, to make room for the lady next door. Neither has trusted the other’s hand since.'],
  ['south3', 50, -43.6, 1.3, 2.9, 'The monks in their cellar', 'One Christmas two visitors helped them with the wine. The barrels have never been the same.'], ['east_landing7', 11.9, -122.6, 1.1, 2.8, 'The wolfhound', 'This canvas is his alone. A knight who cuts through it gets growled at.'],
  ['front_gallery6', -7.35, -39.4, 1.2, 3, 'Three witches in wigs', 'They will tell you the frame next door is a disgrace, and that they have had to run there all the same.'],
];
