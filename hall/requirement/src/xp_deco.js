import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from './layout.js';
import * as S from './shaders.js';

// One brush, four moods: painted by an elf who adores the visitor, so the likeness is all hair, glasses and scar.
function faces(hi) {
  const N = hi ? 512 : 320, c = document.createElement('canvas'); c.width = c.height = N * 2; const x = c.getContext('2d'), r = L.rng(31);
  const oval = (a, b, w, h) => { x.beginPath(); x.ellipse(a, b, w, h, 0, 0, 7); };
  for (let i = 0; i < 4; i++) {
    x.save(); x.translate((i % 2) * N, (i >> 1) * N); x.beginPath(); x.rect(2, 2, N - 4, N - 4); x.clip(); x.scale(N / 256, N / 256); x.lineJoin = x.lineCap = 'round';
    x.fillStyle = '#efb99b'; for (const s of [-1, 1]) { oval(128 + s * 47, 119, 9, 14); x.fill(); }
    x.beginPath(); x.moveTo(82, 96); x.bezierCurveTo(78, 140, 96, 168, 128, 172); x.bezierCurveTo(160, 168, 178, 140, 174, 96); x.bezierCurveTo(168, 62, 88, 62, 82, 96); const g = x.createLinearGradient(80, 80, 176, 160); g.addColorStop(0, '#ffe3cc'); g.addColorStop(1, '#eeb395'); x.fillStyle = g; x.fill();
    x.fillStyle = 'rgba(214,92,70,.42)'; for (const s of [-1, 1]) { oval(128 + s * 27, 142, 10, 7); x.fill(); }
    x.fillStyle = '#17100f'; x.beginPath(); x.moveTo(78, 112); const top = 26; for (let k = 0; k <= 13; k++) { const a = Math.PI * (1 + k / 13), q = k % 2 ? 78 + r() * 12 : 60 + r() * 5; x.lineTo(128 + Math.cos(a) * q * .84, 100 + Math.sin(a) * q * .92); } x.lineTo(179, 112); x.lineTo(171, 90); for (let k = 0; k <= 7; k++) x.lineTo(167 - k * 11, (k % 2 ? 82 : 97) + r() * 5 - (k === 3 || k === 4 ? 10 : 0)); x.lineTo(84, 92); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(120,130,160,.55)'; x.lineWidth = 2.2; for (let k = 0; k < 7; k++) { const a = -2.6 + k * .34; x.beginPath(); x.moveTo(128 + Math.cos(a) * 34, 88 + Math.sin(a) * 26); x.lineTo(128 + Math.cos(a) * 54, 92 + Math.sin(a) * 52); x.stroke(); }
    x.strokeStyle = '#b3261c'; x.lineWidth = 4; x.beginPath(); x.moveTo(139, 80); x.lineTo(131, 89); x.lineTo(141, 91); x.lineTo(134, 102); x.stroke();
    for (const s of [-1, 1]) { const ex = 128 + s * 21, wink = i === 1 && s > 0; x.fillStyle = '#fffaf0'; if (!wink) { oval(ex, 118, 12, i === 2 ? 13 : 11); x.fill(); x.fillStyle = '#1f8a3c'; oval(ex + (i === 3 ? 3 : 0), 119, 7, 7.6); x.fill(); x.fillStyle = '#0b0b0a'; oval(ex + (i === 3 ? 3 : 0), 119, 3.4, 3.8); x.fill(); x.fillStyle = '#fff'; oval(ex + 3, 115, 2.2, 2.4); x.fill(); } else { x.strokeStyle = '#2a1712'; x.lineWidth = 4; x.beginPath(); x.arc(ex, 123, 9, 3.5, 5.9); x.stroke(); }
      x.strokeStyle = '#100d0c'; x.lineWidth = 5; oval(ex, 118, 17.5, 16.5); x.stroke(); }
    x.beginPath(); x.moveTo(124, 114); x.lineTo(132, 114); x.stroke();
    x.strokeStyle = '#a35c40'; x.lineWidth = 3; x.beginPath(); x.moveTo(128, 128); x.quadraticCurveTo(134, 138, 126, 139); x.stroke();
    x.lineWidth = 4; x.strokeStyle = '#7d231c'; x.fillStyle = '#7d231c'; x.beginPath(); if (i === 2) { oval(128, 153, 7, 8); x.fill(); } else if (i === 0 || i === 3) { x.moveTo(107, 148); x.quadraticCurveTo(128, 170, 149, 148); x.closePath(); x.fill(); x.fillStyle = '#fff8ea'; x.fillRect(113, 149, 30, 4.5); } else { x.arc(128, 143, 17, .4, 2.74); x.stroke(); }
    // The scroll under the chin, in the elf's own uneven capitals.
    x.fillStyle = '#f7e3ae'; x.beginPath(); x.moveTo(16, 178); x.quadraticCurveTo(128, 196, 240, 178); x.lineTo(234, 236); x.quadraticCurveTo(128, 254, 22, 236); x.closePath(); x.fill();
    x.fillStyle = '#8e0f18'; x.textAlign = 'center'; x.textBaseline = 'middle'; const line = (t, y, s, k) => { x.font = `bold ${s}px Georgia, "Times New Roman", serif`; const w = [...t].map(ch => x.measureText(ch).width * 1.04), all = w.reduce((a, b) => a + b, 0); let u = 128 - all / 2; [...t].forEach((ch, n) => { const m = u + w[n] / 2, d = (m - 128) / 112; x.save(); x.translate(m, y + k * (1 - d * d) + (r() - .5) * 2); x.rotate(-d * .14 + (r() - .5) * .08); x.fillText(ch, 0, 0); x.restore(); u += w[n]; }); };
    line('GLAD TIDINGS OF', 194, 20.5, 8); line('HARRY', 219, 27, 8);
    x.restore();
  }
  return c;
}

const VERT = /* glsl */`
in vec4 aH,aB; in float aK; out vec3 vP,vN,vL,vS; out vec2 vUv2; flat out vec4 vI; uniform float uTime,uSway;
vec3 rotX(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z); } vec3 rotY(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); } vec3 rotZ(vec3 p,float a){ float c=cos(a),s=sin(a); return vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z); }
void main(){ float len=aH.w,R=aB.x,ph=aB.z; vec3 p=position,n=normal; vL=p; vS=vec3(R); vI=vec4(aB.w,ph,aK,0.); vUv2=uv;
  float w=sqrt(9.8/max(len+R,.3))*.55,tw=uSway*(sin(uTime*(.21+.05*fract(ph*3.1))+ph*6.28)*.42+sin(uTime*.47+ph*17.)*.12);
  if(aK>1.5){ p=vec3(p.x*.0016,(p.y-1.)*len,p.z*.0016); }
  else { p*=R; if(aK<.5&&len<.01){ p=rotX(p,-.9+ph*.8); n=rotX(n,-.9+ph*.8); } p.y-=len+R*1.16; p=rotY(p,aB.y+tw); n=rotY(n,aB.y+tw); }
  if(len>.01){ float a=uSway*.026*sin(uTime*w+ph*40.),b=uSway*.020*sin(uTime*w*.93+ph*23.); p=rotZ(rotX(p,a),b); n=rotZ(rotX(n,a),b); }
  p+=aH.xyz; vP=p; vN=n; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
const FRAG = S.surfFrag.replace('  #elif KIND==12\n', /* glsl */`  #elif KIND==20
    alb=vec3(1.,.80,.36)*(.80+.25*nz(vL.xy*.7+vI.y).r); metal=.62; rough=.26+.10*nz(vL.xy*1.3+vI.y*3.).g; envK=1.25; emi=vec3(.060,.040,.012)*(.4+.6*max(dot(n,v),0.)); 
    if(vI.z>1.5){ alb=vec3(.30,.20,.08); metal=0.; rough=.7; envK=.0; } else if(vI.z>.5){ if(vI.z>.75){ alb=vec3(.42,.018,.030); metal=0.; rough=.45; envK=.25; sheen=vec3(.30,.03,.04)*pow(1.-max(dot(n,v),0.),2.); } else { alb=vec3(.75,.50,.20); rough=.32; } }
    else { vec2 q=vec2(vL.x*sign(vL.z),vL.y+.02)*.565; if(abs(q.x)<.495&&abs(q.y)<.495&&abs(vL.z)>.12){ vec2 cell=vec2(mod(vI.x,2.),floor(vI.x*.5)); vec4 pc=texture(uTap,(cell+vec2(q.x+.5,.5-q.y))*.5); float a=smoothstep(.35,.65,pc.a); vec3 pt=pow(pc.rgb/max(pc.a,.01),vec3(2.2)); float l=nz(vL.xy*2.+vI.y).g; alb=mix(alb,pt*(.85+.25*l)*1.1,a); emi=mix(emi,pt*.17,a); metal=mix(1.,0.,a); rough=mix(rough,.34,a); envK=mix(envK,.55,a); } }
  #elif KIND==21
    // vUv2: x along the leaf or -1 for bark, -2 for a berry; vI.x a shade per sprig.
    if(vUv2.x<-1.5){ alb=vec3(.86,.88,.74); rough=.30; envK=.35; emi=vec3(.055,.050,.034)*(.6+.4*pow(max(dot(n,v),0.),2.)); float eye=smoothstep(.985,.995,vUv2.y); alb=mix(alb,vec3(.12,.10,.05),eye); }
    else if(vUv2.x<-.5){ alb=vec3(.115,.125,.040); rough=.7; }
    else { float s=vUv2.y; alb=mix(vec3(.070,.125,.028),vec3(.185,.215,.060),s)*(.75+.5*nz(vL.xz*3.+s).r); float mid2=smoothstep(.10,.0,abs(vUv2.x-.5)); alb*=1.+.35*mid2; rough=.46; envK=.18; sheen=alb*.55*pow(max(dot(-n,ldir),0.),1.); emi=vec3(.010,.013,.003)*s; }
    ao=mix(.30,1.,smoothstep(.10,.42,length(vL-vec3(0.,.02,0.))));
  #elif KIND==12
`);

const strip = (g) => { for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aK'].includes(k)) g.deleteAttribute(k); return g.index ? g.toNonIndexed() : g; };
const tag = (g, k) => { g.setAttribute('aK', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k), 1)); return strip(g); };
function ballGeo(hi) {
  const parts = [tag(new THREE.SphereGeometry(1, hi ? 28 : 20, hi ? 20 : 14), 0)];
  parts.push(tag(new THREE.CylinderGeometry(.20, .24, .17, 12, 1).translate(0, 1.05, 0), .6), tag(new THREE.TorusGeometry(.085, .022, 5, 10).translate(0, 1.19, 0), .6), tag(new THREE.CylinderGeometry(1, 1, 1, 3, 1, true).translate(0, .5, 0), 2));
  // A bow, tied a little crooked.
  for (const s of [-1, 1]) { const p = [], n = 9; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, q = Math.sin(a / 2), cx = s * (.06 + .42 * Math.pow(q, 1.1)), cy = 1.13 + .20 * Math.sin(a) * q + .05 * s; for (const z of [-.085, .085]) p.push(cx, cy, z * (.5 + q * .7) + .10); } const g = new THREE.BufferGeometry(), ix = []; for (let i = 0; i < n; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); parts.push(tag(g, 1));
    const t = new THREE.PlaneGeometry(.10, .52, 1, 4), q = t.attributes.position; for (let i = 0; i < q.count; i++) { const v = .26 - q.getY(i); q.setXYZ(i, s * (.05 + v * .52) + q.getX(i), 1.10 - v * .55, .16 + Math.sin(v * 9) * .03 + v * .62); } t.computeVertexNormals(); parts.push(tag(t, 1)); }
  return mergeGeometries(parts);
}
// Forks in twos, a pair of blunt leaves and a knot of berries at every tip: that is how it grows, and how it is told from holly in the dark.
function clump() {
  const r = L.rng(912), P = [], N = [], U = [], v3 = (x, y, z) => new THREE.Vector3(x, y, z), tri = (a, b, c, n, u) => { for (let i = 0; i < 3; i++) { const p = [a, b, c][i]; P.push(p.x, p.y, p.z); N.push(n[i].x, n[i].y, n[i].z); U.push(u[i][0], u[i][1]); } };
  const berryG = new THREE.IcosahedronGeometry(1, 1), bp = berryG.attributes.position, side = v3(0, 0, 0), up = v3(0, 0, 0);
  const berry = (c, R) => { for (let i = 0; i < bp.count; i += 3) { const v = [0, 1, 2].map(k => v3(bp.getX(i + k), bp.getY(i + k), bp.getZ(i + k)).normalize()); tri(...v.map(q => c.clone().addScaledVector(q, R)), v, v.map(q => [-2, q.y < -.9 ? 1 : 0])); } };
  const frame = (d) => { side.crossVectors(d, Math.abs(d.y) > .9 ? v3(1, 0, 0) : v3(0, 1, 0)).normalize(); up.crossVectors(side, d).normalize(); };
  const stem = (a, b, w) => { const d = b.clone().sub(a).normalize(); frame(d); const s = side.clone(), u = up.clone(); for (let k = 0; k < 3; k++) { const o = (j) => { const t = j / 3 * 6.283; return s.clone().multiplyScalar(Math.cos(t)).addScaledVector(u, Math.sin(t)); }, m = o(k), n = o(k + 1), q = [a.clone().addScaledVector(m, w), a.clone().addScaledVector(n, w), b.clone().addScaledVector(m, w * .8), b.clone().addScaledVector(n, w * .8)], z = [[-1, 0], [-1, 0], [-1, 0]]; tri(q[0], q[1], q[2], [m, n, m], z); tri(q[2], q[1], q[3], [m, n, n], z); } };
  const leaf = (a, d, len, shade) => { frame(d); const s = side.clone().applyAxisAngle(d, r() * 6.28), nn = v3(0, 0, 0).crossVectors(s, d).normalize(), rows = [[.0, .10], [.34, .55], [.70, 1], [.93, .72], [1.04, .12]].map(([t, w]) => { const c = a.clone().addScaledVector(d, len * t).addScaledVector(nn, -len * .24 * t * t); return [c.clone().addScaledVector(s, -w * len * .155).addScaledVector(nn, w * len * .03), c, c.clone().addScaledVector(s, w * len * .155).addScaledVector(nn, w * len * .03)]; }), nl = nn.clone().addScaledVector(s, -.35).normalize(), nr = nn.clone().addScaledVector(s, .35).normalize(); for (let i = 0; i < 4; i++) for (const [j, n1, n2, u1, u2] of [[0, nl, nn, 0, .5], [1, nn, nr, .5, 1]]) { const A = rows[i][j], B = rows[i][j + 1], C = rows[i + 1][j], D = rows[i + 1][j + 1]; tri(A, B, C, [n1, n2, n1], [[u1, shade], [u2, shade], [u1, shade]]); tri(C, B, D, [n1, n2, n2], [[u1, shade], [u2, shade], [u2, shade]]); } };
  const grow = (a, d, len, k) => { const b = a.clone().addScaledVector(d, len); stem(a, b, .0045 * (.6 + k * .25)); if (k === 0) { const sh = r(); for (const s of [-1, 1]) { frame(d); leaf(b, d.clone().multiplyScalar(.75).addScaledVector(side, s * .75).addScaledVector(up, (r() - .5) * .3).normalize(), .085 + r() * .035, sh); } if (r() < .72) for (let i = 0, n = 2 + (r() * 3 | 0); i < n; i++) { const q = v3(r() - .5, r() - .7, r() - .5).normalize(); berry(b.clone().addScaledVector(q, .012), .0095 + r() * .0028); } return; }
    frame(d); const ax = r() * 6.28, o = side.clone().multiplyScalar(Math.cos(ax)).addScaledVector(up, Math.sin(ax)); for (const s of [-1, 1]) { const e = d.clone().addScaledVector(o, s * (.50 + r() * .22)); e.y -= .10; grow(b, e.normalize(), len * (.80 + r() * .16), k - 1); } if (r() < .5) leaf(b, d.clone().addScaledVector(o, .2).normalize(), .08, r()); };
  for (let i = 0; i < 15; i++) { const y = 1 - 2 * (i + .5) / 15, a = i * 2.39996, q = Math.sqrt(1 - y * y); grow(v3(0, .10, 0), v3(Math.cos(a) * q, y * .9 - .22, Math.sin(a) * q).normalize(), .105 + r() * .02, 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return mergeVertices(g);
}

// Low enough to read as the visitor passes, clear of the visitor's head.
const FIRST = [[-1.35, -4.3, 1.98], [1.75, -6.1, 2.04], [-1.9, -8.2, 2.0], [2.3, -12.4, 2.02]];
export const CLUMP = [.35, 2.62, -9.35];
export function makeDeco({ add, mat, X, G, room, cv, one, M, GEO, hi, reduced }) {
  const own = () => ({ uDiff: { value: X.rock_d }, uNor: { value: X.rock_n }, uTap: { value: cv(faces(hi)) }, uLeaN: { value: X.board_n }, uSway: { value: reduced ? 0 : 1 } }), o1 = own(), ball = mat(VERT, FRAG, {}, { KIND: 20, TINT: 'vec3(1.)' }, o1);
  const r = L.rng(1225), H = [], B = [], spots = [];
  // A hundred in all, as the visitor counted them: most still up, a few already down on the cushion by the ladder.
  const heap = [[4.42, .25, -10.02], [4.80, .235, -9.82], [4.62, .235, -10.30], [4.95, .235, -10.12], [4.66, .36, -10.04], [4.22, .09, -9.62], [4.15, .09, -10.42]], want = 100 - heap.length;
  for (let k = 0; k < 6000 && spots.length < want; k++) { const f = FIRST[k], x = f ? f[0] : (r() * 2 - 1) * 4.75, z = f ? f[1] : -1.9 - r() * 16.4, R = .105 + r() * .045, gap = 1.12 - k * .00008; if (Math.hypot(x - CLUMP[0], z - CLUMP[2]) < .95 || L.PIER_Z.some(p => Math.abs(p - z) < .38) || spots.some(s => Math.hypot(s[0] - x, s[1] - z) < gap)) continue; const y = L.vaultY(x, L.ROOM.x, L.ROOM.spring, L.ROOM.apex) - .05, low = f ? f[2] : 2.28 + Math.pow(r(), 1.6) * 1.45; if (y - low < .25) continue; spots.push([x, z]); H.push(x, y, z, y - low - R * 2.2); B.push(R, (r() - .5) * .7 - x * .06, r(), spots.length % 4); }
  heap.forEach((h, i) => { H.push(h[0], h[1] + .19, h[2], .0); B.push(.115, -1.35 + i * .37, (i * .381) % 1, i % 4); });
  const src = ballGeo(hi), g = new THREE.InstancedBufferGeometry(); for (const k in src.attributes) g.setAttribute(k, src.attributes[k]); g.setAttribute('aH', new THREE.InstancedBufferAttribute(new Float32Array(H), 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(new Float32Array(B), 4)); g.instanceCount = H.length / 4; add(room, g, ball);
  const miss = mat(S.surfVert, FRAG, {}, { KIND: 21, TINT: 'vec3(1.)' }, o1), hang = new THREE.Group(); room.add(hang); const topY = L.vaultY(CLUMP[0], L.ROOM.x, L.ROOM.spring, L.ROOM.apex); hang.position.set(CLUMP[0], topY, CLUMP[2]);
  const c = add(hang, clump(), miss); c.position.y = CLUMP[1] - topY; const cord = new THREE.CylinderGeometry(.006, .006, topY - CLUMP[1] - .12, 6).translate(0, -(topY - CLUMP[1] - .12) / 2, 0); cord.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(cord.attributes.position.count * 2), 2)); add(hang, cord, M.cord);
  return { n: H.length / 4, near: false, step(t, me, say) { const k = reduced ? 0 : 1; hang.rotation.set(.012 * k * Math.sin(t * .7), .22 * k * Math.sin(t * .13), .010 * k * Math.sin(t * .83 + 1)); const d = Math.hypot(me.x - CLUMP[0], me.z - CLUMP[2]); if (d < .75 && !this.near) { this.near = true; say('Mistletoe overhead, thick with white berries. Look it over for nargles.'); } else if (d > 1.6) this.near = false; } };
}
