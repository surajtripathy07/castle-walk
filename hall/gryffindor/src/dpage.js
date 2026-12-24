// A dormitory's own page (boys.html, girls.html), run the same way as page.js.
import * as THREE from 'three';
import { alone } from './host.js';
import * as GEO from './dgeo.js';
import { start } from './dmain.js';
import { noiseTexture } from './noise.js';
import { WHO } from './who.js';
alone({ THREE, start, geo: GEO, noise: noiseTexture, id: WHO, names: { gryffindor: 'index.html', boys: 'boys.html', girls: 'girls.html' } }).catch((e) => { console.error(e); document.getElementById('loadmsg').textContent = /WebGL|context/i.test(e.message) ? 'This room needs WebGL 2, which this browser has turned off.' : 'The dormitory could not be opened. Reload to try again.'; document.getElementById('load').classList.add('failed'); });
