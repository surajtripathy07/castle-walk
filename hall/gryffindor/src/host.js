// What a finished room is given to run on. The castle hands a room the same object (makeHost in app/src/engine.js); this one is for the room's own page, so one main.js serves both.
// Use: alone({ THREE, start, geo, noise, names, query }) from the room's page.js. names maps a joined room's id to its page, for the stairs between rooms.
const POSE = ['turn', 'radius', 'yaw', 'pitch', 'lift'];
export async function alone({ THREE, start, geo, noise, id, names = {}, query = new URLSearchParams(location.search), json = {}, sound }) {
  const $ = (i) => document.getElementById(i), canvas = $('view'), phone = matchMedia('(pointer: coarse)').matches && Math.min(innerWidth, innerHeight) < 700, shot = query.has('shot');
  const bar = (k, t) => { if ($('bar')) $('bar').style.transform = `scaleX(${k})`; if (t && $('loadmsg')) $('loadmsg').textContent = t; };
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' }); renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping; renderer.autoClear = false;
  for (const x of ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear']) renderer.getContext().getExtension(x);
  const raw = window.ROOM_ASSETS = {}, list = window.ROOM_MANIFEST || [], all = list.reduce((s, f) => s + f[1], 0) || 1; let got = 0;
  await Promise.all(list.map(([f, n]) => new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'assets/' + f; s.onload = () => { bar(.8 * (got += n) / all); ok(); }; s.onerror = () => no(Error('Could not load ' + s.src)); document.head.append(s); })));
  const assets = { ...json }; for (const k in raw) assets[k] = typeof raw[k] === 'string' && raw[k].length > 2000 ? Uint8Array.from(atob(raw[k]), (c) => c.charCodeAt(0)) : raw[k];
  const size = { w: 0, h: 0, W: 0, HH: 0, pr: 1 }, measure = () => { size.w = innerWidth; size.h = innerHeight; size.pr = Math.min(devicePixelRatio || 1, phone ? 1.75 : 2); size.W = Math.max(2, Math.round(size.w * size.pr)); size.HH = Math.max(2, Math.round(size.h * size.pr)); renderer.setPixelRatio(1); renderer.setSize(size.W, size.HH, false); canvas.style.width = size.w + 'px'; canvas.style.height = size.h + 'px'; }; measure();
  const wait = () => new Promise((r) => setTimeout(r)), tiny = new THREE.WebGLRenderTarget(16, 32), keys = new Set(); let api, away = null, gone = 0, soundOn = false;
  // What must last a whole visit goes through sessionStorage here, since each room is a page of its own.
  const KEEP = 'castle.visit', visit = new Proxy((() => { try { return JSON.parse(sessionStorage.getItem(KEEP)) || {}; } catch { return {}; } })(), { set(o, k, v) { o[k] = v; try { sessionStorage.setItem(KEEP, JSON.stringify(o)); } catch {} return true; } });
  const HX = { id, alone: true, xmas: query.get('season') !== 'plain', visit, query, saved: null, assets, renderer, canvas, body: document.body, $: (i) => $(i) || document.createElement('i'), size, small: phone, keys, joy: null, out: null, tiny, tinyHF: new THREE.WebGLRenderTarget(16, 32, { type: THREE.HalfFloatType }),
    speed: () => keys.has('shift') ? 3.6 : 2.1, sound: () => { soundOn = !soundOn; return api.sound.toggle(); }, turn: wait, gate: () => false, ajar: () => 0, on: (t, e, f) => t.addEventListener(e, f),
    geo: async (f, ...a) => { await wait(); return geo[f](...a); }, noise: async () => noise(),
    bitmap: (b, o) => createImageBitmap(new Blob([b]), o), async upload(t, bmp) { renderer.initTexture(t); bmp?.close(); },
    compile: async (l, c) => { for (const o of l) await renderer.compileAsync(o, c); }, async warm(scene, cam) { await renderer.compileAsync(scene, cam); },
    async warmPasses(mats, mesh, scene, cam) { for (const m of mats) { mesh.material = m; await renderer.compileAsync(scene, cam); } }, async cube(cc, scene) { const a = renderer.autoClear; renderer.autoClear = true; cc.update(renderer, scene); renderer.autoClear = a; },
    near() {}, leave(o) { if (away) return true; const q = new URLSearchParams({ from: id }); for (const k of POSE) q.set(k, (+o[k]).toFixed(4)); for (const [k, v] of query) if (!q.has(k) && !POSE.includes(k)) q.set(k, v); away = `${names[o.to]}?${q}`; gone = .4; return true; } };
  addEventListener('keydown', (e) => keys.add(e.key.toLowerCase())); addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear()); addEventListener('pageshow', (e) => { if (e.persisted) location.reload(); });
  api = await start(HX); bar(1); addEventListener('resize', () => { measure(); api.resize(); });
  const from = query.get('from'), pose = from && { from }; if (pose) for (const k of POSE) pose[k] = Number(query.get(k)) || 0; api.enter(pose || null); api.step(0); api.frame(); $('load')?.classList.add('gone'); window.ROOM = { ...api, HX, size }; window.ROOM_READY = true;
  let last = performance.now(); const loop = (t) => { const dt = Math.min(.05, (t - last) / 1000); last = t; if (away) { canvas.style.opacity = Math.max(0, gone / .4); if ((gone -= dt) <= 0) { if (!shot) return void (location.href = away); } } else api.step(dt); api.frame(); requestAnimationFrame(loop); }; if (!shot) requestAnimationFrame(loop); return api;
}
