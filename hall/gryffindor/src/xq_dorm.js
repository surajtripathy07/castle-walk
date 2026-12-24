// Christmas morning in the dormitories: what lies at the foot of each bed, and the two parcels that open.
import * as THREE from 'three';
export const SNOWY = { rain: 0, snow: 1, sky: 95, skyCol: [.27, .36, .56] };
const ease = (t) => t * t * (3 - 2 * t), clamp = (t) => Math.min(1, Math.max(0, t)), fold = (t) => Math.abs(t - Math.floor(t) - .5) - .25;
// The paper falling open: each side is a strip hinged at the bottom edge and again at the top one.
function opening(w, h, d, mat, seed) {
  const g = new THREE.Group(), sides = [[w, d, 0], [w, d, Math.PI], [d, w, Math.PI / 2], [d, w, -Math.PI / 2]].map(([wide, deep, ry], k) => {
    const n = 12, m = 14, len = h + Math.min(deep / 2, .16), geo = new THREE.PlaneGeometry(1, 1, n, m), uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, 4 + (uv.getX(i) - .5) * wide + seed + k * .31, uv.getY(i) * len);
    const o = new THREE.Mesh(geo, mat); o.rotation.y = ry; o.frustumCulled = false; g.add(o);
    return (t) => { const p = geo.attributes.position, a1 = Math.PI / 2 * (1 - ease(clamp(t * 1.5 - .35 - k * .08))) + .07, a2 = Math.PI / 2 * (1 - ease(clamp(t * 1.9 - k * .1))) - .22 * ease(clamp(t));
      for (let i = 0; i < p.count; i++) { const u = (i % (n + 1)) / n - .5, s = Math.floor(i / (n + 1)) / m * len, r = .009 * (fold(u * wide * 9 + s * 5 + k * .3) + fold(u * wide * 4 - s * 13 + k * .7) + .5 * fold(u * wide * 21 + s * 17)) * Math.min(1, t * 3), b = Math.max(0, s - h), q = s - b; let z = deep / 2 + Math.cos(a1) * q, y = Math.sin(a1) * q; const A = a1 + a2; z += Math.cos(A) * b; y += Math.sin(A) * b; p.setXYZ(i, u * wide, Math.max(.0015, y + r), z + r); }
      p.needsUpdate = true; geo.computeVertexNormals(); }; });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, .001, 0), mat), bu = base.geometry.attributes.uv; for (let i = 0; i < bu.count; i++) bu.setXY(i, 4 + (bu.getX(i) - .5) * w, bu.getY(i) * d); base.frustumCulled = false; g.add(base);
  g.visible = false; return { g, set: (t) => sides.forEach(f => f(t)) };
}
export async function dress({ LOOK, WHO, HX, geo, add, surf, X, P, L, reduced }) {
  const gift = surf(20, X.rock_d, X.rock_n, { USE_UV: 1 }), by = (l) => Object.fromEntries(L.BEDS.map((b, i) => [b.who, (l[i].m || l[i]).elements])), q = { bed: by(P.beds), trunk: by(P.trunks) };
  if (WHO !== 'boys') {
    const g = await geo('buildXGirls', { ...q, basket: P.basket?.elements }), cat = g.cat && add(g.cat, gift); let clock = 0; add(g.pile, gift); await HX.turn('presents'); let say = () => { };
    const LINES = { hermione: 'Books. Every parcel but the soft one is the shape of a book.', lavender: 'Four boxes, and a ribbon saved from each of last year\'s.', parvati: 'Two for herself and one put aside for her sister in Ravenclaw.', cat: 'Crookshanks, asleep with tinsel round his neck. He is purring, and would rather nobody knew.' };
    return { taps(TAPS, tell) { say = tell; for (let i = TAPS.length; i--;) if (TAPS[i][4] === 'trunk') TAPS.splice(i, 1); for (const w in q.trunk) { const p = new THREE.Vector3(0, .6, .02).applyMatrix4(new THREE.Matrix4().fromArray(q.trunk[w])); TAPS.push([p.x, p.y, p.z, .36, 'x:' + w]); } }, answer(what) { if (what === 'cat') what = 'x:cat'; if (!what.startsWith('x:')) return false; say(LINES[what.slice(2)]); return true; }, step(dt) { if (!cat || reduced) return; clock += dt; const k = .06 * (.5 - .5 * Math.cos(clock * 1.795)); cat.scale.y = 1 + k; cat.position.y = -.05 * k; } };
  }
  add((await geo('buildXBoys', q)).pile, gift); await HX.turn('presents');
  const m4 = (e) => new THREE.Matrix4().fromArray(e), pos = (x, y, z, ry = 0, rx = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z);
  const open = async (w, h, d, seed, mtx) => { const g = await geo('buildXOpen', w, h, d, seed), wrap = add(g.wrap, gift, mtx), string = add(g.string, gift, mtx), paper = opening(w, h, d, gift, seed % 3), root = new THREE.Group(); root.matrixAutoUpdate = false; root.matrix.copy(mtx); root.add(paper.g); wrap.parent.add(root); return { wrap, string, paper, root, mtx, h, t: -1, on: false }; };
  const fp = await open(.36, .07, .11, 31, m4(q.trunk.harry).multiply(pos(-.2, .537, .13, .1))), flute = add(await geo('buildXFlute'), gift, new THREE.Matrix4(), fp.root); flute.visible = false; flute.matrix.makeTranslation(0, .006, 0);
  const bp = await open(.14, .12, 1.42, 32, m4(q.bed.harry).multiply(pos(-.3, .632, 1.5, .03, -.045))), stick = add(await geo('buildXBroom'), gift, new THREE.Matrix4()); stick.visible = false;
  const rest = bp.mtx.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0, .06, .1)), hang = m4(q.bed.harry).multiply(pos(.05, 1.06, 2.5, Math.PI)), A = new THREE.Vector3(), B = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), S = new THREE.Vector3(), W = new THREE.Vector3(); rest.decompose(A, qa, S); hang.decompose(B, qb, S); let clock = 0;
  const at = (m, x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(m), room = (p) => { try { window.XSOUND?.flute?.(['boys', p.x, p.y, p.z]); } catch { } };
  const start = (o) => { o.on = true; o.t = 0; o.wrap.visible = false; o.paper.g.visible = true; o.paper.set(0); };
  const tick = (o, dt, dur) => { if (!o.on || o.t >= 1) return false; o.t = Math.min(1, o.t + dt / dur); o.paper.set(o.t); const k = clamp(o.t * 4); o.string.matrix.copy(o.mtx).multiply(new THREE.Matrix4().makeScale(1 + k * .5, 1 - k * .97, 1 + k * .5)); o.string.visible = k < 1; return true; };
  let say = () => { }, sung = false; const fluteAt = at(fp.mtx, 0, .03, 0), long = at(bp.mtx, 0, .1, .3);
  const WHOSE = { ron: "Ron's: a maroon jumper, maroon again, and a tin of mince pies. The orange hat has not been off for long.", dean: "Dean's pile, not touched yet.", seamus: "Seamus's pile. He is saving it, or he is still asleep.", neville: "Neville's: one very square parcel, tied the way his gran ties things, and something with roots." };
  return {
    taps(TAPS, tell) { say = tell; for (let i = TAPS.length; i--;) if (TAPS[i][4] === 'trunk') TAPS.splice(i, 1);
      const put = (p, r, what) => TAPS.push([p.x, p.y, p.z, r, what]); put(fluteAt, .2, 'x:flute'); put(long, .22, 'x:long'); put(at(m4(q.trunk.harry), 0, .5, .05), .46, 'x:harry'); put(B, .5, 'x:long'); put(at(m4(q.bed.harry), .16, .66, 2.12), .17, 'x:socks'); put(at(m4(q.trunk.harry), -.2, .66, -.12), .15, 'x:frogs'); put(at(m4(q.bed.harry), .12, .72, 1.75), .24, 'x:jumper');
      for (const w in WHOSE) put(at(m4(q.trunk[w]), 0, .6, .05), .36, 'x:' + w); },
    answer(what) {
      if (!what.startsWith('x:')) return false; const k = what.slice(2);
      if (k === 'flute') { if (!fp.on) { start(fp); flute.visible = true; say('Thick brown paper and far too much string: from Hagrid. Inside is a flute he whittled himself.', 7); } else { room(fluteAt); say('It sounds a little like an owl.'); } }
      else if (k === 'long') { if (!bp.on) { start(bp); stick.visible = true; say('No card, no name. Out of the paper comes a racing broom, and it hangs in the air by itself, waiting.', 7); } else say('A Firebolt. It has stopped at just the height for getting on.'); }
      else say({ harry: 'The rest of Harry\'s pile, still done up.', socks: 'A sock with broomsticks on, and a sock with Snitches. Dobby knitted them, and does not hold with pairs.', frogs: 'Chocolate Frogs, a big box, from Hermione.', jumper: "Harry's jumper, emerald green, knitted by Mrs Weasley.", ...WHOSE }[k]);
      return true;
    },
    step(dt) {
      const day = HX.light?.()?.day || 0; LOOK.sky = SNOWY.sky + (45 - SNOWY.sky) * day; // by day the join multiplies this by 4.5, enough to show the light map's grain on the floor
      clock += dt; if (tick(fp, dt, 1.5) && fp.t > .75 && !sung) { sung = true; room(fluteAt); } tick(bp, dt, 1.9);
      if (bp.on) { const k = ease(clamp((clock - (bp.t0 ??= clock) - .7) / 2.6)), calm = reduced ? 0 : 1; W.lerpVectors(A, B, k); W.y += Math.sin(k * Math.PI) * .22 + calm * k * .012 * Math.sin(clock * 1.7); qa.normalize(); const Q = qa.clone().slerp(qb, k); Q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), calm * k * .03 * Math.sin(clock * 1.1))); stick.matrix.compose(W, Q, S.set(1, 1, 1)); }
    },
  };
}
