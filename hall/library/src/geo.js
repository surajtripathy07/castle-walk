// Shapes only: numbers in, geometries out. Nothing here touches the page.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from './layout.js';
const { BOARDS, BAY } = L;

// Collects flat faces. uv is metres along and up the face; aI carries what the shader needs to know about the piece.
class Faces {
  constructor() { this.p = []; this.n = []; this.u = []; this.i = []; this.t = []; }
  quad(a, b, c, d, n, uv = [0, 0, 1, 0, 1, 1, 0, 1], i = [0, 0, 0, 0], t = [1, 0, 0]) { const v = [a, b, c, d]; for (const k of [0, 1, 2, 0, 2, 3]) { this.p.push(...v[k]); this.n.push(...n); this.u.push(uv[k * 2], uv[k * 2 + 1]); this.i.push(...i); this.t.push(...t); } }
  // A box with its edges taken off by c, so that edges catch the light.
  box(x0, x1, y0, y1, z0, z1, c = 0, i) { const lo = [x0, y0, z0], hi = [x1, y1, z1], at = (s, inset) => s.map((q, k) => q > 0 ? hi[k] - (inset === k ? 0 : c) : lo[k] + (inset === k ? 0 : c));
    const face = (pts, n) => { const e1 = pts[1].map((q, k) => q - pts[0][k]), e2 = pts[2].map((q, k) => q - pts[0][k]), x = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (x[0] * n[0] + x[1] * n[1] + x[2] * n[2] < 0) pts.reverse(); this.quad(...pts, n, undefined, i); };
    for (let k = 0; k < 3; k++) { const a = (k + 1) % 3, b = (k + 2) % 3; for (const s of [-1, 1]) { const P = (u, v) => { const q = [0, 0, 0]; q[k] = s; q[a] = u; q[b] = v; return at(q, k); }, n = [0, 0, 0]; n[k] = s; face([P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], n); }
      if (c) for (const s of [-1, 1]) for (const r of [-1, 1]) { const P = (w, near) => { const q = [0, 0, 0]; q[k] = w; q[a] = s; q[b] = r; return at(q, near); }, n = [0, 0, 0]; n[a] = s * .7071; n[b] = r * .7071; face([P(-1, a), P(1, a), P(1, b), P(-1, b)], n); } }
    return this; }
  done(tangent) { const g = new THREE.BufferGeometry(), s = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); s('position', this.p, 3); s('normal', this.n, 3); s('uv', this.u, 2); if (tangent) { s('aK', this.i, 4); s('aT', this.t, 3); } return g; }
}
const plain = (g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; };
const merge = (l) => mergeGeometries(l.map(plain));
const lathe = (pts, n = 20) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);
const at = (g, x, y, z) => g.translate(x, y, z);

// ---------------------------------------------------------------- shelves
// Heights of the boards up a case; the shader keeps the same list (SHELF in shaders.js is made from it).
// One case of shelves. ends: a and b along its axis; f0/f1: where its two faces are; both: has a second face.
function shelfCase(F, W, { ax, a, b, back, front, h, seed, rs = 0, both = true, thru = 0, endA = true, endB = true }) {
  const lo = Math.min(a, b), hi = Math.max(a, b), n = Math.max(1, Math.round((hi - lo) / BAY)), bw = (hi - lo) / n, top = h - .12, P = (u, y, d) => ax === 'x' ? [u, y, d] : [d, y, u];
  const face = (d, s, k) => { const nn = ax === 'x' ? [0, 0, s] : [s, 0, 0], T = ax === 'x' ? [1, 0, 0] : [0, 0, 1], len = (hi - lo) / bw * BAY, q = [P(lo, 0, d), P(hi, 0, d), P(hi, top, d), P(lo, top, d)], uv = [0, 0, len, 0, len, top, 0, top];
    const flip = (ax === 'x') === (s > 0); if (flip) F.quad(q[0], q[1], q[2], q[3], nn, uv, [seed + k, rs, thru, top], T); else F.quad(q[1], q[0], q[3], q[2], nn, [uv[2], uv[3], uv[0], uv[1], uv[6], uv[7], uv[4], uv[5]], [seed + k, rs, thru, top], T); };
  const s = Math.sign(front - back); face(front, s, 0); if (both) face(back, -s, 7);
  const bx = (u0, u1, y0, y1, d0, d1, c) => { const [p, q] = [Math.min(d0, d1), Math.max(d0, d1)]; ax === 'x' ? W.box(u0, u1, y0, y1, p, q, c) : W.box(p, q, y0, y1, u0, u1, c); };
  const o = .022, f1 = front + s * o, f0 = back - (both ? s * o : 0);
  for (let i = 1; i < n; i++) { const u = lo + bw * i; bx(u - .024, u + .024, .13, top, front - s * .01, f1, .005); if (both) bx(u - .024, u + .024, .13, top, back + s * .01, f0, .005); }
  bx(lo - .02, hi + .02, 0, .13, f0 - s * .02, f1 + s * .02, .012); bx(lo - .03, hi + .03, top, top + .05, f0 - s * .015, f1 + s * .015, .01); bx(lo - .06, hi + .06, top + .05, h, f0 - s * .05, f1 + s * .05, .018);
  // The ends: a sunk panel in a frame.
  for (const [u, e, on] of [[lo, -1, endA], [hi, 1, endB]]) if (on) { const x0 = Math.min(u - e * .03, u + e * .012), x1 = Math.max(u - e * .03, u + e * .012), y0 = Math.min(u, u + e * .04), y1 = Math.max(u, u + e * .04), g = Math.min(f0, f1), k = Math.max(f0, f1); bx(x0, x1, .1, top, g, k, .004);
    bx(y0, y1, .13, top, g, g + .07, .007); bx(y0, y1, .13, top, k - .07, k, .007); for (const [c, d] of [[.13, .3], [1.18, 1.27], [2.7, 2.79], [top - .12, top]]) bx(y0, y1 - (e > 0 ? .004 : 0), c, d, g + .07, k - .07, .006); }
}
export function buildCases() { const F = new Faces(), W = new Faces(), S = L.STACK; let seed = 11;
  for (let i = 0; i < S.n; i++) for (const [a, b] of S.banks) for (const s of [-1, 1]) { const z = L.rangeZ(i); shelfCase(F, W, { ax: 'x', a: s * a, b: s * b, back: z - S.t / 2, front: z + S.t / 2, h: S.h, seed: seed += 16 }); }
  for (let i = 0; i < L.RS.n; i++) for (const s of [-1, 1]) { const z = L.rsZ(i); shelfCase(F, W, { ax: 'x', a: s * L.RS.x0, b: s * L.RS.x1, back: z - L.RS.t / 2, front: z + L.RS.t / 2, h: L.RS.sh, seed: seed += 16, rs: 1 }); }
  for (const c of L.CASES) shelfCase(F, W, { ax: c.axis === 'x' ? 'z' : 'x', a: c.a, b: c.b, back: c.at, front: c.at + c.dir * c.t, h: c.h, seed: seed += 16, both: false });
  shelfCase(F, W, { ax: 'x', a: -3.5, b: 3.5, back: -84.96, front: -84.64, h: L.RS.sh, seed: seed += 16, rs: 1, both: false });
  const h = L.HIDE; shelfCase(F, W, { ax: 'z', a: h.z0, b: h.z1, back: h.x - h.t / 2, front: h.x + h.t / 2, h: h.h, seed: seed += 16, thru: 1 });
  return { face: F.done(true), wood: W.done() }; }

// ---------------------------------------------------------------- the shell
const lancet = (P, hw, y0, spring, apex) => { P.moveTo(-hw, y0); P.lineTo(hw, y0); P.lineTo(hw, spring); P.quadraticCurveTo(hw * .92, spring + (apex - spring) * .62, 0, apex); P.quadraticCurveTo(-hw * .92, spring + (apex - spring) * .62, -hw, spring); P.lineTo(-hw, y0); return P; };
// The way out is the castle's arch: a half circle in its sixteen equal pieces, so that every facet of the lining runs on.
const round = (P, hw, y0, spring) => { P.moveTo(-hw, y0); P.lineTo(hw, y0); for (let i = 0; i <= 16; i++) { const q = i / 16 * Math.PI; P.lineTo(Math.cos(q) * hw, spring + Math.sin(q) * hw); } P.lineTo(-hw, y0); return P; };
// A wall from x=a to b with pointed openings, thickness d, reveals included. Built facing +z at z=0, going back to -d.
function pierced(a, b, h, d, holes) { const s = new THREE.Shape(); s.moveTo(a, 0); s.lineTo(b, 0); s.lineTo(b, h); s.lineTo(a, h); s.lineTo(a, 0); for (const o of holes) { const p = (o.round ? round : lancet)(new THREE.Path(), o.hw, o.y0, o.spring, o.apex), q = p.getPoints(14).map(v => new THREE.Vector2(v.x + o.x, v.y)); s.holes.push(new THREE.Path(q)); } const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 12 }); g.translate(0, 0, -d); return g; }
export function buildWalls() { const H = L.H, l = [], w = L.WALL, F = L.FRONT, S = L.STACK, R = L.RS, pl = (g, ry, x, z) => l.push(g.rotateY(ry).translate(x, 0, z));
  const way = [{ x: 0, round: true, hw: L.DOOR.hw, y0: .001, spring: L.DOOR.spring, apex: L.DOOR.apex }]; pl(pierced(-F.hw, F.hw, H, w, way), Math.PI, 0, -w);
  // The castle's own arch stops a hand short of this wall: a collar carries the stones on to meet it.
  pl(pierced(-L.DOOR.hw - .1, L.DOOR.hw + .1, L.DOOR.apex + .1, .16, way), Math.PI, 0, 0);
  const mid = F.z1 / 2, len = -F.z1; pl(pierced(-len / 2, len / 2, H, .5, L.WINS.map(o => ({ x: -(o.z - mid), hw: o.hw, y0: o.sill, spring: o.spring, apex: o.apex }))), Math.PI / 2, -F.hw, mid);
  pl(pierced(-len / 2, len / 2, H, .3, []), -Math.PI / 2, F.hw, mid);
  for (const s of [-1, 1]) { const c = (F.hw + S.hw) / 2, hw = (S.hw - F.hw) / 2; pl(pierced(-hw, hw, H, .3, []), Math.PI, s * c, F.z1); const dl = F.z1 - L.BACK; pl(pierced(-dl / 2, dl / 2, H, .3, []), -s * Math.PI / 2, s * S.hw, (F.z1 + L.BACK) / 2); const rl = R.z0 - R.z1; pl(pierced(-rl / 2, rl / 2, R.h, .3, []), -s * Math.PI / 2, s * R.hw, (R.z0 + R.z1) / 2); }
  pl(pierced(-S.hw, S.hw, H, L.BACK - R.z0, [{ x: 0, hw: L.ARCH.hw, y0: .001, spring: L.ARCH.spring, apex: L.ARCH.apex }]), 0, 0, L.BACK);
  pl(pierced(-R.hw, R.hw, R.h, .3, []), 0, 0, R.z1);
  const W = new Faces(); for (const o of L.WINS) { W.box(-F.hw - .1, -F.hw + .12, o.sill - .12, o.sill, o.z - o.hw - .12, o.z + o.hw + .12, .02); }
  for (const [x, z] of [[-F.hw, F.z1], [F.hw, F.z1]]) W.box(x - .22, x + .22, 0, H, z - .02, z + .22, .05);
  for (const s of [-1, 1]) { W.box(s * (L.ARCH.hw + .2) - .2, s * (L.ARCH.hw + .2) + .2, 0, L.ARCH.spring, L.BACK, L.BACK + .1, .03); W.box(s * (L.ARCH.hw + .2) - .24, s * (L.ARCH.hw + .2) + .24, L.ARCH.spring, L.ARCH.spring + .2, L.BACK, L.BACK + .15, .03); }
  l.push(W.done()); return merge(l); }
export function buildFloor() { const F = new Faces(), q = (x0, x1, z0, z1) => F.quad([x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1], [0, 1, 0]); q(-9, 9, -12.4, 0); q(-L.DOOR.hw, L.DOOR.hw, 0, .16); q(-36.3, 36.3, -69, -12.4); q(-7.5, 7.5, -85, -69); return F.done(); }
export function buildRoof() { const P = new Faces(), B = new Faces(), H = L.H, q = (x0, x1, z0, z1, y) => P.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], [0, -1, 0]); q(-9, 9, -12.4, 0, H); q(-36.3, 36.3, -68.6, -12.4, H); q(-7.5, 7.5, -85, -69, L.RS.h);
  for (let z = -2; z > -68; z -= 3.9) { const w = z > -12.5 ? 9 : 36.2; B.box(-w, w, H - .62, H - .28, z - .17, z + .17, .06); B.box(-w, w, H - .69, H - .61, z - .1, z + .1, .025); }
  for (const x of [-32, -25, -18.4, -11.5, -4.6, 4.6, 11.5, 18.4, 25, 32]) B.box(x - .1, x + .1, H - .3, H - .02, -68.6, Math.abs(x) < 9 ? 0 : -12.4, .02);
  for (let z = -70.4; z > -85; z -= 2.1) B.box(-7.4, 7.4, L.RS.h - .3, L.RS.h, z - .11, z + .11, .02);
  // Braces from the walls and from posts at the cross aisles.
  return { planks: P.done(), beams: B.done() }; }
// A feather duster, lying along x with its feathers at +x. The blades are drawn from both sides.
export function buildDuster() { const p = [], u = [], ix = [], R = L.rng(77), stick = new THREE.CylinderGeometry(.007, .010, .26, 10).rotateZ(Math.PI / 2).translate(-.15, .012, 0), knob = new THREE.SphereGeometry(.015, 10, 8).translate(-.28, .014, 0);
  for (let i = 0; i < 420; i++) { const a = R() * Math.PI * 2, o = .25 + R() * .75, len = .13 + R() * .10, w = .003 + R() * .004, ca = Math.cos(a), sa = Math.sin(a), b = p.length / 3; for (let k = 0; k < 6; k++) { const t = k / 5, rr = .008 + .062 * o * Math.sin(t * 1.9), x = -.03 + len * t, y = Math.max(.003, .014 + ca * rr * .8 - t * t * .01 + .012 * t), z = sa * rr, q = w * Math.sin(Math.PI * Math.min(1, .12 + t * .9)); p.push(x, y + sa * q, z - ca * q, x, y - sa * q, z + ca * q); u.push(0, 5, 0, 5); if (k) { const c = b + k * 2; ix.push(c - 2, c - 1, c, c, c - 1, c + 1, c, c - 1, c - 2, c + 1, c - 1, c); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); const n = []; for (let i = 0; i < p.length; i += 3) { const l = Math.hypot(p[i + 1] - .014, p[i + 2], .02); n.push(.02 / l, (p[i + 1] - .014) / l, p[i + 2] / l); } g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  for (const h of [stick, knob]) for (let i = 0; i < h.attributes.uv.count; i++) h.attributes.uv.setXY(i, 0, 4); return merge([g, stick, knob]); }
export function buildGlass() { const l = []; for (const o of L.WINS) { const s = new THREE.Shape(lancet(new THREE.Path(), o.hw + .02, o.sill - .02, o.spring, o.apex + .02).getPoints(14)); l.push(new THREE.ShapeGeometry(s).rotateY(Math.PI / 2).translate(-L.FRONT.hw - .3, 0, o.z)); } return merge(l); }
export function buildDoor() { const W = new Faces(), I = new Faces(), D = L.DOOR; const s = new THREE.Shape(round(new THREE.Path(), D.hw - .01, 0, D.spring).getPoints(14)), leaf = new THREE.ExtrudeGeometry(s, { depth: .06, bevelEnabled: false }).translate(0, 0, -.07);
  for (let x = -.9; x < 1; x += .3) W.box(x - .006, x + .006, .02, D.spring + Math.sqrt(D.hw * D.hw - x * x) - .05, -.078, -.07); for (const y of [.5, 1.2, 1.85]) I.box(-1.05, .7, y - .035, y + .035, -.085, -.07, .005);
  const ring = new THREE.TorusGeometry(.075, .011, 8, 24).translate(.82, 1.12, -.1); return { wood: merge([leaf, W.done()]), iron: merge([I.done(), ring, new THREE.CylinderGeometry(.04, .05, .02, 12).rotateX(Math.PI / 2).translate(.82, 1.19, -.08)]) }; }

// ---------------------------------------------------------------- furniture and small things
export function buildFurniture() { const W = new Faces(), leg = (x, z, h, s = .05) => { W.box(x - s, x + s, 0, .12, z - s, z + s, .012); W.box(x - s * .62, x + s * .62, .1, h - .14, z - s * .62, z + s * .62, .014); W.box(x - s, x + s, h - .2, h, z - s, z + s, .012); };
  for (const T of [L.TABLE, L.TABLE2]) { W.box(T.x - T.hw, T.x + T.hw, T.h - .05, T.h, T.z - T.hl, T.z + T.hl, .012); W.box(T.x - T.hw + .1, T.x + T.hw - .1, T.h - .16, T.h - .05, T.z - T.hl + .12, T.z + T.hl - .12, .008); for (const z of [-T.hl + .2, 0, T.hl - .2]) for (const s of [-1, 1]) leg(T.x + s * (T.hw - .13), T.z + z, T.h - .05, .055); W.box(T.x - .03, T.x + .03, .16, .22, T.z - T.hl + .2, T.z + T.hl - .2, .01); for (const z of [-T.hl + .2, 0, T.hl - .2]) W.box(T.x - T.hw + .13, T.x + T.hw - .13, .15, .21, T.z + z - .025, T.z + z + .025, .01); }
  const S = L.STAND; W.box(S.x0, S.x1, S.h - .05, S.h, S.z - .16, S.z + S.d / 2, .012); W.box(S.x0 + .04, S.x1 - .04, 0, S.h - .05, S.z - .16, S.z + S.d / 2 - .05, .01); for (const x of [-1.46, -.74, 0, .74, 1.46]) W.box(x - .035, x + .035, .02, S.h - .05, S.z + S.d / 2 - .06, S.z + S.d / 2 - .015, .008);
  return W.done(); }
export function buildDesk() { const W = new Faces(), D = { hw: L.DESK.hd, hd: L.DESK.hw, h: L.DESK.h };
  // The desk: a panelled front to the main aisle, drawers behind, a raised gallery along the front edge.
  W.box(-D.hw, D.hw, D.h - .045, D.h, -D.hd, D.hd, .012); W.box(-D.hw + .05, D.hw - .05, .1, D.h - .045, D.hd - .09, D.hd - .05, .006); for (const s of [-1, 1]) W.box(s * (D.hw - .25) - .2, s * (D.hw - .25) + .2, .06, D.h - .045, -D.hd + .06, D.hd - .05, .01); W.box(-D.hw + .03, D.hw - .03, 0, .09, -D.hd + .05, D.hd - .03, .012);
  for (let k = 0; k < 4; k++) { const x = -D.hw + .1 + k * .445; W.box(x, x + .4, .16, .7, D.hd - .055, D.hd - .038, .012); } for (const s of [-1, 1]) for (let k = 0; k < 3; k++) W.box(s * (D.hw - .25) - .17, s * (D.hw - .25) + .17, .12 + k * .215, .31 + k * .215, -D.hd + .045, -D.hd + .065, .008);
  W.box(-D.hw + .02, D.hw - .02, D.h, D.h + .11, D.hd - .05, D.hd - .02, .008);
  return W.done().rotateY(-Math.PI / 2).translate(L.DESK.x, 0, L.DESK.z); }
export function buildChair() { const W = new Faces(); W.box(-.21, .21, .43, .465, -.2, .21, .012); for (const x of [-.18, .18]) { W.box(x - .02, x + .02, 0, .43, .15, .19, .006); W.box(x - .02, x + .02, 0, .98, -.205, -.165, .006); W.box(x - .012, x + .012, .17, .2, -.18, .17, .004); } W.box(-.18, .18, .9, .985, -.2, -.17, .01); W.box(-.18, .18, .56, .6, -.195, -.175, .006); for (const x of [-.09, 0, .09]) W.box(x - .022, x + .022, .6, .9, -.192, -.178, .004); W.box(-.17, .17, .24, .265, .155, .18, .004); return W.done(); }
export function buildLadder() { const W = new Faces(), h = 4.35, d = .42; const g = []; for (const z of [-.22, .22]) W.box(-.02, .02, 0, h, z - .032, z + .032, .008); for (let y = .3; y < h; y += .3) W.box(-.028, .028, y - .016, y + .016, -.21, .21, .006); const o = W.done(); o.rotateZ(Math.atan2(d, h) * 1); return o; }
// A shaded oil lamp: brass foot and stem, a green glass shade, the flame's chimney.  Origin at the flame.
export function buildLamp(kind) { const brass = kind === 0
    ? merge([lathe([[0, -.43], [.095, -.43], [.1, -.415], [.075, -.4], [.03, -.385], [.014, -.36], [.014, -.24], [.03, -.225], [.055, -.2], [.062, -.165], [.05, -.13], [.024, -.115], [.022, -.09], [0, -.09]]), at(new THREE.TorusGeometry(.128, .004, 6, 32).rotateX(Math.PI / 2), 0, -.012, 0)])
    : merge([lathe([[0, -.2], [.018, -.195], [.045, -.18], [.052, -.15], [.044, -.12], [.022, -.105], [.02, -.085], [0, -.085]]), at(new THREE.TorusGeometry(.128, .004, 6, 32).rotateX(Math.PI / 2), 0, -.012, 0), at(new THREE.CylinderGeometry(.008, .008, .26, 8).rotateX(Math.PI / 2), 0, -.15, -.16), at(new THREE.TorusGeometry(.055, .006, 6, 18, Math.PI).rotateY(Math.PI / 2), 0, -.15, -.23), at(new THREE.CylinderGeometry(.045, .045, .014, 16).rotateX(Math.PI / 2), 0, -.15, -.286)]);
  const shade = lathe([[.134, -.012], [.128, .02], [.108, .062], [.074, .098], [.044, .116], [.034, .128], [.034, .14]], 32), glass = lathe([[.02, -.085], [.03, -.05], [.034, -.02], [.024, .03], [.019, .08], [.019, .19]], 16); return { brass, shade: plain(shade), glass: plain(glass) }; }
export function buildCarry() { const b = [lathe([[0, -.1], [.07, -.1], [.075, -.085], [.05, -.07], [.02, -.06], [0, -.06]]), lathe([[.062, .1], [.066, .11], [.04, .14], [.016, .155], [.014, .175], [0, .178]]), at(new THREE.TorusGeometry(.05, .004, 6, 24), 0, .215, 0)]; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .78; b.push(at(new THREE.CylinderGeometry(.0035, .0035, .2, 6), Math.cos(a) * .058, .005, Math.sin(a) * .058)); } return { brass: merge(b), glass: plain(lathe([[.05, -.085], [.054, 0], [.05, .1]], 20)) }; }
// A bound book lying flat: x across the pages, z along the spine, unit size. uv.x is 1 on paper, 0 on leather.
export function buildBook() { const C = new Faces(), P = new Faces(); C.box(-.5, .5, 0, .09, -.5, .5, .012); C.box(-.5, .5, .91, 1, -.5, .5, .012); P.box(-.46, .455, .09, .91, -.475, .475, 0); const sp = new THREE.CylinderGeometry(.5, .5, 1, 14, 1, false, Math.PI, Math.PI).rotateX(Math.PI / 2).scale(.16, 1, 1).translate(-.47, .5, 0); const c = merge([C.done(), sp]), p = P.done(), set = (g, v) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, v, 0); return g; }; for (let i = 0; i < c.attributes.uv.count; i++) c.attributes.uv.setXY(i, 0, 3); return merge([c, set(p, 1)]); }
// The same book cut in two along its middle, for a book in the hand: under and over, each with its board, its half of the spine and its pages.
export function buildBoards() { return Object.fromEntries([['under', 0], ['over', 1]].map(([name, top]) => { const C = new Faces(), P = new Faces(); C.box(-.5, .5, top ? .91 : 0, top ? 1 : .09, -.5, .5, .012); P.box(-.46, .455, top ? .5 : .09, top ? .91 : .5, -.475, .475, 0);
  const sp = new THREE.CylinderGeometry(.5, .5, 1, 7, 1, true, Math.PI, Math.PI / 2).rotateX(Math.PI / 2).scale(.16, 1, 1).translate(-.47, .5, 0); { const y = sp.attributes.position; let m = 0; for (let i = 0; i < y.count; i++) m += y.getY(i) / y.count; if (m > .5 !== !!top) sp.rotateX(Math.PI).translate(0, 1, 0); }
  const c = merge([C.done(), sp]), p = P.done(), N = c.attributes.normal, U = c.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, 0, N.getY(i) * (top ? -1 : 1) > .5 && Math.abs(c.attributes.position.getX(i)) < .505 && Math.abs(c.attributes.position.getY(i) - (top ? .91 : .09)) < .01 ? 0 : 3); for (let i = 0; i < p.attributes.uv.count; i++) p.attributes.uv.setXY(i, 1, 0); return [name, merge([c, p])]; })); }
// The black book standing half open is made of two halves that turn on the spine (x = 0), and a fan of loose pages.
export function buildHalf() { const C = new Faces(), P = new Faces(), M = new Faces(); C.box(0, .3, -.014, 0, -.21, .21, .003); P.box(.006, .285, 0, .05, -.198, .198, .003); for (const [x, z] of [[.27, .18], [.27, -.18]]) M.box(x - .032, x + .032, -.018, .004, z - .032, z + .032, .003); M.box(.29, .306, -.012, .03, -.03, .03, .003); M.box(.02, .035, -.017, -.0135, -.2, .2, 0); for (const z of [-.12, .12]) M.box(.07, .235, -.0175, -.0135, z - .003, z + .003, 0); for (const x of [.07, .235]) M.box(x - .003, x + .003, -.0175, -.0135, -.12, .12, 0); const pages = P.done(), N = pages.attributes.normal, U = pages.attributes.uv; for (let i = 0; i < N.count; i++) if (N.getY(i) < .9) U.setXY(i, 9, 9); return { cover: C.done(), pages, metal: M.done() }; }
export function buildRope() { const y0 = .92, sag = .2, pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24 * 2 - 1; pts.push(new THREE.Vector3(t * (L.ARCH.hw - .03), y0 - sag * (1 - t * t), 0)); } const c = new THREE.CatmullRomCurve3(pts), g = [new THREE.TubeGeometry(c, 90, .021, 10)]; const m = []; for (const s of [-1, 1]) { m.push(at(new THREE.TorusGeometry(.035, .007, 8, 20), s * (L.ARCH.hw - .035), y0 + .01, 0), at(new THREE.CylinderGeometry(.045, .05, .016, 16).rotateZ(Math.PI / 2), s * (L.ARCH.hw - .006), y0 + .04, 0)); g.push(at(new THREE.SphereGeometry(.034, 12, 10), s * (L.ARCH.hw - .1), y0 - .035, 0)); } return { rope: merge(g), brass: merge(m) }; }
export function buildCards() { const F = new Faces(), B = new Faces(); let k = 0; const card = (x, z, s) => { const n = [-s, 0, 0], X = x - s * .046, w = .17, y0 = 1.62, y1 = 1.72, i = k++ % 16, u = i % 4 / 4, v = Math.floor(i / 4) / 4, uv = [u, v + .25, u + .25, v + .25, u + .25, v, u, v]; s > 0 ? F.quad([X, y0, z - w], [X, y0, z + w], [X, y1, z + w], [X, y1, z - w], n, uv) : F.quad([X, y0, z + w], [X, y0, z - w], [X, y1, z - w], [X, y1, z + w], n, uv); const f = X + s * .004; for (const [a, b, c, d] of [[-w - .012, w + .012, y0 - .012, y0], [-w - .012, w + .012, y1, y1 + .012], [-w - .012, -w, y0, y1], [w, w + .012, y0, y1]]) B.box(Math.min(f, f - s * .01), Math.max(f, f - s * .01), c, d, z + a, z + b, .002); };
  for (let i = 0; i < L.STACK.n; i++) for (const s of [-1, 1]) card(s * L.STACK.aisle, L.rangeZ(i), s); return { card: F.done(), brass: B.done() }; }
