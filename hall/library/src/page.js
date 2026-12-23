// The library's own page: castle/host.js stands in for the castle and runs the same start(HX).
import * as THREE from 'three';
import { alone } from './host.js';
import * as GEO from './geo.js';
import { asCastle } from './hour.js';
import { start } from './main.js';
import { noiseTexture } from './noise.js';
alone({ THREE, start: (HX) => start(asCastle(HX)), geo: GEO, noise: noiseTexture, id: 'library', names: { library: 'index.html' } }).catch((e) => { console.error(e); document.getElementById('loadmsg').textContent = /WebGL|context/i.test(e.message) ? 'This room needs WebGL 2, which this browser has turned off.' : 'The library could not be opened. Reload to try again.'; document.getElementById('load').classList.add('failed'); });
