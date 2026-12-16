// Where every piece of a dormitory stands, in whichever room dlayout.js is set to. Small things on top are kept out of bakeGeometry.
import * as THREE from 'three';
import * as L from './dlayout.js';
import * as G from './geo.js';
import * as D from './dgeo.js';
import { WHO } from './who.js';

const m4 = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
export const atWall = (a) => new THREE.Matrix4().makeRotationY(-a);
export const DOOR_OPEN = { stair: 1.25 };
export function doorFrame(k) { const d = L.DOORS[k], f = atWall(d.a); const hinge = new THREE.Matrix4().makeTranslation(L.R + L.WT - .05, 0, -d.hw); const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2); return { f, leaf: (open) => f.clone().multiply(hinge).multiply(new THREE.Matrix4().makeRotationY(-open)).multiply(turn) }; }
const bedM = (b, x = 0, y = 0, z = 0, ry = 0) => { const f = L.bedFrame(b.a), [wx, wz] = f.toWorld(x, z); return m4(wx, y, wz, f.yaw + ry); };

export function placements(who) {
  const r = L.rng(11), girls = who === 'girls', B = L.BED;
  const P = { beds: L.BEDS.map((b, i) => ({ m: bedM(b), who: b.who, hang: b.hang, seed: 20 + i * 7 })), trunks: L.BEDS.map(b => bedM(b, (r() - .5) * .12, 0, B.trunkZ, (r() - .5) * .16)), cabinets: L.BEDS.map(b => bedM(b, B.cabX, 0, B.cabZ)), pieces: L.PIECES.map(p => ({ ...p, m: atWall(p.a).multiply(new THREE.Matrix4().makeTranslation(L.R - .05, 0, 0)) })), candles: L.CANDLES, lamp: L.LAMP, books: [], jugs: [], cactus: null, basket: null, posters: [] };
  const onCab = (i, dx, dz, y = B.cabTop) => bedM(L.BEDS[i], B.cabX + dx, y, B.cabZ + dz);
  const book = (m, w, h, d) => P.books.push({ m: m.clone().multiply(new THREE.Matrix4().makeScale(w, h, d)), i: [r(), 0, 0, 0] });
  if (girls) {
    // Hermione's bed: books on the cabinet, on the trunk and on the floor beside it.
    for (let j = 0; j < 3; j++) book(onCab(1, -.06 + r() * .04, -.02, B.cabTop + j * .042).multiply(new THREE.Matrix4().makeRotationY((r() - .5) * .5)), .17 + r() * .04, .04, .24);
    for (let j = 0; j < 2; j++) book(bedM(L.BEDS[1], .16 + j * .02, .52 + j * .038, B.trunkZ, .4 + r() * .3), .19, .036, .26);
    const c = L.ROUNDS[0]; P.basket = m4(c.x, 0, c.z, 2.2);
    for (let j = 0; j < 4; j++) book(m4(c.x + .5 + (r() - .5) * .03, j * .045, c.z - .34 + (r() - .5) * .03, r() * .7), .19 + r() * .03, .043, .26);
    P.jugs.push(bedM(L.BEDS[2], B.cabX - .1, B.cabTop, B.cabZ + .06, .8));
    // The bookcase: three rows, some gaps, the last books of a row leaning or lying flat.
    const s = P.pieces.find(p => p.kind === 'shelf'), at = (x, y, z, ry = 0) => s.m.clone().multiply(m4(x, y, z, ry));
    for (const [row, y] of D.SHELF_ROWS.entries()) { let z = -s.w / 2 + .05; const stop = s.w / 2 - [.3, .08, .42][row]; while (z < stop) { const t = .024 + r() * .03, h = .21 + r() * .1; book(at(-.15 - r() * .02, y, z + t / 2), .19, h, t); z += t + .003; } for (let j = 0; j < [2, 0, 3][row]; j++) book(at(-.16, y + j * .042, z + .16, (r() - .5) * .3), .19, .04, .25); }
  } else {
    // The silver jug under a window (B3 c15), away from the floor beside Ron's bed; Ron's water jug on the visitor's cabinet (B5 c26).
    { const a = L.WINS[2].a, rr = L.R - .42; P.jugs.push(m4(Math.cos(a) * rr, 0, Math.sin(a) * rr, 1.1)); }
    P.jugs.push(onCab(2, .04, 0).multiply(new THREE.Matrix4().makeScale(.75, .75, .75)));
    P.cactus = onCab(3, -.07, .02);
    book(onCab(4, .03, 0), .17, .04, .24);
    // Dean's poster of his football team above his cabinet (B1 c9), and one of Seamus's above his. Both are drawn here: no real club, no badge.
    for (const i of [0, 4]) { const [x, z] = L.bedFrame(L.BEDS[i].a).toWorld(B.cabX, 0); P.posters.push(atWall(Math.atan2(z, x)).multiply(new THREE.Matrix4().makeTranslation(L.R - .02, 1.62, 0))); }
  }
  return P;
}

// For the baker: everything solid, merged, with what fraction of light each surface gives back. Glass is marked -1 and emits the sky.
export function bakeGeometry() {
  const list = [], put = (g, alb, mat = null) => { g = G.strip(g); if (mat) g.applyMatrix4(mat); list.push([g, alb]); };
  put(G.buildFloor(), .2); put(G.bakeWall(), .2); put(G.buildCourses(), .2); const o = G.buildOpenings(); put(o.stone, .2); put(o.sill, .22);
  const rf = D.buildRoof(); put(rf.boards, .13); put(rf.beams, .13);
  const la = D.buildLanding(), df = doorFrame('stair'), d = L.DOORS.stair; put(la.well, .18, df.f); put(la.steps, .2, df.f); put(G.buildDoor(d.hw, d.spring, d.apex).leaf, .16, df.leaf(DOOR_OPEN.stair));
  const P = placements(WHO), bed = D.buildBed(); for (const p of P.pieces) { const g = D.buildPiece(p); put(g.wood, .15, p.m); if (g.cloth) put(g.cloth, .1, p.m); }
  for (const b of P.beds) { put(bed.wood.clone(), .16, b.m); put(bed.linen.clone(), .5, b.m); put(bed.cover.clone(), .09, b.m); put(D.buildHangings(b.hang, b.seed), .07, b.m); }
  const t = D.buildTrunk(), c = D.buildCabinet(); for (const m of P.trunks) put(t.wood.clone(), .14, m); for (const m of P.cabinets) put(c.wood.clone(), .18, m);
  const gl = G.buildGlass(); gl.deleteAttribute('aWin'); put(gl, -1);
  return list;
}
