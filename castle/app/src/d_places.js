// What stands in the grounds, one maker each. A maker gets { G, far, K (in the castle's shadow), KO (open to the moon), g (ground height), g0 (the land alone), ... } and adds stone, walls to walk round, floors and lamps.
import { hut } from './d_hut.js'; import { gates, glasshouse, pitch, lookback } from './d_lawns.js';
import { shore } from './w_shore.js'; import { boundary } from './w_wall.js'; import { forest } from './d_forest.js'; import { life } from './d_life.js'; import { boats } from './d_boats.js';
export const places = [hut, gates, glasshouse, pitch, lookback, shore, boundary, boats /* before the forest, which keeps its own copy of every tree and bush */, forest, life];
