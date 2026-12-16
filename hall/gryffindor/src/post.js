import { NOISE_LIB } from './shaders.js';
export { fsVert } from './shaders.js';
export const blurFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uDepth; uniform vec2 uVRes; uniform vec2 uNF;
float lz(vec2 u){ float z=texture(uDepth,u).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
void main(){ float z0=lz(vUv); vec4 s=vec4(0.); float w=0.; for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){ vec2 u=vUv+vec2(x,y)/uVRes; float k=exp(-abs(lz(u)-z0)/(z0*.03+.05))+.0005; s+=texture(uSrc,u)*k; w+=k; } o=s/w; }`;
export const compFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uVol,uDepth;
void main(){ vec3 c=texture(uSrc,vUv).rgb; vec4 v=texture(uVol,vUv); float l=dot(c,vec3(.33)); float z=texture(uDepth,vUv).r; float a=z>.99999?1.:mix(v.a,1.,smoothstep(.5,1.6,l)); o=vec4(min(c*a+v.rgb,vec3(40.)),1.); }`;
export const downFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uT; uniform float uFirst;
vec3 s(vec2 d){ vec3 c=texture(uSrc,vUv+d*uT).rgb; if(uFirst>.5) c=c/(1.+max(c.r,max(c.g,c.b))*.12); return c; }
void main(){ vec3 c=s(vec2(0.))*.25; c+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625; o=vec4(c,1.); }`;
export const upFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uLow; uniform vec2 uT; uniform float uMixK;
void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) c+=texture(uLow,vUv+vec2(x,y)*uT).rgb*(x==0?2.:1.)*(y==0?2.:1.); o=vec4(mix(texture(uSrc,vUv).rgb,c/16.,uMixK),1.); }`;
export const finalFrag = NOISE_LIB + `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uBloom; uniform float uExp,uBloomK,uFade,uVig,uWarmGrade; uniform vec2 uRes;
vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
void main(){ vec3 c=mix(texture(uSrc,vUv).rgb,texture(uBloom,vUv).rgb,uBloomK); vec2 q=vUv-.5; c*=mix(1.,smoothstep(1.05,.25,length(q*vec2(1.05,.95))),uVig); c=aces(c*uExp); c=pow(c,vec3(1./2.2)); float l=dot(c,vec3(.33)); c=mix(c,c*vec3(1.04,.99,.92),uWarmGrade*smoothstep(.0,.5,l)); c=mix(c,c*vec3(.92,.97,1.08),uWarmGrade*smoothstep(.25,.0,l)*.5); float g=ign(gl_FragCoord.xy+fract(uTime*7.13)*100.)-.5; c+=g*(.012+.010*(1.-l)); o=vec4(c*uFade,1.); }`;
