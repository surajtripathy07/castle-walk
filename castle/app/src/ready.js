// What is far enough along to be let into the visitor's build. While one of these is false the place behind it stays plainly closed: the trapdoor bolted, the ramparts bare.
export const TEA = true, WATCH = true, KITCHENS = true, ELVES = false, GHOSTS = true;
// The grounds beyond the front doors. While this is false the oak doors stay shut and answer a try, as before.
export const GROUNDS = true;
// Rooms behind a door that are far enough along to be entered. A name taken out of here is a plainly shut door again, in the stone and in the list.
import { PLANS } from './more_plans.js'; import { YULE } from './xy_yule.js';
export const OPENED = new Set([...Object.keys(PLANS).filter(id => PLANS[id].open !== false && (YULE || !PLANS[id].xmas)), 'gryffindor', 'headmaster', 'myrtle', 'library', 'hospital', 'potions', 'snape_office', 'charms', 'defence_class', 'defence_office', 'transfiguration']);
