export const NOISE_LIB = /* glsl */`
uniform sampler2D uNoise; uniform float uTime;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec4 nz(vec2 p){ return textureLod(uNoise,p,0.); }
float sdA(vec2 q,float hw,float sp,float ap){ float H=ap-sp,c=(H*H-hw*hw)/(2.*hw),R=hw+c; return q.y<sp?abs(q.x)-hw:length(vec2(abs(q.x)+c,q.y-sp))-R; }
// Coursed blocks with uneven lengths: x distance to joint, y id, z column, w row.
vec4 masonry(vec2 p,float rowH,float wid){
  p.y+=.085*sin(p.y*3.3+.7)+.030*sin(p.y*7.9); p+=(nz(p*.11).rg-.5)*.075+(nz(p*.63).gr-.5)*.020;
  float r=floor(p.y/rowH),a=h11(r*7.13+3.1),W=wid*(.72+.62*a),x=p.x/W+a*9.,i=floor(x);
  float lo=i+(h12(vec2(i,r))-.5)*.46,hi=i+1.+(h12(vec2(i+1.,r))-.5)*.46;
  if(x<lo){ hi=lo; i-=1.; lo=i+(h12(vec2(i,r))-.5)*.46; } else if(x>hi){ lo=hi; i+=1.; hi=i+1.+(h12(vec2(i+1.,r))-.5)*.46; }
  float fy=fract(p.y/rowH); vec2 e=vec2(min(x-lo,hi-x)*W,min(fy,1.-fy)*rowH); const float R=.035; float d=min(min(e.x,e.y),R-length(max(R-e,0.)));
  return vec4(d,h12(vec2(i+31.7,r*1.7)),i,r);
}
float stoneH(vec2 p,vec4 m){
  float k=m.y; vec2 o=vec2(k*7.3,k*3.1); float a=nz(p*.55+o).r-.5,b=nz(p*1.9+o.yx).g-.5,c=nz(p*5.7+o).r-.5;
  float chip=smoothstep(.58,.80,nz(p*1.1+o).g)*smoothstep(.09,.0,m.x);
  float tilt=dot(fract(p*vec2(1.3,2.7))-.5,vec2(k-.5,fract(k*5.)-.5))*.016;
  return smoothstep(.002,.020+.018*k,m.x)*(.030+(k-.5)*.030)+a*.030+b*.011+c*.0045+tilt-chip*.016;
}
`;

export const LIGHT_LIB = /* glsl */`
precision highp sampler3D;
uniform sampler3D uVolW,uVolC; uniform float uFA,uFB,uFT,uOpen,uMoonPow,uStagK,uCrack,uRoomK; uniform vec3 uWarm,uPlum,uCold,uMoonCol,uMoonDir,uStag,uSilver; uniform highp samplerCube uStagMap;
const vec3 VMIN=vec3(-7.8,0.,-19.9), VSIZE=vec3(15.6,6.,23.8);
bool inCor(vec3 p){ return p.z>-.16; }
float winGobo(vec3 p){
  if(p.z<-.2||p.x>7.6) return 0.; float d=(7.6-p.x)/uMoonDir.x,s=.010+d*.0105; vec2 h=vec2(p.z+uMoonDir.z*d-1.9,p.y+uMoonDir.y*d);
  float m=smoothstep(s,-s,sdA(h,.95,2.6,3.9))*smoothstep(-s,s,h.y-1.); m*=h.y<3.15?smoothstep(.03-s*.3,.03+s,abs(h.x)):1.;
  float r=abs(length(h-vec2(0.,3.38))-.2); m*=smoothstep(.02-s*.3,.02+s,r); vec2 g=abs(fract(vec2(h.x+h.y*.62,h.x-h.y*.62)/.24)-.5)*.24; m*=mix(.62,1.,smoothstep(.0,.012+s*.6,min(g.x,g.y)));
  return m;
}
float stagVis(vec3 p,vec3 n){ vec3 d=p+n*.05-uStag; float l=length(d); vec3 u=normalize(cross(d,vec3(.31,.9,.17))),w=normalize(cross(d,u)); float v=0.; for(int i=0;i<SVT;i++){ float a=float(i)*2.4+.6,r=.030*l*sqrt((float(i)+.5)/float(SVT)); v+=step(l-.07-.015*l,texture(uStagMap,d+(u*cos(a)+w*sin(a))*r).r*24.); } return v/float(SVT); }
vec3 stagLight(vec3 p,vec3 n,out vec3 L){ L=vec3(0.,1.,0.); if(uStagK<.002) return vec3(0.); vec3 d=uStag-p; float q=dot(d,d); L=d/sqrt(q); float nl=max(dot(n,L)*.88+.12,0.); if(nl<=0.) return vec3(0.); return uSilver*uStagK*nl/(q*.62+.75)*stagVis(p,n); }
vec3 polyEdge(vec3 a,vec3 b){ float c=clamp(dot(a,b),-.9999,.9999),th=acos(c); return cross(a,b)*(th/max(sin(th),1e-4)); }
float rectE(vec3 p,vec3 n,vec2 x,vec2 y,float z){ vec3 a=normalize(vec3(x.x,y.x,z)-p),b=normalize(vec3(x.y,y.x,z)-p),c=normalize(vec3(x.y,y.y,z)-p),d=normalize(vec3(x.x,y.y,z)-p); return max(0.,-dot(polyEdge(a,b)+polyEdge(b,c)+polyEdge(c,d)+polyEdge(d,a),n)*.1591549); }
vec3 doorSpill(vec3 p,vec3 n){ vec3 q=vec3(p.xy,max(p.z,.02)); float e=0.; if(uOpen>.003){ float x0=mix(.74,-.70,1.-pow(1.-min(uOpen*1.02,1.),1.6)); e=rectE(q,n,vec2(x0,.74),vec2(.01,2.6),-.02)*2.1; }
  vec3 d=vec3(clamp(p.x,-.75,.75),clamp(p.y,.1,2.3),.16)-p; e+=uCrack*.045*max(dot(n,normalize(d))*.7+.3,0.)/(dot(d,d)+.10); return uWarm*vec3(1.,.88,.72)*e; }
void sceneLight(vec3 p,vec3 n,out vec3 diff,out vec3 ldir,out vec3 lcol,out vec3 moon){
  vec3 s=p; bool cor=inCor(p); if(!cor) s.z=min(s.z,-.95);
  vec3 q=(s+n*.15-VMIN)/VSIZE; vec4 w=texture(uVolW,q),c=texture(uVolC,q); float ew=max(0.,w.a+2.*dot(w.xyz,n)),ec=max(0.,c.a+2.*dot(c.xyz,n)); moon=vec3(0.);
  if(cor){ diff=uWarm*ew*uFT*1.25+uCold*(ec+.010*(1.+.5*n.y)); vec3 ds=doorSpill(p,n); diff+=ds; float nl=max(dot(n,uMoonDir),0.); if(nl>0.) moon=uMoonCol*uMoonPow*nl*winGobo(p); vec3 v=w.xyz*uWarm.r*uFT+c.xyz*uCold.b; ldir=normalize(v+n*.002); lcol=uWarm*length(w.xyz)*uFT*1.6+uCold*length(c.xyz)*1.4+ds*.6; }
  else { float e=ew*uFA+ec*uFB; float k=e/(e+.085); diff=(mix(uPlum*1.35,uWarm,k)*e+uPlum*.019*(1.2+.5*n.y)*(1.+1.1*smoothstep(2.8,5.4,p.y)+.5*smoothstep(-15.,-19.,p.z)))*uRoomK; vec3 v=w.xyz*uFA+c.xyz*uFB; ldir=normalize(v+n*.002); lcol=uWarm*length(v)*1.7*uRoomK; }
}
float ggx(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.04); float d=nh*nh*(a2-1.)+1.; return a2/(3.14159*d*d)*nl/(4.*mix(nl*nv,1.,.25)); }
`;

// Shared by the blank wall, the door that grows in it, and the leaf once it swings.
const DOOR_LIB = /* glsl */`
uniform sampler2D uWallT,uDoorT; uniform float uDoor,uShake,uBreath;
const vec2 DO=vec2(1.3,0.), DS=vec2(2.6,3.3);
vec4 wallT(vec2 p){ return textureLod(uWallT,vec2(p.x/15.+.5,p.y/3.5),0.); }
vec4 doorT(vec2 p){ return textureLod(uDoorT,clamp((p+DO)/DS,.001,.999),0.); }
float thr(vec2 p,vec4 w,float dl){ float k=.30+.40*clamp(p.y/3.1,0.,1.)+.10*(w.g-.5)+(nz(vec2(p.x*1.1,p.y*.16)).r-.5)*.10+(nz(p*1.3).g-.5)*.05; return dl>0.?k-.08:k; }
float breathe(vec2 p){ vec2 q=(p-vec2(0.,1.45))*vec2(.62,.8); return uBreath*.085*exp(-dot(q,q)*1.1); }
// x height, y growth, z ember edge, w distance outside the frame
vec4 grown(vec2 p){
  vec4 w=wallT(p); float id=w.g; float h=w.r+breathe(p)+uShake*.016*sin(uTime*(31.+id*23.)+id*40.);
  #if !defined(PATCH) && !defined(LEAF)
  return vec4(h,0.,0.,1.);
  #endif
  float dl=sdA(p,.74,1.72,2.82),df=dl-.34; float g=0.,e=0.;
  if(uDoor>0.&&df<.02&&p.x>-1.3&&p.x<1.3){ float k=thr(p,w,dl); g=smoothstep(k,k+.085,uDoor); e=4.*g*(1.-g); g*=smoothstep(.032,-.030,df); float sink=smoothstep(k-.16,k-.01,uDoor); float jit=sin(uTime*38.+id*50.)*.006*sink*(1.-g); vec4 d=doorT(p);
    h=mix(h-sink*(dl>0.?-.045:.085)+jit,d.r,g);
    #ifndef LEAF
    if(uDoor>.98) h=mix(.052,h,smoothstep(.0,.008,dl));
    #endif
  }
  return vec4(h,g,e,df);
}`;

export const wallVert = NOISE_LIB + DOOR_LIB + /* glsl */`
out vec3 vP,vT,vB2,vNN; out vec2 vW; flat out float vF;
#ifdef LEAF
in float aF;
#endif
void main(){ vec3 p=position; vW=p.xy; vF=1.; vec3 t=vec3(1.,0.,0.),n=vec3(0.,0.,1.);
  #ifdef LEAF
  vF=aF; vec2 ip=p.xy*vec2(.975,.988)+vec2(0.,.004); if(aF>.5) p.z=doorT(ip).r; else if(aF<-.5){ p.z=-.19-doorT(ip).r; n=vec3(0.,0.,-1.); } else n=normal; p.x+=.74;
  #else
  p.z=grown(p.xy).x;
  #endif
  vec4 w=modelMatrix*vec4(p,1.); vP=w.xyz; vT=mat3(modelMatrix)*t; vB2=mat3(modelMatrix)*vec3(0.,1.,0.); vNN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*w; }`;

export const wallFrag = NOISE_LIB + LIGHT_LIB + DOOR_LIB + /* glsl */`
in vec3 vP,vT,vB2,vNN; in vec2 vW; flat in float vF; out vec4 o; uniform sampler2D uDiff,uNor,uRose,uRoseN; uniform samplerCube uEnv; uniform float uCapture,uInvite,uFlip;
void main(){
  vec2 p=vW; vec3 v=normalize(cameraPosition-vP);
  #ifndef LEAF
  float dl0=sdA(p,.74,1.72,2.82); if(uDoor>.98&&dl0<0.) discard;
  #ifdef PATCH
  if(abs(p.x)>1.295) discard;
  #else
  if(abs(p.x)<1.29&&p.y<3.29) discard;
  #endif
  #endif
  vec4 g; float gx,gy; const float E=.0045;
  #ifdef LEAF
  p=p*vec2(.975,.988)+vec2(0.,.004); g=vec4(doorT(p).r,1.,0.,-.5); gx=doorT(p+vec2(E,0.)).r-doorT(p-vec2(E,0.)).r; gy=doorT(p+vec2(0.,E)).r-doorT(p-vec2(0.,E)).r;
  if(abs(vF)<.5){ gx=gy=0.; }
  #else
  g=grown(p); gx=grown(p+vec2(E,0.)).x-grown(p-vec2(E,0.)).x; gy=grown(p+vec2(0.,E)).x-grown(p-vec2(0.,E)).x;
  #endif
  vec4 w=wallT(p); float id=w.g; vec2 uv=p*(.50+.22*fract(id*9.))+vec2(id*17.3,id*9.1); vec2 dx=dFdx(p)*.6,dy=dFdy(p)*.6;
  vec3 rk=pow(textureGrad(uDiff,uv,dx,dy).rgb,vec3(2.2)); vec2 rn=textureGrad(uNor,uv,dx,dy).rg*2.-1.; float l=dot(rk,vec3(.33));
  vec3 tone=mix(vec3(.88,.92,1.02),vec3(1.10,.98,.84),smoothstep(.2,.8,fract(id*3.7))); vec3 alb=mix(vec3(l),rk,.38)*tone*(.62+.85*id)*1.45;
  float lich=smoothstep(.60,.78,nz(p*.21+.3).r*.7+nz(p*1.7).g*.3); alb=mix(alb,vec3(.10,.105,.075)*(.6+l*4.),lich*.45);
  float run=smoothstep(.54,.80,texture(uNoise,vec2(p.x*.55,p.y*.045)).g*.72+texture(uNoise,vec2(p.x*2.1,p.y*.11)).r*.28); alb*=1.-.55*run*smoothstep(.2,3.4,p.y);
  alb*=mix(.40,1.,smoothstep(.0,.9,p.y+nz(p*.4).r*.5-.2)); float jt=smoothstep(.016,.002,w.b); alb=mix(alb,vec3(.085,.078,.066)*(.5+l*5.),jt*.8); float rough=.86-.18*lich,ao=mix(1.,.38,jt*(1.-g.y)),metal=0.; float nk=.55;
  if(g.y>.001||vF<.5){ vec4 d=doorT(p); vec3 stA=pow(texture(uDiff,p*.8+.4).rgb,vec3(2.2)); float sl=dot(stA,vec3(.33)); vec3 fr=vec3(.155,.145,.130)*(.45+sl*4.2)*(.8+.4*nz(p*.6).r); vec3 wd=pow(texture(uRose,vec2(p.x*.62+d.a*.37,p.y*.40)).rgb,vec3(2.2)); wd=mix(vec3(dot(wd,vec3(.33))),wd,.62)*vec3(.66,.50,.38)*(1.05+.35*(nz(p*vec2(3.,.4)).r-.5));
    float isW=smoothstep(.35,.65,d.g)*step(d.g,1.5); vec3 da=mix(fr,wd,isW); float crev=smoothstep(.0,.010,abs(d.b)); da*=mix(.35,1.,crev); float cav=clamp(1.+(d.r-(doorT(p+vec2(.02,0.)).r+doorT(p-vec2(.02,0.)).r+doorT(p+vec2(0.,.02)).r+doorT(p-vec2(0.,.02)).r)*.25)*38.,.35,1.25); da*=mix(1.,cav,.8);
    if(d.g>1.5){ da=vec3(.55,.36,.14); metal=1.; } alb=mix(alb,da,g.y); rough=mix(rough,mix(.74,.27+.22*nz(p*vec2(5.,1.1)).r,isW),g.y); ao=mix(ao,1.,g.y); nk=mix(nk,mix(.40,.05,isW),g.y); if(d.g>1.5) rough=.32; }
  vec3 N=normalize(vNN),T=normalize(vT),B=normalize(vB2); float sg=vF<-.5?-1.:1.; vec3 n=normalize(N+T*(-gx/(2.*E)*sg*(vF<-.5?1.:1.)+rn.x*nk)+B*(-gy/(2.*E)+rn.y*nk)); if(vF<-.5) n=normalize(N+T*(-gx/(2.*E))+B*(-gy/(2.*E))); if(abs(vF)<.5) n=N*(gl_FrontFacing?1.:-1.);
  vec3 diff,ldir,lcol,moon,SL,lq=vP;
  #ifdef LEAF
  // The carved face keeps the corridor's light while the leaf swings into the room; switching at the threshold cut a dark patch across it.
  if(vF>-.5) lq.z=max(lq.z,.06);
  #endif
  sceneLight(lq,n,diff,ldir,lcol,moon); vec3 st=stagLight(vP,n,SL);
  #ifdef LEAF
  if(vF>-.5){ float away=1.-smoothstep(.25,.9,uOpen); diff/=1.+1.5*max(uCrack-.16,0.); diff*=mix(.25,1.,away); lcol*=mix(.3,1.,away); moon*=away; if(vP.z<-.2){ vec3 d2,l2,c2,m2; sceneLight(vP,n,d2,l2,c2,m2); diff=mix(d2,diff,away); lcol=mix(c2,lcol,away); ldir=normalize(mix(l2,ldir,away)); } }
  #endif
  #if SSH>0 && !defined(LEAF)
  if(vP.z>-.16&&uFlip>0.){ vec3 L2[2]; L2[0]=uMoonDir; L2[1]=normalize(vec3(-5.2,2.4,3.1)-vP); float s0=1.,s1=1.,hh=g.x; for(int i=1;i<=SSH;i++){ float k=float(i)/float(SSH); k*=k*.34; vec2 a=L2[0].xy/max(L2[0].z,.2)*.5*k; vec2 b=L2[1].xy/max(L2[1].z,.12)*.35*k; s0=min(s0,1.-smoothstep(.0,.008,wallT(p+a).r-hh-.5*k)); s1=min(s1,1.-smoothstep(.0,.010,wallT(p+b).r-hh-.35*k)); } moon*=mix(s0,1.,g.y); diff*=mix(mix(.62,1.,s1),1.,g.y); }
  #endif
  vec3 f0=mix(vec3(.04),alb,metal); float nv=max(dot(n,v),0.); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 c=alb*(1.-metal)*((diff)*ao+moon+st)+(lcol*ggx(n,v,ldir,max(rough,.16))*(rough<.5?4.5:2.)*ao+moon*5.*ggx(n,v,uMoonDir,max(rough,.2))+st*9.*ggx(n,v,SL,max(rough,.2)))*f0;
  if(uCapture<.5&&rough<.6){ vec3 rr=reflect(-v,n); if(inCor(lq)){ float mw=smoothstep(.75,.98,dot(rr,normalize(vec3(7.6,2.6,1.9)-vP))),tc=.5*smoothstep(.80,1.,dot(rr,normalize(vec3(-5.2,2.4,3.1)-vP))); c+=F*(vec3(.25,.36,.6)*mw*1.3+uWarm*tc*1.2*uFT+diff*.7); } else c+=textureLod(uEnv,rr,rough*6.).rgb*F*.9; }
  // Light behind the stone: first in the mortar, then along the arch as it draws itself, then at the edge of the change.
  float tv=.75+.25*sin(uTime*7.+p.y*5.)*sin(uTime*11.3+p.x*9.); vec3 em=vec3(1.,.43,.10); vec2 cq=(p-vec2(0.,1.4))*vec2(.6,.7);
  #ifndef LEAF
  c+=em*jt*(1.-g.y)*(uBreath*.16+uShake*.035)*exp(-dot(cq,cq)*1.6);
  float front=smoothstep(.0,.30,uDoor)*3.35; float rise=smoothstep(front,front-.18,p.y+abs(nz(p*.9).r-.5)*.3); float od=abs(g.w+.015+(nz(p*2.1).r-.5)*.030); float line=exp(-od*210.)*1.+exp(-od*24.)*.10; float live=uDoor>0.?rise*(1.-smoothstep(.62,.98,uDoor)):0.;
  float inJ=step(g.w,.0)*smoothstep(.012,.002,w.b)*(1.-g.y); c+=em*live*tv*(line*4.2+inJ*.55*smoothstep(.12,.42,uDoor)); float v1=abs(nz(p*vec2(.9,.55)+.2).r-.5),v2=abs(nz(p*vec2(1.9,1.1)+.6).g-.5); float ev=smoothstep(.030,.0,v1)+.7*smoothstep(.028,.0,v2)+.5*jt; c*=1.-.35*g.z; c+=em*smoothstep(.10,.9,g.z)*(.05+2.1*ev)*tv*step(.001,uDoor);
  #endif
  float foot=exp(-max(p.y,0.)*42.)*(1.-uOpen)*smoothstep(.8,1.,uDoor)*smoothstep(.02,-.02,sdA(p,.74,1.72,2.82)); c+=em*foot*1.6; if(metal>.5) c+=em*uInvite*.25;
  o=vec4(c,1.); }`;

export const wallBake = NOISE_LIB + /* glsl */`in vec2 vUv; out vec4 o; void main(){ vec2 p=vec2((vUv.x-.5)*15.,vUv.y*3.5); vec4 m=masonry(p,.335,.66); o=vec4(stoneH(p,m),m.y,m.x,0.); }`;
export const doorBake = NOISE_LIB + /* glsl */`in vec2 vUv; out vec4 o;
float bx(vec2 p,vec2 a,vec2 b){ vec2 c=(a+b)*.5,h=(b-a)*.5,q=abs(p-c)-h; return length(max(q,0.))+min(max(q.x,q.y),0.); }
float bead(float d,float at,float r){ float k=(d-at)/r; return abs(k)<1.?sqrt(1.-k*k)*r:0.; }
void main(){ vec2 p=vUv*vec2(2.6,3.3)-vec2(1.3,0.); float d=sdA(p,.74,1.72,2.82),h=0.,m=0.,a=0.;
  if(d>0.){ h=.052; h=max(h,.05+bead(d,.045,.045)*1.0); h=max(h,.055+bead(d,.135,.038)*1.25); h-=smoothstep(.012,.0,abs(d-.092))*.035; h-=smoothstep(.014,.0,abs(d-.182))*.04; h+=smoothstep(.19,.21,d)*.028; h=max(h,.06+bead(d,.285,.05)*1.15);
    float s=p.y<1.72?p.y/.36:atan(p.y-1.72,abs(p.x)+.22)*4.6+4.78; float j=abs(fract(s)-.5); h-=smoothstep(.485,.497,j)*.014; a=h11(floor(s)+sign(p.x)*9.); h+=(nz(p*1.7).r-.5)*.008+(a-.5)*.006; h*=smoothstep(.345,.315,d)*.6+.4; }
  else { m=1.; h=-.055; vec2 q=vec2(abs(p.x),p.y); float pn=1e3; pn=min(pn,bx(q,vec2(.055,.13),vec2(.625,.60))); pn=min(pn,bx(q,vec2(.055,.72),vec2(.625,1.40))); float t=max(max(d+.115,.055-q.x),1.60-q.y); pn=min(pn,t); a=floor(p.x*.0)+step(pn,0.)*(1.+floor(p.y*1.3)+step(0.,p.x)*3.);
    if(pn<0.){ float e=-pn; h-=.026*smoothstep(0.,.012,e); h+=bead(e,.020,.012)*1.; h+=.024*smoothstep(.045,.115,e); } else { h+=bead(pn,.010,.007); }
    float rr=length(q-vec2(0.,1.50)); float an=atan(p.x,p.y-1.5); float mid=bx(p,vec2(-.62,1.445),vec2(.62,1.555)); if(mid<0.){ h-=.008; vec2 c=vec2((fract(p.x/.1+.5)-.5)*.1,p.y-1.5); float f=abs(c.x)+abs(c.y); h+=bead(f,.0,.040)*.45; h-=smoothstep(.008,.0,abs(f-.026))*.004; }
    h-=smoothstep(.004,.0,abs(d+.006))*.02; vec2 st=vec2(abs(p.x)-.68,fract((p.y-.1)/.22)-.5); st.y*=.22; float sr=length(st); if(sr<.017&&p.y<1.75&&p.y>.12){ h+=sqrt(max(0.,1.-sr*sr/.000289))*.012; m=2.; } }
  o=vec4(h,m,d,a); }`;

export const surfVert = /* glsl */`
out vec3 vP,vN,vL; out vec2 vUv2; out vec3 vS; flat out vec4 vI;
#ifdef USE_INSTANCING
in vec4 aI;
#endif
uniform float uTime,uRip;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vS=vec3(1.); vI=vec4(0.); vUv2=vec2(0.); vL=position;
  vUv2=uv;
  #if KIND==11
  float hang=uv.y, t=uTime, d=uv.x; float w=sin(uv.x*22.+.6)*.030*(.35+hang)+sin(uv.x*47.)*.010*hang; float gust=uRip*sin(uv.x*9.-t*4.2+hang*3.)*.16*hang; p.z-=w+.03+abs(gust)+.012*hang*sin(t*.7+uv.x*6.); n=normalize(vec3(-(cos(uv.x*22.+.6)*.66*(.35+hang)+cos(uv.x*47.)*.47*hang)/6.2-uRip*cos(uv.x*9.-t*4.2+hang*3.)*.23*hang,.02,-1.)); 
  #endif
  #ifdef USE_INSTANCING
  vI=aI; p=instanceMatrix*p; vec3 c0=instanceMatrix[0].xyz,c1=instanceMatrix[1].xyz,c2=instanceMatrix[2].xyz; vS=vec3(length(c0),length(c1),length(c2)); n=mat3(instanceMatrix)*(n/(vS*vS));
  #endif
  p=modelMatrix*p; vP=p.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*p; }`;

export const surfFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`
in vec3 vP,vN,vL,vS; in vec2 vUv2; flat in vec4 vI; out vec4 o; uniform sampler2D uDiff,uNor,uRefl,uFloorMap,uTap,uRug,uLeaN,uWallT; uniform samplerCube uEnv; uniform vec2 uRes,uFloorMax; uniform float uFlip,uCapture,uBreath;
void tri(vec3 p,vec3 n,float s,float k,out vec3 d,out vec3 nn){ vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; p*=s; d=vec3(0.); nn=n;
  if(w.x>.02){ vec2 u=p.zy; d+=texture(uDiff,u).rgb*w.x; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(0.,t.y,t.x)*w.x*k; } if(w.y>.02){ vec2 u=p.xz; d+=texture(uDiff,u).rgb*w.y; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,0.,t.y)*w.y*k; } if(w.z>.02){ vec2 u=p.xy; d+=texture(uDiff,u).rgb*w.z; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,t.y,0.)*w.z*k; } d=pow(d,vec3(2.2)); nn=normalize(nn); }
float scrib(vec2 p,float lh,float seed){ float r=floor(p.y/lh); float y=(fract(p.y/lh)-.5)*lh; float len=.45+.5*h11(r*3.1+seed); float x=p.x; float wrd=step(.30,nz(vec2(x*6.+r*.37+seed,r*.171)).b+.12*step(.2,fract(x*31.+r*.3))); float k=sin(x*330.+r*9.)*.32+sin(x*517.+r*4.)*.26+sin(x*141.+seed)*.2; float d=abs(y-k*lh*.34); return smoothstep(lh*.15,lh*.05,d)*step(x,len)*wrd; }
void main(){
  vec3 v=normalize(cameraPosition-vP),n=normalize(vN); if((gl_FrontFacing?1.:-1.)*uFlip<0.) n=-n;
  #if KIND==11
  n=normalize(vN);
  #endif
  vec3 gn=n,alb=vec3(.3),diff,ldir,lcol,moon,SL,emi=vec3(0.),sheen=vec3(0.); float rough=.8,metal=0.,ao=1.,envK=0.; vec2 suv=gl_FragCoord.xy/uRes; float mid=texture(uNoise,vP.xz*.21+vP.y*.17).r,inl=0.;
  #if KIND==0
    bool co=inCor(vP); vec2 q; vec3 T,B=vec3(0.,1.,0.); float sp=co?3.5:3.35; float along=co?vP.x:vP.z; float ax=co?abs(vP.z-1.8):abs(vP.x);
    if(vP.y>sp-.02&&abs(co?gn.x:gn.z)<.5){ float c=co?.35:.0,R=co?2.15:6.2; if(!co){ float H=2.35; c=(H*H-38.44)/12.4; R=6.2+c; } else { c=(2.25-3.24)/3.6; R=1.8+c; } float s=co?acos(clamp((ax+c)/R,-1.,1.))*R:(6.2-ax+vP.y-sp)*.82; q=vec2(along,sp+s); } else q=vec2(abs(co?gn.x:gn.z)>.5?(co?vP.z:vP.x):along,vP.y);
    T=co?(abs(gn.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.)):(abs(gn.z)>.5?vec3(1.,0.,0.):vec3(0.,0.,1.)); B=normalize(cross(T,gn)); if(B.y<0.) B=-B; q+=co?vec2(3.3,.11):vec2(0.);
    q+=co?vec2(21.,4.1):vec2(5.,0.); vec2 wq=q/vec2(15.,3.5); const float E=.008; vec4 m=texture(uWallT,wq).bgra; float h=texture(uWallT,wq).r,hx=texture(uWallT,wq+vec2(E/15.,0.)).r,hy=texture(uWallT,wq+vec2(0.,E/3.5)).r; float id=texture(uWallT,wq).g; vec2 u=q*(.50+.22*fract(id*9.))+vec2(id*17.3,id*9.1),dx=dFdx(q)*.6,dy=dFdy(q)*.6; if(dot(dx,dx)+dot(dy,dy)>.2){ dx=vec2(.01); dy=dx; } vec3 rk=pow(textureGrad(uDiff,u,dx,dy).rgb,vec3(2.2)); vec2 rn=textureGrad(uNor,u,dx,dy).rg*2.-1.; float l=dot(rk,vec3(.33));
    alb=mix(vec3(l),rk,.42)*mix(vec3(.88,.92,1.02),vec3(1.10,.98,.84),fract(id*3.7))*(.62+.85*id)*1.35; float jt=smoothstep(.016,.002,m.x); alb=mix(alb,vec3(.075,.068,.058)*(.5+l*5.),jt*.8); ao=mix(1.,.42,jt); n=normalize(gn-T*((hx-h)/E)*.9-B*((hy-h)/E)*.9+(T*rn.x+B*rn.y)*.5);
    float run=smoothstep(.52,.80,texture(uNoise,vec2(q.x*.5,q.y*.05)).g); alb*=1.-.5*run; rough=.85; if(!co) if(vP.y>3.36&&abs(gn.z)<.5){ float wr=nz(q*.23+.4).r*.6+nz(q*1.3).g*.4,pt=smoothstep(.66,.50,wr)*(1.-.55*jt)*smoothstep(3.42,3.60,vP.y); vec3 pl=mix(vec3(.125,.045,.135),vec3(.075,.050,.170),nz(q*.10).g)*(.65+l*3.6); alb=mix(alb,pl,pt*.86);
      vec2 cq=vec2(q.x/.72,q.y/.72); cq.x+=mod(floor(cq.y),2.)*.5; vec2 ci=floor(cq),cu=(fract(cq)-.5)*.72; float r=length(cu),an=atan(cu.y,cu.x); float lf=.085*(.52+.48*abs(cos(an*2.))),gd=smoothstep(.006,-.004,r-lf)*step(.014,abs(r-.030))+smoothstep(.005,.0,abs(r-.125))*step(.35,fract(an*2.546)); gd*=smoothstep(.58,.44,nz(q*.9+.7).r*.6+nz(q*3.1).g*.4)*pt; alb=mix(alb,vec3(.62,.40,.15)*(.7+.6*h12(ci)),clamp(gd,0.,1.)*.9); rough=mix(rough,.42,clamp(gd,0.,1.)); }
      alb*=mix(1.,.86,smoothstep(3.6,5.4,vP.y));
    if(!co&&vP.y>2.6){ float s=0.; for(int i=0;i<4;i++){ float z=-4.6-3.6*float(i); vec2 w=vec2(vP.z-z+(nz(vP.zy*.7).r-.5)*.3,vP.y-2.9); s+=exp(-w.x*w.x*9./(1.+max(w.y,0.)))*smoothstep(-.2,.5,w.y)*smoothstep(2.6,.6,w.y); } alb*=1.-.55*min(s,1.)*step(4.8,abs(vP.x)); }
  #elif KIND==1
    vec3 rd; tri(vP,gn,.62,.55,rd,n); float l=dot(rd,vec3(.33)); float co2=abs(fract(vP.y/.56)-.5)*.56; vec4 blk=nz((vec2(floor(vP.y/.56),floor(vP.z/1.8)+floor(vP.x/2.)*7.)+.5)/256.); alb=mix(vec3(l),rd,.35)*vec3(1.02,.98,.93)*(.85+.5*blk.b)*1.25; float j=smoothstep(.012,.002,.28-co2)*step(abs(gn.y),.7); alb*=1.-.62*j; float e=.012; vec3 q=vP*1.7; float fz0=nz(q.zy+q.x).r; n=normalize(n-vec3(nz(q.zy+q.x+e).r-fz0)*1.6); float wear=smoothstep(.55,.75,nz(vP.zy*.9+vP.x).g); alb=mix(alb,alb*1.5+.01,wear*.4); alb*=mix(.45,1.,smoothstep(0.,1.2,vP.y+mid*.6)); rough=.78;
  #elif KIND==2
    vec3 lp=vL; bool hz=false;
    #ifdef CASE
    hz=abs(gn.y)>.5||vL.y>2.88||vL.y<.2||(vL.z<.415&&vL.z>.39&&abs(gn.y)<.5&&abs(vL.x)<1.44&&abs(vL.x)>.045); ao=mix(.28,1.,smoothstep(.05,.40,vL.z)); lp+=vI.x*7.;
    #endif
    vec2 u=abs(gn.x)>.6?lp.zy:(abs(gn.y)>.6?lp.zx:lp.xy); if(hz) u=abs(gn.y)>.6?vec2(lp.z,lp.x):vec2(lp.y,lp.x); u=u*vec2(1.1,.55)+vec2(.2,.1); alb=pow(texture(uDiff,u).rgb,vec3(2.2)); vec2 t=texture(uNor,u).rg*2.-1.; float l=dot(alb,vec3(.33)); alb=mix(vec3(l),alb,.82)*TINT*(.72+.6*nz(u*.7).r); n=normalize(gn+(abs(gn.y)>.6?vec3(t.x,0.,t.y):vec3(t.x,t.y,t.x)*.7)*.22); rough=.36+.25*nz(u*2.).g; envK=.55; float sc=smoothstep(.70,.74,nz(vec2(u.x*9.,u.y*.6)).g); alb=mix(alb,alb*1.8+.004,sc*.5);
  #elif KIND==3
    float tn=nz(vP.xy*1.9+vP.z*1.3).r; alb=mix(vec3(1.,.80,.46),vec3(.46,.31,.16),smoothstep(.45,.8,tn)*.75)*(.70+.35*tn); metal=1.; rough=.20+.22*tn; envK=1.5;
  #elif KIND==4
    alb=vec3(.085,.08,.08)*(.6+.8*nz(vP.xy*2.+vP.z).g); metal=.7; rough=.5; envK=.5;
  #elif KIND==5
    float eg=1.;
    if(vP.z>-.3){ vec4 m=masonry(vP.xz+vec2(40.,7.),.62,1.05); float id=m.y; vec2 u=vP.xz*.42+vec2(id*11.,id*5.); vec3 rk=pow(textureGrad(uDiff,u,dFdx(vP.xz)*.42,dFdy(vP.xz)*.42).rgb,vec3(2.2)); float l=dot(rk,vec3(.33)); alb=mix(vec3(l),rk,.25)*(.5+.8*id)*1.0; float gr=smoothstep(.004,.016,m.x); alb*=mix(.25,1.,gr); rough=mix(.75,.20+.28*nz(vP.xz*.5).r,gr); vec2 t=textureGrad(uNor,u,dFdx(vP.xz)*.42,dFdy(vP.xz)*.42).rg*2.-1.; n=normalize(vec3(t.x*.22+(id-.5)*.03,1.,t.y*.22+(fract(id*7.)-.5)*.03)); float tread=exp(-pow((vP.z-1.8)/.75,2.)); rough=mix(rough,rough*.7,tread); ao=mix(.6,1.,smoothstep(0.,.25,vP.z)*smoothstep(3.6,3.3,vP.z)); }
    else { vec2 p=vP.xz; vec2 u=p.yx/2.7; vec3 bd=pow(texture(uTap,u).rgb,vec3(2.2)); vec2 t=texture(uLeaN,u).rg*2.-1.; float l=dot(bd,vec3(.33)); alb=mix(vec3(l),bd,.6)*vec3(1.15,.80,.56)*1.25*(.7+.6*nz(p*vec2(.9,.13)).r); rough=.22+.30*nz(p*.4).g+l*.5; n=normalize(vec3(t.y*.16,1.,t.x*.16));
      vec2 c=(p-vec2(0.,-9.5))/vec2(3.05,6.3); vec2 a=abs(c); float ed=max(a.x-1.,a.y-1.)*3.05; float fr=step(a.y,1.02)*step(1.,a.y)*step(a.x,.99)*step(.45,fract(p.x*42.+sin(p.x*300.)*.2));
      float sh=smoothstep(.10,.0,ed)*step(0.,ed); ao*=1.-.55*sh;
      if(ed<0.||fr>.5){ vec2 ru=c*.5+.5; vec3 rg=pow(texture(uRug,ru).rgb,vec3(2.2)); float th=nz(p*vec2(5.,9.)).r; vec2 knot=fract(p*vec2(150.,110.)); float kd=smoothstep(.004,.0015,fwidth(p.x)); float pile=mix(1.,.72+.56*(1.-length(knot-.5)*1.3),kd); float worn=smoothstep(.56,.80,nz(p*.16+.2).g*.65+nz(p*.9).r*.35); rg=mix(rg,vec3(dot(rg,vec3(.33)))*vec3(1.3,1.1,.85)+.035,worn*.62); alb=rg*(.72+.5*th)*pile*1.35; if(fr>.5&&ed>=0.) alb=vec3(.30,.25,.17)*(.6+.5*th); rough=.95; eg=0.; n=normalize(vec3((nz(p*1.3).r-.5)*.25+(knot.x-.5)*.3*kd,1.,(nz(p*1.3+.5).g-.5)*.25+(knot.y-.5)*.3*kd)); }
    }
    inl=eg;
  #elif KIND==6
    float s=vI.x,k=fract(s*13.7); vec3 pal[7]=vec3[7](vec3(.19,.035,.030),vec3(.135,.070,.032),vec3(.060,.070,.032),vec3(.030,.040,.085),vec3(.26,.155,.075),vec3(.030,.024,.022),vec3(.095,.030,.075)); vec3 base=pal[int(s*6.99)]; base*=.65+.8*k; vec2 q=vec2((vL.x+.5)*vS.x,vL.y*vS.y); vec2 lu=vec2(q.x*3.+s*9.,q.y*3.+k*5.)+vL.z*.4; float le=dot(texture(uDiff,lu).rgb,vec3(.33)); vec2 ln=texture(uLeaN,lu*1.7).rg*2.-1.; float fb=nz(vec2(q.x*1.3+s*7.,q.y*.9+k)).r; alb=base*(.55+le*2.2)*(.7+.6*fb); float spn=smoothstep(.86,.92,vL.z); rough=.50+.2*fb;
    float scuff=smoothstep(.60,.82,nz(q*4.+s*3.).g+.30*smoothstep(.42,.5,abs(vL.x))+.30*smoothstep(.45,.5,abs(vL.y-.5))); alb=mix(alb,vec3(.22,.15,.09)*(.5+k),scuff*.55); float gilt=0.; n=normalize(gn+(abs(gn.x)>.5?vec3(0.,ln.y,ln.x):vec3(ln.x,ln.y,0.))*.18);
    if(spn>.5&&abs(gn.y)<.6){ float y=vL.y,nb=3.+floor(k*3.); float bf=abs(fract(y*nb)-.5)/nb*vS.y; float band=smoothstep(.0055,.0035,bf)*step(.06,y)*step(y,.94); if(k>.25){ n=normalize(n+vec3(0.,(fract(y*nb)-.5)*band*18.,0.)); alb*=1.+band*.35; gilt=smoothstep(.0012,.0005,abs(bf-.0075))*step(.35,k); } float cell=floor(y*nb+.5); float lab=step(.5,fract(s*37.)); vec2 cu=vec2(vL.x*vS.x,(fract(y*nb+.5)-.5)/nb*vS.y); if(cell==nb-1.&&lab>.5){ alb=mix(vec3(.14,.02,.02),vec3(.02,.04,.03),step(.5,fract(s*71.)))*(.7+.5*fb); } if(cell==nb-1.||cell==1.){ float rows=step(abs(cu.y),.011)*step(abs(vL.x),.34); float tx=step(.52,nz(vec2(vL.x*.9+s*5.,floor(cu.y/.0042)*.131+k)).b)*step(.35,fract(cu.y/.0042)); gilt=max(gilt,rows*tx); } if(cell==2.&&k>.5){ float f=abs(cu.x)+abs(cu.y); gilt=max(gilt,smoothstep(.0012,.0004,abs(f-.007))); } gilt*=smoothstep(.70,.45,nz(q*6.+k).r); alb=mix(alb,vec3(.62,.40,.15),gilt*.85); rough=mix(rough,.34,gilt); }
    if(abs(gn.y)>.75&&vL.z<.93&&abs(vL.x)<.42){ alb=vec3(.34,.27,.17)*(.6+.5*nz(vec2(vL.x*2.,vL.z*.05)).b); rough=.95; } ao=mix(.16,1.,smoothstep(.25,.98,vL.z))*mix(.55,1.,smoothstep(.5,.40,abs(vL.x)))*mix(.5,1.,smoothstep(.0,.05,vL.y)); envK=.16;
  #elif KIND==7
    vec3 P6[6]=vec3[6](vec3(.23,.020,.055),vec3(.115,.030,.150),vec3(.42,.20,.040),vec3(.020,.095,.105),vec3(.33,.065,.028),vec3(.055,.045,.165)); vec3 b=P6[int(vI.x+.5)%6]; vec2 u=vL.xz*(.48+.1*fract(vI.y*3.))+vI.y*3.; float ml=dot(texture(uDiff,u).rgb,vec3(.33)); float pt=smoothstep(.22,.32,ml); vec2 t=texture(uNor,u).rg*2.-1.; mat3 im=mat3(1.); vec2 w=texture(uNoise,vL.xz*.33+vI.y).rg-.5,w2=texture(uNoise,vL.xz*.9+vI.y+.4).rg-.5; n=normalize(gn+vec3(t.x,0.,t.y)*.30+vec3(w.x,0.,w.y)*.55+vec3(w2.x,0.,w2.y)*.28);
    alb=b*mix(.72,1.35,pt)*(.85+.3*mid); rough=mix(.42,.30,pt); ao=mix(.34,1.,smoothstep(-.02,.45,vL.y))*mix(.75,1.,smoothstep(1.05,.8,max(abs(vL.x),abs(vL.z)))); float fz=pow(1.-max(dot(n,v),0.),2.5); sheen=(b*1.6+.05)*(.20+fz*1.6)*(.6+.7*pt); envK=.22; float fade=smoothstep(.60,.78,nz(vL.xz*.2+vI.y).r); alb=mix(alb,alb*1.5+.02,fade*.35);
    #ifdef TRIM
    alb=vec3(.42,.26,.085)*(.55+.6*fract(vL.y*22.+vL.x*31.+vL.z*27.)); rough=.5; sheen=alb*.5; ao=mix(.4,1.,smoothstep(0.,.35,vL.y));
    #endif
  #elif KIND==8
    vec2 u=vUv2*vec2(12.5,2.4); vec2 t=texture(uNor,u*.62).rg*2.-1.; float nrow=texture(uNor,u*.62).b; n=normalize(gn+vec3(t.x,0.,t.y)*.9); float sp=fract(vUv2.x*7.); alb=mix(vec3(.028,.050,.150),vec3(.34,.27,.20),smoothstep(.02,.0,abs(sp-.5)-.11))*(.45+.75*nrow)*(.85+.3*nz(u*.5).r); sheen=alb*.35; rough=.95; ao=.9;
    if((vUv2.x<.035||vUv2.x>.965)&&fract(vUv2.y*15.)>.55) discard;
  #elif KIND==9
    vec2 q=vUv2; float sn=nz(q*.4+.2).r; alb=vec3(.78,.65,.46)*(.72+.36*sn); float ink=0.; alb*=1.-.45*smoothstep(.10,.0,min(min(q.x,1.-q.x),min(q.y,1.-q.y)))*(.4+nz(q*2.).g);
    #ifdef LIST
    vec2 p=vec2((q.x-.10)/.8,q.y); float col=step(.5,p.x); vec2 pp=vec2(fract(p.x*2.)*1.1,q.y); if(q.y>.17&&q.y<.93&&p.x>0.&&p.x<1.) ink=scrib(pp,.042,3.+col*7.)*.9; if(q.y>.06&&q.y<.13) ink=max(ink,scrib(vec2((q.x-.2)*1.1,q.y-.055),.07,9.)); 
    #else
    if(q.x>.10&&q.x<.90&&q.y>.08&&q.y<.92){ vec2 p=vec2((q.x-.1)/.8,q.y); bool fig=q.y>.16&&q.y<.44&&sign(vL.x)>0.; if(fig){ vec2 c=(q-vec2(.5,.30))*vec2(1.,1.4); float r=length(c),a=atan(c.y,c.x); ink=smoothstep(.008,.002,abs(r-.15))+smoothstep(.006,.002,abs(r-.10-.03*sin(a*5.)))+smoothstep(.005,.001,abs(c.x*sin(.6)-c.y*cos(.6)))*step(r,.19); } else ink=scrib(vec2(p.x*.95,q.y),.034,5.+sign(vL.x))*.75; }
    #endif
    alb=mix(alb,vec3(.035,.022,.018),clamp(ink,0.,1.)); rough=.92;
  #elif KIND==11
    vec2 th=vec2(1400.,640.); vec2 cell=floor(vUv2*th*vec2(1.,.5)); cell.x=floor(vUv2.x*th.x+mod(cell.y,2.)*.5); vec2 cu=(cell+.5)/(th*vec2(1.,.5)); float far=smoothstep(.0004,.0022,fwidth(vUv2.x)); vec2 su=mix(cu,vUv2,far); vec4 tx=texture(uTap,su); float hole=smoothstep(.83,.86,nz(vUv2*vec2(2.1,.95)+.13).r*.55+nz(vUv2*vec2(9.,4.)).g*.45); float ed=smoothstep(.985,1.,vUv2.y)*step(.45,fract(vUv2.x*230.)); if(hole>.5||ed>.5||tx.a<.4) discard;
    alb=pow(tx.rgb,vec3(2.2)); float l=dot(alb,vec3(.33)); alb=mix(vec3(l),alb,.80)*3.9+vec3(.040,.032,.020); float yarn=h12(cell*1.31); alb*=.80+.42*yarn; float fd=nz(vUv2*vec2(1.3,.5)).r; alb=mix(alb,vec3(.20,.16,.10)*(l*2.2+.25),smoothstep(.5,.85,fd)*.45); alb*=1.-.5*smoothstep(.76,.88,nz(vUv2*vec2(2.1,.95)+.13).r*.55+nz(vUv2*vec2(9.,4.)).g*.45); vec2 f=fract(vUv2*th*vec2(1.,.5)); float rb=sin(f.y*3.1416)*.9; float rep=1.-far; alb*=mix(1.,.55+.6*rb,rep); n=normalize(gn+vec3((f.x-.5)*.5,(f.y-.5)*1.1,0.)*rep); rough=.95; sheen=alb*.18;
  #elif KIND==12
    alb=mix(vec3(.10,.13,.17),vec3(.19,.12,.07),smoothstep(.35,.7,nz(vec2(atan(vP.x+5.9,vP.z-.72)*.4,vP.y*.5)).r)); float yy=vP.y; float b=smoothstep(.02,.012,abs(yy-1.18))+smoothstep(.02,.012,abs(yy-.42)); float aa=atan(vP.x+5.9,vP.z-.72); float lf=smoothstep(.10,.04,abs(sin(aa*6.+sin(yy*9.)*.8))*.25)*step(.5,yy)*step(yy,1.1); alb=mix(alb,vec3(.30,.20,.07),clamp(b+lf*.6,0.,1.)*.8); float cr=smoothstep(.010,.0,abs(nz(vec2(aa*.35,yy*.3)).r-.5)); alb*=1.-.5*cr; rough=.28; envK=0.;
  #endif
  #ifdef WAX
    alb=vec3(.62,.46,.28); rough=.45; { float dn=max(vUv2.x-vP.y,0.); emi=vec3(1.5,.62,.17)*exp(-dn*26.)*1.2+vec3(.55,.20,.05)*exp(-dn*7.)*.35; }
  #endif
  #ifdef GLINT
    emi=vec3(.95,.56,.18)*(.05+.22*pow(max(dot(n,normalize(v+vec3(0.,.9,0.))),0.),6.)+.5*pow(max(0.,sin(uTime*.9)),40.)*pow(max(dot(n,normalize(v+vec3(.2,.6,0.))),0.),30.));
  #endif
  #ifdef SIMPLE
    alb=SIMPLE; rough=SROUGH; envK=.4; ao=mix(.5,1.,smoothstep(0.,.05,vL.y));
  #endif
  #ifdef LATCH
  // Lit from the corridor while it can be seen from there, like the leaf it hangs on.
  sceneLight(vec3(vP.xy,max(vP.z,.06)),n,diff,ldir,lcol,moon); float mwL=(1.-smoothstep(.3,.9,uOpen))/(1.+1.5*max(uCrack-.16,0.)); diff*=mwL; lcol*=mwL; moon*=mwL;
  #else
  sceneLight(vP,n,diff,ldir,lcol,moon);
  #endif
  #if KIND==5
  if(vP.z<-.6){ vec2 fu=vec2((vP.x+6.2)/12.4,(vP.z+19.6)/19.); fu.x=clamp(fu.x,.003,.997)*.5; float a=texture(uFloorMap,fu).r,b=texture(uFloorMap,fu+vec2(.5,0.)).r; a*=a*uFloorMax.x; b*=b*uFloorMax.y; float e=a*uFA+b*uFB; e/=1.+e*.55; float k=e/(e+.085); diff=(mix(uPlum*1.35,uWarm,k)*e+uPlum*.019)*uRoomK; }
  #endif
  vec3 st=stagLight(vP,n,SL); vec3 f0=mix(vec3(.04),alb,metal); float nv=max(dot(n,v),0.); vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  vec3 c=alb*(1.-metal)*(diff*ao+moon*ao+st*mix(ao,1.,.35)); c+=(lcol*ggx(n,v,ldir,max(rough,.2))*(rough<.6?13.:2.5)*ao+moon*8.*ggx(n,v,uMoonDir,max(rough,.22))+st*(rough<.6?13.:3.)*ggx(n,v,SL,max(rough,.2))*ao)*f0; c+=sheen*(diff*ao*.9+lcol*pow(max(dot(n,normalize(ldir+v)),0.),9.)*1.6+st*.8);
  #if KIND==12
  { vec3 rr=reflect(-v,n); c+=F*(vec3(.25,.36,.6)*smoothstep(.85,.98,dot(rr,normalize(vec3(7.6,2.6,1.9)-vP)))*2.+uWarm*uFT*3.*smoothstep(.94,.995,dot(rr,normalize(vec3(-5.2,2.4,3.1)-vP)))+diff*.6); }
  #endif
  #if KIND==5
  if(uCapture<.5){ float dist=length(cameraPosition-vP); vec2 off=n.xz*vec2(.5,.8)*clamp(5./dist,.15,1.); float lod=rough*9.*clamp(6./dist,.35,1.),sp=rough*.045*clamp(8./dist,.3,1.2); vec2 ru=suv+vec2(dot(off,vec2(viewMatrix[0][0],viewMatrix[2][0])),-dot(off,vec2(-viewMatrix[0][2],-viewMatrix[2][2])))*.25; vec3 r=vec3(0.); float j=ign(gl_FragCoord.xy)-.5; for(int i=0;i<5;i++){ float k=(float(i)-2.+j)*.5; r+=textureLod(uRefl,ru+vec2(k*sp*.22,k*sp*1.6),lod).rgb; } r/=5.; float fr=.05+.72*pow(1.-nv,4.); c+=r*fr*(1.-rough)*inl*mix(vec3(1.),vec3(1.,.86,.72),step(vP.z,-.3)); }
  #else
  #ifdef LATCH
  envK=0.; c+=f0*diff*1.6;
  #endif
  if(uCapture<.5&&envK>0.&&!inCor(vP)){ vec3 rr=reflect(-v,n); rr.z+= (vP.z+10.)*.09; vec3 e=textureLod(uEnv,rr,rough*6.5).rgb; c+=e*F*ao*envK; c+=uSilver*uStagK*F*envK*.05*smoothstep(.80,1.,dot(rr,SL))/(1.+.04*dot(uStag-vP,uStag-vP)); }
  #endif
  o=vec4(c+emi,1.); }`;

export const glassFrag = NOISE_LIB + /* glsl */`in vec3 vP; out vec4 o; uniform vec3 uMoonDir,uCam; uniform float uMoonPow; void main(){ vec2 q=vP.zy; vec2 g=vec2(q.x+q.y*.62,q.x-q.y*.62)/.24,id=floor(g),f=abs(fract(g)-.5)*.24; float h=h12(id),aa=fwidth(q.x)*1.2; float lead=smoothstep(.006,.008+aa,min(f.x,f.y)); vec3 d=normalize(vP-uCam); d=normalize(d+(vec3(h,h12(id+9.),h)-.5)*.05); float m=pow(max(dot(d,uMoonDir),0.),30.); vec3 c=mix(vec3(.05,.09,.19),vec3(.16,.25,.46),smoothstep(1.,4.,q.y)*(.5+.5*h))*(.5+.6*nz(q*.12).r)+vec3(.7,.85,1.2)*m*1.8; o=vec4(c*mix(.05,1.,lead)*uMoonPow,1.); }`;

// The dark glass: figures stand in its fog at several depths, and it never resolves them.
export const mirrorFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec3 vP; out vec4 o; uniform float uCapture; uniform samplerCube uEnv;
float fig(vec2 p,float s){ p/=s; float h=length(p-vec2(0.,1.62))-.135; vec2 q=abs(p-vec2(0.,.80))-vec2(.20+.06*smoothstep(1.5,.2,p.y),.56); float b=length(max(q,0.))+min(max(q.x,q.y),0.)-.13; float k=.18,t=clamp(.5+.5*(b-h)/k,0.,1.); return (mix(b,h,t)-k*t*(1.-t))*s; }
void main(){ vec2 p=vP.xy; vec3 v=normalize(vP-cameraPosition); vec2 c=p-vec2(.34,2.02); float a=atan(c.y,c.x),r=length(c); const float NS=11.; float an=a/6.2832*NS+.35*sin(a*2.+1.)+(nz(vec2(r*.35,.3+floor(a/6.2832*NS)*.17)).r-.5)*.55; float sec=floor(an),fa=abs(fract(an)-.5); float rr=r+(nz(vec2(a*.6,.7)).g-.5)*.35; float ring=floor(rr/.62+h11(mod(sec,NS)+3.)*.9); float fr=abs(fract(rr/.62+h11(mod(sec,NS)+3.)*.9)-.5); float cell=mod(sec,NS)+ring*13.;
  float dl=(.5-fa)/NS*6.2832*r, dr=(.5-fr)*.62; float lim=step(h11(mod(floor(an+.5),NS)*3.7),.82-r*.10); float crk=max(smoothstep(.0055,.0008,dl)*lim,smoothstep(.0045,.0006,dr)*step(h11(cell*1.7),.40)*step(r,1.5)); crk=max(crk,smoothstep(.06,.0,r)*.8);
  vec2 sh=(vec2(h11(cell+1.),h11(cell+2.))-.5)*.11; vec2 d=v.xy/max(-v.z,.15); float t=uTime; vec3 fog=mix(vec3(.030,.034,.036),vec3(.125,.120,.085),exp(-pow((p.y-1.9)/1.0,2.)))*.62*(.45+1.1*nz(p*.12+sh+vec2(t*.011,-t*.006)).r); fog+=vec3(.05,.035,.06)*nz(p*.3-vec2(t*.017,0.)).g;
  vec3 col=fog; for(int i=0;i<6;i++){ float f=float(i),z=3.2-f*.45; vec2 q=p+d*z*.55+sh*(1.+z*.5); float drift=sin(t*(.07+.023*f)+f*2.4)*1.15+sin(t*.19+f*5.)*.22; float s=.92+.12*h11(f+4.)-z*.05; vec2 w=(nz(q*.30+vec2(f*.3,-t*.03)).rg-.5)*.10; float sd=fig(vec2(q.x-drift+w.x,q.y-.15+w.y*.5+.018*sin(t*1.3+f*2.)),s); float bl=.045+z*.030+.05*sin(t*.23+f*1.7); float m=smoothstep(bl,-bl*.8,sd)*(.62+.34*(1.-z/3.4)); col=mix(col,fog*.10+vec3(.004,.004,.006),m); }
  vec3 n=normalize(vec3((h11(cell+5.)-.5)*.07,(h11(cell+6.)-.5)*.07,1.)),rf=reflect(v,n); vec3 diff,ld,lc,mo,SL; sceneLight(vP,n,diff,ld,lc,mo); float F=.05+.6*pow(1.-max(dot(-v,n),0.),4.); vec3 e=uCapture<.5?textureLod(uEnv,rf,1.6).rgb:vec3(0.); col+=e*F*1.1; vec3 st=stagLight(vP,n,SL); col+=uSilver*uStagK*(.05*pow(max(dot(rf,SL),0.),90.)+.004*pow(max(dot(rf,SL),0.),10.)); float tar=smoothstep(.50,.95,nz(p*1.3+.4).g*.6+.62*smoothstep(.70,1.15,abs(p.x))+.5*smoothstep(.8,.3,p.y)); col=mix(col,vec3(.018,.014,.010),tar*.6); col=mix(col,col*.25+diff*.55+e*.25+st*.1,crk); o=vec4(col,1.); }`;

export const BONES = /* glsl */`uniform sampler2D uBones; uniform float uRow,uForm,uDis; uniform vec3 uWand; in vec4 aBi,aBw;
mat4x3 boneAt(int b,int r){ vec4 a=texelFetch(uBones,ivec2(b*3,r),0),c=texelFetch(uBones,ivec2(b*3+1,r),0),d=texelFetch(uBones,ivec2(b*3+2,r),0); return mat4x3(a.x,c.x,d.x,a.y,c.y,d.y,a.z,c.z,d.z,a.w,c.w,d.w); }
mat4x3 poseRow(int r){ return boneAt(int(aBi.x+.5),r)*aBw.x+boneAt(int(aBi.y+.5),r)*aBw.y+boneAt(int(aBi.z+.5),r)*aBw.z+boneAt(int(aBi.w+.5),r)*aBw.w; }
mat4x3 pose(float lag){ float q=mod(uRow-lag*60.+640.,64.); int a=int(q); return poseRow(a)*(1.-fract(q))+poseRow((a+1)%64)*fract(q); }`;
export const stagVert = NOISE_LIB + BONES + /* glsl */`in vec4 aR; out vec3 vC; out float vSoft; uniform float uPxH,uTrail,uLum,uWide;
void main(){ float t=uTime; bool mist=aR.w>MISTCUT; bool hd=abs(aBi.x-8.)<.5&&aBw.x>.97; float lag=pow(aR.x,mist?1.3:2.6)*uTrail*(mist?1.:(abs(aBi.x-6.5)<1.6?.26:.62)); mat4x3 M=pose(lag); vec3 p=M*vec4(position,1.),n=normalize(mat3(M)*normal); float age=lag;
  float nb=aBi.x,keep=(hd||(nb>4.5&&nb<8.5))?1.:0.,close=1.-smoothstep(1.5,3.9,length(p-cameraPosition)); vec3 w=vec3(nz(p.zy*.16+t*.05).r,nz(p.xz*.16-t*.04).g,nz(p.xy*.16+t*.06).r)-.5; p+=n*(.004+aR.y*aR.y*(keep>.5?.006:.034)+age*.20*aR.y)+w*((keep>.5?.008:.030)+age*1.1)+vec3(0.,age*.12*aR.z,0.); if(mist) p+=n*.05;
  // Near the eye the body streams apart; antlers, head and neck hold their line.
  { float go=close*mix(1.,.03,keep)*(.15+.85*aR.z); p+=(w*1.5+n*.22*aR.y+vec3(0.,.20*aR.x,0.))*go; }
  float d=uDis*(.5+aR.y); p+=(n*.55*aR.z+w*2.4+vec3(0.,.9*aR.x+.2,0.))*d*d*1.2;
  float f=smoothstep(aR.z*.55,aR.z*.55+.45,uForm); float in1=fract(aR.y*7.+t*(.30+.35*aR.z)),rad=.012+.95*pow(1.-in1,2.6)*(.3+.7*aR.z),cy=fract(aR.w*37.)*2.-1.,sw=aR.x*6.2832+t*.8+in1*5.; vec3 g=uWand+rad*vec3(cos(sw)*sqrt(1.-cy*cy),cy*.8,sin(sw)*sqrt(1.-cy*cy)); p=mix(g,p,f*f*(3.-2.*f)); float ga=smoothstep(0.,.25,in1)*.55;
  vec3 V=normalize(cameraPosition-p); float nv=dot(n,V); float rim=pow(1.-abs(nv),1.6); float b=mix(ga,mix(.12,.62+.35*smoothstep(.45,.7,nz(position.xy*9.+vec2(t*.10,-t*.05)).r),step(0.,nv))+rim*1.05+(hd?.35:0.),f)*exp(-age*5.2)*(.45+.55*sin(t*(3.+9.*aR.z)+aR.x*80.)*.6+.4); b*=1.-smoothstep(.35,1.,uDis*(.7+.5*aR.x));
  vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.15); float s=mist?(.16+.20*aR.y)*(1.+age*1.4):(.0065+.010*pow(aR.y,5.)); s*=px; vSoft=mist?1.:0.; float k=1.; if(!mist){ k=min(1.,s/1.5); s=clamp(s*mix(.5,1.,f),1.5,9.); } else { s=min(s,220.); b*=.020*exp(-age*.5)*(f*.8+.2)*smoothstep(.4,1.6,-vc.z); }
  gl_PointSize=s; vC=mix(vec3(.50,.72,1.),vec3(.92,.97,1.),clamp(b*.8,0.,1.))*b*pow(k,1.35)*uLum*(mist?1.:1.45)*mix(mix(.10,.55,keep),1.,smoothstep(.6,3.4,-vc.z))*smoothstep(.35,1.1,-vc.z)*mix(1.,.62,keep*close)*(1.+.9*smoothstep(5.,12.,-vc.z)); if(b<.002||uLum<.002) gl_Position=vec4(2.,2.,2.,1.); }`;
export const stagFrag = `in vec3 vC; in float vSoft; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; o=vec4(vC*(vSoft>.5?exp(-r*3.2)*smoothstep(1.,.5,r):exp(-r*2.6)),0.); }`;
// A faint skin of light under the sparks: it gives the body an edge and hides the far legs.
export const shellVert = NOISE_LIB + BONES + /* glsl */`out vec3 vP,vN; out float vK; void main(){ bool hd=abs(aBi.x-8.)<.5; vK=hd||(aBi.x>4.5&&aBi.x<8.5)?1.:0.; mat4x3 M=pose(0.); vec3 p=M*vec4(position,1.); vN=normalize(mat3(M)*normal); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); if(uForm<.55||uDis>.6) gl_Position=vec4(2.,2.,2.,1.); }`;
export const shellFrag = NOISE_LIB + /* glsl */`in vec3 vP,vN; in float vK; out vec4 o; uniform float uForm,uDis,uLum; uniform sampler2D uDepth; uniform vec2 uNF,uSkinRes;
float lz(float z){ return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); }
void main(){ float front=smoothstep(-.02,.10,lz(texture(uDepth,gl_FragCoord.xy/uSkinRes).r)-lz(gl_FragCoord.z)); float d=length(cameraPosition-vP); vec3 v=(cameraPosition-vP)/d,n=normalize(vN); float nv=abs(dot(n,v)),w=nz(vP.zy*.55+vec2(uTime*.22,-uTime*.10)).r*.6+nz(vP.xy*1.4-uTime*.16).g*.4; float a=smoothstep(.55,1.,uForm)*(1.-smoothstep(.0,.45,uDis))*mix(smoothstep(2.0,5.2,d),smoothstep(.9,3.2,d),vK); float r=pow(1.-nv,2.2);
  float form=pow(max(dot(n*sign(dot(n,v)),normalize(v*.35+vec3(0.,.85,0.)+cross(v,vec3(0.,1.,0.))*.75)),0.),1.6); vec3 c=mix(vec3(.15,.30,.66),vec3(.72,.88,1.15),max(r,form*.75*vK))*(r*.46+.06+.62*form*vK+.30*smoothstep(.42,.75,w))*(.40+1.1*w*w)*(1.+1.1*smoothstep(5.,12.,d)); o=vec4(c*a*uLum*front,1.); }`;
export const shadowVert = `out vec3 vP; void main(){ vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
export const shadowFrag = `in vec3 vP; out vec4 o; void main(){ o=vec4(length(vP-cameraPosition)/24.,0.,0.,1.); }`;

export const gritVert = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec3 aR; in vec3 aQ; out vec3 vC; uniform float uPxH,uGrit,uGritK,uGritW;
void main(){ float t=uGrit-aR.x*uGritW; vec3 p=vec3(0.); float side=aQ.x<.5?-1.:1.,y0=aQ.y*3.05; float hw=1.08*(y0<1.72?1.:sqrt(max(0.,1.-pow((y0-1.72)/1.5,2.)))); p=vec3(uGritK>.5?mix(side*hw,(aQ.x*2.-1.)*1.1,step(.6,aQ.z)):(aQ.x-.5)*7.,uGritK>.5?y0:aQ.y*3.4,.05); bool fine=aR.z>.45; float g=fine?.55:4.9; float T=max(t,0.); p+=vec3((aR.y-.5)*.35*T,0.,(.10+.35*aR.z)*min(T,1.2)); p.y-=g*T*T; if(fine) p.xz+=vec2(sin(T*2.+aR.y*30.),cos(T*1.7+aR.y*20.))*.06*T; if(!fine&&p.y<.012){ p.y=.012; }
  vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.2); float s=(fine?.006:.007+.016*pow(aR.y,4.))*px; gl_PointSize=clamp(s,1.2,12.); float live=step(0.,t)*smoothstep(fine?4.5:5.,fine?2.:3.,t)*step(0.,p.y); vec3 d,l,c,m; sceneLight(p,vec3(0.,.3,.95),d,l,c,m); vC=(d*1.1+m*.8+vec3(.004))*(fine?.9:.35)*live*min(1.,s*s/1.4); if(live<.01) gl_Position=vec4(2.,2.,2.,1.); }`;
export const dustVert = NOISE_LIB + LIGHT_LIB + /* glsl */`uniform float uPxH,uBreath; in vec3 aR; out vec3 vC;
void main(){ vec3 B=vec3(8.,4.5,8.); vec3 q=position*B+vec3(uTime*.03*(aR.x-.5),-uTime*.012*aR.y,uTime*.035*(aR.z-.3))+vec3(sin(uTime*.2+aR.x*40.),cos(uTime*.17+aR.y*40.),sin(uTime*.13+aR.z*40.))*.12; vec3 p=cameraPosition+mod(q-cameraPosition,B)-B*.5; if(p.z>0.) p.z+=uBreath*.5*exp(-p.x*p.x*.4)*aR.x;
 vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.2); gl_PointSize=clamp(.006*px,1.2,5.); float k=min(1.,.006*px/1.2); bool c=inCor(p); vec4 w=texture(uVolW,(p-VMIN)/VSIZE),e=texture(uVolC,(p-VMIN)/VSIZE); vec3 l=c?uWarm*w.a*uFT*.7+uCold*e.a*.4+uMoonCol*uMoonPow*winGobo(p)*.16+doorSpill(p,vec3(0.,0.,-1.))*.3:uWarm*(w.a*uFA+e.a*uFB)*1.1*uRoomK; vec3 sd=uStag-p; l+=uSilver*uStagK*.16/(dot(sd,sd)+.3); bool ok=p.y>.02&&(c?p.z<3.5&&abs(p.x)<7.4:abs(p.x)<5.7&&p.z>-19.2&&p.z<-.6); vC=l*k*k*smoothstep(.25,1.,-vc.z)*smoothstep(4.,2.5,-vc.z)*(.4+.6*sin(uTime*.7+aR.x*60.))*(ok?1.:0.); }`;
export const dustFrag = `in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; o=vec4(vC*smoothstep(1.,.1,dot(q,q)),0.); }`;

export const volFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uInvVP,uProj; uniform vec3 uCam; uniform float uFog,uBreath,uDoor; uniform vec2 uVRes;
vec3 wp(vec2 u){ float z=texture(uDepth,u).r; vec4 p=uInvVP*vec4(u*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
void main(){ float z=texture(uDepth,vUv).r; vec3 p=wp(vUv),rd=p-uCam; float dist=length(rd); rd/=dist; float j=ign(gl_FragCoord.xy),ao=1.;
  if(z<.99999&&dist<30.){ vec2 px=1./uVRes; vec3 a=wp(vUv+vec2(px.x,0.)),b=wp(vUv-vec2(px.x,0.)),c=wp(vUv+vec2(0.,px.y)),d=wp(vUv-vec2(0.,px.y)); vec3 dx=abs(length(a-uCam)-dist)<abs(length(b-uCam)-dist)?a-p:p-b,dy=abs(length(c-uCam)-dist)<abs(length(d-uCam)-dist)?c-p:p-d,n=normalize(cross(dx,dy)); if(dot(n,rd)>0.) n=-n; float occ=0.;
    for(int i=0;i<AO;i++){ float k=(float(i)+j)/float(AO),an=float(i)*2.39996+j*6.283,R=mix(.03,.50,k*k); vec2 of=clamp(vec2(cos(an),sin(an))*R/dist*vec2(uProj[0][0],uProj[1][1])*.5,-.12,.12); vec3 s=wp(vUv+of)-p; float l=dot(s,s); occ+=max(0.,dot(s,n)-.0015*dist-.003)/(l+.008)*smoothstep(.5,.06,l)*sqrt(l+.008); } ao=clamp(1.-occ/float(AO)*2.1,0.,1.); }
  float far=min(dist,30.),T=1.,dt=far/float(STEPS); vec3 L=vec3(0.); float mu=max(dot(rd,uMoonDir),0.),ph=.35+1.6*pow(mu,6.);
  for(int i=0;i<STEPS;i++){ float t=(float(i)+j)*dt; vec3 q=uCam+rd*t; float dn=uFog*(.5+1.*nz(q.xz*.06+vec2(q.y*.09+uTime*.006,uTime*.009)).r); vec3 u=(q-VMIN)/VSIZE,s; vec4 w=texture(uVolW,u),c=texture(uVolC,u);
    if(inCor(q)){ s=uWarm*w.a*uFT*.42+uCold*c.a*.55+uMoonCol*uMoonPow*winGobo(q)*ph*.34; vec3 d=q-vec3(0.,1.4,.1); s+=uWarm*(uBreath*.42*exp(-dot(d,d)*.8)+uCrack*.16*exp(-dot(d*vec3(1.,.6,1.2),d)*1.1)); if(uOpen>.01){ float b=smoothstep(1.+q.z*.30,.2,abs(q.x-(1.-uOpen)*.6))*smoothstep(2.9+q.z*.2,2.,q.y); s+=uWarm*b*uOpen*.16/(1.+q.z*.7); } dn*=1.+uBreath*.8*exp(-dot(d,d)*.6); }
    else if(abs(q.x)<6.3){ float e=w.a*uFA+c.a*uFB; s=(uWarm*e*.24+uPlum*(.016+e*.16))*uRoomK; } else s=vec3(0.);
    if(uStagK>.002){ vec3 d=uStag-q; float l2=dot(d,d); s+=uSilver*uStagK*.085/(l2+.22)*(STAGSH>0?step(sqrt(l2)-.1,texture(uStagMap,-d).r*24.):1.); }
    L+=s*dn*T*dt; T*=exp(-dn*dt*.5); }
  o=vec4(L,ao); }`;

// Flame profile adapted from the close-up candles in hall/a.
export const candleVert = NOISE_LIB + `in vec4 aPos; out vec2 q; out float vS; void main(){ q=position.xy; vS=fract(aPos.x*7.3+aPos.z*3.1); vec4 vc=viewMatrix*vec4(aPos.xyz+vec3(0.,.034-.052,0.),1.); vec3 ray=normalize(vc.xyz), up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; up-=ray*dot(up,ray); float ul=length(up); up=ul>.01?up/ul:vec3(0.,1.,0.); vc.xyz+=(cross(ray,up)*q.x+up*(q.y+.325)*max(ul,.42))*.16; vc.xyz*=1.-.03/max(length(vc.xyz),.2); gl_Position=projectionMatrix*vc; }`;
export const candleFrag = NOISE_LIB + `in vec2 q; in float vS; out vec4 o; void main(){ float t=uTime,y=q.y*.16/.052*.5+.5,h=.88+.10*sin(t*5.1+vS*70.)*sin(t*3.3+vS*23.),yy=y/h; float x=q.x*.16/.0165-(sin(t*3.1+vS*50.)*.5+sin(t*7.7+vS*91.)*.25)*y*y*.4; float w=.81*pow(max(yy,0.),.42)*pow(max(1.-yy,0.),.62); float e=(yy>0.&&yy<1.)?1.-smoothstep(w*.5,w,abs(x)):0.; vec3 c=mix(vec3(5.,1.9,.40),vec3(9.,5.4,2.0),smoothstep(0.,.8,e)*smoothstep(.1,.45,yy)); c=mix(vec3(.25,.18,.35),c,smoothstep(.02,.24,yy)); float r=length(q); c=c*e+vec3(1.,.44,.11)*(exp(-r*r*34.)*.30+exp(-r*5.)*.14)*smoothstep(1.,.5,r)*(.94+.06*sin(t*9.+vS*40.)); o=vec4(c,0.); }`;
