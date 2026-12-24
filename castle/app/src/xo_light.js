// The page's side of the corridors' greenery: the kit's pieces lit by the same light grid and cut by the same doorways as the stone they hang on.
import * as THREE from 'three';
import { CLIP } from './shade.js'; import { Kit, kitMaterials, toThree } from './xkit.js';
const HEAD = `${CLIP}
uniform sampler3D uA,uB; uniform vec3 uLo,uSz,uFire; uniform float uOpenAir,uXReal; uniform vec4 uWear,uDeco,uWalk;`;
// The stone's own recipe (shade.js), in the four parts the kit asks for. Where they differ the greenery would not sit in the room.
const LIGHT = `void xlight(vec3 p,vec3 n,out vec3 L,out vec3 F,out vec3 A,out vec3 M,out vec3 Mc){ vec3 q=(p+n*.10-uLo)/uSz; vec4 a=texture(uA,q), b=texture(uB,q);
 float fl=1.+.07*sin(uXTime*7.3+floor(p.x*.15)*2.+floor(p.z*.15)*5.)*sin(uXTime*3.1+floor(p.z*.15)*3.), dl=length(a.xyz)+1e-4, E=dl+a.w, held=E/(E+uWear.x), w=a.w*held, da=dl*held; L=a.xyz/dl;
 if(uXReal>.5){ float well=uWalk.z>0.?0.:1.; da*=mix(2.1,3.1,well)*.85; da/=1.+.4*da; w*=mix(1.,1.9,well); }
 vec3 base=mix(1.,uTorch,smoothstep(.02,.3,length(b.xy)+b.z))*uFire*vec3(1.,.93,1.15)*(uOpenAir>.5?.8:1.03)*fl; F=base*da;
 float s=length(b.xy)+1e-4; vec3 S=normalize(vec3(b.x,s*.35,b.y)); vec3 night=vec3(.82,.95,1.12)*SKYC*(s*max(0.,dot(n,S)*.8+.2)*.80+b.z*(.6+.4*n.y))*uWear.w+(uOpenAir>.5?0.:1.)*vec3(.060,.069,.095);
 A=base*w*(.62-uDeco.w)*mix(vec3(1.),vec3(.95,.62,.50),smoothstep(.5,.02,w))+night; M=normalize(vec3(b.x*.8,max(s,.01)*.64,b.y*.8)); Mc=MOONC*b.w*.60*uWear.w; }`;
const TONE_ = `vec3 xtone(vec3 c){ float fg=1.-exp(-distance(vP,uEye)*(uOpenAir>.5?.004:.0085)); return tone(mix(c,uOpenAir>.5?uHaze:uFire*.030*.45+SKYC*.020,fg)*1.15); }`;
const mats = (U, own) => kitMaterials(THREE, { head: HEAD, light: LIGHT, tone: TONE_, pre: 'clip(vP);', uniforms: { ...U, uWalk: { value: new THREE.Vector4() }, ...own, uXReal: { value: own.uOcc ? 1 : 0 }, uXLit: { value: .55 }, uXTime: U.uTime, uXEye: U.uEye, uXCalm: { value: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1 } } });
export function dressUp(group, kit, own, U) { const g = toThree(THREE, kit, mats(U, own)); for (const o of [...g.children]) group.add(o); }
// One small piece of each material, kept for the whole visit, so the first decorated corridor finds its programs ready.
export function warmKit(U) { const k = new Kit(1); k.put('sprig', [0, 0, 0]); k.glow([0, 0, 0]); k.shade([0, 0, 0], [0, 1, 0], [1, 0, 0], .1, .1); const v3 = () => ({ value: new THREE.Vector3(1, 1, 1) }), v4 = () => ({ value: new THREE.Vector4() }), one = () => { const t = new THREE.Data3DTexture(new Uint8Array(4), 1, 1, 1); t.needsUpdate = true; return { value: t }; };
  return [...toThree(THREE, k.done(), mats(U, { uA: one(), uB: one(), uLo: v3(), uSz: v3(), uFire: v3(), uOpenAir: { value: 0 }, uWear: v4(), uDeco: v4() })).children].filter(o => o.isMesh); }
