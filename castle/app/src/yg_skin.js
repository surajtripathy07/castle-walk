// What the ghosts are made of, and Peeves. One vertex shader moves bones, face and cloth; the ghosts are then drawn as pearl with the wall behind showing through, more at the hem than at the face, and Peeves as flesh and loud cloth.
import * as THREE from 'three';
const N_BONES = 19, SHAPES = 7;
const VERT = `precision highp sampler2D;
uniform mat4 uJ[${N_BONES}]; uniform vec3 uLo, uSize, uDragA, uDragB, uFall, uCrown; uniform sampler2D uMorph; uniform int uM; uniform float uFace[${SHAPES}], uLift[${SHAPES}], uFar, uT, uFlow, uTwist, uBlow, uTongue; uniform vec2 uLick; uniform mat4 uSpot;
attribute vec4 place, facing, skinIndex, skinWeight, blown; attribute vec2 strand;
varying vec3 vN, vV, vP, vB; varying vec2 vS, vC; varying float vAO, vLoose; flat varying float vMat;
vec3 turn(int s, int k) { int i = (s * 2 + k) * uM + gl_VertexID; return texelFetch(uMorph, ivec2(i & 255, i >> 8), 0).xyz; }
void main() { vec3 p = uLo + uSize * place.xyz; vec2 o = facing.xy / 127.5 - 1.; vec3 n = vec3(o, 1. - abs(o.x) - abs(o.y)); if (n.z < 0.) n.xy = (1. - abs(n.yx)) * vec2(n.x < 0. ? -1. : 1., n.y < 0. ? -1. : 1.); n = normalize(n);
  float l = place.w; vMat = facing.w; vAO = facing.z / 255.; vS = strand; vLoose = l; vP = p;
  if (gl_VertexID < uM) for (int s = 0; s < ${SHAPES}; s++) if (abs(uFace[s]) > .0001) { p += turn(s, 0) * uFace[s]; }
  if (gl_VertexID < uM) { vec3 d = vec3(0.); for (int s = 0; s < ${SHAPES}; s++) if (abs(uFace[s]) > .0001) d += turn(s, 1) * uFace[s] * uLift[s]; n = normalize(n + d); }
  if (uTongue > 0. && abs(vMat - 8.) < .5) { float k = smoothstep(uLick.x, uLick.y, p.z); p += vec3(0., -.010 * k - .024 * k * k, .036 * k) * uTongue; p.x *= 1. - .1 * k; }
  vB = n; p += blown.xyz * uFar * uBlow;
  if (l > .004 && uFlow > 0.) { vec3 k1 = vec3(3.1, 6.2, 2.3), k2 = vec3(-5.3, 9.1, 6.7); float a = dot(p, k1) - uT * 1.35, b = dot(p, k2) - uT * 2.1, A = .026 * l * uFlow, B = .011 * l * uFlow; vec3 out1 = normalize(vec3(n.x, 0., n.z) + 1e-4); p += out1 * (A * sin(a) + B * sin(b)); n = normalize(n - k1 * A * cos(a) - k2 * B * cos(b)); }
  mat4 M = uJ[int(skinIndex.x)] * skinWeight.x + uJ[int(skinIndex.y)] * skinWeight.y + uJ[int(skinIndex.z)] * skinWeight.z + uJ[int(skinIndex.w)] * skinWeight.w;
  vec3 q = (M * vec4(p, 1.)).xyz; n = mat3(M) * n; if (abs(vMat - 3.) < .5 && l > 0.) { float w = 0.; for (int i = 0; i < 4; i++) w += skinIndex[i] > 2.5 && skinIndex[i] < 5.5 ? skinWeight[i] : 0.; q += uFall * max(0., uCrown.y - p.y) * w; } float t = uTwist * l, c = cos(t), s = sin(t); q.xz = vec2(q.x * c + q.z * s, q.z * c - q.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); q += uDragA * l + uDragB * l * l;
  vC = (uSpot * vec4(q, 1.)).xz; vec4 w = modelViewMatrix * vec4(q, 1.); vN = normalMatrix * n; vV = w.xyz; gl_Position = projectionMatrix * w; }`;
const NOISE = `float hash(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(hash(i), hash(i + vec3(1., 0., 0.)), f.x), mix(hash(i + vec3(0., 1., 0.)), hash(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(hash(i + vec3(0., 0., 1.)), hash(i + vec3(1., 0., 1.)), f.x), mix(hash(i + vec3(0., 1., 1.)), hash(i + vec3(1., 1., 1.)), f.x), f.y), f.z); }`;
const HEAD = `uniform float uT, uA, uEye, uTop; uniform vec3 uGaze, uUp; uniform vec4 uWall; varying vec3 vN, vV, vP, vB; varying vec2 vS, vC; varying float vAO, vLoose; flat varying float vMat; ${NOISE}
bool is(float m) { return abs(vMat - m) < .5; }
float inside() { vec4 d = vec4(vC.x - uWall.x, uWall.y - vC.x, vC.y - uWall.z, uWall.w - vC.y); return min(min(d.x, d.y), min(d.z, d.w)); }
// hair and brows are cut into strands
bool bald() {
#ifndef FLESH
  if (vMat > 17.5) { float a = vS.y - .5, x = vS.x * 60. + a * 9., h = hash(vec3(floor(x), 3., 1.)); return h > 1.05 - 1.5 * a * a - .35 * vS.x || abs(a) > (.26 + .24 * h) * (1. - .5 * vS.x) || vS.x < .05 * h; }
  if (is(16.)) { float x = abs(vS.x - .5) * 2., s = vS.y * 74. - x * 9., h = hash(vec3(floor(s), step(.5, vS.x), 5.)); return x > .05 && (x > .50 + .50 * h || vV.z > -2.2 && abs(fract(s) - .5) > .46 - .20 * x || vS.y < .10); }
#endif
  if (is(3.)) { float u = vS.x * 200., id = floor(u + .001), f = (u - id) * 6., h = hash(vec3(floor(f), id, 7.)), e = abs(fract(f) - .5); return vS.y > .62 + .38 * h || e > .5 - .28 * vS.y * vS.y; } return false; }
// the hem is eaten away in slow tongues that climb
float hem() { float n = noise(vec3(vP.x * 5., vP.y * 3. - uT * .22, vP.z * 5.)) * .6 + noise(vec3(vP.x * 13., vP.y * 6. - uT * .45, vP.z * 13.)) * .4; return smoothstep(.0, .34, vP.y + .10 - n * .30); }
bool lens() { return is(10.); }
float veil() { return hem() * smoothstep(.0, .16, inside()) * smoothstep(.28, .60, -vV.z); }`;
// blood that has run: a ragged splash over the heart, and from it narrow runs of every length, each ending in a bead
const BLOOD = `float blood(vec2 q, float z) { q.x += .03; float r = noise(vec3(q * vec2(17., 24.), 1.)) * .55 + noise(vec3(q * vec2(47., 62.), 5.)) * .45, s = 0.;
  s = max(smoothstep(.0, .05, r - .13 - .60 * length((q - vec2(.0, .735)) / vec2(.125, .070))), smoothstep(.0, .05, r - .24 - .62 * length((q - vec2(.075, .655)) / vec2(.060, .040))));
  for (int k = 0; k < 2; k++) { float w = k == 0 ? .036 : .021, x = (q.x + .014 * (noise(vec3(q.y * 16., 2., float(k))) - .5)) / w + float(k) * .37, id = floor(x), h = hash(vec3(id, float(k), 9.) + 30.), g = hash(vec3(id, float(k), 4.) + 60.); if (g < .34 || abs(id + .5) * w > .125) continue;
    float top = .745 - .03 * h, t = (top - q.y) / (.08 + .30 * h * h), b = (t - .97) * (.08 + .30 * h * h) * 1.9 / w, half_ = mix(.30, .13, sqrt(clamp(t, 0., 1.))) * (.60 + .8 * noise(vec3(q.y * 70., id, 3.))) * smoothstep(-.02, .16, t), dx = abs(fract(x) - .5); s = max(s, max(smoothstep(.07, .0, dx - half_) * step(0., t) * step(t, .97), smoothstep(.30, .22, length(vec2(dx, b))))); }
  return s * smoothstep(-.02, .06, z); }`;
// only while the visitor fades: without it the visitor's far side shows through the near one
const SHELL = `#define FLESH
${HEAD}
void main() { if (bald() || smoothstep(.18, .4, -vV.z) * uA < .01) discard; gl_FragColor = vec4(0.); }`;
const PRE = `${HEAD}
void main() { if (lens() || bald() || veil() * uA < .03) discard; gl_FragColor = vec4(0.); }`;
// light is held a little above and to the left of whoever looks, so brow, nose and fold always read; shadows are blue-grey and lights nearly white, as in a pearl
const GHOST = `${HEAD} ${BLOOD} uniform float uGain, uGlow, uStain, uBlank, uHush;
void main() { float v = veil(); if (bald() || v * uA < .012) discard; vec3 V = normalize(-vV), N = normalize(vN); if (!gl_FrontFacing) N = -N; float nv = abs(dot(N, V)), rim = pow(1. - nv, 3.), y = vP.y / uTop;
  vec3 L = normalize(vec3(-.50, .62, .60)); float tone = .62, shine = .10, tight = 18., body = 1., ao = vAO, thick = 0.;
  if (vMat > 17.5) { tone = .46 + .10 * hash(vec3(floor(vS.x * 60. + vS.y * 9.), 2., 5.)); shine = .05; thick = 1.; } else if (is(17.) || is(0.)) { tone = .97; shine = .15; thick = 1.; tone *= .93 + .07 * noise(vP * 260.) + .07 * noise(vP * 60.); tone *= 1. - .34 * vS.x; shine += .25 * vS.x; tone *= 1. - .30 * vS.y; if (is(0.)) { float hand = smoothstep(.80, .72, y); tone *= 1. - .20 * hand; thick = 1. - .50 * hand; } }
  else if (is(1.)) tone = .66; else if (is(2.)) tone = .84; else if (is(3.) || is(16.)) { tone = is(16.) ? .86 : .80; shine = is(16.) ? .12 : .35; if (is(16.)) body = mix(.42, .85, smoothstep(.09, .03, abs(vS.x - .5) * 2.)); } else if (is(4.)) { tone = .62; shine = 1.1; tight = 40.; } else if (is(6.)) tone = .40; else if (is(7.)) { tone = .97; } else if (is(8.)) tone = .10; else if (is(9.)) { tone = 1.; shine = 1.6; tight = 60.; } else if (is(10.)) { tone = .5; shine = 1.4; tight = 50.; body = .22; } else if (is(11.)) tone = .50; else if (is(12.)) tone = .74; else if (is(13.)) tone = .34; else if (is(14.)) tone = .82; else if (is(15.)) tone = .98;
  if (is(1.) || is(2.) || is(11.) || is(12.) || is(14.)) { float w = noise(vP * vec3(340., 90., 340.)) + noise(vP * vec3(90., 340., 90.)) - 1.; tone *= 1. + .16 * w * smoothstep(2.6, .7, -vV.z); shine = .08; ao = mix(ao, 1., .30); }
  if (is(3.)) { float u = vS.x * 200., id = floor(u + .001), h = fract(sin(id * 12.9898 + floor((u - id) * 6.) * 4.1) * 43758.5); tone *= .62 + .62 * h; tone *= .85 + .3 * sin(vS.y * 9. + h * 20.); ao = mix(ao, 1., .15); if (vS.x < .004) { tone = .74; shine = .06; ao = vAO; } }
  if (is(15.)) { float l = smoothstep(.35, .5, abs(fract(vS.y * 26.) - .5)) * step(.10, vS.x) * step(vS.x, .90) * step(.3, noise(vec3(vS.x * 60., floor(vS.y * 26.) * 3., 1.))); tone *= 1. - .55 * l; }
  /* silver blood, wet still, run down the front of the visitor */
  if (uStain > 0. && (is(11.) || is(1.))) { float s = blood(vec2(vP.x, y), vP.z) * uStain, lip = 4. * s * (1. - s); s *= .78 + .22 * noise(vec3(vP.xy * 60., 3.)); tone = mix(tone, .96, s) * (1. - .45 * lip); shine = mix(shine, 1.7, s); tight = mix(tight, 46., s); thick = max(thick, .62 * s); }
  float d = dot(N, L), lit = clamp((d + .30) / 1.30, 0., 1.); lit *= lit * .55 + .45; float cav = mix(is(17.) || is(0.) || is(5.) ? .12 : .34, 1., smoothstep(.08, .92, ao)), hi = pow(max(dot(N, normalize(L + V)), 0.), tight) * shine;
  float e = tone * (lit * 1.0 + .26) * cav + hi * cav + rim * .30;
  if (is(5.)) { float a = acos(clamp(dot(normalize(vB), uGaze), -1., 1.)), iris = smoothstep(.46, .42, a), ring = iris * smoothstep(.34, .44, a), pup = smoothstep(.20, .16, a); e = (.80 * lit + .22) * mix(.55, 1., smoothstep(.2, .8, ao)); e = mix(e, .30 + .35 * uBlank, iris * (.75 - .55 * uBlank)); e = mix(e, .10, ring * .8 * (1. - .6 * uBlank)); e = mix(e, .035, pup * (1. - .55 * uBlank)); vec3 R = normalize(L + V); e += pow(max(dot(N, R), 0.), 260.) * 1.5 + pow(max(dot(N, normalize(vec3(.4, .3, .8) + V)), 0.), 90.) * .12; thick = 1.; }
  /* pearl: the light parts turn faintly from rose to green with the angle */
  vec3 c = mix(vec3(.20, .27, .39), vec3(.90, .96, 1.), smoothstep(-.06, .98, e)); c += max(e - 1., 0.) * vec3(.5, .55, .6); c *= mix(vec3(.94, 1.01, 1.03), vec3(1.02, .99, .985), smoothstep(.25, .95, nv)); c += vec3(.30, .42, .62) * rim * .35;
  float a = mix(.12, .52, smoothstep(.02, .72, y)); a = mix(a, .90, max(thick * .95, .72 * smoothstep(.76, .92, y))); a = min(1., a + rim * .25) * body; a *= 1. - .10 * noise(vec3(vP.xz * 4., vP.y * 3. - uT * .3));
  float edge = smoothstep(.40, .05, inside()); c += vec3(.35, .5, .7) * edge * .6; a *= v * uA;
  gl_FragColor = vec4(c * uGain * uGlow * (a + .20 * v * uA * body * (1. - a)), a); }`;
const IMP = `#define FLESH
${HEAD} uniform float uL, uWarm; uniform vec3 uP[19]; uniform vec3 uTorch, uCool, uAirLo, uAirSz, uFire, uSky; uniform mat4 uAir; uniform float uRoom, uHold; precision highp sampler3D; uniform sampler3D uAirA, uAirB;
void main() { float v = smoothstep(.18, .4, -vV.z) * uA; if (bald() || v < .01) discard; vec3 V = normalize(-vV), N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 c = uP[int(vMat + .5)]; float nv = abs(dot(N, V)), shine = .06, tight = 14.;
  if (is(17.) || is(0.)) { shine = .16; float r = noise(vP * vec3(60., 60., 60.)); c *= .90 + .18 * r; }
  if (is(12.)) c = mix(c, uP[9], smoothstep(-.15, .15, sin(vP.y * 105.)));
  if (is(14.)) c = mix(c, uP[8], smoothstep(-.2, .2, sin(atan(vP.x, vP.z) * 3. + vP.y * 95.)));
  if (is(2.)) { vec3 g = vP * vec3(17., 15., 17.); vec2 e = abs(fract(g.xy + .5 * g.z) - .5); float h = hash(floor(vec3(g.xy + .5 * g.z, 1.) + 40.)); c = mix(c, c * vec3(.50, .72, .95), step(.55, h) * .8); c *= 1. - .35 * smoothstep(.44, .49, max(e.x, e.y)); }
  if (is(4.)) { shine = 1.; tight = 40.; } if (is(6.)) { shine = .5; tight = 30.; } if (is(3.)) { float h = fract(sin(floor(vS.x * 200. + .5) * 12.9898) * 43758.5); c *= .6 + .8 * h; shine = .25; }
  if (!is(17.) && !is(0.) && !is(5.) && !is(4.)) c *= 1. + .10 * sin(vP.x * 900.) * sin(vP.y * 900.) * smoothstep(2.5, .7, -vV.z);
  if (is(5.)) { float a = acos(clamp(dot(normalize(vB), uGaze), -1., 1.)); c = mix(vec3(.80, .74, .58), vec3(.045, .016, .010), smoothstep(.60, .55, a)); c = mix(c, vec3(.004), smoothstep(.36, .30, a)); shine = 3.2; tight = 220.; }
  float cav = mix(.10, 1., smoothstep(.05, .95, vAO)), key = max((dot(N, uTorch) + .18) / 1.18, 0.), fill = max(dot(N, uCool), 0.), rim = pow(1. - nv, 3.);
  if (!is(17.) && !is(0.) && !is(5.)) { float grime = noise(vP * vec3(9., 7., 9.)) * .6 + noise(vP * 31.) * .4; c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .74) * (.52 + .62 * grime); }
  vec3 col = c * (vec3(1., .74, .48) * 1.45 * key + vec3(.36, .44, .62) * .50 * fill + vec3(.20, .17, .16)), T = uTorch;
  /* the same baked light that falls on the wall behind the visitor: which way the nearest fires lie, how strong, and what the windows let in */
  if (uRoom > 0.) { vec3 at = (uAir * vec4(vV, 1.)).xyz, n = mat3(uAir) * N; vec4 A = texture(uAirA, (at + n * .1 - uAirLo) / uAirSz), B = texture(uAirB, (at + n * .1 - uAirLo) / uAirSz); float l = length(A.xyz) + 1e-4, E = l + A.w, held = E / (E + uHold), d = l * held * 2.1, sl = length(B.xy) + 1e-4; d /= 1. + .5 * d; vec3 D = A.xyz / l, W = normalize(vec3(B.x, sl * .35, B.y)); T = normalize(D * mat3(uAir));
    vec3 room = uFire * vec3(1., .90, .84) * (A.w * held * 1.25 + d * 1.55 * max(0., (dot(n, D) + .7) / 1.7)) + uSky * (sl * max(0., dot(n, W) * .8 + .2) * .8 + B.z * (.6 + .4 * n.y) + B.w * .3) + vec3(.060, .069, .095) + vec3(.09, .08, .075) * (.4 + .6 * nv); float glare = max(room.r, max(room.g, room.b)); room = mix(room, vec3(dot(room, vec3(.3, .59, .11))), .38 * smoothstep(.5, 1.4, glare)) / (1. + .75 * max(0., glare - .8)); col = mix(col, c * room * 2.1, uRoom); }
  col *= cav; if (is(17.) || is(0.)) { float g = dot(N, T); col += c * vec3(.55, .12, .05) * smoothstep(.0, .5, g + .35) * smoothstep(.55, .0, g) * .30 * cav * max(col.r, .15) * 2.; }
  col += vec3(1., .86, .62) * pow(max(dot(N, normalize(T + V)), 0.), tight) * shine * cav * mix(1., .25 + 1.4 * min(.6, max(col.r, col.b) * 1.5), uRoom) + vec3(.42, .50, .60) * rim * mix(.20, .07, uRoom) * cav;
  if (uWarm > 0.) { float up = max(dot(N, normalize(vec3(.35, -.45, .7))), 0.); col = col * .75 + c * vec3(1., .60, .28) * uWarm * (.05 + 1.2 * up * up) * cav; }
  col *= uL; col = col / (1. + .25 * col); gl_FragColor = vec4(pow(col, vec3(.80)) * v, v); }`;
const V3 = (a) => new THREE.Vector3(...a), blend = { transparent: true, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
export const PAINTS = { plain: { 0: [.66, .47, .35], 1: [.24, .045, .045], 2: [.055, .125, .085], 3: [.10, .055, .03], 4: [.80, .56, .16], 6: [.05, .03, .025], 7: [.86, .80, .62], 8: [.52, .13, .12], 9: [.52, .38, .10], 11: [.55, .40, .11], 12: [.26, .06, .20], 13: [.03, .02, .02], 14: [.40, .055, .045], 15: [.8, .8, .7], 16: [.72, .23, .03], 17: [.66, .47, .35], 18: [.10, .055, .03], 10: [1, 1, 1], 5: [1, 1, 1] } };
const paint = (o) => Array.from({ length: 19 }, (_, i) => V3(o[i] || [.5, .5, .5]));
export function dress(F, { T, solid = false, stain = 0, blank = 0 } = {}) {
  const lick = new THREE.Vector2(9, -9); if (solid) { const { place, facing } = F.g.attributes, [z0, z1] = F.box[2]; for (let i = 0; i < place.count; i++) if (facing.array[i * 4 + 3] === 8) { const z = z0 + (z1 - z0) * place.array[i * 4 + 2] / 65535; lick.x = Math.min(lick.x, z); lick.y = Math.max(lick.y, z); } lick.x = (lick.x + lick.y) / 2; }
  const u = { uTongue: { value: 0 }, uLick: { value: lick }, uJ: { value: Array.from({ length: N_BONES }, () => new THREE.Matrix4()) }, uLo: { value: V3(F.box.map(b => b[0])) }, uSize: { value: V3(F.box.map(b => b[1] - b[0])) }, uDragA: { value: V3([0, 0, 0]) }, uDragB: { value: V3([0, 0, 0]) }, uMorph: { value: F.tex }, uM: { value: F.m }, uFace: { value: new Array(SHAPES).fill(0) }, uLift: { value: F.scale.map(s => 2 / s) }, uFar: { value: F.far }, uFall: { value: V3([0, 0, 0]) }, uCrown: { value: V3(F.eye) }, uT: T, uFlow: { value: 1 }, uTwist: { value: 0 }, uBlow: { value: 0 }, uSpot: { value: new THREE.Matrix4() }, uA: { value: 0 }, uEye: { value: F.eye[1] }, uTop: { value: F.eye[1] + .14 }, uGaze: { value: V3(F.gaze) }, uUp: { value: V3(F.up) }, uWall: { value: new THREE.Vector4(-1e6, 1e6, -1e6, 1e6) } };
  if (solid) Object.assign(u, { uL: { value: 1 }, uWarm: { value: 0 }, uP: { value: paint(PAINTS.plain) }, uTorch: { value: V3([.5, .62, .6]).normalize() }, uCool: { value: V3([-.8, .3, .3]).normalize() }, uRoom: { value: 0 }, uHold: { value: .3 }, uAir: { value: new THREE.Matrix4() }, uAirA: { value: null }, uAirB: { value: null }, uAirLo: { value: V3([0, 0, 0]) }, uAirSz: { value: V3([1, 1, 1]) }, uFire: { value: V3([1, .6, .3]) }, uSky: { value: V3([.3, .4, .62]) } }); else Object.assign(u, { uGain: { value: 1 }, uGlow: { value: 1 }, uStain: { value: stain }, uBlank: { value: blank }, uHush: { value: 0 } });
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: solid ? IMP : GHOST, uniforms: u, side: THREE.DoubleSide, depthWrite: solid, ...blend }), pre = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: solid ? SHELL : PRE, uniforms: u, side: THREE.DoubleSide, colorWrite: false });
  return { m, pre, u }; }
