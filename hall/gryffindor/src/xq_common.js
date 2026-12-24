// The common room at Christmas: greenery, candles in the snowy windows, a line of wet mittens, and a snowball that knocks.
import * as THREE from 'three';
import * as L from './layout.js';
import * as S from './shaders.js';
export const SNOWY = { rain: 0, snow: 1, sky: 2.2, skyCol: [.27, .36, .56], candle: 2.5, fireK: 6.4, exposure: 2.9, lampK: 6.5 };
const Y = new THREE.Matrix4(), M4 = THREE.Matrix4, RAPS = 38;
export async function dress({ LOOK, HX, geo, add, inst, sprites, surf, X, M, cd, ALWAYS, reduced }) {
  const gift = surf(20, X.rock_d, X.rock_n, { USE_UV: 1 }), g = await geo('buildXCommon'); add(g.trim, gift); for (const k of ['fine', 'fine2', 'far', 'holly', 'cone']) { const p = g['at_' + k].attributes.position.array, l = []; for (let i = 0; i < p.length; i += 16) l.push(new M4().fromArray(p, i)); inst(g[k], gift, l); } await HX.turn('greenery');
  add(g.cards, gift, new M4().makeRotationY(.5).setPosition(-.1, .745, -5.9));
  const cs = []; L.WINS.forEach((w, i) => [[-.34, 1.15], [-.12, 1.75], [.1, .9], [.33, 1.45]].forEach(([z, h], j) => { const r = L.R + .3 + .05 * Math.sin(j * 4 + i), s = z + .03 * Math.sin(i * 5 + j * 3); cs.push([Math.cos(w.a) * r - Math.sin(w.a) * s, w.sill + .02, Math.sin(w.a) * r + Math.cos(w.a) * s, h * (1 + .12 * Math.sin(i * 3 + j))]); }));
  const at = (c, k = c[3]) => new M4().makeScale(1.25, k, 1.25).setPosition(c[0], c[1], c[2]); inst(cd.wax, M.wax, cs.map(c => at(c))); inst(cd.dish, M.brass, cs.map(c => at(c, 1))); sprites(cs.map(c => [c[0], c[1] + .11 * c[3], c[2], 1.1]), S.candleVert, S.candleFrag, ALWAYS);
  // The snowball: it bursts on the pane, sticks, and slides down.
  const sg = new THREE.SphereGeometry(1, 22, 12), sp = sg.attributes.position, r = L.rng(12); for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getY(i), sp.getX(i)), k = 1 + .13 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 7) + .05 * Math.sin(a * 13 + 2); sp.setXYZ(i, sp.getX(i) * k, sp.getY(i) * k, sp.getZ(i)); } sg.computeVertexNormals();
  const snow = surf(3, X.rock_d, X.rock_n, { SIMPLE: 'vec3(.26,.46,.98)', SROUGH: '.9' }), bits = Array.from({ length: 7 }, (_, i) => { const o = add(sg, snow, new M4()); o.visible = false; return { o, a: i * 1.05 + r(), d: i ? .1 + r() * .16 : 0, s: i ? .012 + r() * .022 : .1, v: .008 + r() * .02 }; }); let next = 9, t = -1, w = L.WINS[1], cs0 = 0, y0 = 0, n = 0;
  return {
    knock() { t = 0; w = L.WINS[n++ ? Math.floor(Math.random() * 3) : 1]; cs0 = (n > 1 ? Math.random() - .5 : .2) * .5; y0 = 1.75 + (n > 1 ? Math.random() : .4) * .7; next = RAPS + Math.random() * 40; const p = [Math.cos(w.a) * (L.R + .7) - Math.sin(w.a) * cs0, y0, Math.sin(w.a) * (L.R + .7) + Math.cos(w.a) * cs0]; try { window.XSOUND?.rap?.(['gryffindor', ...p]); } catch { } },
    step(dt) {
      const day = HX.light?.()?.day || 0; LOOK.sky = SNOWY.sky + (.45 - SNOWY.sky) * day; // by day the join multiplies this by 4.5, enough to show the light map's grain on the floor
      if ((next -= dt) < 0) this.knock(); if (t < 0) return; t += dt; const gone = t > 16; if (gone) t = -1;
      for (const b of bits) { b.o.visible = !gone; const pop = Math.min(1, t / .07), melt = Math.max(0, 1 - Math.max(0, t - 5) / 10), k = b.s * (.4 + .6 * pop) * Math.sqrt(melt), sl = reduced ? 0 : b.v * Math.max(0, t - .6) + .0012 * t * t; b.o.matrix.copy(Y.makeRotationY(-w.a)).multiply(new M4().makeTranslation(L.R + .665, y0 + Math.sin(b.a) * b.d * pop - sl, cs0 + Math.cos(b.a) * b.d * pop)).multiply(new M4().makeRotationY(-Math.PI / 2)).multiply(new M4().makeScale(k, k * (1 + sl * 1.6), k * .22)); }
    },
  };
}
