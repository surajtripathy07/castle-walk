// The castle's ghosts, Peeves and the caretaker's cat: where each of them is, by the hour. What they look like and do is in yg_*.js.
// Each ghost keeps to a stretch of corridor of its own and drifts along it, now and then straying sideways through a wall; in the morning
// some of them, and at dusk all of them, go down to the Great Hall. Nick also comes to meet whoever walks in at the front.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { XMAS } from './season.js'; import { WITCH, passer, prankster, tinsel, GAUDY } from './xu_ghosts.js'; import { Spirit, ready, crosser, imp, toys, chill, paints, wrap } from './yg_spirits.js';

// every part is the same kind of geometry, so the merge accepts them: indexed, positions and normals, and how dark it is
function part(g, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], dim = 0, m = null } = {}) {
  if (g.attributes.uv) g.deleteAttribute('uv'); g.scale(...scale); g.rotateX(rot[0]); g.rotateZ(rot[2]); g.rotateY(rot[1]); g.translate(...at); if (m) g.applyMatrix4(m); if (!g.index) g.setIndex([...Array(g.attributes.position.count).keys()]);
  g.setAttribute('dim', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(dim), 1)); return g; }
const P = new THREE.Vector3();
// moves every corner and takes the normals again, so a fold or a brow catches the light
const warp = (g, f) => { const a = g.attributes.position; for (let i = 0; i < a.count; i++) { P.fromBufferAttribute(a, i); f(P, i); a.setXYZ(i, P.x, P.y, P.z); } g.computeVertexNormals(); return g; };
const PAINT = [[.6, .53, .46], [.33, .17, .08], [.11, .19, .12], [.2, .21, .13], [.035, .028, .025], [.9, .4, .07], [.62, .46, .17], [.1, .065, .04], [.27, .285, .31], [.95, .93, .62]];
const bone = (a, b, r0, r1, dim) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), g = new THREE.CylinderGeometry(r1, r0, l, 9, 1); g.translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(...a); return part(g, { dim }); };
const knob = (at, r, dim, sc = [1, 1, 1]) => part(new THREE.SphereGeometry(r, 10, 8), { at, scale: sc, dim });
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
// [figure, name, line, the corridors it keeps to, scale, speed, -, in the hall at breakfast]
const CAST = [
  ['nick', 'Nearly Headless Nick', 'He tips his hat, and his head goes with it. He seems used to that.', ['fat_lady_corridor', 'north7', 'paracelsus'], 1, .5, 0, true],
  ['friar', 'The Fat Friar', 'He drifts past beaming, as if you had done something kind.', ['ground_corridor', 'west_row0', 'link0', 'cloister'], 1, .4, 0, true],
  ['lady', 'The Grey Lady', 'She goes by without a sound and does not look round.', ['raven_lobby', 'north5'], 1.08, .38, .12, false],
  ['baron', 'The Bloody Baron', 'He looks at you and does not blink. The other ghosts keep out of his way.', ['dungeon_passage', 'dungeon_bend', 'dungeon_deep', 'dungeon_last'], 1.04, .33, 0, false],
  ['myrtle', 'Moaning Myrtle', 'She says nobody ever asks her how she is. Then she waits.', ['myrtle'], 1, 0, 0, false],
  ['binns', 'Professor Binns', 'Reading aloud to nobody, a page he must have turned a thousand times.', ['west1', 'link1', 'north1'], .93, .3, .28, false],
];
// Where they drift at mealtimes: lanes along the Great Hall's tables, in the castle's own frame.
const FRIAR = 29; // 10 m down the aisle from where Take me sets the visitor down (places.js)
const HALL = { x: [26, 70], z: [-19.5, -13, -6.5, -16.3, -9.7], y: 0 };
if (XMAS) { HALL.z = [-18.85, -12.2, -7.15, -13.8, -18.85]; /* between the tables, not along them */ CAST.push(WITCH); }
// Where Nick crosses the visitor's way on the ordinary first walk.
const MEETS = ['entrance_hall', 'front_gallery1', 'gallery1', 'north1', 'west1'], STAIR = [-5.8, 1.6, -29, -15.4], ENTRANCE = { y0: 0, inner: [-5.5, 5.5, -28.6, -.4] }; // the Entrance Hall is part of the Great Hall's finished room, so it is no cell of the map
// The corridor's own baked light, as src/shade.js reads it for the stone, for whichever loaded piece of the castle the visitor is in.
const SKY = { night: [.26, .33, .50], morning: [.92, .95, 1.0], dusk: [.70, .52, .44] };
const airOf = (places) => { let had = null; return (u, at, w, dt) => { let best = null, size = 1e12; for (const pl of places.values()) { const m = pl.group?.children[0]?.material?.uniforms; if (!m?.uA?.value || !m.uSz) continue; const a = m.uLo.value, s = m.uSz.value, y = at[1] + 1; if (at[0] < a.x || at[0] > a.x + s.x || at[2] < a.z || at[2] > a.z + s.z || y < a.y || y > a.y + s.y) continue; const n = s.x * s.y * s.z; if (n < size) { size = n; best = m; } }
  if (best && best !== had) { had = best; u.uAirA.value = best.uA.value; u.uAirB.value = best.uB.value; u.uAirLo.value.copy(best.uLo.value); u.uAirSz.value.copy(best.uSz.value); u.uFire.value.copy(best.uFire.value); u.uHold.value = best.uWear.value.x; } if (!best) had = u.uAirA.value = u.uAirB.value = null; /* a volume kept after its corridor is dropped would be made anew, empty, and never freed */ u.uRoom.value = best ? 1 : 0;
  const m = w('morning'), d = w('dusk'); for (let i = 0; i < 3; i++) u.uSky.value.setComponent(i, SKY.night[i] * (1 - m - d) + SKY.morning[i] * m + SKY.dusk[i] * d); }; };
export function makeGhosts({ W, places, calm, doors, landmarks, jingle, suit }) {
  const scene = new THREE.Scene(), group = new THREE.Group(); scene.add(group); group.matrixAutoUpdate = false;
  const node = new Map(W.map.nodes.map(n => [n.id, n])), list = [], things = [];
  // a corridor's line down its middle, two metres short of each end; the pieces joined end to nearest end
  const line = (ids) => { const pts = []; for (const id of ids) { const b = node.get(id).bounds, cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, along = b.x1 - b.x0 > b.z1 - b.z0, e = [along ? [b.x0 + 2, cz] : [cx, b.z0 + 2], along ? [b.x1 - 2, cz] : [cx, b.z1 - 2]], last = pts.at(-1); if (last && Math.hypot(e[1][0] - last[0], e[1][1] - last[1]) < Math.hypot(e[0][0] - last[0], e[0][1] - last[1])) e.reverse(); for (const p of e) pts.push([p[0], p[1], b.y0, id, along]); } const s = [0]; for (let i = 1; i < pts.length; i++) s.push(s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, s, L: s.at(-1) }; };
  const T = { value: 0 }, air_ = airOf(places);
  const first = ready(group, T);
  CAST.forEach(([fig, name, say, route, sc, speed, , breakfast], i) => { const who = new Spirit(group, fig, { T, calm, scale: sc, seed: i * 1.7 + .3 });
    const thing = [route.find(id => W.cells.has(id)) /* some ways of the map lie inside a finished room and are no cell */, 1e6, 1e6, .45, 1.75 * sc + .4, name, say]; things.push(thing);
    list.push({ fig, who, mesh: who.mesh, m: who.m, line: line(route), speed: speed * (calm ? .35 : 1), u: (i * 37.7) % 1, dir: 1, seed: i * 1.7 + .3, breakfast, thing, at: [0, 0, 0], yaw: 0, a: 0, vis: 0, inHall: false, cell: route[0] });
  });
  // Peeves keeps by the visitor's suit of armour and will not leave it alone
  const cellOf = (x, y, z) => W.map.nodes.find(n => { const b = n.bounds; return b && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && y >= b.y0 - .5 && y < b.y1; });
  const haunt = Object.fromEntries(Object.entries(HAUNT).map(([h, name]) => { const l = W.map.landmarks.find(m => m.name === name), n = l && cellOf(l.x, l.y + .5, l.z); if (!l || !n) return [h, null]; const b = n.bounds, cl = (v, a, c) => Math.min(c - 1.3, Math.max(a + 1.3, v)); /* the armour stands against a wall: the visitor keeps out in the corridor's air, not in the stone over it */ return [h, { name, lx: l.x, lz: l.z, x: cl(l.x, b.x0, b.x1), z: cl(l.z, b.z0, b.z1), y: b.y0, top: b.y1, cell: n.id, b }]; }));
  const prank = XMAS ? prankster(calm) : null, pass = XMAS ? passer({ cellOf, doors, calm }) : null, meet = calm ? null : crosser({ cellOf: (id) => id === 'entrance_hall' ? ENTRANCE : W.cells.get(id), doors: [...doors, ...[...W.links.values()].filter(L => [L.l.from, L.l.to].includes('entrance_hall') && L.l.points).flatMap(L => L.l.points.map(at => ({ at }))), { at: [0, 0, 0] }, { at: [5.8, 0, -13] }], cells: MEETS, solid: [STAIR] }), jester = new Spirit(group, 'peeves', { T, calm, scale: 1.1, seed: .4 }), roomy = [...W.cells.values()].filter(c => c.inner && Math.min(c.inner[1] - c.inner[0], c.inner[3] - c.inner[2]) > 2), wit = imp({ calm, box: (e) => { const c = roomy.find(c => Math.abs(e.y - 1.6 - c.y0) < 1 && e.x > c.inner[0] && e.x < c.inner[1] && e.z > c.inner[2] && e.z < c.inner[3]); return c && { x0: c.inner[0], x1: c.inner[1], z0: c.inner[2], z1: c.inner[3] }; } }), air = toys(group), cold = chill(scene, T);
  const festoon = XMAS ? new THREE.Mesh(mergeGeometries(tinsel({ part })).scale(1.25, 1.25, 1.25).translate(0, -.035, 0), new THREE.ShaderMaterial({ vertexShader: IMPV, fragmentShader: IMPF, transparent: true, uniforms: { uA: jester.m.uniforms.uA, uL: { value: 1 }, uStep: { value: 0 }, uGait: { value: 0 }, uWarm: { value: .8 }, uP: { value: GAUDY.map(c => new THREE.Vector3(...c)) } } })) : null;
  if (festoon) { festoon.frustumCulled = false; festoon.matrixAutoUpdate = false; festoon.visible = false; group.add(festoon); }
  const pv = { who: jester, wit, mesh: jester.mesh, m: jester.m, at: [0, 0, 0], a: 0, yaw: 0, thing: [haunt.night?.cell || 'great_hall', 1e6, 1e6, .5, 1.3, 'Peeves', 'He drums on the helmet with both fists, then hangs there grinning, as if somebody else did it.'], cell: null };
  things.push(pv.thing);
  // the cat: up and down the corridors by the caretaker's office, at floor level; when the visitor comes within 8 m she sits and stares, then goes on
  const cm = new THREE.ShaderMaterial({ vertexShader: IMPV, fragmentShader: IMPF, transparent: true, uniforms: { uP: { value: PAINT.map(c => new THREE.Vector3(...c)) }, uWarm: { value: 0 }, uA: { value: 0 }, uL: { value: 1 }, uStep: { value: 0 }, uGait: { value: 0 } } });
  const cg = (sit) => { const g = mergeGeometries(puss(sit)); g.scale(1.15, 1.15, 1.15); return g; }, cat = { walk: new THREE.Mesh(cg(false), cm), sit: new THREE.Mesh(cg(true), cm), m: cm, line: line(CAT.route), u: .3, dir: 1, a: 0, yaw: 0, sat: 0, rest: 0, step: 0, at: [0, 0, 0], cell: CAT.route[0],
    thing: [CAT.route[0], 1e6, 1e6, .35, .45, CAT.name, CAT.say] };
  for (const x of [cat.walk, cat.sit]) { x.frustumCulled = false; x.matrixAutoUpdate = false; group.add(x); } things.push(cat.thing);
  const shut = (x, z) => doors.some(l => Math.hypot(l.at[0] - x, l.at[2] - z) < 1.2), named = (x, z) => landmarks.some(p => Math.hypot(p[0] - x, p[1] - z) < 1.6); /* a tap there belongs to what stands there */
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), E = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
  // hour: [a, b, t] from the clock; how many of them are at table, and how bright they are
  let awake = 0, look = null; const G = { hold: null, meet }; function step(dt, time, hour, eye) { if (G.hold != null) time = G.hold; const mv = G.hold != null ? 0 : dt; awake += dt; const you = { x: eye.x, y: eye.y, z: eye.z, unseen: eye.unseen, t: time }, seen = eye.unseen ? null : you, fetchable = (x, y, z) => awake > 2.5 && Math.abs(eye.y - 1.6 - y) < 7 && Math.hypot(eye.x - x, eye.z - z) < 60;
    T.value = calm ? 0 : time; const w = (h) => (hour[0] === h ? 1 - hour[2] : 0) + (hour[1] === h ? hour[2] : 0), bright = .97 * w('night') + .80 * w('morning') + .90 * w('dusk');
    { const hn = hour[2] < .5 ? hour[0] : hour[1], H = haunt[hn] || haunt.night; if (H && !H.on) { const s = suit?.(H.name); /* once its place is built, the visitor keeps to the real suit nearest the visitor's story's spot */ const n = s && cellOf(s.at.x + s.fwd.x * 1.5, s.at.y + .5, s.at.z + s.fwd.z * 1.5); if (n) { const cl = (v, a, c) => Math.min(c - 1.3, Math.max(a + 1.3, v)); H.on = s; H.b = n.bounds; H.cell = n.id; H.y = n.bounds.y0; H.top = n.bounds.y1; { const i = W.cells.get(n.id)?.inner, f = s.fwd; /* how far the wall's own face stands before the visitor's helmet */ H.face = !i ? 0 : Math.abs(f.x) > Math.abs(f.z) ? (f.x > 0 ? i[0] - s.helm.x : s.helm.x - i[1]) : f.z > 0 ? i[2] - s.helm.z : s.helm.z - i[3]; } H.lx = s.at.x; H.lz = s.at.z; H.x = cl(s.at.x, H.b.x0, H.b.x1); H.z = cl(s.at.z, H.b.z0, H.b.z1); } } if (H) { const o = pv, who = jester; if (fetchable(H.x, H.y, H.z)) who.fetch(); const I = wit.step(mv, time, H, you, who, look); let { x, y, z } = I;
      /* at Christmas the visitor is in the suit until its song is over, and bursts out of the top of it */ H.hid = I.a < .9; const X = prank?.(H, x, y + 1.2, z, eye, mv, time); if (X) { x = X.x; z = X.z; y = X.loose ? wit.over_you(x, X.y, z, you, H.top) : X.y; if (!X.a) { who.act = null; wit.hush(1.0); } }
      const toEye = Math.hypot(eye.x - x, eye.z - z); let yaw = X && !eye.unseen && toEye < 12 ? Math.atan2(eye.x - x, eye.z - z) : I.yaw; if (X && X.a) { const f = H.on.fwd, out = Math.atan2(f.x, f.z), off = wrap(yaw - out), m = (x - H.on.helm.x) * f.x + (z - H.on.helm.z) * f.z - H.face < 1.1 ? .8 : Math.PI; /* close to the wall the visitor never turns side on to it: an arm would go in */ yaw = out + Math.max(-m, Math.min(m, off)); if (m < 1) { const now = wrap(o.yaw - out); if (Math.abs(now) > m && X.a < 1) o.yaw = out + Math.sign(now) * m; } } o.yaw = X ? o.yaw + wrap(yaw - o.yaw) * Math.min(1, dt * 5) : yaw;
      if (jingle && !calm && toEye < 6 && o.a > .5 && time > (o.rang || 0)) { o.rang = time + 2.5 + 3 * Math.abs(Math.sin(time * 7.3)); jingle(Math.max(0, 1 - toEye / 6)); } /* the visitor's hat's bells, faint, as the visitor goes by */
      const far = Math.hypot(eye.x - x, eye.y - y, eye.z - z), free = !X || Math.abs(X.rx - 2 * Math.PI) < .05, want = far < .5 ? 0 : 1; o.a += (want - o.a) * Math.min(1, dt * 4); const vis = o.a * (1 - Math.min(1, Math.max(0, far - 30) / 8)) * (X ? X.a * (free ? I.a : 1) : I.a);
      o.at = [x, y, z]; o.cell = H.cell; o.drum = !X && I.drum && vis > .01 ? [H.lx, H.lz] : null; const lit = .92 + .30 * (w('morning') + .6 * w('dusk')); if (who.F) { who.u.uL.value = 1; air_(who.u, o.at, w, dt); if (XMAS && !who.dyed) { who.dyed = true; paints(who.u); who.u.uWarm.value = .25; } }
      let drum = null; if (o.drum) { const s = H.on?.helm || { x: H.x, y: H.y + 1.75, z: H.z }, dx = s.x - x, dz = s.z - z, c = Math.cos(-o.yaw), n = Math.sin(-o.yaw); drum = [(dx * c + dz * n) / 1.1, (s.y - y) / 1.1 + .55, Math.max(.2, (dz * c - dx * n) / 1.1 - .12)]; }
      who.place(dt, time, x, y, z, o.yaw, vis, { eye: seen, d: far, rx: X ? X.rx + (free ? I.rx : 0) : I.rx, flip: free ? I.flip : 0, mid: .5, size: X ? X.size.x : I.size, sit: I.sit, drum }); air.step(mv, time, who, you, H.y);
      if (festoon) { festoon.visible = who.mesh.visible; if (who.F) festoon.matrix.multiplyMatrices(who.mesh.matrix, who.u.uJ.value[2]); }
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
      const who = o.who, way = o.fig === 'witch' ? meet?.on ? null : pass.step(mv, eye, w('night')) : o.fig === 'nick' ? meet?.step(mv, you, look, who) : null; if (o.fig === 'witch' && !way) { if (pass.near?.(eye)) who.fetch(); o.a = o.vis = 0; who.mesh.visible = false; o.thing[1] = o.thing[2] = 1e6; continue; }
      const atTable = way ? 0 : w('dusk') + (o.breakfast ? w('morning') : 0) + (XMAS && o.thing[5] === 'The Fat Friar' ? w('night') : 0), hall = atTable > .5, swap = Math.min(1, Math.abs(atTable - .5) * 4);
      const near = Math.hypot(eye.x - o.at[0], eye.y - 1.6 - o.at[1], eye.z - o.at[2]), pace = who.mind(mv, near, o.vis > .4 && seen && near < 14); const L = o.line; o.u += o.dir * o.speed * pace * mv / L.L; if (o.u > 1) { o.u = 1; o.dir = -1; } if (o.u < 0) { o.u = 0; o.dir = 1; }
      let x, z, y, yaw, wall = null;
      if (way) { x = way.x; y = way.y; z = way.z; yaw = way.yaw; o.cell = way.cell; wall = way.wall; if (!o.crossing) { o.a = 1; o.yaw = yaw; } }
      else if (o.fig === 'myrtle') { const M = W.rooms.myrtle, k = .5 - .5 * Math.cos(time * .10), t = Math.cos(time * .10 + 1); x = M.stall[0] - .5 - 3.6 * k; z = M.stall[1] + .5 + 1.7 * k; y = M.y + .85 - .45 * k; yaw = near < 9 && seen ? Math.atan2(eye.x - x, eye.z - z) : .6 * t; }
      else if (hall) { const k = (Math.sin(time * o.speed * .06 + o.seed * 3) + 1) / 2, lane = HALL.z[(o.seed * 7 | 0) % HALL.z.length]; x = HALL.x[0] + (HALL.x[1] - HALL.x[0]) * k; z = lane + Math.sin(time * .11 + o.seed) * .9; y = HALL.y; yaw = Math.cos(time * o.speed * .06 + o.seed * 3) > 0 ? Math.PI / 2 : -Math.PI / 2; o.cell = 'great_hall'; if (XMAS && o.thing[5] === 'The Fat Friar') { x = FRIAR + .9 * Math.sin(time * .13); z = -13 + .9 * Math.sin(time * .19); y = .30; yaw = Math.atan2(eye.x - x, eye.z - z); } }
      else { const d = o.u * L.L; let i = 1; while (i < L.s.length - 1 && L.s[i] < d) i++; const a = L.pts[i - 1], b = L.pts[i], t = (d - L.s[i - 1]) / Math.max(1e-6, L.s[i] - L.s[i - 1]), dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz) || 1;
        // sideways now and then far enough to pass into the wall and out again
        const side = Math.sin(time * .09 + o.seed * 5) * 1.1 + Math.max(0, Math.sin(time * .023 + o.seed * 11)) ** 6 * 3.4 * Math.sign(Math.sin(o.seed * 13));
        x = a[0] + dx * t - dz / n * side; z = a[1] + dz * t + dx / n * side; y = a[2] + (b[2] - a[2]) * t; yaw = Math.atan2(dx * o.dir, dz * o.dir); o.cell = t < .5 ? a[3] : b[3]; o.along = [dx / n, dz / n, a[0] + dx * t, a[1] + dz * t, side]; const I = W.cells.get(o.cell)?.inner; if (I) wall = Math.abs(dx) > Math.abs(dz) ? [-1e6, 1e6, I[2], I[3]] : [I[0], I[1], -1e6, 1e6]; }
      if (o.crossing && !way) o.a = 0; o.crossing = !!way;
      y += .12 + Math.sin(time * .8 + o.seed) * (calm ? 0 : .04); /* a hand's breadth off the floor */
      if (fetchable(x, y, z) || o.fig === 'nick' && fetchable(0, 0, -14)) who.fetch(); if (who.busy > .5 && seen && !way) yaw = Math.atan2(eye.x - x, eye.z - z);
      const blocked = !way && !hall && shut(x, z), far = Math.hypot(eye.x - x, eye.y - y - 1, eye.z - z), want = blocked || far > 34 || way?.fade ? 0 : 1;
      o.a += (want - o.a) * Math.min(1, dt * (want ? .9 : 2.5)); if (o.faceYaw != null) yaw = o.faceYaw; /* a test turns one to face the camera */ o.yaw += wrap(yaw - o.yaw) * Math.min(1, dt * (way ? 3 : who.busy ? 1.9 : 1.1));
      let shy = 1; if (XMAS && hall && o.thing[5] === 'The Fat Friar') { const d = Math.hypot(eye.x - FRIAR, eye.z + 13); /* from the visitor's spot, not from the visitor: the visitor's wandering must not send the visitor off */ o.home = d; o.off = d < 6.6 || !!o.off && d < 6.95; o.stay = Math.min(1, Math.max(0, (o.stay ?? 1) + (o.off ? -dt / 1.1 : dt / 2.5))); const e = (v) => v * v * (3 - 2 * v); shy = Math.min(e(o.stay), e(Math.min(1, Math.max(0, (d - 5.6) / 1)))); const k = (1 - shy) * .9 / (Math.hypot(x - eye.x, z - eye.z) || 1); x += (x - eye.x) * k; z += (z - eye.z) * k; y += (1 - shy) * .35; }
      o.at = [x, y, z]; o.inHall = hall && !way || way?.cell === 'entrance_hall'; const vis = o.a * apart(o, x, z) * (way || o.fig === 'myrtle' ? 1 : swap) * shy * (1 - Math.min(1, Math.max(0, far - 26) / 8));
      o.vis = bright * vis; who.place(dt, time, x, y, z, o.yaw, o.vis, { eye: seen, d: far, wall });
      // named when tapped, only while plainly there
      const th = o.thing; if (vis > .3 && W.cells.has(o.cell) && !named(x, z)) { th[0] = o.cell; th[1] = x; th[2] = z; } else { th[1] = th[2] = 1e6; }
    } cold.step(dt, list, you); }
  // two of them in one spot read as a tangle, so whoever is in Nick's way fades until the visitor is by
  const apart = (o, x, z) => { if (o.fig === 'nick') return 1; const n = list.find(q => q.fig === 'nick'); return n && n.vis > .05 && n.cell === o.cell ? Math.min(1, Math.max(0, (Math.hypot(n.at[0] - x, n.at[2] - z) - .9) / 1.1)) : 1; };
  const toRoom = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), 1), view = new THREE.Frustum(), pv4 = new THREE.Matrix4(); const frame = (pl) => { if (pl) toRoom.set(pl.c, 0, -pl.s, -pl.o.x * pl.c + pl.o.z * pl.s, 0, 1, 0, -pl.o.y, pl.s, 0, pl.c, -pl.o.x * pl.s - pl.o.z * pl.c, 0, 0, 0, 1); else toRoom.identity(); }, ahead = (cam, pl) => { frame(pl); return cam.getWorldDirection(new THREE.Vector3()).transformDirection(pv4.copy(toRoom).invert()); };
  // the Great Hall is a room and no cell, so its taps ask here
  const struck = (d, o) => { const l = Math.hypot(d.x, d.z) || 1e-6; for (const g of list) { if (!g.inHall || g.m.uniforms.uA.value < .25 || !g.mesh.visible) continue; const x = g.at[0] - o.x, z = g.at[2] - o.z, k = (x * d.x + z * d.z) / l, y = o.y + d.y * k / l - g.at[1]; if (k > 0 && k < 20 && Math.abs(x * d.z - z * d.x) / l < .5 && y > 0 && y < 2.2) return g.thing; } return null; };
  return Object.assign(G, { struck, pass, scene, first, group, things, step, list, blockedAt: shut,
    // in the castle's own frame; in a room, turned and moved into the room's frame first
    peeves: pv, cat, draw(renderer, cam, pl, gain = 1) { if (!list.some(o => o.mesh.visible) && !pv.mesh.visible && !air.mesh.visible && !cat.walk.visible && !cat.sit.visible) return look = ahead(cam, pl); frame(pl); group.matrix.copy(toRoom); group.updateMatrixWorld(true); if (pv.who.u?.uAir) pv.who.u.uAir.value.copy(group.matrixWorld).invert().multiply(cam.matrixWorld); look = ahead(cam, pl); view.setFromProjectionMatrix(pv4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const o of [...list, pv]) { o.m.uniforms.uGain.value = gain; if (!o.mesh.visible) continue; const e = o.mesh.matrixWorld.elements, on = view.intersectsSphere(ball.set(ball.center.set(e[12] + e[4] * .9, e[13] + e[5] * .9, e[14] + e[6] * .9), 1.5)); for (const c of o.mesh.children) c.visible = on; } renderer.render(scene, cam); } });
}
