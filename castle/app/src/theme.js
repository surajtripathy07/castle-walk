// What sets one passage apart from the next: its vault, stone, light and furnishing. A passage that is not named has the look of its floor; its own line here changes only what it names.
// vault; wall, floor, trim, fire = colours; seg = metres between lights; light = torch | lantern (hung from the vault) | bowl; panel = wood on the lower wall; runner = carpet; folk = how thickly portraits hang; bare = no figures but the ones the books put there.
// wear = [how dark it is between lights, damp, soot, strength of moonlight]. deco = [vault: 1 limewash 2 night sky, floor: 1 chequered 2 patterned tiles, wall: 1 limewash with painted joints 2 stencilled 3 bare limewash], lime = its colour, dye = the colour painted on it.
// stand = what is set along the walls; fat = thick columns; rib2 = every other stone of a rib in this colour; drapes = curtains at the windows; cloth = colours of the long hangings.
import { PLANS } from './more_plans.js';
const OAK = [.36, .22, .13];
const DEEP = { pools: 1, wall: [.43, .49, .52], trim: [.50, .56, .58], floor: [.31, .39, .43], fire: [.68, .64, .50], wear: [.60, 1, 1, .8] };
// Floor 1 the oldest: squat columns, painted joints, red and white arches, patterned tiles. 2 the wet one: green stone, few lights, moonlight on puddles. 3 the armoury: grey stone under beams, shields and blades.
// 4 the reading floor: oak, bookcases, tapestries. 5 the sky floor: pale stone, stars on a blue vault, chequered marble, bronze. 6 the comfortable one: painted plum walls, hanging lanterns, curtains, carpet.
export const FLOOR = {
  0: { wall: [.80, .67, .50], trim: [.88, .78, .62], floor: [.62, .54, .44], fire: [1, .56, .24], wear: [.4, .2, 1, 1.2] },
  1: { vault: 'round', wall: [.74, .62, .52], trim: [.84, .76, .64], rib2: [.56, .22, .16], floor: [.62, .50, .42], fire: [1, .55, .24], seg: 9, fat: 1.45, folk: .4, few: 1, wear: [.55, .25, 1, .8], deco: [1, 2, 1, 0], lime: [.78, .72, .62], dye: [.50, .16, .10] },
  2: { vault: 'pointed', pools: 1, wall: [.44, .58, .47], trim: [.50, .63, .54], floor: [.36, .47, .40], fire: [1, .60, .26], seg: 15, folk: .22, few: 1, wear: [.26, 1, 1, 1.5], deco: [0, 0, 0, 0] },
  3: { vault: 'beams', wall: [.62, .60, .59], trim: [.72, .71, .70], floor: [.50, .48, .46], fire: [1, .54, .25], seg: 9, folk: .18, few: 1, pennants: 1, stand: 'arms', wear: [.08, .15, 1, 1.7] },
  4: { vault: 'beams', wall: [.66, .58, .48], trim: [.62, .46, .32], floor: [.52, .38, .28], fire: [1, .58, .26], pairs: 11, light: 'bowl', folk: .32, few: 1, panel: OAK, stand: 'books', wear: [.145, 0, .6, 1.2], cloth: [[.30, .10, .09], [.10, .22, .16], [.12, .16, .30]] },
  5: { vault: 'pointed', wall: [.74, .78, .84], trim: [.86, .88, .92], floor: [.80, .82, .86], fire: [1, .66, .38], seg: 10, light: 'bowl', folk: .22, few: 1, stand: 'cloth', wear: [.22, 0, .5, 1.0], deco: [2, 1, 0, 0], lime: [.05, .09, .25], dye: [.95, .74, .36], cloth: [[.07, .13, .36]] },
  6: { vault: 'round', wall: [.60, .50, .50], trim: [.70, .56, .42], floor: [.50, .40, .36], fire: [1, .54, .26], seg: 9, light: 'lantern', folk: .42, panel: OAK, runner: [.15, .07, .15], drapes: [.24, .13, .17], wear: [.09, 0, .4, 1.2], deco: [3, 0, 2, 0], lime: [.40, .28, .32], dye: [.58, .42, .32] },
};
export const THEME = {
  // The books call the way to the kitchens bright: warm stone, torches close together, and more light thrown back by the walls.
  kitchen_stair: { fire: [1, .60, .28], wall: [.80, .67, .52], trim: [.90, .79, .60], floor: [.62, .50, .38], wear: [.08, 0, .5, .5], deco: [0, 0, 0, -.25] },
  basement_turn: { fire: [1, .60, .28], wall: [.80, .67, .52], trim: [.90, .79, .60], floor: [.62, .50, .38], seg: 5, wear: [.06, 0, .5, .5], deco: [0, 0, 0, -.3] },
  kitchen_corridor: { fire: [1, .60, .28], wall: [.82, .69, .53], trim: [.92, .81, .62], floor: [.64, .52, .40], seg: 4.4, bare: 1, wear: [.24, 0, .5, .5], deco: [0, 0, 0, -.35] },
  kitchens: { fire: [1, .60, .27], wear: [.05, 0, 0, 0], deco: [0, 0, 0, -.30] },
  // The rooms behind the doors: how dark between their lights, and whether the floor is wet.
  gryffindor: { fire: [1, .55, .24], wear: [.07, 0, .25, .6] }, headmaster: { fire: [.98, .74, .46], wear: [.10, 0, .15, 1.3] }, myrtle: { fire: [.92, .80, .46], wear: [.16, 1, .8, 1.4] },
  divination: { vault: 'beams', fire: [1, .42, .24], wear: [.20, 0, 0, .5] },
  // A few pictures only under the ground, and none where the wall should be bare and damp.
  dungeon_passage: { ...DEEP, folk: .10 }, dungeon_bend: { ...DEEP, folk: .08 }, dungeon_deep: { ...DEEP, folk: .05 }, dungeon_last: DEEP, dungeon_stair: DEEP,
  armour_gallery: { stand: 0, niche: 'armour', pairs: 10, wear: [.07, .1, 1, .7] },
  north7: { folk: .6, panel: OAK, wear: [.85, .35, 1, 1] },
  fat_lady_corridor: { vault: 'round', wall: [.84, .70, .60], trim: [.90, .80, .68], runner: [.30, .045, .055], panel: OAK, folk: 1, bare: 1, wear: [.9, .3, 1, 1] },
  south7: { vault: 'beams', wall: [.71, .66, .59], folk: .5, wear: [.25, .35, 1, 1.4] },
  gallery7: { vault: 'beams', seg: 10, wall: [.72, .67, .68], trim: [.84, .79, .80], floor: [.56, .52, .54], fire: [1, .58, .30], folk: .35 },
  backrow7: { seg: 13, wall: [.62, .64, .68], trim: [.76, .78, .82], floor: [.50, .51, .54], wear: [.24, .4, 1, 1.2] },
  gargoyle_corridor: { seg: 17, bare: 1, wall: [.52, .55, .62], trim: [.68, .72, .80], floor: [.42, .45, .52], fire: [1, .64, .40], wear: [.7, .7, 1, 1.1] },
};
// The landings round the open stairs keep one look from top to bottom, so only passages away from them take their floor's recipe.
const STAIRS = new Set(['well', 'backwell']);
// `real`: hewn stone and true shadows (occ.js, hewn.js), wherever the visitor walks from room to room. What stands open to the sky keeps the old way.
const WAYS = new Set(['corridor', 'stair', 'tower', 'spiral']), OWN = new Set(['divination', 'ravenclaw', 'astronomy_top']);
export const themeOf = (c) => ({ real: STAIRS.has(c.id) || STAIRS.has(c.place) || WAYS.has(c.kind) && !c.sky && !OWN.has(c.id), ...(STAIRS.has(c.place) || c.kind !== 'corridor' || c.sky ? {} : FLOOR[c.level]), ...THEME[c.id], ...PLANS[c.id]?.theme });
