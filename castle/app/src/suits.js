// Suits of armour that stir while somebody is near and has seen them: the helmet follows the visitor about, and every few seconds the visor creaks up and drops, the hands lift the weapon, turn it and thump it down, or the helmet looks away and back.
// The plate stays in the castle's own meshes; armour.js marks the moving parts and the castle's vertex stage turns them, so only four suits can be moving at once; the rest wait their turn.
import * as THREE from 'three'; import { XMAS } from './season.js'; import { makeCarol } from './xu_carol.js';

const NEAR = 6, LEAVE = 7.5, FAR = 10.5, SEEN = .86, UP = new THREE.Vector3(0, 1, 0), KINDS = ['lift', 'grip', 'glance'];
const ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

export function makeSuits({ U, places, calm, creak, peeves, marks }) {
  const suits = [], seen = new Map(), slots = [null, null, null, null], m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), axis = new THREE.Vector3(), v = new THREE.Vector3(), carol = XMAS ? makeCarol({ suits, U, creak }) : null;
  const each = (pl) => { if (seen.get(pl.id) === pl.group) return; seen.set(pl.id, pl.group); for (let i = suits.length; i--;) if (suits[i].pl === pl.id) suits.splice(i, 1); if (!pl.suits) return;
    const M = pl.group.matrixWorld, p = (a) => new THREE.Vector3(...a).applyMatrix4(M), d = (a) => new THREE.Vector3(...a).transformDirection(M);
    for (const s of pl.suits) { const at = p(s.at), fwd = d(s.fwd).setY(0).normalize(); suits.push({ pl: pl.id, at, helm: p(s.helm), hinge: p(s.hinge), grip: p(s.grip), fwd, tip: new THREE.Vector3(-fwd.z, 0, fwd.x), visor: s.visor, r: .62 * s.big, kind: null, last: null, t: 0, on: false, next: 0, gone: 9, yaw: 0, pitch: 0, vis: 0, twist: 0, lift: 0, side: 1, rattle: 0 }); }
    // a named suit is the nearest one to where its story puts it
    for (const m of marks) { let best = null, bd = 8; for (const s of suits) { const d = Math.hypot(m.x - s.at.x, m.z - s.at.z); if (d < bd && Math.abs(m.y - s.at.y) < 2 && (s.visor || !/visor/.test(m.name))) { bd = d; best = s; } } if (best) best.mark = m.name; } };
  const pick = (s) => { if (/follows/.test(s.mark || '')) return 'glance'; if (/jammed/.test(s.mark || '')) return 'jam'; if (s.last && s.last !== 'glance' && Math.random() < .5) return 'glance'; /* a turning head is what the eye catches first */ const left = KINDS.filter(k => k !== s.last); return left[Math.floor(Math.random() * left.length)]; };
  const rest = (s) => !s.on && !s.kind && !s.rattle && Math.abs(s.yaw) + Math.abs(s.pitch) + s.vis + Math.abs(s.twist) + s.lift < 1e-3;
  const follow = (s, dt, eye, near01) => { const e = v.set(eye.x - s.helm.x, 0, eye.z - s.helm.z), him = clamp(Math.atan2(s.fwd.z * e.x - s.fwd.x * e.z, s.fwd.x * e.x + s.fwd.z * e.z), -1, 1); s.gone = s.on ? 0 : s.gone + dt; let want = s.on ? him : s.gone > 1.6 ? 0 : s.yaw; if (s.on && s.kind === 'glance' && s.t < 1.7) want = him > 0 ? him - .7 : him + .7;
    const step = .8 * dt * (.6 + .4 * Math.abs(Math.sin(s.rt * 7))); /* turns in small pulls, as if the neck were rusted */ if (Math.abs(want - s.yaw) > .12 && !s.going) { s.going = true; creak(near01, 'creak'); } if (Math.abs(want - s.yaw) < .02) s.going = false; s.yaw += clamp(want - s.yaw, -step, step); };
  // One step of what a suit does besides; returns false when it is done.
  const move = (s, dt, near01) => { s.t += dt; const t = s.t; if (s.kind === 'glance') return t < 2.8;
    if (s.kind === 'lift' || s.kind === 'jam') { const up = s.kind === 'jam' ? .12 : s.visor ? 1.05 : .38, rise = 1.1, hold = s.kind === 'jam' ? .5 : 1.3, fall = .16;
      if (t < rise) { const k = ease(t / rise); s.lv = up * k + (s.kind === 'jam' ? .03 * Math.sin(t * 40) * (1 - k) : .015 * Math.sin(t * 23) * (1 - k)); }
      else if (t < rise + hold) s.lv = up + (s.kind === 'jam' ? .02 * Math.sin(t * 31) : 0);
      else if (t < rise + hold + fall) { const k = (t - rise - hold) / fall; s.lv = up * (1 - k * k); if (!s.dropped) { s.dropped = true; setTimeout(() => creak(near01, 'clank'), fall * 900); } }
      else { const k = t - rise - hold - fall; s.lv = up * .06 * Math.exp(-k * 9) * Math.abs(Math.sin(k * 26)); if (k > .7) { s.lv = 0; s.vis = s.pitch = 0; return false; } }
      if (s.visor) s.vis = s.lv; else s.pitch = s.lv; return true; }
    if (s.kind === 'grip') { const to = .5 * s.side, up = .05; if (t < .6) { const k = ease(t / .6); s.twist = to * k; s.lift = up * k; } else if (t < 1.1) { s.twist = to; s.lift = up; } else if (t < 1.22) { const k = (t - 1.1) / .12; s.lift = up * (1 - k * k); if (!s.dropped) { s.dropped = true; creak(near01, 'clunk'); } } else if (t < 2.2) s.lift = 0; else { s.twist -= clamp(s.twist, -.45 * dt, .45 * dt); if (Math.abs(s.twist) < .002) { s.twist = 0; return false; } } return true; }
    return false; };
  const write = (i, s) => { const a = U.uArm.value[i], M = U.uArmM.value; if (!s) { a.w = 0; carol?.pose(i, null); return; } a.set(s.at.x, s.at.y, s.at.z, s.r);
    const jy = s.rattle ? .045 * Math.sin(s.rt * 47) * s.rattle : 0, jp = s.rattle ? .03 * Math.sin(s.rt * 61) * s.rattle : 0, h = s.helm, g = s.grip;
    M[i * 3].makeTranslation(h.x, h.y, h.z).multiply(m4.makeRotationY(s.yaw + jy)).multiply(m5.makeRotationAxis(s.tip, s.pitch + jp)).multiply(m4.makeTranslation(-h.x, -h.y, -h.z));
    M[i * 3 + 1].copy(M[i * 3]).multiply(m4.makeTranslation(s.hinge.x, s.hinge.y, s.hinge.z)).multiply(m5.makeRotationAxis(s.tip, s.vis)).multiply(m4.makeTranslation(-s.hinge.x, -s.hinge.y, -s.hinge.z));
    M[i * 3 + 2].makeTranslation(g.x, g.y + s.lift, g.z).multiply(m4.makeRotationY(s.twist)).multiply(m5.makeTranslation(-g.x, -g.y, -g.z)); carol?.pose(i, s); };
  return {
    suits, named: (name) => suits.find(s => s.mark === name),
    step(dt, eye) {
      for (const pl of places.values()) if (pl.group && pl.suits) each(pl);
      if (calm || !suits.length) { for (let i = 0; i < 4; i++) write(i, null); return; }
      const drum = peeves?.(); let busy = [], want = [];
      for (const s of suits) { const dy = Math.abs(eye.y - s.at.y - 1.5), d = dy < 2.5 ? Math.hypot(eye.x - s.at.x, eye.z - s.at.z) : 1e9; s.d = d;
        const was = s.rattle; s.rattle = drum && Math.hypot(drum[0] - s.at.x, drum[1] - s.at.z) < 2.6 ? Math.min(1, was + dt * 4) : Math.max(0, was - dt * 3); s.rt = (s.rt || 0) + dt;
        const f = U.uFwd.value; s.view = d < 1 || (f.x * (s.at.x - eye.x) + f.z * (s.at.z - eye.z)) / d > SEEN * Math.hypot(f.x, f.z);
        const sings = XMAS && s.visor, out = (eye.x - s.at.x) * s.fwd.x + (eye.z - s.at.z) * s.fwd.z; s.front = sings && out > .2 && out < 5; /* in the same stretch of corridor, whichever way the visitor looks: a song is heard, not only seen */
        if (d < (sings ? FAR : NEAR) && (s.view || s.front) && !s.on) want.push(s); if (d > (sings ? FAR + 2 : LEAVE)) s.on = false; s.rank = d - (sings ? 3 : 0);
        if (!rest(s)) busy.push(s); /* s.hold, set only by the picture tools, freezes a pose */ }
      // Four at most, and the nearest: one further off goes back to rest before its turn passes to another.
      const first = [...suits.filter(s => s.on), ...want].sort((a, b) => a.rank - b.rank - (a.on - b.on)).slice(0, 4); for (const s of suits) if (s.on && !first.includes(s)) s.on = false; let free = 4 - busy.length;
      for (const s of first) if (!s.on && (free > 0 || busy.includes(s))) { if (!busy.includes(s)) { busy.push(s); free--; } s.on = true; s.next = .5 + Math.random() + (s === first[0] ? 0 : .8 + Math.random() * 1.5); }
      busy.sort((a, b) => slots.includes(b) - slots.includes(a) || a.d - b.d); busy = busy.slice(0, 4);
      for (let i = 0; i < 4; i++) { const s = busy[i] || null; if (s) { const near01 = clamp(1 - s.d / 8, 0, 1); if (!s.hold) { follow(s, dt, eye, near01); if (carol?.turn(s, dt, near01)); else if (s.kind) { if (!move(s, dt, near01)) { s.kind = null; s.next = 1.2 + Math.random() * 2; } } else if (s.on && (s.next = Math.max(s.next - dt, s.view ? 0 : .3)) <= 0) { s.kind = s.last = pick(s); s.t = 0; s.dropped = false; s.side = Math.random() < .5 ? -1 : 1; } } if (rest(s)) { slots[i] = null; write(i, null); continue; } } slots[i] = s; write(i, s); } },
  };
}
