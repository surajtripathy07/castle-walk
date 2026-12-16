// Where every piece stands, as matrices: the page draws from these and the baker traces light through the same ones.
import * as THREE from 'three';
import * as L from './layout.js';
import * as G from './geo.js';

const m4 = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
export const atWall = (a) => new THREE.Matrix4().makeRotationY(-a);
// Open angles of the two stair doors (leaf swings into the stair, out of the room's way).
export const DOOR_OPEN = { girls: 1.35, boys: 1.1 };
export function doorFrame(k) { const d = L.DOORS[k], f = atWall(d.a); const hinge = new THREE.Matrix4().makeTranslation(L.R + L.WT - .05, 0, -d.hw); const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2); return { f, leaf: (open) => f.clone().multiply(hinge).multiply(new THREE.Matrix4().makeRotationY(-open)).multiply(turn) }; }

export function placements() {
  const r = L.rng(7), P = { chairs: [[], [], []], tables: [[], []], candles: [], sconces: [], books: [], sheets: [], hats: [], scarves: [], chess: [], cards: [] };
  for (const c of L.CHAIRS) P.chairs[c[3]].push({ m: m4(c[0], 0, c[1], c[2], 0, 0, c[4]), i: [c[5], r(), c[6], 0] });
  for (const t of L.TABLES) P.tables[t[3]].push({ m: m4(t[0], 0, t[1], t[2], t[4], t[4] * .6), i: [r(), 0, 0, 0], t });
  for (const c of L.CANDLES) P.candles.push(c);
  for (const d of L.SCONCES) { const a = L.deg(d); P.sconces.push(m4(Math.cos(a) * (L.R - .02), 2.08, Math.sin(a) * (L.R - .02), -a)); }
  // On the tables: what people leave. Table tops stand at .745 (round) and .73 (oblong).
  const top = (t, dx, dz, h = 0) => { const y = t[3] ? .73 : .745, a = t[2], c = Math.cos(a), s = Math.sin(a); return [t[0] + c * dx + s * dz, y + h + (dx * t[4] * .6 - dz * t[4]) * 0, t[1] - s * dx + c * dz]; };
  const book = (t, dx, dz, w, h, d, ry, rx = 0) => { const p = top(t, dx, dz); P.books.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(w, h, d)), i: [r(), 0, 0, 0] }); };
  const sheet = (t, dx, dz, w, d, ry, k = 0) => { const p = top(t, dx, dz, .002 + P.sheets.length * .0004); P.sheets.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(p[0], p[1], p[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(w, 1, d)), i: [k, r(), 0, 0] }); };
  const T = L.TABLES;
  // window table: homework spread out (B3 c12)
  book(T[1], -.3, .05, .17, .045, .24, .3); book(T[1], -.3, .05, .16, .04, .23, .45); book(T[1], .35, -.1, .2, .035, .27, -.2); sheet(T[1], .05, .05, .2, .28, .1, 1); sheet(T[1], .12, .0, .2, .28, -.25, 1); sheet(T[1], -.05, -.15, .2, .28, .5, 2);
  // the table by the lamp: a book left open face down
  book(T[2], .1, .15, .18, .03, .25, 1.0, .12); sheet(T[2], -.15, -.1, .2, .28, .4, 1);
  // far table: a pile of reference books (B5 c14)
  book(T[3], -.3, 0, .19, .05, .26, .2); book(T[3], -.3, 0, .18, .045, .25, .05); book(T[3], .25, .05, .17, .04, .24, -.4); sheet(T[3], .0, .1, .2, .28, .9, 2); sheet(T[3], .05, -.12, .2, .28, -.3, 1);
  // knitted elf hats, lumpy, on the table nearest the windows by the fire (B5 c13)
  for (const [dx, dz, s] of [[-.25, -.1, 1], [.0, .12, .9], [.25, -.05, 1.1], [.12, -.18, .85]]) { const p = top(T[5], dx, dz); P.hats.push({ m: m4(p[0], p[1], p[2], r() * 6, (r() - .5) * .4, (r() - .5) * .5, s), i: [r(), 0, 0, 0] }); }
  // chess in the middle of a game, on the table by the fire (B1 c12)
  { const p = top(T[0], 0, 0); P.chess.push({ m: m4(p[0], p[1], p[2], .4) }); }
  // a scarf over the arm of a good chair, another over a far one
  for (const k of [0, 9]) { const c = L.CHAIRS[k]; P.scarves.push({ m: m4(c[0], 0, c[1], c[2] + Math.PI / 2, 0, 0, c[4]).multiply(new THREE.Matrix4().makeTranslation(0, 0, .38)), i: [r(), 0, 0, 0] }); }
  // Clutter (B5 c13, B3 c12): cushions in chairs, crumpled parchment, books on the floor, bags, Gobstones, stuffing leaking from the worst chairs.
  P.cushions = []; P.balls = []; P.bags = []; P.stones = []; P.stuffing = [];
  L.CHAIRS.forEach((c, k) => { const base = m4(c[0], 0, c[1], c[2], 0, 0, c[4]);
    if (k % 5 === 2) P.cushions.push({ m: base.clone().multiply(m4((r() - .5) * .3, .56, -.14, (r() - .5) * .8, -.6 - r() * .3, (r() - .5) * .4)), i: [[0, 4, 3][k % 3], r(), 0, 0] });
    if (k % 4 === 2 && k > 3) P.bags.push({ m: base.clone().multiply(m4(.62, 0, .25, r() * 2, 0, (r() - .5) * .2)), i: [k % 2 ? 1 : 5, r(), 0, 0] });
    if (k % 5 === 0) { const b = base.clone().multiply(m4(-.6, 0, .45, r() * 3)); P.books.push({ m: b.multiply(new THREE.Matrix4().makeScale(.18, .045, .25)), i: [r(), 0, 0, 0] }); } });
  for (const [cx, cz, n, rad] of [[-.55, -7.25, 3, 1.0], [5.2, 1.4, 3, 1.2], [-6.4, -.3, 2, .7]]) for (let i = 0; i < n; i++) { const a = r() * 6.283, d = .55 + r() * rad; P.balls.push({ m: m4(cx * L.K + Math.cos(a) * d, .03, cz * L.K + Math.sin(a) * d, r() * 6, r() * 3, r() * 3, .8 + r() * .6), i: [0, 0, 0, 0] }); }
  for (const [dx, dz] of [[-.12, .05], [-.06, .1], [.02, -.08], [.1, .04], [.05, .14], [-.15, -.1], [.14, -.12], [-.02, .02]]) { const p = top(T[6], dx, dz); P.stones.push({ m: m4(p[0], p[1] + .018, p[2], 0, 0, 0, 1), i: [r(), 0, 0, 0] }); }
  { const p = top(T[6], -.2, .2); book(T[6], .15, .15, .17, .04, .24, .9); for (let i = 0; i < 3; i++) { const q = top(T[0], .26 - i * .04, -.28 + i * .02); P.sheets.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(q[0], q[1] + .003 + i * .001, q[2]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 2, 0)), new THREE.Vector3(.2, 1, .28)), i: [1 + i % 2, r(), 0, 0] }); } }
  // at a size the eye finds from across the room: parchment on the floor, stacks of books, scarves and cloaks over chair backs
  for (const [cx, cz, n] of [[5.0, 1.2, 2], [-6.2, -.3, 2]]) for (let i = 0; i < n; i++) { const a = r() * 6.283, d = .5 + r() * 1.1; P.sheets.push({ m: new THREE.Matrix4().compose(new THREE.Vector3(cx * L.K + Math.cos(a) * d, .004 + i * .0006, cz * L.K + Math.sin(a) * d), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6.283, 0)), new THREE.Vector3(.2, 1, .28)), i: [1 + (i % 2), r(), 0, 0] }); }
  L.CHAIRS.forEach((c, k) => { if (k % 4 !== 1) return; const n = 3 + (k % 3), base = m4(c[0], 0, c[1], c[2], 0, 0, 1).multiply(m4(.7, 0, -.1, r())); for (let j = 0; j < n; j++) P.books.push({ m: base.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3((r() - .5) * .03, j * .045, (r() - .5) * .03), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (r() - .5) * .6, 0)), new THREE.Vector3(.17 + r() * .04, .04, .24 + r() * .03))), i: [r(), 0, 0, 0] }); });
  return P;
}
// Pieces on the chessboard: [file, rank, piece 0..5, side, fallen]. A game well under way.
export const CHESS = [[0, 0, 1, 0], [4, 0, 5, 0], [5, 0, 3, 0], [6, 1, 0, 0], [5, 1, 0, 0], [7, 1, 0, 0], [2, 2, 2, 0], [3, 3, 0, 0], [4, 3, 0, 0], [3, 0, 4, 0], [0, 1, 0, 0], [1, 2, 0, 0], [7, 7, 1, 1], [4, 7, 5, 1], [2, 7, 3, 1], [6, 6, 0, 1], [5, 5, 2, 1], [4, 4, 0, 1], [1, 6, 0, 1], [0, 6, 0, 1], [3, 5, 0, 1], [6, 4, 4, 1], [7, 6, 0, 1], [8.6, 1.2, 0, 1, 1], [8.7, 2.4, 2, 1, 1], [-1.6, 6.3, 0, 0, 1], [-1.7, 5.1, 3, 0, 1]];

// For the baker: everything solid, merged, with what fraction of light each surface gives back.
export function bakeGeometry() {
  const list = [], put = (g, alb, mat = null) => { g = G.strip(g); if (mat) g.applyMatrix4(mat); list.push([g, alb]); };
  put(G.buildFloor(), .2); put(G.bakeWall(), .2); const c = G.buildCeiling(); put(c.planks, .12); put(c.beams, .13); put(c.corbels, .2); put(G.buildCourses(), .2);
  const o = G.buildOpenings(); put(o.stone, .2); put(o.sill, .22); const h = G.buildHearth(); put(h.stone, .22); put(h.soot, .03); put(h.logs, .03); put(h.iron, .04);
  const s = G.buildStair(); for (const k of ['girls', 'boys']) { const d = doorFrame(k); put(s.well, .18, d.f); put(s.steps, .2, d.f); const dd = G.buildDoor(L.DOORS[k].hw, L.DOORS[k].spring, L.DOORS[k].apex); put(dd.leaf, .16, d.leaf(DOOR_OPEN[k])); }
  put(G.buildPortraitBack(), .15, atWall(L.HOLE.a).multiply(new THREE.Matrix4().makeTranslation(L.R + L.HOLE.len, 0, 0)));
  const P = placements(); P.chairs.forEach((l, k) => { const g = G.buildChair(k); for (const q of l) { put(g.up.clone(), [.17, .1, .16, .11, .15, .12][q.i[0] % 6], q.m); } }); P.tables.forEach((l, k) => { const g = G.buildTable(k); for (const q of l) put(g.clone(), .18, q.m); });
  const b = G.buildBoard(); put(b.frame, .15, atWall(L.BOARD.a).multiply(new THREE.Matrix4().makeTranslation(L.R, L.BOARD.y, 0))); put(G.buildTapestry(), .14);
  // The glass: emits the night sky into the room. Albedo -1 marks it.
  const gl = G.buildGlass(); gl.deleteAttribute('aWin'); put(gl, -1);
  return list;
}
