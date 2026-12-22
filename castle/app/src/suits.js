// Suits of armour that stir as somebody passes within about four metres: the helmet follows the visitor, the visor creaks up and drops, or the hand shifts on its weapon.
// The plate stays in the castle's own meshes; armour.js marks the moving parts and the castle's vertex stage turns them, so only four suits can be moving at once; the rest wait their turn.
import * as THREE from 'three';

const NEAR = 4, LEAVE = 5, UP = new THREE.Vector3(0, 1, 0), KINDS = ['turn', 'lift', 'grip'];
const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function makeSuits({ U, places, calm, creak, peeves, marks }) {
  const suits = [], seen = new Map(), slots = [null, null, null, null], m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), axis = new THREE.Vector3(), v = new THREE.Vector3();
  const each = (pl) => { if (seen.get(pl.id) === pl.group) return; seen.set(pl.id, pl.group); for (let i = suits.length; i--;) if (suits[i].pl === pl.id) suits.splice(i, 1); if (!pl.suits) return;
    const M = pl.group.matrixWorld, p = (a) => new THREE.Vector3(...a).applyMatrix4(M), d = (a) => new THREE.Vector3(...a).transformDirection(M);
    for (const s of pl.suits) { const at = p(s.at), fwd = d(s.fwd).setY(0).normalize(); suits.push({ pl: pl.id, at, helm: p(s.helm), hinge: p(s.hinge), grip: p(s.grip), fwd, tip: new THREE.Vector3(-fwd.z, 0, fwd.x), visor: s.visor, r: .62 * s.big, kind: null, last: null, t: 0, near: false, yaw: 0, pitch: 0, vis: 0, twist: 0, lift: 0, side: 1, rattle: 0 }); }
    // a named suit is the nearest one to where its story puts it
    for (const m of marks) { let best = null, bd = 8; for (const s of suits) { const d = Math.hypot(m.x - s.at.x, m.z - s.at.z); if (d < bd && Math.abs(m.y - s.at.y) < 2 && (s.visor || !/visor/.test(m.name))) { bd = d; best = s; } } if (best) best.mark = m.name; } };
  const pick = (s) => { if (/follows/.test(s.mark || '')) return 'turn'; if (/jammed/.test(s.mark || '')) return 'jam'; let k = KINDS[Math.floor(Math.random() * 3)]; if (k === s.last && Math.random() < .85) k = KINDS[(KINDS.indexOf(k) + 1 + Math.floor(Math.random() * 2)) % 3]; return k; };
  const rest = (s) => !s.kind && !s.rattle && Math.abs(s.yaw) + Math.abs(s.pitch) + s.vis + Math.abs(s.twist) + s.lift < 1e-3;
  // One step of a suit's motion; returns false when it has come back to rest.
  const move = (s, dt, eye, near01) => { s.t += dt; const t = s.t;
    if (s.kind === 'turn') { const e = v.set(eye.x - s.helm.x, 0, eye.z - s.helm.z), want = s.near ? clamp(Math.atan2(s.fwd.z * e.x - s.fwd.x * e.z, s.fwd.x * e.x + s.fwd.z * e.z), -1, 1) : t > s.gone + 1.6 ? 0 : s.yaw, step = .7 * dt * (.6 + .4 * Math.abs(Math.sin(t * 7))); /* turns in small pulls, as if the neck were rusted */ if (Math.abs(want - s.yaw) > .12 && !s.going) { s.going = true; creak(near01, 'creak'); } if (Math.abs(want - s.yaw) < .02) s.going = false; s.yaw += clamp(want - s.yaw, -step, step); if (!s.near && t > s.gone + 1.6 && Math.abs(s.yaw) < .01) { s.yaw = 0; return false; } return true; }
    if (s.kind === 'lift' || s.kind === 'jam') { const up = s.kind === 'jam' ? .12 : s.visor ? 1.05 : .28, rise = 1.1, hold = s.kind === 'jam' ? .5 : 1.3, fall = .16;
      if (t < rise) { const k = ease(t / rise); s.lv = up * k + (s.kind === 'jam' ? .03 * Math.sin(t * 40) * (1 - k) : .015 * Math.sin(t * 23) * (1 - k)); }
      else if (t < rise + hold) s.lv = up + (s.kind === 'jam' ? .02 * Math.sin(t * 31) : 0);
      else if (t < rise + hold + fall) { const k = (t - rise - hold) / fall; s.lv = up * (1 - k * k); if (!s.dropped) { s.dropped = true; setTimeout(() => creak(near01, 'clank'), fall * 900); } }
      else { const k = t - rise - hold - fall; s.lv = up * .06 * Math.exp(-k * 9) * Math.abs(Math.sin(k * 26)); if (k > .7) { s.lv = 0; s.vis = s.pitch = 0; return false; } }
      if (s.visor) s.vis = s.lv; else s.pitch = s.lv; return true; }
    if (s.kind === 'grip') { const to = .3 * s.side; if (t < .5) { const k = ease(t / .5); s.twist = to * k; s.lift = .012 * Math.sin(k * Math.PI); } else if (t < 1.2) s.twist = to; else if (t < 1.4) { const k = ease((t - 1.2) / .2); s.twist = to * (1 - .45 * k); if (!s.dropped) { s.dropped = true; creak(near01, 'clunk'); } } else if (t < 3.5) s.twist = to * .55; else { s.twist -= clamp(s.twist, -.1 * dt, .1 * dt); if (Math.abs(s.twist) < .002) { s.twist = 0; return false; } } return true; }
    return false; };
  const write = (i, s) => { const a = U.uArm.value[i], M = U.uArmM.value; if (!s) { a.w = 0; return; } a.set(s.at.x, s.at.y, s.at.z, s.r);
    const jy = s.rattle ? .045 * Math.sin(s.rt * 47) * s.rattle : 0, jp = s.rattle ? .03 * Math.sin(s.rt * 61) * s.rattle : 0, h = s.helm, g = s.grip;
    M[i * 3].makeTranslation(h.x, h.y, h.z).multiply(m4.makeRotationY(s.yaw + jy)).multiply(m5.makeRotationAxis(s.tip, s.pitch + jp)).multiply(m4.makeTranslation(-h.x, -h.y, -h.z));
    M[i * 3 + 1].copy(M[i * 3]).multiply(m4.makeTranslation(s.hinge.x, s.hinge.y, s.hinge.z)).multiply(m5.makeRotationAxis(s.tip, s.vis)).multiply(m4.makeTranslation(-s.hinge.x, -s.hinge.y, -s.hinge.z));
    M[i * 3 + 2].makeTranslation(g.x, g.y + s.lift, g.z).multiply(m4.makeRotationY(s.twist)).multiply(m5.makeTranslation(-g.x, -g.y, -g.z)); };
  return {
    suits, named: (name) => suits.find(s => s.mark === name),
    step(dt, eye) {
      for (const pl of places.values()) if (pl.group && pl.suits) each(pl);
      if (calm || !suits.length) { for (let i = 0; i < 4; i++) write(i, null); return; }
      const drum = peeves?.(); let busy = [];
      for (const s of suits) { const dy = Math.abs(eye.y - s.at.y - 1.5), d = dy < 2.5 ? Math.hypot(eye.x - s.at.x, eye.z - s.at.z) : 1e9; s.d = d;
        const was = s.rattle; s.rattle = drum && Math.hypot(drum[0] - s.at.x, drum[1] - s.at.z) < 2.6 ? Math.min(1, was + dt * 4) : Math.max(0, was - dt * 3); s.rt = (s.rt || 0) + dt;
        if (d < NEAR && !s.near) { s.near = true; if (!s.kind) { s.kind = pick(s); s.last = s.kind; s.t = 0; s.dropped = false; s.going = false; s.side = Math.random() < .5 ? -1 : 1; } }
        else if (d > LEAVE && s.near) { s.near = false; s.gone = s.t; if (!s.t) s.kind = null; /* never got its turn */ }
        if (s.kind || s.rattle) busy.push(s); /* s.hold, set only by the picture tools, freezes a pose */ }
      busy.sort((a, b) => (slots.includes(b) - slots.includes(a)) || a.d - b.d); busy = busy.slice(0, 4);
      for (const s of suits) if (!busy.includes(s) && s.kind && s.t > 0) { s.kind = null; s.yaw = s.pitch = s.vis = s.twist = s.lift = 0; }
      for (let i = 0; i < 4; i++) { const s = busy[i] || null; if (s) { const near01 = clamp(1 - s.d / 8, 0, 1); if (s.kind && !s.hold && !move(s, dt, eye, near01)) s.kind = null; if (rest(s)) { slots[i] = null; write(i, null); continue; } } slots[i] = s; write(i, s); } },
  };
}
