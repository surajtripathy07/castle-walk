// The castle's ghosts. Each keeps to a stretch of corridor of its own and drifts along it, now and then straying sideways
// through a wall; in the morning some of them, and at dusk all of them, go down to the Great Hall and drift over the tables.
// They are pale, cool and see-through, brightest at night and faint by day. Nothing here can touch the visitor or stand in the visitor's way:
// a ghost close to a door, or too close to the visitor, fades out rather than be between the visitor and where the visitor is going.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { XMAS } from './season.js'; import { witch, merry, WITCH, passer, prankster, tinsel, limb, rascal, GAUDY } from './xu_ghosts.js';

// every part is the same kind of geometry, so the merge accepts them: indexed, positions and normals, and how dark it is
function part(g, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], dim = 0, m = null } = {}) {
  if (g.attributes.uv) g.deleteAttribute('uv'); g.scale(...scale); g.rotateX(rot[0]); g.rotateZ(rot[2]); g.rotateY(rot[1]); g.translate(...at); if (m) g.applyMatrix4(m); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.setAttribute('dim', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(dim), 1)); return g; }
const P = new THREE.Vector3(), gs = (x, y, s) => Math.exp(-(x * x + y * y) / (s * s));
// moves every corner and takes the normals again, so a fold or a brow catches the light
const warp = (g, f) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { P.fromBufferAttribute(a, i); f(P, i); a.setXYZ(i, P.x, P.y, P.z); } g.computeVertexNormals(); return g; };
// a lathe whose seam is at the back, through a smooth curve with rows enough to fold
const turned = (pts, rows, seg, a0 = Math.PI, al = Math.PI * 2) => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(rows).map(p => new THREE.Vector2(Math.max(0, p.x), p.y)), seg, a0, al);
// cloth falling from the shoulders: folds that deepen and widen towards the hem, and a hem that is not level
const robe = (pts, { folds = 9, deep = .035, seed = 0, ...o } = {}) => { const top = pts.at(-1)[1];
  return part(warp(turned(pts, 46, 64), (p) => { const r = Math.hypot(p.x, p.z); if (r < 1e-3) return; const a = Math.atan2(p.x, p.z), lo = Math.pow(Math.max(0, 1 - p.y / top), 1.4), w = Math.sin(a * folds + seed + 1.3 * Math.sin(a * 2 + seed)) + .4 * Math.sin(a * folds * 2.1 + 3 * seed), k = 1 + (deep * lo + .004) * w / Math.max(r, .06); p.x *= k; p.z *= k; p.y += .05 * Math.sin(a * 3 + seed) * Math.max(0, 1 - p.y / .12); }), o); };
// a face of our own: brow, eye hollows, a nose, cheekbones and chin; a moustache or beard where asked
const head = ({ r = .1, long = 1.16, tache = 0, beard = 0, point = 0, m, at = [0, 0, 0], dim = 0 }) => { const sh = []; const g = part(warp(new THREE.SphereGeometry(1, 34, 26), (p, i) => { const { x, y, z } = p, f = Math.max(0, z) ** 1.5, ax = Math.abs(x);
    /* the eyes are soft hollows where the light is thin, and the face fades toward its edges */ sh[i] = Math.min(.6, .75 * gs(ax - .32, (y - .06) * 1.2, .19) * f + .35 * Math.max(0, ax - .45) * Math.max(0, z)) - .55 * f * Math.max(0, 1 - ax / .55) * Math.max(0, 1 - Math.abs(y + .1) / .75) - (beard ? .35 * Math.max(0, Math.min(1, (-y - .35) * 4)) * Math.max(0, z) : 0); let d = .2 * gs(x / .55, (y + .06) / 1.1, .2) * f - .12 * gs(ax - .34, y - .1, .14) * f + .07 * Math.exp(-(((y - .27) / .07) ** 2)) * Math.max(0, 1 - ax / .6) * f + .06 * gs(x, (y + .66) / 1.3, .16) * f - .05 * gs(ax - .52, y + .22, .17) * f + .05 * gs(ax - .98, y, .18);
  if (tache) d += tache * gs((ax - .16) / 1.5, y + .34, .07) * f; if (beard) d += beard * Math.max(0, -y - .32) * (1 + .3 * Math.sin(x * 30 + y * 9)) * Math.max(0, z + .3); p.multiplyScalar(1 + d); p.y *= long; if (point && y < -.4 && z > -.2) p.y -= point * (-y - .4) * Math.max(0, 1 - ax * 1.6); }), { scale: [r, r, r], at, m, dim }); g.attributes.dim.array.set(sh.map(v => Math.max(-.6, v + dim))); return g; };
// a sleeve from the shoulder widening to the wrist, folded, and a hand coming out of it
const sleeve = (sh, wr, r0, r1, { hand = true, m, dim = 0 } = {}) => { const d = new THREE.Vector3(...wr).sub(new THREE.Vector3(...sh)), l = d.length(), g = warp(new THREE.CylinderGeometry(r0, r1, l, 20, 6, true), (p) => { const t = .5 - p.y / l, a = Math.atan2(p.x, p.z), k = 1 + .14 * t * Math.sin(a * 5 + 1); p.x *= k; p.z *= k; p.y -= .03 * t * t * Math.max(0, -p.z / r1); }), o = new THREE.Matrix4().lookAt(new THREE.Vector3(), d.clone().normalize(), new THREE.Vector3(0, 1, 0));
  g.rotateX(Math.PI / 2); g.applyMatrix4(o); g.translate(...new THREE.Vector3(...sh).addScaledVector(d, .5).toArray()); const out = [part(g, { m, dim })];
  if (hand) { const h = new THREE.Vector3(...wr).addScaledVector(d, .06 / l), hg = new THREE.SphereGeometry(1, 12, 9); hg.scale(.032, .028, .075); hg.applyMatrix4(o); out.push(part(hg, { at: h.toArray(), m }), part(new THREE.SphereGeometry(.016, 8, 6), { at: h.clone().add(new THREE.Vector3(0, .022, 0)).toArray(), m })); } return out; };
// big links hung from a to b, sagging, lying on the body (its radius at each height given by `around`); each link turned along the chain
const chain = (a, b, sag, n, around) => { const Y = new THREE.Vector3(0, 1, 0), at = (t) => { const p = a.map((v, k) => v + (b[k] - v) * t); p[1] -= sag * 4 * t * (1 - t); const R = around(p[1]) + .045; p[2] = Math.sqrt(Math.max(.0004, R * R - p[0] * p[0])); return new THREE.Vector3(...p); };
  return Array.from({ length: n }, (_, i) => { const t = (i + .5) / n, p = at(t), d = at(t + .01).sub(at(t - .01)).normalize(), g = new THREE.TorusGeometry(.05, .014, 6, 14); g.scale(1, 1.55, 1); g.rotateY((i % 2) * Math.PI / 2 + .3); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d)); g.translate(p.x, p.y, p.z); return part(g); }); };
// turn about a point: the parts of a head that leans as a whole
const about = (pivot, rx, rz) => new THREE.Matrix4().makeTranslation(...pivot).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))).multiply(new THREE.Matrix4().makeTranslation(...pivot.map(v => -v)));

// Five figures of our own making, about 1.75 m tall. The hem is at y = 0 and frays away in the shader.
const FIGURES = {
  // a courtier: a short doublet over puffed breeches and hose, a deep pleated ruff, and a plumed hat on a head that hangs far over on its hinge
  nick: () => { const m = about([.07, 1.47, 0], .05, -.95);
    return [robe([[.26, .7], [.31, .78], [.22, .86], [.19, 1.0], [.21, 1.2], [.23, 1.36], [.12, 1.44], [0, 1.46]], { folds: 7, deep: .012, seed: 1 }),
      ...[-1, 1].flatMap(s => [part(new THREE.SphereGeometry(.13, 16, 12), { at: [s * .1, .66, 0], scale: [1, .8, 1.05] }), part(new THREE.CylinderGeometry(.06, .045, .62, 12, 1), { at: [s * .09, .3, 0] })]),
      part(warp(new THREE.TorusGeometry(.15, .055, 10, 96), (p) => { const a = Math.atan2(p.y, p.x), c = new THREE.Vector3(Math.cos(a) * .15, Math.sin(a) * .15, 0), v = p.clone().sub(c).multiplyScalar(.7 + .55 * Math.abs(Math.sin(a * 22))); p.copy(c.add(v)); }), { rot: [Math.PI / 2, 0, 0], at: [0, 1.46, 0] }),
      head({ r: .112, at: [0, 1.61, .01], tache: .6, beard: .35, point: .5, m }),
      part(new THREE.CylinderGeometry(.19, .19, .015, 28), { at: [0, 1.7, .01], rot: [-.15, 0, 0], m }), part(warp(new THREE.CylinderGeometry(.085, .1, .1, 20), (p) => { p.x *= 1 + .1 * p.y; }), { at: [0, 1.75, .01], rot: [-.15, 0, 0], m }),
      part(warp(new THREE.SphereGeometry(1, 12, 8), (p) => { p.x += .6 * p.y * p.y; }), { scale: [.03, .16, .02], at: [-.08, 1.86, -.06], rot: [.5, 0, .7], m }),
      ...sleeve([-.23, 1.36, 0], [-.21, .96, .1], .07, .085), ...sleeve([.23, 1.36, 0], [.2, .98, .1], .07, .085)]; },
  // round and kind in a monk's habit: wide sleeves meeting over the belly, a rope at the waist, the hood fallen back, a ring of hair round a bare crown
  friar: () => [robe([[.44, 0], [.47, .3], [.49, .62], [.46, .92], [.42, 1.12], [.36, 1.24], [.24, 1.31], [.12, 1.35], [.09, 1.41], [0, 1.43]], { folds: 8, deep: .045, seed: 2 }),
    part(new THREE.TorusGeometry(.46, .022, 6, 40), { at: [0, .86, 0], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.02] }), part(new THREE.CylinderGeometry(.016, .012, .5, 6), { at: [.14, .6, .44], rot: [.1, 0, -.05] }),
    part(warp(new THREE.TorusGeometry(.15, .07, 12, 26, Math.PI * 1.25), (p) => { p.y -= .12 * Math.max(0, -p.z) + .04 * Math.sin(Math.atan2(p.y, p.x) * 5); }), { rot: [-Math.PI / 2, 0, -Math.PI * .125], at: [0, 1.36, -.03], dim: .25 }),
    head({ r: .128, long: 1.08, at: [0, 1.54, .04] }), part(new THREE.TorusGeometry(.1, .03, 8, 24), { at: [0, 1.59, .03], rot: [Math.PI / 2 + .15, 0, 0] }),
    ...sleeve([-.33, 1.24, 0], [-.07, .98, .41], .1, .15, { hand: false }), ...sleeve([.33, 1.24, 0], [.07, .98, .41], .1, .15, { hand: false })],
  // tall and slender in a long gown with hanging sleeves, hair falling down her back to the waist, head a little bowed, hands folded
  lady: () => { const m = about([0, 1.47, 0], .22, 0);
    return [robe([[.52, 0], [.4, .3], [.28, .7], [.18, 1.02], [.17, 1.18], [.2, 1.36], [.16, 1.44], [.06, 1.5], [0, 1.51]], { folds: 11, deep: .04, seed: 3 }),
      head({ r: .106, long: 1.2, at: [0, 1.63, .02], m }),
      part(warp(turned([[.06, 1.75], [.105, 1.7], [.12, 1.6], [.15, 1.4], [.16, 1.2], [.12, 1.02], [.04, .95]], 30, 30, Math.PI / 2 + .15, Math.PI - .3), (p) => { const a = Math.atan2(p.x, p.z), k = 1 + .05 * Math.sin(a * 34) * Math.min(1, (1.7 - p.y) * 3); p.x *= k; p.z *= k; }), { at: [0, 0, -.015], m }),
      ...sleeve([-.17, 1.4, 0], [-.06, 1.02, .2], .06, .19), ...sleeve([.17, 1.4, 0], [.06, 1.04, .2], .06, .19)]; },
  // gaunt and grim in a long cloak, chains hung across the visitor, the visitor's front dark with old stains, a pointed beard
  baron: () => { const R = (y) => y > 1.15 ? .25 + (y - 1.15) * .3 : y > .85 ? .29 - (y - .85) * .13 : .29 + (.85 - y) * .18; return [robe([[.42, 0], [.37, .4], [.29, .85], [.25, 1.15], [.33, 1.42], [.3, 1.52], [.1, 1.58], [0, 1.59]], { folds: 9, deep: .05, seed: 4 }),
    part(warp(turned([[.2, .95], [.25, 1.15], [.27, 1.3], [.31, 1.44]], 20, 20, -.7, 1.4), (p) => { const a = Math.atan2(p.x, p.z), r = Math.hypot(p.x, p.z), k = (r + .012) / r; p.x *= k; p.z *= k; if (p.y < 1.05) p.y += .06 * Math.sin(a * 9); }), { dim: .85 }),
    head({ r: .108, long: 1.24, beard: .45, point: .9, tache: .4, at: [0, 1.71, .02] }),
    ...chain([-.27, 1.4, 0], [.25, 1.36, 0], .42, 11, R), ...chain([-.27, 1.06, 0], [.29, .9, 0], .3, 10, R), ...chain([.27, 1.4, 0], [-.2, .74, 0], .2, 11, R),
    ...sleeve([-.3, 1.46, 0], [-.27, .92, .09], .07, .12), ...sleeve([.3, 1.46, 0], [.27, .92, .09], .07, .12)]; },
  // an old teacher, stooped and thin, a fringe of hair round a bald head, a book held open in both hands
  binns: () => [robe([[.31, 0], [.28, .5], [.22, .9], [.22, 1.15], [.19, 1.3], [.07, 1.36], [0, 1.37]], { folds: 8, deep: .03, seed: 5 }),
    head({ r: .106, long: 1.2, tache: .3, at: [0, 1.49, .1] }), part(new THREE.TorusGeometry(.085, .022, 6, 20, Math.PI * 1.2), { at: [0, 1.46, .08], rot: [Math.PI / 2 - .2, Math.PI + .6, 0] }),
    part(new THREE.BoxGeometry(.28, .022, .2), { at: [0, 1.02, .34], rot: [-.6, 0, 0] }), ...sleeve([-.2, 1.26, .04], [-.12, 1.0, .3], .06, .09), ...sleeve([.2, 1.26, .04], [.12, 1.0, .3], .06, .09)],
};

// Peeves, of our own making: a wiry little man about a metre tall, all knees, elbows and hands, crouched in the air. A ragged rust jerkin,
// striped hose, pointed shoes, an orange bow tie the one bright thing on the visitor, and a floppy hat whose three points end in brass bells.
// dim carries the paint: ten times its number, plus how much shade.
const PAINT = [[.6, .53, .46], [.33, .17, .08], [.11, .19, .12], [.2, .21, .13], [.035, .028, .025], [.9, .4, .07], [.62, .46, .17], [.1, .065, .04], [.27, .285, .31], [.95, .93, .62]];
const bone = (a, b, r0, r1, dim) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, 9, 1); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return part(g, { dim }); };
const knob = (at, r, dim, sc = [1, 1, 1]) => part(new THREE.SphereGeometry(r, 10, 8), { at, scale: sc, dim });
// a big hand: a flat palm and four long fingers spread from it, and a thumb
const paw = (at, dir, up, dim) => { const D = new THREE.Vector3(...dir).normalize(), U = new THREE.Vector3(...up).normalize(), Sd = new THREE.Vector3().crossVectors(D, U), P = new THREE.Vector3(...at), out = [knob(at, .03, dim, [1, .55, 1])];
  for (let f = 0; f < 4; f++) { const b = P.clone().addScaledVector(D, .03).addScaledVector(Sd, (f - 1.5) * .018), t = b.clone().addScaledVector(D, .06 + .012 * (f === 1 || f === 2)).addScaledVector(Sd, (f - 1.5) * .012).addScaledVector(U, -.012); out.push(bone(b.toArray(), t.toArray(), .008, .006, dim)); }
  out.push(bone(P.clone().addScaledVector(Sd, .025).toArray(), P.clone().addScaledVector(Sd, .055).addScaledVector(D, .03).toArray(), .009, .007, dim)); return out; };
const imp = (soft = false) => { const C = (k, sh = 0) => k * 10 + sh, out = [];
  // a narrow jerkin to the hips, its hem cut ragged
  out.push(part(warp(turned([[.1, .36], [.105, .42], [.09, .5], [.11, .6], [.125, .66], [.07, .7], [0, .71]], 24, 30), (p) => { const a = Math.atan2(p.x, p.z); if (p.y < .4) p.y += .035 * Math.abs(Math.sin(a * 4.5 + 1.3)) - .02; const k = 1 + .05 * Math.sin(a * 7) * Math.max(0, (.5 - p.y) * 4); p.x *= k; p.z *= k * .85; }), { dim: C(1) }));
  out.push(part(new THREE.TorusGeometry(.1, .012, 6, 20), { at: [0, .44, 0], rot: [Math.PI / 2, 0, 0], scale: [1, .85, 1], dim: C(4, .3) }));
  // the bow tie: two wedges and a knot under the chin
  for (const s of [-1, 1]) out.push(part(new THREE.ConeGeometry(.032, .06, 4), { at: [s * .034, .695, .085], rot: [0, 0, s * Math.PI / 2], scale: [1, 1, .5], dim: C(5) }));
  out.push(knob([0, .695, .09], .014, C(5)));
  // a thin neck, the head cocked, a long nose, a sharp chin, brows raised over dark eyes, and a grin from ear to ear
  out.push(bone([0, .68, .01], [0, .76, .03], .025, .022, C(0)));
  if (soft) out.push(...rascal({ part, bone, knob, limb }, C)); else {
  out.push(head({ r: .085, long: 1.18, point: .9, at: [0, .83, .04], dim: C(0) }));
  out.push(part(new THREE.ConeGeometry(.016, .07, 8), { at: [0, .835, .14], rot: [Math.PI / 2 + .35, 0, 0], dim: C(0) }));
  for (const s of [-1, 1]) { out.push(knob([s * .031, .855, .106], .018, C(4))); out.push(knob([s * .035, .861, .12], .005, C(5, .4)));
    out.push(part(new THREE.CapsuleGeometry(.005, .028, 3, 6), { at: [s * .033, .885, .104], rot: [0, 0, Math.PI / 2 - s * .45], dim: C(4) }));
    out.push(part(new THREE.ConeGeometry(.018, .06, 6), { at: [s * .088, .845, .02], rot: [0, 0, -s * 1.3], scale: [1, 1, .45], dim: C(0) })); }
  out.push(part(new THREE.TorusGeometry(.05, .008, 5, 18, Math.PI * .95), { at: [0, .808, .104], rot: [.3, 0, Math.PI * 1.025], scale: [1, .75, 1], dim: C(4) })); }
  // the hat: a floppy crown with three points hanging over, a small brass bell on each
  out.push(part(new THREE.SphereGeometry(.09, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), { at: [0, .895, .03], scale: [1.05, .8, 1.05], dim: C(3) }));
  for (const [ax, az, dr] of [[-1, 0, .9], [1, .2, .8], [.1, -1, 1]]) { const pts = []; let x = 0, y = .92, z = .03; for (let k = 0; k < 4; k++) { const t = k / 3; pts.push([x, y, z]); x += ax * .07 * (1 - t * .3); z += az * .07; y += .055 - .09 * t * dr; }
    for (let k = 0; k < 3; k++) out.push(bone(pts[k], pts[k + 1], .045 * (1 - k * .3), .045 * (1 - (k + 1) * .3) + .004, C(3)));
    out.push(part(new THREE.SphereGeometry(.018, 10, 8, 0, Math.PI * 2, 0, Math.PI * .7), { at: [pts[3][0], pts[3][1] - .016, pts[3][2]], rot: [Math.PI, 0, 0], dim: C(6) })); }
  // long arms, knobbly at the elbow, flung out; big hands
  for (const s of [-1, 1]) { const sh = [s * .12, .64, 0], el = [s * .25, .58 - (s > 0 ? .0 : .08), .1], wr = [s * .32, .7 + (s > 0 ? .1 : -.05), .2];
    if (soft) out.push(limb({ part }, [sh, el, [(el[0] + wr[0]) / 2 + s * .012, (el[1] + wr[1]) / 2 - .01, (el[2] + wr[2]) / 2 + .01], wr], (t) => (.034 + .012 * t) * (1 + .09 * Math.sin(t * 34)), C(1)), ...paw(wr, [s * .5, .2, 1], [0, 1, -.2], C(0))); else
    out.push(bone(sh, el, .03, .026, C(1)), knob(el, .028, C(1)), bone(el, wr, .025, .02, C(0, .1)), ...paw(wr, [s * .5, .2, 1], [0, 1, -.2], C(0))); }
  // crouched knees up, shins tucked; hose in stripes; pointed shoes curling up at the toe
  for (const s of [-1, 1]) { const hip = [s * .06, .4, 0], kn = [s * .13, .3, .17], an = [s * .1, .08, .05];
    if (soft) out.push(limb({ part }, [hip, kn, an], (t) => (.046 - .020 * t) * (1 + .05 * Math.sin(t * 26)), C(2))); else
    out.push(bone(hip, kn, .035, .028, C(2)), knob(kn, .031, C(2)), bone(kn, an, .026, .02, C(2)));
    out.push(part(warp(new THREE.SphereGeometry(1, 12, 8), (p) => { if (p.z > 0) { p.z *= 2.4; p.y += .9 * p.z * p.z * .25; p.x *= 1 - .3 * p.z / 2.4; } }), { scale: [.028, .025, .045], at: [s * .1, .06, .07], rot: [0, -s * .25, 0], dim: C(7) })); }
  return out; };
// The caretaker's cat, of our own making: small, scrawny and dusty grey, all spine and shoulder blades, a thin tail, big ears,
// and pale eyes like two lamps. Two shapes: walking, and sat up to stare.
const puss = (sit) => { const G = 80, E = 90, out = [], body = sit ? new THREE.Matrix4().makeTranslation(0, .07, -.06).multiply(new THREE.Matrix4().makeRotationX(-.75)).multiply(new THREE.Matrix4().makeTranslation(0, -.2, .12)) : null; /* sat up: the body turned up about the haunches */
  const at = (v) => body ? new THREE.Vector3(...v).applyMatrix4(body).toArray() : v;
  out.push(part(warp(new THREE.SphereGeometry(1, 16, 10), (p) => { p.y += .18 * Math.max(0, p.y) * Math.cos(p.z * 3.5); p.y -= .1 * Math.max(0, -p.y) * Math.max(0, 1 - Math.abs(p.z) * 1.4); }), { scale: [.055, .06, .17], at: [0, .2, 0], dim: G, m: body }));
  out.push(part(new THREE.SphereGeometry(.045, 12, 8), { at: [0, .225, .14], scale: [1, 1.1, 1], dim: G, m: body }));
  const hd = at([0, .27, .2]); out.push(part(warp(new THREE.SphereGeometry(1, 14, 10), (p) => { if (p.z > 0) { p.z *= 1.1; p.y *= 1 - .25 * p.z; } p.x *= 1 + .15 * Math.max(0, p.y); }), { scale: [.05, .043, .05], at: hd, dim: G }));
  out.push(part(new THREE.ConeGeometry(.018, .03, 6), { at: [hd[0], hd[1] - .012, hd[2] + .045], rot: [Math.PI / 2, 0, 0], scale: [1.3, 1, .7], dim: G }));
  for (const s of [-1, 1]) { out.push(part(new THREE.ConeGeometry(.022, .055, 4), { at: [hd[0] + s * .03, hd[1] + .047, hd[2] - .005], rot: [-.15, 0, -s * .3], scale: [1, 1, .45], dim: G }));
    out.push(part(new THREE.SphereGeometry(.0105, 10, 8), { at: [hd[0] + s * .021, hd[1] + .008, hd[2] + .041], scale: [1, .8, .6], dim: E })); }
  if (sit) { for (const s of [-1, 1]) { out.push(bone([s * .03, .2, .1], [s * .028, .0, .12], .011, .009, G), knob([s * .045, .065, -.03], .045, G, [.7, 1, 1.2]), knob([s * .03, .012, .0], .016, G, [1, .6, 1.8])); }
    for (let k = 0; k < 6; k++) { const a = k / 5, A = [Math.sin(a * 2.4) * .12 - .02, .015, -.08 + Math.cos(a * 2.4) * .1]; if (k) out.push(bone(out.tl, A, .011, .009, G)); out.tl = A; } }
  else { for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { const top = [sx * .03, .17, sz * .12], ft = [sx * .03, 0, sz * .12 + .01]; out.push(bone(top, [sx * .032, .085, sz * .12 - .012 * sz], .012, .009, G), bone([sx * .032, .085, sz * .12 - .012 * sz], ft, .009, .008, G), knob([ft[0], .008, ft[2] + .008], .012, G, [1, .6, 1.4])); }
    for (let k = 0; k < 6; k++) { const a = k / 5, A = [Math.sin(a * 2) * .04, .22 + .14 * Math.sin(a * 1.4) - .12 * a * a, -.15 - .26 * a]; if (k) out.push(bone(out.tl, A, .011 - .004 * a, .009 - .004 * a, G)); out.tl = A; } }
  delete out.tl; return out; };
// where the cat keeps, and what is said of her when tapped
const CAT = { route: ['link0', 'west_row0', 'ground_corridor'], name: 'Mrs Norris', say: 'She sits down to watch you, as if she will be reporting this to somebody.' };
const IMPV = `attribute float dim; uniform float uStep, uGait; varying vec3 vN, vV, vW, vP; varying float vDim, vY; void main() { vP = position; vec3 p = position; if (uGait > 0. && p.y < .13 && dim > 79. && dim < 90.) p.z += sin(uStep + (p.x > 0. ? 0. : 3.1416) + (p.z > 0. ? 0. : 3.1416)) * .07 * uGait * (.13 - p.y) / .13; vec4 w = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); vW = mat3(modelMatrix) * normal; vDim = dim; vY = position.y; gl_Position = projectionMatrix * w; }`;
// lit as the corridors are: a warm torch from one side, the cool of the night from the other; and a faint pale sheen over all of the visitor,
// strongest at the edges, because the visitor is not quite flesh
const IMPF = `uniform float uA, uL, uWarm; uniform vec3 uP[10]; varying vec3 vN, vV, vW, vP; varying float vDim, vY;
void main() { float k = floor((vDim + 1.) / 10.), sh = vDim - k * 10.; vec3 N = normalize(vN), W = normalize(vW), c = uP[int(k)];
  if (k > 1.5 && k < 2.5) c = mix(c, vec3(.36, .29, .12), step(0., sin(vY * 95.)));
  float key = max(dot(W, normalize(vec3(.6, .5, .45))), 0.), fill = max(dot(W, normalize(vec3(-.5, .3, -.4))), 0.), f = 1. - abs(dot(N, normalize(vV))), rim = pow(f, 2.5);
  vec3 col = c * (vec3(1., .72, .45) * 1.15 * key + vec3(.32, .38, .55) * .45 * fill + .2) * (1. - .75 * max(sh, 0.)) * uL;
  vec3 H = normalize(normalize(vec3(.6, .5, .45)) + normalize(vV)); float sp = pow(max(dot(N, H), 0.), k > 5.5 && k < 6.5 ? 30. : 14.) * (k > 5.5 && k < 6.5 ? .9 : .12);
  col += vec3(1., .85, .6) * sp * uL + vec3(.55, .66, .62) * rim * .22 * uL;
  /* at Christmas the candle the visitor has carried off lights the visitor from in front and below, and the visitor's tinsel glitters */
  if (uWarm > 0.) { if (k > .5 && k < 3.5 && (k < 1.5 || k > 2.5)) { vec3 g = floor(vP * vec3(15., 13., 9.) + 40.), e = abs(fract(vP * vec3(15., 13., 9.)) - .5); float h = fract(sin(dot(g, vec3(12.7, 78.2, 37.7))) * 4375.5); vec3 cc = c * (.55 + .9 * h) * (.9 + .1 * sin(vP.x * 900.) * sin(vP.y * 900.)); cc *= 1. - .5 * smoothstep(.45, .485, max(e.x, e.y)); col *= cc / max(c, vec3(.001)); c = cc; } /* patched, and patched again */
    float up = max(dot(N, normalize(vec3(.62, -.42, .52))), 0.); col = col * .62 + c * vec3(1., .60, .28) * uWarm * (.05 + 1.75 * up * up) * (1. - .85 * max(min(sh, 1.), 0.)); if (k > 7.5 && k < 8.5) { float g = abs(dot(N, normalize(vV))); col = c * (.42 + .5 * uWarm * g + 2.6 * pow(g, 9.)); } }
  if (k > 8.5 && uWarm <= 0.) col = c * (.9 + .5 * uL); /* the cat's eyes give back what light there is, and more */
  gl_FragColor = vec4(col * uA, uA); }`;
// where the visitor keeps, by the hour: one suit of armour each, which the visitor will not leave alone
const HAUNT = { night: 'Suit of armour whose helmet follows you', morning: 'Knight with his visor jammed', dusk: 'Tall suit of armour' };
// [figure, name, line, the corridors it keeps to, scale, speed, forward lean, in the hall at breakfast]
const CAST = [
  ['nick', 'Nearly Headless Nick', 'He tips his hat, and his head goes with it. He seems used to that.', ['fat_lady_corridor', 'north7', 'paracelsus'], 1, .5, 0, true],
  ['friar', 'The Fat Friar', 'He drifts past beaming, as if you had done something kind.', ['ground_corridor', 'west_row0', 'link0', 'cloister'], 1, .4, 0, true],
  ['lady', 'The Grey Lady', 'She goes by without a sound and does not look round.', ['raven_lobby', 'north5'], 1.08, .38, .12, false],
  ['baron', 'The Bloody Baron', 'His chains hang still however he moves. Others keep out of his way.', ['dungeon_passage', 'dungeon_bend', 'dungeon_deep', 'dungeon_last'], 1.04, .33, 0, false],
  ['binns', 'Professor Binns', 'Reading aloud to nobody, a page he must have turned a thousand times.', ['west1', 'link1', 'north1'], .93, .3, .28, false],
];
// Where they drift at mealtimes: lanes along the Great Hall's tables, in the castle's own frame.
const FRIAR = 29; // 10 m down the aisle from where Take me sets the visitor down (places.js)
const HALL = { x: [26, 70], z: [-19.5, -13, -6.5, -16.3, -9.7], y: 0 };

if (XMAS) { FIGURES.friar = () => merry({ part, robe, head, sleeve }); HALL.z = [-18.85, -12.2, -7.15, -13.8, -18.85]; /* between the tables, not along them */ FIGURES.witch = () => witch({ part, warp, turned, robe, head, sleeve, about }); CAST.push(WITCH); }
const VERT = `attribute float dim; uniform float uT, uTall, uSway; varying vec3 vN, vV; varying float vH, vDim, vSeed, vY;
void main() { vec3 p = position; float h = clamp(p.y / uTall, 0., 1.), lo = 1. - smoothstep(0., .55, h);
  p.x += sin(uT * 1.3 + p.y * 4.1 + p.z * 3.) * .05 * lo * uSway; p.z += cos(uT * 1.1 + p.y * 3.7 + p.x * 4.) * .05 * lo * uSway;
  vec4 w = modelViewMatrix * vec4(p, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-w.xyz); vH = h; vDim = dim; vSeed = atan(position.x, position.z); vY = position.y;
  gl_Position = projectionMatrix * w; }`;
// Made of light, not of glass: bright at the rim, thin in the middle, a pale light from above and in front so a brow, a nose or a fold shows,
// and slow bands climbing up through them. Their own colour is strong enough that a red carpet behind does not turn them pink.
const FRAG = `uniform float uT, uA, uGain, uShim, uBody; varying vec3 vN, vV; varying float vH, vDim, vSeed, vY;
void main() { vec3 N = normalize(vN), V = normalize(vV); float f = 1. - abs(dot(N, V)), rim = pow(f, 2.2), lit = max(dot(N, normalize(vec3(.25, .75, .6))), 0.);
  float fray = smoothstep(0., .3, vH + .06 * sin(vSeed * 7. + uT * 1.7 + vH * 9.) * uShim), rise = sin(vY * 11. - uT * 1.4 + vSeed * 2.);
  if (abs(vDim) > 1.5) { float k = uA * (vDim > 0. ? .92 : .96), b = clamp(vDim + 2., 0., 1.); vec3 q = vDim > 0. ? vec3(.030, .045, .085) : vec3(.60, .72, .95) * (.16 + .95 * lit + .22 * max(dot(N, V), 0.)) * (1. - 1.1 * b); k = min(1., k * 1.3); gl_FragColor = vec4(q * k * uGain, k); return; } /* a face: solid, see visage() */
  float face = max(-vDim, 0.); float a = (.03 + .13 * lit * (1. - rim) + .85 * rim + .45 * face * lit + uBody * (1.1 - lit * .5)) * fray * (1. + .13 * rise * uShim) * uA * (1. - .4 * max(vDim, 0.));
  vec3 c = mix(vec3(.62, .76, 1.), vec3(.9, .96, 1.12), rim) * mix(.55 + .55 * lit, .12 + 1.05 * lit * lit + .5 * rim + .95 * face * (.2 + lit), min(1., uBody * 2.)) * (1. - .65 * max(vDim, 0.));
  float glow = (.06 + .1 * lit + .25 * rim + .35 * face) * fray * uA * (1. - .7 * max(vDim, 0.)); /* light of their own, beyond what they veil */
  gl_FragColor = vec4(c * (a * 1.35 + glow) * uGain * .67, min(1., a)); }`;

export function makeGhosts({ W, calm, doors, landmarks, jingle, suit }) {
  const scene = new THREE.Scene(), group = new THREE.Group(); scene.add(group); group.matrixAutoUpdate = false;
  const node = new Map(W.map.nodes.map(n => [n.id, n])), list = [], things = [];
  // a corridor's line down its middle, two metres short of each end; the pieces joined end to nearest end
  const line = (ids) => { const pts = []; for (const id of ids) { const b = node.get(id).bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, along = b.x1 - b.x0 > b.z1 - b.z0, e = [along ? [b.x0 + 2, cz] : [cx, b.z0 + 2], along ? [b.x1 - 2, cz] : [cx, b.z1 - 2]], last = pts.at(-1); if (last && Math.hypot(e[1][0] - last[0], e[1][1] - last[1]) < Math.hypot(e[0][0] - last[0], e[0][1] - last[1])) e.reverse(); for (const p of e) pts.push([p[0], p[1], b.y0, id, along]); } const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, s, L: s.at(-1) }; };
  const T = { value: 0 };
  CAST.forEach(([fig, name, say, route, sc, speed, lean, breakfast], i) => {
    const g = mergeGeometries(FIGURES[fig]()); g.scale(sc, sc, sc); g.rotateX(lean); g.computeBoundingSphere(); const tall = 1.75 * sc;
    const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: XMAS && fig === 'friar', toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { uT: T, uTall: { value: tall }, uSway: { value: calm ? 0 : 1 }, uShim: { value: calm ? 0 : 1 }, uA: { value: 0 }, uGain: { value: 1 }, uBody: { value: fig === 'witch' ? .5 : XMAS && fig === 'friar' ? .66 : 0 } } });
    // drawn first into depth alone, so only the nearest skin of the figure shows and the parts behind do not shine through like glass
    const solid = new THREE.Mesh(g, new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: 'void main() { gl_FragColor = vec4(0.); }', colorWrite: false, uniforms: m.uniforms })), mesh = new THREE.Mesh(g, m);
    for (const x of [solid, mesh]) { x.frustumCulled = false; x.matrixAutoUpdate = false; group.add(x); } mesh.userData.solid = solid;
    const thing = [route.find(id => W.cells.has(id)) /* some ways of the map lie inside a finished room and are no cell */, 1e6, 1e6, .45, tall + .4, name, say]; things.push(thing);
    list.push({ mesh, m, line: line(route), speed: speed * (calm ? .35 : 1), u: (i * 37.7) % 1, dir: 1, seed: i * 1.7 + .3, breakfast, thing, at: [0, 0, 0], yaw: 0, a: 0, inHall: false, cell: route[0] });
  });
  // Peeves: loops about the visitor's suit of armour two to four metres up; every so often the visitor drops onto it head down and drums on the helmet
  const cellOf = (x, y, z) => W.map.nodes.find(n => { const b = n.bounds; return b && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y0 - .5 && y < b.y1; });
  const haunt = Object.fromEntries(Object.entries(HAUNT).map(([h, name]) => { const l = W.map.landmarks.find(m => m.name === name), n = l && cellOf(l.x, l.y + .5, l.z); if (!l || !n) return [h, null]; const b = n.bounds, cl = (v, a, c) => Math.min(c - 1.3, Math.max(a + 1.3, v)); /* the armour stands against a wall: the visitor keeps out in the corridor's air, not in the stone over it */ return [h, { name, lx: l.x, lz: l.z, x: cl(l.x, b.x0, b.x1), z: cl(l.z, b.z0, b.z1), y: b.y0, top: b.y1, cell: n.id, b }]; }));
  const ig = mergeGeometries(XMAS ? [...imp(true), ...tinsel({ part })] : imp()), prank = XMAS ? prankster(calm) : null, pass = XMAS ? passer({ cellOf, doors, calm }) : null; ig.scale(1.1, 1.1, 1.1); ig.computeBoundingSphere();
  const im = new THREE.ShaderMaterial({ vertexShader: IMPV, fragmentShader: IMPF, transparent: true, uniforms: { uA: { value: 0 }, uL: { value: 1 }, uStep: { value: 0 }, uGait: { value: 0 }, uWarm: { value: XMAS ? .8 : 0 }, uP: { value: (XMAS ? GAUDY : PAINT).map(c => new THREE.Vector3(...c)) } } }), imesh = new THREE.Mesh(ig, im);
  imesh.frustumCulled = false; imesh.matrixAutoUpdate = false; group.add(imesh);
  const pv = { mesh: imesh, m: im, at: [0, 0, 0], a: 0, yaw: 0, thing: [haunt.night?.cell || 'great_hall', 1e6, 1e6, .5, 1.3, 'Peeves', 'He drums on the helmet with both fists, then hangs there grinning, as if somebody else did it.'], cell: null };
  things.push(pv.thing);
  // the cat: up and down the corridors by the caretaker's office, at floor level; when the visitor comes within 8 m she sits and stares, then goes on
  const cm = new THREE.ShaderMaterial({ vertexShader: IMPV, fragmentShader: IMPF, transparent: true, uniforms: { uP: { value: PAINT.map(c => new THREE.Vector3(...c)) }, uWarm: { value: 0 }, uA: { value: 0 }, uL: { value: 1 }, uStep: { value: 0 }, uGait: { value: 0 } } });
  const cg = (sit) => { const g = mergeGeometries(puss(sit)); g.scale(1.15, 1.15, 1.15); return g; }, cat = { walk: new THREE.Mesh(cg(false), cm), sit: new THREE.Mesh(cg(true), cm), m: cm, line: line(CAT.route), u: .3, dir: 1, a: 0, yaw: 0, sat: 0, rest: 0, step: 0, at: [0, 0, 0], cell: CAT.route[0],
    thing: [CAT.route[0], 1e6, 1e6, .35, .45, CAT.name, CAT.say] };
  for (const x of [cat.walk, cat.sit]) { x.frustumCulled = false; x.matrixAutoUpdate = false; group.add(x); } things.push(cat.thing);
  const near = (x, z, eye) => { for (const l of doors) if (Math.hypot(l.at[0] - x, l.at[2] - z) < 3) return true; for (const p of landmarks) if (Math.hypot(p[0] - x, p[1] - z) < 3) return true; return Math.hypot(eye.x - x, eye.z - z) < 1.3; };
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), E = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  // hour: [a, b, t] from the clock; how many of them are at table, and how bright they are
  const G = { hold: null }; function step(dt, time, hour, eye) { if (G.hold != null) time = G.hold; const mv = G.hold != null ? 0 : dt;
    T.value = calm ? 0 : time; const w = (h) => (hour[0] === h ? 1 - hour[2] : 0) + (hour[1] === h ? hour[2] : 0), bright = .7 * w('night') + .35 * w('morning') + .5 * w('dusk');
    { const hn = hour[2] < .5 ? hour[0] : hour[1], H = haunt[hn] || haunt.night; if (H && !H.on) { const s = suit?.(H.name); /* once its place is built, the visitor keeps to the real suit nearest the visitor's story's spot */ const n = s && cellOf(s.at.x + s.fwd.x * 1.5, s.at.y + .5, s.at.z + s.fwd.z * 1.5); if (n) { const cl = (v, a, c) => Math.min(c - 1.3, Math.max(a + 1.3, v)); H.on = s; H.b = n.bounds; H.cell = n.id; H.y = n.bounds.y0; H.top = n.bounds.y1; { const i = W.cells.get(n.id)?.inner, f = s.fwd; /* how far the wall's own face stands before the visitor's helmet */ H.face = !i ? 0 : Math.abs(f.x) > Math.abs(f.z) ? (f.x > 0 ? i[0] - s.helm.x : s.helm.x - i[1]) : f.z > 0 ? i[2] - s.helm.z : s.helm.z - i[3]; } H.lx = s.at.x; H.lz = s.at.z; H.x = cl(s.at.x, H.b.x0, H.b.x1); H.z = cl(s.at.z, H.b.z0, H.b.z1); } } if (H) { const o = pv, p = calm ? 0 : time, cyc = (p % 22) / 22, perch = !calm && cyc > .7, sw = perch ? Math.min(1, (cyc - .7) / .05, (1 - cyc) / .05) : 0;
      // the loop is kept inside the visitor's corridor and short of its doors; over the armour the visitor comes down head first
      const b = H.b, R = 2.4 + .7 * Math.sin(p * .23), an = p * .42; let x = H.x + Math.cos(an) * R, z = H.z + Math.sin(an) * R * .7, y = H.y + (calm ? 3 : 3.1 + .55 * Math.sin(p * 1.4) + .25 * Math.sin(p * 2.9));
      x = Math.min(b.x1 - 1.1, Math.max(b.x0 + 1.1, x)); z = Math.min(b.z1 - 1.1, Math.max(b.z0 + 1.1, z)); for (const l of doors) { const d = Math.hypot(l.at[0] - x, l.at[2] - z); if (d < 3) { x = H.x + (x - H.x) * .4; z = H.z + (z - H.z) * .4; break; } }
      const hx = H.x, hz = H.z, hy = H.y + 2.35; x += (hx - x) * sw; z += (hz - z) * sw; y += (hy - y) * sw; y = Math.min(y, H.top - .9); const X = prank?.(H, x, y, z, eye, mv, time); if (X) { x = X.x; y = X.y; z = X.z; }
      const flip = !calm && !perch && cyc > .35 && cyc < .4 ? (cyc - .35) / .05 * Math.PI * 2 : 0, drum = perch ? Math.sin(p * 18) * .05 : 0;
      const toEye = Math.hypot(eye.x - x, eye.z - z); let yaw = toEye < 12 && !eye.unseen ? Math.atan2(eye.x - x, eye.z - z) : an + Math.PI / 2; if (X && X.a) { const f = H.on.fwd, out = Math.atan2(f.x, f.z), off = Math.atan2(Math.sin(yaw - out), Math.cos(yaw - out)), m = (x - H.on.helm.x) * f.x + (z - H.on.helm.z) * f.z - H.face < 1.1 ? .8 : Math.PI; /* close to the wall the visitor never turns side on to it: an arm would go in */ yaw = out + Math.max(-m, Math.min(m, off)); if (m < 1) { const now = Math.atan2(Math.sin(o.yaw - out), Math.cos(o.yaw - out)); if (Math.abs(now) > m && X.a < 1) o.yaw = out + Math.sign(now) * m; } } o.yaw += Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw)) * Math.min(1, dt * 2);
      if (jingle && !calm && toEye < 6 && o.a > .5 && time > (o.rang || 0)) { o.rang = time + 2.5 + 3 * Math.abs(Math.sin(time * 7.3)); jingle(Math.max(0, 1 - toEye / 6)); } /* the visitor's hat's bells, faint, as the visitor goes by */
      const want = toEye < (X ? .8 : 1.2) ? 0 : 1; o.a += (want - o.a) * Math.min(1, dt * 2); const far = Math.hypot(eye.x - x, eye.y - y, eye.z - z), vis = o.a * (1 - Math.min(1, Math.max(0, far - 30) / 8)) * (X ? X.a : 1);
      o.m.uniforms.uA.value = vis; o.m.uniforms.uL.value = .85 + .35 * (w('morning') + .6 * w('dusk')); o.mesh.visible = vis > .01; o.at = [x, y + drum, z]; o.cell = H.cell; o.drum = perch && sw > .5 && vis > .01 ? [H.lx, H.lz] : null;
      q.setFromEuler(E.set(X ? 0 : flip + Math.PI * sw, o.yaw, X ? X.rx : 0, 'YXZ')); if (X) pos.set(0, -.55 * X.size.x, 0).applyQuaternion(q).add(P.set(x, y, z)); else pos.set(x, y + drum + (sw ? .5 : 0), z); o.mesh.matrix.compose(pos, q, X ? X.size : one);
      const th = o.thing; if (vis > .3 && W.cells.has(H.cell)) { th[0] = H.cell; th[1] = x; th[2] = z; th[4] = y - H.y + .8; } else th[1] = th[2] = 1e6; } }
    { const c = cat, L = c.line, near = Math.hypot(eye.x - c.at[0], eye.z - c.at[2]), level = Math.abs(eye.y - 1.6 - c.at[1]) < 2.5;
      // she sits when the visitor comes near and stares a while, then will not sit again for a time
      if (c.sat > 0) c.sat -= mv; else if (c.rest > 0) c.rest -= mv; else if (near < 8 && level && c.a > .5) { c.sat = 4 + 2 * Math.abs(Math.sin(time)); c.rest = 14; }
      const go = c.sat > 0 ? 0 : (calm ? .18 : .42); c.u += c.dir * go * mv / L.L; if (c.u > 1) { c.u = 1; c.dir = -1; } if (c.u < 0) { c.u = 0; c.dir = 1; }
      const d = c.u * L.L; let i = 1; while (i < L.s.length - 1 && L.s[i] < d) i++; const a = L.pts[i - 1], b = L.pts[i], t = (d - L.s[i - 1]) / Math.max(1e-6, L.s[i] - L.s[i - 1]), dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
      const side = .9 * Math.sin(c.u * L.L * .13), x = a[0] + dx * t - dz / n * side, z = a[1] + dz * t + dx / n * side, y = a[2] + (b[2] - a[2]) * t; c.cell = t < .5 ? a[3] : b[3];
      const yaw = c.sat > 0 ? Math.atan2(eye.x - x, eye.z - z) : Math.atan2(dx * c.dir, dz * c.dir); c.yaw += Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) * Math.min(1, dt * 3);
      c.step += go * mv * 9; c.m.uniforms.uStep.value = c.step; c.m.uniforms.uGait.value = go > 0 ? 1 : 0; c.m.uniforms.uL.value = .75 + .4 * (w('morning') + .6 * w('dusk'));
      // never in the visitor's way: she is not solid, and fades if the visitor is right on her
      const want = near < 1 || near > 30 ? 0 : 1; c.a += (want - c.a) * Math.min(1, dt * (want ? 1 : 4)); c.m.uniforms.uA.value = c.a; c.at = [x, y, z];
      c.walk.visible = c.a > .01 && !(c.sat > 0); c.sit.visible = c.a > .01 && c.sat > 0; pos.set(x, y, z); q.setFromAxisAngle(up, c.yaw); c.walk.matrix.compose(pos, q, one); c.sit.matrix.copy(c.walk.matrix);
      const th = c.thing; if (c.a > .3 && W.cells.has(c.cell)) { th[0] = c.cell; th[1] = x; th[2] = z; } else th[1] = th[2] = 1e6; }
    for (const o of list) {
      const way = pass && o.thing[5] === WITCH[1] ? pass.step(mv, eye, w('night')) : null; if (pass && o.thing[5] === WITCH[1] && !way) { o.a = 0; o.mesh.visible = o.mesh.userData.solid.visible = false; o.thing[1] = o.thing[2] = 1e6; continue; }
      const atTable = way ? 0 : w('dusk') + (o.breakfast ? w('morning') : 0) + (XMAS && o.thing[5] === 'The Fat Friar' ? w('night') : 0), hall = atTable > .5, swap = Math.min(1, Math.abs(atTable - .5) * 4);
      const L = o.line; o.u += o.dir * o.speed * mv / L.L; if (o.u > 1) { o.u = 1; o.dir = -1; } if (o.u < 0) { o.u = 0; o.dir = 1; }
      let x, z, y, yaw;
      if (hall) { const k = (Math.sin(time * o.speed * .06 + o.seed * 3) + 1) / 2, lane = HALL.z[(o.seed * 7 | 0) % HALL.z.length]; x = HALL.x[0] + (HALL.x[1] - HALL.x[0]) * k; z = lane + Math.sin(time * .11 + o.seed) * .9; y = HALL.y; yaw = Math.cos(time * o.speed * .06 + o.seed * 3) > 0 ? Math.PI / 2 : -Math.PI / 2; o.cell = 'great_hall'; if (XMAS && o.thing[5] === 'The Fat Friar') { x = FRIAR + .9 * Math.sin(time * .13); z = -13 + .9 * Math.sin(time * .19); y = .30; yaw = Math.atan2(eye.x - x, eye.z - z); } }
      else { const d = o.u * L.L; let i = 1; while (i < L.s.length - 1 && L.s[i] < d) i++; const a = L.pts[i - 1], b = L.pts[i], t = (d - L.s[i - 1]) / Math.max(1e-6, L.s[i] - L.s[i - 1]), dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
        // sideways now and then far enough to pass into the wall and out again
        const side = Math.sin(time * .09 + o.seed * 5) * 1.1 + Math.max(0, Math.sin(time * .023 + o.seed * 11)) ** 6 * 3.4 * Math.sign(Math.sin(o.seed * 13));
        x = a[0] + dx * t - dz / n * side; z = a[1] + dz * t + dx / n * side; y = a[2] + (b[2] - a[2]) * t; yaw = Math.atan2(dx * o.dir, dz * o.dir); o.cell = t < .5 ? a[3] : b[3]; o.along = [dx / n, dz / n, a[0] + dx * t, a[1] + dz * t, side]; }
      if (way) { x = way.x; y = way.y; z = way.z; yaw = way.yaw; o.cell = way.cell; if (o.a < .01) o.yaw = yaw; }
      y += .12 + Math.sin(time * .8 + o.seed) * (calm ? 0 : .04); /* a hand's breadth off the floor */
      const blocked = near(x, z, eye), far = Math.hypot(eye.x - x, eye.y - y - 1, eye.z - z), want = blocked || far > 34 ? 0 : 1;
      o.a += (want - o.a) * Math.min(1, dt * (want ? .6 : 2.5)); if (o.faceYaw != null) yaw = o.faceYaw; /* a test turns one to face the camera */ o.yaw += Math.atan2(Math.sin(yaw - o.yaw), Math.cos(yaw - o.yaw)) * Math.min(1, dt * .8);
      let shy = 1; if (XMAS && hall && o.thing[5] === 'The Fat Friar') { const d = Math.hypot(eye.x - FRIAR, eye.z + 13); /* from the visitor's spot, not from the visitor: the visitor's wandering must not send the visitor off */ o.home = d; o.off = d < 6.6 || !!o.off && d < 6.95; o.stay = Math.min(1, Math.max(0, (o.stay ?? 1) + (o.off ? -dt / 1.1 : dt / 2.5))); const e = (v) => v * v * (3 - 2 * v); shy = Math.min(e(o.stay), e(Math.min(1, Math.max(0, (d - 5.6) / 1)))); const k = (1 - shy) * .9 / (Math.hypot(x - eye.x, z - eye.z) || 1); x += (x - eye.x) * k; z += (z - eye.z) * k; y += (1 - shy) * .35; }
      o.at = [x, y, z]; o.inHall = hall; const vis = o.a * swap * shy * (1 - Math.min(1, Math.max(0, far - 26) / 8));
      o.m.uniforms.uA.value = bright * vis; o.mesh.visible = o.mesh.userData.solid.visible = vis > .01;
      pos.set(x, y, z); q.setFromAxisAngle(up, o.yaw); o.mesh.matrix.compose(pos, q, one); o.mesh.userData.solid.matrix.copy(o.mesh.matrix);
      // named when tapped, only while plainly there
      const th = o.thing; if (vis > .3 && W.cells.has(o.cell)) { th[0] = o.cell; th[1] = x; th[2] = z; } else { th[1] = th[2] = 1e6; }
    } }
  const toRoom = new THREE.Matrix4();
  // the Great Hall is a room and no cell, so its taps ask here
  const struck = (d, o) => { const l = Math.hypot(d.x, d.z) || 1e-6; for (const g of list) { if (!g.inHall || g.m.uniforms.uA.value < .25 || !g.mesh.visible) continue; const x = g.at[0] - o.x, z = g.at[2] - o.z, k = (x * d.x + z * d.z) / l, y = o.y + d.y * k / l - g.at[1]; if (k > 0 && k < 20 && Math.abs(x * d.z - z * d.x) / l < .5 && y > 0 && y < 2.2) return g.thing; } return null; };
  return Object.assign(G, { struck, pass, scene, group, things, step, list, blockedAt: (x, z) => near(x, z, { x: 1e6, z: 1e6 }),
    // in the castle's own frame; in a room, turned and moved into the room's frame first
    peeves: pv, cat, draw(renderer, cam, pl, gain = 1) { if (!list.some(o => o.mesh.visible) && !imesh.visible && !cat.walk.visible && !cat.sit.visible) return; if (pl) toRoom.set(pl.c, 0, -pl.s, -pl.o.x * pl.c + pl.o.z * pl.s, 0, 1, 0, -pl.o.y, pl.s, 0, pl.c, -pl.o.x * pl.s - pl.o.z * pl.c, 0, 0, 0, 1); else toRoom.identity(); group.matrix.copy(toRoom); group.updateMatrixWorld(true); for (const o of list) o.m.uniforms.uGain.value = gain; renderer.render(scene, cam); } });
}
