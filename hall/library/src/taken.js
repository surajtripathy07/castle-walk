// Books a visitor can take down and open, and the one that now and then falls. Everything is in the room's own frame.
import * as THREE from 'three';
import * as L from './layout.js';
import { PAGE, draw } from './drawings.js';
import { leafVert, leafFrag, puffVert, puffFrag } from './shaders.js';

const S = .55, THICK = .7, BOOK = { w: .165, t: .128 * S * THICK, l: .231 }, HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0), UPY = new THREE.Vector3(0, 1, 0);
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, mid = (lo, hi, k) => { const n = Math.round((hi - lo) / L.BAY); return lo + (hi - lo) / n * (k + .5); };

// Upright on a shelf: spine (local -x) out along n, head (local -z) up. `at` is the foot of the spine.
const upright = (x, board, face, n, proud) => { const Z = new THREE.Vector3(0, -1, 0), X = new THREE.Vector3(...n).negate(), Y = new THREE.Vector3().crossVectors(Z, X), m = new THREE.Matrix4().makeBasis(X, Y, Z); return { p: new THREE.Vector3(...face(x, proud)).setY(L.BOARDS[board] + .014 + BOOK.l / 2), q: new THREE.Quaternion().setFromRotationMatrix(m), n: new THREE.Vector3(...n) }; };
const flat = (x, y, z, ry) => ({ p: new THREE.Vector3(x, y + .001, z), q: new THREE.Quaternion().setFromAxisAngle(UPY, ry), n: new THREE.Vector3(0, 1, 0) });
const inRange = (z, s, t) => (x, d) => [x, 0, z + s * (t / 2 + d)];
// Beside a lit lamp, on the shelf across from it, where its light falls.
function byLamp(row, side) { const { STACK } = L, q = L.ROWL[row * 8 + side * 4], [a, b] = STACK.banks[0], s = side ? 1 : -1, i = q.f > 0 ? row : row - 1, n = Math.round((b - a) / L.BAY); let k = Math.min(n - 1, Math.floor((Math.abs(q.x) - a) / (b - a) * n)); return { x: s * mid(a, b, k), face: inRange(L.rangeZ(i), q.f > 0 ? 1 : -1, STACK.t), n: [0, 0, q.f > 0 ? 1 : -1] }; }

const RED = [.62, .035, .02], rr = byLamp;
function places() {
  const { STACK, RS, TABLE, TABLE2, CASES } = L, f0 = inRange(L.rangeZ(0), 1, STACK.t), up = (o, k, d = .085) => upright(o.x, k, o.face, o.n, d), rs = (i, s, k) => ({ x: s * mid(RS.x0, RS.x1, k), face: inRange(L.rsZ(i), 1, RS.t), n: [0, 0, 1] }), c = CASES[0];
  const lit = [...Array(L.STACK.n).keys()].flatMap(r => [0, 1].map(s => [r, s])).filter(([r, s]) => r > 1 && L.ROWL[r * 8 + s * 4].on && Math.abs(L.ROWL[r * 8 + s * 4].x) < 7.5), pick = (z) => rr(...lit.reduce((m, q) => Math.abs(q[0] - z) < Math.abs(m[0] - z) ? q : m));
  return [
    { id: 'plant', c: [.035, .10, .045], at: upright(mid(...STACK.banks[0], 0), 3, f0, [0, 0, 1], .09), say: 'A herbal, and it is busy.' },
    { id: 'stars', c: [.028, .042, .12], at: flat(TABLE.x + .16, TABLE.h, TABLE.z + .28, 1.45), say: 'A chart of the winter sky.' },
    { id: 'potion', c: [.12, .05, .13], at: flat(TABLE2.x - .16, TABLE2.h, TABLE2.z - .28, -1.7), say: 'Remedies, small ones.' },
    { id: 'snail', c: [.17, .085, .036], at: upright(c.at, 3, (x, d) => [c.at - c.t - d, 0, mid(c.b, c.a, 4)], [-1, 0, 0], .09), say: 'Small beasts, in no hurry.' },
    { id: 'dragon', c: [.072, .025, .018], at: up(pick(6), 3), say: 'Dragons. This one is asleep.' },
    { id: 'blank', c: [.33, .205, .10], at: up(pick(15), 3), say: 'Nothing in it. And then something.' },
    { id: 'eye', c: [.03, .026, .024], at: up(rs(0, 1, 0), 3), say: 'You are not the only one looking.' },
    { id: 'shut', c: [.15, .042, .036], at: up(rs(2, -1, 0), 3), say: 'It will not open. Something inside is holding on.' },
  ].map(b => ({ ...b, tap: b.at.p.clone().addScaledVector(b.at.n, b.at.n.y ? BOOK.t / 2 : -.02).add(b.at.n.y ? new THREE.Vector3(BOOK.w / 2, 0, 0).applyQuaternion(b.at.q) : new THREE.Vector3()) }));
}

export function makeTaken({ room, add, inst, mat, G, M, surf, X, boards, cam, bookG, sound, say, sees, me, calm, r }) {
  const list = places(), hold = { value: 0 }, held = (q) => { q.uniforms = { ...q.uniforms, uHold: hold }; return q; }, HB = held(surf(5, X.wood_d, X.wood_n, { held: 1 })), SOLID = new THREE.Matrix4().makeScale(BOOK.w, BOOK.t, BOOK.l).premultiply(new THREE.Matrix4().makeTranslation(BOOK.w / 2, 0, 0));
  // A marker of thin silk: out of the foot of the pages, over the edge, then hanging with a little curl and a notched end.
  const strip = new THREE.PlaneGeometry(1, 1, 2, 14); { const p = strip.attributes.position, u = strip.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i) * 2, s = .5 - p.getY(i), q = s * s * (3 - 2 * s), wide = .0045 * (1 - .12 * Math.sin(s * 9)), turn = .55 * Math.sin(s * 4.4 + .3); p.setXYZ(i, .012 - .021 * Math.min(1, s * 3.4) + .003 * Math.sin(s * 7) + a * wide * Math.sin(turn), BOOK.t * (.5 - .44 * q) + a * wide * Math.cos(turn), BOOK.l / 2 - .012 + s * .108 - (s === 1 && a === 0 ? .008 : 0)); u.setXY(i, 0, 2); } strip.computeVertexNormals(); const ix = [...strip.index.array]; strip.setIndex([...ix, ...ix.reverse()]); }
  // The gap a book leaves: the same shape, thin and almost black, just proud of the painted shelf.
  const gapAt = (at) => at.n.y ? HIDDEN : new THREE.Matrix4().compose(at.gap, at.q, new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeScale(.004, BOOK.t, BOOK.l * 1.02));
  const N = list.length, one = [0, 0, 0, 0], books = inst(bookG, M.book, [...list, 0].map((b, i) => ({ m: HIDDEN, i: [...(b ? b.c : [.17, .035, .022]), b ? 20 + i : .1 * i] }))), ribbons = inst(strip, M.book, list.map((b, i) => ({ m: HIDDEN, i: [...RED, .1 * i] }))), gaps = inst(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), M.book, [...list, 0].map(() => ({ m: HIDDEN, i: [.0015, .001, .001, 0] })));
  { const u = gaps.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); } for (const o of [books, ribbons, gaps]) o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const pose = (at, d = 0) => new THREE.Matrix4().compose(at.p.clone().addScaledVector(at.n, d), at.q, new THREE.Vector3(1, 1, 1));
  const rest = (i) => { const m = pose(list[i].at); books.setMatrixAt(i, m.clone().multiply(SOLID)); ribbons.setMatrixAt(i, m); gaps.setMatrixAt(i, HIDDEN); }, touch = () => { for (const o of [books, ribbons, gaps]) o.instanceMatrix.needsUpdate = true; };
  for (const b of list) { const face = b.at.p.clone().addScaledVector(b.at.n, b.id === 'plant' || b.id === 'snail' ? -.087 : -.082); b.at.gap = face; } list.forEach((_, i) => rest(i));

  // The held book is two halves with a sheet on each that shares one picture.
  const grp = new THREE.Group(); grp.matrixAutoUpdate = false; room.add(grp); const rib = inst(strip, HB, [{ m: new THREE.Matrix4(), i: [...RED, 0] }], undefined, grp);
  const strap = (z) => new THREE.BoxGeometry(BOOK.w + .008, BOOK.t + .007, .016).translate(BOOK.w / 2 + .001, BOOK.t / 2, z), straps = inst(strap(0), HB, [-.062, .062].map(z => ({ m: new THREE.Matrix4().makeTranslation(0, 0, z), i: [.16, .085, .04, .5] })), undefined, grp), clasps = inst(new THREE.BoxGeometry(.03, .006, .024).translate(BOOK.w - .022, BOOK.t + .005, 0), HB, [-.062, .062].map(z => ({ m: new THREE.Matrix4().makeTranslation(0, 0, z), i: [.62, .40, .13, .1] })), undefined, grp);
  for (const o of [straps, clasps]) { const u = o.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0, 0); }
  const cv = document.createElement('canvas'); cv.width = PAGE.w; cv.height = PAGE.h; const g2 = cv.getContext('2d'), pic = new THREE.CanvasTexture(cv); pic.flipY = false; pic.generateMipmaps = false; pic.minFilter = THREE.LinearFilter; draw(g2, 'stars', 0);
  const glow = { value: 0 }, leafM = mat(leafVert, leafFrag, {}, {}, { uPic: { value: pic }, uGlow: glow, uHold: hold }), sheet = (s) => { const p = [], u = [], ix = [], n = 14; for (let i = 0; i <= n; i++) for (const z of [-1, 1]) { const x = -.0075 + .2945 * i / n; p.push(x, .0525 + .02 * Math.sin(Math.min(1, Math.max(0, x) / .16) * Math.PI) * (x < .16 ? 1 : 0) - .012 * smooth(.03, 0, x), z * .2); u.push(.5 + s * .5 * i / n, (z + 1) / 2); } for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); return g; };
  // Each half keeps the shut book's own shape and tooling, so nothing changes at the moment it starts to open.
  const HINGE = .09 * BOOK.t, wings = [1, -1].map(s => { const w = new THREE.Group(), g = sheet(s), p = g.attributes.position; w.matrixAutoUpdate = false; grp.add(w); for (let i = 0; i < p.count; i++) { const y = (p.getY(i) + .014) * S * THICK; p.setXYZ(i, p.getX(i) * S, s > 0 ? y : BOOK.t - y, p.getZ(i) * S); } if (s < 0) g.setIndex([...g.index.array].reverse()); return { w, cover: inst(s > 0 ? boards.under : boards.over, HB, [{ m: SOLID, i: [0, 0, 0, .3] }], undefined, w), leaf: add(g, leafM, null, w) }; });
  const puffU = { uAge: { value: 9 }, uAt: { value: new THREE.Vector3() } }, pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(120), 3)); pg.setAttribute('aR', new THREE.BufferAttribute(Float32Array.from({ length: 120 }, r), 3));
  const puff = new THREE.Points(pg, mat(puffVert, puffFrag, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }, {}, puffU)); puff.frustumCulled = false; puff.renderOrder = 6; room.add(puff);

  // st: going out and home again. k is how far the book has come, o how far it is open.
  const st = { i: -1, want: 0, k: 0, o: 0, t: 0, last: -1, x: 0, z: 0, snaps: 0 }, A = new THREE.Matrix4(), P = new THREE.Vector3(), Qh = new THREE.Quaternion(), tip = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 1.45), ONE = new THREE.Vector3(1, 1, 1);
  const show = (on) => { grp.visible = on; }; show(false); puff.visible = false;
  function take(i) { if (st.i >= 0) return back(); const b = list[i]; Object.assign(st, { i, want: 1, k: 0, o: 0, t: 0, last: -1, x: me.x, z: me.z, snaps: 0 }); for (const { cover: m } of wings) { m.geometry.attributes.aI.setXYZW(0, ...b.c, 20 + i); m.geometry.attributes.aI.needsUpdate = true; } if (b.id !== 'shut') draw(g2, b.id, 0); pic.needsUpdate = true; books.setMatrixAt(i, HIDDEN); ribbons.setMatrixAt(i, HIDDEN); gaps.setMatrixAt(i, gapAt(b.at)); touch(); sound.page(); return true; }
  function back(now) { if (st.i < 0) return false; if (st.want && !now) sound.page(); st.want = 0; if (now) { rest(st.i); touch(); st.i = -1; st.k = st.o = hold.value = 0; show(false); } return true; }
  function handStep(dt) {
    if (st.i < 0) return; const b = list[st.i], no = b.id === 'shut'; st.t += dt;
    if (st.want && Math.hypot(me.x - st.x, me.z - st.z) > .8) back();
    st.k = Math.max(0, Math.min(1, st.k + (st.want ? 1 : st.o > .05 ? 0 : -1) * dt / 1.15)); const ready = st.k > .86 && st.want;
    if (no) { if (ready) { const c = st.t - 1.1; st.o = .1 * Math.max(0, Math.sin(c * 4.2)) ** 2 * (c < 2.4 ? 1 : 0); if (Math.floor(c * 4.2 / Math.PI) > st.snaps && c < 2.6) { st.snaps++; sound.thud(.4); if (st.snaps === 1) say(b.say, 4.5); } if (c > 4.2) back(); } else st.o = Math.max(0, st.o - dt * 3); }
    else { const was = st.o; st.o = Math.max(0, Math.min(1, st.o + (ready ? 1.5 : st.want ? 0 : -3) * dt)); if (was <= .1 && st.o > .1 && st.want) { sound.page(); say(b.say, 4.5); } }
    if (st.k <= 0 && !st.want) { sound.thud(.35); return back(true); }
    // The drawing runs a little slower than the room: a new picture every 60 ms is enough and keeps the phone free.
    if (!no && st.o > .02) { const t = Math.max(0, st.t - 1.3), tick = calm ? 0 : Math.floor(t / .06); if (tick !== st.last) { st.last = tick; draw(g2, b.id, calm ? 15 : t); pic.needsUpdate = true; } }
    const o = smooth(0, 1, st.o), out = smooth(0, .3, st.k), k = smooth(.18, 1, st.k), th = Math.tan(cam.fov * Math.PI / 360), D = Math.max(.33 / (.93 * 2 * th * cam.aspect), .231 / (.62 * 2 * th)), bob = calm ? 0 : .002 * Math.sin(st.t * 1.3);
    P.set(-BOOK.w / 2 * (1 - o), .06 * D + bob, -D).applyQuaternion(cam.quaternion).add(cam.position); Qh.copy(cam.quaternion).multiply(tip); if (no && st.o > .004) P.x += .0025 * Math.sin(st.t * 70);
    const from = b.at.p.clone().addScaledVector(b.at.n, (b.at.n.y ? .12 : .2) * out); from.lerp(P, k); grp.matrix.compose(from, b.at.q.clone().slerp(Qh, k), ONE); hold.value = smooth(.2, .75, st.k); glow.value = 1.05 * smooth(.15, .9, st.o);
    rib.visible = true; straps.visible = clasps.visible = no; for (const { leaf } of wings) leaf.visible = st.o > .001; show(true);
    // Half 1 turns over the spine: on top when shut, spread to the left when open.
    const lay = no ? Math.PI * st.o : (Math.PI - .09) * o; wings[0].w.matrix.makeTranslation(0, HINGE, 0).multiply(A.makeRotationZ(.09 * o)).multiply(A.makeTranslation(0, -HINGE, 0)); wings[1].w.matrix.makeTranslation(0, mix(BOOK.t - HINGE, HINGE, no ? 0 : o), 0).multiply(A.makeRotationZ(lay)).multiply(A.makeTranslation(0, HINGE - BOOK.t, 0));
  }

  const TOME = new THREE.Matrix4().makeScale(1.25, 1.5, 1.25).multiply(SOLID);
  // The sign that a book can be taken: with someone near, it shifts on its shelf now and then.
  const stir = { i: -1, t: 0, wait: 3 };
  function stirStep(dt) { if (calm) return; if (stir.i < 0) { if ((stir.wait -= dt) > 0) return; stir.wait = 4 + r() * 4; const near = list.map((b, i) => [Math.hypot(b.tap.x - me.x, b.tap.z - me.z), i]).filter(([d, i]) => d < 5.5 && i !== st.i); if (!near.length) return; stir.i = near[Math.floor(r() * near.length)][1]; stir.t = 0; return; }
    const i = stir.i, b = list[i]; stir.t += dt; const u = stir.t / 1.1; if (i === st.i || u >= 1) { stir.i = -1; if (i !== st.i) { rest(i); touch(); } return; } const e = Math.sin(u * Math.PI), m = pose(b.at, b.at.n.y ? .006 * e * Math.abs(Math.sin(u * 14)) : .022 * e).multiply(A.makeRotationY(.05 * e * Math.sin(u * 20))); books.setMatrixAt(i, m.clone().multiply(SOLID)); ribbons.setMatrixAt(i, m); touch(); }

  // The falling book. It never lands within a step of the visitor, is not solid, and goes home when anyone comes near.
  const F = { t: -1, wait: 30 + r() * 30, at: null, land: null, lay: 0, lie: 6, away: 0 };
  // Of a few places it could fall from, the one nearest a lamp: a book that drops in the dark is only a noise.
  const LIT = [...L.ROWL.filter(q => q.on).map(q => [q.x, q.z]), [L.TABLE.x, L.TABLE.z], [L.TABLE2.x, L.TABLE2.z], [0, L.rsZ(1)]];
  function spot() { const s = L.STACK, th = Math.tan(cam.fov * Math.PI / 360) * cam.aspect * .9, fx = -Math.sin(me.yaw), fz = -Math.cos(me.yaw); const back_ = me.z < L.BACK, zs = [...Array(back_ ? L.RS.n : s.n).keys()].map(i => back_ ? L.rsZ(i) : L.rangeZ(i)).filter(z => Math.abs(z - me.z) < 11), banks = back_ ? [[L.RS.x0, L.RS.x1]] : s.banks; let best = null, bd = 1e9, found = 0; if (!zs.length) return null; for (let n = 0; n < 2500 && found < 9; n++) { const x = me.x + (r() - .5) * 20, z = zs[Math.floor(r() * zs.length)], sd = r() < .5 ? -1 : 1, bank = banks.find(q => Math.abs(x) > q[0] && Math.abs(x) < q[1]); if (!bank) continue; const bay = (Math.abs(x) - bank[0]) / (bank[1] - bank[0]) * Math.round((bank[1] - bank[0]) / L.BAY) % 1; if (bay < .1 || bay > .9) continue;
      const b = 3 + Math.floor(r() * 3), t = back_ ? L.RS.t : s.t, zf = z + sd * t / 2, dx = x - me.x, dz = zf + sd * .4 - me.z, d = Math.hypot(dx, dz), c = (dx * fx + dz * fz) / d; if (d < 2.8 || d > 10.5 || c < 1 / Math.hypot(1, th) || (Math.abs(x - L.DESK.x) < 2 && Math.abs(zf - L.DESK.z) < 3)) continue;
      const at = upright(x, b, inRange(z, sd, t), [0, 0, sd], -.02), eye_ = cam.position, seen = (v) => { const q = v.clone().sub(eye_), l = q.length(); return sees(eye_, q.divideScalar(l), l - .12); }; if (!seen(at.p.clone().addScaledVector(at.n, .2)) || !seen(new THREE.Vector3(x, .15, zf + sd * .36))) continue; at.gap = at.p.clone().addScaledVector(at.n, .023); found++; const lamp = Math.min(...LIT.map(q => Math.hypot(q[0] - x, q[1] - zf - sd * .5))) + d * .8; if (lamp < bd) bd = lamp, best = at; } return best; }
  function drop() { const at = spot(); if (!at) return false; F.at = at; F.t = 0; F.said = 0; F.lay = (r() - .5) * 1.6; F.lie = 6 + r() * 3; F.land = at.p.clone().addScaledVector(at.n, .34).setY(.004); const c = [[.30, .05, .03], [.34, .20, .09], [.07, .17, .08], [.07, .10, .24]][Math.floor(r() * 4)]; books.geometry.attributes.aI.setXYZ(N, ...c); books.geometry.attributes.aI.needsUpdate = true; return true; }
  function put(m) { books.setMatrixAt(N, m || HIDDEN); gaps.setMatrixAt(N, m && F.t > .4 ? gapAt(F.at) : HIDDEN); touch(); }
  function fallStep(dt) {
    puffU.uAge.value += dt; puff.visible = puffU.uAge.value < 4;
    if (F.t < 0) { if (calm || st.i >= 0) return; if ((F.wait -= dt) < 0) F.wait = drop() ? 150 + r() * 170 : 2; return; }
    const a = F.at, h = a.p.y, tf = Math.sqrt(2 * h / 9.8), T1 = 2.4, T2 = T1 + tf, T3 = T2 + F.lie, T4 = T3 + 2.6, was = F.t; F.t += dt; if (F.t > T2 + .6 && F.t < T3 && Math.hypot(F.land.x - me.x, F.land.z - me.z) < 1.1) F.t = T3;
    const lieQ = new THREE.Quaternion().setFromAxisAngle(UPY, F.lay + (a.n.z > 0 ? 0 : Math.PI)), m = new THREE.Matrix4(), t = F.t; if (was < .3 && t >= .3) sound.creak();
    if (t < T1) { const e = smooth(0, T1, t), d = .19 * e * e + .006 * Math.sin(t * 19) * e; m.compose(a.p.clone().addScaledVector(a.n, d), a.q, ONE); }
    else if (t < T2) { const u = (t - T1) / tf; m.compose(a.p.clone().addScaledVector(a.n, mix(.19, .34, u)).setY(mix(h, F.land.y, u * u)), a.q.clone().slerp(lieQ, smooth(.05, 1, u)), ONE); }
    else if (t < T3) { const u = t - T2, bo = .05 * Math.max(0, Math.sin(u * 15)) * (u < .21 ? 1 : 0); m.compose(F.land.clone().setY(F.land.y + bo), lieQ, ONE); }
    else { const u = (t - T3) / (T4 - T3), w = smooth(0, .75, u), q = smooth(.75, 1, u); m.compose(new THREE.Vector3(mix(F.land.x, a.p.x, w), mix(F.land.y, h, w), a.p.z + a.n.z * mix(mix(.34, .22, w), -.02, q)), lieQ.clone().slerp(a.q, smooth(.1, .7, u)), ONE); }
    if (was < T2 && t >= T2) { puffU.uAge.value = 0; puffU.uAt.value.copy(F.land); sound.thud(Math.min(1, 2.2 / Math.hypot(F.land.x - me.x, F.land.z - me.z))); }
    if (t >= T4) { F.t = -1; put(null); if (F.t < 0) sound.page(); } else put(m.multiply(TOME)); }

  // How many of the takeable books can be found somewhere, on a shelf or in the hand.
  const count = () => { const m = new THREE.Matrix4(); let n = st.i >= 0 && grp.visible ? 1 : 0; for (let i = 0; i < N; i++) { books.getMatrixAt(i, m); if (m.determinant() > 0) n++; } return n; };
  return { list, st, F, take, back, drop, count, step(dt) { handStep(dt); stirStep(dt); fallStep(dt); }, warm(on) { show(on); straps.visible = clasps.visible = true; puff.visible = on; for (const { w } of wings) w.visible = true; }, hide(on) { grp.visible = !on && st.i >= 0; } };
}
