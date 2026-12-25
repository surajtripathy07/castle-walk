// A dormitory at the top of a stair: boys.html is Harry's, girls.html the girls'. Same engine, light and moods as the common room (main.js);
// geo.js and shaders.js are bundled against dlayout.js here. ?v= carries the mood across from the common room.
import * as THREE from 'three';
import * as L from './dlayout.js';
import { WHO } from './who.js';
import * as S from './shaders.js';
import * as Pst from './post.js';
import * as GEO from './geo.js';
import * as DG from './dgeo.js';
import { placements, doorFrame, DOOR_OPEN } from './dscene.js';
import { makeSound } from './sound.js';
import { makeSpiral } from './spiral.js';
import { makeGround } from './dground.js';
import { dress, SNOWY } from './xq_dorm.js';

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// The same two nights as the common room, where the light group that is the fire there is the landing's candle here: rain has the lamp and candles lit, night leaves it to the moon and two low candles.
// Exposure, bloom, vignette and grade are the common room's exactly, so nothing shifts on the stair where one room takes over from the other; gradeIn is the grade once the visitor is inside.
const LOOKS = {
  rain: { exposure: 2.5, fire: 1, fireCol: [1, .56, .24], fireK: 14, lamp: 1, lampCol: [1, .62, .32], lampK: 150, candle: 1.5, sky: 45, skyCol: [.22, .30, .52], moon: 0, moonCol: [.42, .58, 1], rain: 1, snow: 0, fog: .006, bloom: .15, vig: .85, grade: .55, gradeIn: .4 },
  night: { exposure: 3.4, fire: 1, fireCol: [1, .56, .24], fireK: 70, lamp: 0, lampCol: [1, .56, .24], lampK: 60, candle: .45, sky: 130, skyCol: [.20, .30, .62], moon: 3, moonCol: [.40, .56, 1], rain: 0, snow: 0, fog: .04, bloom: .17, vig: .9, grade: .5, gradeIn: .5 } };
const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const EYE = 1.62, DOOR = L.DOORS.stair;

export async function start(HX) {
  const $ = HX.$, Q = HX.query, shot = Q.has('shot'), reduced = reducedMotion() || Q.has('reduced'), hi = Q.has('lo') ? false : !HX.small, alone = !!HX.alone;
  const MOOD = LOOKS[Q.get('v')] ? Q.get('v') : 'rain', LOOK = { ...LOOKS[MOOD] }, renderer = HX.renderer, canvas = HX.canvas, gl = renderer.getContext(), A = HX.assets, geo = (n, ...a) => HX.geo(n, ...a);
  if (HX.xmas) Object.assign(LOOK, SNOWY);
  const maxA = renderer.capabilities.getMaxAnisotropy(), tex = async (k, { mip = true, wrap = THREE.RepeatWrapping, half = false } = {}) => { const bmp = await HX.bitmap(A[k], { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(half ? { resizeWidth: 512, resizeHeight: 512, resizeQuality: 'high' } : {}) }), t = new THREE.Texture(bmp); t.flipY = false; t.wrapS = t.wrapT = wrap; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = Math.min(hi ? 8 : 4, maxA); t.needsUpdate = true; await HX.upload(t, bmp); return t; };
  // On a phone the maps that are never seen close are kept at half size. Not the stone: the stair must look the same from both rooms.
  const tn = ['rock_d', 'rock_n', 'wood_d', 'wood_n', 'floor_d', 'floor_n', 'cloth_n', 'wool_n'], SMALL = hi ? [] : ['wood_n', 'floor_d', 'floor_n', 'cloth_n'], X = {}; for (const k of tn) { X[k] = await tex(k, { half: SMALL.includes(k) }); await HX.turn('textures'); }
  const floorMap = await tex('floorMap', { mip: false, wrap: THREE.ClampToEdgeWrapping });
  const raw = new Uint16Array(A.vol.slice().buffer), third = raw.length / 4, vol = async (off) => { const t = new THREE.Data3DTexture(raw.slice(off, off + third), ...L.VOL.n); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; await HX.upload(t); return t; };
  const cv = (c) => { const t = new THREE.CanvasTexture(c); t.flipY = false; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, maxA); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; };
  const posterT = cv(drawPoster()), noise = await HX.noise(); await HX.turn('pictures');

  const v3 = (a, k = 1) => new THREE.Vector3(...a).multiplyScalar(k);
  const U = { uNoise: noise, uTime: 0, uVolF: await vol(0), uVolL: await vol(third), uVolS: await vol(2 * third), uVolC: await vol(3 * third), uFire: 1, uFlare: 0, uSway: new THREE.Vector2(), uLampK: 1, uSkyK: 1, uMoonK: 0, uRain: 0, uSnow: 0, uXm: HX.xmas ? 1 : 0, uCandle: 1, uFireCol: new THREE.Vector3(), uLampCol: new THREE.Vector3(), uSkyCol: new THREE.Vector3(), uMoonCol: new THREE.Vector3(), uMoonDir: v3(L.MOON), uRefl: null, uEnv: null, uFloorMap: floorMap, uFloorMax: new THREE.Vector4(...A.floorMax), uTex: posterT, uWool: X.wool_n, uCloth: X.cloth_n, uRes: new THREE.Vector2(), uFlip: 1, uCapture: 0, uPxH: 900, uInvVP: new THREE.Matrix4(), uProj: new THREE.Matrix4(), uCam: new THREE.Vector3(), uFog: .03, uDepth: null, uVRes: new THREE.Vector2(), uNF: new THREE.Vector2(.05, 40), uExp: 1, uBloomK: .15, uFade: 1, uVig: .85, uWarmGrade: .5, uSlide: 0, uOpenWin: 0, uLight: 0 }, G = {}; for (const k in U) G[k] = { value: U[k] };
  const mat = (vs, fs, o = {}, defines = {}, own = {}) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: vs, fragmentShader: fs, defines, side: THREE.DoubleSide, ...o }); m.uniforms = { ...G, ...own }; return m; };
  const surf = (KIND, D, N, def = {}) => mat(S.surfVert, S.surfFrag, {}, { KIND, TINT: 'vec3(.62,.46,.34)', ...def }, { uDiff: { value: D }, uNor: { value: N } });
  const simple = (c, r) => surf(3, X.rock_d, X.rock_n, { SIMPLE: `vec3(${c})`, SROUGH: r });
  const hang = (tint, def = {}) => mat(S.surfVert, S.surfFrag, {}, { KIND: 14, TINT: tint, USE_UV: 1, ...def }, { uDiff: { value: X.rock_d }, uNor: { value: X.rock_n } });
  const M = { wall: surf(0, X.rock_d, X.rock_n), stone: surf(1, X.rock_d, X.rock_n), wood: surf(2, X.wood_d, X.wood_n, { TINT: 'vec3(.50,.40,.30)' }), dark: surf(2, X.wood_d, X.wood_n, { TINT: 'vec3(.34,.22,.15)' }), pale: surf(2, X.wood_d, X.wood_n, { TINT: 'vec3(.62,.42,.25)' }), beam: surf(2, X.wood_d, X.wood_n, { TINT: 'vec3(.52,.44,.35)', BEAM: 1 }), iron: surf(3, X.rock_d, X.rock_n), brass: surf(3, X.rock_d, X.rock_n, { BRASS: 1 }), silver: surf(3, X.rock_d, X.rock_n, { SILVER: 1 }), floor: surf(4, X.floor_d, X.floor_n), book: surf(6, X.rock_d, X.rock_n), paper: surf(7, X.rock_d, X.rock_n, { USE_UV: 1 }), planks: surf(9, X.wood_d, X.wood_n, { CONE: 1 }), hang: WHO === 'girls' ? hang('vec3(.20,.115,.030)', { MATT: 1 }) : hang('vec3(.115,.013,.015)'), cover: hang('vec3(.12,.028,.022)', { QUILT: 1, ...(WHO === 'girls' ? { PATCH: 1 } : {}) }), linen: simple('.52,.49,.43', '.9'), clay: simple('.30,.14,.08', '.8'), plant: simple('.16,.19,.14', '.7'), wicker: simple('.13,.08,.04', '.85'), ginger: simple('mix(vec3(.15,.058,.018),vec3(.10,.036,.012),nz(vL.xz*2.3+vL.y*3.).r)*(.75+.5*nz(vL.xz*24.+vL.y*11.).g)', '.95'), cushion: hang('vec3(.15,.035,.03)', { QUILT: 1 }), loose: hang('vec3(.25,.14,.035)', { QUILT: 1 }), wax: surf(3, X.rock_d, X.rock_n, { WAX: 1, SIMPLE: 'vec3(.7,.6,.42)', SROUGH: '.45' }), lampGlass: surf(3, X.rock_d, X.rock_n, { LAMPGLASS: 1, SIMPLE: 'vec3(.02)', SROUGH: '.05' }) };
  M.glass = mat(S.glassVert, S.glassFrag, {}, {});
  // Materials for a stair well (uStair in shaders.js). Its candles burn whatever the mood or the lamp does, so the way is always lit and always the same.
  const ALWAYS = { uCandle: { value: 1 } }, stairMats = (x, z, a, y) => { const own = { uStair: { value: new THREE.Vector4(x, z, a, y) } }, sm = (KIND, def) => mat(S.surfVert, S.surfFrag, {}, { KIND, TINT: 'vec3(1.)', STAIR: 1, ...def }, { uDiff: { value: X.rock_d }, uNor: { value: X.rock_n }, ...own, ...ALWAYS }); return { stone: sm(1), steps: sm(1, { STEPS: 1 }), wax: sm(3, { WAX: 1, SIMPLE: 'vec3(.7,.6,.42)', SROUGH: '.45' }), dish: sm(3, { SIMPLE: 'vec3(.16,.10,.04)', SROUGH: '.4' }) }; };

  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .05, 40), room = new THREE.Group(); scene.add(room);
  const add = (g, m, mtx = null, parent = room) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; if (mtx) { o.matrixAutoUpdate = false; o.matrix.copy(mtx); } parent.add(o); return o; };
  const inst = (g, m, items, f = (q) => q.i || [0, 0, 0, 0]) => { if (!items.length) return null; const gg = g.clone(), o = new THREE.InstancedMesh(gg, m, items.length), aI = new Float32Array(items.length * 4); items.forEach((q, i) => { o.setMatrixAt(i, q.m || q); aI.set(f(q, i), i * 4); }); gg.setAttribute('aI', new THREE.InstancedBufferAttribute(aI, 4)); o.frustumCulled = false; room.add(o); return o; };

  // The shell, the roof and the stair beyond the door.
  const flames = [];
  add(await geo('buildWall'), M.wall); add(await geo('buildCourses'), M.stone); const op = await geo('buildOpenings'); add(op.stone, M.stone); add(op.sill, M.stone); add(await geo('buildGlass'), M.glass); const floor = add(await geo('buildFloor'), M.floor);
  const rf = await geo('buildRoof', true); add(rf.boards, M.planks); add(rf.beams, M.beam); await HX.turn('walls');
  { const la = await geo('buildLanding'), a = DOOR.a, SM = stairMats(Math.cos(a) * L.STAIR_CX, Math.sin(a) * L.STAIR_CX, a + Math.PI + L.STAIR_DOOR, L.STAIR_Y), cd = await geo('buildCandle'), sf = doorFrame('stair').f.multiply(DG.stairFrame()), df = doorFrame('stair'), dd = await geo('buildDoor', DOOR.hw, DOOR.spring, DOOR.apex); add(la.well, SM.stone, df.f); add(la.steps, SM.stone, df.f); for (const c of GEO.stairCandles()) { const m = sf.clone().multiply(new THREE.Matrix4().makeTranslation(...c)); add(cd.wax, SM.wax, m); add(cd.dish, SM.dish, m); flames.push([m.elements[12], m.elements[13] + .11, m.elements[14], 1]); } add(dd.leaf, M.dark, df.leaf(DOOR_OPEN.stair)); add(dd.iron, M.iron, df.leaf(DOOR_OPEN.stair)); }
  // The beds and what stands by them.
  const P = placements(WHO), at = (l) => l.map(m => m.elements), beds = await geo('buildBeds', P.beds.map(b => ({ m: b.m.elements, hang: b.hang, seed: b.seed }))), trunk = await geo('buildTrunk');
  add(beds.wood, M.dark); add(beds.linen, M.linen); add(beds.cover, M.cover); add(beds.hang, M.hang); await HX.turn('beds');
  P.trunks.forEach((m, i) => add(trunk.wood, WHO === 'girls' ? (i % 2 ? M.dark : M.pale) : M.wood, m)); const irons = await geo('buildMany', 'buildTrunk', at(P.trunks)), cabinet = await geo('buildMany', 'buildCabinet', at(P.cabinets)); add(irons.iron, M.iron); add(cabinet.wood, M.wood); add(cabinet.knob, M.brass); await HX.turn('furniture');
  for (const p of P.pieces) { const g = await geo('buildPiece', { kind: p.kind, w: p.w, d: p.d, h: p.h }); add(g.wood, M.wood, p.m); if (g.cloth) { add(g.cloth, M.cushion, p.m); add(g.loose, M.loose, p.m); } }
  inst(await geo('buildBook'), M.book, P.books); for (const m of P.jugs) add(await geo('buildJug'), M.silver, m);
  if (P.cactus) { const c = await geo('buildCactus'); add(c.pot, M.clay, P.cactus); add(c.plant, M.plant, P.cactus); }
  if (P.basket && !HX.xmas) { const c = await geo('buildCatBasket'); add(c.basket, M.wicker, P.basket); add(c.cat, M.ginger, P.basket); }
  for (const [k, q] of P.posters.entries()) add(await geo('buildPoster', k), M.paper, q);
  // Dean's lamp, and the candles with the one on the landing (which burns all night).
  const lamp = await geo('buildLamp'), lm = new THREE.Matrix4().makeTranslation(L.LAMP[0], L.BED.cabTop, L.LAMP[1]); add(lamp.brass, M.brass, lm); add(lamp.glass, M.lampGlass, lm);
  const XQ = HX.xmas ? await dress({ LOOK, WHO, HX, geo, add, surf, X, P, L, reduced }) : null;
  const cd = await geo('buildCandle'); inst(cd.wax, M.wax, P.candles.map(c => new THREE.Matrix4().makeTranslation(c[0], c[1], c[2]))); inst(cd.dish, M.brass, P.candles.map(c => new THREE.Matrix4().makeTranslation(c[0], c[1] - .01, c[2])));

  const glow = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation };
  const sprites = (l, vs, fs, own = {}) => { const b = new THREE.PlaneGeometry(2, 2), g = new THREE.InstancedBufferGeometry(); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(l.flat()), 4)); g.instanceCount = l.length; const o = add(g, mat(vs, fs, glow, {}, own)); o.renderOrder = 5; return o; };
  sprites(P.candles.slice(L.WELL_CANDLES).map(c => [c[0], c[1] + .11, c[2], 1]), S.candleVert, S.candleFrag); sprites(flames.concat(P.candles.slice(0, L.WELL_CANDLES).map(c => [c[0], c[1] + .11, c[2], 1])), S.candleVert, S.candleFrag, ALWAYS); sprites([[L.LAMP[0], L.BED.cabTop + .37, L.LAMP[1], .7]], S.candleVert.replaceAll('uCandle', 'uLampK'), S.candleFrag.replaceAll('uCandle', 'uLampK'));
  const r = L.rng(5), rnd = (n, k) => new THREE.BufferAttribute(Float32Array.from({ length: n * k }, () => r()), k), pts = (n, vs, fs, order) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', rnd(n, 3)); g.setAttribute('aR', rnd(n, 3)); const p = new THREE.Points(g, mat(vs, fs, glow)); p.frustumCulled = false; p.renderOrder = order; room.add(p); return p; };
  pts(hi ? 900 : 450, S.dustVert, S.dustFrag, 6);

  // Post passes.
  const fsq = new THREE.BufferGeometry(); fsq.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const fsS = new THREE.Scene(), fsM = new THREE.Mesh(fsq), fsC = new THREE.Camera(); fsM.frustumCulled = false; fsS.add(fsM); const pass = (m, t) => { fsM.material = m; renderer.setRenderTarget(t); renderer.render(fsS, fsC); };
  const fm = (fs, own = {}, def = {}) => mat(Pst.fsVert, fs, { depthTest: false, depthWrite: false }, def, own), uS = () => ({ uSrc: { value: null } }), PS = { vol: fm(S.volFrag, {}, hi ? { STEPS: 14, AO: 9 } : { STEPS: 8, AO: 5 }), blur: fm(Pst.blurFrag, uS()), comp: fm(Pst.compFrag, { ...uS(), uVol: { value: null } }), down: fm(Pst.downFrag, { ...uS(), uT: { value: new THREE.Vector2() }, uFirst: { value: 0 } }), up: fm(Pst.upFrag, { ...uS(), uLow: { value: null }, uT: { value: new THREE.Vector2() }, uMixK: { value: .62 } }), final: fm(Pst.finalFrag, { ...uS(), uBloom: { value: null } }) };
  const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };

  let T = {}, W = 1, HH = 1;
  function resize() { const { w, h } = HX.size; W = HX.size.W; HH = HX.size.HH; for (const k in T) if (T[k].dispose) T[k].dispose(); [...(T.mips || []), ...(T.ups || [])].forEach(m => m.dispose()); T = {};
    const rt = (s, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W * s)), Math.max(2, Math.round(HH * s)), { ...HF, ...o }); T.refl = rt(hi ? .5 : .33, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); T.main = rt(1, { depthBuffer: true, samples: hi ? 4 : 2 }); T.main.depthTexture = new THREE.DepthTexture(W, HH, THREE.UnsignedIntType); const vs = hi ? .5 / Math.max(1, HX.size.pr * .75) : .28; T.vol = rt(vs); T.volB = rt(vs); T.comp = rt(1); T.mips = []; T.ups = []; let s = .5; for (let i = 0; i < 6; i++) { T.mips.push(rt(s)); T.ups.push(rt(s)); s *= .5; }
    cam.aspect = w / h; const p = Math.max(0, Math.min(1, (1.25 - cam.aspect) / .7)); cam.fov = 56 + 12 * p; cam.userData.fov0 = cam.fov; cam.updateProjectionMatrix(); cam.userData.portrait = p; }
  resize(); setLook();
  await HX.warm(scene, cam, T.main, hi ? 4 : 2); await HX.warm(scene, cam, T.refl, 0); await HX.warmPasses(Object.values(PS), fsM, fsS, fsC, T.comp); await HX.turn('light');
  const envRT = new THREE.WebGLCubeRenderTarget(hi ? 128 : 64, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); { const cc = new THREE.CubeCamera(.1, 30, envRT); cc.position.set(0, 1.6, .4); G.uCapture.value = 1; await HX.warm(scene, cc.children[0], HX.tinyHF, 0); await HX.cube(cc, scene); G.uCapture.value = 0; G.uEnv.value = envRT.texture; }

  const flip = new THREE.Matrix4().makeScale(1, -1, 1), rc = new THREE.PerspectiveCamera(); rc.matrixWorldAutoUpdate = false; rc.matrixAutoUpdate = false; const setCam = (c) => { G.uInvVP.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); G.uCam.value.setFromMatrixPosition(c.matrixWorld); G.uProj.value.copy(c.projectionMatrix); };
  function frame() { const ac = renderer.autoClear; renderer.autoClear = false; cam.updateMatrixWorld(); scene.updateMatrixWorld();
    rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rc.matrixWorld.multiplyMatrices(flip, cam.matrixWorld); rc.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flip); setCam(rc); G.uRes.value.set(T.refl.width, T.refl.height); G.uPxH.value = T.refl.height * .5; G.uFlip.value = -1; G.uRefl.value = null; floor.visible = false; renderer.setRenderTarget(T.refl); renderer.clear(); renderer.render(scene, rc); floor.visible = true; G.uFlip.value = 1;
    setCam(cam); G.uRefl.value = T.refl.texture; G.uRes.value.set(W, HH); G.uPxH.value = HH * .5; renderer.setRenderTarget(T.main); renderer.clear(); renderer.render(scene, cam); G.uDepth.value = T.main.depthTexture; G.uVRes.value.set(T.vol.width, T.vol.height); pass(PS.vol, T.vol); PS.blur.uniforms.uSrc.value = T.vol.texture; pass(PS.blur, T.volB);
    PS.comp.uniforms.uSrc.value = T.main.texture; PS.comp.uniforms.uVol.value = T.volB.texture; pass(PS.comp, T.comp);
    let src = T.comp; T.mips.forEach((m, i) => { PS.down.uniforms.uSrc.value = src.texture; PS.down.uniforms.uT.value.set(1 / src.width, 1 / src.height); PS.down.uniforms.uFirst.value = i ? 0 : 1; pass(PS.down, m); src = m; }); for (let i = T.mips.length - 2; i >= 0; i--) { const low = i === T.mips.length - 2 ? T.mips[i + 1] : T.ups[i + 1]; PS.up.uniforms.uSrc.value = T.mips[i].texture; PS.up.uniforms.uLow.value = low.texture; PS.up.uniforms.uT.value.set(1 / low.width, 1 / low.height); pass(PS.up, T.ups[i]); } PS.final.uniforms.uSrc.value = T.comp.texture; PS.final.uniforms.uBloom.value = T.ups[0].texture; pass(PS.final, HX.out); renderer.autoClear = ac; }

  function setLook() { G.uFireCol.value.set(...LOOK.fireCol).multiplyScalar(LOOK.fireK); G.uLampCol.value.set(...LOOK.lampCol).multiplyScalar(LOOK.lampK); G.uSkyCol.value.set(...LOOK.skyCol); G.uMoonCol.value.set(...LOOK.moonCol).multiplyScalar(3); G.uLampK.value = LOOK.lamp; G.uSkyK.value = LOOK.sky; G.uMoonK.value = LOOK.moon; G.uRain.value = LOOK.rain; G.uSnow.value = LOOK.snow; G.uCandle.value = LOOK.candle; G.uFog.value = LOOK.fog; G.uExp.value = LOOK.exposure; G.uBloomK.value = LOOK.bloom; G.uVig.value = LOOK.vig; G.uWarmGrade.value = LOOK.grade; }

  // ------------------------------------------------------------ the visitor
  // You come in through the door at the stair side, facing the beds.
  const fwd = (a) => Math.atan2(Math.cos(a), Math.sin(a)), me = { x: Math.cos(DOOR.a) * (L.R + .15), y: EYE, z: Math.sin(DOOR.a) * (L.R + .15), yaw: fwd(DOOR.a), pitch: -.05, vx: 0, vz: 0 }, aim = { yaw: me.yaw, pitch: me.pitch }, look = { x: 0, y: 0 }, keys = HX.keys, sound = makeSound(); let time = 30, joy = null;
  const md = { mode: 'free', t: 0, idle: 0, walk: 0, steps: 0, to: null, capT: 0, stride: 0, lampOn: LOOK.lamp > 0, flash: 0, nextFlash: 8, roll: 0, lift: 0, ku: L.STAIR_DOOR };
  const say = (t, d = 5) => { $('say').textContent = t; $('cap').textContent = t; $('cap').classList.add('on'); md.capT = d; };
  function go() { md.idle = 0; }
  HX.body.classList.add('free'); canvas.setAttribute('aria-label', WHO === 'girls' ? "The girls' dormitory: a round tower room with three four-poster beds hung in old gold, patchwork covers, a window seat and a bookcase. W A S D to walk; tap things." : "Harry's dormitory: a round tower room with five four-poster beds hung in red, trunks, tall narrow windows. W A S D to walk; tap things."); md.hint = 9;
  // The doorway in its own frame (door at +x): lx outward, lz along the wall.
  const SP = L.SPIRAL, ST = L.STAIR, CX = L.STAIR_CX, spiral = makeSpiral(SP, ST, { a: DOOR.a, cx: CX, door: L.STAIR_DOOR, y: L.STAIR_Y }, md), doorLocal = spiral.local;
  const onStair = (x, z) => { const s = spiral.at(x, z); return s && (s.lx >= CX - SP.r + .05 || s.k < L.STAIR_DOOR - Math.PI) ? s : null; };
  function startAt(o) { const [x, z] = spiral.point(o.turn, o.radius); Object.assign(me, { x, z, y: EYE, yaw: spiral.yawIn(o.yaw), pitch: o.pitch || 0, vx: 0, vz: 0 }); aim.yaw = me.yaw; aim.pitch = me.pitch; md.ku = o.turn; md.lift = o.lift != null ? o.lift - L.STAIR_Y : spiral.height(o.turn); }
  const B = L.BED, frames = L.BEDS.map(b => L.bedFrame(b.a)), { blocks, ok, collide } = makeGround(L, spiral);
  // Things that answer a tap: [x, y, z, radius, what].
  const bedPt = (i, z, y, r, what) => { const [x, w] = frames[i].toWorld(0, z); return [x, y, w, r, what]; }, cabPt = (i, what) => { const [x, w] = frames[i].toWorld(B.cabX, B.cabZ); return [x, .85, w, .32, what]; };
  const TAPS = [...P.beds.map((b, i) => bedPt(i, 1.1, 1.1, .75, 'bed:' + b.who)), ...P.beds.map((b, i) => bedPt(i, B.trunkZ, .3, .4, 'trunk')), ...L.WINS.map(w => [Math.cos(w.a) * (L.R + .4), 2.15, Math.sin(w.a) * (L.R + .4), .7, 'win']), [Math.cos(DOOR.a) * (L.R + .3), 1.2, Math.sin(DOOR.a) * (L.R + .3), .6, 'door'], cabPt(0, 'lamp')];
  if (WHO === 'boys') { TAPS.push(cabPt(3, 'cactus')); const q = P.jugs[0].elements; TAPS.push([q[12], .15, q[14], .3, 'jug']); P.posters.forEach((o, k) => { const p = o.elements; TAPS.push([p[12], p[13], p[14], .4, k ? 'riders' : 'poster']); }); } else { const q = P.basket.elements; TAPS.push([q[12], .15, q[14], .42, 'cat']); for (const p of P.pieces) TAPS.push([Math.cos(p.a) * (L.R - .2), p.h * .6, Math.sin(p.a) * (L.R - .2), .5, p.kind]); }
  const SAY = {
    'bed:harry': "Harry's bed, the red hangings tied back. There is a window close by.", 'bed:ron': "Ron's bed. One side of the red hangings has been slashed down.", 'bed:neville': "Neville's bed, the hangings pulled shut.", 'bed:seamus': "Seamus's bed, next to the window.", 'bed:dean': "Dean's bed. He lights the lamp when someone shouts in the night.",
    'bed:hermione': "Hermione's bed, with books on every side of it.", 'bed:lavender': "Lavender's bed.", 'bed:parvati': "Parvati's bed.",
    trunk: 'A school trunk at the foot of the bed.', win: HX.xmas ? 'Snow on the sill and snow in the air. The grounds are white all the way to the trees.' : MOOD === 'rain' ? 'Rain on a narrow window, and the dark grounds a long way down.' : 'Moonlight over the grounds, the forest a dark line beyond the lawns.', door: 'The door to the spiral stair, down to the common room.', cactus: "Neville's plant, small and grey and covered in boils.", riders: "Seamus's poster: two riders on brooms, small above green hills.", jug: 'A silver jug, set under the window.', poster: "Dean's poster of his football team. Nobody in it moves.", cat: 'A large ginger cat, asleep in its basket.', seat: 'A window seat, the cushions gone flat with years of sitting.', shelf: 'A bookcase, too small for what it holds.' };
  XQ?.taps(TAPS, say);
  function answer(what) { if (XQ?.answer(what)) return; if (what === 'lamp') { md.lampOn = !md.lampOn; sound.creak(); say(md.lampOn ? 'The lamp flickers on.' : 'The lamp goes out.'); return; } if (SAY[what]) say(SAY[what]); if (what === 'trunk') sound.creak(); }

  function tapAt(px, py, ask) { const d = new THREE.Vector3(px / HX.size.w * 2 - 1, 1 - py / HX.size.h * 2, .5).unproject(cam).sub(cam.position).normalize(), o = cam.position; let best = null, bt = 12; for (const t of TAPS) { const v = new THREE.Vector3(t[0], t[1], t[2]).sub(o), a = v.dot(d); if (a < 0 || a > bt) continue; if (v.lengthSq() - a * a < t[3] * t[3]) { bt = a; best = t; } } if (ask) return best && bt; if (best) return answer(best[4]); if (d.y < -.03) { const k = (me.y + 0) / -d.y, x = o.x + d.x * k, z = o.z + d.z * k; md.to = { x, z }; } }

  function step(dt) {
    XQ?.step(dt); joy = HX.joy || md.joy || null; time += dt; md.t += dt; md.idle += dt; G.uTime.value = time; const tt = time; let bob = 0;
    G.uFire.value = LOOK.fire * (1 + .04 * Math.sin(tt * 7.9) * Math.sin(tt * 3.1)); G.uFlare.value = 0; G.uSway.value.set(.1 * Math.sin(tt * 2.3) * Math.sin(tt * .9), .14 * Math.sin(tt * 1.7 + 1) * Math.sin(tt * 3.3)); G.uLampK.value = mix(G.uLampK.value, md.lampOn ? Math.max(LOOK.lamp, .8) * (1 + .03 * Math.sin(tt * 11)) : 0, 1 - Math.exp(-dt * 6)); sound.set(MOOD, 0);
    if (MOOD === 'rain') { md.nextFlash -= dt; if (md.nextFlash < 0) { md.flash = 1; md.nextFlash = 14 + Math.random() * 18; sound.thunder(); } md.flash = Math.max(0, md.flash - dt * 2.2); const f = md.flash > 0 ? md.flash * (.6 + .4 * Math.sin(tt * 40)) : 0; G.uMoonK.value = f * 1.6; G.uMoonCol.value.set(.55, .65, 1).multiplyScalar(3); }
    if (md.hint > 0 && (md.hint -= dt) <= 0) $('hint').classList.add('gone');
    if (md.capT > 0) { md.capT -= dt; if (md.capT <= 0) $('cap').classList.remove('on'); }
    // The castle fetches the common room while the visitor is near the stair.
    if (Math.hypot(me.x - Math.cos(DOOR.a) * CX, me.z - Math.sin(DOOR.a) * CX) < 4) HX.near('gryffindor');
    if (md.mode === 'free') { let f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0), s = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0); aim.yaw += ((keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0)) * dt * 1.4; if (joy) { f -= joy.y; s += joy.x; } if (md.stride > 0) { md.stride -= dt; f += 1; } if (f || s) md.to = null;
      if (md.to) { const dx = md.to.x - me.x, dz = md.to.z - me.z, d = Math.hypot(dx, dz); if (d < .25) md.to = null; else { const want = Math.atan2(-dx, -dz); let e = Math.atan2(Math.sin(want - aim.yaw), Math.cos(want - aim.yaw)); aim.yaw += e * Math.min(1, dt * 2.5); f = Math.min(1, d * 1.5) * Math.max(0, Math.cos(e)); } }
      const l = Math.max(1, Math.hypot(f, s)), sp = HX.speed(); f = f / l * sp; s = s / l * sp; const k = 1 - Math.exp(-dt * 6), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw); const gx = -sy * f + cy * s, gz = -cy * f - sy * s; me.vx += (gx - me.vx) * k; me.vz += (gz - me.vz) * k;
      // Near the door, ease toward the middle of the doorway, the way you line up with a door.
      if (f > 0 || md.to) { const [lx, lz] = doorLocal(me.x, me.z); if (lx > L.R - 1.2 && lx < CX - SP.r + .4 && md.ku > L.STAIR_DOOR - Math.PI && Math.abs(lz) < .8 && me.vx * Math.cos(DOOR.a) + me.vz * Math.sin(DOOR.a) > .2) { const nz = lz * (1 - Math.min(1, dt * 4)), c = Math.cos(DOOR.a), sn = Math.sin(DOOR.a), wx = c * lx - sn * nz, wz = sn * lx + c * nz; if (ok(wx, wz)) { me.x = wx; me.z = wz; } } }
      const ox = me.x, oz = me.z; [me.x, me.z] = collide(me.x + me.vx * dt, me.z + me.vz * dt, me.x, me.z); if (md.to && Math.hypot(me.x - ox, me.z - oz) < dt * .2 && Math.hypot(me.vx, me.vz) > .5) md.to = null;
      const sv = Math.hypot(me.x - ox, me.z - oz) / Math.max(dt, 1e-4); md.walk += sv * dt; bob = Math.sin(md.walk * 4.2) * .014 * Math.min(1, sv / 1.5); if (Math.floor(md.walk * 4.2 / 6.283) !== md.steps) { md.steps = Math.floor(md.walk * 4.2 / 6.283); sound.step(); }
      const sa = onStair(me.x, me.z); md.ku = sa ? sa.k : L.STAIR_DOOR; md.lift = mix(md.lift, sa ? sa.y : 0, 1 - Math.exp(-dt * 10));
      // The change step, going down. If the common room is not ready the limit in ok() keeps the visitor here, and walking on asks again.
      if (sa && f > 0 && sa.k / SP.per <= ST.change - .5) HX.leave({ to: 'gryffindor', turn: sa.k, radius: sa.rr, yaw: spiral.yawOut(me.yaw), pitch: me.pitch, lift: md.lift + L.STAIR_Y });
      const kl = 1 - Math.exp(-dt * 14); me.yaw += (aim.yaw - me.yaw) * kl; me.pitch += (aim.pitch - me.pitch) * kl; }
    if (md.mode !== 'free' && md.mode !== 'shot') { look.x *= Math.exp(-dt * 1.6); look.y *= Math.exp(-dt * 1.6); }
    // An upright phone sees only one bed at the common room's angle of view, so the view opens out as the visitor comes through the door; on the stair the two rooms must match.
    { const inside = smooth(L.R + .8, L.R + .2, doorLocal(me.x, me.z)[0]), want = cam.userData.fov0 + 15 * cam.userData.portrait * inside; G.uWarmGrade.value = mix(LOOK.grade, LOOK.gradeIn, inside); if (Math.abs(cam.fov - want) > .01) { cam.fov = want; cam.updateProjectionMatrix(); } }
    cam.position.set(me.x, me.y + md.lift + bob, me.z); cam.rotation.set(me.pitch + look.y, me.yaw + look.x, md.roll || 0, 'YXZ');
  }

  // The host keeps the keys; here they only end the wait at the beginning and the idle time.
  HX.on(window, 'keydown', e => { if (e.target instanceof HTMLButtonElement || e.ctrlKey || e.metaKey) return; const k = e.key.toLowerCase(); if (/^arrow| $/.test(k)) e.preventDefault(); md.idle = 0; if (/^(arrow.*|w|a|s|d| |enter)$/.test(k) && !e.repeat) go(); });
  let ptr = null; HX.on(canvas, 'pointerdown', e => { if (ptr) return; md.idle = 0; ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, d: 0, t: performance.now(), x0: e.clientX, y0: e.clientY, p0: aim.pitch, w0: aim.yaw, sent: false }; try { canvas.setPointerCapture(e.pointerId); } catch {} });
  HX.on(canvas, 'pointermove', e => { if (!ptr || e.pointerId !== ptr.id) return; const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y; ptr.x = e.clientX; ptr.y = e.clientY; ptr.d += Math.hypot(dx, dy); const k = cam.fov * Math.PI / 180 / HX.size.h; if (md.mode === 'free') { if (ptr.d < 9) return; md.to = null; aim.yaw += dx * k * 1.25; aim.pitch = Math.max(-1.1, Math.min(1.2, aim.pitch + dy * k * 1.25)); } else { look.x = Math.max(-.5, Math.min(.5, look.x + dx * k * .6)); look.y = Math.max(-.35, Math.min(.45, look.y + dy * k * .7)); if (!ptr.sent && Math.max(Math.abs(e.clientX - ptr.x0), e.pointerType === 'mouse' ? 0 : Math.abs(e.clientY - ptr.y0)) > 22) { ptr.sent = true; go(); } } });
  for (const t of ['pointerup', 'pointercancel']) HX.on(canvas, t, e => { if (!ptr || e.pointerId !== ptr.id) return; const p = ptr; ptr = null; if (md.mode === 'free') { const up = p.y0 - e.clientY; if (e.pointerType !== 'mouse' && performance.now() - p.t < 380 && up > 50 && up > 1.8 * Math.abs(e.clientX - p.x0)) { aim.pitch = p.p0; aim.yaw = p.w0; md.stride = .9; } else if (p.d < 9 && t === 'pointerup') tapAt(e.clientX, e.clientY); } else if (!p.sent && p.d < 12 && t === 'pointerup') go(); });
  if (alone) { const sk = $('stick'), kn = $('knob'), sm = e => { const b = sk.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / (b.width * .36), y = (e.clientY - b.top - b.height / 2) / (b.height * .36); const l = Math.max(1, Math.hypot(x, y)); md.joy = { x: x / l, y: y / l }; md.idle = 0; kn.style.transform = `translate(${md.joy.x * 30}px,${md.joy.y * 30}px)`; }; HX.on(sk, 'pointerdown', e => { try { sk.setPointerCapture(e.pointerId); } catch {} sm(e); }); HX.on(sk, 'pointermove', e => md.joy && sm(e)); for (const t of ['pointerup', 'pointercancel']) HX.on(sk, t, () => { md.joy = null; kn.style.transform = ''; });
    HX.on($('sound'), 'click', () => { const on = HX.sound(); $('sound').setAttribute('aria-pressed', on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; }); if (shot) HX.body.classList.add('shot'); }


  const api = { cam, me, aim, near: .05, far: 40, eye: EYE, resize, step, frame, depth: () => T.main.depthTexture, free: (x, z) => ok(x, z), opened: () => true, saved: () => ({ lamp: md.lampOn }),
    // enter(null): just inside the door. enter({ from, turn, radius, yaw, pitch, lift }): up the stair from the common room. enter({ x, y, z, ... }): exactly there.
    enter(p) { if (!p) return; if (p.from) startAt(p); else { Object.assign(me, { y: EYE, vx: 0, vz: 0 }, p); aim.yaw = me.yaw; aim.pitch = me.pitch; } },
    leave() { md.to = null; ptr = null; md.joy = null; md.stride = 0; me.vx = me.vz = 0; },
    view(p) { Object.assign(me, p); aim.yaw = me.yaw; aim.pitch = me.pitch; cam.position.set(me.x, me.y + md.lift, me.z); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); },
    sound: { prepare: () => sound.prepare(), toggle: () => sound.toggle() },
    // for the test tools only
    PS, T: () => T, room, md, keys, L, G, LOOK, WHO, renderer, go, answer, tapAt, hit: (x, y) => tapAt(x, y, true), ok, blocks, doorLocal, spiral, startAt, CX, info() { return { W, HH, pr: HX.size.pr, hi, mood: MOOD, mode: md.mode, calls: renderer.info.render.calls, tris: renderer.info.render.triangles }; },
    pose(o) { md.mode = 'shot'; G.uFade.value = 1; G.uFog.value = o.fog ?? LOOK.fog; Object.assign(me, { x: 0, y: EYE, z: 0, yaw: 0, pitch: 0 }, o); aim.yaw = me.yaw; aim.pitch = me.pitch; look.x = look.y = 0; md.lift = o.lift || 0; if (o.lamp != null) md.lampOn = !!o.lamp; time = o.time ?? 30; md.flash = o.flash || 0; md.nextFlash = 99; step(0); if (o.flash) { G.uMoonK.value = o.flash * 1.6; } frame(); },
    bench(n = 60) { const t = performance.now(), px = new Uint8Array(4); for (let i = 0; i < n; i++) { step(1 / 60); frame(); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; } };
  if (HX.saved) md.lampOn = HX.saved.lamp;
  step(0); return api;
}
// Dean's poster: his football team in two rows on a plain field. No club, no badge, no words; drawn for this room.
function drawPoster() {
  const c = document.createElement('canvas'); c.width = 768; c.height = 528; const x = c.getContext('2d'), r = L.rng(17); x.fillStyle = '#b3a587'; x.fillRect(0, 0, 384, 528); x.fillStyle = '#4a5c40'; x.fillRect(16, 16, 352, 496);
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#505f45' : '#46563c'; x.fillRect(16, 16 + i * 62, 352, 62); } x.fillStyle = '#8d9487'; x.fillRect(16, 16, 352, 150);
  const man = (cx, cy, k) => { x.fillStyle = '#7a4a34'; x.beginPath(); x.arc(cx, cy, 15 * k, 0, 7); x.fill(); x.fillStyle = '#4b2a2a'; x.fillRect(cx - 20 * k, cy + 16 * k, 40 * k, 46 * k); x.fillStyle = '#d8c9a3'; x.fillRect(cx - 20 * k, cy + 62 * k, 40 * k, 20 * k); x.fillStyle = '#4d3226'; x.fillRect(cx - 18 * k, cy + 82 * k, 14 * k, 34 * k); x.fillRect(cx + 4 * k, cy + 82 * k, 14 * k, 34 * k); };
  for (let i = 0; i < 6; i++) man(52 + i * 56, 215 + (r() - .5) * 8, .95); for (let i = 0; i < 5; i++) man(80 + i * 56, 330 + (r() - .5) * 8, 1.05); x.fillStyle = '#e9dfc2'; x.beginPath(); x.arc(192, 478, 14, 0, 7); x.fill();
  x.globalAlpha = .18; x.fillStyle = '#5a4020'; for (let i = 0; i < 40; i++) { x.beginPath(); x.arc(r() * 384, r() * 528, r() * 26, 0, 7); x.fill(); } x.globalAlpha = 1; x.strokeStyle = '#cbbd9a'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 264); x.lineTo(384, 264); x.moveTo(192, 0); x.lineTo(192, 528); x.stroke(); 
  // Seamus's: an evening sky, green hills, two riders far off. The same paper, so one picture sheet holds both.
  x.translate(384, 0); x.fillStyle = '#b3a587'; x.fillRect(0, 0, 384, 528); x.save(); x.beginPath(); x.rect(16, 16, 352, 496); x.clip(); const sky = x.createLinearGradient(0, 16, 0, 360); sky.addColorStop(0, '#5f7480'); sky.addColorStop(1, '#c9a878'); x.fillStyle = sky; x.fillRect(16, 16, 352, 496);
  for (const [y, col, f] of [[330, '#5d7357', 1], [385, '#47603f', 1.7], [445, '#34492d', 2.6]]) { x.fillStyle = col; x.beginPath(); x.moveTo(0, 528); for (let i = 0; i <= 384; i += 8) x.lineTo(i, y + 22 * Math.sin(i * .012 * f + y) + 8 * Math.sin(i * .031 * f)); x.lineTo(384, 528); x.fill(); }
  for (const [cx, cy, k, col] of [[140, 170, 1.5, '#6b2f28'], [262, 238, 1, '#3c3a30']]) { x.save(); x.translate(cx, cy); x.rotate(-.18); x.scale(k, k); x.strokeStyle = '#3b291b'; x.lineWidth = 3; x.beginPath(); x.moveTo(-38, 6); x.lineTo(40, 2); x.stroke(); x.fillStyle = '#6d5433'; x.beginPath(); x.moveTo(-36, 3); x.lineTo(-62, -4); x.lineTo(-62, 16); x.lineTo(-36, 9); x.fill(); x.fillStyle = col; x.beginPath(); x.moveTo(-8, 4); x.lineTo(14, -20); x.lineTo(20, -8); x.lineTo(6, 5); x.fill(); x.beginPath(); x.moveTo(12, -19); x.quadraticCurveTo(-12, -26, -30, -12); x.lineTo(-4, -2); x.fill(); x.fillStyle = '#c99f7c'; x.beginPath(); x.arc(21, -24, 6, 0, 7); x.fill(); x.restore(); }
  x.restore(); x.globalAlpha = .16; x.fillStyle = '#5a4020'; for (let i = 0; i < 30; i++) { x.beginPath(); x.arc(r() * 384, r() * 528, r() * 24, 0, 7); x.fill(); } x.globalAlpha = 1; return c;
}
