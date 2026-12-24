// Shaders for the Hall's Christmas things. They borrow the Hall's own light, so candles, torches and moon fall on them as on the stone.
export const shaders = (NOISE, LIGHT) => {
  const SOFT = NOISE + LIGHT + `
vec3 soft(vec3 p,vec3 n){
  if(p.z>.35) return entranceLight(p,n)*.75+portalLight(p,n)+localLight(p,n);
  vec3 q=(p+n*.5-VMIN)/VSIZE; vec4 w=texture(uVolW,q),c=texture(uVolC,q); float e=max(0.,w.a+2.*dot(w.xyz,n)); e*=.35+e*e*.55/(e*e*.35+1.);
  return uWarm*e+uCold*max(0.,c.a+2.*dot(c.xyz,n))*1.3+localLight(p,n)*.8; }`;
  return {
    greenVert: SOFT + `
in vec2 aUv; in vec4 aK; out vec2 vUv; out vec3 vL; out vec4 vK; out float vOut; uniform float uSway;
void main(){ vec4 p=instanceMatrix*vec4(position,1.); vec3 n=normalize(mat3(instanceMatrix)*normal); p.y+=.012*sin(uTime*.7+aK.z*40.+p.z)*position.x*uSway;
 vUv=aUv; vK=aK; vK.x*=mix(.45,1.,smoothstep(-.35,.25,dot(normalize(cameraPosition-p.xyz),n))); vOut=clamp(length(position.xz),0.,1.); vL=soft(p.xyz,n); gl_Position=projectionMatrix*viewMatrix*p; }`,
    // aK: frost, own candle glow, random, kind of light (0 plain, 1 red berries)
    greenFrag: `in vec2 vUv; in vec3 vL; in vec4 vK; in float vOut; out vec4 o; uniform sampler2D uGreen; uniform float uTime;
void main(){ vec4 t=texture(uGreen,vUv); vec2 dx=dFdx(vUv)*vec2(512.,768.),dy=dFdy(vUv)*vec2(512.,768.); float lod=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy)))); float a=t.a*(1.+lod*.42); if(a<.32) discard;
 bool fir=vUv.y<.3334||vUv.y>.6667; vec3 c=pow(t.rgb,vec3(2.2)); bool mis=!fir&&vUv.x>.5; c=mix(vec3(dot(c,vec3(.3,.6,.1))),c,fir?.55:mis?.45:.72)*(fir?mix(vec3(.62,.80,.74),vec3(1.05,1.,.72),vK.z):vec3(.9)); float in_=fir?mix(.22,1.,vOut*vOut):1.;
 float fr=vK.x*(fir?smoothstep(.36,.80,vOut+t.g*.75-.24):.5); c=mix(c,vec3(.72,.87,1.06)*(.30+t.g*1.60),fr*.84);
 vec3 l=vL*in_*(mis?.6:1.)+vec3(1.,.50,.17)*vK.y*in_*(.80+.12*sin(uTime*5.+vK.z*60.));
 l=mix(l,vec3(.86,.96,1.14)*dot(l,vec3(.45,.45,.10)),min(1.,fr*1.1)); vec3 k=c*l*2.05; if(!fir&&t.r>t.g*1.9) k+=vec3(.55,.035,.012)*t.r*(.35+vK.w);
 o=vec4(k,clamp((a-.32)*3.+.35,0.,1.)); }`,
    solidVert: SOFT + `
#ifndef OWL
#define OWL 0
#endif
in vec3 aC; out vec3 vL,vC,vN2,vP,vO; void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vO=position;
#if OWL==1
 if(aC.r<-2.5) vO/=1.10;
#endif
#if OWL==2
 vO=position/vec3(.40,.36,.40); if(aC.r<-2.5) vO.y-=.335;
#endif
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=normalize(mat3(instanceMatrix)*n);
#endif
 p=modelMatrix*p; n=normalize(mat3(modelMatrix)*n); vP=p.xyz; vN2=n; vC=aC;
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
 vL=soft(p.xyz,n); gl_Position=projectionMatrix*viewMatrix*p; }`,
    solidFrag: `
#ifndef OWL
#define OWL 0
#endif
#if defined(SNOW)||defined(FOOD)
 float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5); return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y); }
#endif
in vec3 vL,vC,vN2,vP,vO; out vec4 o; uniform float uShine; uniform samplerCube uEnv;
#if OWL>0
 float hs(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5); }
 // One feather of an overlapping coat: x across -.5 to .5, y 0 at its root to 1 at its tip, then a number of its own.
 vec3 quill(vec2 p){ float r=floor(p.y); p.x+=.5*mod(r,2.); return vec3(fract(p.x)-.5,fract(p.y),hs(vec2(floor(p.x),r))); }
 vec3 plumage(float part,vec3 q){
#if OWL==2
  vec3 bk=vec3(.215,.165,.120),br=vec3(.52,.46,.37),dk=vec3(.050,.036,.024),fc=vec3(.50,.45,.37);
#else
  vec3 bk=vec3(.36,.235,.105),br=vec3(.66,.53,.33),dk=vec3(.085,.052,.026),fc=vec3(.72,.65,.50);
#endif
  if(part>2.5){ float s=q.z<0.?-1.:1.; vec2 e=vec2((q.z-s*.040)/.060,(q.y+.004)/.070); float d=length(e),a=atan(e.y,e.x*s); vec3 f=quill(vec2(atan(q.z,q.y+.02)*9.,-q.x*75.+q.y*30.)); vec3 crown=mix(mix(bk,dk,.25+.45*f.z),br,smoothstep(.22,.05,length(f.xy-vec2(0.,.7)))*.8);
   if(q.x<.012) return crown; float ed=.05*sin(a*23.+s)+.03*sin(a*41.); vec3 disc=fc*(.86+.14*sin(a*46.)*smoothstep(.3,.9,d)); disc=mix(disc,bk*.75,smoothstep(.62,.30,d+ed)*.85); disc=mix(disc,fc*1.08,smoothstep(.017,.007,abs(q.z)-.10*max(0.,q.y))); vec3 c=mix(disc,dk*.8,smoothstep(.90,.99,d+ed)); return mix(c,crown,smoothstep(1.10,1.22,d+ed)); }
  if(part>1.5){ float t=clamp((q.y+.05)/.33,0.,1.); vec3 f=quill(vec2(q.x*62.+q.z*20.,-q.y*46.)); vec3 up=mix(bk,dk,.15+.4*f.z); up=mix(up,dk,smoothstep(.30,.46,length(vec2(f.x,(f.y-.45)*.55)))*.8); up=mix(up,br,smoothstep(.16,.06,length(f.xy-vec2(0.,.72)))*step(.45,f.z)); float l=q.x*75.+q.z*75.+q.y*16.,lf=abs(fract(l)-.5); vec3 lo=mix(bk,dk,.55*smoothstep(-.2,.35,sin(q.y*190.+floor(l)*1.7))); lo=mix(lo,dk*.6,smoothstep(.36,.49,lf)); return mix(lo,up,smoothstep(.42,.52,t)); }
  float w=atan(q.z,q.x); vec3 f=quill(vec2(w*5.6,-q.y*38.)); vec3 back=mix(mix(bk,dk,.2+.4*f.z),dk,smoothstep(.32,.48,length(vec2(f.x,(f.y-.45)*.6)))*.7); vec3 fr=br*(.88+.2*f.z); fr=mix(fr,dk*1.6,smoothstep(.20,.08,abs(f.x+.1*(f.z-.5))+.10*abs(f.y-.4))*smoothstep(.0,.25,f.y)*smoothstep(1.,.6,f.y)*step(.22,f.z)*.85); fr*=1.-.22*smoothstep(.36,.5,abs(f.x)); return mix(back,fr,smoothstep(.10,.45,cos(w)+.1*(f.z-.5))); }
#endif
 void main(){ vec3 n=normalize(vN2),v=normalize(cameraPosition-vP); vec3 C=vC;
#if OWL>0
 if(C.r<-.5) C=plumage(-C.r,vO);
#endif
 vec3 c=C*vL*1.6; float al=1.;
#ifdef FOOD
 float hi=max(max(C.r,C.g),C.b),food=smoothstep(.30,.55,(hi-min(min(C.r,C.g),C.b))/max(hi,.01)); vec2 fp=vO.xz*1.0+vO.y*vec2(.7,-.6); float br=n2(fp*38.),gr=n2(fp*230.);
 n=normalize(n+food*(vec3(gr,n2(fp*230.+7.),n2(fp*230.+19.))-.5)*.35); c*=mix(1.,(.52+.80*br)*(.82+.36*gr),food);
 float up=max(dot(reflect(-v,n),normalize(vec3(.25,1.,.15))),0.); c+=food*vL*vec3(1.,.80,.52)*(.30*pow(up,26.)+.05*pow(up,5.))*(.4+.9*br);
#endif
#ifdef SNOW
 vec2 w=vP.xz; float h=n2(mat2(.8,.6,-.6,.8)*w*5.)*.55+n2(mat2(.3,.95,-.95,.3)*w*17.)*.30+n2(w*61.)*.15; al=smoothstep(.000,.045,vP.y+.034*(h-.5)); c+=C*vec3(.05,.08,.15)*.35; c*=.72+.42*smoothstep(-.2,1.,n.y)*(.93+.14*h);
#endif
 float g=max(max(C.r,C.g),C.b); vec3 e=texture(uEnv,reflect(-v,n)).rgb; float f=.05+.5*pow(1.-max(dot(n,v),0.),4.); c+=mix(vec3(f),C/max(g,.01)*.75,uShine)*e*mix(.6,1.,uShine)*g; o=vec4(c,al); }`,
    // Small hung things as pictures that turn to the eye: aPos xyz + size, aC colour + kind (0 star, 1 icicle, 2 berries, 3 candle)
    hungVert: SOFT + `in vec4 aPos,aC; in float aR; out vec2 vQ; out vec4 vC; out vec3 vL; out float vR; uniform float uPxH;
void main(){ vec3 c=aPos.xyz; vec4 vc=viewMatrix*vec4(c,1.); float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.1), s=max(aPos.w,1.1/px); vec2 q=position.xy; vQ=q; vC=aC; vR=aR; float sq=aC.w<.5?.62+.38*sin(aR*9.+uTime*.25):1.; vec2 k=aC.w<.5?vec2(sq,1.):aC.w<1.5?vec2(.20,1.):aC.w<2.5?vec2(1.):vec2(.22,1.); float a=aC.w<.5?(aR-.5)*.7:0.; q=mat2(cos(a),sin(a),-sin(a),cos(a))*(q*k);
 vc.xy+=q*s; if(aC.w>.5&&aC.w<1.5) vc.y-=s; if(aC.w>2.5) vc.y+=s; vc.xyz*=1.-.05/max(length(vc.xyz),.2); vL=soft(c+vec3(-sign(c.x)*.3,0.,0.),normalize(vec3(-sign(c.x),.3,.3))); gl_Position=projectionMatrix*vc; }`,
    hungFrag: `in vec2 vQ; in vec4 vC; in vec3 vL; in float vR; out vec4 o; uniform float uTime; uniform samplerCube uEnv;
void main(){ vec2 q=vQ; vec3 c;
 if(vC.w<.5){ float a=atan(q.x,q.y), k=6.28318/5., s=abs(mod(a+k*.5,k)-k*.5); vec2 p=length(q)*vec2(cos(s),sin(s)); vec2 A=vec2(1.,0.),B=.42*vec2(cos(k*.5),sin(k*.5)); vec2 e=B-A,w=p-A; if(e.x*w.y-e.y*w.x<0.) discard; float f=step(0.,sin(a*5.+3.14159*0.))*2.-1.; vec3 n=normalize(vec3(q*.8+f*.35*vec2(cos(a),-sin(a)),.75)); vec3 r=reflect(vec3(0.,0.,-1.),n); vec3 e2=texture(uEnv,r.xzy).rgb; c=vec3(1.,.66,.20)*(vL*(.55+.35*f)+e2*1.2+vec3(.18)); c+=vec3(1.6,1.0,.4)*pow(max(0.,sin(uTime*.6+vR*50.)),24.); }
 else if(vC.w<1.5){ float y=q.y*.5+.5, w=.12+.80*y*y*(.8+.2*sin(y*26.+vR*9.)); if(abs(q.x)>w) discard; float u=q.x/w; vec3 rf=texture(uEnv,normalize(vec3(u,.25,-.8))).rgb; c=vec3(.45,.68,1.)*(vL*.35+vec3(.03,.045,.07))*(.35+.9*pow(abs(u),2.))+rf*.8*(.3+abs(u))+vec3(1.)*pow(max(0.,1.-abs(u+.35)*3.5),3.)*(vL*.8+.22); }
 else if(vC.w<2.5){ float b=1e9; vec2 h=vec2(0.); for(int i=0;i<3;i++){ float a=float(i)*2.094+vR*6.; vec2 p=(q-.40*vec2(cos(a),sin(a)))/.52; float d=dot(p,p); if(d<b){b=d;h=p;} } if(b>1.) discard; float z=sqrt(1.-b); c=vec3(.95,.045,.02)*(.35+1.15*z*z+.25*sin(uTime*1.3+vR*40.))+vec3(1.,.55,.35)*pow(max(0.,dot(normalize(vec3(h,z)),normalize(vec3(-.4,.55,.75)))),30.); }
 else { float y=q.y*.5+.5; if(abs(q.x)>.9) discard; c=vec3(.86,.66,.42)*(vL*.6+.05)*(.75+.25*q.x)+vec3(1.6,.62,.16)*exp(-(1.-y)*3.2); }
 o=vec4(c,1.); }`,
    // Lights: aPos xyz + size, aK colour rgb + kind (0 flame, 1 cold glint, 2 gold glint, 3 red glow)
    lampVert: NOISE + `in vec4 aPos,aK; in float aR; out vec4 vK; out float vF; uniform float uPxH,uBobK;
void main(){ vec4 vc=viewMatrix*vec4(aPos.xyz,1.); float t=uTime; vF=1.; if(aK.w<.5) vF=.86+.10*sin(t*8.+aR*60.)+.08*sin(t*13.3+aR*90.); else if(aK.w>3.5) vF=.75+.25*sin(t*9.+aR*60.)*sin(t*5.7+aR*30.); else if(aK.w<2.5){ vec3 d=normalize(cameraPosition-aPos.xyz); vF=pow(max(0.,sin(dot(d,vec3(37.,23.,31.))*2.+aR*200.+t*.35*uBobK)),14.); }
 float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.1); vec3 col=aK.rgb; if(aK.w<.5){ vc.y+=aK.r+aPos.w*.15; col=vec3(1.); } vc.xyz*=1.-(aK.w<.5?.055:.10)/max(length(vc.xyz),.3); gl_Position=projectionMatrix*vc; float s=aPos.w*px, m=aK.w<.5?7.:aK.w>3.5?3.:5.; gl_PointSize=clamp(s,m,90.); float k=min(1.,s/m); vK=vec4(col*mix(.75,1.,k)*smoothstep(.15,.7,-vc.z),aK.w); if(vF<.02) gl_Position=vec4(2.,2.,2.,1.); }`,
    lampFrag: `in vec4 vK; in float vF; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=length(q); if(r>1.) discard; float e=1.-r; vec3 c;
 if(vK.w<.5){ vec2 p=vec2(q.x*5.5,(q.y+.06)*2.6); p.x*=1.+.9*max(0.,-p.y); float b=smoothstep(1.,.25,length(p)); c=mix(vec3(3.2,1.25,.25),vec3(9.,5.8,2.4),b)*b+vec3(1.,.46,.13)*(exp(-r*7.)*.8+.10*e*e); }
 else if(vK.w<2.5){ float x=max(0.,1.-abs(q.x)*9.-abs(q.y)*1.1)+max(0.,1.-abs(q.y)*9.-abs(q.x)*1.1); c=vec3(x*1.4+exp(-r*9.)*2.); }
 else if(vK.w>3.5){ vec2 p=vec2(q.x*2.8+.35*q.y*sin(vF*20.),(q.y+.15)*1.35); p.x*=1.+.9*max(0.,-p.y); float b=smoothstep(1.,.2,length(p)); c=mix(vec3(.05,.16,1.1),vec3(.75,.80,1.2),b*b)*b*.9; }
 else c=vec3(.9*exp(-r*5.)*e);
 o=vec4(c*vK.rgb*vF,0.); }`,
    // Flakes that fall from the enchanted ceiling and are gone before they reach a head; round the front doors, real ones blown in.
    flakeVert: NOISE + `in vec3 aR; out float vA,vS; uniform float uPxH,uSnow,uBobK,uAjar;
void main(){ float t=uTime*mix(.25,1.,uBobK); vec3 p;
#ifdef DOOR
 float k=fract(aR.x+t*(.10+.07*aR.y)); p=vec3(14.4-k*(2.2+3.4*aR.z),mix(.1+3.*aR.y,.02,k*k),11.75+(aR.z*47.-floor(aR.z*47.)-.5)*mix(3.6,6.5,k)+.25*sin(t*1.7+aR.x*40.)); vA=smoothstep(0.,.1,k)*smoothstep(1.,.75,k)*.75*uAjar;
#else
 vec3 b=vec3(17.,14.,17.); vec3 q=aR*b; q.xz+=.45*vec2(sin(t*.55+aR.y*40.),cos(t*.43+aR.x*50.)); q.y-=t*(.42+.30*aR.z); p=mod(q-cameraPosition*vec3(1.,0.,1.)+b*vec3(.5,0.,.5),b)-b*vec3(.5,0.,.5)+cameraPosition*vec3(1.,0.,1.); p.y+=2.3; vA=smoothstep(2.4,4.6,p.y)*smoothstep(16.,12.,p.y)*step(abs(p.x),12.4)*step(p.z,-.8)*step(-71.4,p.z)*min(1.,uSnow*1.1);
#endif
 vec4 vc=viewMatrix*vec4(p,1.); float d=length(vc.xyz); vA*=smoothstep(.5,1.6,d)*smoothstep(13.,8.,d); gl_Position=projectionMatrix*vc; float s=(.009+.012*aR.y*aR.y)*uPxH*projectionMatrix[1][1]/max(-vc.z,.2)*2.; gl_PointSize=clamp(s,2.2,14.); vS=aR.x*6.283; if(vA<.01) gl_Position=vec4(2.,2.,2.,1.); }`,
    flakeFrag: `in float vA,vS; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float a=atan(q.y,q.x)+vS,r=length(q)*(1.+.09*sin(a*3.)+.07*sin(a*5.+vS*3.)); float m=smoothstep(1.,.15,r); if(m<.02) discard; o=vec4(vec3(1.,.90,.80)*m*vA*.62,0.); }`,
    warmVert: `in float aC; out vec3 vQ; void main(){ vQ=vec3(uv*2.-1.,aC); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    warmFrag: `in vec3 vQ; out vec4 o; uniform float uTime; void main(){ float r=dot(vQ.xy,vQ.xy); if(r>1.) discard; float k=(1.-r); o=vec4(vec3(1.,.60,.28)*k*k*k*vQ.z*(.95+.05*sin(uTime*7.)),0.); }`,
    balloonVert: `out vec3 vN2,vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; vN2=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*p; }`,
    balloonFrag: `in vec3 vN2,vP; out vec4 o; uniform vec3 uC; uniform samplerCube uEnv; void main(){ vec3 n=normalize(vN2),v=normalize(cameraPosition-vP); float f=max(0.,dot(n,v)); o=vec4(uC*(.35+.85*f*f)+texture(uEnv,reflect(-v,n)).rgb*.25,1.); }`,
    // uB: where the cracker went off, and how long ago.
    smokeVert: `in vec4 aR; out vec2 vQ; out vec4 vK; uniform vec4 uB; void main(){ float t=uB.w; float g=1.-exp(-t*2.6); float a=aR.x*6.283; float e=aR.y*2.-1.; vec3 d=vec3(cos(a)*sqrt(1.-e*e),e*.6+.35,sin(a)*sqrt(1.-e*e)); vec3 c=uB.xyz+d*(.15+.95*aR.z)*g+vec3(0.,.16*t*(.4+aR.w),0.); float s=(.10+.42*g+.07*t)*(.7+.6*aR.w); vec4 vc=viewMatrix*vec4(c,1.); vc.xy+=position.xy*s; vQ=position.xy; vK=vec4(aR.xw,smoothstep(0.,.05,t)*exp(-t*.62)*smoothstep(.3,1.2,-vc.z),exp(-t*9.)); gl_Position=t>7.?vec4(2.,2.,2.,1.):projectionMatrix*vc; }`,
    smokeFrag: NOISE + `in vec2 vQ; in vec4 vK; out vec4 o; void main(){ float r=length(vQ); vec2 u=vQ*.22+vK.xy*7.; float n=texture(uNoise,u).r*.6+texture(uNoise,u*2.3).r*.4; float a=smoothstep(1.,.1,r+(n-.5)*.9)*vK.z*.34; if(a<.004) discard; vec3 c=mix(vec3(.05,.10,.30),vec3(.26,.38,.72),n)*.55+vec3(3.,1.9,.8)*vK.w; o=vec4(c,a); }`,
    bubbleVert: NOISE + `in vec4 aPos; in vec4 aR; out vec2 vQ; out float vA; uniform float uBobK,uPxH; uniform vec3 uTree;
void main(){ vec3 c=aPos.xyz; float t=fract(aR.x+uTime*uBobK*(.018+.012*aR.y)); vA=1.; if(aR.w>.5){ float k=min(1.,t*1.35), e=k*k*(3.-2.*k); vec3 s=uTree+vec3(-sign(uTree.x)*2.6,1.25,1.2); vec3 d=c-uTree; float a=atan(d.z,d.x)+(1.-e)*(4.+aR.z*2.); float R=length(d.xz)+(1.-e)*.9; vec3 h=uTree+vec3(cos(a)*R,mix(1.3,d.y,e),sin(a)*R); c=mix(s,h,smoothstep(0.,.18,k)); c+=.05*vec3(sin(uTime*1.1+aR.z*30.),cos(uTime*.9+aR.z*20.),0.)*(1.-e); vA=smoothstep(0.,.04,t)*smoothstep(1.,.94,t); }
 vec4 vc=viewMatrix*vec4(c,1.); float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.1); float s=max(aPos.w,1.6/px); vQ=position.xy; vc.xy+=position.xy*s; vc.xyz*=1.-.08/max(length(vc.xyz),.2); gl_Position=projectionMatrix*vc; }`,
    bubbleFrag: `in vec2 vQ; in float vA; out vec4 o; uniform float uTime; uniform samplerCube uEnv; void main(){ float r=length(vQ); if(r>1.) discard; float z=sqrt(1.-r*r); vec3 n=vec3(vQ,z); vec3 e=texture(uEnv,reflect(vec3(0.,0.,-1.),n)).rgb; float rim=pow(r,5.)*smoothstep(1.,.93,r); vec3 c=vec3(1.,.62,.16)*(rim*1.1+.045)+vec3(1.,.8,.45)*(e*.35*(.3+rim)+3.*smoothstep(.17,.05,length(vQ-vec2(-.42,.46)))+.7*smoothstep(.16,.04,length(vQ-vec2(.44,-.5)))); o=vec4(c*vA,0.); }`,
  }; };
