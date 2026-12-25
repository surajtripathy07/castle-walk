// Fire that is not fire-coloured: purple and black in two doorways, bluebell on the plant, and the light they throw. Main thread.
import { HEAD_F, UNPACK } from './zf_glsl.js'; import { relight } from './zf_live.js';
const T3 = () => window.THREE_SHARED, v3 = (a) => new (T3().Vector3)(...a);
const veil = () => { const T = T3(); return { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, depthWrite: false }; };
export const KIND = { purple: 0, black: 1, bluebell: 2 }; const LAYERS = 4;

const fireV = `${UNPACK} uniform vec3 uAt,uEye; uniform vec2 uSpan; uniform float uDir; out vec2 vQ; flat out float vL;
void main(){ vec3 r=position.xyz*uK+uO,P; float i=float(gl_InstanceID); vL=i;
#if KIND==2
  float a=i*2.4+.5, R=.75+2.0*fract(i*.618), s=.75+.6*fract(i*.37); vec3 b=uAt+vec3(cos(a)*R,-.02,sin(a)*R*.9); vec2 d=normalize(uEye.xz-b.xz); vQ=vec2(r.x*uSpan.x,r.y*uSpan.y); P=b+vec3(d.y,0.,-d.x)*vQ.x*s+vec3(0.,vQ.y*s,0.);
#else
  vQ=vec2(r.x*uSpan.x,r.y*uSpan.y); P=uAt+vec3(vQ.x,vQ.y,uDir*(.10+.12*i));
#endif
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); }`;
const fireF = `${HEAD_F} in vec2 vQ; flat in float vL; uniform vec2 uSpan; uniform float uKindle; out vec4 o; float soft(vec2 p){ return n2(p)*.62+n2(p*2.3+7.)*.38; }
void main(){ vec2 q=vQ; float L=vL*7.3, t=uTime, y=q.y/uSpan.y, x=q.x/uSpan.x;
#if KIND==2
  float w=fbm(vec2(q.x*5.+L,q.y*3.5-t*1.9))-.5; float X=(q.x+w*.30*y)/uSpan.x; float body=1.-abs(X)*(1.05+2.4*y*y)-y*.55+(fbm(vec2(q.x*8.+L,q.y*4.-t*2.7))-.5)*1.3*y; float f=(body-.42+.25*uKindle-.25)*step(.01,uKindle)*uKindle; float d=smoothstep(0.,.22,f),c=smoothstep(.12,.46,f); vec3 col=mix(vec3(.02,.09,.70),vec3(.10,.42,1.05),d); col=mix(col,vec3(.62,.86,1.),c*(1.-y*.8)); float base=smoothstep(.0,.13,y-.16*X*X); o=vec4(col*d,d*.35)*base;
#else
  /* three sizes of rising noise, each pushed about by the one below it, so tongues lick, tear off and close again */
  const vec3 K=KIND==0?vec3(.62,1.25,2.3):vec3(.46,.95,1.9); /* rounder reads as ink in water, longer as a line on a chart */ float w1=soft(vec2(q.x*(KIND==0?1.3:1.7)+L,q.y*K.x-t*.95)); vec2 p=vec2(q.x+(w1-.5)*(.25+.55*y),q.y); float w2=fbm(vec2(p.x*(KIND==0?3.4:3.9)-L,p.y*K.y-t*1.75)); p.x+=(w2-.5)*.30; float w3=KIND==1&&vL<.5?.5:soft(vec2(p.x*7.5+L*2.,p.y*K.z-t*2.9)); float tongue=(w1-.5)*1.5+(w2-.5)*1.7+(w3-.5)*.75; float reach=mix(.05,.98,uKindle)*(KIND==0?.62+.09*vL:.44+.13*vL), foot=smoothstep(0.,.05,q.y+.03*w3-.01*vL);
  float side=smoothstep(1.02,.86,abs(x)); float f=(reach-y+tongue*(KIND==0?.28+.42*y:.22+.44*y)-.10)*side; f*=smoothstep(0.,.03,uKindle);
  float hot=clamp(1.-y*1.05+(w2-.5)*1.1,0.,1.);
#if KIND==0
  float d=smoothstep(0.,.24,f), fil=pow(1.-abs(2.*w2-1.),5.)*d, c=smoothstep(.16,.85,f+(w3-.5)*.5)*hot; vec3 col=mix(vec3(.13,.015,.42),vec3(.50,.10,.98),smoothstep(.0,.5,f)); col=mix(col,vec3(.88,.50,1.),c*.60*(.35+1.1*w2)); col+=vec3(.60,.34,.80)*fil*.55*hot; float br=(.26+.05*flick(vL))*(.45+1.1*w3); o=vec4(col*d*br*foot,d*.34*foot);
#else
  if(vL<.5){ float g=exp(-y*1.5)*(.55+.9*w2); vec3 back=vec3(.30,.12,.66)*g*1.5+vec3(.25,.05,.05)*pow(max(0.,1.-y*2.2),2.)*w1; o=vec4(back*side*mix(.35,1.,uKindle),side*.94); }
  else { float d=smoothstep(0.,.045,f), rim=smoothstep(-.012,.02,f)*(1.-smoothstep(.02,.115,f)), in_=pow(1.-abs(2.*w3-1.),9.)*d*(1.-y); vec3 e=mix(vec3(.46,.17,1.),vec3(.95,.62,1.),smoothstep(.55,.0,y)*.5); o=vec4(e*rim*(.25+.75*hot)+vec3(.12,.04,.26)*in_*.4,max(d*.95,rim*.5))*foot; }
#endif
  /* sparks, torn off the top */
  vec2 s=vec2(q.x*6.+sin(q.y*3.+L)*.5,q.y*2.6-t*(1.6+.3*vL)), id=floor(s); float a=h1(id+L); if(a>.86&&(KIND==0||vL>.5)){ vec2 e=fract(s)-vec2(.3+.4*h1(id+3.),.5); float k=smoothstep(.10,.0,length(e*vec2(1.,2.2)))*smoothstep(1.,.35,y)*uKindle; o.rgb+=(KIND==0?vec3(.95,.55,1.):vec3(.55,.30,1.))*k; }
#endif
  if(o.a+o.r+o.b<.004) discard; o.rgb+=(h1(gl_FragCoord.xy)-.5)/200.*o.a; }`;
/* half: half its width, tall: its height. In a doorway the sheets stand one behind another between the jambs. */
export function makeFire(card, kind, at, dir, half, tall, n = kind === KIND.black ? LAYERS - 1 : LAYERS) { const T = T3(), u = { uAt: { value: v3(at) }, uDir: { value: dir }, uSpan: { value: new T.Vector2(half, tall) }, uKindle: { value: 0 } }, m = relight(card, n, fireV, fireF, u, { ...veil(), defines: { KIND: kind }, order: 6 }); return { m, set(k) { u.uKindle.value = k; m.visible = k > .01; } }; }

// Light from a moving fire laid over stone that is already lit: it brightens what is there, so joints and cracks stay where they are.
const washV = `${UNPACK} out vec3 vP,vN; void main(){ vP=position.xyz*uK+uO; vN=normalize(aN.xyz); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const washF = `${HEAD_F} in vec3 vP,vN; uniform vec3 uCol[3]; uniform vec4 uHole[2]; uniform float uFloor; out vec4 o;
void main(){ for(int i=0;i<2;i++) if(uHole[i].z>0.&&abs(vP.z-uHole[i].y)<.2&&abs(vP.x-uHole[i].x)<uHole[i].z){ float hy=uHole[i].w-uHole[i].z; if(vP.y<hy||length(vec2(vP.x-uHole[i].x,vP.y-hy))<uHole[i].z) discard; }
  vec3 s=vec3(0.); for(int i=0;i<3;i++) if(uTo[i].w>0.){ vec3 d=uTo[i].xyz+vec3(.25*sin(uTime*2.3+float(i)),.3*sin(uTime*3.1),0.)-vP; float q=dot(d,d); s+=uCol[i]*uTo[i].w*flick(float(i)*5.)*(max(0.,dot(vN,d)*inversesqrt(q))*.85+.15)/(1.+q*.16); }
  vec2 u=abs(vN.y)>.5?vP.xz:vec2(vP.x+vP.z,vP.y); float dance=.80+.40*fbm(u*.55+vec2(uTime*.35,-uTime*.5)); o=vec4(s*dance*(vN.y>.5?uFloor:1.),1.); }`;
/* lights: up to three of { at, col }; holes: doorways [x, z, half width, top] whose far side must not be lit; floor: 0 where something thick lies between the fire and the paving */
export function makeWash(shell, lights, holes = [], floor = 1) { const T = T3(), u = { uFloor: { value: floor }, uCol: { value: [0, 1, 2].map(i => v3(lights[i]?.col || [0, 0, 0])) }, uHole: { value: [0, 1].map(i => new T.Vector4(...(holes[i] || [0, 0, 0, 0]))) } }, m = relight(shell, 1, washV, washF, u, { transparent: true, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, depthWrite: false, order: 5 }); return { m, set(i, k) { m.material.uniforms.uTo.value[i].set(...lights[i].at, k); m.visible = m.material.uniforms.uTo.value.some(v => v.w > .01); } }; }

// ---------- the bottles ----------
const glassV = `${UNPACK} uniform vec3 uAt; out vec3 vP,vN,vC; out vec2 vU; void main(){ vP=position.xyz*uK+uO+uAt; vN=normalize(aN.xyz); vC=aC.rgb; vU=aU/224.; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const glassF = `${HEAD_F} in vec3 vP,vN,vC; in vec2 vU; uniform vec3 uCol[3]; out vec4 o;
void main(){ vec3 V=normalize(uEye-vP),N=normalize(vN); if(dot(N,V)<0.) N=-N; vec4 D; if(vU.y>.5){ vec3 L=room(vP,N,.4,D); o=vec4(tone(vC*L*(.7+.6*n2(vP.xy*300.))),1.); return; }
  float nv=max(0.,dot(N,V)), edge=pow(1.-nv,3.), wet=smoothstep(.004,-.004,vU.x+.004*n2(vP.xz*60.)), line=smoothstep(.012,.0,abs(vU.x)); vec3 tint=pow(vC,vec3(mix(.55,1.35,wet))), R=reflect(-V,N), T=refract(-V,N,.75);
  vec3 c=tint*room(vP,T,.6,D)*(.55+.9*(1.-nv)); vec3 fl=vec3(0.),sp=vec3(0.); for(int i=0;i<3;i++) if(uTo[i].w>0.){ vec3 d=uTo[i].xyz-vP; float q=dot(d,d); vec3 l=d*inversesqrt(q); float k=uTo[i].w*flick(float(i)*3.)/(1.+q*.35); fl+=uCol[i]*k*(.25+pow(max(0.,dot(T,l)),3.)*1.6+.25*edge); sp+=uCol[i]*uTo[i].w*flick(float(i)*3.)/(1.+q*.10)*(smoothstep(.965,.992,dot(R,l))*1.2+pow(max(0.,dot(R,l)),24.)*.35); }
  c+=tint*fl*mix(.55,1.1,wet)+sp+edge*.35*room(vP,R,.8,D)+tint*line*.10*fl; c+=vec3(.05)*smoothstep(.5,.95,n2(vP.xy*vec2(40.,18.)))*edge; o=vec4(tone(c),1.); o.a=mix(.55,.88,wet)+edge*.35; o.a=min(1.,o.a); o.rgb*=mix(1.,o.a,.6); }`;
export function makeGlass(shape, at, lights) { const u = { uAt: { value: v3(at) }, uCol: { value: [0, 1, 2].map(i => v3(lights[i]?.col || [0, 0, 0])) } }, m = relight(shape, 1, glassV, glassF, u, { ...veil(), depthWrite: true, order: 4 }); return { m, set(i, k) { m.material.uniforms.uTo.value[i].set(...lights[i].at, k); } }; }

// Rebuilds what is drawn whenever the place's shapes are new, and lets go of it when they leave.
export const alive = (parts, need, make) => { let had = null, live = null; return () => { const m = parts(); if (!m?.[need]) return null; if (m !== had) { live?.dispose?.(); had = m; live = make(m); } return live; }; };
export const drop = (list) => () => list.forEach(e => { const m = e.m || e; m.geometry.dispose(); m.material.dispose(); });
