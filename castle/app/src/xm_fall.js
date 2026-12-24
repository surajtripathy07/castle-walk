// Falling snow: flakes that keep their own places in the air of the grounds and wrap round the visitor, so walking or flying through them reads as the visitor's own speed. Two sheets of points, no textures.
import * as THREE from 'three';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; import { SNOW } from './xm_snow.js';

const LOTS = [[3600, 8, 5, .030, .62], [6500, 26, 17, .046, .95], [5200, 75, 42, .085, 1.5]]; // how many, box half width, box half height, flake size in metres, fall in m/s
export function snowfall(ctx) { const { G, far } = ctx, pts = [];
  const vs = `attribute vec4 h; uniform vec3 uBox; uniform float uT2,uSize,uFall,uPx,uDoor; varying float vA; varying vec3 vW;
    void main(){ vec3 sp=2.*uBox, q=h.xyz*sp; float f=.7+.6*h.w; q.y-=uT2*uFall*f; q.x+=uT2*.34+sin(uT2*.55*f+h.x*40.)*.32; q.z+=uT2*.20+cos(uT2*.43*f+h.z*40.)*.32;
      vec3 r=mod(q-cameraPosition,sp)-uBox; vW=cameraPosition+r; vec3 e=abs(r)/uBox; float d=length(r); vA=(1.-smoothstep(.72,1.,max(e.x,max(e.y,e.z))))*smoothstep(.25,1.1,d);
      if(vW.z<uDoor&&vW.z>-20.&&abs(vW.x)<12.&&vW.y<9.) vA=0.; gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); float s=uSize*(.55+.9*fract(h.w*7.3))*uPx/max(gl_Position.w,.2); gl_PointSize=clamp(s,1.6,26.); vA*=min(1.,s*s/2.6)*mix(1.,.45,smoothstep(8.,26.,s)); if(vA<.02) gl_Position=vec4(2.,2.,2.,1.); }`;
  const fs = `uniform vec3 uSun,uUp; uniform vec3 uWhich; uniform float uStars; varying float vA; varying vec3 vW; ${far.COMMON}
    void main(){ vec2 q=gl_PointCoord-.5; float a=(1.-smoothstep(.12,.5,length(q)))*vA; if(a<.01) discard; vec3 c=(uUp*2.6+uSun*.75)*mix(vec3(.62),vec3(2.0,2.1,2.3),uStars); float lamp=exp(-max(length((vW-vec3(0.,1.,5.))*vec3(1.,1.,.8))-3.,0.)*.22)*uStars; c+=vec3(.55,.26,.09)*lamp; gl_FragColor=vec4(air(c,vW),a*.86); ${far.OUT} }`;
  for (const [n, w, h, size, fall] of LOTS) { const g = new THREE.BufferGeometry(), a = new Float32Array(n * 4); let s = 7 + n; for (let i = 0; i < n * 4; i++) { s = (s * 16807) % 2147483647; a[i] = s / 2147483647; } g.setAttribute('h', new THREE.BufferAttribute(a, 4)); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setDrawRange(0, n);
    const m = far.mat(vs, fs, { transparent: true, depthWrite: false, uniforms: { uBox: { value: new THREE.Vector3(w, h, w) }, uT2: { value: 0 }, uSize: { value: size }, uFall: { value: fall }, uPx: { value: 800 }, uDoor: { value: G.wallZ } } }), p = new THREE.Points(g, m); p.frustumCulled = false; p.renderOrder = 6; p.name = 'xm_fall'; far.S.add(p); far.hideInMirror.push(p); pts.push([p, n]); }
  let t = 0; G.live.push((dt) => { const c = far.cam, x = c.position.x, z = c.position.z, R = G.roofs, under = !!G.inside || (R?.roofAt && R.roofAt(x, z) > c.position.y + .4 && R.stoneAt(x, z)) || SNOW.covered(x, z, c.position.y);
    t += Math.min(dt, .1) * (calm ? .3 : 1); for (const [p, n] of pts) { p.visible = !under && far.U.uSil.value < .5; p.geometry.setDrawRange(0, calm ? n >> 1 : n); const u = p.material.uniforms; u.uT2.value = t; u.uPx.value = innerHeight * far.U.uPix.value * .5 * c.projectionMatrix.elements[5]; } });
}
