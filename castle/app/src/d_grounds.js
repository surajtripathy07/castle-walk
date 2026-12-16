// The grounds: the outside design's castle and land, the real doorway and steps, and everything built on the lawns. One scene, drawn with the castle's renderer.
// Metres are the castle's own: the origin is the middle of the front doors at floor level, x south, z west (out of the doors).
import * as THREE from 'three';
import { unpack, createFar } from './d_far.js';
import { makeKit, propMaterial, STONE, WOOD, PLAIN, LIT, IRON, ROUGH } from './d_kit.js';
import { PLAN, bare } from './d_where.js';
import { inStands } from './d_lawns.js';
import { places } from './d_places.js'; import { makeBroom } from './d_broom.js';

export const DOOR = { z: .6, hw: 2.5, spring: 5.2, off: .798, top: 8.4 }; // the leaf plane and the clear opening, as in the Entrance Hall
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export async function makeGrounds({ renderer, bytes, blocks = [], turn = async () => { }, small = true }) {
  const castle = await unpack(bytes.castleGeo, bytes.castleLight, turn); await turn('grounds: castle unpacked'); const low = await unpack(bytes.landGeo, bytes.landLight, turn); await turn('grounds: land unpacked');
  const H = low.head, G = { DOOR, PLAN, open: 0, time: 0, lamps: [], walls: [], posts: [], lines: [], floors: [], zones: [], live: [], inside: null };
  H.ways = [...H.ways.filter(w => !(w[0] > -20 && w[0] < 30 && w[1] > 10 && w[3] < 30)), ...PLAN.ways]; H.gone = PLAN.gone;
  let far = null; PLAN.level = H.level; H.prep = (groundAt, head) => { G.groundAt0 = groundAt; PLAN.prep(groundAt, head); }; H.trees = (list, groundAt, turn) => PLAN.trees(list, groundAt, turn);
  far = await createFar({ castle, lands: [low] }, renderer, { dpr: 1, size: [400, 800], turn }); far.bare = bare; far.lift = 4.2; far.setHour('night');
  // A bright moon: the lawns, paths and walls must read on a phone held in a lit room. The low sky is lifted too, so trees and towers stand dark against it.
  { const U = far.U; U.uSun.value.multiplyScalar(2.1); U.uLow.value.multiplyScalar(1.7); U.uMid.value.multiplyScalar(1.45); U.uTop.value.multiplyScalar(1.2); } far.grass.visible = true; await turn('grounds: land');
  const g0 = far.lands[0].groundAt; G.far = far; G.cam = far.cam; G.level = H.level;

  // ---- What the visitor stands on: the land, then anything built over it (steps, floors), highest that the visitor can step up to.
  G.groundAt = (x, z, y = 1e9) => { let h = g0(x, z); for (const f of G.floors) if (x > f[0] && x < f[1] && z > f[2] && z < f[3]) { const fy = typeof f[4] === 'function' ? f[4](x, z) : f[4]; if (fy <= y + .6 && (fy > h || f[5])) h = fy; } return h; };
  // ---- Where the front wall stands: read from the design's own stone, so the doorway is cut where the wall is.
  { const m = far.solids.children[0].geometry, P = m.attributes.position, N = m.attributes.nor; let fz = -1e9; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < 5 && P.getY(i) < 9 && P.getY(i) > -1 && N.getZ(i) > .8) fz = Math.max(fz, P.getZ(i)); G.wallZ = fz > 0 && fz < 6 ? fz : 1.6; }
  const K = makeKit(), KO = makeKit(), ctx = { G, far, K, KO, g: G.groundAt, g0, H, STONE, WOOD, PLAIN, LIT, IRON, ROUGH, ss, clamp };
  // ---- The doorway, cut through the front wall: jambs and a deep pointed arch between the wall's face and the leaves, a sill, and the steps down to the gravel.
  { const z0 = DOOR.z, z1 = G.wallZ + .35, st = [.082, .085, .092], dk = [.052, .054, .058], hw = DOOR.hw, sp = DOOR.spring;
    for (const s of [-1, 1]) { K.box(Math.min(s * hw, s * (hw + .9)), Math.max(s * hw, s * (hw + .9)), -1.3, sp, z0 - .5, z1, st, STONE); for (let i = 0; i < 3; i++) K.drum(s * (hw - .02 + i * .27), z0 + .25 + i * .34, [[0, .17], [.5, .15], [sp - .3, .13], [sp, .17]], dk, STONE, 8); }
    K.arch(0, sp, hw, hw + .9, z0 - .5, z1, st, STONE, DOOR.off); for (let i = 0; i < 3; i++) K.arch(0, sp, hw + i * .27 - .12, hw + i * .27 + .1, z0 + .1 + i * .34, z0 + .36 + i * .34, dk, STONE, DOOR.off);
    // wall above and beside the arch, up to where the design's own wall begins again
    for (const s of [-1, 1]) K.box(Math.min(s * (hw + .9), s * 3.45), Math.max(s * (hw + .9), s * 3.45), -1.3, 8.8, z1 - .5, z1, st, STONE); K.box(-3.45, 3.45, 8.3, 9.4, z1 - .5, z1, st, STONE);
    { const R = hw + .9 + DOOR.off, n = 12; for (let i = 0; i < n; i++) { const X = -3.45 + 6.9 * i / n, X1 = -3.45 + 6.9 * (i + 1) / n, top = (x) => sp + Math.sqrt(Math.max(0, R * R - (Math.abs(x) + DOOR.off) ** 2)), y = Math.min(top(X), top(X1)); if (Math.abs((X + X1) / 2) < hw + .9) K.box(X, X1, Math.max(sp, y), 8.4, z1 - .5, z1, st, STONE, 'xX'); } }
    // the two leaves as the grounds show them while the hall is asleep: shut oak, iron straps
    const L = makeKit(); for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const a = s * i * hw / 5, b = s * (i + 1) * hw / 5; L.box(Math.min(a, b) + .006, Math.max(a, b) - .006, .03, 8.5, z0 - .07, z0 + .07, [.020, .018, .016], WOOD); } for (const y of [.35, 2.9, 5.1]) L.box(Math.min(0, s * hw) + (s > 0 ? .02 : 0), Math.max(0, s * hw) - (s > 0 ? 0 : .02), y - .17, y + .17, z0 + .04, z0 + .13, [.018, .018, .02], IRON); }
    G.leaves = new THREE.Mesh(L.geometry(), propMaterial(far, { moon: .5 })); G.leaves.frustumCulled = false; far.S.add(G.leaves); far.hideInMirror.push(G.leaves);
    // sill, landing and steps: a broad flight, wide enough for a crowd to come up together
    const S = PLAN.steps, foot = -S.n * S.rise, pave = [.21, .212, .215]; K.box(-hw - .9, hw + .9, -1.3, 0, z0 - .5, S.z0, pave, STONE); K.box(-S.w0, S.w0, -1.6, 0, z1 - .2, S.z0, pave, STONE);
    for (let i = 0; i < S.n; i++) { const y = -(i + 1) * S.rise, za = S.z0 + i * S.going, w = S.w0 + (S.w1 - S.w0) * (i + 1) / S.n; K.box(-w, w, -1.9, y, za, za + S.going + (i === S.n - 1 ? 0 : .02), [pave[0] - i * .004, pave[1] - i * .004, pave[2] - i * .004], STONE); K.box(-w, w, y - .035, y + .004, za + S.going - .07, za + S.going + .022, [.36, .36, .37], PLAIN, 'y'); /* a pale worn nosing, so each step shows at night */ }
    for (const s of [-1, 1]) { const x0 = s * S.w0, x1 = s * (S.w1 + 1.3); K.box(Math.min(x0, x1), Math.max(x0, x1), -6, .55, z1 - .2, S.z0 + .4, st, STONE); K.box(Math.min(s * S.w1, x1), Math.max(s * S.w1, x1), -6, .55 - S.n * S.rise * .55, S.z0 + .4, S.z1 + .5, st, STONE); K.box(Math.min(s * (S.w1 - .2), s * (S.w1 + 1.5)), Math.max(s * (S.w1 - .2), s * (S.w1 + 1.5)), -6, foot + .9, S.z1 + .3, S.z1 + 2, st, STONE); K.drum(s * (S.w1 + .65), S.z1 + 1.15, [[foot + .9, .5], [foot + 1.3, .42], [foot + 2.3, .36], [foot + 2.5, .6], [foot + 2.75, .6], [foot + 3.3, .08]], dk, STONE, 8);
      G.walls.push([Math.min(x0, x1), Math.max(x0, x1), z1 - .6, S.z0 + .4], [Math.min(s * S.w1, x1), Math.max(s * S.w1, x1), S.z0, S.z1 + 2]); }
    // gravel where the carriages stop
    // The land falls away to the north of the doors, so the gravel is laid level below the steps and eases down to the lawn at its edges.
    const gx = S.w1 + 6, gz = 11, gh = (x, z) => { const e = Math.min(x + gx, gx - x, S.z1 + gz - z), t = ss(0, 6, e), l = g0(x, z) + .05; return l + (Math.max(foot, l) - l) * t; };
    { const nx = 22, nz = 8, col = [.16, .155, .145]; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const xa = -gx + 2 * gx * i / nx, xb = -gx + 2 * gx * (i + 1) / nx, za = S.z1 + gz * j / nz, zb = S.z1 + gz * (j + 1) / nz; K.quad([xa, gh(xa, zb), zb], [xb, gh(xb, zb), zb], [xb, gh(xb, za), za], [xa, gh(xa, za), za], col, PLAIN, [0, 1, 0]); } K.box(-gx, gx, -6, foot, S.z1 - .05, S.z1, st, STONE, 'yYz'); }
    G.floors.push([-S.w1, S.w1, z0 - .6, S.z1, (x, z) => z < S.z0 ? 0 : -Math.min(S.n, Math.floor((z - S.z0) / S.going) + 1) * S.rise, 1], [-gx, gx, S.z1, S.z1 + gz, gh, 1]);
    G.stepsFoot = [0, -S.n * S.rise, S.z1 + 3];
    // torchlight from the hall falls on the landing and the top steps while the leaves stand open
    G.lamps.push({ p: [0, 3.4, 2.0, 17], c: [1.25, .62, .24], shade: true }); }
  await turn('grounds: doorway');
  // ---- Everything else on the lawns
  for (const make of places) { await make(ctx); await turn('grounds: places'); }
  const shade = new THREE.Mesh(K.geometry(), propMaterial(far, { moon: 1, lamps: G.lamps.filter(l => l.shade) })), open = new THREE.Mesh(KO.geometry(), propMaterial(far, { moon: 1, lamps: G.lamps.filter(l => !l.shade), side: THREE.DoubleSide })); G.shade = shade; for (const m of [shade, open]) { m.frustumCulled = false; far.S.add(m); far.hideInMirror.push(m); } G.tris = K.count() + KO.count();
  // The depth-only arch that keeps the hall's picture when the visitor looks in through the open doors.
  { const sh = new THREE.Shape(), R = DOOR.hw + DOOR.off, n = 12; sh.moveTo(-DOOR.hw, 0); sh.lineTo(DOOR.hw, 0); sh.lineTo(DOOR.hw, DOOR.spring); for (let i = 1; i <= n; i++) { const a = Math.acos(DOOR.off / R) * i / n; sh.lineTo(R * Math.cos(a) - DOOR.off, DOOR.spring + R * Math.sin(a)); } for (let i = n - 1; i >= 0; i--) { const a = Math.acos(DOOR.off / R) * i / n; sh.lineTo(-(R * Math.cos(a) - DOOR.off), DOOR.spring + R * Math.sin(a)); } const m = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.position.z = DOOR.z; m.renderOrder = -5; m.visible = false; m.frustumCulled = false; far.S.add(m); G.hole = m; far.hideInMirror.push(m); }

  // ---- Only the ways within sight are handed to the ground's shader, nearest first: it measures every ground pixel against each of them.
  const wayMats = []; far.S.traverse(o => { if (o.material?.uniforms?.uWay) wayMats.push(o.material); }); let wayAt = [1e9, 0]; G.ways = H.ways.length;
  const sortWays = (x, z) => { const segD = (w) => { const dx = w[2] - w[0], dz = w[3] - w[1], t = clamp(((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); return Math.hypot(x - w[0] - dx * t, z - w[1] - dz * t); }, near = H.ways.map(w => [segD(w), w]).filter(q => q[0] < 520).sort((a, b) => a[0] - b[0]); for (const m of wayMats) { const A = m.uniforms.uWay.value, W = m.uniforms.uWayW.value; for (let i = 0; i < A.length; i++) { const w = near[i]?.[1]; if (w) A[i].set(w[0], w[1], w[2], w[3]); W[i] = w ? w[4] : 0; } } G.waysNear = Math.min(near.length, wayMats[0]?.uniforms.uWay.value.length || 0); };
  // ---- Walking
  const me = G.me = { x: 0, y: 1.65, z: 3, yaw: Math.PI, pitch: 0, vx: 0, vz: 0 }, aim = G.aim = { yaw: Math.PI, pitch: 0 }; G.eye = 1.65; let feet = 0, sown = [1e9, 0];
  const castleAt = (x, z) => { for (const b of blocks) if (x > b[0] && x < b[1] && z > b[2] && z < b[3]) return true; return false; };
  G.free = (x, z, ox, oz) => { const R = .35;
    if (G.inside) return G.inside.free(x, z, ox, oz);
    if (z < DOOR.z + .05 && !(Math.abs(x) < DOOR.hw - R && G.open > .7 && z > DOOR.z - 1.5)) { if (Math.abs(x) < 3.4 && z > -1) return false; }
    if (castleAt(x, z) && !(Math.abs(x) < DOOR.hw + .9 && z > -1 && z < G.wallZ + 1)) return false; if (Math.abs(x) > DOOR.hw - R && Math.abs(x) < DOOR.hw + 1.2 && z < G.wallZ + .5 && z > -1) return false;
    for (const w of G.walls) if (x > w[0] - R && x < w[1] + R && z > w[2] - R && z < w[3] + R) return false;
    for (const l of G.lines) { const dx = l[2] - l[0], dz = l[3] - l[1], u = clamp(((x - l[0]) * dx + (z - l[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1); if (Math.hypot(x - l[0] - dx * u, z - l[1] - dz * u) < l[4] + R) return false; }
    if (inStands(x, z) || PLAN.gateOut(x, z) || PLAN.treeAt(x, z, R)) return false;
    for (const q of G.posts) if ((x - q[0]) ** 2 + (z - q[1]) ** 2 < (q[2] + R) ** 2) return false;
    const h = g0(x, z), d = Math.hypot(x - ox, z - oz) || 1e-6; if (h < G.level + .25 && G.groundAt(x, z, feet + .01) < G.level + .25) return false; if (Math.abs(h - g0(ox, oz)) / d > 1.15 && d > .02 && G.groundAt(x, z, feet + .01) === h) return false;
    if (PLAN.out(x, z)) return false; return true; };
  const tryMove = (x, z, ox, oz) => { if (G.free(x, z, ox, oz)) return [x, z]; if (G.free(ox, z, ox, oz)) return [ox, z]; if (G.free(x, oz, ox, oz)) return [x, oz]; const dx = x - ox, dz = z - oz; for (const a of [.9, -.9]) { const c = Math.cos(a) * .8, s = Math.sin(a) * .8, p = [ox + dx * c - dz * s, oz + dx * s + dz * c]; if (G.free(p[0], p[1], ox, oz)) return p; } return [ox, oz]; };
  // input: { f, s } wanted speed ahead and to the right in m/s, or { wx, wz } in the world's own axes; turn in radians a second.
  G.step = (dt, inp = {}) => { if (G.fly?.on) return G.fly.step(dt, inp); G.time += dt; let wx, wz; if (inp.wx !== undefined) { wx = inp.wx; wz = inp.wz; } else { const f = inp.f || 0, s = inp.s || 0, sy = Math.sin(me.yaw), cy = Math.cos(me.yaw); wx = -sy * f + cy * s; wz = -cy * f - sy * s; }
    const k = 1 - Math.exp(-dt * 6); me.vx += (wx - me.vx) * k; me.vz += (wz - me.vz) * k; const n = Math.max(1, Math.ceil(Math.hypot(me.vx, me.vz) * dt / .25)); for (let i = 0; i < n; i++) [me.x, me.z] = tryMove(me.x + me.vx * dt / n, me.z + me.vz * dt / n, me.x, me.z);
    for (const p of G.zones) { const inz = p.in(me.x, me.z); if (inz && G.inside !== p) { G.inside = p; } else if (!inz && G.inside === p) G.inside = null; }
    const h = G.inside ? G.inside.floor(me.x, me.z) : G.groundAt(me.x, me.z, feet + .01); feet += (h - feet) * (1 - Math.exp(-dt * (h > feet ? 14 : 9))); if (Math.abs(h - feet) > 3) feet = h; me.y = feet + G.eye;
    const kl = 1 - Math.exp(-dt * 14); me.yaw += (aim.yaw - me.yaw) * kl; me.pitch += (aim.pitch - me.pitch) * kl; G.place(); for (const f of G.live) f(dt, G.time); };

  G.place = () => { if (Math.hypot(me.x - wayAt[0], me.z - wayAt[1]) > 20) { sortWays(me.x, me.z); wayAt = [me.x, me.z]; } const c = far.cam; c.position.set(me.x, me.y, me.z); c.rotation.set(me.pitch, me.yaw, 0, 'YXZ'); c.updateMatrixWorld(); if (Math.hypot(me.x - sown[0], me.z - sown[1]) > 4) { far.sow(me.x, me.z); sown = [me.x, me.z]; far.grass.visible = !G.inside; } };
  G.enter = (p) => { Object.assign(me, p); G.planted?.(Math.hypot(p.x + 520, p.z - 150) < 520); if (p.y === undefined || p.feet !== undefined) feet = p.feet ?? G.groundAt(me.x, me.z); else feet = p.y - G.eye; me.y = feet + G.eye; aim.yaw = me.yaw; aim.pitch = me.pitch; G.inside = null; for (const z of G.zones) if (z.in(me.x, me.z)) G.inside = z; sown = [1e9, 0]; G.place(); };
  G.setView = (fov, aspect) => { const c = far.cam; if (c.fov !== fov || c.aspect !== aspect) { c.fov = fov; c.aspect = aspect; c.near = .12; c.far = 7000; c.updateProjectionMatrix(); } };
  G.resize = (w, h, pr) => far.resize(w, h, pr);
  // mode: 'all' the whole picture; 'under' keeps what is already drawn wherever depth has been written (the hall's picture through the arch, or the hall itself round the arch).
  G.frame = ({ mode = 'all', shut = true, target = null, mirror = true } = {}) => { G.leaves.visible = shut; shade.material.uniforms.uLampK.value = shut ? 0 : G.open; G.hole.visible = mode === 'arch'; far.U.uClear.value = 1; if (mode === 'all') { renderer.setRenderTarget(target); renderer.clear(); } far.render(G.time, mirror && me.y < 60 && !(G.depthIn > .6)); /* deep among the trees the lake cannot be seen, so its mirror picture is not drawn */ };
  // The name of where the visitor stands: the nearest named place whose ring the visitor is inside.
  G.where = () => { let best = null, bd = 1e9; for (const n of PLAN.names) { const d = Math.hypot(me.x - n[2], me.z - n[3]) / n[4]; if (d < 1 && d < bd) { bd = d; best = n; } } return best; };
  G.memory = () => ({ tris: G.tris, mirror: [far.RT.width, far.RT.height] });
  G.dispose = () => { G.sound?.off(); far.S.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) for (const q of Array.isArray(m) ? m : [m]) { for (const u of Object.values(q.uniforms || {})) if (u.value?.isTexture) u.value.dispose(); q.map?.dispose(); q.dispose(); } }); far.RT.dispose(); far.T.dispose(); };
  makeBroom({ G, far, still: () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches, setFeet: (v) => { feet = v; } });
  G.place(); return G;
}
