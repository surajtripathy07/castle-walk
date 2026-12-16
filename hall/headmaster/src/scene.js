// Where every piece stands, as matrices: the page draws from these and the baker traces light through the same ones.
import * as THREE from 'three';
import * as L from './layout.js';
import * as G from './geo.js';

const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RY = (a) => new THREE.Matrix4().makeRotationY(a);
export const m4 = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
// A frame at the wall: its +x runs out through the wall at angle a, its +z along the wall.
export const atWall = (a, r = 0, y = 0) => RY(-a).multiply(T(r, y, 0));
// The oak door's leaf, hinged on the east jamb at the landing's side of the wall; open swings it into the room (B2 c12: the perch is behind it).
export const doorLeaf = (open) => atWall(L.DOOR.a, L.R + .07).multiply(T(0, 0, -L.DOOR.hw)).multiply(RY(-open - Math.PI / 2));
export const cabinetAt = () => atWall(L.CAB.a, L.R - .1);
export const cabinetDoor = (side, open) => { const m = cabinetAt().multiply(T(-L.CAB.d, 0, side * L.CAB.w / 2)); return side < 0 ? m.multiply(RY(-open)) : m.multiply(RY(open)).multiply(new THREE.Matrix4().makeScale(1, 1, -1)); };
export const perchAt = () => T(L.PERCH.x, 0, L.PERCH.z).multiply(RY(Math.atan2(-L.PERCH.x, -L.PERCH.z)));
export const tableAt = (i) => T(L.TABLES[i][0], 0, L.TABLES[i][1]).multiply(RY(-L.TABLES[i][2]));
// Where the Pensieve's light comes from, and the wall lamps' flames.
export const PENS = (() => { const v = new THREE.Vector3(-L.CAB.d / 2, L.CAB.basinY + .2, 0).applyMatrix4(cabinetAt()); return [v.x, v.y, v.z]; })();
export const LAMPF = L.LAMPS.map(l => { const v = new THREE.Vector3(-.22, .13, 0).applyMatrix4(atWall(l[3], L.R - .02, 2.12)); return [v.x, v.y, v.z]; });

// The instruments: which table each stands on, where on it (out from the wall, along it), and how its parts move.
// part: [key, pivot, axis, kind ('spin' turns for ever, 'swing' rocks), speed, reach]. mat: silver unless named.
export const INSTR = [
  { t: 0, off: [.06, -.17], parts: [['i0_base'], ['i0_a', [0, .4, 0], [0, 1, 0], 'spin', .5], ['i0_b', [0, .4, 0], [1, 0, 0], 'spin', -.7], ['i0_c', [0, .4, 0], [0, 0, 1], 'spin', .9]] },
  { t: 0, off: [-.08, .16], puff: [0, .5, 0], parts: [['i1_base'], ['i1_cap', [0, .475, 0], [0, 1, 0], 'spin', 4]] },
  { t: 1, off: [.02, -.17], parts: [['i2_base'], ['i2_tube', [0, .24, 0], [0, 1, 0], 'swing', .23, .8]] },
  { t: 1, off: [-.06, .17], parts: [['i3_base'], ['i3_top', [0, .42, 0], [0, 1, 0], 'spin', 2.6], ['i3_low', [0, .3, 0], [0, 1, 0], 'spin', -1.7]] },
  { t: 2, off: [.05, .16], parts: [['i4_base'], ['i4_a', [0, 0, 0], [0, 1, 0], 'spin', .35], ['i4_b', [0, 0, 0], [0, 1, 0], 'spin', .6], ['i4_c', [0, 0, 0], [0, 1, 0], 'spin', 1.0], ['i4_d', [0, 0, 0], [0, 1, 0], 'spin', 1.7]] },
  { t: 2, off: [-.08, -.17], parts: [['i5_base'], ['i5_pend', [0, .38, 0], [0, 0, 1], 'swing', 2.8, .45]] },
  { t: 3, off: [.04, -.17], parts: [['i6_base'], ['i6_beam', [0, .357, 0], [0, 0, 1], 'swing', .9, .1]] },
  { t: 3, off: [-.07, .16], puff: [0, .3, 0], parts: [['i7_base'], ['i7_top', [0, .026, 0], [0, 1, 0], 'spin', 14], ['i7_glass', null, null, null, 0, 0, 'glass']] }];
const IS = 1.4;
export const instrAt = (k) => tableAt(INSTR[k].t).multiply(T(INSTR[k].off[0] * 1.15, .79, INSTR[k].off[1] * 1.15)).multiply(new THREE.Matrix4().makeScale(IS, IS, IS));
export const partAt = (k, p, time, whirr) => { const m = instrAt(k); if (!p[1]) return m; const ang = p[3] === 'spin' ? p[4] * time * whirr : p[3] === 'swing' ? Math.sin(p[4] * time) * (p[5] || .3) * whirr : 0; return m.multiply(T(...p[1])).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...p[2]), ang)); };
export const PUFFS = INSTR.map((s, k) => s.puff ? new THREE.Vector3(...s.puff).applyMatrix4(instrAt(k)).toArray() : null).filter(Boolean);

// Which painting hangs in which frame: the named ones where the books put them, the rest in order. A face is never used twice.
export function portraitList(meta) { const left = Object.keys(meta.cells).filter(k => !L.PORTRAITS.some(p => p.who === k)), out = [];
  for (const p of L.PORTRAITS) { const key = p.who && meta.cells[p.who] ? p.who : left.shift(); if (!key) continue; const c = meta.cells[key]; out.push({ ...p, key, cell: c.rect, eyes: c.eyes, skin: c.skin }); } return out; }

// On the desk: the candle, a few sheets, two books, the quill. Kept few.
export function deskThings() { const D = L.DESK, y = D.h + .001, r = L.rng(7), sheets = [], books = [];
  for (const [dx, dz, ry, ink] of [[.05, -.12, .12, 1], [.2, -.2, -.3, 1], [-.22, -.05, .5, 1], [.62, .1, -.15, 0]]) sheets.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(D.x + dx, y + sheets.length * .0006, D.z + dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(.24, 1, .34)), i: [ink, r(), 0, 0] });
  for (const [dx, dz, w, h, d, ry] of [[.95, -.2, .2, .05, .28, .2], [.96, -.19, .18, .04, .26, .5]]) books.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(D.x + dx, y + (books.length ? .05 : 0), D.z + dz), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(w, h, d)), i: [r(), 0, 0, 0] });
  return { sheets, books, quill: T(D.x + .42, y, D.z - .32).multiply(RY(.6)), candle: T(...L.CANDLE) }; }

// For the baker: everything solid, merged, with what fraction of light each surface gives back.
export function bakeGeometry() {
  const list = [], put = (g, alb, mat = null) => { g = G.strip(g.clone()); if (mat) g.applyMatrix4(mat); list.push([g, alb]); };
  put(G.buildFloor(), .16); put(G.bakeWall(), .2); const dm = G.buildDome(); put(dm.shell, .2); put(dm.ribs, .22); put(G.buildCourses(), .2);
  const o = G.buildOpenings(); put(o.stone, .2); put(o.sill, .22); const h = G.buildHearth(); put(h.stone, .22); put(h.soot, .03); put(h.logs, .03); put(h.iron, .04);
  const ld = G.buildLanding(); put(ld.stone, .2); put(ld.steps, .2); const dd = G.buildDoor(L.DOOR.hw, L.DOOR.spring, L.DOOR.apex); put(dd.leaf, .16, doorLeaf(L.DOOR.open));
  const dk = G.buildDesk(); put(dk.wood, .14, T(L.DESK.x, 0, L.DESK.z)); const se = G.buildSeat(); put(se.wood, .14, T(L.SEAT.x, 0, L.SEAT.z)); put(se.up, .12, T(L.SEAT.x, 0, L.SEAT.z));
  const ch = G.buildChair(); for (const c of L.CHAIRS) put(ch.wood, .15, m4(c[0], 0, c[1], c[2])); const tb = G.buildTable(); L.TABLES.forEach((t, i) => put(tb, .16, tableAt(i)));
  const cb = G.buildCabinet(); put(cb.carcass, .03, cabinetAt()); put(cb.basin, .2, cabinetAt()); put(cb.door, .03, cabinetDoor(-1, 1.9)); put(cb.door, .03, cabinetDoor(1, 1.9));
  const sf = G.buildShelf(); put(sf.wood, .14, atWall(L.SHELF.a, L.R - .02)); put(sf.hat, .08, atWall(L.SHELF.a, L.R - .02)); const cs = G.buildCase(); put(cs.wood, .14, atWall(L.CASE.a, L.R - .02));
  const pc = G.buildPerch(); put(pc.gold, .4, perchAt());
  const pl = L.PORTRAITS.map(p => ({ ...p, cell: [0, 0, 1, 1], eyes: [0, 0, 0, 0, 0], skin: [0, 0, 0] })), pp = G.buildPortraits(pl); put(pp.canvas, .07); put(pp.frames, .3);
  // The glass: emits the sky into the room. Albedo -1 marks it.
  const gl = G.buildGlass(); gl.deleteAttribute('aWin'); put(gl, -1);
  return list;
}
// Lamps for the baker: [x, y, z, group, strength, size]. Groups: 0 fire, 1 the wall lamps and the landing's torch, 2 the sky (traced, not listed), 3 the Pensieve.
export const BAKE_LAMPS = [...L.FIREPTS.map(p => [...p, 0, 1.1, .35]), ...LAMPF.map(p => [...p, 1, .34, .05]), [...L.TORCH, 1, 1.4, .05], [...PENS, 3, 1.5, .3]];
