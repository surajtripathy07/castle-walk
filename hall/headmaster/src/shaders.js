import * as L from './layout.js'; import { XO_GLASS_FN, XO_GLOW, XO_SURF } from './xo_snow.js';
const f = (v) => Number(v).toFixed(4);
// The openings in the wall, written into GLSL from the same numbers the geometry and the baker use.
const OPEN_GLSL = (() => { const lines = [`float archSd(vec2 q,float hw,float sp,float ap){ float H=ap-sp,c=(H*H-hw*hw)/(2.*hw),R0=hw+c; return q.y<sp?abs(q.x)-hw:length(vec2(abs(q.x)+c,q.y-sp))-R0; }`, `float wallSd(float a,float y){ float d=1e9,s;`];
  const da = (a) => `s=atan(sin(a-(${f(a)})),cos(a-(${f(a)})))*${f(L.R)};`;
  lines.push(da(L.FIRE.a) + `d=min(d,max(abs(s)-${f(L.FIRE.w + .05)},y-${f(L.FIRE.h + .45)}));`);
  lines.push(da(L.DOOR.a) + `d=min(d,archSd(vec2(s,y),${f(L.DOOR.hw + .04)},${f(L.DOOR.spring)},${f(L.DOOR.apex)}));`);
  for (const w of L.WINS) lines.push(da(w.a) + `d=min(d,max(${f(w.sill)}-y,archSd(vec2(s*${f(w.ghw / w.hw)},y),${f(w.ghw)},${f(w.spring - .05)},${f(w.apex - .12)})));`);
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

// Light: four baked volumes (fire, wall lamps, sky through the windows, the Pensieve), each a direction and a level per probe;
// the desk candle as a small near light; and the moon itself, traced through the leading of whichever window it passes.
export const LIGHT_LIB = /* glsl */`
precision highp sampler3D;
uniform sampler3D uVolF,uVolL,uVolS,uVolC; uniform float uCandle,uPens; uniform vec3 uPensCol,uCandlePos; uniform float uFire,uLampK,uSkyK,uMoonK,uRain,uSnow,uFlare; uniform vec2 uSway; uniform vec3 uFireCol,uLampCol,uSkyCol,uMoonCol,uMoonDir;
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
void sceneLight(vec3 p,vec3 n,out vec3 diff,out vec3 ldir,out vec3 lcol,out vec3 moon){
  vec3 q=(p+n*.14-VMIN)/VSIZE; vec4 wf=texture(uVolF,q),wl=texture(uVolL,q),ws=texture(uVolS,q),wc=texture(uVolC,q); { float outK=smoothstep(6.98,7.06,p.z+n.z*.14); wl*=mix(1.,.3,outK); wf*=1.-outK; ws*=1.-outK; wc*=1.-outK; } /* beyond the door only the stair's one torch, kept low: the room's own light must not leak through the leaf */
  // The fire's light leans with its flames, so the shadows it throws sway a little.
  vec3 fd=wf.xyz+vec3(0.,uSway.x,uSway.y)*length(wf.xyz)*.35; float ef=max(0.,wf.a+2.*dot(fd,n))*uFire;
  vec3 dc=uCandlePos-p; float d2=dot(dc,dc); vec3 cdir=dc*inversesqrt(d2+1e-4); float ec=uCandle*max(dot(n,cdir)*.85+.15,0.)*.05/(d2+.02)*smoothstep(4.5,1.2,sqrt(d2));
  diff=uFireCol*ef+uLampCol*lev(wl,n)*uLampK+uSkyCol*lev(ws,n)*uSkyK+uPensCol*(min(lev(wc,n),.09)*uPens+max(uPens-.3,0.)*.0035)+uLampCol*ec; moon=vec3(0.); float nl=dot(n,uMoonDir); if(nl>0.&&uMoonK>0.) moon=uMoonCol*uMoonK*nl*moonIn(p)*.7;
  vec3 v=fd*uFire*uFireCol.r+wl.xyz*uLampK*uLampCol.r+wc.xyz*uPens*uPensCol.b+cdir*ec*uLampCol.r*.5; ldir=normalize(v+n*.002); lcol=uFireCol*length(fd)*uFire*1.5+uLampCol*(length(wl.xyz)*uLampK+ec*.5)*1.5+uPensCol*length(wc.xyz)*uPens*1.5; }
float ggx(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.04); float d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d)*nl/(4.*mix(nl*nv,1.,.25)); }
`;

export const surfVert = /* glsl */`
out vec3 vP,vN,vL; out vec2 vUv2; out vec3 vS; flat out vec4 vI;
#ifdef USE_INSTANCING
in vec4 aI;
#endif
#ifdef PAINT
in vec4 aCell,aEyeA,aEyeB; in float aId; flat out vec4 vCell,vEyeA,vEyeB; flat out float vId;
#endif
uniform float uTime;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vS=vec3(1.); vI=vec4(0.); vL=position;
  #ifdef USE_UV
  vUv2=uv;
  #else
  vUv2=vec2(0.);
  #endif
  #ifdef PAINT
  vCell=aCell; vEyeA=aEyeA; vEyeB=aEyeB; vId=aId;
  #endif
  #ifdef BREATHE
  // the bird's sides rise and fall; the visitor's head and feet stay still
  p.xyz=vec3(0.,.28,0.)+(p.xyz-vec3(0.,.28,0.))*(1.+.016*sin(uTime*.85)*smoothstep(.04,.18,p.y)*smoothstep(.55,.36,p.y)*vec3(1.,.7,.6));
  #endif
  #ifdef USE_INSTANCING
  vI=aI; p=instanceMatrix*p; vec3 c0=instanceMatrix[0].xyz,c1=instanceMatrix[1].xyz,c2=instanceMatrix[2].xyz; vS=vec3(length(c0),length(c1),length(c2)); n=mat3(instanceMatrix)*(n/(vS*vS));
  #endif
  p=modelMatrix*p; vP=p.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*p; }`;

export const surfFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`
in vec3 vP,vN,vL,vS; in vec2 vUv2; flat in vec4 vI; out vec4 o; uniform sampler2D uDiff,uNor,uRefl,uFloorMap,uTex,uWool,uCloth; uniform samplerCube uEnv; uniform vec2 uRes; uniform vec4 uFloorMax; uniform float uFlip,uCapture,uWhirr,uGlow,uWake[32]; uniform sampler2D uPaint;
#ifdef PAINT
flat in vec4 vCell,vEyeA,vEyeB; flat in float vId;
#endif
vec3 tri(vec3 p,vec3 n,float s,float k,out vec3 nn){ vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; p*=s; vec3 d=vec3(0.); nn=n;
  if(w.x>.02){ vec2 u=p.zy; d+=texture(uDiff,u).rgb*w.x; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(0.,t.y,t.x)*w.x*k; } if(w.y>.02){ vec2 u=p.xz; d+=texture(uDiff,u).rgb*w.y; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,0.,t.y)*w.y*k; } if(w.z>.02){ vec2 u=p.xy; d+=texture(uDiff,u).rgb*w.z; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,t.y,0.)*w.z*k; } nn=normalize(nn); return pow(d,vec3(2.2)); }
float scrib(vec2 p,float lh,float seed){ float r=floor(p.y/lh); float y=(fract(p.y/lh)-.5)*lh; float len=.45+.5*h11(r*3.1+seed); float x=p.x; float wrd=step(.30,nz(vec2(x*6.+r*.37+seed,r*.171)).b+.12*step(.2,fract(x*31.+r*.3))); float k=sin(x*330.+r*9.)*.32+sin(x*517.+r*4.)*.26+sin(x*141.+seed)*.2; float d=abs(y-k*lh*.34); return smoothstep(lh*.15,lh*.05,d)*step(x,len)*wrd; }
// Soot climbs the wall above the fire and thins out before the dome (carried on by angle alone it drew a black wedge to the boss).
float soot(vec3 p){ ${L.FIRE.w > 0 ? '' : 'return 0.;'} float a=abs(atan(p.z,p.x)); return smoothstep(.55,.0,a)*smoothstep(1.2,3.6,p.y)*smoothstep(${f(L.H + .2)},${f(L.H - 2.2)},p.y)*.55+smoothstep(.3,.0,a)*smoothstep(1.3,1.9,p.y)*.35+smoothstep(${f(L.H - 1.0)},${f(L.CEIL)},p.y)*.35; }
${XO_GLOW}void main(){
  vec3 v=normalize(cameraPosition-vP),n=normalize(vN); if((gl_FrontFacing?1.:-1.)*uFlip<0.) n=-n; vec3 gn=n;
  vec3 alb=vec3(.3),diff,ldir,lcol,moon,emi=vec3(0.),sheen=vec3(0.); float rough=.8,metal=0.,ao=1.,refl=0.; vec2 suv=gl_FragCoord.xy/uRes; float mid=nz(vP.xz*.21+vP.y*.17).r;
  #if KIND==0
    // The tower wall: coursed stone laid round the curve, opened where the windows and doors are.
    float a=atan(vP.z,vP.x); if(wallSd(a,vP.y)<0.) discard; vec2 q=vec2(a*${f(L.R)},vP.y); vec4 m=masonry(q+vec2(3.,0.),.4,.82); float id=m.y; vec2 u=q*(.48+.2*fract(id*9.))+vec2(id*17.3,id*9.1); vec3 rk=pow(texture(uDiff,u).rgb,vec3(2.2)); vec2 rn=texture(uNor,u).rg*2.-1.; float l=dot(rk,vec3(.33));
    vec3 tone=mix(vec3(.9,.9,.95),vec3(1.15,.97,.8),smoothstep(.2,.8,fract(id*3.7))); tone=mix(tone,vec3(.75,.8,.72),step(.9,fract(id*7.3))); tone=mix(tone,vec3(1.08,.92,.8),step(.93,fract(id*11.1))); alb=mix(vec3(l),rk,.3)*tone*vec3(1.02,.97,.9)*(.84+.34*id)*1.3; alb*=.7+.55*nz(q*.06+3.).r; alb=mix(alb,alb*vec3(.8,.85,.8),smoothstep(.55,.8,nz(q*vec2(.1,.04)).g)*smoothstep(1.6,.2,vP.y)); float jt=smoothstep(.016,.003,m.x); alb*=.62+.38*smoothstep(.0,.07,m.x); alb=mix(alb,vec3(.10,.085,.07)*(.6+l*4.),jt*.6); ao=mix(1.,.45,jt);
    vec3 T=normalize(vec3(-sin(a),0.,cos(a))),B=vec3(0.,1.,0.); vec2 tilt=(vec2(h11(id*13.1),h11(id*7.7))-.5)*.16; n=normalize(gn+T*(rn.x*.5+tilt.x)+B*(rn.y*.5+tilt.y)); alb*=1.-.8*soot(vP); alb*=mix(.55,1.,smoothstep(.0,.6,vP.y)); rough=.86;
  #elif KIND==1
    vec3 nn; vec3 rd=tri(vP,gn,.6,.5,nn); n=nn; float l=dot(rd,vec3(.33)); alb=mix(vec3(l),rd,.38)*vec3(1.04,.98,.9)*1.15*(.85+.3*mid); alb*=1.-.8*soot(vP); rough=.8;
    #ifdef JOINT
    // dressed blocks in courses, on upright faces
    if(abs(gn.y)<.5){ float rw=floor(vP.y/.42), sx=(abs(gn.x)>abs(gn.z)?vP.z:vP.x)/.84+h11(rw+5.)*7.; vec2 cf=vec2(fract(vP.y/.42),fract(sx)); float jd=min(min(cf.x,1.-cf.x)*.42,min(cf.y,1.-cf.y)*.84), idd=h12(vec2(rw,floor(sx))); alb*=.8+.4*idd; alb*=mix(.4,1.,smoothstep(.0,.022,jd)); }
    #endif
    #ifdef RUNES
    // runes and symbols cut round the basin's rim (B4 c30)
    { vec3 bp=vL-vec3(${f(-L.CAB.d / 2)},${f(L.CAB.basinY)},0.); float ba=atan(bp.z,bp.x), br=length(bp.xz); float c=ba*34./6.2832, ci=floor(c); vec2 gq=vec2(fract(c)-.5,(bp.y-.118)/.05); if(br>.3){ float hsh=h11(ci*3.7+1.); float st=smoothstep(.07,.03,abs(gq.x+(hsh-.5)*.3))*step(abs(gq.y),.6); st=max(st,smoothstep(.09,.04,abs(gq.x*(hsh>.5?1.:-1.)-gq.y*.5))*step(abs(gq.y),.5)*step(.35,hsh)); st=max(st,smoothstep(.1,.05,abs(gq.y-(hsh-.5)))*step(abs(gq.x),.3)*step(hsh,.6)); alb*=1.-.75*st; } alb*=.8; rough=.6; }
    #endif
    #ifdef DOME
    // the dome's stones, laid in rings toward the boss
    { float rr=length(vP.xz), rg=floor(rr/.6), nb=12.*max(1.,floor((rg+.5)*.6/1.25+.5)), aa=atan(vP.z,vP.x)/6.2832*nb+mod(rg,2.)*.5; vec2 cf=vec2(fract(rr/.6),fract(aa)); float jd=min(min(cf.x,1.-cf.x)*.6,min(cf.y,1.-cf.y)*6.2832*max(rr,.3)/nb), idd=h12(vec2(rg,floor(aa))); alb=vec3(dot(alb,vec3(.33)))*vec3(1.04,.97,.88)*(.82+.36*idd); alb*=mix(.45,1.,smoothstep(.0,.03,jd)); n=normalize(n+vec3(idd-.5,0.,h11(idd*7.)-.5)*.1); }
    #endif
    #ifdef SOOT
    alb=vec3(.012,.011,.01)*(.5+l*2.)*(.6+.8*nz(vP.zy*1.7).r); ao=.18; if(gn.y>.5&&vP.y<.06){ float ash=nz(vP.xz*6.).r; alb=mix(vec3(.075,.07,.065),vec3(.025),smoothstep(.4,.8,ash)); ao=.5; float sp=smoothstep(.7,.9,nz(vP.xz*23.+uTime*.05).g)*smoothstep(.9,.2,abs(vP.z)); emi+=vec3(1.6,.4,.05)*sp*uFire*(.6+.4*sin(uTime*2.+vP.x*40.)); } float hot=smoothstep(.9,.2,vP.y)*smoothstep(.8,.0,abs(vP.z)); emi=vec3(1.,.22,.035)*hot*hot*.16*uFire*(.6+.4*nz(vP.zy*3.+uTime*.2).r);
    #endif
    #ifdef HEARTH
    alb*=mix(1.,.45,smoothstep(.9,.0,abs(vP.z))*smoothstep(${f(L.R - L.FIRE.breastD - .9)},${f(L.R - L.FIRE.breastD)},vP.x)); rough=.62;
    #endif
  #elif KIND==2
    vec3 lp=vL+vI.x*3.7; vec2 u=abs(gn.x)>.6?lp.zy:(abs(gn.y)>.6?lp.zx:lp.xy); u=u*vec2(1.1,.6)+vec2(.2,.1); alb=pow(texture(uDiff,u).rgb,vec3(2.2)); vec2 t=texture(uNor,u).rg*2.-1.; float l=dot(alb,vec3(.33)); alb*=.8*mix(.075,clamp(l,.06,.13),.4)/max(l,.004); alb=mix(vec3(dot(alb,vec3(.33))),alb,.8)*TINT*(.72+.6*nz(u*.7).r); n=normalize(gn+vec3(t.x,t.y,t.x)*.2); rough=.5+.07*nz(u*2.).g; refl=.35;
    #ifdef CARVED
    // the headmaster's chair: old oak gone nearly black, its grain along each piece, dark in the hollows (uv.x), rubbed brown on the edges (uv.y)
    { vec3 q=abs(gn.y)>.7?lp.xzy:lp; float seed=floor(vUv2.y); float g1=nz(vec2((q.x+q.z*.7)*2.6+seed*.37,q.y*.16+seed*.21)).r, g2=nz(vec2((q.x+q.z*.7)*11.,q.y*.45+seed*.3)).g, dp=vUv2.x, ed=fract(vUv2.y); alb=mix(vec3(.042,.019,.009),vec3(.122,.056,.025),smoothstep(.25,.75,g1*.65+g2*.35)); alb*=1.-.35*smoothstep(.60,.72,g2); alb*=mix(.10,1.,dp*dp)*(1.+1.1*ed); n=gn; rough=.74; refl=.10; ao=mix(.2,1.,dp); }
    #endif
    #ifdef PLANKS
    // the door: broad upright oak boards, polished, with the grain kept quiet
    { float bx=fract(vL.x/.24)-.5; alb=TINT*dot(alb,vec3(.33))*3.2; alb*=1.5*(.75+.4*h11(floor(vL.x/.24)+3.))*(.72+.5*nz(vec2(vL.x*9.+floor(vL.x/.24)*3.,vL.y*.5)).r)*(.85+.3*nz(vec2(vL.x*38.,vL.y*1.3)).g); alb*=1.-.8*smoothstep(.03,.0,.5-abs(bx)); rough=.3; refl=.5; }
    #endif
    #ifdef PANEL
    // framed oak panels round the low wall: stiles, rails and a raised field in each
    { float pa=atan(vP.z,vP.x)*${f(L.R)}; float cx=fract(pa/.66)-.5, py=vP.y; float st=smoothstep(.43,.445,abs(cx)); float inY=smoothstep(.24,.255,py)*smoothstep(.95,.935,py); float field=(1.-st)*inY; float ex=min(.43-abs(cx),min(py-.24,.95-py)/.66); float bev=field*smoothstep(.06,.0,ex);
      u=vec2(pa*.9+floor(pa/.66)*.37,py*.5); vec3 pw=pow(texture(uDiff,field>.5?u.yx:u).rgb,vec3(2.2)); float pl=dot(pw,vec3(.33)); alb=mix(vec3(pl),pw,.8)*TINT*(.7+.5*nz(u*.6).r)*mix(1.,.82,field); alb*=1.-.45*bev; vec3 T2=normalize(vec3(-vP.z,0.,vP.x)); n=normalize(gn+T2*sign(cx)*bev*.5*step(ex*.66,min(py-.24,.95-py))+vec3(0.,1.,0.)*bev*.5*sign(py-.6)*step(min(py-.24,.95-py),ex*.66)); rough=.38+.2*nz(u*2.).g; refl=.3; alb*=mix(.75,1.,smoothstep(0.,.3,py))*1.9; }
    #endif
    #ifdef LACQ
    // black lacquer, worn grey on the edges
    alb=vec3(.012,.012,.014)*(.6+.8*nz(u*1.3).r); rough=.16+.2*nz(u*2.).g; refl=.8;
    #endif
    #ifdef BEAM
    alb*=1.-.6*soot(vP); rough=.7; refl=.1;
    #endif
  #elif KIND==3
    float tn=nz(vP.xy*1.9+vP.z*1.3).r;
    #ifdef BRASS
    alb=mix(vec3(1.,.74,.38),vec3(.42,.28,.12),smoothstep(.45,.85,tn)*.8)*(.6+.35*tn); metal=1.; rough=.28+.2*tn; refl=1.;
    #elif defined(GILT)
    // old gilding over carved wood: bright on the ridges, brown in the hollows
    { float cv=nz(vP.xy*7.+vP.z*5.).r, cv2=nz(vP.zy*19.+vP.x*17.).g; n=normalize(gn+(vec3(cv,cv2,nz(vP.xz*9.).g)-.5)*.55); alb=mix(vec3(.95,.63,.22),vec3(.20,.11,.04),smoothstep(.3,.72,cv*.55+cv2*.45))*(.5+.45*tn); metal=.8; rough=.36+.3*cv; refl=.6; }
    #elif defined(SILVER)
    alb=mix(vec3(.80,.88,1.),vec3(.5,.55,.66),smoothstep(.5,.9,tn)*.4); metal=1.; rough=.1+.1*tn; refl=2.2;
    #elif defined(GOLD)
    alb=vec3(1.,.70,.22)*(.75+.25*tn); metal=1.; rough=.2+.14*tn; refl=1.2;
    #elif defined(RUBY)
    // cut stones: the facets are real and flat; what shows inside them is worked out with the light, further down
    n=gn; alb=vec3(.16,.002,.006); rough=.18; refl=1.5;
    #elif defined(BLADE)
    // ground silver: satin along its length; uv.x > 1.5 is the cut lettering
    { float gr=nz(vec2(vUv2.y*1.3,vUv2.x*5.)).r*.6+nz(vec2(vUv2.y*4.,vUv2.x*19.)).g*.4; alb=vec3(.80,.89,1.)*(.80+.34*gr); metal=.62; rough=.24; refl=1.9; if(vUv2.x>1.5){ alb=vec3(.06,.05,.045); metal=0.; refl=0.; rough=.9; } }
    #else
    alb=vec3(.05,.047,.045)*(.6+.8*tn); metal=.6; rough=.55; refl=.4; ao=mix(1.,.3,smoothstep(${f(L.R - L.FIRE.breastD - .1)},${f(L.R - L.FIRE.breastD + .2)},vP.x)*step(abs(vP.z),${f(L.FIRE.w)}));
    #endif
  #elif KIND==4
    // Wide oak boards, worn pale where feet go, darker at the wall; the rugs are woven into the same pass.
    vec2 p=vP.xz; vec2 bu=vec2(p.x*.38,p.y*.38); float row=floor(p.y/.26); bu.x+=h11(row)*7.; vec3 bd=pow(texture(uDiff,bu.yx).rgb,vec3(2.2)); { float tl=dot(bd,vec3(.33)); bd=mix(bd,vec3(tl),.25)*mix(.16,clamp(tl,.1,.24),.4)/max(tl,.004); } vec2 t=texture(uNor,bu.yx).rg*2.-1.; float l=dot(bd,vec3(.33)); float r0=length(p);
    alb=mix(vec3(l),bd,.7)*vec3(1.05,.86,.66)*.95*(.88+.24*nz(p*vec2(.13,.9)).r); float gap=smoothstep(.006,.0,abs(fract(p.y/.26)-.5)-.494); alb*=1.-.65*gap; float lane=smoothstep(${f(L.R - .3)},${f(L.R - 2.)},r0); alb*=mix(.8,1.,lane); rough=.5+.12*nz(p*3.).g+l*.3; n=normalize(vec3(t.y*.18,1.,t.x*.18)); refl=.5;
    // The carpet (B5 c27): one round faded carpet on the open floor, a ring of small stars between two gold lines.
    { float e=r0/${f(L.CARPET.r)}; if(e<1.){ float an=atan(p.y,p.x), th=nz(p*vec2(5.,9.)).r, worn=smoothstep(.45,.85,nz(p*.22+2.).g*.6+nz(p*1.1).r*.4); vec3 rgc=vec3(.05,.028,.07);
      float b1=smoothstep(.010,.004,abs(e-.935)), b2=smoothstep(.007,.003,abs(e-.855)), band=step(.862,e)*step(e,.928); float kk=an*52./6.2832; vec2 sc=vec2((fract(kk)-.5)*1.9,(e-.895)/.03*.5); float star=smoothstep(.3,.2,length(sc)*(1.+.3*cos(atan(sc.y,sc.x)*5.+1.57)));
      rgc=mix(rgc,vec3(.30,.21,.085),max(max(b1,b2),star*band*.85));
      float med=smoothstep(.014,.004,abs(e-.26))*.6+smoothstep(.26,.24,e)*smoothstep(.16,.05,abs(fract(an*16./6.2832)-.5))*smoothstep(.04,.14,e)*.12+smoothstep(.012,.004,abs(e-.56))*.45; rgc=mix(rgc,vec3(.24,.17,.08),med);
      rgc=mix(rgc,vec3(.07,.05,.06),worn*.55); vec2 knot=fract(p*vec2(140.,110.)); float kd=smoothstep(.004,.0015,fwidth(p.x)); float pile=mix(1.,.72+.56*(1.-length(knot-.5)*1.3),kd);
      alb=rgc*(.72+.5*th)*pile*1.3; rough=.96; refl=0.; n=normalize(vec3((nz(p*1.3).r-.5)*.2,1.,(nz(p*1.3+.5).g-.5)*.2)); ao*=mix(1.,.78,smoothstep(.965,1.,e)); } }
    ao*=1.-.35*smoothstep(${f(L.R - .45)},${f(L.R)},r0);
  #elif KIND==5
    // velvet on the chairs' seats and backs
    { vec2 u=(abs(gn.y)>.6?vL.xz:abs(gn.x)>.6?vL.zy:vL.xy)*1.9; vec4 cn=texture(uCloth,u); vec2 t=cn.rg*2.-1.; vec3 T=normalize(cross(gn,vec3(0.,1.,.01))),B=cross(T,gn); n=normalize(gn+(T*t.x+B*t.y)*.6); vec3 b=TINT; float fd=smoothstep(.45,.8,nz(vL.xy*2.3).r); { vec2 bq=u*1.45; bq.x+=.5*floor(bq.y); float bt=length(fract(bq)-.5); alb=b*(.8+.35*mid)*mix(1.,1.3,fd*.5)*(.6+.4*smoothstep(.0,.33,bt)); n=normalize(n+(T*(fract(bq.x)-.5)+B*(fract(bq.y)-.5))*smoothstep(.4,.0,bt)*1.1); } float fz=pow(1.-max(dot(n,v),0.),2.2); sheen=(b*1.2+.02)*(.06+fz*.8); rough=.9; }
  #elif KIND==6
    // books: cloth and leather spines in old colours
    float s=vI.x; vec3 pal[6]=vec3[6](vec3(.22,.04,.03),vec3(.06,.08,.04),vec3(.04,.05,.10),vec3(.28,.17,.08),vec3(.09,.04,.06),vec3(.25,.22,.17)); alb=pal[int(s*5.99)]*(.7+.6*fract(s*13.)); float pages=step(abs(vL.x),.47)*step(abs(vL.z),.47)*step(.06,vL.y)*step(vL.y,.94)*step(.5,abs(gn.x)+abs(gn.z))*step(.46,max(abs(vL.x),abs(vL.z))); alb=mix(alb,vec3(.6,.52,.38),pages); rough=.75;
  #elif KIND==7
    // parchment, some of it written on
    { vec2 q=vUv2; alb=vec3(.60,.50,.34)*(.78+.3*nz(q*3.+vI.y*7.).r); float ink=scrib(q-vec2(.12,.1),.07,vI.y*9.)*step(.12,q.x)*step(q.y,.9)*step(.1,q.y); alb=mix(alb,vec3(.05,.035,.03),ink*.85*step(.5,vI.x)); rough=.9; }
  #elif KIND==15
    // An old portrait in oils under brown varnish. The sitter sleeps: lids are drawn over the painted eyes, and lift when one wakes.
    { vec2 q=vUv2; float sd=vId*7.31, br=sin(uTime*(.5+.22*h11(sd))+sd*5.); vec2 qq=q; float low=smoothstep(.5,1.,q.y); qq.y+=br*.0035*low; qq.x=.5+(qq.x-.5)*(1.-br*.006*low);
      vec3 col=pow(texture(uPaint,vCell.xy+clamp(qq,.004,.996)*vCell.zw).rgb,vec3(2.2)); float wake=uWake[int(vId+.5)], ew=max(vEyeB.x,.004); vec3 skin=vEyeB.yzw;
      for(int e=0;e<2;e++){ vec2 c=e==0?vEyeA.xy:vEyeA.zw; vec2 d=(qq-c)/vec2(ew*.74,ew*.46/1.2); float inside=smoothstep(1.,.4,length(d)); float lidY=mix(1.3,-1.,wake)-.35*d.x*d.x; float lid=inside*smoothstep(lidY+.1,lidY-.1,d.y);
        col=mix(col,skin*(.98-.3*smoothstep(-.9,.45,d.y))*(.92+.16*nz(q*60.).r),lid*.9); float lash=smoothstep(1.05,.7,length(d))*smoothstep(.13,.03,abs(d.y-min(lidY,.42-.3*d.x*d.x)))*smoothstep(1.,.45,abs(d.x)); col=mix(col,skin*.2,lash*.8); col*=1.-.16*inside*smoothstep(.45,.75,d.y)*smoothstep(1.1,.8,d.y); }
      float l=dot(col,vec3(.33)); col=mix(col,vec3(l),.12)*vec3(1.,.86,.64); float vg=smoothstep(.78,.18,length((q-vec2(.5,.42))*vec2(1.,1.05))); col*=.3+.7*vg; col*=mix(1.,.3,smoothstep(.78,1.1,length((q-vec2(.5,.45))*vec2(1.9,1.72))));
      float near=1.-smoothstep(.0015,.006,fwidth(q.x)); float crk=smoothstep(.02,.0,abs(nz(q*vec2(5.,6.)+sd).r-.5))*.5+smoothstep(.015,.0,abs(nz(q*vec2(13.,15.)+sd).g-.5))*.4; col*=1.-.4*crk*near;
      alb=col*1.25; rough=.5+.06*nz(q*3.+sd).r; refl=.3; n=normalize(gn+(vec3(nz(q*38.).r,nz(q*38.+.5).g,.5)-.5)*.05); }
  #elif KIND==16
    // Fawkes. Each feather is its own card: uv.x = u + 2*(part + 16*shade), uv.y from quill to tip (see objects.js for the parts).
    { float id=floor(vUv2.x*.5), u=vUv2.x-2.*id, y=vUv2.y, part=mod(id,16.), jit=floor(id/16.)/16., cx=abs(u-.5)*2.; vec3 col; refl=0.;
      if(part<6.5){ float pt=part>3.5?.35:part>2.5?.86:part>1.5?.80:.55, k=max(0.,(y-pt)/(1.-pt)); float e=sqrt(max(0.,1.-k*k)); if(part>3.5) e=mix(e,1.-k,.25);
        float bl=y*(part>1.5&&part<3.5?46.:15.)-cx*(part>1.5&&part<3.5?3.2:2.6)+jit*9.; e*=1.-.16*step(.80,h11(floor(bl*.5)+jit*31.))*step(.0,u-.5)-.08*fract(bl); if(cx>e) discard;
        float near=1.-smoothstep(.25,.9,fwidth(bl)), barb=mix(.5,abs(fract(bl)-.5)*2.,near);
        if(part<.5) col=mix(vec3(.50,.016,.008),vec3(.80,.075,.018),jit);
        else if(part<1.5) col=mix(vec3(.40,.010,.008),vec3(.70,.045,.014),jit);
        else if(part<2.5) col=mix(mix(vec3(.30,.008,.010),vec3(.46,.016,.010),jit),vec3(.70,.045,.014),smoothstep(.70,1.,y)*.8);
        else if(part<3.5) col=mix(vec3(.80,.20,.015),vec3(1.,.50,.055),smoothstep(.05,.5,y)*(.6+.4*jit));
        else col=mix(vec3(.50,.016,.008),vec3(.70,.050,.014),jit); // neck, head and crown: the body's scarlet
        float root=smoothstep(.02,part>1.5&&part<3.5?.35:.72,y); if(part>2.5&&part<3.5) root=mix(.62,1.,smoothstep(0.,.2,y)); if(part>3.5) root=mix(.62,1.,smoothstep(0.,.6,y));
        col*=mix(.13,1.,root)*(.80+.32*barb); { float rim=smoothstep(.20,.03,e-cx)*smoothstep(.45,.85,y); col*=1.+.4*rim; if(part<1.5) col=mix(col,vec3(1.,.15,.035),rim*(.30+.35*jit)*smoothstep(.56,.40,vL.y)); if(part>5.5) col=mix(col,vec3(1.,.55,.08),smoothstep(.60,.15,e-cx)*smoothstep(.2,.5,y)); } col=mix(col,col*vec3(.50,.40,.35),smoothstep(.12,.04,cx)*(1.-k)*step(part,2.5)*.8); if(part>1.5&&part<2.5) col*=mix(1.,.30,smoothstep(.62,.98,cx)*(1.-k)); if(part>2.5&&part<3.5){ col=mix(col,vec3(1.,.70,.22),smoothstep(.13,.05,cx)*.7); col*=mix(1.,.55,smoothstep(.45,.95,cx)*(1.-k)); }
        vec3 sd=normalize(cross(gn,vec3(0.,1.,.03))); n=normalize(gn+sd*(u-.5)*.5); rough=part>2.5?.46:.6; float fz=pow(1.-max(dot(n,v),0.),2.5); alb=col*.62; sheen=col*(.10+.30*fz); emi=col*.010; }
      else if(part<7.5){ alb=mix(vec3(.16,.006,.004),vec3(.36,.016,.007),smoothstep(.45,.6,vL.y)); rough=.8; col=alb*.5; }
      else if(part<9.5){ col=part<8.5?mix(vec3(.10,.05,.02),vec3(1.,.60,.13),y):mix(vec3(.42,.22,.05),vec3(1.,.58,.12),smoothstep(.3,.7,y)); alb=col*.75; metal=.25; rough=.34; refl=.5; emi=col*.006; }
      else if(part<10.5){ col=vec3(0.); alb=vec3(.004); rough=.18; refl=1.; float gl=smoothstep(.965,.985,dot(n,normalize(v+vec3(0.,.75,0.)+normalize(vec3(-vP.x,0.,-vP.z))*.35))); emi=vec3(1.,.86,.66)*gl*.35; }
      else { col=vec3(.30,.10,.03); alb=col*.8; rough=.5; emi=col*.01; }
      emi+=col*uGlow*(.07+.02*sin(uTime*.85)); sheen*=1.+uGlow; }
  #elif KIND==17
    // what lies in the basin: neither liquid nor gas, bright, always moving
    { vec2 q=vUv2-.5; float r=length(q)*2., a=atan(q.y,q.x); float t1=r*2.6-uTime*.22, t2=-r*3.4+uTime*.3; vec2 q1=mat2(cos(t1),-sin(t1),sin(t1),cos(t1))*q, q2=mat2(cos(t2),-sin(t2),sin(t2),cos(t2))*q; float sw=nz(q1*1.3+3.).r*.6+nz(q2*2.1+7.).g*.4; float wisps=smoothstep(.35,.75,sw); alb=vec3(0.); rough=1.; emi=uPensCol*(.05+.5*wisps*wisps+.6*pow(sw,6.))*(.35+.3*uPens)*(1.-.5*r*r)*.5; }
  #elif KIND==18
    // the Hat: wizard's black gone brown with a thousand years, patched with whatever cloth was to hand, sewn in pale thread. uv.x is how open a fold is to the light, uv.y runs from crown (0) to the brim's torn edge (1).
    { float op=vUv2.x, ev=vUv2.y; vec2 q=vec2(vL.z,vL.y-${f(L.SHELF.y)}); if(ev>.90&&ev-.90>.10*(.25+.75*nz(vec2(atan(vL.z,vL.x+${f(L.SHELF.d / 2 + .03)})*1.9,.3)).g)+.02) discard;
      float c1=nz(q*2.1+vL.x).r, c2=nz(q*9.+vL.x*7.).g; alb=mix(vec3(.048,.038,.033),vec3(.135,.104,.083),smoothstep(.25,.8,c1*.6+c2*.4)); alb=mix(alb,vec3(.20,.16,.12),smoothstep(.62,.80,c2)*.35+smoothstep(.80,1.,op)*.30);
      vec3 T=normalize(cross(gn,vec3(0.,1.,.02))),B=cross(T,gn); vec2 cn=texture(uCloth,vec2(q.x+vL.x,q.y)*5.).rg*2.-1.; n=normalize(gn+(T*cn.x+B*cn.y)*.55);
      float fr=smoothstep(.0,.2,dot(gn,normalize(vec3(-vP.x,.0,-vP.z)))); float thr=0.;
      for(int i=0;i<5;i++){ vec4 pc=i==0?vec4(.098,.196,.030,.027):i==1?vec4(-.062,.214,.034,.026):i==2?vec4(.052,.272,.024,.022):i==3?vec4(.122,.078,.026,.030):vec4(-.160,.028,.046,.032); float an=i==0?.3:i==1?-.22:i==2?.5:i==3?.12:.2; vec3 pcC=i==0?vec3(.135,.140,.082):i==1?vec3(.185,.095,.056):i==2?vec3(.18,.155,.125):i==3?vec3(.115,.122,.150):vec3(.17,.132,.080);
        vec2 d=q-pc.xy; d=mat2(cos(an),-sin(an),sin(an),cos(an))*d; d+=(nz(q*3.3+float(i)).rg-.5)*.014; vec2 dd=abs(d)-pc.zw; float sd=max(dd.x,dd.y), in1=smoothstep(.0012,-.0012,sd)*fr; float wv=.82+.30*step(.5,fract((d.x+d.y)*(i%2==0?95.:0.)+d.y*(i%2==0?0.:120.))); alb=mix(alb,pcC*(.65+.7*c2)*wv,in1); alb*=1.-.72*smoothstep(.0055,.0,abs(sd-.003))*fr;
        float al=dd.x>dd.y?d.y:d.x; float st=smoothstep(.0105,.0085,abs(sd+.001))*smoothstep(.0020,.0010,abs(fract(al/.0135)-.5+.25*(h11(floor(al/.0135)+float(i)*9.)-.5))*.0135)*step(.14,h11(floor(al/.0135)*1.7+float(i)*5.))*fr*step(min(dd.x,dd.y),-.002); thr=max(thr,st); }
      // one long darn up the crown, crossed with stitches
      { float sx=q.x-(.018+.05*(q.y-.12)+.008*sin(q.y*38.)), ok=step(.235,q.y)*step(q.y,.33)*fr; alb*=1.-.8*smoothstep(.004,.001,abs(sx-.04))*ok; thr=max(thr,smoothstep(.010,.008,abs(sx-.04))*smoothstep(.0026,.0015,abs(fract(q.y/.014)-.5)*.014)*ok); }
      alb=mix(alb,vec3(.27,.215,.14)*(.6+.7*c2),thr*.85); alb=mix(alb,vec3(.15,.12,.085),step(1.5,ev)); ao=mix(.18,1.,op); alb*=mix(.25,1.15,op); emi=alb*.024; rough=.95; float fz=pow(1.-max(dot(n,v),0.),2.); sheen=alb*.7*fz; }
  #elif KIND==12
    // Charred logs: black bark split into glowing cracks that breathe with the fire.
    vec2 u=vec2(atan(vL.z-vP.z*0.,vL.y)*.3,vP.z*2.+vP.y)+vI.x; float cr=nz(vP.yz*4.+vP.x*2.).r,cr2=nz(vP.zy*11.+vP.x*5.+3.).g; float crack=smoothstep(.04,.0,abs(cr-.5))+.6*smoothstep(.03,.0,abs(cr2-.5)); alb=vec3(.012,.01,.009)*(.6+.8*nz(vP.zy*7.).r); float under=smoothstep(.55,.25,vP.y)*(.4+.6*smoothstep(-.2,.6,-gn.y+.3)); float pulse=.65+.35*sin(uTime*1.7+vP.z*9.+cr*20.)*sin(uTime*.9+vP.y*7.); emi=vec3(1.8,.42,.06)*crack*(under*1.1+.35)*pulse*uFire*(.6+uFlare); emi+=vec3(.5,.12,.02)*under*smoothstep(.3,.7,cr2)*.25*uFire; rough=.9; ao=.12;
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
${XO_SURF}  sceneLight(vP,n,diff,ldir,lcol,moon);
  #ifdef SOOT
  // the baked probes here sit almost in the flames; the firebox's own faces mostly see them edge-on or from behind the logs
  diff*=.07; lcol*=.1;
  #endif
  #if KIND==4
  { vec2 fu=vP.xz/${f(2 * L.FLOORMAP.r)}+.5; vec4 fm=texture(uFloorMap,fu); fm=fm*fm*uFloorMax; diff=uFireCol*fm.r*uFire*(1.+.15*dot(uSway,vec2(1.)))+uLampCol*fm.g*uLampK+uSkyCol*fm.b*uSkyK+uLampCol*fm.a*uCandle; }
  #endif
  #ifdef XSNOW
  diff+=uSkyCol*xoBlue()*uSkyK*xoCold(vP,gn)+uLampCol*uLampK*xoGlow(vP);
  #endif
  vec3 f0=mix(vec3(.04),alb,metal); float nv=max(dot(n,v),0.); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  { float oK=smoothstep(6.98,7.06,vP.z+gn.z*.14); refl*=mix(1.,.12,oK); rough=mix(rough,max(rough,metal>.5?.6:.36),oK); } /* the room's reflection does not belong on the stair side of the door */
  vec3 c=alb*(1.-metal)*(diff*ao+moon*ao); c+=(lcol*ggx(n,v,ldir,max(rough,.18))*mix(10.,2.5,smoothstep(.42,.78,rough))*ao+moon*6.*ggx(n,v,uMoonDir,max(rough,.2)))*f0; c+=sheen*(diff*ao*.9+lcol*pow(max(dot(n,normalize(ldir+v)),0.),8.)*1.4+moon*.5);
  #if KIND==4
  if(uCapture<.5&&refl>0.){ float dist=length(cameraPosition-vP); vec2 off=n.xz*clamp(4./dist,.15,1.); float lod=rough*8.*clamp(6./dist,.35,1.),sp=rough*.04*clamp(8./dist,.3,1.2); vec2 ru=suv+vec2(dot(off,vec2(viewMatrix[0][0],viewMatrix[2][0])),-dot(off,vec2(-viewMatrix[0][2],-viewMatrix[2][2])))*.2; vec3 r=vec3(0.); float j=ign(gl_FragCoord.xy)-.5; for(int i=0;i<4;i++){ float k=(float(i)-1.5+j)*.5; r+=textureLod(uRefl,ru+vec2(k*sp*.22,k*sp*1.6),lod).rgb; } r/=4.; float fr=.04+.6*pow(1.-nv,4.); c+=r*fr*(1.-rough*.8)*refl; }
  #else
  if(uCapture<.5&&refl>0.){ vec3 rr=reflect(-v,n); c+=textureLod(uEnv,rr,rough*6.).rgb*F*ao*refl; }
  #endif
  #ifdef BLADE
  { vec3 T=normalize(vec3(-vP.z,0.,vP.x)), hh=normalize(ldir+v); float th=dot(T,hh); c+=alb*lcol*pow(max(1.-th*th,0.),24.)*max(dot(n,ldir)*.6+.4,0.)*step(vUv2.x,1.5)*.75; }
  #endif
  #ifdef RUBY
  // light goes in through the top, is thrown about by the cut back and comes out in some facets and not in others
  { vec3 rf=refract(-v,n,.57); float lum=dot(diff+lcol*.5,vec3(.4)); vec3 k1=floor(rf*4.2+vL*9.), k2=floor(rf*9.+vL*22.+n*2.); float a1=h12(k1.xy+k1.z*3.7), a2=h12(k2.yz+k2.x*5.1); float fl=smoothstep(.45,1.,a1)*.9+smoothstep(.80,1.,a2)*2.2; c+=vec3(.95,.012,.035)*(lum*1.1+.010)*(.12+fl); c+=vec3(1.,.35,.30)*(lum*.9+.004)*smoothstep(.955,1.,a2); }
  #endif
  o=vec4(c+emi,1.); }`;

// The view through the glass: the grounds by night or at first light, the forest's edge, the lake, and far off the Quidditch hoops (B5 c37).
export const glassVert = /* glsl */`in float aWin; out vec3 vP; out vec2 vQ; flat out float vW; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vW=aWin; vQ=vec2(uv.x,p.y); gl_Position=projectionMatrix*viewMatrix*p; }`;
export const glassFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec3 vP; in vec2 vQ; flat in float vW; out vec4 o; uniform float uDawn,uDusk;
${XO_GLASS_FN}void main(){ float wa=WA[int(vW+.5)]; float s=atan(sin(atan(vP.z,vP.x)-wa),cos(atan(vP.z,vP.x)-wa))*${f(L.R + .72)}; vec2 q=vec2(s,vP.y);
  vec3 d=normalize(vP-cameraPosition); d.xz+=(nz(q*3.).rg-.5)*.012; d=normalize(d);
  float el=d.y, az=atan(d.z,d.x); if(az<0.) az+=6.2832; float hz=-.07+.05*nz(vec2(az*.6,.2)).r+.03*nz(vec2(az*2.3,.7)).g;
  vec3 sky=mix(vec3(.014,.02,.04),vec3(.045,.065,.12),smoothstep(-.1,.6,el)); float mu=max(dot(d,uMoonDir),0.);
  // first light (B5 c37): a thin cold green low in the east under a sky going grey
  vec3 dawn=mix(vec3(.16,.2,.26),vec3(.05,.07,.12),smoothstep(.0,.7,el)); dawn+=vec3(.42,.62,.44)*exp(-max(el-hz,0.)*9.)*.9+vec3(.8,.75,.45)*exp(-max(el-hz,0.)*30.)*.35; sky=mix(sky,dawn,uDawn);
  // the last of the evening (B5 c27): deep blue, a little warmth low down
  vec3 dusk=mix(vec3(.06,.07,.14),vec3(.02,.03,.08),smoothstep(.0,.6,el))+vec3(.3,.14,.08)*exp(-max(el-hz,0.)*12.)*.35; sky=mix(sky,dusk,uDusk);
  sky+=uMoonCol*(pow(mu,900.)*40.+pow(mu,60.)*.25+pow(mu,6.)*.025)*uMoonK;
  float cl=nz(vec2(az*1.2+uTime*.004,el*3.)).r*.7+nz(vec2(az*3.1-uTime*.006,el*7.)).g*.3; float cm=smoothstep(.5,.78,cl)*.5; sky=mix(sky,sky*.55+vec3(.02,.025,.035)*(1.+pow(mu,6.)*6.*uMoonK)+vec3(.1,.13,.11)*uDawn*.6,cm);
  { vec2 sg=vec2(az*110.,el*110.); vec2 gi=floor(sg); float st=step(.975,h12(gi))*smoothstep(.4,.0,length(fract(sg)-.5-(vec2(h12(gi+3.),h12(gi+7.))-.5)*.5))*smoothstep(hz+.02,hz+.25,el); sky+=vec3(.8,.85,1.)*st*(.5+.8*h12(gi+11.))*(1.-cm*2.)*(1.-uDawn*.85)*(1.-uDusk*.4); }
  // land: far mountains, the forest's ragged edge, the lawns, the lake's glint
  float mt=hz+.05+.05*nz(vec2(az*1.1,.4)).r+.02*nz(vec2(az*5.,.1)).g; vec3 c=sky; vec3 landK=vec3(1.)+uDawn*vec3(5.,7.,6.)+uDusk*vec3(1.5,1.5,2.5);
  if(el<mt) c=mix(vec3(.012,.016,.026),sky,.25)*mix(1.,1.6,uDawn);
  float trees=hz+.012+.016*nz(vec2(az*14.,.3)).r+.01*nz(vec2(az*40.,.9)).g; if(el<trees) c=vec3(.005,.007,.008)*landK;
  #ifdef XM
  trees=xoTrees(az,hz);
  #endif
  if(el<hz-.012){ c=vec3(.008,.012,.010)*landK*(.8+.5*nz(vec2(az*9.,el*30.)).r); float lake=smoothstep(.0,.03,hz-.03-el)*smoothstep(-.4,-.18,el)*smoothstep(.34,.0,abs(az-${f(L.WINS[1].a - .12)})); c=mix(c,(sky*.5+uMoonCol*pow(mu+.05,8.)*.3*(.3+.7*nz(vec2(az*60.,el*200.+uTime*.3)).r)*uMoonK)*(1.+uDawn),lake*.85); }
  // the Quidditch pitch far off: three tall hoops at each end, pale against the dark
  { vec2 pq=vec2((az-${f(L.WINS[2].a - .06)})*26.,(el-hz+.075)*26.); for(int e=0;e<2;e++){ for(int k=0;k<3;k++){ vec2 hc=vec2((e==0?-1.:1.)*1.5+float(k-1)*.16,(k==1?.62:.5)); float ring=smoothstep(.022,.008,abs(length((pq-hc)*vec2(1.,1.))-.055)); float pole=smoothstep(.012,.004,abs(pq.x-hc.x))*step(pq.y,hc.y-.055)*step(.0,pq.y); c+=(vec3(.05,.055,.07)+uMoonCol*.012*uMoonK)*(1.+uDawn*3.)*max(ring,pole); } } }
  c*=mix(.3,.5,uDawn);
  // one lit window far below: the gamekeeper's hut
  vec2 hut=vec2(az-${f(L.WINS[0].a + .1)},el-hz+.11); c+=(vec3(1.8,.8,.25)*smoothstep(.006,.002,length(hut*vec2(1.,1.4)))+vec3(.4,.18,.05)*smoothstep(.035,.0,length(hut))*.3)*(1.-uDawn);
  #ifdef XM
  c=xoOutside(c,sky,d,el,az,hz,mt,cl,mu,q,wa);
  #endif
  // the glass: old and uneven, leaded in diamonds; it catches the room's light
  vec2 g=abs(fract(vec2(q.x+q.y*.58,q.x-q.y*.58)/.21)-.5)*.21; float aa=fwidth(q.x)*1.2; float lead=smoothstep(.006,.009+aa,min(g.x,g.y)); float bar=smoothstep(.01,.016+aa,abs(q.y-${f((L.WINS[0].sill + L.WINS[0].spring) / 2)})); vec3 df,ld,lc,mo; sceneLight(vP,-normalize(vec3(vP.x,0.,vP.z)),df,ld,lc,mo);
  c+=(df*.012+lc*.008)*.6*(.6+.8*nz(q*2.).r); vec3 leadC=vec3(.008,.007,.006)+df*.006; o=vec4(mix(leadC,c,lead*bar),1.); }`;

export const fsVert = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }`;
// Haze: the air over the fire glows, and moonbeams stand in the room where they cross it. The same pass gives the room its soft contact shading.
export const volFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uInvVP,uProj; uniform vec3 uCam; uniform float uFog; uniform vec2 uVRes;
vec3 wp(vec2 u){ float z=texture(uDepth,u).r; vec4 p=uInvVP*vec4(u*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
void main(){ float z=texture(uDepth,vUv).r; vec3 p=wp(vUv),rd=p-uCam; float dist=length(rd); rd/=dist; float j=ign(gl_FragCoord.xy),ao=1.;
  if(z<.99999&&dist<25.){ vec2 px=1./uVRes; vec3 a=wp(vUv+vec2(px.x,0.)),b=wp(vUv-vec2(px.x,0.)),c=wp(vUv+vec2(0.,px.y)),d=wp(vUv-vec2(0.,px.y)); vec3 dx=abs(length(a-uCam)-dist)<abs(length(b-uCam)-dist)?a-p:p-b,dy=abs(length(c-uCam)-dist)<abs(length(d-uCam)-dist)?c-p:p-d,n=normalize(cross(dx,dy)); if(dot(n,rd)>0.) n=-n; float occ=0.;
    for(int i=0;i<AO;i++){ float k=(float(i)+j)/float(AO),an=float(i)*2.39996+j*6.283,R0=mix(.03,.45,k*k); vec2 of=clamp(vec2(cos(an),sin(an))*R0/dist*vec2(uProj[0][0],uProj[1][1])*.5,-.12,.12); vec3 s=wp(vUv+of)-p; float l=dot(s,s); occ+=max(0.,dot(s,n)-.0015*dist-.003)/(l+.008)*smoothstep(.45,.05,l)*sqrt(l+.008); } ao=clamp(1.-occ/float(AO)*2.0,0.,1.); }
  float far=min(dist,20.),T=1.,dt=far/float(STEPS); vec3 L=vec3(0.); float mu=max(dot(rd,uMoonDir),0.),ph=.3+1.8*pow(mu,5.);
  for(int i=0;i<STEPS;i++){ float t=(float(i)+j)*dt; vec3 q=uCam+rd*t; float dn=uFog*(.5+1.*nz(q.xz*.08+vec2(q.y*.1+uTime*.01,-uTime*.014)).r); vec3 u=(q-VMIN)/VSIZE; vec4 wf=texture(uVolF,u),wl=texture(uVolL,u),ws=texture(uVolS,u),wc=texture(uVolC,u); wl*=mix(1.,.12,smoothstep(7.1,7.4,q.z));
    vec3 s=uFireCol*min(wf.a,.06)*uFire*.22+uLampCol*min(wl.a,.08)*uLampK*.2+uPensCol*min(wc.a,.07)*uPens*.35+uSkyCol*ws.a*uSkyK*.12; { vec3 cq=q-uCandlePos; s+=uLampCol*uCandle*.004*exp(-dot(cq,cq)*2.5); } if(length(q.xz)<${f(L.R)}) s+=uMoonCol*uMoonK*moonIn(q)*ph*.38;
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

// Glass that is only its reflections: the sword's case, the bell over the spinning top, the lamps' chimneys.
export const sheenFrag = /* glsl */`in vec3 vP,vN; out vec4 o; uniform samplerCube uEnv; uniform float uCapture,uPens,uTime; uniform vec3 uPensCol;
void main(){ if(uCapture>.5) discard; vec3 v=normalize(cameraPosition-vP),n=normalize(vN); if(dot(n,v)<0.) n=-n; float fr=.04+.9*pow(1.-max(dot(n,v),0.),3.5); vec3 c=textureLod(uEnv,reflect(-v,n),1.5).rgb*fr*1.1;
  #ifdef CASE
  // the sliver of light from the cabinet across the room dances on this glass (B4 c30)
  { vec2 w=vec2(vP.y*11.+sin(uTime*.9)*1.3+sin(uTime*2.3)*.4,dot(vP.xz,vec2(.7,.7))*7.+cos(uTime*.7)); float cau=pow(max(0.,sin(w.x+sin(w.y*1.7+uTime*.6))*.5+.5),7.); c+=uPensCol*cau*(.003+.02*uPens)*fr*4.; }
  #endif
  o=vec4(c,0.); }`;
// Small puffs of smoke from the instruments that breathe them (B2 c12).
export const puffVert = NOISE_LIB + `in vec4 aPos; in vec3 aR; out float vA; uniform float uPxH,uWhirr; void main(){ float life=2.6+aR.x*1.6, t=mod(uTime*(.7+aR.y*.3)+aR.z*life,life), k=t/life; vec3 p=aPos.xyz+vec3(sin(t*1.7+aR.x*20.)*.03*k,t*.11+k*k*.08,cos(t*1.3+aR.y*20.)*.03*k); vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.2); gl_PointSize=clamp((.02+.07*k)*px,1.,90.); vA=smoothstep(0.,.12,k)*(1.-k)*(1.-k)*uWhirr*step(aR.z,.75); if(vA<.004) gl_Position=vec4(2.,2.,2.,1.); }`;
export const puffFrag = `in float vA; out vec4 o; uniform vec3 uFireCol,uLampCol,uSkyCol; uniform float uFire,uLampK,uSkyK; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); float ringK=smoothstep(1.,.5,r)*smoothstep(.0,.6,r)*.7+smoothstep(1.,.0,r)*.3; vec3 l=uFireCol*uFire*.02+uLampCol*uLampK*.03+uSkyCol*uSkyK*.05+vec3(.012); o=vec4(l*ringK*vA*1.3,0.); }`;
