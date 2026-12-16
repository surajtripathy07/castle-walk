// The broom: outside only. The visitor mounts where the visitor stands, rises, flies the way the visitor looks, and comes down on ground the visitor can walk away from.
// While the visitor flies the grounds' own walking step is not run: this file moves the visitor. Nothing here is drawn from any film; the handle is a plain polished stick of our own.
import * as THREE from 'three'; import { PLAN } from './d_where.js'; import { inStands } from './d_lawns.js';

// One switch for the Astronomy Tower: false, and the broom neither lands there nor offers to.
export const TOWER_ON = true;
// The tower top in map metres: its middle, the radius of the outside model's own (wider) top that is cut away while the castle draws its own, the floor, and the castle's free spot the visitor is set down on.
const DROP = 22 /* down to where the shaft leaves the roofs: cut higher, what is left hides the steps and the lawn straight below */, TOWER = { c: [0, -6], cut: 11.6, y: 108, at: [.33, -3.32] };

export function makeBroom({ G, far, still, setFeet }) {
  const me = G.me, aim = G.aim, calm = still(), CELL = 2, CLEAR = 2.4, RISE = 12;
  const F = G.fly = { on: false, k: 0, state: 'down', v: [0, 0, 0], speed: 0, lean: 0, ready: false, walkable: 0, top: 120, said: null };
  // ---- What is solid under the visitor. The castle is read once from its own triangles into a grid of roof heights; the land and the water are asked for as the visitor goes.
  const body = far.solids.children[0].geometry, P = body.attributes.position, IX = body.index; body.computeBoundingBox(); const bb = body.boundingBox, gx0 = bb.min.x - CELL, gz0 = bb.min.z - CELL, gw = Math.ceil((bb.max.x - bb.min.x) / CELL) + 3, gh = Math.ceil((bb.max.z - bb.min.z) / CELL) + 3, roof = new Float32Array(gw * gh).fill(-1e9);
  F.top = bb.max.y + 40; F.box = [bb.min.x, bb.max.x, bb.min.z, bb.max.z, bb.max.y];
  let ti = 0; const nt = (IX ? IX.count : P.count) / 3, put = (x, y, z) => { const i = Math.floor((x - gx0) / CELL), j = Math.floor((z - gz0) / CELL); if (i >= 0 && j >= 0 && i < gw && j < gh && y > roof[j * gw + i]) roof[j * gw + i] = y; };
  // A triangle is marked by points across it no further apart than half a cell, so no roof is missed between its corners.
  const readRoofs = (ms) => { const t0 = performance.now(), v = [0, 0, 0, 0, 0, 0, 0, 0, 0]; while (ti < nt) { for (let c = 0; c < 3; c++) { const i = IX ? IX.getX(ti * 3 + c) : ti * 3 + c; v[c * 3] = P.getX(i); v[c * 3 + 1] = P.getY(i); v[c * 3 + 2] = P.getZ(i); }
      const e = Math.max(Math.hypot(v[3] - v[0], v[5] - v[2]), Math.hypot(v[6] - v[0], v[8] - v[2]), Math.hypot(v[6] - v[3], v[8] - v[5])), n = Math.min(40, Math.max(1, Math.ceil(e / (CELL * .5))));
      for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const u = a / n, w = b / n, q = 1 - u - w; put(v[0] * q + v[3] * u + v[6] * w, v[1] * q + v[4] * u + v[7] * w, v[2] * q + v[5] * u + v[8] * w); }
      ti++; if ((ti & 255) === 0 && performance.now() - t0 > ms) return false; } return true; };
  const roofAt = (x, z) => { const i = Math.floor((x - gx0) / CELL), j = Math.floor((z - gz0) / CELL); return i >= 0 && j >= 0 && i < gw && j < gh ? roof[j * gw + i] : -1e9; };
  const land = (x, z) => Math.max(G.groundAt0 ? G.groundAt0(x, z) : G.groundAt(x, z), G.level);
  // The lowest the visitor's eye may be at a spot: over the land, the water, a roof, a tree the visitor would otherwise pass through, or one of the standing things the visitor can walk into.
  const floorAt = (x, z) => { const g = land(x, z); let h = Math.max(g, roofAt(x, z)); if (PLAN.treeAt(x, z, 1.2)) h = Math.max(h, g + 24); for (const q of G.posts) if ((x - q[0]) ** 2 + (z - q[1]) ** 2 < (q[2] + 1.5) ** 2) h = Math.max(h, g + 22); for (const w of G.walls) if (x > w[0] - 1 && x < w[1] + 1 && z > w[2] - 1 && z < w[3] + 1) h = Math.max(h, g + 9); if (inStands(x, z)) h = Math.max(h, g + 26); if (PLAN.gateOut(x, z)) h = 1e6; /* beyond the gates nothing is built: the wall's line holds at any height */ return h + CLEAR; };

  // ---- Where the visitor may be set down: ground reached on foot from the front steps. Found a little each frame, spreading outward from the steps.
  const WS = 4, W0 = [-1400, -1100], WN = 700, seen = new Uint8Array(WN * WN), queue = []; let qi = 0; const wkey = (x, z) => [Math.floor((x - W0[0]) / WS), Math.floor((z - W0[1]) / WS)], wc = (i, j) => [W0[0] + (i + .5) * WS, W0[1] + (j + .5) * WS];
  { const [i, j] = wkey(0, 22); seen[j * WN + i] = 1; queue.push(i, j); }
  const spread = (ms) => { const t0 = performance.now(); let n = 0; while (qi < queue.length) { const i = queue[qi++], j = queue[qi++], [x, z] = wc(i, j); for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= WN || b >= WN || seen[b * WN + a]) continue; const [nx, nz] = wc(a, b); let ok = true; /* half-metre steps: with a metre, the flood stepped across the thin line that shuts the front doors and found the courts inside */ for (let s = 1; s <= 8 && ok; s++) ok = G.free(x + (nx - x) * s / 8, z + (nz - z) * s / 8, x + (nx - x) * (s - 1) / 8, z + (nz - z) * (s - 1) / 8); if (ok) { seen[b * WN + a] = 1; queue.push(a, b); F.walkable++; } }
      if ((++n & 15) === 0 && performance.now() - t0 > ms) return false; } return true; };
  // The nearest such ground to a point, looking outward ring by ring.
  const nearestGround = (x, z) => { const [ci, cj] = wkey(x, z); for (let r = 0; r < 400; r++) { let best = null, bd = 1e9; for (let a = -r; a <= r; a++) for (const [i, j] of r ? [[ci + a, cj - r], [ci + a, cj + r], [ci - r, cj + a], [ci + r, cj + a]] : [[ci, cj]]) { if (i < 0 || j < 0 || i >= WN || j >= WN || !seen[j * WN + i]) continue; const [px, pz] = wc(i, j), d = Math.hypot(px - x, pz - z); /* with room round it (its four neighbours are ground too), free where the visitor will stand, and not in the courts inside the castle's walls, which the outside model does not furnish */ if (d < bd && seen[j * WN + i - 1] && seen[j * WN + i + 1] && seen[(j - 1) * WN + i] && seen[(j + 1) * WN + i] && land(px, pz) > G.level + .4 && roofAt(px, pz) < -1e8 && !(px > F.box[0] && px < F.box[1] && pz > F.box[2] && pz < -2) && G.free(px, pz, px, pz)) { bd = d; best = [px, pz]; } } if (best) return best; } return [0, 22]; };

  // ---- The handle, low in the visitor's view
  const stick = new THREE.Group(); { const g = new THREE.CylinderGeometry(.012, .019, 1.3, 10, 6), c = [], p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = (p.getY(i) + .65) / 1.3, s = .75 + .25 * Math.sin(Math.atan2(p.getZ(i), p.getX(i)) + 1); c.push(.046 * s * (.7 + .5 * u), .026 * s * (.7 + .5 * u), .013 * s); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.rotateX(-Math.PI / 2 + .075); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); m.position.set(0, -.43, -.92); m.frustumCulled = false; stick.add(m); stick.visible = false; stick.name = 'broom'; far.S.add(stick); }
  F.stick = stick;

  // ---- The night is lifted a little while the visitor is up, so the dark sides of the castle have a shape
  let base = null; const light = () => { const U = far.U; if (!base) base = [U.uUp.value.clone(), U.uSide.value.clone()]; U.uUp.value.copy(base[0]).multiplyScalar(1 + 1.1 * F.k); U.uSide.value.copy(base[1]).multiplyScalar(1 + 1.6 * F.k); };

  const say = (t) => { if (F.said !== t) { F.said = t; F.onSay?.(t); } };
  F.mount = () => { if (F.on || G.inside) return false; F.on = true; F.state = 'rise'; F.goal = land(me.x, me.z) + G.eye + RISE; F.v = [me.vx || 0, 0, me.vz || 0]; F.speed = 0; F.t = 0; stick.visible = true; return true; };
  F.land = () => { if (!F.on || F.state === 'land' || F.state === 'tower') return; F.state = F.overTower ? 'tower' : 'land'; F.to = null; F.t = 0; F.near = false; };
  // Put straight on the visitor's feet where the visitor is told to be: used when the castle takes the visitor somewhere while the visitor is up.
  F.reset = () => { F.on = false; F.state = 'down'; F.down = false; F.fromTower = false; cut(false); F.k = 0; F.v = [0, 0, 0]; stick.visible = false; if (base) light(); far.grass.visible = !G.inside; };
  const touch = () => { const g = G.groundAt(me.x, me.z); F.on = false; F.state = 'down'; F.down = false; F.fromTower = false; cut(false); stick.visible = false; me.vx = me.vz = 0; setFeet(g); me.y = g + G.eye; G.enter({ x: me.x, z: me.z, yaw: me.yaw, pitch: Math.max(-.5, Math.min(.4, me.pitch)), vx: 0, vz: 0, feet: g }); };

  // Down at once, with no glide: for when the castle itself takes the visitor somewhere. Where the visitor is, if that is ground the visitor can walk from; else the nearest such ground.
  F.force = () => { if (!F.on) return; const [i, j] = wkey(me.x, me.z), here = seen[j * WN + i] && G.free(me.x, me.z, me.x, me.z) && !(me.x > F.box[0] && me.x < F.box[1] && me.z > F.box[2] && me.z < -2); if (!here) [me.x, me.z] = nearestGround(me.x, me.z); F.k = 0; light(); touch(); far.grass.visible = !G.inside; };
  G.land = (now) => now ? F.force() : F.land();
  // ---- The Astronomy Tower. The top belongs to the castle, which draws it; these are the grounds' half: bringing the visitor down over the castle's own free spot, starting the visitor from it, and being the picture behind it.
  const cap = new THREE.Mesh(new THREE.PlaneGeometry(13.6, 13.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1d2330, fog: false })); cap.position.set(TOWER.c[0], TOWER.y - DROP, TOWER.c[1]); cap.visible = false; cap.name = 'tower cap'; far.S.add(cap); /* closes the outside model's tower where its top is cut away, far under the castle's floor */
  const cut = (on) => { far.U.uCut.value.set(TOWER.c[0], TOWER.c[1], on ? TOWER.cut : 0, TOWER.y - DROP); cap.visible = on; };
  G.towerNear = () => TOWER_ON && F.on && Math.hypot(me.x - TOWER.c[0], me.z - TOWER.c[1]) < 80 && me.y > TOWER.y - 50;
  G.towerReady = false; G.onTowerLanding = null;
  // The visitor stands on the castle's top; the broom starts from the visitor's eye there.
  G.fromTower = (p) => { Object.assign(me, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, vx: 0, vz: 0 }); aim.yaw = p.yaw; aim.pitch = p.pitch; G.inside = null; F.on = true; F.state = 'rise'; F.goal = TOWER.y + G.eye + 7.5; F.v = [0, 0, 0]; F.speed = 0; F.t = 0; F.fromTower = true; stick.visible = true; setFeet(me.y - G.eye); G.place(); };
  // The grounds as the picture behind the castle's own top: drawn from the castle's eye wherever the castle left the screen empty. The caller sets the size (G.resize) and the mask, as at the front doors.
  let lastBack = 0; G.backdrop = (cam, dt = .016, { mirror = false } = {}) => { const now = performance.now(); if (now - lastBack > 400) F.k = Math.max(F.k, 0); lastBack = now; G.time += dt; F.k += (.55 - F.k) * (1 - Math.exp(-dt * 1.2)); light(); /* on the top the night stays a little lifted: the visitor has come up to look */
    G.setView(cam.fov, cam.aspect); me.x = cam.position.x; me.y = cam.position.y; me.z = cam.position.z; G.place(); const c = far.cam; c.position.copy(cam.position); c.quaternion.copy(cam.quaternion); c.updateMatrixWorld(); far.grass.visible = false; stick.visible = false; for (const f of G.live) f(dt, G.time);
    cut(true); try { G.frame({ mode: 'under', shut: true, mirror }); } finally { cut(false); } };
  // One move of the visitor's eye, a metre at most at a time. Into something much taller than the visitor is high the visitor does not go: the visitor slides along it, and otherwise is lifted over.
  const move = (dx, dy, dz) => { const n = Math.max(1, Math.ceil(Math.hypot(dx, dy, dz))); let hit = false; for (let s = 0; s < n; s++) { let x = me.x + dx / n, z = me.z + dz / n, y = me.y + dy / n; const out = floorAt(me.x, me.z) > 1e5, ok = (a, b) => out || floorAt(a, b) <= Math.max(y, me.y) + 1.6; /* already past the line (set there, or carried): any way back is open */
      if (!ok(x, z)) { hit = true; if (ok(x, me.z)) z = me.z; else if (ok(me.x, z)) x = me.x; else { x = me.x; z = me.z; } }
      const f = floorAt(x, z); if (y < f && f < 1e5) y = Math.min(f, Math.max(y, me.y) + .5); me.x = x; me.z = z; me.y = Math.min(F.top, y); } return hit; };
  // The edge of the built land: past it the visitor is slowed and carried back.
  const EDGE = 900; /* the land the visitor can be over is a square of about a kilometre each way from the doors; the mountains past it are a painted distance */
  F.step = (dt, inp = {}) => { G.time += dt; F.t += dt; if (!F.ready) F.ready = readRoofs(5); else if (qi < queue.length) spread(4);
    F.k += ((F.state === 'land' && F.near ? 0 : 1) - F.k) * (1 - Math.exp(-dt * 1.2)); light();
    const kl = 1 - Math.exp(-dt * (calm ? 14 : 9)); const dyaw = aim.yaw - me.yaw; me.yaw += dyaw * kl; me.pitch += (aim.pitch - me.pitch) * kl;
    let tx = 0, ty = 0, tz = 0, ease = 1.3; const td = Math.hypot(me.x - TOWER.c[0], me.z - TOWER.c[1]);
    F.overTower = TOWER_ON && F.state === 'fly' && td < 13 && me.y > TOWER.y + 2 && me.y < TOWER.y + 30 && F.speed < 11;
    if (F.fromTower && (td > TOWER.cut + 6 || me.y > TOWER.y + 12)) { F.fromTower = false; cut(false); } /* the outside model's own top comes back once the visitor is clear of it */
    if (F.state === 'tower') { const dx = TOWER.at[0] - me.x, dz = TOWER.at[1] - me.z, d = Math.hypot(dx, dz), stand = TOWER.y + G.eye, over = TOWER.y + 9; ease = 2.4;
      if (d > .25 && !F.down) { const sp = Math.min(calm ? 6 : 9, d * 1.1 + .3); tx = dx / d * sp; tz = dz / d * sp; ty = Math.max(-3, Math.min(4, (over - me.y) * 1.2)); /* across at a height clear of the parapet and the stair's little house */ }
      else { F.down = true; const to = G.towerReady && G.onTowerLanding ? stand : stand + 2.6; /* the visitor waits in the air, just over the top, until the castle has its own top ready */ ty = Math.max(-3.2, Math.min(2, (to - me.y) * 1.6 - (to === stand ? .2 : 0))); ease = 4; for (let c = 0; c < 3; c++) F.v[c] += ([0, ty, 0][c] - F.v[c]) * (1 - Math.exp(-dt * ease)); me.x += dx * Math.min(1, dt * 4); me.z += dz * Math.min(1, dt * 4); me.y = Math.max(stand, me.y + F.v[1] * dt); F.speed = Math.abs(F.v[1]); me.vx = me.vz = 0; F.k += (.55 - F.k) * (1 - Math.exp(-dt * 1.2)); light();
        setFeet(me.y - G.eye); G.place(); far.grass.visible = false; stick.position.copy(far.cam.position); stick.quaternion.copy(far.cam.quaternion); stick.updateMatrixWorld(true); for (const f of G.live) f(dt, G.time);
        if (to === stand && me.y < stand + .04) { F.on = false; F.state = 'down'; F.down = false; F.v = [0, 0, 0]; stick.visible = false; cut(false); G.onTowerLanding({ x: me.x, y: me.y, z: me.z, yaw: me.yaw, pitch: me.pitch }); } return; } }
    if (F.state === 'rise') { ty = Math.max(-2, Math.min(6, (F.goal - me.y) * 1.2)); ease = 3; if (me.y > F.goal - .6 || F.t > 5 || inp.push) F.state = 'fly'; }
    if (F.state === 'fly') { const m = Math.max(-1, Math.min(1, inp.push || 0)), top = calm ? 13 : 25, low = calm ? 5 : 8, sp = m > .1 ? low + (top - low) * ((m - .1) / .9) ** 1.6 : m < -.2 ? -4 : 0, cp = Math.cos(me.pitch); if (inp.turn) aim.yaw -= inp.turn * dt * (calm ? .7 : 1.0);
      tx = -Math.sin(me.yaw) * cp * sp; ty = Math.sin(me.pitch) * sp + (inp.up || 0) * (calm ? 4 : 7); tz = -Math.cos(me.yaw) * cp * sp; ease = sp ? 1.1 : 1.6; if (F.stuck > .12 && sp) ty = Math.max(ty, 7); /* held by something the visitor cannot pass: the visitor is lifted until the visitor clears it */
      for (const [c, v] of [[0, me.x], [2, me.z]]) { const over = Math.abs(v) - EDGE; if (over > 0) { const k = Math.min(1, over / 60), sg = Math.sign(v), t = c ? tz : tx, back = (t * sg > 0 ? -t * k : 0) - sg * 9 * k; if (c) tz += back; else tx += back; say('The mountains go on. Home is the other way.'); } } }
    if (F.state === 'land') { if (!F.to) { if (!F.ready) { F.ready = readRoofs(12); } else { if (qi < queue.length) spread(10); if (qi >= queue.length || F.walkable > 400) F.to = nearestGround(me.x, me.z); } }
      if (F.to) { const dx = F.to[0] - me.x, dz = F.to[1] - me.z, d = Math.hypot(dx, dz), g = land(F.to[0], F.to[1]) + G.eye; F.near = d < 6; if (d > .3) { const sp = Math.min(calm ? 9 : 14, d * 1.1 + .4); tx = dx / d * sp; tz = dz / d * sp; /* over a roof on the way, the visitor is lifted by the move itself; held a little above the ground until the visitor is over the spot */ ty = Math.max(-5, Math.min(3, (Math.max(g + Math.min(RISE, d * .8), floorAt(me.x, me.z) + .5) - me.y) * 1.2)); if (F.stuck > .6) ty = 6; ease = 2.2; } else { const here = G.groundAt(me.x, me.z) + G.eye; ty = Math.max(-4.5, (here - me.y) * 1.6 - .25); ease = 4; if (me.y < here + .12) return touch(); } } }
    const k = 1 - Math.exp(-dt * ease); for (let c = 0; c < 3; c++) F.v[c] += ([tx, ty, tz][c] - F.v[c]) * k; const ox = me.x, oz = me.z, was = me.y;
    if (F.state === 'land' && F.to && Math.hypot(F.to[0] - me.x, F.to[1] - me.z) <= .3) { me.y = Math.max(G.groundAt(me.x, me.z) + G.eye, me.y + F.v[1] * dt); F.v[0] = F.v[2] = 0; } /* the last of the way down is straight, through the height kept clear above the ground */
    else { const hit = move(F.v[0] * dt, F.v[1] * dt, F.v[2] * dt); F.stuck = hit && Math.hypot(me.x - ox, me.z - oz) < Math.hypot(F.v[0], F.v[2]) * dt * .3 ? (F.stuck || 0) + dt : 0; if (hit) { F.v[0] = (me.x - ox) / Math.max(dt, 1e-3); F.v[2] = (me.z - oz) / Math.max(dt, 1e-3); } }
    F.speed = Math.hypot(F.v[0], F.v[1], F.v[2]); me.vx = F.v[0]; me.vz = F.v[2]; F.height = me.y - land(me.x, me.z);
    // The visitor leans into a turn, a little; not in calm mode.
    F.lean += ((calm ? 0 : Math.max(-.22, Math.min(.22, -dyaw * 1.1 * Math.min(1, F.speed / 10)))) - F.lean) * (1 - Math.exp(-dt * 3));
    setFeet(me.y - G.eye); G.planted?.(Math.hypot(me.x + 520, me.z - 150) < 520); G.place(); const c = far.cam; if (F.lean) { c.rotation.set(me.pitch, me.yaw, F.lean, 'YXZ'); c.updateMatrixWorld(); } far.grass.visible = F.height < 14;
    stick.position.copy(c.position); stick.quaternion.copy(c.quaternion); stick.updateMatrixWorld(true); for (const f of G.live) f(dt, G.time); };
  F.floorAt = floorAt; F.roofAt = roofAt; F.landAt = land; F.walk = (x, z) => { const [i, j] = wkey(x, z); return !!seen[j * WN + i]; }; F.done = () => F.ready && qi >= queue.length;
  return F;
}
