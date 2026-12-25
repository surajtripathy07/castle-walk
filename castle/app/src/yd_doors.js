// The doors between the common rooms and their dormitories. Apart from the rooms, because both sides of a door draw its frame.
import { M } from './build.js'; import { hang } from './a_door.js'; import { serpent } from './a_kit.js';
const STEEL = [.62, .68, .66];
export const SLY = hang('yd_slytherin', 'yd_sly', 'slytherin', { col: [.15, .10, .075], angle: 1.9, dress: (g, w, h) => { for (const e of [-1, 1]) serpent(g, Array.from({ length: 16 }, (_, i) => [w - .28 + .05 * Math.sin(i * .9), .86 + i * .034, e * .058]), .018, M.BRASS, STEEL); } });

export const HUF = hang('yd_hufflepuff', 'yd_huf', 'hufflepuff', { col: [.56, .36, .19], angle: 1.7, inset: .40 });

export const RAV = hang('yd_ravenstair', 'yd_rav', 'ravenclaw', { col: [.13, .17, .33], angle: 1.62 });
