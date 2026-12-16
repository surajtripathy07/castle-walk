// Small shapes for everything built in the grounds: boxes, drums, prisms and loose quads in one mesh, with a colour and a stuff per face.
// Stuff: 0 cut stone, 1 planks, 2 plain (earth, thatch, leaves), 3 lit from inside, 4 glass, 5 iron, 6 rough stone.
import * as THREE from 'three';
export const STONE = 0, WOOD = 1, PLAIN = 2, LIT = 3, GLASS = 4, IRON = 5, ROUGH = 6;
export function makeKit() {
  const p = [], n = [], c = [], K = {};
  const v = (q, nn, col, k) => { p.push(q[0], q[1], q[2]); n.push(nn[0], nn[1], nn[2]); c.push(Math.round(Math.sqrt(Math.max(0, Math.min(1, col[0]))) * 255), Math.round(Math.sqrt(Math.max(0, Math.min(1, col[1]))) * 255), Math.round(Math.sqrt(Math.max(0, Math.min(1, col[2]))) * 255), k); };
  const nrm = (a, b, d) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m) || 1; return m.map(e => e / l); };
  K.tri = (a, b, d, col, k = 0, nn) => { nn ||= nrm(a, b, d); v(a, nn, col, k); v(b, nn, col, k); v(d, nn, col, k); };
  K.quad = (a, b, d, e, col, k = 0, nn) => { nn ||= nrm(a, b, d); for (const q of [a, b, d, a, d, e]) v(q, nn, col, k); };
  // A box by its limits. skip: letters of faces to leave out (x X y Y z Z, small letter the low side).
  K.box = (x0, x1, y0, y1, z0, z1, col, k = 0, skip = '') => { const P = (x, y, z) => [x, y, z];
    if (!skip.includes('x')) K.quad(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), col, k, [-1, 0, 0]); if (!skip.includes('X')) K.quad(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), col, k, [1, 0, 0]);
    if (!skip.includes('y')) K.quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), col, k, [0, -1, 0]); if (!skip.includes('Y')) K.quad(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), col, k, [0, 1, 0]);
    if (!skip.includes('z')) K.quad(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), col, k, [0, 0, -1]); if (!skip.includes('Z')) K.quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), col, k, [0, 0, 1]); };
  // A box turned about the upright through (cx, cz): half sizes hx, hz, turn a.
  K.obox = (cx, cz, hx, hz, y0, y1, a, col, k = 0, skip = '') => { const co = Math.cos(a), si = Math.sin(a), P = (x, y, z) => [cx + x * co + z * si, y, cz - x * si + z * co], N = (x, z) => [x * co + z * si, 0, -x * si + z * co];
    if (!skip.includes('x')) K.quad(P(-hx, y0, -hz), P(-hx, y0, hz), P(-hx, y1, hz), P(-hx, y1, -hz), col, k, N(-1, 0)); if (!skip.includes('X')) K.quad(P(hx, y0, hz), P(hx, y0, -hz), P(hx, y1, -hz), P(hx, y1, hz), col, k, N(1, 0));
    if (!skip.includes('z')) K.quad(P(hx, y0, -hz), P(-hx, y0, -hz), P(-hx, y1, -hz), P(hx, y1, -hz), col, k, N(0, -1)); if (!skip.includes('Z')) K.quad(P(-hx, y0, hz), P(hx, y0, hz), P(hx, y1, hz), P(-hx, y1, hz), col, k, N(0, 1));
    if (!skip.includes('Y')) K.quad(P(-hx, y1, hz), P(hx, y1, hz), P(hx, y1, -hz), P(-hx, y1, -hz), col, k, [0, 1, 0]); if (!skip.includes('y')) K.quad(P(-hx, y0, -hz), P(hx, y0, -hz), P(hx, y0, hz), P(-hx, y0, hz), col, k, [0, -1, 0]); };
  // A drum or cone between two rings; rings: [[y, r], ...]. Smooth sides.
  K.drum = (cx, cz, rings, col, k = 0, seg = 10, cap = true, lean = [0, 0]) => { for (let j = 0; j < rings.length - 1; j++) { const [y0, r0] = rings[j], [y1, r1] = rings[j + 1], sl = (r0 - r1) / Math.max(.001, y1 - y0); for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, Q = (t, y, r) => [cx + Math.cos(t) * r + lean[0] * y, y, cz + Math.sin(t) * r + lean[1] * y], N = (t) => { const l = Math.hypot(1, sl); return [Math.cos(t) / l, sl / l, Math.sin(t) / l]; }; const A = Q(a, y0, r0), B = Q(b, y0, r0), C = Q(b, y1, r1), D = Q(a, y1, r1); v(A, N(a), col, k); v(C, N(b), col, k); v(B, N(b), col, k); v(A, N(a), col, k); v(D, N(a), col, k); v(C, N(b), col, k); } }
    if (cap) { const [y, r] = rings.at(-1); if (r > .01) for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832; K.tri([cx + lean[0] * y, y, cz + lean[1] * y], [cx + Math.cos(b) * r + lean[0] * y, y, cz + Math.sin(b) * r + lean[1] * y], [cx + Math.cos(a) * r + lean[0] * y, y, cz + Math.sin(a) * r + lean[1] * y], col, k, [0, 1, 0]); } } };
  // A limb between two points, for boughs, posts set askew and rails.
  K.limb = (A, B, r0, r1, col, k = 1, seg = 6) => { const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d) || 1, w = d.map(e => e / l), u0 = Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = nrm([0, 0, 0], w, u0), t = [w[1] * s[2] - w[2] * s[1], w[2] * s[0] - w[0] * s[2], w[0] * s[1] - w[1] * s[0]]; for (let i = 0; i < seg; i++) { const N = (q) => { const a = q / seg * 6.2832; return [0, 1, 2].map(e => Math.cos(a) * s[e] + Math.sin(a) * t[e]); }, n0 = N(i), n1 = N(i + 1), P = (O, nn, r) => [O[0] + nn[0] * r, O[1] + nn[1] * r, O[2] + nn[2] * r]; v(P(A, n0, r0), n0, col, k); v(P(A, n1, r0), n1, col, k); v(P(B, n1, r1), n1, col, k); v(P(A, n0, r0), n0, col, k); v(P(B, n1, r1), n1, col, k); v(P(B, n0, r1), n0, col, k); } };
  // An arch ring standing in the plane z = const: from radius r0 to r1 (round, or pointed when off > 0: each side struck from a centre off to the far side), depth z0..z1.
  K.arch = (cx, y, r0, r1, z0, z1, col, k = 0, off = 0, seg = 14) => { const pt = (r, i) => { const R = r + off, t = Math.acos(off / R), a = t * (1 - Math.abs(i / seg * 2 - 1)), s = i <= seg / 2 ? -1 : 1; return [cx + s * (R * Math.cos(a) - off), y + R * Math.sin(a)]; }; for (let i = 0; i < seg; i++) { const a = pt(r0, i), b = pt(r0, i + 1), e = pt(r1, i), f = pt(r1, i + 1); K.quad([a[0], a[1], z1], [b[0], b[1], z1], [f[0], f[1], z1], [e[0], e[1], z1], col, k, [0, 0, 1]); K.quad([b[0], b[1], z0], [a[0], a[1], z0], [e[0], e[1], z0], [f[0], f[1], z0], col, k, [0, 0, -1]); K.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], col, k); K.quad([f[0], f[1], z0], [e[0], e[1], z0], [e[0], e[1], z1], [f[0], f[1], z1], col, k); } };
  K.count = () => p.length / 9;
  K.geometry = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('c', new THREE.BufferAttribute(new Uint8Array(c), 4, true)); g.computeBoundingSphere(); return g; };
  return K;
}
// One material for all of it. Lamps: up to 8 warm lights [x, y, z, reach] with a colour each. uMoonK: how much moon reaches (0 in the castle's shadow).
export function propMaterial(far, { moon = 1, lamps = [], inside = 0, side = THREE.FrontSide } = {}) {
  const L = Array.from({ length: 8 }, (_, i) => new THREE.Vector4(...(lamps[i]?.p || [0, 0, 0, 0]))), C = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(lamps[i]?.c || [0, 0, 0])));
  return far.mat(`attribute vec4 c; varying vec3 vW,vN,vC; varying float vK; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vC=c.rgb*c.rgb; vK=c.a*255.; gl_Position=projectionMatrix*viewMatrix*w; }`,
    `precision highp sampler2DArray; uniform sampler2DArray uT; uniform vec3 uSun,uSunD,uUp,uSide; uniform float uWin,uMoonK,uInside,uLampK; uniform vec4 uLP[8]; uniform vec3 uLC[8]; varying vec3 vW,vN,vC; varying float vK; ${far.COMMON}
    void main(){ vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N; float k=floor(vK+.5); vec3 a=abs(N); vec2 uv=a.y>.7?vW.xz:(a.x>a.z?vW.zy:vW.xy); float sh=1.; float n5=texture(uT,vec3(uv*.13,5.)).a;
      if(k<.5){ vec4 t=texture(uT,vec3(uv/vec2(2.6,2.6),0.)); sh=t.b*1.7*(.75+.5*n5); } else if(k<1.5){ vec4 t=texture(uT,vec3((a.y>.7?uv:uv.yx)/1.7,4.)); sh=t.b*1.9*(.7+.6*n5); } else if(k<2.5){ sh=.62+.76*texture(uT,vec3(uv*.55,5.)).a*(.6+.8*n5); }
      else if(k<3.5){ gl_FragColor=vec4(air(vC*uWin*(.8+.4*n5)*uLampK,vW),1.); ${far.OUT} return; }
      else if(k<4.5){ vec3 V=normalize(cameraPosition-vW), R=reflect(-V,N); float fr=.06+.7*pow(1.-abs(dot(V,N)),3.); vec2 g=fract(uv/vec2(.62,.8)); float bar=1.-smoothstep(.0,.07,min(min(g.x,1.-g.x),min(g.y,1.-g.y))); vec3 c=mix(vC*(mix(uSide,uUp,.5)*1.6),skyAt(normalize(vec3(R.x,abs(R.y)+.06,R.z)))*1.2,fr); c=mix(c,vec3(.03,.035,.03)*(uUp*20.+.2),bar*.85); gl_FragColor=vec4(air(c,vW),1.); ${far.OUT} return; }
      else if(k<5.5){ sh=.8+.3*n5; } else { vec4 t=texture(uT,vec3(uv/5.3,2.)); sh=t.b*1.8*(.7+.6*n5); }
      float up=N.y*.5+.5; vec3 li=mix(uSide,uUp,up*up)*1.25*mix(1.,.35,uInside)+uSun*max(dot(N,uSunD),0.)*uMoonK;
      for(int i=0;i<8;i++){ vec4 q=uLP[i]; if(q.w<=0.) continue; vec3 d=q.xyz-vW; float l=length(d); float f=max(0.,1.-l/q.w); li+=uLC[i]*uWin*uLampK*f*f*(.25+.75*max(dot(N,d/l),0.))/(1.+l*l*.06); }
      gl_FragColor=vec4(air(vC*sh*li*3.1416*.62,vW),1.); ${far.OUT} }`, { side, uniforms: { uMoonK: { value: moon }, uInside: { value: inside }, uLampK: { value: 1 }, uLP: { value: L }, uLC: { value: C } } });
}
