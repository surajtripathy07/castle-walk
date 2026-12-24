// The owls of the Owlery that are not asleep: a handful left out of the roost's still ones (owlery.js) and drawn here, one draw call for all.
// They shuffle on the perch, blink, swing their heads round, and now and then one drops off and flies out of a window and comes back later.
// Awake and bright-eyed at night, most of them asleep by morning; calm mode keeps them as they are.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { XMAS } from './season.js'; import { parcel } from './xu_post.js';

const N = 12, TAU = Math.PI * 2, ease = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x), clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const rnd = (a, b) => a + Math.random() * (b - a);

// Parts: 0 body, 1 head, 2 eyes, 3 left wing, 4 right wing. Measures as in the roost: base on the perch, +z towards the room.
function owlGeometry(i, col, white) {
  const parts = [], face = white ? [.95, .95, .93] : col.map(v => Math.min(1, v * 1.45 + .08)), dark = [.07, .06, .05];
  const blob = (k, at, r, c, rows = 7, cols = 10) => { const g = new THREE.SphereGeometry(1, cols, rows); g.scale(...r); g.translate(...at); const n = g.attributes.position.count, C = new Float32Array(n * 3), I = new Float32Array(n * 2); for (let j = 0; j < n; j++) { C.set(c, j * 3); I[j * 2] = i; I[j * 2 + 1] = k; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aI', new THREE.BufferAttribute(I, 2)); g.deleteAttribute('uv'); parts.push(g); };
  blob(0, [0, .13, 0], [.09, .14, .085], col);
  blob(0, [0, .12, .045], [.06, .09, .05], face);
  blob(0, [0, .005, .04], [.05, .015, .03], [.5, .42, .2], 5, 6);
  blob(1, [0, .26, 0], [.075, .065, .07], col.map(v => v * 1.08));
  blob(1, [0, .255, .038], [.062, .052, .04], face);
  for (const e of [-1, 1]) blob(1, [e * .045, .315, -.01], [.016, .03, .016], col.map(v => v * .8), 4, 5);
  blob(1, [0, .238, .075], [.011, .018, .012], dark, 4, 5);
  if (XMAS) for (const e of [-1, 1]) { blob(1, [e * .029, .260, .058], [.033, .036, .018], face.map(v => Math.min(1, v * 1.25 + .06)), 6, 10); blob(2, [e * .029, .262, .070], [.021, .021, .013], [1, .74, .12], 7, 10); blob(2, [e * .029, .262, .082], [.010, .010, .005], dark, 5, 8); }
  else for (const e of [-1, 1]) { blob(2, [e * .026, .262, .066], [.017, .017, .012], [.95, .70, .12], 5, 7); blob(2, [e * .026, .262, .077], [.007, .007, .004], dark, 4, 5); }
  for (const e of [-1, 1]) blob(e < 0 ? 3 : 4, [e * .082, .09, -.01], [.025, .13, .08], col.map(v => v * .85));
  if (XMAS) parts.push(...parcel(i));
  return mergeGeometries(parts);
}

const OV = `in vec3 color; in vec2 aI; uniform vec4 uA[${N}], uB[${N}], uC[${N}]; out vec3 vC, vN, vW; flat out float vK;
mat3 ry(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); } mat3 rz(float a){ float c=cos(a), s=sin(a); return mat3(c,s,0., -s,c,0., 0.,0.,1.); } mat3 rx(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }
void main(){ int i=int(aI.x+.5); float k=aI.y; vec4 A=uA[i], B=uB[i], C=uC[i]; vec3 p=position, n=normal;
  if(k>1.5&&k<2.5){ p.y=.262+(p.y-.262)*max(.06,1.-B.y); }
  if(k>.5&&k<2.5){ vec3 v=vec3(0.,.21,0.); mat3 R=ry(B.x); p=R*(p-v)+v+vec3(0.,.035*C.x,.01*C.x); n=R*n; }
  else if(k>2.5){ float e=k<3.5?-1.:1.; vec3 v=vec3(e*.06,.2,-.01); mat3 R=rz(e*(B.w*1.35+B.z)); p=R*(p-v)+v; n=R*n; }
  if(k>4.5) p.xz+=vec2(.05,.03)*sin(B.w>.01?B.z*2.:0.);
  mat3 T=ry(A.w)*rx(k>4.5?C.w*.25:C.w); p=T*(p*C.y)+A.xyz; n=T*n; vC=color; vK=k; vN=n; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz;
  gl_Position=C.z>(k>4.5?1.5:0.)?projectionMatrix*viewMatrix*w:vec4(0.,0.,-2.,1.); }`;
// lit like the rest of the room: daylight through the open windows by day, a little moon and the lamps' warmth by night
const OF = `precision highp float; uniform float uL, uEye; uniform vec3 uKey; in vec3 vC, vN, vW; flat in float vK; out vec4 o;
void main(){ vec3 N=normalize(vN); float key=max(dot(N,normalize(uKey)),0.), up=.5+.5*N.y; vec3 c=vC*(vec3(1.,.8,.6)*.8*key+vec3(.75,.68,.6)*.45*up+.3)*uL;
  if(vK>1.5&&vK<2.5&&vC.r>.5) c=vC*(.35*uL+uEye); o=vec4(c,1.); }`;

export function makeOwls({ places, calm }) {
  let built = null;
  const U = { uA: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uB: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uC: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, uL: { value: 1 }, uEye: { value: .3 }, uKey: { value: new THREE.Vector3(.3, .8, .4) } };
  const mat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: OV, fragmentShader: OF, uniforms: U }), scene = new THREE.Scene();
  const make = (pl) => { const o = pl.owls, M = pl.group.matrixWorld, live = o.live.slice(0, N); if (built) { scene.remove(built.mesh); built.mesh.geometry.dispose(); }
    const g = mergeGeometries(live.map((q, i) => owlGeometry(i, q.col, q.white))), mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.matrix.copy(M); mesh.updateMatrixWorld(true); scene.add(mesh);
    const c = new THREE.Vector3(o.c[0], o.y, o.c[1]).applyMatrix4(M);
    built = { group: pl.group, mesh, c, r: o.r, wins: o.wins, owls: live.map((q, i) => ({ i, home: new THREE.Vector3(...q.p), yaw: q.yaw, big: q.big, seed: Math.random(), at: new THREE.Vector3(...q.p), y: q.yaw, head: 0, headTo: 0, next: rnd(1, 4), blink: 0, blinkAt: rnd(1, 5), shuf: 0, shufTo: 0, awake: 0, post: XMAS && i % 2 === 0, fly: null, flap: 0, spread: 0, pitch: 0 })), flyAt: rnd(25, 50) }; };
  // a flight: off the perch, across to a window, out and away; later the same way back
  const path = (b, q) => { let best = b.wins[0]; for (const w of b.wins) { const d = Math.abs(Math.atan2(Math.sin(w[0] - Math.atan2(q.home.z - b.c.z, q.home.x - b.c.x)), Math.cos(w[0] - Math.atan2(q.home.z - b.c.z, q.home.x - b.c.x)))); if (d > .6 && d < 2.6) { best = w; break; } }
    const a = best[0], P = (r, y) => new THREE.Vector3(b.c.x + Math.cos(a) * r, y, b.c.z + Math.sin(a) * r); return [q.home.clone(), q.home.clone().lerp(new THREE.Vector3(b.c.x, q.home.y - .6, b.c.z), .55), P(b.r - .6, best[1]), P(b.r + 1.5, best[1] + .3), P(b.r + 9, best[1] + 3)]; };
  const along = (pts, t) => { const n = pts.length - 1, s = clamp(t, 0, 1) * n, j = Math.min(n - 1, Math.floor(s)), f = s - j, a = pts[Math.max(0, j - 1)], b = pts[j], c = pts[j + 1], d = pts[Math.min(n, j + 2)], f2 = f * f, f3 = f2 * f;
    return new THREE.Vector3().addScaledVector(a, -.5 * f3 + f2 - .5 * f).addScaledVector(b, 1.5 * f3 - 2.5 * f2 + 1).addScaledVector(c, -1.5 * f3 + 2 * f2 + .5 * f).addScaledVector(d, .5 * f3 - .5 * f2); };
  const api = {
    hold: null, get owls() { return built?.owls; }, fly(i) { const q = built?.owls[i]; if (q && !q.fly) q.fly = { pts: path(built, q), t: 0, out: true, wait: 0 }; },
    step(dt, time, hour, eye) { const pl = places.get('owl'); if (!pl?.group || !pl.owls) { built = null; return; } if (!built || built.group !== pl.group) make(pl); const b = built;
      const w = (h) => (hour[0] === h ? 1 - hour[2] : 0) + (hour[1] === h ? hour[2] : 0), night = w('night'), act = night + .7 * w('dusk') + .12 * w('morning');
      U.uL.value = .85 + .35 * w('morning') + .2 * w('dusk') + (XMAS ? .35 * night : 0); U.uEye.value = .15 + .75 * night + .3 * w('dusk'); U.uKey.value.set(-.3, .8, .2);
      b.near = Math.hypot(eye.x - b.c.x, eye.z - b.c.z) < 30 && eye.y > b.c.y - 12; if (!b.near) return;
      const still = calm || api.hold != null, h = still ? 0 : dt;
      // somebody flies out every so often while it is dark, hardly ever by day
      if (!still && (b.flyAt -= h * (XMAS ? Math.max(act, .5) : act)) < 0) { b.flyAt = XMAS ? rnd(7, 16) : rnd(35, 70); const l = b.owls.filter(q => !q.fly && q.awake > .9), q = XMAS && l.find(q => q.post && Math.random() < .5) || l[0 | Math.random() * 6]; if (q) q.fly = { pts: path(b, q), t: 0, out: true, wait: 0 }; }
      b.owls.forEach((q, i) => { const A = U.uA.value[i], B = U.uB.value[i], C = U.uC.value[i];
        q.awake += clamp((q.seed < act * .85 ? 1 : 0) - q.awake, -h * .4, h * .4); if (still) q.awake = q.seed < act * .85 ? 1 : 0;
        if (q.fly) { const f = q.fly; if (f.wait > 0) { f.wait -= h; if (f.wait <= 0) { f.out = false; f.t = 0; } C.set(0, q.big, 0, 0); return; }
          f.t += h / 4.2; const t = f.out ? f.t : 1 - f.t, p = along(f.pts, t), d = along(f.pts, clamp(t + (f.out ? .02 : -.02), 0, 1)).sub(p);
          q.at.copy(p); q.y = Math.atan2(d.x, d.z); q.spread = clamp(Math.min(t, 1 - t * .3) * 8, 0, 1); q.flap = Math.sin(time * 15) * .55 * q.spread; q.pitch = clamp(Math.atan2(-d.y, Math.hypot(d.x, d.z)) * .6, -.5, .5) + 1.1 * q.spread;
          if (f.t >= 1) { if (f.out) { f.wait = XMAS ? rnd(5, 14) : rnd(25, 45); q.post = XMAS; } else { q.fly = null; q.at.copy(q.home); q.y = q.yaw; q.spread = q.flap = q.pitch = 0; } } }
        else {
          if (!still && (q.next -= h) < 0) { const awake = q.awake > .5; q.next = awake ? rnd(1.2, 4) : rnd(8, 20);
            const look = awake && Math.hypot(eye.x - q.home.x, eye.z - q.home.z) < 7 && Math.random() < .5;
            if (look) { const e = Math.atan2(eye.x - q.home.x, eye.z - q.home.z); q.headTo = clamp(Math.atan2(Math.sin(e - q.yaw), Math.cos(e - q.yaw)), -2.4, 2.4); }
            else if (awake && Math.random() < .7) q.headTo = clamp(q.headTo + rnd(-1.8, 1.8), -2.4, 2.4) * (Math.random() < .25 ? 0 : 1);
            else q.shufTo = clamp(q.shufTo + rnd(-.07, .07), -.1, .1); }
          q.head += clamp(q.headTo - q.head, -6 * h, 6 * h); /* an owl's head goes round in one quick swing and then holds */
          q.shuf += clamp(q.shufTo - q.shuf, -.12 * h, .12 * h);
          if (!still && (q.blinkAt -= h) < 0) { q.blinkAt = rnd(2, 7); q.blink = .16; } if (q.blink > 0) q.blink -= h;
          q.at.copy(q.home).add(new THREE.Vector3(Math.cos(q.yaw), 0, -Math.sin(q.yaw)).multiplyScalar(q.shuf)); q.at.y += Math.abs(Math.sin(q.shuf * 60)) * .012 * (q.shufTo !== q.shuf ? 1 : 0); q.y = q.yaw; }
        const shut = q.fly ? 0 : 1 - q.awake * (q.blink > 0 ? 0 : 1);
        A.set(q.at.x, q.at.y, q.at.z, q.y); B.set(q.fly ? 0 : q.head * q.awake, shut, q.flap, q.spread); C.set(q.awake, q.big, q.post ? 2 : 1, q.pitch); }); },
    draw(renderer, cam) { if (built?.near && built.group.visible !== false) renderer.render(scene, cam); },
  };
  return api;
}
