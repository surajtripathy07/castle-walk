import { XQ_FN, XQ_KIND } from './xq_shade.js';
import * as L from './layout.js';
const f = (v) => Number(v).toFixed(4);
// The openings in the wall, written into GLSL from the same numbers the geometry and the baker use.
const OPEN_GLSL = (() => { const lines = [`float archSd(vec2 q,float hw,float sp,float ap){ float H=ap-sp,c=(H*H-hw*hw)/(2.*hw),R0=hw+c; return q.y<sp?abs(q.x)-hw:length(vec2(abs(q.x)+c,q.y-sp))-R0; }`, `float wallSd(float a,float y){ float d=1e9,s;`];
  const da = (a) => `s=atan(sin(a-(${f(a)})),cos(a-(${f(a)})))*${f(L.R)};`;
  lines.push(da(L.FIRE.a) + `d=min(d,max(abs(s)-(${f(L.FIRE.w + .05)}),y-(${f(L.FIRE.h + .45)})));`);
  lines.push(da(L.HOLE.a) + `d=min(d,length(vec2(s,y-(${f(L.HOLE.cy)})))-${f(L.HOLE.r)});`);
  for (const d of Object.values(L.DOORS)) lines.push(da(d.a) + `d=min(d,archSd(vec2(s,y),${f(d.hw + .04)},${f(d.spring)},${f(d.apex)}));`);
  for (const w of L.WINS) lines.push(da(w.a) + `d=min(d,max(${f(w.sill)}-y,archSd(vec2(s,y),${f(w.hw)},${f(w.spring - .05)},${f(w.apex - .12)})+.02));`);
  lines.push('return d; }'); return lines.join('\n'); })();
const WINS_GLSL = `const int NW=${L.WINS.length}; const float WA[${L.WINS.length}]=float[](${L.WINS.map(w => f(w.a)).join(',')});`;

export const NOISE_LIB = /* glsl */`
uniform sampler2D uNoise; uniform float uTime;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 nz(vec2 p){ return textureLod(uNoise,p,0.); }
// Coursed blocks with uneven lengths: x distance to joint, y id, z column, w row.
vec4 masonry(vec2 p,float rowH,float wid){
  p.y+=.06*sin(p.y*3.3+.7)+.02*sin(p.y*7.9); p+=(nz(p*.11).rg-.5)*.06;
  float r=floor(p.y/rowH),a=h11(r*7.13+3.1),W=wid*(.72+.62*a),x=p.x/W+a*9.,i=floor(x);
  float lo=i+(h12(vec2(i,r))-.5)*.46,hi=i+1.+(h12(vec2(i+1.,r))-.5)*.46;
  if(x<lo){ hi=lo; i-=1.; lo=i+(h12(vec2(i,r))-.5)*.46; } else if(x>hi){ lo=hi; i+=1.; hi=i+1.+(h12(vec2(i+1.,r))-.5)*.46; }
  float fy=fract(p.y/rowH); vec2 e=vec2(min(x-lo,hi-x)*W,min(fy,1.-fy)*rowH); const float RR=.035; float d=min(min(e.x,e.y),RR-length(max(RR-e,0.)));
  return vec4(d,h12(vec2(i+31.7,r*1.7)),i,r);
}
${OPEN_GLSL}
`;

// Light: three baked volumes (fire, lamps and candles, sky through the windows), each a direction and a level per probe,
// and the moon itself, traced through the leading of whichever window it passes.
export const LIGHT_LIB = /* glsl */`
precision highp sampler3D;
uniform sampler3D uVolF,uVolL,uVolS,uVolC; uniform float uCandle; uniform float uFire,uLampK,uSkyK,uMoonK,uRain,uSnow,uXm,uFlare; uniform vec2 uSway; uniform vec3 uFireCol,uLampCol,uSkyCol,uMoonCol,uMoonDir;
const vec3 VMIN=vec3(${L.VOL.min.map(f).join(',')}), VSIZE=vec3(${L.VOL.size.map(f).join(',')});
${WINS_GLSL}
float lev(vec4 w,vec3 n){ return max(0.,w.a+2.*dot(w.xyz,n)); }
// Streaks of rain on the glass, in the pane's own (s, y) metres: x how much water, y a bright bead.
vec2 rainOn(vec2 q,float t){ if(uRain<.01) return vec2(0.); vec2 c=vec2(q.x*22.,q.y*2.6); float col=floor(c.x),r=h11(col*7.1); float y=fract(c.y*(.6+r*.5)+t*(.35+.9*r)+r*9.); float w=smoothstep(.5,.15,abs(fract(c.x)-.5-.12*sin(q.y*9.+col)))*smoothstep(.0,.22,y)*smoothstep(1.,.55,y)*step(.42,r); float bead=smoothstep(.12,.0,length(vec2((fract(c.x)-.5)*.5,(y-.86)*.9)))*step(.42,r); vec2 d=q*vec2(9.,7.)+vec2(0.,t*.05); float sp=smoothstep(.78,.92,nz(d*.08).r)*.6; return vec2(clamp(w*.8+sp,0.,1.),bead)*uRain; }
// Moonlight that reaches p: through which window, and how much the leading and the water let pass.
float moonIn(vec3 p){ vec3 d=uMoonDir; float Rg=${f(L.R + .72)}; vec2 o=p.xz,v=d.xz; float a=dot(v,v),b=dot(o,v),c=dot(o,o)-Rg*Rg; float t=(-b+sqrt(max(b*b-a*c,0.)))/a; vec3 h=p+d*t; float ang=atan(h.z,h.x),m=0.;
  for(int i=0;i<NW;i++){ float s=atan(sin(ang-WA[i]),cos(ang-WA[i]))*Rg; if(abs(s)>.9) continue; float soft=.02+t*.022; float sd=max(${f(L.WINS[0].sill)}-h.y,archSd(vec2(s,h.y),${f(L.WINS[0].ghw)},${f(L.WINS[0].spring - .05)},${f(L.WINS[0].apex - .12)})); float ein=smoothstep(soft,-soft,sd); if(ein<=0.) continue;
    // and through the inner mouth of the embrasure, or the moon would light the reveal's far face from behind
    float ti=(-b+sqrt(max(b*b-a*(dot(o,o)-${f(L.R * L.R)}),0.)))/a; vec3 hi=p+d*ti; float si=atan(sin(atan(hi.z,hi.x)-WA[i]),cos(atan(hi.z,hi.x)-WA[i]))*${f(L.R)}; ein*=smoothstep(soft,-soft,max(${f(L.WINS[0].sill)}-hi.y,archSd(vec2(si,hi.y),${f(L.WINS[0].hw)},${f(L.WINS[0].spring)},${f(L.WINS[0].apex)}))); if(ein<=0.) continue;
    float blur=.01+t*.02; vec2 q=vec2(s,h.y); vec2 g=abs(fract(vec2(q.x+q.y*.58,q.x-q.y*.58)/.21)-.5)*.21; float lead=mix(.35,1.,smoothstep(.0,.008+blur,min(g.x,g.y))); float bar=smoothstep(.012,.02+blur,abs(q.y-${f((L.WINS[0].sill + L.WINS[0].spring) / 2)})); vec2 rn=rainOn(q,uTime); m=max(m,(lead*bar*(1.-.55*rn.x)+rn.y*.8)*ein); }
  return m; }
// At Christmas the fire is built up, so its light carries to the walls furthest from it without burning out the hearth.
${L.KNEE ? '' : `float farFire(vec3 p){ return 1.+uXm*2.2*smoothstep(3.,10.,length(p.xz-vec2(${f(L.R)},0.))); }`}
void sceneLight(vec3 p,vec3 n,out vec3 diff,out vec3 ldir,out vec3 lcol,out vec3 moon){
  vec3 q=(p+n*.14-VMIN)/VSIZE; vec4 wf=texture(uVolF,q),wl=texture(uVolL,q),ws=texture(uVolS,q),wc=texture(uVolC,q);
  // The fire's light leans with its flames, so the shadows it throws sway a little.
  vec3 fd=wf.xyz+vec3(0.,uSway.x,uSway.y)*length(wf.xyz)*.35; float ef=max(0.,wf.a+2.*dot(fd,n))*uFire${L.KNEE ? '' : '*farFire(p)'};
  diff=uFireCol*ef+uLampCol*lev(wl,n)*uLampK+uSkyCol*lev(ws,n)*uSkyK+uLampCol*lev(wc,n)*uCandle; moon=vec3(0.); float nl=dot(n,uMoonDir); if(nl>0.&&uMoonK>0.) moon=uMoonCol*uMoonK*nl*moonIn(p)*.7;
  vec3 v=fd*uFire*uFireCol.r+wl.xyz*uLampK*uLampCol.r+wc.xyz*uCandle*uLampCol.r; ldir=normalize(v+n*.002); lcol=uFireCol*length(fd)*uFire*1.5+uLampCol*(length(wl.xyz)*uLampK+length(wc.xyz)*uCandle)*1.5; }
float ggx(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.04); float d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d)*nl/(4.*mix(nl*nv,1.,.25)); }
`;

// The stair between this room and a dormitory, the same in both: uStair = newel x, newel z, angle of turn 0, height of this floor above the foot.
// Its middle stretch is lit here from its own candles, not from either room's probes, so the view does not change when the page does.
const STAIR_GLSL = `uniform vec4 uStair; const float SPER=${f(L.SPIRAL.per)}, SRISE=${f(L.SPIRAL.rise)}; const int NSC=${L.STAIR.candles.length + 1}; const float SCK[${L.STAIR.candles.length + 1}]=float[](4.1,${L.STAIR.candles.map(f).join(',')});
vec3 toStair(vec3 d){ float a=3.14159-uStair.z,c=cos(a),s=sin(a); return vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z); }
vec3 fromStair(vec3 d){ float a=uStair.z-3.14159,c=cos(a),s=sin(a); return vec3(c*d.x-s*d.z,d.y,s*d.x+c*d.z); }
vec3 stairP(vec3 p){ return toStair(vec3(p.x-uStair.x,p.y+uStair.w,p.z-uStair.y)); }
// Steps climbed at a point: which turn it belongs to follows from its height above the treads; the underside of a tread belongs to the turn below.
float stairK(vec3 q,vec3 n){ float k=mod(3.14159-atan(q.z,q.x),6.2832)/SPER, y=q.y+(n.y<-.5?-.25:.06), W=6.2832/SPER; return k+W*floor((y/SRISE-k)/W); }
float stairMix(float k){ return smoothstep(3.,5.,k)${L.STAIR.down ? `*(1.-smoothstep(${f(L.STAIR.top - 4)},${f(L.STAIR.top - 1)},k))` : ''}; }
void stairLight(vec3 q,vec3 n,float k,out float e,out vec3 l){ e=0.; l=vec3(0.,.001,0.); for(int i=0;i<NSC;i++){ float g=abs(k-SCK[i])*SPER; if(g>3.6) continue; float a=3.14159-SCK[i]*SPER; vec3 c=vec3(cos(a)*${f(L.SPIRAL.r - .12)},(SCK[i]+1.)*SRISE+${f(L.STAIR.candleY + .14)},sin(a)*${f(L.SPIRAL.r - .12)}), d=c-q; float r2=dot(d,d); vec3 dn=d/sqrt(r2);
  vec2 ab=c.xz-q.xz; float t=clamp(-dot(q.xz,ab)/max(dot(ab,ab),1e-4),0.,1.), nw=length(q.xz+ab*t); float sh=mix(1.,smoothstep(${f(L.SPIRAL.newel * .55)},${f(L.SPIRAL.newel * 1.5)},nw),step(${f(L.SPIRAL.newel + .02)},length(q.xz)))*smoothstep(3.4,2.4,g); float w=sh/(r2+.06); e+=w*max(0.,dot(n,dn))*.09+.016*exp(-g*.75)*smoothstep(3.6,2.6,g); l+=dn*w*.03; } }`;
export const surfVert = /* glsl */`
out vec3 vP,vN,vL; out vec2 vUv2; out vec3 vS; flat out vec4 vI;
#ifdef USE_INSTANCING
in vec4 aI;
#endif
#ifdef STEPS
in float aStep; uniform float uSlide; out float vStep;
#endif
uniform float uTime;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vS=vec3(1.); vI=vec4(0.); vL=position;
  #ifdef USE_UV
  vUv2=uv;
  #else
  vUv2=vec2(0.);
  #endif
  #ifdef USE_INSTANCING
  vI=aI;
  #if KIND==5
  // The seat sags where people sit most.
  { float s=aI.z*.07*exp(-dot(p.xz-vec2(0.,.06),p.xz-vec2(0.,.06))*7.)*step(.34,p.y)*step(p.y,.58); p.y-=s;
    float sd=aI.y*6.283, side=sign(sin(sd*3.)); p.xyz+=normal*(sin(p.x*11.+sd)*sin(p.y*9.+sd*2.)*sin(p.z*10.+sd*3.))*.022;
    p.z-=max(0.,p.y-.5)*(.1+.25*fract(aI.y*7.))*step(p.z,-.15); p.y-=max(0.,p.x*side)*.07*fract(aI.y*13.); p.x*=1.+.05*sin(sd); }
  #endif
  p=instanceMatrix*p; vec3 c0=instanceMatrix[0].xyz,c1=instanceMatrix[1].xyz,c2=instanceMatrix[2].xyz; vS=vec3(length(c0),length(c1),length(c2)); n=mat3(instanceMatrix)*(n/(vS*vS));
  #endif
  #ifdef STEPS
  // The steps melt into one smooth chute: each top sinks or rises to the ramp through the stair, and the risers close up.
  vStep=aStep; { vec2 c=p.xz-vec2(${f(L.R + L.WT + L.SPIRAL.r - .25)},0.); float a=atan(c.y,c.x); float k=mod(3.14159-a+.3,6.2832)-.3; k+=6.2832*floor(((aStep+.5)*${f(L.SPIRAL.per)}-k)/6.2832+.5); float ramp=max(0.,k/${f(L.SPIRAL.per)})*${f(L.SPIRAL.rise)}+.06; p.y=mix(p.y,ramp-(n.y>.5?0.:.05),uSlide); }
  #endif
  p=modelMatrix*p; vP=p.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*p; }`;

// Where feet go: from the hole to the fire and the two stairs, or from a dormitory's one door to the middle of its floor.
const WALKS = (() => { const at = (a, r) => `vec2(${f(Math.cos(a) * r)},${f(Math.sin(a) * r)})`, ds = Object.values(L.DOORS), two = ds.length > 1, from = two ? at(L.HOLE.a, L.R - .9) : at(ds[0].a, L.R - .4), to = two ? [at(0, L.R - 3.2), ...ds.map(d => at(d.a, L.R - .5))] : [at(ds[0].a, -.6)];
  return `    float wr=0.; { vec2 h0=${from}; vec2 to[${to.length}]=vec2[${to.length}](${to.join(',')}); for(int w=0;w<${to.length};w++){ vec2 q=to[w]-h0; float dl=length(p-h0-q*clamp(dot(p-h0,q)/dot(q,q),0.,1.)); wr=max(wr,smoothstep(1.1,.15,dl+.5*(nz(p*.6).r-.5))); } }`; })();
export const surfFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`
in vec3 vP,vN,vL,vS; in vec2 vUv2; flat in vec4 vI; out vec4 o; uniform sampler2D uDiff,uNor,uRefl,uFloorMap,uTex,uWool,uCloth; uniform samplerCube uEnv; uniform vec2 uRes; uniform vec4 uFloorMax; uniform float uFlip,uCapture,uHour,uMin;
#ifdef STEPS
in float vStep; uniform float uSlide;
#endif
#ifdef STAIR
${STAIR_GLSL}
#endif
${XQ_FN}vec3 tri(vec3 p,vec3 n,float s,float k,out vec3 nn){ vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; p*=s; vec3 d=vec3(0.); nn=n;
  if(w.x>.02){ vec2 u=p.zy; d+=texture(uDiff,u).rgb*w.x; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(0.,t.y,t.x)*w.x*k; } if(w.y>.02){ vec2 u=p.xz; d+=texture(uDiff,u).rgb*w.y; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,0.,t.y)*w.y*k; } if(w.z>.02){ vec2 u=p.xy; d+=texture(uDiff,u).rgb*w.z; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,t.y,0.)*w.z*k; } nn=normalize(nn); return pow(d,vec3(2.2)); }
float scrib(vec2 p,float lh,float seed){ float r=floor(p.y/lh); float y=(fract(p.y/lh)-.5)*lh; float len=.45+.5*h11(r*3.1+seed); float x=p.x; float wrd=step(.30,nz(vec2(x*6.+r*.37+seed,r*.171)).b+.12*step(.2,fract(x*31.+r*.3))); float k=sin(x*330.+r*9.)*.32+sin(x*517.+r*4.)*.26+sin(x*141.+seed)*.2; float d=abs(y-k*lh*.34); return smoothstep(lh*.15,lh*.05,d)*step(x,len)*wrd; }
// Soot climbs above the fire and spreads under the beams.
float soot(vec3 p){ ${L.FIRE.w > 0 ? '' : 'return 0.;'} float a=abs(atan(p.z,p.x)); return smoothstep(.55,.0,a)*smoothstep(1.2,3.6,p.y)*.55+smoothstep(.3,.0,a)*smoothstep(1.3,1.9,p.y)*.35+smoothstep(${f(L.H - 1.0)},${f(L.CEIL)},p.y)*.35; }
void main(){
  vec3 v=normalize(cameraPosition-vP),n=normalize(vN); if((gl_FrontFacing?1.:-1.)*uFlip<0.) n=-n; vec3 gn=n;
  vec3 alb=vec3(.3),diff,ldir,lcol,moon,emi=vec3(0.),sheen=vec3(0.); float rough=.8,metal=0.,ao=1.,refl=0.; vec2 suv=gl_FragCoord.xy/uRes; float mid=nz(vP.xz*.21+vP.y*.17).r;
  #if KIND==0
    // The tower wall: coursed stone laid round the curve, opened where the windows and doors are.
    float a=atan(vP.z,vP.x); if(wallSd(a,vP.y)<0.) discard; vec2 q=vec2(a*${f(L.R)},vP.y); vec4 m=masonry(q+vec2(3.,0.),.31,.6); float id=m.y; vec2 u=q*(.48+.2*fract(id*9.))+vec2(id*17.3,id*9.1); vec3 rk=pow(texture(uDiff,u).rgb,vec3(2.2)); vec2 rn=texture(uNor,u).rg*2.-1.; float l=dot(rk,vec3(.33));
    vec3 tone=mix(vec3(.9,.9,.95),vec3(1.15,.97,.8),smoothstep(.2,.8,fract(id*3.7))); tone=mix(tone,vec3(.75,.8,.72),step(.9,fract(id*7.3))); tone=mix(tone,vec3(1.08,.92,.8),step(.93,fract(id*11.1))); alb=mix(vec3(l),rk,.42)*tone*(.62+.8*id)*1.3; alb*=.7+.55*nz(q*.06+3.).r; alb=mix(alb,alb*vec3(.8,.85,.8),smoothstep(.55,.8,nz(q*vec2(.1,.04)).g)*smoothstep(1.6,.2,vP.y)); float jt=smoothstep(.016,.003,m.x); alb*=.62+.38*smoothstep(.0,.07,m.x); alb=mix(alb,vec3(.10,.085,.07)*(.6+l*4.),jt*.82); ao=mix(1.,.45,jt);
    vec3 T=normalize(vec3(-sin(a),0.,cos(a))),B=vec3(0.,1.,0.); vec2 tilt=(vec2(h11(id*13.1),h11(id*7.7))-.5)*.16; n=normalize(gn+T*(rn.x*.5+tilt.x)+B*(rn.y*.5+tilt.y)); alb*=1.-.8*soot(vP); alb*=mix(.55,1.,smoothstep(.0,.6,vP.y)); rough=.86;
  #elif KIND==1
    vec3 nn;
    #ifdef STAIR
    vec3 sp=stairP(vP); vec3 rd=tri(sp,toStair(gn),.6,.5,nn); n=fromStair(nn); mid=nz(sp.xz*.21+sp.y*.17).r; float l=dot(rd,vec3(.33)); alb=mix(vec3(l),rd,.38)*vec3(1.04,.98,.9)*1.15*(.85+.3*mid); rough=.8;
    #else
    vec3 rd=tri(vP,gn,.6,.5,nn); n=nn; float l=dot(rd,vec3(.33)); alb=mix(vec3(l),rd,.38)*vec3(1.04,.98,.9)*1.15*(.85+.3*mid); alb*=1.-.8*soot(vP); rough=.8;
    #endif
    #ifdef SOOT
    alb=vec3(.012,.011,.01)*(.5+l*2.)*(.6+.8*nz(vP.zy*1.7).r); ao=.18; if(gn.y>.5&&vP.y<.06){ float ash=nz(vP.xz*6.).r; alb=mix(vec3(.075,.07,.065),vec3(.025),smoothstep(.4,.8,ash)); ao=.5; float sp=smoothstep(.7,.9,nz(vP.xz*23.+uTime*.05).g)*smoothstep(.9,.2,abs(vP.z)); emi+=vec3(1.6,.4,.05)*sp*uFire*(.6+.4*sin(uTime*2.+vP.x*40.)); } float hot=smoothstep(.9,.2,vP.y)*smoothstep(.8,.0,abs(vP.z)); emi=vec3(1.,.22,.035)*hot*hot*.16*uFire*(.6+.4*nz(vP.zy*3.+uTime*.2).r);
    #endif
    #ifdef HEARTH
    alb*=mix(1.,.45,smoothstep(.9,.0,abs(vP.z))*smoothstep(${f(L.R - L.FIRE.breastD - .9)},${f(L.R - L.FIRE.breastD)},vP.x)); rough=.62;
    #endif
  #elif KIND==2
    vec3 lp=vL+vI.x*3.7; vec2 u=abs(gn.x)>.6?lp.zy:(abs(gn.y)>.6?lp.zx:lp.xy); u=u*vec2(1.1,.6)+vec2(.2,.1); alb=pow(texture(uDiff,u).rgb,vec3(2.2)); vec2 t=texture(uNor,u).rg*2.-1.; float l=dot(alb,vec3(.33)); alb=mix(vec3(l),alb,${L.KNEE ? '.15' : '.8'})*TINT*(.72+.6*nz(u*.7).r)${L.KNEE ? '*pow(.12/max(l,.02),.75)' : ''}; n=normalize(gn+vec3(t.x,t.y,t.x)*.2); rough=.42+.25*nz(u*2.).g; refl=.35;
    #ifdef BEAM
    alb*=1.-.6*soot(vP); rough=.7; refl=.1;
    #endif
  #elif KIND==3
    float tn=nz(vP.xy*1.9+vP.z*1.3).r;
    #ifdef BRASS
    alb=mix(vec3(1.,.74,.38),vec3(.42,.28,.12),smoothstep(.45,.85,tn)*.8)*(.6+.35*tn); metal=1.; rough=.28+.2*tn; refl=1.;
    #elif defined(SILVER)
    alb=mix(vec3(.82,.8,.76),vec3(.3,.29,.27),smoothstep(.5,.9,tn)*.7); metal=1.; rough=.22+.15*tn; refl=1.;
    #else
    alb=vec3(.05,.047,.045)*(.6+.8*tn); metal=.6; rough=.55; refl=.4; ao=mix(1.,.3,smoothstep(${f(L.R - L.FIRE.breastD - .1)},${f(L.R - L.FIRE.breastD + .2)},vP.x)*step(abs(vP.z),${f(L.FIRE.w)}));
    #endif
  #elif KIND==4
    // Wide oak boards, worn pale where feet go, darker at the wall; the rugs are woven into the same pass.
    vec2 p=vP.xz; vec2 bu=vec2(p.x*.38,p.y*.38); float row=floor(p.y/.26); bu.x+=h11(row)*7.; vec3 bd=pow(texture(uDiff,bu.yx).rgb,vec3(2.2)); { float tl=dot(bd,vec3(.33)); bd=mix(bd,vec3(tl),.25)*pow(.16/max(tl,.02),${L.KNEE ? '.98' : '.65'}); } vec2 t=texture(uNor,bu.yx).rg*2.-1.; float l=dot(bd,vec3(.33)); float r0=length(p);
    alb=mix(vec3(l),bd,.7)*vec3(1.05,.86,.66)*${L.KNEE ? '1.25' : '1.5'}*(.88+.24*nz(p*vec2(.13,.9)).r); 
    // Joints are drawn at least a pixel wide and fade by how much they were widened, or a phone loses them.
    float fw=fwidth(p.y)*.7, jd=(.5-abs(fract(p.y/.26)-.5))*.26, jw=max(.004,fw), gap=smoothstep(jw,jw*.4,jd)*min(1.,.009/jw+.3);
    float bl=2.1+h11(row+9.)*1.1, ex=p.x/bl+h11(row+4.)*5., bi=floor(ex), ed0=(.5-abs(fract(ex)-.5))*bl, ew=max(.003,fwidth(p.x)*.7), endj=smoothstep(ew,ew*.4,ed0)*min(1.,.007/ew+.2);
    float bt=h12(vec2(row,bi)); alb*=.8+.3*bt; alb=mix(vec3(dot(alb,vec3(.33))),alb,.62); float grime=nz(p*.45+2.).r*.6+nz(p*1.9).g*.4, scr=smoothstep(.72,.8,nz(vec2(p.x*.7+p.y*.2,p.y*9.)).r); alb*=mix(.8,1.06,smoothstep(.2,.75,grime)); alb=mix(alb,alb*1.5,scr*.5);
    float nail=smoothstep(.007,.004,length(vec2(ed0-.05,abs(jd-.06))))*smoothstep(.004,.001,fw); alb*=1.-.8*max(max(gap,endj),nail);
    // Worn pale where the House walks: from the hole to the fire, and from the hole to the two stairs.
${WALKS}
    alb=mix(alb,vec3(dot(alb,vec3(.33)))*vec3(2.,1.75,1.4),wr*.85*(.5+.5*nz(p*vec2(.5,2.6)).r)*(1.-gap)); float lane=smoothstep(${f(L.R - .3)},${f(L.R - 2.)},r0); alb*=mix(.8,1.,lane); rough=.52+.08*bt-.06*wr; n=normalize(vec3(t.y,${L.KNEE ? '12.' : '5.5556'},t.x)); refl=${L.KNEE ? '.5' : '.9'}*(1.-max(gap,endj));
    for(int i=0;i<${L.RUGS.length};i++){ vec4 rg=i==0?vec4(${L.RUGS[0].slice(0, 4).map(f).join(',')}):i==1?vec4(${L.RUGS[1].slice(0, 4).map(f).join(',')}):vec4(${(L.RUGS[2] || L.RUGS[0]).slice(0, 4).map(f).join(',')}); float ry=i==0?${f(L.RUGS[0][4])}:i==1?${f(L.RUGS[1][4])}:${f((L.RUGS[2] || L.RUGS[0])[4])}; vec2 c=p-rg.xy; c=vec2(cos(ry)*c.x+sin(ry)*c.y,-sin(ry)*c.x+cos(ry)*c.y)/rg.zw; vec2 aa=abs(c); float ed=max(aa.x,aa.y); if(i==1) ed=length(c); if(ed>1.) continue;
      float th=nz(p*vec2(5.,9.)).r, worn=smoothstep(.5,.85,nz(p*.25+float(i)).g*.6+nz(p*1.3).r*.4); vec3 rgc; vec2 knot=fract(p*vec2(140.,110.)); float kd=smoothstep(.004,.0015,fwidth(p.x));
      if(i==0){ // the hearthrug: once crimson and gold, singed and threadbare (B5 c14), a hole Ron fiddles with (B5 c17)
        float band=step(.84,ed)*step(ed,.92); float diam=smoothstep(.06,.0,abs(abs(c.x*1.4)+abs(c.y*.9)-.55)); rgc=mix(vec3(.34,.05,.038),vec3(.50,.34,.12),max(band,diam*.75)); rgc=mix(rgc,vec3(.24,.17,.11),worn*.7); float bare=smoothstep(.46,.66,nz(p*.9+5.).r*.55+nz(p*vec2(3.,6.)).g*.45)*(1.-.5*band); rgc=mix(rgc,vec3(.27,.20,.13)*(.6+.8*th),bare*.8); float singe=smoothstep(.62,.84,nz(p*1.6+3.).r)*smoothstep(.2,-.6,c.x)*0.+smoothstep(.55,.95,nz(p*2.3+.7).g)*smoothstep(-.3,.9,c.x); rgc*=1.-.85*singe; rgc=mix(rgc,vec3(.09,.07,.05),smoothstep(.35,.75,nz(p*4.).r)*.5); float hole=smoothstep(.1,.08,length((c-vec2(.25,-.38))*vec2(1.,1.4))+.03*nz(p*8.).r); if(hole>.5) continue; rgc*=1.-.6*smoothstep(.1,.06,length((c-vec2(.25,-.38))*vec2(1.,1.4)));
      } else if(i==1){ // a rag rug: uneven bands of old cloth
        float bi=floor(c.y*5.+nz(p*1.5).r*.8); vec3 bc=vec3(h11(bi*3.1),h11(bi*5.7),h11(bi*9.3)); rgc=mix(vec3(.16,.07,.05),vec3(.12+.2*bc.x,.07+.1*bc.y,.05+.07*bc.z),.8)*mix(1.,.65,worn)*(.85+.3*step(.5,fract(c.x*40.+bi))); }
      else { vec2 g=fract(c*vec2(9.,7.)+vec2(.5*step(.5,fract(c.y*3.5)),0.))-.5; float med=smoothstep(.55,.45,length(c*vec2(1.,1.3)))*.5*(.7+.3*smoothstep(.2,.5,abs(fract(atan(c.y,c.x)*2.546)-.5)))+smoothstep(.06,.02,abs(ed-.78))*.6; float bord=step(.86,ed); rgc=mix(vec3(.17,.05,.045),vec3(.08,.07,.12),bord*.6); rgc=mix(rgc,vec3(.42,.30,.14)*(.6+.6*h12(floor(c*vec2(6.,4.5)))),med*.5*(1.-bord)*(.4+.6*h12(floor(c*vec2(6.,4.5))+3.))); rgc=mix(rgc,vec3(.22,.17,.12),worn*.25); }
      float pile=mix(1.,.72+.56*(1.-length(knot-.5)*1.3),kd); alb=rgc*(.72+.5*th)*pile*1.2; rough=.95; refl=0.; n=normalize(vec3((nz(p*1.3).r-.5)*.25+(knot.x-.5)*.3*kd,1.,(nz(p*1.3+.5).g-.5)*.25+(knot.y-.5)*.3*kd)); ao*=mix(1.,.82,smoothstep(.93,1.,ed)); break; }
    ao*=1.-.35*smoothstep(${f(L.R - .45)},${f(L.R)},r0);
  #elif KIND==5
    // Squashy chairs: faded velvet or cracked leather, worn bald on the arms and the seat's front edge.
    int ti=int(vI.x+.5); vec3 P6[6]=vec3[6](vec3(.23,.055,.045),vec3(.16,.055,.04),vec3(.30,.21,.085),vec3(.13,.10,.06),vec3(.15,.065,.07),vec3(.18,.10,.055)); vec3 b=P6[ti%6]; bool lea=ti==1||ti==5; vec2 u=(abs(gn.y)>.6?vL.xz:abs(gn.x)>.6?vL.zy:vL.xy)*(lea?1.3:1.9)+vI.y*5.; vec4 cn=texture(uCloth,u); vec2 t=(lea?cn.ba:cn.rg)*2.-1.;
    vec3 T=normalize(cross(gn,vec3(0.,1.,.01))),B=cross(T,gn); vec2 cr=vec2(nz(vL.xy*2.3+vI.y).r,nz(vL.zy*2.3+vI.y).g)-.5; n=normalize(gn+(T*(t.x+cr.x*.9)+B*(t.y+cr.y*.9))*(lea?.6:.75)); ao*=.8+.2*smoothstep(-.3,.3,cr.x+cr.y); float rub=smoothstep(.5,.66,vL.y)*smoothstep(.25,.4,abs(vL.x))+smoothstep(.36,.46,vL.z)*smoothstep(.36,.47,vL.y)*step(abs(vL.x),.33); rub*=.6+.6*nz(vL.xz*3.+vI.y).r;
    float fd=smoothstep(.45,.8,nz(vL.xy*1.3+vI.y*3.).r); alb=b*(.85+.3*mid)*mix(1.,1.35,fd*.5);
    float pk=fract(vI.y*5.3); if(!lea&&pk<.3){ alb*=.8+.35*step(.5,fract(vL.x*7.+.25)); } else if(!lea&&pk<.6){ vec2 dq=fract(vec2(vL.x*4.,vL.y*3.+vL.z*3.))-.5; float dm=smoothstep(.22,.12,abs(abs(dq.x)+abs(dq.y)*1.4-.3+.08*nz(vL.xy*9.).r)); alb=mix(alb,alb*1.5+vec3(.03,.02,.0),dm*.6); }
    if(vL.z<-.22&&vL.y>.45&&vL.y<.85&&abs(vL.x)<.36){ vec2 bq=vec2(vL.x/.12,vL.y/.11+.5*step(.5,fract(vL.x/.24+.25))); vec2 bf=fract(bq)-.5; float bt=smoothstep(.16,.05,length(bf)); alb*=1.-.45*bt; ao*=1.-.3*smoothstep(.35,.0,length(bf)); } if(lea){ alb=mix(alb,alb*1.9+vec3(.03,.02,.01),rub*.6); float cr=smoothstep(.012,.0,abs(nz(u*.4).r-.5))*.3; alb*=1.-cr; rough=mix(.42,.6,rub); refl=.25; } else { alb=mix(alb,b*.55+vec3(.05,.035,.025),rub*.7); float fz=pow(1.-max(dot(n,v),0.),2.2); sheen=(b*1.2+.02)*(.06+fz*.8)*(1.-rub*.6); rough=.9; }
    // a darned patch on some of them, stuffing at the seam of a few (B5 c13)
    if(fract(vI.y*7.3)>.6){ vec2 pc=vL.xy-vec2(.22,.5); float pt=step(max(abs(pc.x),abs(pc.y)),.07); alb=mix(alb,vec3(.13,.08,.05),pt*.8*step(.0,vL.z)); }
    ao=mix(.45,1.,smoothstep(.05,.3,vL.y));
  #elif KIND==6
    // books: cloth and leather spines in old colours
    float s=vI.x; vec3 pal[6]=vec3[6](vec3(.22,.04,.03),vec3(.06,.08,.04),vec3(.04,.05,.10),vec3(.28,.17,.08),vec3(.09,.04,.06),vec3(.25,.22,.17)); alb=pal[int(s*5.99)]*(.7+.6*fract(s*13.)); float pages=step(abs(vL.x),.47)*step(abs(vL.z),.47)*step(.06,vL.y)*step(vL.y,.94)*step(.5,abs(gn.x)+abs(gn.z))*step(.46,max(abs(vL.x),abs(vL.z))); alb=mix(alb,vec3(.6,.52,.38),pages); rough=.75;
  #elif KIND==7
    vec2 q=vUv2;
    #ifdef CORK
    alb=vec3(.36,.24,.13)*(.6+.8*nz(q*vec2(9.,6.)).r)*(.8+.4*h12(floor(q*vec2(300.,200.)))); rough=.95;
    #elif defined(CLOCK)
    vec2 cq=q-.5; float r=length(cq),an=atan(cq.x,cq.y); alb=vec3(.62,.54,.40)*(.8+.3*nz(q*2.).r); float tick=step(.40,r)*step(r,.46)*smoothstep(.06,.02,abs(fract(an/6.2832*12.+.5)-.5)); float tk2=step(.43,r)*step(r,.46)*smoothstep(.12,.05,abs(fract(an/6.2832*60.+.5)-.5)); alb=mix(alb,vec3(.03,.02,.015),max(tick,tk2*.5)); alb*=1.-.35*smoothstep(.3,.5,r); rough=.55;
    #else
    vec4 tx=texture(uTex,q); alb=pow(tx.rgb,vec3(2.2)); rough=.92; if(tx.a<.5) discard;
    #endif
  #elif KIND==8
    // knitted wool: scarves in scarlet and gold, hats in odd colours
    vec2 u=vUv2; float s=vI.x; vec2 t=texture(uWool,u*vec2(6.,2.)+s).rg*2.-1.; n=normalize(gn+vec3(t.x,t.y,t.x)*.5);
    #ifdef SCARF
    float st=step(.5,fract(u.x*7.)); alb=mix(vec3(.42,.035,.03),vec3(.62,.42,.08),st); if(u.x<.04||u.x>.96) alb*=.7;
    #else
    vec3 pal[5]=vec3[5](vec3(.45,.06,.05),vec3(.1,.22,.1),vec3(.55,.40,.12),vec3(.12,.12,.3),vec3(.4,.3,.25)); alb=pal[int(s*4.99)]*(.8+.4*step(.5,fract(vL.y*16.)));
    #endif
    float fz=pow(1.-max(dot(n,v),0.),2.); sheen=alb*(.2+fz*.8); rough=.95;
  #elif KIND==9
    #ifdef CONE
    // Roof boards run from the eaves up to the apex, so they narrow as the cone does.
    float bx=atan(vP.z,vP.x)*${f(L.R)}/.24, bi=floor(bx); vec2 u=vec2(fract(bx)*.13+h11(bi)*3.,length(vP.xz)*.5); alb=pow(texture(uDiff,u).rgb,vec3(2.2)); alb=mix(vec3(dot(alb,vec3(.33))),alb,.3)*vec3(.74,.60,.45)*1.5*(.7+.6*h11(bi*3.7)); rough=.8; float gp=smoothstep(.06,.0,min(fract(bx),1.-fract(bx))*.24*length(vP.xz)/${f(L.R)}); alb*=1.-.75*gp;
    #else
    vec2 u=vP.xz*vec2(.55,.18); u.x+=h11(floor(vP.x/.24))*3.; alb=pow(texture(uDiff,u).rgb,vec3(2.2))*vec3(.62,.48,.36)*.7; alb*=1.-.7*soot(vP); rough=.8; float gp=smoothstep(.01,.0,abs(fract(vP.x/.24)-.5)-.48); alb*=1.-.7*gp;
    alb*=3.2;
    #endif
  #elif KIND==11
    // The tapestry (B6 c9): a field of small flowers and leaves round a tree, woven in faded reds and greens.
    vec2 q=vUv2; vec2 th=vec2(520.,300.); vec2 cell=floor(q*th); float far=smoothstep(.0008,.003,fwidth(q.x)); vec2 cq=(cell+.5)/th; vec2 p=mix(cq,q,far);
    // far off the small flowers average out into the field's colour instead of shimmering
    float fine=1.-smoothstep(.003,.012,fwidth(q.x))*.7; vec3 col=vec3(.045,.075,.07)*(.8+.4*nz(p*3.).r);
    for(int k=0;k<2;k++){ vec2 g=p*vec2(30.,17.)+float(k)*.53+7.; vec2 gi=floor(g),gf=fract(g)-.5; float r=h12(gi+31.+float(k)); vec2 o2=(vec2(h12(gi+5.),h12(gi+8.))-.5)*.4; float d=length(gf-o2); float petal=smoothstep(.2,.12,d*(1.+.35*cos(atan(gf.y-o2.y,gf.x-o2.x)*(4.+floor(r*3.))))); float eye=smoothstep(.07,.03,d); float leaf=smoothstep(.07,.0,abs(gf.x-o2.x+.15*(gf.y-o2.y)))*step(gf.y,o2.y-.1)*step(o2.y-.45,gf.y); vec3 fc=r<.25?vec3(.42,.10,.07):r<.5?vec3(.52,.42,.22):r<.75?vec3(.36,.30,.40):vec3(.50,.47,.40); col=mix(col,vec3(.10,.16,.08),leaf*.8*fine); col=mix(col,fc*(.8+.4*h12(gi+2.)),petal*step(.3,r)*fine); col=mix(col,vec3(.55,.42,.15),eye*step(.3,r)*fine); }
    col=mix(col,vec3(.21,.13,.09),(1.-fine)*.55);
    { vec2 lq=vec2(p.x+p.y*.55,p.x-p.y*.55)*4.; vec2 lf=abs(fract(lq)-.5); float lat=smoothstep(.035,.015,min(lf.x,lf.y)); col=mix(col,vec3(.30,.24,.10),lat*.85); vec2 nd=abs(fract(lq+.5)-.5); col=mix(col,vec3(.40,.08,.06),smoothstep(.1,.06,length(nd))*.9); }
    // a border of a winding vine with leaves
    float bw=.075, ed2=min(min(q.x,1.-q.x),min(q.y,1.-q.y)); if(ed2<bw){ float along=(q.x<bw||q.x>1.-bw)?q.y*1.8:q.x; float vine=smoothstep(.006,.002,abs(ed2-bw*.5-sin(along*60.)*bw*.25)); col=mix(vec3(.20,.05,.04),vec3(.13,.03,.03),smoothstep(.0,.004,abs(ed2-bw)-.004)); col=mix(col,vec3(.10,.16,.07),vine); col=mix(col,vec3(.5,.38,.16),smoothstep(.004,.0,abs(ed2-bw)-.001)+smoothstep(.004,.0,abs(ed2-.006))); }
    col=mix(col,vec3(.17,.15,.11)*(dot(col,vec3(.33))*2.+.25),smoothstep(.5,.85,nz(q*vec2(1.3,.5)).r)*.4);
    // it hangs in shallow folds
    float fold=sin(q.x*31.+sin(q.x*7.)*1.5); n=normalize(gn+cross(gn,vec3(0.,1.,0.))*fold*.18); col*=.9+.1*fold;
    vec2 f=fract(q*th); float rb=sin(f.y*3.14159)*.9; alb=col*1.3*mix(1.,.6+.5*rb,(1.-far)*.8+.2)*(.85+.3*h12(cell)); n=normalize(n+cross(gn,vec3(0.,1.,0.))*(f.x-.5)*.3*(1.-far)); rough=.95; sheen=alb*.2;
  #elif KIND==14
    // Velvet bed hangings: uv.x counts folds across the cloth (crest at sin>0), uv.y runs down from the rail.
    vec2 u=vUv2; float fold=sin(u.x*6.2832); vec2 t=texture(uCloth,vec2(u.x*.37,u.y*2.1)+vI.y).rg*2.-1.; vec3 T=normalize(cross(gn,vec3(0.,1.,.01))),B=cross(T,gn); n=normalize(gn+(T*t.x+B*t.y)*.3);
    alb=TINT*(.65+.6*nz(vec2(u.x*.11,u.y*.5)+vI.y).r)*(.9+.2*fold); ao*=.42+.58*(.5+.5*fold); float fz=pow(1.-max(dot(n,v),0.),2.2); sheen=(TINT*1.1+.006)*(.05+fz*.9)*(.5+.5*(.5+.5*fold)); rough=.92;
    #ifdef MATT
    sheen*=.35; ao=mix(ao,1.,.25); alb*=.92+.16*nz(u*vec2(.5,3.)+vI.y).g;
    #endif
    #ifdef QUILT
    // The coverlet: wool in two reds, woven in a faded check, quilted in squares.
    vec2 cq=u*vec2(1.,1.); vec2 ck=abs(fract(cq/.34)-.5); float bandx=smoothstep(.30,.33,ck.x)*.5+smoothstep(.30,.33,ck.y)*.5; vec2 wt=texture(uWool,cq*5.).rg*2.-1.; vec2 sd=abs(fract(cq/.17)-.5)*.17; float st=smoothstep(.0,.03,min(.085-sd.x,.085-sd.y)); n=normalize(gn+vec3(wt.x,0.,wt.y)*.5+vec3((fract(cq/.17).x-.5)*.35*(1.-st),0.,(fract(cq/.17).y-.5)*.35*(1.-st))); alb=mix(TINT,vec3(.055,.03,.025),bandx*.8)*(.75+.5*nz(cq*.6).r)*(.8+.2*st); ao=.7+.3*st; sheen=alb*.12; rough=.95;
    #ifdef PATCH
    // A patchwork of old dress cotton and wool instead.
    { vec2 id=floor(cq/.17); float k=h12(id+vec2(3.,7.)),k2=h12(id+vec2(11.,2.)); vec3 pc[5]=vec3[5](vec3(.30,.25,.17),vec3(.24,.13,.035),vec3(.17,.035,.035),vec3(.075,.095,.085),vec3(.22,.12,.095)); vec2 w=fract(cq/.17); float pr=k2<.35?step(.5,fract(w.x*5.)):k2<.6?smoothstep(.2,.12,length(fract(w*4.)-.5)):0.; alb=pc[int(k*4.99)]*mix(1.,.62,pr)*(.8+.4*nz(cq*.6).r)*(.72+.28*st); sheen=alb*.1; }
    #endif
    #endif
  #elif KIND==12
    // Charred logs: black bark split into glowing cracks that breathe with the fire.
    vec2 u=vec2(atan(vL.z-vP.z*0.,vL.y)*.3,vP.z*2.+vP.y)+vI.x; float cr=nz(vP.yz*4.+vP.x*2.).r,cr2=nz(vP.zy*11.+vP.x*5.+3.).g; float crack=smoothstep(.04,.0,abs(cr-.5))+.6*smoothstep(.03,.0,abs(cr2-.5)); alb=vec3(.012,.01,.009)*(.6+.8*nz(vP.zy*7.).r); float under=smoothstep(.55,.25,vP.y)*(.4+.6*smoothstep(-.2,.6,-gn.y+.3)); float pulse=.65+.35*sin(uTime*1.7+vP.z*9.+cr*20.)*sin(uTime*.9+vP.y*7.); emi=vec3(1.8,.42,.06)*crack*(under*1.1+.35)*pulse*uFire*(.6+uFlare); emi+=vec3(.5,.12,.02)*under*smoothstep(.3,.7,cr2)*.25*uFire; rough=.9; ao=.12;
${XQ_KIND.replace(/^\n|\n$/g, '')}
  #elif KIND==13
    // The bed of embers: cells of coal, each with its own slow glow.
    vec2 eq=vec2(vP.z+vP.y*.7,vP.x+vP.y*1.3); float lump=nz(eq*3.1).r*.6+nz(eq*7.3+vec2(vP.y*4.)).g*.4; float r=nz(eq*1.7+3.).r; float glow=smoothstep(.36,.62,lump)*(.55+.45*sin(uTime*(.5+r)+r*30.+lump*9.)); alb=vec3(.02); emi=mix(vec3(.6,.08,.01),vec3(2.4,.8,.15),glow*r)*glow*(1.-smoothstep(.45,.75,abs(vP.z)/.7))*uFire*2.2*(.7+uFlare*.6); rough=.95;
  #endif
  #ifdef WAX
    alb=vec3(.70,.60,.42); rough=.45; { float top=vL.y/.11; emi=vec3(1.5,.62,.17)*smoothstep(.75,1.,top)*.35*uCandle; }
  #endif
  #ifdef GLOW
    alb=vec3(0.); emi=vec3(2.2,1.1,.4)*.3;
  #endif
  #ifdef LAMPGLASS
    alb=vec3(.02); rough=.05; emi=vec3(2.2,1.1,.4)*uLampK*(.3+.7*exp(-pow((vL.y-.34)/.06,2.)))+vec3(.03,.025,.02);
  #endif
  #ifdef SIMPLE
    alb=SIMPLE; rough=SROUGH; metal=0.; refl=0.;
  #endif
  #ifdef CHESSB
    { vec2 sq=floor(vL.xz/.05); float on=step(abs(vL.x),.2)*step(abs(vL.z),.2)*step(.02,vL.y); alb=mix(alb,mod(sq.x+sq.y,2.)<.5?vec3(.42,.33,.2):vec3(.06,.035,.02),on); rough=mix(rough,.35,on); }
  #endif
  sceneLight(vP,n,diff,ldir,lcol,moon);
  ${L.KNEE ? `{ float kn=1./(1.+dot(diff,vec3(.33))*${f(L.KNEE)}); diff*=kn; lcol/=1.+dot(lcol,vec3(.33))*${f(L.KNEE * 2)}; }` : ''}
  #ifdef STAIR
  { vec3 sq=stairP(vP),sn=toStair(n),sl; float sk=stairK(sq,toStair(gn)),sm=stairMix(sk),se; stairLight(sq,sn,sk,se,sl); const vec3 SC=vec3(5.5,3.08,1.32); diff=mix(diff,SC*se,sm); lcol=mix(lcol,SC*length(sl)*.8,sm); ldir=normalize(mix(ldir,fromStair(sl)+n*.002,sm)); moon*=1.-sm; }
  #endif
  #ifdef SOOT
  // the baked probes here sit almost in the flames; the firebox's own faces mostly see them edge-on or from behind the logs
  diff*=.07; lcol*=.1;
  #endif
  #if KIND==4
  { vec2 fu=vP.xz/${f(2 * L.FLOORMAP.r)}+.5; vec4 fm=texture(uFloorMap,fu); fm=fm*fm*uFloorMax; diff=uFireCol*fm.r*uFire*${L.KNEE ? '1.' : '1.7*farFire(vP)'}*(1.+.15*dot(uSway,vec2(1.)))+uLampCol*fm.g*uLampK+uSkyCol*fm.b*uSkyK+uLampCol*fm.a*uCandle; ${L.KNEE ? `diff/=1.+dot(diff,vec3(.33))*${f(L.KNEE)};` : ''} }
  #endif
  #ifdef STEPS
  diff*=1.+uSlide*.25;
  #endif
  // Light directions come from probes a third of a metre apart; on wide boards a strong highlight draws them as curved streaks.
  #if KIND==4
  const float SPEC=1.;
  #else
  float SPEC=rough<.6?10.:2.5;
  #endif
  vec3 f0=mix(vec3(.04),alb,metal); float nv=max(dot(n,v),0.); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 c=alb*(1.-metal)*(diff*ao+moon*ao); c+=(lcol*ggx(n,v,ldir,max(rough,.18))*SPEC*ao+moon*6.*ggx(n,v,uMoonDir,max(rough,.2)))*f0; c+=sheen*(diff*ao*.9+lcol*pow(max(dot(n,normalize(ldir+v)),0.),8.)*1.4+moon*.5);
  #if KIND==4
  if(uCapture<.5&&refl>0.){ float dist=length(cameraPosition-vP); vec2 off=n.xz*clamp(4./dist,.15,1.); float lod=rough*8.*clamp(6./dist,.35,1.),sp=rough*.04*clamp(8./dist,.3,1.2); vec2 ru=suv+vec2(dot(off,vec2(viewMatrix[0][0],viewMatrix[2][0])),-dot(off,vec2(-viewMatrix[0][2],-viewMatrix[2][2])))*.2; vec3 r=vec3(0.); float j=ign(gl_FragCoord.xy)-.5; for(int i=0;i<4;i++){ float k=(float(i)-1.5+j)*.5; r+=textureLod(uRefl,ru+vec2(k*sp*.22,k*sp*1.6),lod).rgb; } r/=4.; float fr=.04+.6*pow(1.-nv,4.); c+=r*fr*(1.-rough*.8)*refl; }
  #else
  if(uCapture<.5&&refl>0.){ vec3 rr=reflect(-v,n); c+=textureLod(uEnv,rr,rough*6.).rgb*F*ao*refl; }
  #endif
  o=vec4(c+emi,1.); }`;

// The view through the glass: a night of rain, clear moon or snow over the grounds, the forest's edge and one lit window far below (B3 c6).
export const glassVert = /* glsl */`in float aWin; out vec3 vP; out vec2 vQ; flat out float vW; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vW=aWin; float a=atan(p.z,p.x); vQ=vec2(uv.x,p.y); gl_Position=projectionMatrix*viewMatrix*p; }`;
export const glassFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec3 vP; in vec2 vQ; flat in float vW; out vec4 o; uniform float uOpenWin,uLight;
void main(){ float wa=WA[int(vW+.5)]; float s=atan(sin(atan(vP.z,vP.x)-wa),cos(atan(vP.z,vP.x)-wa))*${f(L.R + .72)}; vec2 q=vec2(s,vP.y);
  vec3 d=normalize(vP-cameraPosition); vec2 rn=rainOn(q,uTime); d.xz+=rn.x*.03*vec2(sin(q.y*40.),cos(q.y*37.)); d=normalize(d);
  float el=d.y, az=atan(d.z,d.x); vec3 sky=mix(vec3(.012,.016,.03),vec3(.05,.07,.12),smoothstep(-.1,.5,el))*(1.+uSnow*3.); float mu=max(dot(d,uMoonDir),0.); sky+=uMoonCol*(pow(mu,900.)*40.*step(.0,1.)*(1.-uRain*.9)+pow(mu,60.)*.25+pow(mu,6.)*.025)*(.4+.6*uMoonK);
  float cl=nz(vec2(az*1.2+uTime*.004,el*3.)).r*.7+nz(vec2(az*3.1-uTime*.006,el*7.)).g*.3; sky=mix(sky,vec3(.03,.035,.05)*(1.+pow(mu,6.)*6.*uMoonK)*(1.+uSnow),smoothstep(.45,.75,cl)*(.5+uRain*.5));
  if(uRain<.5&&uSnow<.5){ vec2 sg=vec2(az*90.,el*90.); vec2 gi=floor(sg); float st=step(.985,h12(gi))*smoothstep(.35,.0,length(fract(sg)-.5))*smoothstep(.05,.3,el); sky+=vec3(.8,.85,1.)*st*.6*(1.-smoothstep(.45,.7,cl)); }
  // land: far mountains, the forest's ragged edge, the lawn, the lake's glint
  float hz=-.06+.05*nz(vec2(az*.6,.2)).r+.025*nz(vec2(az*2.3,.7)).g; float trees=hz+.025+.02*nz(vec2(az*14.,.3)).r+.012*nz(vec2(az*40.,.9)).g; if(uXm>.5){ /* under snow the wood is a line of round heads, not of points */ float t1=az*15.,t2=az*26.+.4,d1=fract(t1)*2.-1.,d2=fract(t2)*2.-1.; trees=hz+.026+max((.010+.016*h12(vec2(floor(t1),3.)))*sqrt(1.-d1*d1),(.008+.014*h12(vec2(floor(t2),7.)))*sqrt(1.-d2*d2))+.0025*nz(vec2(az*70.,.9)).g; } vec3 c=sky;
  if(el<trees){ c=vec3(.006,.008,.01)*(1.+uSnow*2.); } if(el<hz-.02){ c=mix(vec3(.01,.014,.012),vec3(.09,.10,.13),uSnow); float lake=smoothstep(.0,.02,hz-.02-el)*smoothstep(-.35,-.15,el)*smoothstep(.3,.0,abs(az-${f(L.WINS[1].a)})-.2); c+=uMoonCol*lake*pow(mu+.05,8.)*.25*(.3+.7*nz(vec2(az*60.,el*200.+uTime*.3)).r)*uMoonK; }
  // the room is exposed for firelight, so the night outside must sit far below it
  c*=.3; if(uXm>.5&&el<trees){ float lit=dot(c,vec3(.33)); c=mix(c,vec3(.93,.99,1.08)*lit*(el<hz-.02?1.+1.5*smoothstep(.03,.15,lit):1.5),.85); /* by day the wood was painted from the horizon's own colour at about an eighth, so that colour can be had back for the haze it stands in; at night it is too dark for this to act */ if(el>hz-.02) c=mix(c,vec3(.93,.99,1.08)*lit*7.,smoothstep(.04,.12,lit)*(.42+.40*smoothstep(trees-.022,trees,el))); }
  vec2 hut=vec2(az-${f(L.WINS[0].a - .12)},el+.16); c+=vec3(1.8,.8,.25)*smoothstep(.007,.002,length(hut*vec2(1.,1.4)))+vec3(.4,.18,.05)*smoothstep(.04,.0,length(hut))*.3;
  if(uSnow>.01){ for(int k=0;k<2;k++){ vec2 sg=vec2(q.x*12.,q.y*7.+uTime*(.6+float(k)*.4))+float(k)*3.; vec2 gi=floor(sg); vec2 gf=fract(sg)-.5-vec2(sin(uTime+gi.y)*.25,0.); c+=vec3(.5,.55,.65)*smoothstep(.12,.0,length(gf))*step(.6,h12(gi))*uSnow*.25; } }
  if(uRain>.01){ float fall=smoothstep(.985,1.,nz(vec2(q.x*55.+q.y*3.,q.y*.4+uTime*4.)).r); c+=vec3(.03,.035,.045)*fall*uRain; float fl=pow(max(0.,sin(uTime*.37)*sin(uTime*.11+1.)),40.)*uRain; c+=vec3(.6,.7,1.)*fl*.5; }
  // snow banked in the bottom of each pane
  c=mix(c,vec3(.32,.35,.42)*(.8+.4*nz(q*vec2(6.,1.)).r),smoothstep(.1+.05*nz(q*vec2(9.,1.)).g,.02,q.y-${f(L.WINS[0].sill)})*max(uSnow,uXm));
  // frost: ferns creeping in from the leads and the stone, only when it snows
  if(uXm>.5){ /* feathers of ice growing out of the two lower corners, thin along the sill, the rest left clear */ vec2 k=vec2(${f(L.WINS[0].hw)}-abs(q.x),q.y-${f(L.WINS[0].sill)}); float r=length(k*vec2(1.,.80)),E=${f(L.WINS[0].hw)}*(1.02+.5*(nz(q*1.3+.2).r-.5)),a=atan(k.y,k.x)*4.2+.5*nz(q*2.1).g+step(0.,q.x)*.37,m=abs(fract(a)-.5),b=abs(fract(r*(15./${f(L.WINS[0].hw)})-m*3.2+h12(vec2(floor(a),2.)))-.5); float fern=max(smoothstep(.09,.0,m)*.9,smoothstep(.20,.03,b)*smoothstep(.5,.12,m)*.75)+.35*pow(1.-abs(nz(q*vec2(9.,11.)).g*2.-1.),4.); float cover=max(smoothstep(E,E*.12,r),.75*smoothstep(.17+.10*nz(q*vec2(3.,1.)).r,.0,k.y)); float fr=cover*(.22+.95*fern*smoothstep(0.,.5,cover)); c=mix(c,max(vec3(.24,.30,.42)*(.45+.8*fern),c*1.06+.03),clamp(fr,0.,.9)); }
  else if(uSnow>.01){ vec2 fp=vec2(q.x+q.y*.58,q.x-q.y*.58)/.21,fd=fract(fp)-.5,fg=abs(fd)*2.; float edge=max(max(fg.x,fg.y)*.86,(fd.y-fd.x)*1.05+.18)-.42*h12(floor(fp)+3.)+.12; vec2 w=q+vec2(nz(q*4.).r,nz(q*4.+.3).g)*.09; float fern=pow(1.-abs(nz(w*vec2(11.,8.)).r*2.-1.),4.)*.7+pow(1.-abs(nz(w*vec2(27.,31.)).g*2.-1.),5.)*.6; float low=smoothstep(1.5,-.1,q.y-${f(L.WINS[0].sill)}); float fr=smoothstep(.92-.34*low*low,1.2-.2*low,edge+.4*nz(q*1.7).r-.1)*(.3+fern*1.1); c=mix(c,vec3(.24,.30,.42)*(.4+fern*.9),clamp(fr*max(uSnow,uXm),0.,.92)); }
  // the glass: old and uneven, leaded in diamonds, water on it; it catches the fire behind you
  vec2 g=abs(fract(vec2(q.x+q.y*.58,q.x-q.y*.58)/.21)-.5)*.21; float aa=fwidth(q.x)*1.2; float lead=smoothstep(.006,.009+aa,min(g.x,g.y)); float bar=smoothstep(.01,.016+aa,abs(q.y-${f((L.WINS[0].sill + L.WINS[0].spring) / 2)})); vec3 df,ld,lc,mo; sceneLight(vP-vec3(normalize(vP.xz),0.).xzy*0.,-normalize(vec3(vP.x,0.,vP.z)),df,ld,lc,mo);
  vec3 refl=df*.015+lc*.01; c=c*(1.-rn.x*.4)+rn.x*(df*.012+vec3(.006,.008,.011))+rn.y*(df*.04+vec3(.02,.025,.03))+refl*.6; vec3 leadC=vec3(.008,.007,.006)+df*.006; o=vec4(mix(leadC,c,lead*bar),1.); }`;

export const fsVert = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }`;
// Haze: the air over the fire glows, and moonbeams stand in the room where they cross it. The same pass gives the room its soft contact shading.
export const volFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uInvVP,uProj; uniform vec3 uCam; uniform float uFog; uniform vec2 uVRes;
vec3 wp(vec2 u){ float z=texture(uDepth,u).r; vec4 p=uInvVP*vec4(u*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
void main(){ float z=texture(uDepth,vUv).r; vec3 p=wp(vUv),rd=p-uCam; float dist=length(rd); rd/=dist; float j=ign(gl_FragCoord.xy),ao=1.;
  if(z<.99999&&dist<25.){ vec2 px=1./uVRes; vec3 a=wp(vUv+vec2(px.x,0.)),b=wp(vUv-vec2(px.x,0.)),c=wp(vUv+vec2(0.,px.y)),d=wp(vUv-vec2(0.,px.y)); vec3 dx=abs(length(a-uCam)-dist)<abs(length(b-uCam)-dist)?a-p:p-b,dy=abs(length(c-uCam)-dist)<abs(length(d-uCam)-dist)?c-p:p-d,n=normalize(cross(dx,dy)); if(dot(n,rd)>0.) n=-n; float occ=0.;
    for(int i=0;i<AO;i++){ float k=(float(i)+j)/float(AO),an=float(i)*2.39996+j*6.283,R0=mix(.03,.45,k*k); vec2 of=clamp(vec2(cos(an),sin(an))*R0/dist*vec2(uProj[0][0],uProj[1][1])*.5,-.12,.12); vec3 s=wp(vUv+of)-p; float l=dot(s,s); occ+=max(0.,dot(s,n)-.0015*dist-.003)/(l+.008)*smoothstep(.45,.05,l)*sqrt(l+.008); } ao=clamp(1.-occ/float(AO)*2.0,0.,1.); }
  float far=min(dist,20.),T=1.,dt=far/float(STEPS); vec3 L=vec3(0.); float mu=max(dot(rd,uMoonDir),0.),ph=.3+1.8*pow(mu,5.);
  for(int i=0;i<STEPS;i++){ float t=(float(i)+j)*dt; vec3 q=uCam+rd*t; float dn=uFog*(.5+1.*nz(q.xz*.08+vec2(q.y*.1+uTime*.01,-uTime*.014)).r)*step(length(q.xz),${f(L.R + L.WT)}); vec3 u=(q-VMIN)/VSIZE; vec4 wf=texture(uVolF,u),wl=texture(uVolL,u),ws=texture(uVolS,u),wc=texture(uVolC,u);
    vec3 s=uFireCol*min(wf.a,.06)*uFire*.22+uLampCol*(wl.a*uLampK+wc.a*uCandle)*.2+uSkyCol*ws.a*uSkyK*.12; if(length(q.xz)<${f(L.R)}) s+=uMoonCol*uMoonK*moonIn(q)*ph*.38;
    // the warm breath over the hearth
    vec3 hq=q-vec3(${f(L.R - L.FIRE.breastD - .2)},.9,0.); s+=${L.FIRE.w > 0 ? '' : '0.*'}uFireCol*uFire*.012*exp(-dot(hq*vec3(1.2,.8,.9),hq))*(1.+uFlare);
    L+=s*dn*T*dt; T*=exp(-dn*dt*.4); }
  o=vec4(L,ao); }`;

// Flames: a few tall tongues over the logs, each its own sheet turned to the eye.
export const flameVert = NOISE_LIB + `in vec4 aPos; out vec2 q; out float vS; uniform float uFire,uFlare; void main(){ q=position.xy; vS=aPos.w; float k=1.15-aPos.w*.6; float hgt=(.12+.98*uFire+.45*uFlare)*k; vec4 vc=viewMatrix*vec4(aPos.xyz+vec3(0.,hgt*.55,0.),1.); vec2 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xy+vec2(0.,1e-4)); vc.xy+=vec2(up.y,-up.x)*q.x*.34*(.6+.4*uFire)+up*q.y*hgt*.6; gl_Position=projectionMatrix*vc; if(uFire<.02) gl_Position=vec4(2.,2.,2.,1.); }`;
export const flameFrag = NOISE_LIB + `in vec2 q; in float vS; out vec4 o; uniform float uFire,uFlare; void main(){ float t=uTime*(1.+uFlare*.6), y=q.y*.5+.5; vec2 p=vec2(q.x,y);
  float a=texture(uNoise,vec2(p.x*.4+vS*3.,p.y*.35-t*.55)).r-.5, b=texture(uNoise,vec2(p.x*.9-vS*5.,p.y*.8-t*1.1)).g-.5, c2=texture(uNoise,vec2(p.x*2.+vS,p.y*1.9-t*2.1)).r-.5; p.x+=(a*.55+b*.3+c2*.12)*smoothstep(0.,.8,y);
  float w=.62*pow(clamp(1.-y,0.,1.),.85)*smoothstep(-.05,.18,y)*(.8+.4*sin(t*3.+vS*20.)); float d=1.-abs(p.x)/max(w,.001); float body=smoothstep(0.,.45,d+b*.8*y-y*.2)*step(0.,y); float tips=smoothstep(.5,1.,y)*smoothstep(.35,.6,c2+.5); body*=1.-tips*.8; float core=smoothstep(.3,1.,d-y*.7+a*.3);
  vec3 col=mix(vec3(1.7,.30,.035),vec3(4.2,1.75,.32),core)*body*mix(1.,.35,y)*(.55+.6*uFire+.5*uFlare); o=vec4(col,0.); }`;
export const candleVert = NOISE_LIB + `in vec4 aPos; out vec2 q; out float vS; uniform float uCandle; void main(){ q=position.xy; vS=fract(aPos.x*7.3+aPos.z*3.1); vec4 vc=viewMatrix*vec4(aPos.xyz+vec3(0.,.034-.052*aPos.w,0.),1.); vec3 ray=normalize(vc.xyz), up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; up-=ray*dot(up,ray); float ul=length(up); up=ul>.01?up/ul:vec3(0.,1.,0.); vc.xyz+=(cross(ray,up)*q.x+up*(q.y+.325)*max(ul,.42))*.16*aPos.w; vc.xyz*=1.-.03/max(length(vc.xyz),.2); gl_Position=projectionMatrix*vc; if(uCandle<.02) gl_Position=vec4(2.,2.,2.,1.); }`;
export const candleFrag = NOISE_LIB + `in vec2 q; in float vS; out vec4 o; uniform float uCandle; void main(){ float t=uTime,y=q.y*.16/.052*.5+.5,h=.88+.10*sin(t*5.1+vS*70.)*sin(t*3.3+vS*23.),yy=y/h; float x=q.x*.16/.0165-(sin(t*3.1+vS*50.)*.5+sin(t*7.7+vS*91.)*.25)*y*y*.4; float w=.81*pow(max(yy,0.),.42)*pow(max(1.-yy,0.),.62); float e=(yy>0.&&yy<1.)?1.-smoothstep(w*.5,w,abs(x)):0.; vec3 c=mix(vec3(5.,1.9,.40),vec3(9.,5.4,2.0),smoothstep(0.,.8,e)*smoothstep(.1,.45,yy)); c=mix(vec3(.25,.18,.35),c,smoothstep(.02,.24,yy)); float r=length(q); c=c*e+vec3(1.,.44,.11)*(exp(-r*r*34.)*.30+exp(-r*5.)*.14)*smoothstep(1.,.5,r); o=vec4(c*uCandle,0.); }`;
// Sparks: most go up the flue, a few jump out over the hearth when the fire flares.
export const sparkVert = NOISE_LIB + `in vec3 aR; out vec3 vC; uniform float uPxH,uFire,uFlare; void main(){ float life=1.2+aR.x*1.6, t=mod(uTime*(.8+aR.y*.4)+aR.z*9.,life), k=t/life; float out1=step(.82,aR.z)*(.3+uFlare); vec3 p=vec3(${f(L.R - L.FIRE.breastD + .45)}+(aR.x-.5)*.3-out1*k*1.3,.35+t*(.55+aR.y*.6)*(1.-out1*.3)-out1*k*k*1.2,(aR.y-.5)*1.1+sin(t*3.+aR.x*20.)*.08); vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.2); gl_PointSize=clamp(.012*px,1.,5.); float live=(1.-k)*(1.-k)*step(aR.y,.35+uFire*.5+uFlare)*(p.y<${f(L.FIRE.h + .3)}||p.x>${f(L.R - L.FIRE.breastD + .2)}?1.:0.)*step(.0,p.y-.05); vC=vec3(3.,1.,.2)*live*(.5+.5*sin(uTime*20.+aR.x*99.))*min(1.,uFire*1.5); if(live<.01) gl_Position=vec4(2.,2.,2.,1.); }`;
export const sparkFrag = `in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; o=vec4(vC*smoothstep(1.,.0,dot(q,q)),0.); }`;
export const dustVert = NOISE_LIB + LIGHT_LIB + /* glsl */`uniform float uPxH; in vec3 aR; out vec3 vC;
void main(){ vec3 B=vec3(7.,4.,7.); vec3 q=position*B+vec3(uTime*.03*(aR.x-.5),uTime*.01*(aR.y-.3),uTime*.03*(aR.z-.5))+vec3(sin(uTime*.2+aR.x*40.),cos(uTime*.17+aR.y*40.),sin(uTime*.13+aR.z*40.))*.1; vec3 p=cameraPosition+mod(q-cameraPosition,B)-B*.5;
 vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.2); gl_PointSize=clamp(.006*px,1.2,4.); float k=min(1.,.006*px/1.2); vec3 u=(p-VMIN)/VSIZE; vec3 l=uFireCol*texture(uVolF,u).a*uFire*.5+uMoonCol*uMoonK*moonIn(p)*1.2; bool ok=p.y>.02&&length(p.xz)<${f(L.R - .1)}&&p.y<${f(L.H)}; vC=l*k*k*smoothstep(.25,1.,-vc.z)*smoothstep(4.,2.5,-vc.z)*(.4+.6*sin(uTime*.7+aR.x*60.))*(ok?1.:0.)*.5; }`;
export const dustFrag = `in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; o=vec4(vC*smoothstep(1.,.1,dot(q,q)),0.); }`;
