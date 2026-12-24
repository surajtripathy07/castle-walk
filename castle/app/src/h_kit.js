// Shapes and the one material for the gamekeeper's cabin: worn boxes, turned shapes, bent tubes, hanging cloth; firelight with shadows inside, the grounds' moon outside.
// Stuff (low four bits): 0 stone, 1 wood with grain along x, 2 along y, 3 along z, 4 cloth, 5 copper and brass, 6 iron, 7 lit glass, 8 plain, 9 thin cloth with light behind, 10 embers, 11 a burning log. Add IN for a face that the fire lights instead of the moon.
import * as THREE from 'three'; import { XM_HUT, XM_HUT_DECL } from './xm_snow.js';
export const ST = 0, WX = 1, WY = 2, WZ = 3, CLOTH = 4, BRASS = 5, IRON = 6, FLAME = 7, MATTE = 8, GLOW = 9, EMBER = 10, CHAR = 11, IN = 16;
const enc = (v) => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255);
export const hsh = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
export const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

export function kit() {
  const p = [], n = [], c = [], K = {}; let T = [0, 0, 0, 1, 0];
  // Everything after at() is turned by a about the upright and moved to (x, y, z): furniture is drawn about its own middle.
  K.at = (x = 0, y = 0, z = 0, a = 0) => { T = [x, y, z, Math.cos(a), Math.sin(a)]; return K; };
  const v = (q, nn, col, k) => { const [tx, ty, tz, co, si] = T; p.push(tx + q[0] * co + q[2] * si, ty + q[1], tz - q[0] * si + q[2] * co); n.push(nn[0] * co + nn[2] * si, nn[1], -nn[0] * si + nn[2] * co); c.push(enc(col[0]), enc(col[1]), enc(col[2]), k); };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (u, w) => [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], unit = (m) => { const l = Math.hypot(m[0], m[1], m[2]) || 1; return [m[0] / l, m[1] / l, m[2] / l]; };
  const nrm = (a, b, d) => unit(cross(sub(b, a), sub(d, a)));
  K.tri = (a, b, d, col, k = 0, nn) => { nn ||= nrm(a, b, d); v(a, nn, col, k); v(b, nn, col, k); v(d, nn, col, k); };
  K.quad = (a, b, d, e, col, k = 0, nn) => { nn ||= nrm(a, b, d); for (const q of [a, b, d, a, d, e]) v(q, nn, col, k); };
  // A box by its limits. skip: letters of faces to leave out (x X y Y z Z, small letter the low side).
  K.box = (x0, x1, y0, y1, z0, z1, col, k = 0, skip = '') => { const s = (f) => !skip.includes(f);
    if (s('x')) K.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col, k, [-1, 0, 0]); if (s('X')) K.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col, k, [1, 0, 0]);
    if (s('y')) K.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col, k, [0, -1, 0]); if (s('Y')) K.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col, k, [0, 1, 0]);
    if (s('z')) K.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col, k, [0, 0, -1]); if (s('Z')) K.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col, k, [0, 0, 1]); };
  // A box with its edges worn off by r, so every edge catches the light. skip as for box.
  K.rbox = (x0, x1, y0, y1, z0, z1, r, col, k = 0, skip = '') => { r = Math.min(r, (x1 - x0) * .45, (y1 - y0) * .45, (z1 - z0) * .45); const s = (f) => !skip.includes(f), L = [[x0, x1], [y0, y1], [z0, z1]], F = 'xXyYzZ';
    // corner point: for each axis the side (0 or 1) and whether it is pulled in on that axis
    const P = (sx, sy, sz, ix, iy, iz) => [L[0][sx] + (ix ? (sx ? -r : r) : 0), L[1][sy] + (iy ? (sy ? -r : r) : 0), L[2][sz] + (iz ? (sz ? -r : r) : 0)];
    const face = (ax, sd) => { const o = [0, 0, 0], a1 = (ax + 1) % 3, a2 = (ax + 2) % 3, q = []; for (const [u, w] of sd ? [[0, 0], [1, 0], [1, 1], [0, 1]] : [[0, 0], [0, 1], [1, 1], [1, 0]]) { const sdv = [0, 0, 0], inn = [1, 1, 1]; sdv[ax] = sd; sdv[a1] = u; sdv[a2] = w; inn[ax] = 0; q.push(P(sdv[0], sdv[1], sdv[2], inn[0], inn[1], inn[2])); } o[ax] = sd ? 1 : -1; K.quad(q[0], q[1], q[2], q[3], col, k, o); };
    for (let ax = 0; ax < 3; ax++) for (const sd of [0, 1]) if (s(F[ax * 2 + sd])) face(ax, sd);
    // the twelve worn edges
    for (let ax = 0; ax < 3; ax++) { const a1 = (ax + 1) % 3, a2 = (ax + 2) % 3; for (const u of [0, 1]) for (const w of [0, 1]) { if (!s(F[a1 * 2 + u]) || !s(F[a2 * 2 + w])) continue; const mk = (e, in1, in2) => { const sdv = [0, 0, 0], inn = [0, 0, 0]; sdv[ax] = e; sdv[a1] = u; sdv[a2] = w; inn[ax] = 1; inn[a1] = in1; inn[a2] = in2; return P(sdv[0], sdv[1], sdv[2], inn[0], inn[1], inn[2]); }, A = mk(0, 1, 0), B = mk(1, 1, 0), C = mk(1, 0, 1), D = mk(0, 0, 1), o = [0, 0, 0]; o[a1] = u ? .7071 : -.7071; o[a2] = w ? .7071 : -.7071; const flip = (u ^ w) === 1; if (flip) K.quad(A, B, C, D, col, k, o); else K.quad(D, C, B, A, col, k, o); } }
    // the eight corners
    for (const sx of [0, 1]) for (const sy of [0, 1]) for (const sz of [0, 1]) { if (!s(F[sx]) || !s(F[2 + sy]) || !s(F[4 + sz])) continue; const A = P(sx, sy, sz, 0, 1, 1), B = P(sx, sy, sz, 1, 0, 1), C = P(sx, sy, sz, 1, 1, 0), o = [(sx ? 1 : -1) * .577, (sy ? 1 : -1) * .577, (sz ? 1 : -1) * .577]; if ((sx ^ sy ^ sz) === 1) K.tri(A, B, C, col, k, o); else K.tri(A, C, B, col, k, o); } };
  // A turned shape about an upright through (cx, cz): rings [[y, r], ...], smooth along and round. col may be a function of (ring index, angle).
  K.lathe = (cx, cz, rings, col, k = 0, seg = 12, cap = true, arc = [0, 6.2832]) => { const m = rings.length, sl = rings.map((q, j) => { const a = rings[Math.max(0, j - 1)], b = rings[Math.min(m - 1, j + 1)]; return unit([b[0] - a[0], 0, a[1] - b[1]]); /* (dy, dr) turned a quarter: outward and up */ });
    const Q = (j, t) => [cx + Math.cos(t) * rings[j][1], rings[j][0], cz + Math.sin(t) * rings[j][1]], N = (j, t) => [Math.cos(t) * sl[j][0], sl[j][2], Math.sin(t) * sl[j][0]], C = (j, t) => typeof col === 'function' ? col(j, t) : col;
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < seg; i++) { const a = arc[0] + (arc[1] - arc[0]) * i / seg, b = arc[0] + (arc[1] - arc[0]) * (i + 1) / seg; v(Q(j, a), N(j, a), C(j, a), k); v(Q(j + 1, b), N(j + 1, b), C(j + 1, b), k); v(Q(j, b), N(j, b), C(j, b), k); v(Q(j, a), N(j, a), C(j, a), k); v(Q(j + 1, a), N(j + 1, a), C(j + 1, a), k); v(Q(j + 1, b), N(j + 1, b), C(j + 1, b), k); }
    if (cap) { const [y, r] = rings[m - 1]; if (r > .008) for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832; K.tri([cx, y, cz], [cx + Math.cos(b) * r, y, cz + Math.sin(b) * r], [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], C(m - 1, a), k, [0, 1, 0]); } } };
  // A tube along points, round, with a radius at each point; ends closed when caps. For handles, hooks, logs, limbs.
  K.tube = (pts, rad, col, k = 0, seg = 6, caps = true) => { const m = pts.length, R = (i) => Array.isArray(rad) ? rad[i] : rad, fr = []; let s = null;
    for (let i = 0; i < m; i++) { const w = unit(sub(pts[Math.min(m - 1, i + 1)], pts[Math.max(0, i - 1)])); if (!s) s = unit(cross(w, Math.abs(w[1]) > .9 ? [1, 0, 0] : [0, 1, 0])); else s = unit(sub(s, [w[0] * (s[0] * w[0] + s[1] * w[1] + s[2] * w[2]), w[1] * (s[0] * w[0] + s[1] * w[1] + s[2] * w[2]), w[2] * (s[0] * w[0] + s[1] * w[1] + s[2] * w[2])])); fr.push([w, s, cross(w, s)]); }
    const N = (i, q) => { const a = q / seg * 6.2832, [, s1, t1] = fr[i]; return [0, 1, 2].map(e => Math.cos(a) * s1[e] + Math.sin(a) * t1[e]); }, Pt = (i, nn) => [pts[i][0] + nn[0] * R(i), pts[i][1] + nn[1] * R(i), pts[i][2] + nn[2] * R(i)];
    for (let i = 0; i < m - 1; i++) for (let q = 0; q < seg; q++) { const n0 = N(i, q), n1 = N(i, q + 1), m0 = N(i + 1, q), m1 = N(i + 1, q + 1); v(Pt(i, n0), n0, col, k); v(Pt(i, n1), n1, col, k); v(Pt(i + 1, m1), m1, col, k); v(Pt(i, n0), n0, col, k); v(Pt(i + 1, m1), m1, col, k); v(Pt(i + 1, m0), m0, col, k); }
    if (caps) for (const [i, sg] of [[0, -1], [m - 1, 1]]) { if (R(i) < .006) continue; const w = fr[i][0].map(e => e * sg); for (let q = 0; q < seg; q++) { const a = Pt(i, N(i, q)), b = Pt(i, N(i, q + 1)); if (sg > 0) K.tri(pts[i], a, b, col, k, w); else K.tri(pts[i], b, a, col, k, w); } } };
  // A sheet: f(u, v) gives a point for u, v in 0..1; normals are worked out from the sheet itself, so folds and bulges shade as they should. col may be a function of (u, v).
  K.surf = (nu, nv, f, col, k = 0) => { const G = []; for (let i = 0; i <= nu; i++) { G.push([]); for (let j = 0; j <= nv; j++) G[i].push(f(i / nu, j / nv)); }
    const N = []; for (let i = 0; i <= nu; i++) { N.push([]); for (let j = 0; j <= nv; j++) { const du = sub(G[Math.min(nu, i + 1)][j], G[Math.max(0, i - 1)][j]), dv = sub(G[i][Math.min(nv, j + 1)], G[i][Math.max(0, j - 1)]); N[i].push(unit(cross(du, dv))); } }
    const C = (i, j) => typeof col === 'function' ? col(i / nu, j / nv) : col;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const cc = typeof col === 'function' ? col((i + .5) / nu, (j + .5) / nv) : col; for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j], [i + 1, j + 1], [i, j + 1]]) v(G[a][b], N[a][b], K.flat ? cc : C(a, b), k); } };
  // A flame: a leaf shape standing at (x, y, z), h tall, w wide, facing angle a. Its normal carries how much each point sways.
  K.flame = (x, y, z, h, w, a, col, top) => { const co = Math.cos(a), si = Math.sin(a), nseg = 4; for (let i = 0; i < nseg; i++) { const t0 = i / nseg, t1 = (i + 1) / nseg, w0 = w * Math.sin(Math.PI * Math.pow(1 - t0, .7)) * (1 - t0 * .3), w1 = w * Math.sin(Math.PI * Math.pow(1 - t1, .7)) * (1 - t1 * .3), c0 = col.map((e, q) => e + (top[q] - e) * t0), c1 = col.map((e, q) => e + (top[q] - e) * t1), P = (t, ww, sgn) => [x + co * ww * sgn, y + h * t, z + si * ww * sgn];
      v(P(t0, w0, -1), [0, t0, 0], c0, FLAME | IN); v(P(t0, w0, 1), [0, t0, 0], c0, FLAME | IN); v(P(t1, w1, 1), [0, t1, 0], c1, FLAME | IN); v(P(t0, w0, -1), [0, t0, 0], c0, FLAME | IN); v(P(t1, w1, 1), [0, t1, 0], c1, FLAME | IN); v(P(t1, w1, -1), [0, t1, 0], c1, FLAME | IN); } };
  // A squared beam from A to B, w wide and h deep; hint says which way its depth leans.
  K.beam = (A, B, w, h, col, k = 0, hint = [0, 1, 0]) => { const d = unit(sub(B, A)); let s = cross(hint, d); if (Math.hypot(...s) < .05) s = cross([1, 0, 0], d); s = unit(s); const u = cross(d, s), C = (O, i, j) => [O[0] + s[0] * i * w / 2 + u[0] * j * h / 2, O[1] + s[1] * i * w / 2 + u[1] * j * h / 2, O[2] + s[2] * i * w / 2 + u[2] * j * h / 2];
    for (const [i0, j0, i1, j1, nn] of [[-1, 1, 1, 1, u], [1, -1, -1, -1, u.map(e => -e)], [1, 1, 1, -1, s], [-1, -1, -1, 1, s.map(e => -e)]]) K.quad(C(A, i0, j0), C(A, i1, j1), C(B, i1, j1), C(B, i0, j0), col, k, nn);
    K.quad(C(A, -1, -1), C(A, 1, -1), C(A, 1, 1), C(A, -1, 1), col, k, d.map(e => -e)); K.quad(C(B, -1, -1), C(B, -1, 1), C(B, 1, 1), C(B, 1, -1), col, k, d); };
  K.count = () => p.length / 9;
  K.geometry = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('c', new THREE.BufferAttribute(new Uint8Array(c), 4, true)); g.computeBoundingSphere(); return g; };
  return K;
}

// One material for the whole cabin. The fire is a point of light that casts the shadows of up to eight boxes (table, chairs, bed); a lantern fills the door end.
export function cabinMaterial(far) {
  const V4 = (m) => Array.from({ length: m }, () => new THREE.Vector4()), V3 = (m) => Array.from({ length: m }, () => new THREE.Vector3(0, -1e4, 0));
  return far.mat(`attribute vec4 c; uniform float uTime; varying vec3 vW,vN,vC,vO; varying float vK;
    void main(){ vec3 p=position; float k=floor(c.a*255.+.5), kk=mod(k,16.); vN=mat3(modelMatrix)*normal;
      if(kk>6.5&&kk<7.5){ float w=normal.y; p.x+=sin(uTime*9.+position.y*7.+position.z*13.)*.07*w; p.z+=sin(uTime*7.3+position.y*9.+position.x*11.)*.09*w; p.y+=sin(uTime*12.+position.z*17.+position.x*9.)*.10*w*w; vN=vec3(0.,w,0.); }
      vec4 w4=modelMatrix*vec4(p,1.); vW=w4.xyz; vO=position; vC=c.rgb*c.rgb; vK=k; gl_Position=projectionMatrix*viewMatrix*w4; }`,
    `precision highp sampler2DArray; uniform sampler2DArray uT; uniform vec3 uSun,uSunD,uUp,uSide; uniform float uTime,uFl,uMoonIn; uniform vec3 uFire,uFireC,uLan,uLanC,uAmb; uniform vec4 uB0[8],uB1[8],uRoom; uniform vec3 uPane[3],uRoof; uniform float uAjar; varying vec3 vW,vN,vC,vO; varying float vK; ${far.COMMON} ${XM_HUT_DECL}
    float boxes(vec3 o, vec3 L){ vec3 d=L-o; float s=1.; for(int i=0;i<8;i++){ if(uB0[i].w<.5) continue; vec3 inv=1./(d+vec3(1e-5)), a=(uB0[i].xyz-o)*inv, b=(uB1[i].xyz-o)*inv, lo=min(a,b), hi=max(a,b); float t0=max(max(lo.x,lo.y),max(lo.z,.012)), t1=min(min(hi.x,hi.y),min(hi.z,1.)); s*=1.-smoothstep(0.,.045,t1-t0)*uB1[i].w; } return s; }
    void main(){ vec3 N=normalize(vN+vec3(0.,1e-6,0.)); if(dot(N,cameraPosition-vW)<0.) N=-N; float k=floor(vK+.5), inside=step(15.5,k), open_=uAjar*(1.-inside); k=mod(k,16.); { vec2 q=abs(vW.xz-uRoom.xy); if(q.x<uRoom.z&&q.y<uRoom.w&&vW.y<uRoof.y-q.y*uRoof.z-.05&&vW.y>uRoof.x-.1) inside=1.; } vec3 a=abs(N); vec2 uv=a.y>.7?vO.xz:(a.x>a.z?vO.zy:vO.xy); float n5=texture(uT,vec3(uv*.13,5.)).a; float sh=1., rough=1.; vec3 alb=vC;
      if(k>6.5&&k<7.5){ float y=vN.y; vec3 f=vC*(1.12+.2*sin(uTime*13.+vW.x*9.))*uFl*mix(1.,.6,y); gl_FragColor=vec4(air(f,vW),1.); ${far.OUT} return; }
      if(k>10.5){ float e=texture(uT,vec3(vO.z*1.3+vO.x*.7,vO.y*2.1+vO.x*1.7,5.)).a, cr=smoothstep(.5,.62,e)*(1.-smoothstep(.66,.8,e)), low=clamp(1.2-N.y*.9,0.,1.); vec3 f=vec3(.02,.014,.01)+vec3(1.,.3,.04)*cr*low*(.75+.35*sin(uTime*2.3+vO.z*11.+e*20.))*uFl+vec3(.25,.05,.0)*low*.25; gl_FragColor=vec4(air(f,vW),1.); ${far.OUT} return; }
      if(k>9.5){ float e=texture(uT,vec3(vO.xz*2.3+uTime*.02,5.)).a; vec3 f=vC*(.12+1.5*e*e*e)*(.8+.3*sin(uTime*2.+vO.x*7.+vO.z*5.+e*9.))*uFl; gl_FragColor=vec4(air(f,vW),1.); ${far.OUT} return; }
      if(k<.5){ vec4 t=texture(uT,vec3(uv/4.1,2.)); sh=t.b*1.75*(.72+.56*n5); }
      else if(k<3.5){ vec3 q=vO; float al=k<1.5?q.x:(k<2.5?q.y:q.z); vec2 ac=k<1.5?q.zy:(k<2.5?q.xz:q.xy); float g1=texture(uT,vec3(al*.21+ac.y*.31,(ac.x+ac.y)*2.9,5.)).a, g2=texture(uT,vec3(al*.9,(ac.x-ac.y)*9.3,5.)).a; sh=(.74+.3*g1)*(.84+.3*g2)*(.85+.3*n5); float kn=texture(uT,vec3(al*.23+ac.x*.05+.37,(ac.x+ac.y)*.71+.11,5.)).a; sh*=1.-.6*smoothstep(.8,.88,kn); }
      else if(k<4.5){ float w=texture(uT,vec3(uv*6.,5.)).a; sh=.82+.3*w; }
      else if(k<5.5){ sh=.85+.3*n5; rough=0.; }
      else if(k<6.5){ sh=.8+.3*n5; rough=.5; }
      else if(k<8.5){ sh=.78+.44*texture(uT,vec3(uv*.9,5.)).a; }
      ${XM_HUT} vec3 V=normalize(cameraPosition-vW), li, sp=vec3(0.); float up=N.y*.5+.5;
      vec3 out_=mix(uSide,uUp,up*up)*1.25+uSun*max(dot(N,uSunD),0.);
      { vec3 d=uFire-vW; float l=length(d); vec3 Ld=d/l; float sd=boxes(vW+N*.01,uFire), at=1./(1.+l*.5+l*l*.12), wrap=k>3.5&&k<4.5?.35:.12, nl=max((dot(N,Ld)+wrap)/(1.+wrap),0.);
        vec3 fire=uFireC*uFl*at*nl*sd; vec3 d2=uLan-vW; float l2=length(d2); vec3 L2=d2/l2; float nl2=max((dot(N,L2)+.25)/1.25,0.); vec3 lan=uLanC*nl2/(1.+l2*l2*.17);
        // what the lit floor and walls throw back, and a little of the night through the panes
        float under=boxes(vW+N*.01,vW+vec3(0.,2.2,0.)); vec3 amb=uAmb*(.55+.45*up)*mix(.45,1.,under)*(1.+.9*at*uFl); vec3 moon=vec3(0.); for(int i=0;i<3;i++){ vec3 dm=uPane[i]-vW; float lm=length(dm); moon+=vec3(.2,.3,.52)*uMoonIn*max(dot(N,dm/lm),0.)/(1.+lm*lm*.45); }
        vec3 in_=fire+lan+amb+moon;
        if(k>4.5&&k<6.5){ vec3 H=normalize(Ld+V); float s1=pow(max(dot(N,H),0.),k<5.5?26.:9.)*(k<5.5?2.6:.5); vec3 H2=normalize(L2+V); float s2=pow(max(dot(N,H2),0.),26.)*(k<5.5?1.1:.2); sp=(uFireC*uFl*at*sd*s1+uLanC*s2/(1.+l2*l2*.16))*alb*2.; float fr=pow(1.-max(dot(N,V),0.),3.); in_+=uAmb*fr*2.*(1.-rough); }
        if(k>8.5&&k<9.5){ in_+=(uFireC*uFl*at*.5+uLanC*.3/(1.+l2*l2*.16))*(.6+.4*n5); out_+=(uFireC*uFl*.035+uLanC*.03)*(.55+.45*n5)*vec3(1.,.82,.6); }
        in_+=out_*open_*(1.-.6*smoothstep(0.,2.2,min(uRoom.z-abs(vW.x-uRoom.x),uRoom.w-abs(vW.z-uRoom.y)))); /* a door's outer face swings into the room and still has the night on it: without this it went black the moment it moved */
        li=mix(out_,in_,inside); }
      gl_FragColor=vec4(air(alb*sh*li*3.1416*.62+sp*inside,vW),1.); ${far.OUT} }`,
    { side: THREE.DoubleSide, uniforms: { uAjar: { value: 0 }, uFl: { value: 1 }, uMoonIn: { value: .2 }, uFire: { value: new THREE.Vector3() }, uFireC: { value: new THREE.Vector3(2.5, 1.12, .4) }, uLan: { value: new THREE.Vector3() }, uLanC: { value: new THREE.Vector3(.6, .35, .135) }, uAmb: { value: new THREE.Vector3(.0115, .0098, .0095) }, uB0: { value: V4(8) }, uB1: { value: V4(8) }, uPane: { value: V3(3) }, uRoom: { value: new THREE.Vector4() }, uRoof: { value: new THREE.Vector3() } } });
}

// The fire itself: soft sheets of flame, added to the picture rather than laid over it, each a moving shape cut from the grounds' own noise. cards: [x, y, z, width, height, facing angle, seed].
export function flames(far, cards) {
  const p = [], f = []; for (const [x, y, z, w, h, a, sd] of cards) { const co = Math.cos(a) * w / 2, si = Math.sin(a) * w / 2, Q = [[x - co, y, z - si, -1, 0], [x + co, y, z + si, 1, 0], [x + co, y + h, z + si, 1, 1], [x - co, y + h, z - si, -1, 1]]; for (const i of [0, 1, 2, 0, 2, 3]) { p.push(Q[i][0], Q[i][1], Q[i][2]); f.push(Q[i][3], Q[i][4], sd); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('f', new THREE.BufferAttribute(new Float32Array(f), 3));
  const m = far.mat(`attribute vec3 f; varying vec3 vF; void main(){ vF=f; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }`,
    `precision highp sampler2DArray; uniform sampler2DArray uT; uniform float uTime,uFl; varying vec3 vF;
    void main(){ float y=vF.y, s=vF.z, t=uTime; float n1=texture(uT,vec3(vF.x*.11+s*.37,y*.16-t*.19+s*.7,5.)).a, n2=texture(uT,vec3(vF.x*.27-s*.21,y*.36-t*.43+s*1.9,5.)).a, n3=texture(uT,vec3(vF.x*.6+s,y*.8-t*.9,5.)).a;
      float x=vF.x+(n1-.5)*1.5*y+(n2-.5)*.5*y; float wd=(1.-pow(y,1.15))*(.55+.7*n1); float I=clamp(1.-abs(x)/max(wd,.02),0.,1.); I*=smoothstep(0.,.07,y)*(1.-smoothstep(.72,1.,y))*(.5+1.0*n2)*(.75+.5*n3); I=I*I*(3.-2.*I);
      vec3 c=mix(vec3(.9,.1,.0),vec3(1.,.42,.04),smoothstep(.05,.4,I)); c=mix(c,vec3(1.,.64,.2),smoothstep(.45,.85,I)); gl_FragColor=vec4(c*I*uFl*.44,1.); ${far.OUT} }`,
    { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uFl: { value: 1 } } });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; return mesh;
}
