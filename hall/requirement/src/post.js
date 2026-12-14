import { NOISE_LIB } from './shaders.js';
export const fsVert = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }`;
export const blurFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uDepth; uniform vec2 uVRes; uniform vec2 uNF;
float lz(vec2 u){ float z=texture(uDepth,u).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
void main(){ float z0=lz(vUv); vec4 s=vec4(0.); float w=0.; for(int x=-2;x<=2;x++)for(int y=-2;y<=2;y++){ vec2 u=vUv+vec2(x,y)/uVRes; float k=exp(-abs(lz(u)-z0)/(z0*.03+.05))+.0005; s+=texture(uSrc,u)*k; w+=k; } o=s/w; }`;
export const compFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uVol,uDepth,uSkin; uniform float uSkinK;
void main(){ vec3 c=texture(uSrc,vUv).rgb; vec4 v=texture(uVol,vUv); float l=dot(c,vec3(.33)); float z=texture(uDepth,vUv).r; float a=z>.99999?1.:mix(v.a,1.,smoothstep(.5,1.6,l)); o=vec4(min(c*a+v.rgb+texture(uSkin,vUv).rgb*uSkinK,vec3(40.)),1.); }`;
// The stag's skin is only ever seen through this, so its low-polygon model cannot show.
export const skinBlur = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uT; void main(){ vec4 s=texture(uSrc,vUv)*.1964; s+=(texture(uSrc,vUv+uT*1.41)+texture(uSrc,vUv-uT*1.41))*.2969; s+=(texture(uSrc,vUv+uT*3.29)+texture(uSrc,vUv-uT*3.29))*.0945; s+=(texture(uSrc,vUv+uT*5.18)+texture(uSrc,vUv-uT*5.18))*.0104; o=s; }`;
export const downFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc; uniform vec2 uT; uniform float uFirst;
vec3 s(vec2 d){ vec3 c=texture(uSrc,vUv+d*uT).rgb; if(uFirst>.5) c=c/(1.+max(c.r,max(c.g,c.b))*.12); return c; }
void main(){ vec3 c=s(vec2(0.))*.25; c+=(s(vec2(-1.,-1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.))+s(vec2(1.,1.)))*.125; c+=(s(vec2(-2.,0.))+s(vec2(2.,0.))+s(vec2(0.,2.))+s(vec2(0.,-2.)))*.0625; o=vec4(c,1.); }`;
export const upFrag = `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uLow; uniform vec2 uT; uniform float uMixK;
void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++) c+=texture(uLow,vUv+vec2(x,y)*uT).rgb*(x==0?2.:1.)*(y==0?2.:1.); o=vec4(mix(texture(uSrc,vUv).rgb,c/16.,uMixK),1.); }`;
export const finalFrag = NOISE_LIB + `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uBloom; uniform float uExp,uBloomK,uFade,uVig; uniform vec2 uRes;
vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
void main(){ vec3 c=mix(texture(uSrc,vUv).rgb,texture(uBloom,vUv).rgb,uBloomK); vec2 q=vUv-.5; c*=mix(1.,smoothstep(1.05,.25,length(q*vec2(1.05,.95))),uVig); c=aces(c*uExp); c=pow(c,vec3(1./2.2)); float g=ign(gl_FragCoord.xy+fract(uTime*7.13)*100.)-.5; c+=g*(.012+.010*(1.-dot(c,vec3(.33)))); o=vec4(c*uFade,1.); }`;
export const fireVert = NOISE_LIB + `in vec4 aPos; out vec2 q; out float vS; uniform float uFireK; void main(){ q=position.xy; vS=aPos.w; vec4 vc=viewMatrix*vec4(aPos.xyz+vec3(0.,.32,0.),1.); vec2 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xy+vec2(0.,1e-4)); vc.xy+=vec2(up.y,-up.x)*q.x*.75+up*q.y*.85; vc.xyz*=.97; gl_Position=projectionMatrix*vc; if(uFireK<.01) gl_Position=vec4(2.,2.,2.,1.); }`;
export const fireFrag = NOISE_LIB + `in vec2 q; in float vS; out vec4 o; uniform float uFireK; void main(){ float t=uTime, y=(q.y*.85+.36)/.78; vec2 p=vec2(q.x*.75,y*.78);
  float a=texture(uNoise,vec2(p.x*.55+vS,p.y*.30-t*.42)).r-.5, b=texture(uNoise,vec2(p.x*1.3-vS,p.y*.75-t*.85)).g-.5; p.x+=(a*.34+b*.16)*smoothstep(0.,.7,y);
  float w=.155*pow(clamp(1.-y*.92,0.,1.),.75)*smoothstep(-.06,.16,y); float d=1.-abs(p.x)/max(w,.001); float body=smoothstep(0.,.55,d+b*.9*y)*step(-.06,y)*step(y,1.08); float core=smoothstep(.25,1.,d+a*.5-y*.45);
  vec3 c=mix(vec3(1.9,.42,.05),vec3(5.2,2.5,.62),core)*body*mix(1.,.45,y); float r=length(q*vec2(.75,.85)+vec2(0.,.12)); c+=vec3(1.,.42,.11)*(exp(-r*r*18.)*.26+exp(-r*5.5)*.12)*smoothstep(.75,.35,r)*(.92+.08*sin(t*9.+vS*40.)); o=vec4(c*uFireK,0.); }`;