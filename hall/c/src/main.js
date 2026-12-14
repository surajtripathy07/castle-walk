import * as THREE from 'three';
import * as L from './layout.js';
import * as S from './shaders.js';
import { buildArchitecture, buildFurniture, buildBanner, buildPennant, buildHourglass, buildLeak, box } from './geo.js';
import { bannerAtlas } from './banners.js';
import { makeSound } from './sound.js';
import { makeMeteor } from './life.js';

const $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search);
const shot = Q.get('shot'), reduced = matchMedia('(prefers-reduced-motion: reduce)').matches || Q.has('reduced');
const touch = matchMedia('(pointer: coarse)').matches, phone = touch && Math.min(innerWidth, innerHeight) < 700;
const hi = Q.has('lo') ? false : !phone;
const LOOK = { exposure: 1.2, warm: [1.0, .53, .23], warmK: .40, cold: [.40, .58, 1.0], coldK: .16, moon: [.34, .55, 1.0], moonK: 5.5, fog: .0075, bloom: .10, vig: .85, cloud: .43, snow: .95 };
const SHOTS = { hours: [-11.7, 1.65, 10.0, 0, .14, 1], hour1: [-9.2, 1.65, 8.0, -.35, .12, 1], hours2: [-6.2, 1.65, 9.6, 1.05, .10, 1], hourdown: [-8.5, 4.4, 13.2, -.1, -.18, 1], blind: [4.5, 1.65, -8, 3.5, .42, 1], stop: [5.2, 1.65, -3.6, 2.75, .35, 1], lip: [-13.4, 6.69, 13.4, 1.25, -.5, 1], rail: [-13.8, 6.69, 14.1, 0, -.15, 1], upback: [-24.6, 6.69, 14.1, -1.5708, .02, 1], newel: [-2.6, 1.65, 12.4, .75, .0, 1], closed: [0, 1.65, 13.6, 0, .13, 0], doors: [0, 1.65, 11.6, 0, .13, .5], inside: [0, 1.65, -3.5, 0, .30, 1], up: [0, 1.65, -22, 0, .95, 1], high: [0, 1.65, -51, 0, .16, 1], back: [0, 1.65, -56, Math.PI, .20, 1], table: [-1.75, 1.5, -20, .75, -.32, 1], side: [-5.8, 1.65, -24, -1.2, .28, 1], banner: [0, 1.65, -14, 1.15, .28, 1], ban2: [2, 1.65, -32, 1.3, .36, 1], ban3: [-2, 1.65, -32, -1.3, .36, 1], ent: [0, 1.65, -9, Math.PI, .10, 1], out: [0, 1.65, -9, Math.PI, .10, 1], out2: [0, 1.65, 4.6, Math.PI, .12, 1], stair: [1.6, 1.65, 8.2, 2.2, .16, 1], stairup: [-2.6, 1.65, 14, 1.5708, .3, 1], land: [-10.5, 5.6, 14, 1.5708, .06, 1], upcor: [-19, 6.69, 14.1, 1.5708, .05, 1], updown: [-13.6, 6.69, 13.6, -1.5708, -.18, 1], front: [4.6, 1.65, 11.75, -1.5708, .16, 1], cor: [0, 1.65, 12.5, Math.PI, .05, 1], corend: [0, 1.65, 26, Math.PI, .05, 1], corback: [0, 1.65, 28.5, 0, .05, 1], huff: [-11, 1.65, 8.3, 1.5708, .05, 1], passage: [-14, 1.65, 8, -1.4, .10, 1], gdout: [0, 1.65, 16.6, 0, .13, 1], chamber: [-5.2, 2.2, -68.2, -.2, .05, 1], chamber2: [-3, 1.65, -54, .06, .14, 1], houses: [0, 1.9, -3.2, 0, -.10, 1], sky: [0, 1.65, 9, 2.4, .9, 1], chair: [0, 2.2, -59.8, 0, .04, 1], zenith: [2, 1.65, -34, .3, 1.35, 1] };

const progress = (p, t) => { $('bar').style.transform = `scaleX(${p})`; if (t) $('loadmsg').textContent = t; };
const fail = (m) => { $('loadmsg').textContent = m; $('load').classList.add('failed'); };

function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src)); document.head.append(s); }); }
const bytes = (b64) => { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; };

async function loadAssets() {
  const A = window.HALL_ASSETS = {}, list = window.HALL_MANIFEST, total = list.reduce((s, f) => s + f[1], 0); let done = 0;
  await Promise.all(list.map(async ([f, n]) => { await loadScript('assets/' + f); done += n; progress(.85 * done / total); }));
  return A;
}

async function start() {
  const canvas = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
  const gl = renderer.getContext(); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
  const A = await loadAssets(); progress(.88, 'Lighting the candles');
  const tex = async (k, { mip = true, wrap = THREE.RepeatWrapping, aniso = 8 } = {}) => {
    const bmp = await createImageBitmap(new Blob([bytes(A[k])], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const t = new THREE.Texture(bmp); t.userData.bmp = bmp; t.flipY = false; t.wrapS = t.wrapT = wrap; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = Math.min(aniso, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true; return t; };
  const [stoneD, stoneN, woodD, woodN, doorD, doorN, milky, floorMap] = await Promise.all([tex('stoneD'), tex('stoneN'), tex('woodD'), tex('woodN'), tex('doorD'), tex('doorN'), tex('sky', { aniso: 4 }), tex('floor', { mip: false, wrap: THREE.ClampToEdgeWrapping })]);
  milky.wrapS = milky.wrapT = THREE.ClampToEdgeWrapping;
  const raw = new Uint16Array(bytes(A.vol).buffer), half = raw.length / 2;
  const vol = (off) => { const t = new THREE.Data3DTexture(raw.slice(off, off + half), ...L.VOL.n); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return t; };
  const noise = noiseTexture();

  const v3 = (a, k = 1) => new THREE.Vector3(...a).multiplyScalar(k);
  const G = { uNoise: noise, uTime: 0, uMilky: milky, uMoonDir: v3(L.MOON), uCloud: LOOK.cloud, uFlash: 0, uStorm: 0, uFlashDir: v3([0, .5, -.8]).normalize(), uFlashE: 0, uVolW: vol(0), uVolC: vol(half), uMoonMap: null, uMoonMat: new THREE.Matrix4(), uOpen: 0, uMoonPow: 1, uWarm: v3(LOOK.warm, LOOK.warmK), uCold: v3(LOOK.cold, LOOK.coldK), uMoonCol: v3(LOOK.moon, LOOK.moonK), uSkyTex: null, uRefl: null, uFloorMap: floorMap, uFloorMax: new THREE.Vector2(...A.floorMax), uEnv: null, uRes: new THREE.Vector2(), uFlip: 1, uCapture: 0, uPx: 1, uPxH: 900, uHalo: 1, uSnow: LOOK.snow, uShow: 1, uInvVP: new THREE.Matrix4(), uCam: new THREE.Vector3(), uFog: LOOK.fog, uProj: new THREE.Matrix4(), uDepth: null, uVRes: new THREE.Vector2(), uNF: new THREE.Vector2(.08, 140), uExp: LOOK.exposure, uBloomK: LOOK.bloom, uFade: 1, uVig: LOOK.vig, uEnt: 0, uGate: 1, uBobK: 1, uFireK: 1 };
  for (const k in G) G[k] = { value: G[k] };
  const PREC = `precision highp sampler3D; precision highp sampler2DShadow;\n#define MTAPS ${hi ? 14 : 9}\n`;
  const mat = (vs, fs, o = {}, defines = {}, own = {}) => { const m = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: '#define VERT\n' + PREC + vs, fragmentShader: PREC + fs, defines, side: THREE.DoubleSide, ...o }); m.uniforms = { ...G, ...own }; return m; };
  const surf = (KIND, D, N, extra = {}) => mat(S.surfVert, S.surfFrag, {}, { KIND, NSTR: '1.0', DIS0: '11.0', DIS1: '18.0', ...extra }, { uDiff: { value: D }, uNor: { value: N } });
  const M = { carved: surf(1, stoneD, stoneN, { DIS0: '12.5', DIS1: '20.0', CARVED: 1 }), wall: surf(0, stoneD, stoneN, { NSTR: '1.1' }), trim: surf(1, stoneD, stoneN, { DIS0: '12.5', DIS1: '20.0' }), rib: surf(1, stoneD, stoneN, { DIS0: '16.0', DIS1: '25.5', RIB: 1 }), diag: surf(1, stoneD, stoneN, { DIS0: '14.0', DIS1: '21.0', RIB: 1 }), gilt: surf(3, stoneD, stoneN, { GILT: 1 }), brass: surf(3, stoneD, stoneN, { GILT: 0 }), table: surf(2, woodD, woodN, { NSTR: '.55', TABLETOP: 1 }), wood: surf(2, woodD, woodN, { NSTR: '.55', GRAINX: 1 }), door: surf(2, doorD, doorN, { NSTR: '.9', DOOR: 1 }), gold: surf(3, stoneD, stoneN), iron: surf(4, stoneD, stoneN), doorIron: surf(4, stoneD, stoneN, { FORGED: 1 }), floor: surf(5, stoneD, stoneN), glass: mat(S.surfVert, S.glassFrag) };

  const glowBlend = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .08, 140); scene.matrixWorldAutoUpdate = true;
  const add = (g, m, layer = 0) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.layers.set(layer); scene.add(o); return o; };
  const inst = (g, m, list, layer = 0) => { const o = new THREE.InstancedMesh(g, m, list.length), d = new THREE.Object3D(); list.forEach((p, i) => { d.position.set(p[0], p[1], p[2]); d.rotation.set(p[4] || 0, p[3] || 0, p[5] || 0); d.scale.setScalar(p[6] || 1); d.updateMatrix(); o.setMatrixAt(i, d.matrix); }); o.userData.at = list; o.frustumCulled = false; o.layers.set(layer); scene.add(o); return o; };

  const ar = buildArchitecture(), fu = buildFurniture(hi), caster = [];
  const bays = [], piers = [], ribs = [], wallRibs = [];
  for (let i = 0; i < L.BAYS; i++) { const z = L.BAY0 - (i + .5) * L.BAY; bays.push([13, 0, z, 0], [-13, 0, z, Math.PI]); }
  for (let i = 0; i <= L.BAYS; i++) { const z = L.BAY0 - i * L.BAY; piers.push([13, 0, z, 0], [-13, 0, z, Math.PI]); ribs.push([0, 0, z, 0]); }
  caster.push(inst(ar.bayWall, M.wall, bays), inst(ar.bayTrim, M.trim, bays), inst(ar.pier, M.trim, piers), inst(ar.rib, M.rib, ribs)); inst(ar.diag, M.diag, bays.filter((b, i) => i % 2 === 0).map(b => [0, 0, b[2], 0]));
  inst(ar.wallRib, M.trim, bays); inst(ar.bayGlass, M.glass, bays);
  add(ar.endWall, M.wall); add(ar.endTrim, M.trim); add(ar.portal, M.carved); add(ar.endGlass, M.glass); add(ar.dais, M.trim); const entFrom = scene.children.length; add(ar.entrance, M.wall); add(ar.entranceTrim, M.trim); add(ar.marble, surf(1, stoneD, stoneN, { MARBLE: 1 }));
  const knockers = [], smallDoors = [];
  { const E = L.ENT, put = (g, m) => { const o = add(g, m); o.position.set(E.x1 + 1.2, 0, E.frontZ); o.rotation.y = -Math.PI / 2; return o; }; put(ar.portal, M.carved); put(ar.portalTrim, M.trim);
    const front = new THREE.Group(); front.position.set(E.x1 + 1.2, 0, E.frontZ); front.rotation.y = -Math.PI / 2; scene.add(front); knockers.push({ heavy: true, leaves: front.children, leak: [front, 1] }); { const o = new THREE.Mesh(fu.seal, surf(2, doorD, doorN, { NSTR: '.9', DOOR: 1, SEAL: 1 })); o.position.z = L.DOOR_Z; front.add(o); } for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * L.DOOR_HW, 0, L.DOOR_Z); g.scale.x = -s; for (const [geo, m] of [[fu.leaf, M.door], [fu.iron, M.doorIron]]) { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; g.add(o); } front.add(g); }
    const small = [[-4.2, L.DAIS_Y, -72, 0], [E.x0, 0, 8, Math.PI / 2], [0, 0, E.corEnd, Math.PI], [E.upEnd, L.LANDING, E.upZ, Math.PI / 2]]; smallDoors.push(inst(ar.smallWood, surf(2, doorD, doorN, { NSTR: '.9', DOOR: 1, INNER: 1 }), small), inst(ar.smallIron, M.doorIron, small)); inst(ar.smallFrame, M.carved, small); inst(ar.eleven, M.carved, [small[2]]); inst(ar.elevenNum, M.iron, [small[2]]);
    // Anything unbuilt beyond these walls is dark stone, never the open sky behind the scene.
    const dark = new THREE.MeshBasicMaterial({ color: 0x020202 }); for (const [x0, x1, y0, y1, z0, z1] of [[-28, -27.5, -1, 16, 1.3, 33], [15.5, 16, -1, 16, 1.3, 33], [-28, 16, 15.5, 16, 1.3, 33], [-28, 16, -1, 16, 32.5, 33], [-28, -7.6, -1, 16, 1.25, 1.35], [7.6, 16, -1, 16, 1.25, 1.35]]) add(box(x0, x1, y0, y1, z0, z1, 0), dark);
    small.forEach((p, i) => { const g = new THREE.Group(); g.position.set(p[0], p[1], p[2]); g.rotation.y = p[3]; scene.add(g); knockers.splice(i, 0, { i, leak: [g, 0] }); }); }
  const floor = new THREE.Group(); scene.add(floor); for (const [x0, x1, z0, z1] of [[-13, 13, -72.5, L.ENT.corEnd], [L.ENT.x0, -13, L.ENT.z0, L.ENT.z1], [13, 13.9, L.ENT.z0, L.ENT.z1]]) { const o = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), M.floor); o.frustumCulled = false; floor.add(o); }
  caster.push(inst(fu.table, M.table, L.TABLE_X.map(x => [x, 0, 0]))); add(fu.high, M.wood); const linen = surf(2, woodD, woodN, { NSTR: '.2', CLOTH: 1 }); add(fu.cloth, linen); add(fu.clothTop, linen);
  const chairs = []; for (let i = -7; i <= 7; i++) if (i) chairs.push([i * 1.05, L.DAIS_Y, L.HIGH_Z - 1.25, 0]); inst(fu.chair, M.wood, chairs); inst(fu.throne, M.gilt, [[0, L.DAIS_Y, L.HIGH_Z - 1.40, 0, 0, 0, 1.12]]); inst(fu.throneBack, M.wood, [[0, L.DAIS_Y, L.HIGH_Z - 1.40, 0, 0, 0, 1.12]]);

  {
    const hg = buildHourglass(hi ? 620 : 340), H = L.HOUR, at = L.HOURS.map(h => [h.x, 0, H.z]); inst(hg.frame, M.brass, at); inst(hg.glass, mat(S.blownVert, S.blownFrag, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation }), at).renderOrder = 5;
    const list = [], col = [], fall = []; L.HOURS.forEach((h, k) => { hg.heaps[k].forEach(p => { list.push([p[0] + h.x, p[1], p[2] + H.z, ...p.slice(3)]); col.push(...h.gem); fall.push(0, 0, 0, 0); });
      for (let i = 0; i < 3; i++) { list.push([h.x, H.glass0 + H.glassH * .5, H.z, i * 2, i, i * 3, .036]); col.push(...h.gem); fall.push(9.3 + k * 1.7, i * .31 + k * .17, H.glass0 + H.glassH * (.06 + h.fill * .38), 1); } });
    const gm = mat(S.gemVert, S.gemFrag); hg.cores.forEach((g, k) => { const n = g.attributes.position.count; g.setAttribute('aCol', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => L.HOURS[k].gem.map(v => v * .36)).flat(), 3)); g.setAttribute('aFall', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [-1, 0, 0, 0]).flat(), 4)); inst(g, gm, [at[k]]); });
    const gems = inst(hg.gem, gm, list); gems.geometry.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3)); gems.geometry.setAttribute('aFall', new THREE.InstancedBufferAttribute(new Float32Array(fall), 4));
  }
  // Entrance Hall pieces are behind the visitor during the approach: let three.js skip them there.
  for (const o of scene.children.slice(entFrom)) o.traverse(q => { q.frustumCulled = true; });
  const r = L.rng(5), plates = [], gob = [], jugs = [], bowls = [], cut = [];
  for (const x of L.TABLE_X) { for (let i = 0; i < 60; i++) { const z = -7.4 - (i + .5) * .82; if (z < -56.6) break; for (const s of [-1, 1]) { plates.push([x + s * .40, .8, z, r() * 6]); gob.push([x + s * .2, .8, z - .17 + (r() - .5) * .03, r() * 6]); cut.push([x + s * .44, .801, z + .19, s > 0 ? 1.57 : -1.57], [x + s * .44, .801, z - .19, s > 0 ? 1.57 : -1.57]); } const k = i % 5; if (k === 2) bowls.push([x, .8, z + .41, r() * 6]); if (k === 4) jugs.push([x + (r() - .5) * .08, .8, z + .41, r() * 6]); } }
  const hy = L.DAIS_Y + .872; for (let i = -7; i <= 7; i++) { plates.push([i * 1.05, hy, L.HIGH_Z - .3, 0]); gob.push([i * 1.05 + .24, hy, L.HIGH_Z - .12, 0]); if (i % 2) bowls.push([i * 1.05 + .5, hy, L.HIGH_Z + .15, 0, 0, 0, i % 4 ? .8 : 1]); else jugs.push([i * 1.05 + .5, hy, L.HIGH_Z + .2, i]); }
  const stands = [[-5.2, hy, L.HIGH_Z, 0, 0, 0, 1.25], [-2.2, hy, L.HIGH_Z, 0, 0, 0, 1.25], [2.2, hy, L.HIGH_Z, 0, 0, 0, 1.25], [5.2, hy, L.HIGH_Z, 0, 0, 0, 1.25], [-2.75, 0, -59.2, 0, 0, 0, 2.3], [2.75, 0, -59.2, 0, 0, 0, 2.3]]; inst(fu.candelabrum, M.brass, stands);
  for (const x of [-6.9, -3.7, 3.7, 6.9]) bowls.push([x, hy, L.HIGH_Z + .22, x, 0, 0, 1.55]); for (const x of [-.75, .75]) jugs.push([x, hy, L.HIGH_Z + .25, x, 0, 0, 1.25]); for (let i = -14; i <= 14; i++) if (i % 2) gob.push([i * .525 + .1, hy, L.HIGH_Z + .38, i, 0, 0, 1.25]);
  const torches = [], flames2 = []; for (let i = 0; i <= L.BAYS; i++) if (i !== 2 && i !== 4) for (const s of [-1, 1]) { torches.push([s * 11.95, 3.5, L.BAY0 - i * L.BAY, s > 0 ? 0 : Math.PI]); flames2.push([s * 11.53, 3.62, L.BAY0 - i * L.BAY, .13 * i + (s > 0 ? .4 : 0)]); }
  const entT = [], entF = []; L.ENT_TORCHES.forEach(([x, y, z, ry], i) => { entT.push([x - .05 * Math.cos(ry), y, z + .05 * Math.sin(ry), ry]); entF.push([x - .47 * Math.cos(ry), y + .12, z + .47 * Math.sin(ry), .31 * i + .2]); }); inst(fu.torch, M.iron, torches.concat(entT));
  const atlas = new THREE.CanvasTexture(bannerAtlas()); atlas.flipY = false; atlas.generateMipmaps = true; atlas.minFilter = THREE.LinearMipmapLinearFilter; atlas.anisotropy = 8; const bg2 = buildBanner();
  // House order runs from the front-door side (+x): Slytherin, Ravenclaw, Hufflepuff, Gryffindor; banners hang on the wall nearest their table.
  const pen = buildPennant();
  [[-1, 2, 0, -8.3], [1, 2, 1, 8.3], [1, 4, 2, 3.4], [-1, 4, 3, -3.4]].forEach(([s, pier, col, tx]) => { const z = L.BAY0 - pier * L.BAY, m = surf(6, stoneD, stoneN, { BANNER: 1 }); m.uniforms.uBan = { value: atlas }; m.uniforms.uCol = { value: col }; for (const [pz, ry] of [[L.TABLE_Z0 + .012, 0], [L.TABLE_Z1 - .012, Math.PI]]) { const q = add(pen, m); q.position.set(tx, L.TABLE_Y + .004, pz); q.rotation.y = ry; } add(pen, m).position.set(L.HOURS.find(h => h.col === col).x, .80, L.ENT.z0 + .185); const o = add(bg2, m); o.position.set(s * 11.78, 10.9, z); o.rotation.y = s > 0 ? 0 : Math.PI; inst(fu.bannerPole, M.gilt, [[s * 11.80, 10.93, z, s > 0 ? 0 : Math.PI]]); });
  knockers.forEach((k) => { const w = k.heavy, m = mat(S.leakVert, S.leakFrag, glowBlend, {}, { uLeak: { value: new THREE.Vector3() }, uLeakC: { value: w ? v3([.42, .60, 1.]) : v3([1., .52, .19], 1.3) } }), o = new THREE.Mesh(w ? buildLeak(L.DOOR_HW, L.DOOR_Z + .12, 3.2, .016, [-.1, .1], 8.2) : buildLeak(.83, .11, 1.5, .046, [-.83, .83], 2.3, [-.425, 0, .425]), m); o.renderOrder = 5; o.visible = false; k.leak[0].add(o); k.glow = o; k.t = -1; });
  inst(fu.plate, M.gold, plates, 1); inst(fu.goblet, M.gold, gob, 1); inst(fu.jug, M.gold, jugs, 1); inst(fu.bowl, M.gold, bowls, 1); inst(fu.cutlery, M.gold, cut, 1);

  const doors = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * L.DOOR_HW, 0, L.DOOR_Z); for (const [geo, m] of [[fu.leaf, M.door], [fu.iron, M.doorIron]]) { const o = new THREE.Mesh(geo, m); o.frustumCulled = false; g.add(o); } g.scale.x = -s; scene.add(g); return { g, s }; });
  const setOpen = (k) => { G.uOpen.value = k; for (const d of doors) d.g.rotation.y = -d.s * k * 1.52; };

  const CN = Q.has('candles') ? +Q.get('candles') : hi ? 2400 : 1150, cs = L.candles(2400).slice(0, CN);
  const aPos = new Float32Array(CN * 4), aPh = new Float32Array(CN); cs.forEach((c, i) => { aPos.set(c.slice(0, 4), i * 4); aPh[i] = c[4]; });
  const candleGeo = (base) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal']) if (base.attributes[k]) g.setAttribute(k, base.attributes[k]); g.setAttribute('aPos', new THREE.InstancedBufferAttribute(aPos, 4)); g.setAttribute('aPh', new THREE.InstancedBufferAttribute(aPh, 1)); g.instanceCount = CN; return g; };
  add(candleGeo(fu.candle), mat(S.waxVert, S.waxFrag));
  const glow = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation };
  const flames = add(candleGeo(new THREE.PlaneGeometry(2, 2)), mat(S.flameVert, S.flameFrag, glow)); flames.renderOrder = 5;

  const fixed = []; stands.forEach((s) => { const k = s[6]; for (const [x, y] of [[0, .63], [-.16, .55], [.16, .55], [-.30, .49], [.30, .49]]) fixed.push([s[0] + x * k, s[1] + y * k, s[2], k > 2 ? .26 : .15 + .03 * (x === 0), r()]); });
  const own = (list, base) => { const g = new THREE.InstancedBufferGeometry(); g.index = base.index; for (const k of ['position', 'normal']) g.setAttribute(k, base.attributes[k]); g.setAttribute('aPos', new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(c => c.slice(0, 4))), 4)); g.setAttribute('aPh', new THREE.InstancedBufferAttribute(new Float32Array(list.map(c => c[4] || 0)), 1)); g.instanceCount = list.length; return g; }, still = { uBobK: { value: 0 } };
  add(own(fixed, fu.candle), mat(S.waxVert, S.waxFrag, {}, {}, still)); add(own(fixed, new THREE.PlaneGeometry(2, 2)), mat(S.flameVert, S.flameFrag, glow, {}, still)).renderOrder = 5;
  add(own(flames2, new THREE.PlaneGeometry(2, 2)), mat(S.fireVert, S.fireFrag, glow)).renderOrder = 5; add(own(entF, new THREE.PlaneGeometry(2, 2)), mat(S.fireVert, S.fireFrag, glow, {}, { uFireK: G.uEnt })).renderOrder = 5;

  const rnd = (n, f) => { const a = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) a[i] = f(i % 3, i); return new THREE.BufferAttribute(a, 3); };
  const points = (n, vs, fs, f, layer) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', rnd(n, f)); g.setAttribute('aR', rnd(n, () => r())); const p = new THREE.Points(g, mat(vs, fs, glow)); p.frustumCulled = false; p.layers.set(layer); p.renderOrder = 6; scene.add(p); return p; };
  points(hi ? 13000 : 7000, S.snowVert, S.snowFrag, (k) => k === 0 ? r() * 2 - 1 : r(), 1);
  points(hi ? 1400 : 600, S.dustVert, S.dustFrag, () => r(), 1);

  const fsq = new THREE.BufferGeometry(); fsq.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const fsScene = new THREE.Scene(), fsMesh = new THREE.Mesh(fsq); fsMesh.frustumCulled = false; fsScene.add(fsMesh); const fsCam = new THREE.Camera();
  const pass = (m, target) => { fsMesh.material = m; renderer.setRenderTarget(target); renderer.render(fsScene, fsCam); };
  const fm = (fs, own = {}, defines = {}) => mat(S.fsVert, fs, { depthTest: false, depthWrite: false }, defines, own);
  const uSrc = () => ({ uSrc: { value: null } });
  const P = { sky: fm(S.skyFrag), vol: fm(S.volFrag, {}, hi ? { STEPS: 24, AO: 12 } : { STEPS: 10, AO: 5 }), blur: fm(S.blurFrag, uSrc()), comp: fm(S.compFrag, { ...uSrc(), uVol: { value: null } }), down: fm(S.downFrag, { ...uSrc(), uT: { value: new THREE.Vector2() }, uFirst: { value: 0 } }), up: fm(S.upFrag, { ...uSrc(), uLow: { value: null }, uT: { value: new THREE.Vector2() }, uMixK: { value: .5 } }), final: fm(S.finalFrag, { ...uSrc(), uBloom: { value: null } }) };
  const bg = new THREE.Mesh(fsq, fm(`in vec2 vUv; out vec4 o; uniform sampler2D uSkyTex; void main(){ o=vec4(texture(uSkyTex,vUv).rgb,1.); }`)); bg.frustumCulled = false; bg.renderOrder = -10; scene.add(bg);

  const glowAt = (() => { const n = 160, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); x.drawImage(milky.userData.bmp, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; return (px, y, pz) => { const k = Math.acos(y) / 1.5708 / Math.max(1e-5, Math.hypot(px, pz)); const i = (Math.min(n - 1, (pz * k * .5 + .5) * n | 0) * n + Math.min(n - 1, (px * k * .5 + .5) * n | 0)) * 4; return Math.min(1, Math.max(0, (d[i] + d[i + 1] + d[i + 2]) / 765 - .16) * 2.4); }; })();
  const skyScene = new THREE.Scene(); { const o = new THREE.Mesh(fsq, P.sky); o.frustumCulled = false; o.renderOrder = -1; skyScene.add(o); const g = new THREE.BufferGeometry(), N = hi ? 26000 : 13000, p = [], a = [], c = [];
    for (let i = 0; i < N; i++) { const u = r(), th = r() * 6.2832, y = u, s = Math.sqrt(1 - y * y); if (i > N * .22 && r() > .10 + glowAt(Math.cos(th) * s, y, Math.sin(th) * s)) continue; p.push(Math.cos(th) * s, y, Math.sin(th) * s); a.push(Math.min(3.2, .030 * Math.pow(1 - r() * .9985, -.62)), r(), r(), 0); const t = r(); c.push(...(t < .18 ? [1, .78, .55] : t < .5 ? [1, .95, .88] : [.74, .85, 1])); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aStar', new THREE.Float32BufferAttribute(a, 4)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(c, 3)); const pts = new THREE.Points(g, mat(S.starVert, S.starFrag, { ...glow, depthTest: false })); pts.frustumCulled = false; skyScene.add(pts); }
  const meteor = makeMeteor(THREE, mat, glow); skyScene.add(meteor.mesh);

  {
    const size = hi ? 4096 : 2048, rt = new THREE.WebGLRenderTarget(size, size / 2); rt.depthTexture = new THREE.DepthTexture(size, size / 2, THREE.UnsignedIntType); rt.depthTexture.minFilter = rt.depthTexture.magFilter = THREE.LinearFilter; rt.depthTexture.compareFunction = THREE.LessEqualCompare;
    const dir = v3(L.MOON), mc = new THREE.OrthographicCamera(-39, 39, 19, -19, 1, 120); mc.position.copy(dir).multiplyScalar(60).add(v3([0, 6, -36])); mc.up.set(0, 1, 0); mc.lookAt(0, 6, -36); mc.layers.enable(1); mc.updateMatrixWorld(); mc.updateProjectionMatrix();
    const ms = new THREE.Scene(), dm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); for (const o of caster) { const k = new THREE.InstancedMesh(o.geometry, dm, o.count); k.instanceMatrix = o.instanceMatrix; k.frustumCulled = false; ms.add(k); }
    const bx = (g) => { const m = new THREE.Mesh(g, dm); m.frustumCulled = false; ms.add(m); }; { const thick = new THREE.InstancedMesh(ar.bayWall, dm, bays.length), q = new THREE.Matrix4(); bays.forEach((b, i) => { q.makeRotationY(b[3]).setPosition(b[0] * 1.07, 0, b[2]); thick.setMatrixAt(i, q); }); thick.frustumCulled = false; ms.add(thick); for (const z of [-1, -71.1]) bx(new THREE.BoxGeometry(1, 24, 2.3).translate(13.6, 10, z)); }
    bx(new THREE.BoxGeometry(30, .2, 76).translate(0, 19, -36)); bx(new THREE.BoxGeometry(30, 24, .4).translate(0, 10, 1.4)); bx(new THREE.BoxGeometry(30, 24, .4).translate(0, 10, -72.4));
    renderer.setRenderTarget(rt); renderer.clear(); renderer.render(ms, mc); G.uMoonMap.value = rt.depthTexture; G.uMoonMat.value.multiplyMatrices(mc.projectionMatrix, mc.matrixWorldInverse);
  }
  {
    setOpen(1); const rt = new THREE.WebGLCubeRenderTarget(hi ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cc = new THREE.CubeCamera(.1, 140, rt); cc.position.set(0, 1.6, -30); cc.layers.set(0); cc.children.forEach(c => c.layers.set(0));
    const none = new THREE.DataTexture(new Uint8Array([6, 9, 18, 255]), 1, 1); none.needsUpdate = true; G.uSkyTex.value = none; G.uCapture.value = 1; G.uPxH.value = hi ? 512 : 256; G.uHalo.value = 1.6; G.uRes.value.set(512, 512);
    renderer.autoClear = true; cc.update(renderer, scene); renderer.autoClear = false; G.uCapture.value = 0; G.uHalo.value = 1; G.uEnv.value = rt.texture;
  }

  let T = {}, W = 1, HH = 1, pr = Math.min(devicePixelRatio || 1, hi ? 2 : 1.75);
  const HF = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(1); W = Math.max(2, Math.round(w * pr)); HH = Math.max(2, Math.round(h * pr)); renderer.setSize(W, HH, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    for (const k in T) if (T[k].dispose) T[k].dispose(); (T.mips || []).forEach(m => m.dispose()); T = {};
    const rt = (s, o = {}) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(W * s)), Math.max(2, Math.round(HH * s)), { ...HF, ...o });
    T.sky = rt(1); T.skyR = rt(.5); T.refl = rt(hi ? .5 : .4, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    T.main = rt(1, { depthBuffer: true, samples: hi ? 4 : 2 }); T.main.depthTexture = new THREE.DepthTexture(W, HH, THREE.UnsignedIntType);
    const vs = hi ? .5 / Math.max(1, pr * .75) : .28; T.vol = rt(vs); T.volB = rt(vs); T.comp = rt(1); T.mips = []; T.ups = []; let s = .5; for (let i = 0; i < 6; i++) { T.mips.push(rt(s)); T.ups.push(rt(s)); s *= .5; }
    cam.aspect = w / h; const portrait = Math.max(0, Math.min(1, (1.25 - cam.aspect) / .7)); cam.fov = 58 + 20 * portrait; cam.updateProjectionMatrix(); cam.userData.portrait = portrait;
  }
  addEventListener('resize', resize); resize();

  const flip = new THREE.Matrix4().makeScale(1, -1, 1), rc = new THREE.PerspectiveCamera(); rc.matrixWorldAutoUpdate = false; rc.matrixAutoUpdate = false;
  const setCam = (c) => { G.uInvVP.value.multiplyMatrices(c.matrixWorld, c.projectionMatrixInverse); G.uCam.value.setFromMatrixPosition(c.matrixWorld); G.uProj.value.copy(c.projectionMatrix); };
  function frame() {
    cam.updateMatrixWorld(); scene.updateMatrixWorld();
    rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rc.matrixWorld.multiplyMatrices(flip, cam.matrixWorld); rc.matrixWorldInverse.multiplyMatrices(cam.matrixWorldInverse, flip);
    setCam(rc); G.uPx.value = pr * .5; renderer.setRenderTarget(T.skyR); renderer.render(skyScene, rc);
    G.uSkyTex.value = T.skyR.texture; G.uRes.value.set(T.refl.width, T.refl.height); G.uPxH.value = T.refl.height * .5; G.uFlip.value = -1; G.uRefl.value = null; floor.visible = false; rc.layers.set(0); renderer.setRenderTarget(T.refl); renderer.clear(); renderer.render(scene, rc); floor.visible = true; G.uFlip.value = 1;
    setCam(cam); G.uPx.value = pr; renderer.setRenderTarget(T.sky); renderer.render(skyScene, cam);
    G.uSkyTex.value = T.sky.texture; G.uRefl.value = T.refl.texture; G.uRes.value.set(W, HH); G.uPxH.value = HH * .5; cam.layers.enable(1); renderer.setRenderTarget(T.main); renderer.clear(); renderer.render(scene, cam);
    G.uDepth.value = T.main.depthTexture; G.uVRes.value.set(T.vol.width, T.vol.height); pass(P.vol, T.vol); P.blur.uniforms.uSrc.value = T.vol.texture; pass(P.blur, T.volB);
    P.comp.uniforms.uSrc.value = T.main.texture; P.comp.uniforms.uVol.value = T.volB.texture; pass(P.comp, T.comp);
    let src = T.comp; T.mips.forEach((m, i) => { P.down.uniforms.uSrc.value = src.texture; P.down.uniforms.uT.value.set(1 / src.width, 1 / src.height); P.down.uniforms.uFirst.value = i ? 0 : 1; pass(P.down, m); src = m; });
    for (let i = T.mips.length - 2; i >= 0; i--) { const low = i === T.mips.length - 2 ? T.mips[i + 1] : T.ups[i + 1]; P.up.uniforms.uSrc.value = T.mips[i].texture; P.up.uniforms.uLow.value = low.texture; P.up.uniforms.uT.value.set(1 / low.width, 1 / low.height); P.up.uniforms.uMixK.value = .62; pass(P.up, T.ups[i]); }
    P.final.uniforms.uSrc.value = T.comp.texture; P.final.uniforms.uBloom.value = T.ups[0].texture; pass(P.final, null);
  }

  const me = { x: 0, y: 1.65, z: 14, yaw: 0, pitch: .07, vx: 0, vz: 0 }, aim = { yaw: 0, pitch: .07 };
  const weather = { mode: 'snow', cloud: LOOK.cloud, snow: LOOK.snow, storm: 0, next: 6, flash: 0, after: 0 };
  const WX = { clear: [.20, 0, 0], snow: [LOOK.cloud, LOOK.snow, 0], storm: [.92, .0, 1] };
  const sound = makeSound();
  let flyZ = 14, phase = 'wait', tFly = 0, time = 40, last = performance.now(), joy = null, slow = 0, fast = 0, waited = 0; const keys = new Set();
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

  // Every limit keeps the eye at least a third of a metre from stone: nearer, the corner of the view would reach through it.
  function collide(x, z, ox, oz) {
    const R = .3, E = L.ENT, onStair = (x, z) => z > E.stairZ && x < E.footX, ok = (x, z) => {
      if (z > 1.2) {
        if (z < E.z0 + .55) return Math.abs(x) < 6.2 - R;
        if (z > E.z1 - .2 - R) return Math.abs(x) < E.corHW - .2 - R && z < E.corEnd - .9;
        if (x > E.x1 - .5 - R) return false;
        for (const [cx, cz] of L.ENT_COLS) if (Math.hypot(x - cx, z - cz) < .42 + R) return false;
        if (x < E.x0 + .3 + R) return onStair(x, z) ? Math.abs(z - E.upZ) < E.upHW - .2 - R && x > E.upEnd + .9 : false;
        // The flight is entered at its foot or left at its foot, never through the balustrade.
        if (onStair(x, z) !== onStair(ox, oz) && Math.min(z, oz) < E.stairZ + .35 + R) return false;
        if (x < E.footX + .5 + R && z > E.z1 - .62 - R) return false;
        return Math.abs(z - E.stairZ - .1) > .28 + R || x > E.footX + .5 + R;
      }
      if (z > -2.6) return Math.abs(x) < 2.1 || (z < -.5 && Math.abs(x) > 3.0 && Math.abs(x) < 11.75);
      if (z < -71.2 || Math.abs(x) > 11.75) return false;
      if (Math.hypot(Math.abs(x) - 2.75, z + 59.2) < .55 + R) return false;
      for (const t of L.TABLE_X) if (Math.abs(x - t) < 1.2 + R && z < L.TABLE_Z0 + R && z > L.TABLE_Z1 - R) return false;
      return !(Math.abs(x) < L.HIGH_HX + R && z < L.HIGH_Z + .6 + R && z > L.HIGH_Z - 1.9);
    };
    if (ok(x, z)) return [x, z]; if (ok(ox, z)) return [ox, z]; if (ok(x, oz)) return [x, oz];
    // Walking straight at a round column or candle stand would stick; a flat wall still refuses both of these.
    const dx = x - ox, dz = z - oz; for (const a of [1.2, -1.2]) { const c = Math.cos(a) * .9, s = Math.sin(a) * .9, p = [ox + dx * c - dz * s, oz + dx * s + dz * c]; if (ok(...p)) return p; }
    return [ox, oz];
  }
  // A shut door answers whoever tries it: the latch rattles, a light comes up behind it, someone stops on the other side and knocks back.
  const KNOCKS = [2.5, 2.78, 3.3], pulse = (t, a, b) => t > a && t < b ? Math.sin((t - a) / (b - a) * Math.PI) : 0, dm = new THREE.Object3D(); let pushT = 0;
  function tryDoor(i) { const k = knockers[i]; if (!k || k.t >= 0) return; k.t = 0; k.from = Math.random() < .5 ? -1 : 1; sound.latch(k.heavy); if (!k.heavy) for (const d of KNOCKS) sound.knock(d); }
  function nearDoor(reach) { return L.TRY.findIndex(([x, z, nx, nz]) => { const dx = me.x - x, dz = me.z - z; return Math.abs(dx * nx + dz * nz) < reach && Math.abs(dx * nz - dz * nx) < 1.3; }); }
  function doorsStep(dt) {
    knockers.forEach((k, i) => {
      if (k.t < 0) return; k.t += dt; const t = k.t, done = t > 6, shake = reduced || done ? 0 : pulse(t, 0, .24) + pulse(t, .22, .5) * .8, hit = done || k.heavy ? 0 : KNOCKS.reduce((s, d) => s + (t > d ? Math.exp(-(t - d) * 16) : 0), 0);
      const u = k.glow.material.uniforms.uLeak.value; u.x = done ? 0 : smooth(.5, 1.5, t) * (1 - smooth(4.2, 6, t)) * (1 + hit * .5); u.z = k.heavy ? 0 : smooth(1.3, 2.1, t) * (1 - smooth(3.9, 4.6, t)); u.y = k.from * (.75 * (1 - smooth(1.3, 2.2, t)) + .05) - k.from * .8 * smooth(3.8, 4.7, t); k.glow.visible = !done;
      const z = -.010 * hit + .012 * shake * Math.sin(t * 95), ry = .004 * shake * Math.sin(t * 70);
      if (k.heavy) k.leaves.forEach(g => { if (g.isGroup) g.rotation.y = Math.sign(g.position.x) * (.006 * Math.abs(shake * Math.sin(t * 48))); });
      else smallDoors.forEach((m, q) => { const p = m.userData.at[k.i]; dm.position.set(p[0], p[1] + (q ? .010 * shake * Math.sin(t * 120) : 0), p[2]); dm.rotation.set(0, p[3] + ry, 0); dm.translateZ(z * (q ? 1.6 : 1)); dm.updateMatrix(); m.setMatrixAt(k.i, dm.matrix); m.instanceMatrix.needsUpdate = true; });
      if (done) k.t = -1;
    });
  }
  function begin() { if (phase !== 'wait') return; $('prompt').classList.add('gone'); sound.doors(); if (reduced) { phase = 'cut'; tFly = 0; } else { phase = 'fly'; tFly = 0; flyZ = me.z; } }
  function free() { if (phase === 'free') return; phase = 'free'; aim.yaw = me.yaw; aim.pitch = me.pitch; document.body.classList.add('free'); setTimeout(() => $('hint').classList.add('gone'), 7000); }
  function setWeather(m) { weather.mode = m; document.querySelectorAll('[data-sky]').forEach(b => b.setAttribute('aria-pressed', b.dataset.sky === m)); weather.next = 1.6; }

  function step(dt) {
    time += dt; G.uTime.value = time; const port = cam.userData.portrait;
    if (phase === 'wait') { waited += dt; me.z = 14 - Math.min(waited, 20) * .03; me.pitch = .13; }
    if (phase === 'cut') { tFly += dt; G.uFade.value = tFly < .6 ? 1 - tFly / .6 : Math.min(1, (tFly - .6) / .9); if (tFly > .6) { setOpen(1); me.z = -5; me.pitch = .34 + port * .1; } if (tFly > 1.5) { G.uFade.value = 1; free(); } }
    if (phase === 'fly') {
      tFly += dt; const t = tFly; setOpen(smooth(0, 6.2, t)); const walk = smooth(1.8, 14.5, t); me.z = flyZ + (-8.2 - flyZ) * walk; me.y = 1.65 + Math.sin(t * 5.2) * .012 * smooth(2, 4, t) * (1 - smooth(12, 14, t));
      const start = .13, peak = .80, rest = .30 + port * .12; me.pitch = start + (peak - start) * smooth(7.2, 12.6, t) + (rest - peak) * smooth(14.6, 19.5, t); me.yaw = Math.sin(smooth(8, 19, t) * Math.PI) * -.10;
      if (t > 19.6) free();
    }
    if (phase === 'free') {
      let f = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0), s = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0); aim.yaw += ((keys.has('arrowleft') ? 1 : 0) - (keys.has('arrowright') ? 1 : 0)) * dt * 1.3;
      if (joy) { f -= joy.y; s += joy.x; } const l = Math.max(1, Math.hypot(f, s)), sp = keys.has('shift') ? 6 : 3.1; f = f / l * sp; s = s / l * sp;
      const k = 1 - Math.exp(-dt * 6), sy = Math.sin(me.yaw), cy = Math.cos(me.yaw); me.vx += ((-sy * f + cy * s) - me.vx) * k; me.vz += ((-cy * f - sy * s) - me.vz) * k;
      [me.x, me.z] = collide(me.x + me.vx * dt, me.z + me.vz * dt, me.x, me.z);
      // Nose against the planks, a phone sees nothing of the door's answer, so small doors ease their visitor a step back.
      for (const [x, z, nx, nz] of L.TRY.slice(0, 4)) { const dx = me.x - x, dz = me.z - z, d = dx * nx + dz * nz; if (d > 0 && d < 1.2 && Math.abs(dx * nz - dz * nx) < 1.2) { const b = d * (1 - Math.exp(-dt * 12)); me.x -= nx * b; me.z -= nz * b; } }
      { const i = nearDoor(.6), d = i < 0 ? 0 : (-sy * f + cy * s) * L.TRY[i][2] + (-cy * f - sy * s) * L.TRY[i][3]; pushT = d > 1 ? pushT + dt : 0; if (pushT > .15) { tryDoor(i); pushT = -1.5; } }
      const g = -me.z - 60 > 0 ? Math.min(L.DAIS_STEPS, Math.floor((-me.z - 60) / L.DAIS_TREAD) + 1) * L.DAIS_RISE : me.z > L.ENT.stairZ && me.x < L.ENT.footX ? Math.min(L.LANDING, (L.ENT.footX - me.x) / L.ENT.run * L.ENT.rise) : 0; me.y += (1.65 + g - me.y) * (1 - Math.exp(-dt * 8));
      const kl = 1 - Math.exp(-dt * 14); me.yaw += (aim.yaw - me.yaw) * kl; me.pitch += (aim.pitch - me.pitch) * kl;
    }
    const w = WX[weather.mode], kw = 1 - Math.exp(-dt * .55); weather.cloud += (w[0] + Math.sin(time * .021) * .06 - weather.cloud) * kw; weather.snow += (w[1] - weather.snow) * kw; weather.storm += (w[2] - weather.storm) * kw; G.uCloud.value = weather.cloud; G.uSnow.value = weather.snow; G.uStorm.value = weather.storm; G.uMoonPow.value = 1 - weather.storm * .75;
    if (weather.mode === 'storm' && !reduced) { weather.next -= dt; if (weather.next < 0) { weather.next = 5 + Math.random() * 8; weather.flash = 1; weather.after = .13; const a = Math.random() * 6.28; G.uFlashDir.value.set(Math.cos(a) * .6, .55, Math.sin(a) * .8 - .3).normalize(); sound.thunder(1.2 + Math.random() * 2); } if (weather.after > 0) { weather.after -= dt; if (weather.after <= 0) weather.flash = Math.max(weather.flash, .7); } }
    weather.flash *= Math.exp(-dt * 5.5); G.uFlash.value = weather.flash; G.uFlashE.value = weather.flash * 7;
    G.uGate.value = smooth(-1, 4, me.z); if (phase !== 'shot' && phase !== 'wait') G.uEnt.value = Math.max(G.uEnt.value, smooth(-3, -7, me.z));
    doorsStep(dt); meteor.update(time, dt, weather.mode !== 'storm' && !reduced);
    cam.position.set(me.x, me.y, me.z); cam.rotation.set(me.pitch, me.yaw, 0, 'YXZ');
  }

  // Median, and two bad windows in a row: one slow frame while a shader compiles must not cost sharpness for the whole visit.
  const win = [], prFull = pr; let badRun = 0, goodRun = 0, raises = 0;
  function adapt(ms) {
    if (ms > 250) return; win.push(ms); if (win.length < 40) return; const m = win.sort((a, b) => a - b)[20]; win.length = 0; const lim = hi ? 20 : 30;
    if (m > lim) { goodRun = 0; if (++badRun >= 2 && pr > .7) { badRun = 0; slow++; pr = Math.max(.7, pr * (m > lim * 1.5 ? .75 : .87)); resize(); } }
    else { badRun = 0; if (++goodRun > 12 && pr < prFull && raises < 2) { goodRun = 0; raises++; pr = Math.min(prFull, pr * 1.15); resize(); } }
  }
  function loop(now) { const ms = now - last; last = now; if (!document.hidden) { step(Math.min(.05, ms / 1000)); frame(); adapt(ms); } requestAnimationFrame(loop); }

  addEventListener('keydown', e => { const k = e.key.toLowerCase(); if (phase === 'wait' && (k === 'enter' || k === ' ' || k === 'w' || k === 'arrowup') && !(e.target instanceof HTMLButtonElement)) begin(); if (/^arrow| $/.test(k) && !(e.target instanceof HTMLButtonElement)) e.preventDefault(); if (phase === 'fly' && tFly > 8 && /^(w|a|s|d|arrow.*)$/.test(k)) free(); keys.add(k); });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
  const ptr = new Map(); canvas.addEventListener('pointerdown', e => { if (phase === 'wait') return begin(); ptr.set(e.pointerId, [e.clientX, e.clientY]); try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', e => { const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1]; if (phase === 'fly') { if (tFly < 9 || Math.hypot(dx, dy) < 6) return; free(); } ptr.set(e.pointerId, [e.clientX, e.clientY]); const k = cam.fov * Math.PI / 180 / innerHeight * 1.25; aim.yaw += dx * k; aim.pitch = Math.max(-1.2, Math.min(1.5, aim.pitch + dy * k)); });
  let down = null; canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener('pointerup', e => { if (phase !== 'free' || !down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8 || performance.now() - down[2] > 400) return; const i = nearDoor(2.6); if (i >= 0 && -Math.sin(me.yaw) * L.TRY[i][2] - Math.cos(me.yaw) * L.TRY[i][3] > .6) tryDoor(i); });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, e => ptr.delete(e.pointerId));
  const st = $('stick'), kn = $('knob'), sm = e => { const b = st.getBoundingClientRect(); let x = (e.clientX - b.left - b.width / 2) / (b.width * .36), y = (e.clientY - b.top - b.height / 2) / (b.height * .36); const l = Math.max(1, Math.hypot(x, y)); joy = { x: x / l, y: y / l }; kn.style.transform = `translate(${joy.x * 30}px,${joy.y * 30}px)`; };
  st.addEventListener('pointerdown', e => { try { st.setPointerCapture(e.pointerId); } catch {} sm(e); }); st.addEventListener('pointermove', e => joy && sm(e)); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { joy = null; kn.style.transform = ''; });
  $('open').addEventListener('click', begin); document.querySelectorAll('[data-sky]').forEach(b => b.addEventListener('click', () => setWeather(b.dataset.sky)));
  $('sound').addEventListener('click', () => { const on = sound.toggle(); $('sound').setAttribute('aria-pressed', on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; });

  window.HALL = { scene, step, keys, me, G, tryDoor, doorsStep, knockers, look: (y, p) => { me.yaw = aim.yaw = y; me.pitch = aim.pitch = p; }, LOOK, renderer, get info() { return { W, HH, pr, hi, CN, phase, tFly, calls: renderer.info.render, slow }; }, goto: (n, o = {}) => { const a = SHOTS[n]; Object.assign(me, { x: a[0], y: a[1], z: a[2], yaw: a[3], pitch: a[4] }); if (o.pitch != null) me.pitch = o.pitch; me.pitch += (n === 'inside' ? .06 : 0) * cam.userData.portrait; aim.yaw = me.yaw; aim.pitch = me.pitch; me.vx = me.vz = 0; setOpen(a[5]); phase = 'shot'; G.uEnt.value = n === 'closed' || n === 'doors' ? 0 : 1; }, shot: () => { step(0); frame(); }, render: (dt = 0) => { step(dt); frame(); }, setWeather: (m) => { setWeather(m); const w = WX[m]; [weather.cloud, weather.snow, weather.storm] = w; }, weather, atlas, setTime: (t) => { time = t; }, meteor, begin, setPr: (v) => { pr = v; resize(); },
    bench: (n = 60) => { const px = new Uint8Array(4), t = performance.now(); for (let i = 0; i < n; i++) { step(1 / 60); frame(); } gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; } };
  setOpen(0); setWeather('snow'); step(0); frame(); progress(1); $('load').classList.add('gone'); document.body.classList.add('ready');
  if (shot) { document.body.classList.add('shot'); if (SHOTS[shot]) window.HALL.goto(shot); } else { last = performance.now(); requestAnimationFrame(loop); }
  window.HALL_READY = true;
}

function noiseTexture() {
  const N = 256, r = L.rng(9), data = new Uint8Array(N * N * 4);
  const layer = (per, oct) => { const out = new Float32Array(N * N); let amp = 1, tot = 0; for (let o = 0; o < oct; o++, per *= 2, amp *= .5) { const g = Float32Array.from({ length: per * per }, r); tot += amp; const s = per / N; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const fx = x * s, fy = y * s, ix = fx | 0, iy = fy | 0, f = (t) => t * t * t * (t * (t * 6 - 15) + 10), u = f(fx - ix), v = f(fy - iy), a = g[iy * per + ix], b = g[iy * per + (ix + 1) % per], c = g[((iy + 1) % per) * per + ix], d = g[((iy + 1) % per) * per + (ix + 1) % per]; out[y * N + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v); } } let lo = 1e9, hi = -1e9; for (const v of out) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return out.map(v => (v - lo) / (hi - lo)); };
  const a = layer(5, 6), b = layer(7, 6); for (let i = 0; i < N * N; i++) { data[i * 4] = a[i] * 255; data[i * 4 + 1] = b[i] * 255; data[i * 4 + 2] = r() * 255; data[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(data, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}

start().catch(e => { console.error(e); fail(/WebGL|context/i.test(e.message) ? 'This hall needs WebGL 2, which this browser has turned off.' : 'The hall could not be opened. Reload to try again.'); });
