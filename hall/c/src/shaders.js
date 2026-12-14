import { ENT_TORCHES } from './layout.js';
// Flame centres, half a metre out from the wall each bracket is fixed to.
const ET = ENT_TORCHES.map(([x, y, z, r]) => `vec3(${[x - .55 * Math.cos(r), y + .3, z + .55 * Math.sin(r)].map(v => v.toFixed(3)).join()})`);
export const NOISE_LIB = /* glsl */`
uniform sampler2D uNoise; uniform float uTime;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
`;

export const SKY_LIB = /* glsl */`
uniform sampler2D uMilky; uniform vec3 uMoonDir; uniform float uCloud,uFlash,uStorm,uGate; uniform vec3 uFlashDir;
float cloudRaw(vec3 d){
  vec2 p=d.xz/(d.y+.16)*.115, t=vec2(uTime*.0016,uTime*.0009);
  vec2 w=texture(uNoise,p*.7+t*.6).rg-.5;
  p+=w*.10;
  return texture(uNoise,p*.8+t).r*.55+texture(uNoise,p*2.1+t*1.7).g*.29+texture(uNoise,p*5.3+t*2.6).r*.16;
}
float cloudCover(float raw){ return smoothstep(.86-uCloud*.72-uStorm*.22,1.10-uCloud*.72-uStorm*.12,raw); }
vec3 skyColor(vec3 d,out float cover){
  float e=max(d.y,0.);
vec2 hz=d.xz/max(length(d.xz),1e-5)*acos(clamp(d.y,0.,1.))/1.5707963; vec3 m=texture(uMilky,hz*.5+.5).rgb; m=pow(m,vec3(2.2));
  float l=dot(m,vec3(.3,.6,.1));
  m=mix(vec3(l),m,1.25)*vec3(.86,.95,1.22);
  m=max(m-vec3(.020,.023,.031),0.); m*=1.+m*4.5; m*=mix(vec3(1.),vec3(.16,.21,.36),uGate*smoothstep(.75,.2,e));
  vec3 deep=mix(vec3(.009,.016,.040),vec3(.0010,.0022,.0085),smoothstep(0.,.75,e));
  vec3 c=deep+m*.50*smoothstep(mix(.02,.30,step(0.,d.z)),mix(.30,.55,step(0.,d.z)),e);
  float md=max(dot(d,uMoonDir),0.);
  c+=vec3(.5,.66,1.)*(pow(md,900.)*.35+pow(md,60.)*.05+pow(md,8.)*.012);
  c+=vec3(1.,.97,.9)*smoothstep(.99965,.99978,md)*5.;
  float raw=cloudRaw(d); cover=cloudCover(raw)*smoothstep(-.02,.16,d.y);
  vec3 toward=normalize(d+uMoonDir*.10);
  float lit=clamp((raw-cloudRaw(toward))*4.5+.42,0.,1.);
  float thick=smoothstep(.45,.95,raw+uStorm*.25);
  vec3 cc=mix(vec3(.016,.024,.050),vec3(.10,.14,.235),lit*(1.-thick*.5));
  cc+=vec3(.5,.62,.9)*pow(md,10.)*.22*(1.-thick*.6);
  
  cc*=mix(1.,.55,uStorm);
  float fl=uFlash*(.03+pow(max(dot(d,uFlashDir),0.),9.)*1.0);
  cc+=vec3(.62,.72,1.)*fl*(.25+lit*.9);
  c=mix(c,cc+c*.35*(1.-uStorm),cover*mix(.72,.95,uStorm));
  c=mix(c,vec3(.012,.019,.038)+vec3(.3,.36,.5)*uFlash*.1,smoothstep(.2,-.04,d.y));
  return c;
}
`;

export const LIGHT_LIB = /* glsl */`
#ifdef VERT
#define FC vec2(0.)
#else
#define FC gl_FragCoord.xy
#endif
precision highp sampler3D; precision highp sampler2DShadow;
uniform sampler3D uVolW,uVolC; uniform sampler2DShadow uMoonMap; uniform mat4 uMoonMat;
uniform float uOpen,uMoonPow; uniform vec3 uWarm,uCold,uMoonCol,uMoonDir;
uniform float uFlashE;
const vec3 VMIN=vec3(-13.,0.,-72.), VSIZE=vec3(26.,20.,72.);
float moonTap(vec3 p){ vec4 s=uMoonMat*vec4(p,1.); vec3 q=s.xyz*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 0.; return texture(uMoonMap,vec3(q.xy,q.z-.0012)); }
// Fixed disc, no per-pixel rotation: hardware-filtered taps are smooth on their own, and rotating them is what made the edges grainy.
float moonSoft(vec3 p){ vec4 s=uMoonMat*vec4(p,1.); vec3 q=s.xyz*.5+.5; if(q.x<0.||q.x>1.||q.y<0.||q.y>1.) return 0.; float v=0.; for(int i=0;i<MTAPS;i++){ float f=(float(i)+.5)/float(MTAPS),a=float(i)*2.39996; v+=texture(uMoonMap,vec3(q.xy+vec2(cos(a)/78.,sin(a)/38.)*sqrt(f)*.15,q.z-.0014)); } return v/float(MTAPS); }
uniform float uEnt; const vec2 TB[6]=vec2[6](vec2(-5.2,-65.),vec2(-2.2,-65.),vec2(2.2,-65.),vec2(5.2,-65.),vec2(-2.75,-59.2),vec2(2.75,-59.2));
const int NET=${ET.length}; const vec3 ET[NET]=vec3[NET](${ET});
float pt(vec3 p,vec3 n,vec3 l,float r){ vec3 d=l-p; float q=dot(d,d); return max(dot(n,d)/sqrt(q)*.82+.18,0.)/(q+r); }
// Torches, table candelabra and floor stands: too few and too local to belong in the probe volume.
vec3 localLight(vec3 p,vec3 n){
  float e=0.;
  if(p.z<.6){
    float sx=p.x<0.?-1.:1., k=floor((-2.-p.z)/8.5);
    for(int i=0;i<2;i++){ float q=k+float(i); if(q<-.5||q>8.5||abs(q-2.)<.1||abs(q-4.)<.1) continue; e+=pt(p,n,vec3(sx*11.5,3.75,-2.-8.5*q),.75)*1.75*(.90+.07*sin(uTime*8.3+q*5.+sx)+.06*sin(uTime*13.1+q*9.))*6.2; }
    if(p.z<-53.) for(int i=0;i<6;i++) e+=pt(p,n,vec3(TB[i].x,i<4?2.2:2.15,TB[i].y),.10)*(i<4?.55:.50);
  } else if(uEnt>.001) { for(int i=0;i<NET;i++) e+=uEnt*smoothstep(14.,8.,p.y)*pt(p,n,ET[i],.9)*15.*(.92+.06*sin(uTime*8.3+float(i)*2.4)+.05*sin(uTime*13.1+float(i)*5.)); e+=uEnt*.030*max(smoothstep(17.6,19.,p.z),smoothstep(-16.1,-17.5,p.x)); }
  return vec3(1.,.50,.19)*uWarm.r*2.5*e;
}
vec3 polyEdge(vec3 a,vec3 b){ float c=clamp(dot(a,b),-.9999,.9999); float th=acos(c); return cross(a,b)*(th/max(sin(th),1e-4)); }
// Unclipped Lambertian rectangle in the plane z=h.z, the doorway seen from the Entrance Hall.
float rectE(vec3 p,vec3 n,vec2 x,vec2 y,float z){
  vec3 a=normalize(vec3(x.x,y.x,z)-p),b=normalize(vec3(x.y,y.x,z)-p),c=normalize(vec3(x.y,y.y,z)-p),d=normalize(vec3(x.x,y.y,z)-p);
  return max(0.,-dot(polyEdge(a,b)+polyEdge(b,c)+polyEdge(c,d)+polyEdge(d,a),n)*.1591549);
}
vec3 portalLight(vec3 p,vec3 n){
  float shut0=1.-smoothstep(.0,.25,uOpen); float w=2.5*(1.-cos(uOpen*1.5))+.012+.05*shut0; float shut=1.-smoothstep(.0,.25,uOpen);
  vec3 q=vec3(p.xy,max(p.z,.78));
  float e=rectE(q,n,vec2(-w,w),vec2(.03,7.4),.62)*mix(9.,2.6,smoothstep(.25,1.,uOpen));
  e+=rectE(q,n,vec2(-2.45,2.45),vec2(.0,.05),.62)*150.*shut;
  return uWarm*e*1.9;
}
// The Entrance Hall has no baked data: one soft cold beam from a high unseen window rakes the doors instead.
vec3 entranceLight(vec3 p,vec3 n){
  vec3 L=normalize(vec3(-.62,.62,.50)); vec3 q=p-vec3(-.6,5.6,.7); q-=L*dot(q,L); float d=dot(q,q);
  float g=exp(-d*.10);
  return vec3(.40,.58,1.)*(g*max(dot(n,L),0.)*5.0+.230*(1.2+n.y*.4+n.z*.5)*smoothstep(26.,4.,p.z))*mix(1.,smoothstep(12.5,5.5,p.y),step(6.,p.z))*mix(1.,.22,max(smoothstep(17.6,19.,p.z),smoothstep(-16.1,-17.5,p.x)));
}
void hallLight(vec3 p,vec3 n,out vec3 diff,out vec3 ldir,out vec3 lcol,out vec3 moon){
  vec3 q=(p+n*.5-VMIN)/VSIZE;
  vec4 w=texture(uVolW,q),c=texture(uVolC,q);
  float fl=1.+.05*sin(uTime*2.1+p.z*.6+p.x)+.035*sin(uTime*5.3+p.z*1.7);
  float ew=max(0.,w.a+2.*dot(w.xyz,n)); ew*=fl*(.35+ew*ew*.55/(ew*ew*.35+1.)); float ec=max(0.,c.a+2.*dot(c.xyz,n));
  diff=uWarm*ew+uCold*ec*(1.+uFlashE);
  ldir=normalize(w.xyz+vec3(0.,.02,0.)); lcol=uWarm*w.a*fl*(.35+min(1.,length(w.xyz)/(w.a+1e-4)*1.6));
  float nl=max(dot(n,uMoonDir),0.);
  moon=nl>0.&&p.y<15.?uMoonCol*uMoonPow*nl*smoothstep(15.,11.5,p.y)*moonSoft(p+n*.06):vec3(0.);
}
`;

export const surfVert = /* glsl */`
#ifdef BANNER
out vec2 vB; uniform float uTime,uCol;
#endif
out vec3 vP,vN,vL;
void main(){
  vec4 p=vec4(position,1.); vec3 n=normal;
  #ifdef BANNER
  vB=uv; float sw=uv.y*uv.y; p.x-=sw*(.07*sin(uTime*.55+uCol*1.7)+.025*sin(uTime*1.1-uv.y*5.+uv.x*2.+uCol))+sw*.06; n.y+=.05*cos(uTime*1.1-uv.y*5.+uCol)*uv.y;
  #endif
  #ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
  #endif
  vL=position; p=modelMatrix*p; vP=p.xyz; vN=mat3(modelMatrix)*n; gl_Position=projectionMatrix*viewMatrix*p;
}`;

export const surfFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`
in vec3 vP,vN,vL; out vec4 o;
#ifdef BANNER
in vec2 vB; uniform float uCol; uniform sampler2D uBan;
#endif
uniform sampler2D uDiff,uNor,uSkyTex,uRefl,uFloorMap; uniform samplerCube uEnv; uniform vec2 uRes; uniform float uFlip,uCapture; uniform vec2 uFloorMax;
const float PI=3.14159265;
void tri(vec3 p,vec3 n,float s,out vec3 d,out vec3 nn){
  vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; p*=s;
  d=vec3(0.); nn=n;
  if(w.x>.02){ vec2 u=vec2(p.z,-p.y); d+=texture(uDiff,u).rgb*w.x; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(0.,t.y,t.x)*w.x*NSTR; }
  if(w.y>.02){ vec2 u=vec2(p.x,-p.z); d+=texture(uDiff,u).rgb*w.y; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,0.,t.y)*w.y*NSTR; }
  if(w.z>.02){ vec2 u=vec2(p.x,-p.y); d+=texture(uDiff,u).rgb*w.z; vec2 t=texture(uNor,u).rg*2.-1.; nn+=vec3(t.x,t.y,0.)*w.z*NSTR; }
  d=pow(d,vec3(2.2)); nn=normalize(nn);
}
float n3(vec3 p){ vec3 w=abs(normalize(vN)); w/=w.x+w.y+w.z; return texture(uNoise,p.zy).r*w.x+texture(uNoise,p.xz).r*w.y+texture(uNoise,p.xy).r*w.z; }
float ggx(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=r*r,a2=a*a,nh=max(dot(n,h),0.),nl=max(dot(n,l),0.),nv=max(dot(n,v),.03); float d=nh*nh*(a2-1.)+1.; return a2/(PI*d*d)*nl/(4.*mix(nl*nv,1.,.25)); }
void main(){
  vec3 v=normalize(cameraPosition-vP), n=normalize(vN); if((gl_FrontFacing?1.:-1.)*uFlip<0.) n=-n;
  vec3 gn=n,alb,diff,ldir,lcol,moon; float rough=.8,metal=0.,ao=1.;
  vec2 suv=gl_FragCoord.xy/uRes;
  #if KIND==0 || KIND==1
    #ifdef RIB
    #define EDGE_LOW (DIS0-4.5)
    #else
    #define EDGE_LOW (DIS0-5.)
    #endif
    // Below EDGE_LOW the noise can never reach the stone, so it is not sampled there.
    // Stone that has wholly become sky leaves here, before any lighting is worked out for it.
    bool dissolves=vP.z<.6&&uCapture<.5&&vP.y>EDGE_LOW; vec3 dust=vec3(0.),s=vec3(0.); float k=0.;
    if(dissolves){
      float nz=texture(uNoise,vP.zy*vec2(.035,.028)+vP.xx*.03+uTime*.0012).r*.65+texture(uNoise,vP.zy*.13+vP.x*.08-uTime*.002).g*.35;
      s=texture(uSkyTex,suv).rgb;
      #ifdef RIB
      // Stone holds firm by the wall, then thins into the sky over a long, even distance.
      float t=(vP.y-DIS0+(nz-.5)*4.+(n3(vP*.21)-.5)*2.)/(DIS1-DIS0); k=smoothstep(0.,1.,t);
      if(t>=1.){ o=vec4(s,1.); return; }
      #else
      k=smoothstep(DIS0,DIS1,vP.y+(nz-.5)*9.); dust=vec3(.020,.028,.050)*k*(1.-k)*1.6;
      if(k>=1.){ o=vec4(s,1.); return; }
      #endif
    }
  #endif
  float big=n3(vP*.045), mid=n3(vP*.21), fine=n3(vP*1.7);
  #if KIND==0
    tri(vP,gn,.30,alb,n); float l=dot(alb,vec3(.33)); alb=mix(vec3(l),alb,.55)*vec3(1.02,.99,.95)*2.3; alb*=(.20+big*.62+mid*.30)*.62; rough=.72;
    alb*=mix(.55,1.,smoothstep(0.,2.2,vP.y+mid*1.5));
  #elif KIND==1
    #ifdef RIB
    // Courses run along the curve, so every joint is square to the arch like a real voussoir.
    float run=atan(max(vL.y-11.2,0.),abs(vL.x)+4.2)*16.5*(.62/.95);
    #else
    float run=vP.y;
    #endif
    float course=floor(run/.62), joint=abs(fract(run/.62)-.5)*.62; vec4 blk=textureLod(uNoise,(vec2(course,floor(vP.z/1.7)+floor(vP.x/1.7)*7.)+.5)/256.,0.);
    float grit=n3(vP*5.3), e=.010; vec3 q=vP*1.7; float g0=n3(q+vec3(e*1.7,0,0)),f1=n3(q+vec3(0,e*1.7,0)),f2=n3(q+vec3(0,0,e*1.7));
    float chip=smoothstep(.66,.74,n3(vP*.83+blk.b)*.72+grit*.30)+smoothstep(.030,.0,.31-joint)*smoothstep(.45,.75,n3(vP*2.3));
    chip=clamp(chip,0.,1.);
    vec2 sc=vec2((vP.x+vP.z)*.42,vP.y*.035); float stain=smoothstep(.48,.80,texture(uNoise,sc).g*.65+texture(uNoise,sc*3.1).r*.35);
    alb=vec3(.112,.115,.120)*(.84+blk.b*.26)*(.55+big*.55+mid*.40)*(.80+fine*.35); alb*=mix(vec3(1.),vec3(.40,.38,.36),stain*.85); alb=mix(alb,vec3(.165,.160,.150)*(.6+grit*.8),chip*.75);
    alb*=mix(.42,1.,smoothstep(.0,.014,.31-joint)); alb*=mix(.5,1.,smoothstep(.0,1.6,vP.y+mid));
    n=normalize(n-(vec3(g0,f1,f2)-fine)*(2.1+chip*3.2)); rough=.92;
    #ifdef RIB
    alb=mix(alb,vec3(dot(alb,vec3(.33))),.5)*1.5+vec3(.050,.050,.052);
    #endif
    #ifdef MARBLE
    // Veins follow folded noise; the slab stays close to smooth so the torches can slide along it.
    { float a0=n3(vP*.09+.3), b0=n3(vP*.31+a0*.6), vn=abs(b0-.5)*2., v2=abs(n3(vP*.17+b0*.35+.7)-.5)*2.; alb=mix(vec3(.50,.48,.45),vec3(.20,.20,.215),smoothstep(.16,.0,vn)*.75); alb=mix(alb,vec3(.30,.27,.22),smoothstep(.10,.0,v2)*.5); alb*=.80+.25*a0; n=normalize(mix(gn,n,.06)); rough=.34; float ew=gn.y>.5?1.:.82; alb*=ew; }
    #endif
    #ifdef CARVED
    alb=alb*1.35+vec3(.030); n=normalize(mix(gn,n,.45));
    #endif
  #elif KIND==2
    #ifdef GRAINX
    vec3 pp=vP.zyx; tri(pp,gn.zyx,.55,alb,n); n=n.zyx;
    #else
    #ifdef DOOR
    vec3 pd=vP.yxz; tri(pd,gn.yxz,.55,alb,n); n=n.yxz;
    #else
    tri(vP,gn,.55,alb,n);
    #endif
    #endif
    float l=dot(alb,vec3(.33)); alb=mix(vec3(l),alb,.72)*vec3(.45,.43,.375); rough=.34+mid*.22;
    #ifdef DOOR
    alb*=vec3(1.38,.86,.56);
    #ifndef SEAL
    if(vL.y>5.2){ float dx=2.5-vL.x, R=4.; if(length(vec2(dx+1.5,vL.y-5.2))>R) discard; }
    #endif
    // Flat-sawn oak: long cathedral figure per board, then pores, then a dark edge where boards meet.
    float bd=floor(vL.x/.5), bx=fract(vL.x/.5)-.5; float sd=fract(sin(bd*12.99+2.)*437.5); bool rail=abs(abs(vL.z)-.09)<.045&&(abs(vL.y-.35)<.18||abs(vL.y-2.9)<.18||abs(vL.y-5.1)<.18); vec2 gq=rail?vec2(vL.y*2.+vL.x*.0,vL.x*1.3):vec2(bx+sd,vL.y+sd*17.);
    #ifdef INNER
    rail=false; gq=vec2(bx+sd,vL.y+sd*17.);
    #endif
    float wr=texture(uNoise,vec2(gq.x*.16,gq.y*.030)).r, wr2=texture(uNoise,vec2(gq.x*.5+.3,gq.y*.05)).g; float cx=rail?gq.x*.4:(bx-(sd-.5)*.4); float ring=sin((cx*cx*13.+wr*3.4+wr2*.8-gq.y*.16)*15.); float fig=smoothstep(-.5,.95,ring);
    float pore=texture(uNoise,vec2(gq.x*3.1,gq.y*.055)).b*.6+texture(uNoise,vec2(gq.x*7.3,gq.y*.13)).r*.4;
    alb=mix(alb,vec3(dot(alb,vec3(.33)))*vec3(1.25,.80,.50),.4); alb*=mix(.52,1.30,fig)*(.62+.76*smoothstep(.25,.75,pore))*(.78+.44*sd); if(!rail) alb*=mix(.35,1.,smoothstep(.5,.455,abs(bx)));
    n=normalize(n+vec3((fig-.5)*.16+(pore-.5)*.30,0.,0.));
    alb*=1.75; rough=.46;
    #ifdef INNER
    bool hi=vP.z<-70.; alb*=vec3(.50,.54,.58)*(hi?.75:1.5); ao*=hi?.45:.9; rough=.75;
    #endif
    #endif
    #ifdef CLOTH
    float drop=clamp((1.41-vP.y)/.84,0.,1.); float valley=abs(gn.y)>.8||gn.z<.2?1.:smoothstep(-.1,1.,(vP.z+64.425)/(.105*pow(max(drop,.001),.75)+.014))*.62+.38; float dm=sin(vP.x*21.+sin(vP.y*26.)*1.2)*sin(vP.y*26.+sin(vP.x*21.)*1.2);
    alb=vec3(.43,.37,.27)*(.82+mid*.25)*(1.+.07*smoothstep(.1,.5,dm)); n=gn; ao=mix(1.,valley,smoothstep(.0,.30,drop))*(1.+.30*gn.x*step(abs(gn.y),.8)); rough=.8;
    float hb=vP.y-.575; float band=smoothstep(.185,.18,hb); alb=mix(alb,vec3(.20,.022,.022)*(.8+mid*.4),band); float gold=smoothstep(.02,.0,abs(hb-.115)+.35*abs(fract(vP.x*9.)-.5)*.11-.012)+smoothstep(.172,.176,hb)*smoothstep(.198,.194,hb)+smoothstep(.034,.026,hb)*(.6+.4*sin(vP.x*260.)); alb=mix(alb,vec3(.62,.38,.12),clamp(gold,0.,1.)); rough=mix(rough,.4,clamp(gold,0.,1.));
    #endif
    #ifdef TABLETOP
    if(gn.y>.9&&vP.y>.7){ float sx=abs(abs(vL.x)-.40), sz=abs(fract((-vP.z-7.4)/.82)-.5)*.82; float d=length(vec2(sx,sz)); ao=mix(.28,1.,smoothstep(.10,.21,d)); float gx=length(vec2(abs(vL.x)-.2,(fract((-vP.z-7.4)/.82)-.5)*.82-.17)); ao*=mix(.45,1.,smoothstep(.03,.09,gx)); }
    if(vP.y>.7&&gn.y>.1&&gn.y<.97) ao=.25;
    #endif
  #elif KIND==3
    alb=vec3(1.,.74,.34); metal=1.; rough=.13+mid*.12;
    #ifdef GILT
    rough=.30;
    #endif
  #elif KIND==4
    alb=vec3(.10,.10,.11)*(.6+fine*.8); metal=.75; rough=.5;
    #ifdef FORGED
    alb=vec3(.155,.165,.185)*(.55+fine*.7+mid*.2); metal=.35; rough=.42; n=normalize(n+(vec3(n3(vP*2.7+.1),n3(vP*2.7+.4),n3(vP*2.7+.7))-.5)*.35);
    #endif
  #elif KIND==5
    vec2 g=vP.xz/vec2(1.15,1.75); g.x+=step(1.,mod(floor(g.y),2.))*.5; vec2 id=floor(g),f=fract(g);
    vec4 h=texture(uNoise,(id+.5)*vec2(.1371,.2193)); vec2 ed=min(f,1.-f)*vec2(1.15,1.75); float eg=min(ed.x,ed.y);
    vec3 sd=pow(texture(uDiff,vP.xz*.16+h.xy*7.,4.).rgb,vec3(2.2)); float sl=dot(sd,vec3(.33));
    alb=vec3(.072,.070,.072)*(.35+h.r*1.25)*(.55+sl*6.)*(.6+mid*.7);
    float grout=smoothstep(.006,.016,eg+fine*.006-.003); alb*=mix(.25,1.,grout);
    float wear=smoothstep(.35,.75,texture(uNoise,vP.xz*.07).g);
    rough=mix(.06,.27,wear)+(1.-grout)*.5+fine*.05;
    float bev=1.-smoothstep(.01,.05,eg); vec2 bd=ed.x<ed.y?vec2(f.x<.5?-1.:1.,0.):vec2(0.,f.y<.5?-1.:1.);
    vec2 rip=(texture(uNoise,vP.xz*.33).rg-texture(uNoise,vP.xz*.33+.01).rg)*.16;
    n=normalize(vec3((h.gb-.5)*.022+bd*bev*.035+rip,1.).xzy);
  #endif
  #if KIND==5
    vec2 ip=vP.xz-vec2(0.,-57.6); float ir=length(ip), inl=0.; if(ir<2.2){ float ia=atan(ip.x,ip.y); float s8=abs(fract(ia/.7854)-.5)*2., s4=abs(fract(ia/1.5708)-.5)*2.; float aa=fwidth(ir)*1.2+.004;
      float st=0.,half8=0.; for(int k=0;k<2;k++){ float an=mod(ia+(k==0?0.:.7854),1.5708)-.7854, sg=sign(an); an=.7854-abs(an); vec2 q=vec2(cos(an),sin(an))*ir, A=vec2(k==0?1.34:1.84,0.), C=vec2(.7071,.7071)*.62, eN=normalize(vec2(C.y-A.y,A.x-C.x)); float sd8=dot(q-A,eN), w8=fwidth(sd8)*.9+.002; float f=1.-smoothstep(-w8,w8,sd8); float hs=sin((ia+(k==0?0.:.7854)-.7854)*4.)*.25*ir, hw8=fwidth(hs)*.9+.002; half8=mix(half8,smoothstep(-hw8,hw8,hs),f); st=max(st,f); }
      float ring=1.-smoothstep(.035-aa,.035+aa,abs(ir-2.05)); ring=max(ring,1.-smoothstep(.018-aa,.018+aa,abs(ir-1.93))); ring=max(ring,(1.-smoothstep(.016-aa,.016+aa,abs(ir-.42))));
      inl=max(ring,st*smoothstep(.40,.44,ir)); float in2=1.-smoothstep(2.05,2.05+aa,ir); alb=mix(alb,vec3(.030,.040,.060)*(.6+mid),in2*.8); alb=mix(alb,mix(vec3(.13,.085,.035),vec3(.40,.25,.085),half8)*(.8+.3*fine),inl); rough=mix(rough,.16,in2*.7); }
  #endif
  #if KIND==6
    vec4 bt=texture(uBan,vec2((vB.x+uCol)*.25,vB.y)); alb=pow(bt.rgb,vec3(2.2))*1.35; float gl=smoothstep(.10,.45,alb.r+alb.g-alb.b*1.2)*smoothstep(.22,.42,alb.g+alb.b); float wv=sin(vB.x*900.)*sin(vB.y*3200.); alb*=.90+.10*wv*smoothstep(.02,.004,fwidth(vB.x)); alb*=.8+.35*mid; rough=mix(.9,.42,gl); float hemd=(1.-.125+.125*abs(vB.x*2.-1.))-vB.y; alb=mix(alb,vec3(.45,.27,.08)*(.5+.5*abs(sin(vB.x*190.))),smoothstep(.014,.010,hemd)); if(gl_FrontFacing==(uFlip<0.)) alb*=1.;
  #endif
  vec3 c=vec3(0.);
  if(vP.z<.35){
    hallLight(vP,n,diff,ldir,lcol,moon);
    #if KIND==5
      vec2 fu=vec2((vP.x+13.)/26.,(vP.z+72.)/72.); fu.x=clamp(fu.x,.002,.998)*.5; float a=texture(uFloorMap,fu).r,b=texture(uFloorMap,fu+vec2(.5,0.)).r; a*=a*uFloorMax.x; b*=b*uFloorMax.y;
      ao=clamp(a/max(.2,diff.r/uWarm.r),0.,1.);
      diff=uWarm*a+uCold*b*(1.+uFlashE);
    #endif
  } else { vec3 p=portalLight(vP,n); diff=p+entranceLight(vP,n); ldir=normalize(vec3(clamp(vP.x,-2.,2.)*uOpen,2.5*uOpen,.6)-vP); lcol=p*.8; moon=vec3(0.); }
  #if KIND==0 || KIND==1
    if(vP.z<.35) diff*=mix(.42,1.12,smoothstep(.5,7.5,vP.y+(big-.5)*3.));
  #endif
  diff+=localLight(vP,n);
  #ifdef RIB
  // The candle field sits under the vault, above the top of the baked volume: light its underside directly.
  { float up=max(vP.y-9.5,0.); float lit=exp(-up*.085)*(.10+.90*smoothstep(-.25,.95,-n.y))*(.92+.08*sin(uTime*1.7+vP.z*.8+vP.x*.5)); diff+=vec3(1.,.60,.31)*uWarm.r*.80*lit; moon+=vec3(.10,.16,.30)*.30*max(n.y*.6+.4,0.); }
  #endif
  vec3 f0=mix(vec3(.04),alb,metal); float nv=max(dot(n,v),0.);
  vec3 F=f0+(max(vec3(1.-rough),f0)-f0)*pow(1.-nv,5.);
  c=alb*(1.-metal)*(diff*ao+moon);
  c+=lcol*f0*(KIND<2?3.:25.)*ggx(n,v,ldir,max(rough,.22))*ao*(metal>.5?.15:1.)+moon*f0*8.*ggx(n,v,uMoonDir,max(rough,.25));
  #if KIND==3
    // The captured cube only knows the Great Hall; out here the metal reflects the torches directly.
    if(vP.z>.6){ vec3 r=reflect(-v,n); float s=0.; for(int i=0;i<NET;i++){ vec3 d=ET[i]-vP; float q=dot(d,d); if(q>80.) continue; float a=max(dot(r,d/sqrt(q)),0.); s+=(pow(a,60.)*4.5+pow(a,9.)*.30)/(1.+q*.10); } c=c*.35+f0*vec3(.80,.72,.62)*(vec3(1.,.62,.30)*s*uEnt*1.15+diff*.055)*(.55+.6*mid); }
  #endif
  #if KIND==5
    if(uCapture<.5){
      float dist=length(cameraPosition-vP); vec2 off=n.xz*vec2(.55,.9)*clamp(6./dist,.12,1.); float lod=rough*9.*clamp(6./dist,.3,1.), sp=rough*.035*clamp(8./dist,.25,1.2);
      vec2 ru=suv+vec2(dot(off,vec2(viewMatrix[0][0],viewMatrix[2][0])),-dot(off,vec2(-viewMatrix[0][2],-viewMatrix[2][2])))*.35;
      vec3 r=vec3(0.); float j=ign(gl_FragCoord.xy)-.5;
      for(int i=0;i<5;i++){ float k=(float(i)-2.+j)*.5; r+=textureLod(uRefl,ru+vec2(k*sp*.22,k*sp*1.6),lod).rgb; }
      r/=5.; float fr=.085+.80*pow(1.-nv,3.8); fr=mix(fr,max(fr,.5),inl); r*=mix(vec3(1.),vec3(1.5,1.02,.45),inl); c+=r*fr*(1.-rough*.9);
    }
  #elif KIND==3 || KIND==2 || KIND==4
    if(uCapture<.5 && vP.z<.35){
      vec3 rr=reflect(-v,n);
      // Re-aim the single captured cube at the candle layer so highlights slide along the table as you walk.
      if(rr.y>.02){ float t=(8.-vP.y)/rr.y; vec3 hp=vP+rr*min(t,40.); rr=hp-vec3(hp.x*0.,1.6,mix(-30.,vP.z,.96)); }
      vec3 e=textureLod(uEnv,rr,rough*6.5).rgb;
      c+=e*F*ao*(metal>.5?1.7:.8);
    } else if(uCapture<.5) c+=lcol*F*.6;
  #endif
  #if KIND==0 || KIND==1
    #ifdef RIB
    c*=1.-.55*k;
    #endif
    if(dissolves) c=mix(c,s,k)+dust;
  #endif
  #ifdef GILT
    c=c*1.25+vec3(.30,.165,.045)*float(GILT)*(.75+.9*pow(1.-nv,1.5))*(.8+.8*max(n.y,0.));
  #endif
  #if KIND==6
    if(vP.y<.9) c=c*2.2+alb*vec3(.10,.07,.045);
  #endif
  o=vec4(c,1.);
}`;

export const glassFrag = NOISE_LIB + /* glsl */`
in vec3 vP,vN,vL; out vec4 o; uniform sampler2D uSkyTex; uniform vec2 uRes; uniform float uFlashE,uStorm; uniform vec3 uMoonDir;
void main(){
  vec2 q=abs(vP.z+72.9)<.3||vP.z>.5?vP.xy:vP.zy; float a=.7071; vec2 d=mat2(a,a,-a,a)*q*3.6; vec2 f=abs(fract(d)-.5); vec2 id=floor(d);
  vec4 h=texture(uNoise,(id+.5)*vec2(.173,.291)); float lead=smoothstep(.5,.455,max(f.x,f.y));
  vec2 suv=gl_FragCoord.xy/uRes+(h.rg-.5)*.03; vec3 s=texture(uSkyTex,suv).rgb;
  float side=vP.x>12.?1.:(vP.x<-12.?.30:.62); float hgt=smoothstep(4.,15.,vP.y);
  vec3 mist=vec3(.13,.23,.44)*1.25*(1.-uStorm*.5)*side*(.35+h.b*.65)*(.5+.7*hgt);
  vec3 c=s*.7+mist*(1.+uFlashE*.9); c*=mix(.10,1.,lead);
  float k=smoothstep(14.,20.,vP.y); o=vec4(mix(c,texture(uSkyTex,gl_FragCoord.xy/uRes).rgb,k),1.);
}`;

export const fsVert = `out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,1.,1.); }`;

export const skyFrag = NOISE_LIB + SKY_LIB + `in vec2 vUv; out vec4 o; uniform mat4 uInvVP; uniform vec3 uCam;
void main(){ vec4 p=uInvVP*vec4(vUv*2.-1.,1.,1.); vec3 d=normalize(p.xyz/p.w-uCam); float cv; vec3 c=skyColor(d,cv); o=vec4(c,1.); }`;

export const starVert = NOISE_LIB + SKY_LIB + /* glsl */`
in vec4 aStar; in vec3 aCol; out vec3 vC; uniform float uPx;
void main(){
  vec3 d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*d,1.); gl_Position=p.xyww;
  float air=smoothstep(.03,.35,d.y); float tw=1.+(.55-.35*air)*sin(uTime*(1.5+aStar.y*4.)+aStar.z*40.)*sin(uTime*.9+aStar.y*17.);
  float b=aStar.x*tw*air*(1.-cloudCover(cloudRaw(d))*.97); float s=clamp(.9+sqrt(aStar.x)*1.15,1.1,4.6);
  gl_PointSize=s*uPx; vC=aCol*b/(s*s)*15.; if(b<.004) gl_Position=vec4(2.,2.,2.,1.);
}`;
export const starFrag = `in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); o=vec4(vC*(exp(-r*5.)+.06*exp(-r*1.2))*smoothstep(1.,.6,r),0.); }`;

export const BOB = /* glsl */`uniform float uBobK; vec3 bob(vec4 c,float ph){ float t=uTime; return c.xyz+uBobK*vec3(.035*sin(t*.31+ph*50.),.075*sin(t*.47+ph*6.283)+.03*sin(t*.93+ph*31.),.035*cos(t*.27+ph*23.)); }`;

export const waxVert = NOISE_LIB + BOB + /* glsl */`in vec4 aPos; in float aPh; out vec3 vP,vN; out float vH; out float vLen; uniform float uShow;
void main(){ vec3 c=bob(aPos,aPh); float r=.020+.011*fract(aPh*7.); vH=position.y; vLen=aPos.w; float lean=sin(uTime*.4+aPh*9.)*.02*uBobK;
 vec3 p=c+vec3(position.x*r+lean*position.y*aPos.w,position.y*aPos.w,position.z*r); vP=p; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`;
export const waxFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec3 vP,vN; in float vH; in float vLen; out vec4 o; uniform float uFlip;
void main(){ vec3 n=normalize(vN),d,l,c,m; if(uFlip<0.) n=n; hallLight(vP,n,d,l,c,m); float dn=(1.-vH)*vLen;
 vec3 a=vec3(.86,.62,.36); vec3 col=a*(d*.42+vec3(dot(m,vec3(.33)))*vec3(.085,.065,.05)+vec3(.030,.015,.005)); col+=vec3(1.5,.60,.16)*exp(-dn*17.)*1.7+vec3(.50,.19,.05)*exp(-dn*5.)*.32; if(n.y<-.5) col+=vec3(.16,.06,.015); o=vec4(col,1.); }`;

export const flameVert = NOISE_LIB + BOB + /* glsl */`in vec4 aPos; in float aPh; out vec2 vQ; out float vF,vK; uniform float uPxH,uHalo;
void main(){
  vec3 c=bob(aPos,aPh); c.y+=aPos.w+.035; float ph=aPh*40.;
  float f=1.+.10*sin(uTime*9.+ph)+.08*sin(uTime*14.7+ph*2.3)+.10*sin(uTime*3.1+ph*1.7); float gust=sin(uTime*.6+aPos.z*.15)*.5+.5; vF=f*(1.-.18*gust*fract(aPh*13.));
  vec4 vc=viewMatrix*vec4(c,1.); vec2 up=(viewMatrix*vec4(0.,1.,0.,0.)).xy; float ul=length(up); up=ul>.001?up/ul:vec2(0.,1.); float fs=max(ul,.42);
  float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.1); float need=max(1.,1.35/(.018*px)); vK=1./(need*need)*min(need,1.9); 
  float S=.30; vec2 q=position.xy; vQ=q*S/need; 
  vec2 off=vec2(up.y,-up.x)*q.x*S+up*q.y*S*fs+vec2(0.); vc.xy+=off; vc.xyz*=1.-.04/max(length(vc.xyz),.2);
  gl_Position=projectionMatrix*vc;
}`;
export const flameFrag = NOISE_LIB + /* glsl */`in vec2 vQ; in float vF,vK; out vec4 o; uniform float uHalo;
void main(){
  vec2 q=vQ; float r=length(q); float y=(q.y+.032)/(.105*vF); q.x+=sin(uTime*7.+vF*30.)*.004*max(y,0.);
  float w=.0165*sqrt(max(y,0.))*(1.-y)*2.35; float body=(y>0.&&y<1.)?smoothstep(w,w*.35,abs(q.x)):0.;
  vec3 col=mix(vec3(3.4,1.15,.20),vec3(9.,5.6,2.3),smoothstep(.95,.25,y))*body; col*=mix(.35,1.,smoothstep(.0,.22,y));
  col+=vec3(.10,.16,.5)*body*smoothstep(.2,.0,y);
  float h=exp(-r*r*260.)*.42+exp(-r*24.)*.22; h*=smoothstep(.30,.14,r); col+=vec3(1.,.47,.13)*h*uHalo*vF;
  o=vec4(col*vK,0.);
}`;

export const snowVert = NOISE_LIB + LIGHT_LIB + /* glsl */`uniform float uPxH,uSnow; in vec3 aR; out vec3 vC; out vec2 vR;
void main(){ vR=vec2(aR.x*40.+uTime*(aR.y-.5)*1.6,aR.z*9.); float H=16.; float sp=.45+aR.x*.45; float y=19.-mod(position.y*H+uTime*sp,H); vec3 p=vec3(position.x*12.+sin(uTime*(.5+aR.x*.5)+aR.y*30.)*.45,y,position.z*-71.+cos(uTime*.43+aR.z*30.)*.45);
 vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.3); float s=(.046+pow(aR.y,3.)*.095)*px; float fade=smoothstep(3.3,6.2,y)*smoothstep(19.,15.5,y)*step(aR.z,uSnow)*smoothstep(.6,2.5,-vc.z);
 gl_PointSize=clamp(s,2.2,44.); float k=min(1.,s/3.2); vec4 w=texture(uVolW,(p-VMIN)/VSIZE); vC=(uWarm*w.a*.34+vec3(.27,.33,.46)*.55*(1.+uFlashE*.6))*fade*k*k*3.4*mix(1.,.50,smoothstep(6.,24.,s)); }`;
// Lobed, off-centre clumps: a round dot this size is indistinguishable from a star.
export const snowFrag = `in vec3 vC; in vec2 vR; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; float c=cos(vR.x),s=sin(vR.x); q=mat2(c,s,-s,c)*q; q.y*=1.25+.35*sin(vR.y); float a=atan(q.y,q.x), r=length(q)*(1.22+.11*cos(a*3.+vR.y)+.09*cos(a*5.-vR.y*2.)); float d=smoothstep(1.,.0,r)*1.25*(.75+.25*cos(r*7.+vR.y)); o=vec4(vC*d,0.); }`;

export const dustFrag = `in vec3 vC; out vec4 o; void main(){ vec2 q=gl_PointCoord*2.-1.; o=vec4(vC*smoothstep(1.,.1,dot(q,q)),0.); }`;
export const dustVert = NOISE_LIB + LIGHT_LIB + /* glsl */`uniform float uPxH; in vec3 aR; out vec3 vC;
void main(){ vec3 B=vec3(9.,5.,9.); vec3 p=position*B+vec3(uTime*.03*(aR.x-.5),-uTime*.018*aR.y,uTime*.04*(aR.z-.3))+vec3(sin(uTime*.2+aR.x*40.),cos(uTime*.17+aR.y*40.),sin(uTime*.13+aR.z*40.))*.12; p=cameraPosition+mod(p-cameraPosition,B)-B*.5;
 vec4 vc=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*vc; float px=uPxH*projectionMatrix[1][1]/max(-vc.z,.2); gl_PointSize=clamp(.007*px,1.2,5.); float k=min(1.,.007*px/1.2);
 float mv=p.z<0.?moonTap(p):0.; vec3 l=p.z<0.?uWarm*texture(uVolW,(p-VMIN)/VSIZE).a*.25+uMoonCol*mv*uMoonPow*.5:uWarm*uOpen*.3*smoothstep(3.5,1.,abs(p.x)); vC=l*k*k*smoothstep(.3,1.2,-vc.z)*smoothstep(4.5,3.,-vc.z)*step(.02,p.y)*(.4+.6*sin(uTime*.7+aR.x*60.)); }`;

export const volFrag = NOISE_LIB + LIGHT_LIB + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uInvVP; uniform vec3 uCam; uniform float uFog; uniform vec2 uVRes; uniform mat4 uProj;
vec3 wp(vec2 u){ float z=texture(uDepth,u).r; vec4 p=uInvVP*vec4(u*2.-1.,z*2.-1.,1.); return p.xyz/p.w; }
void main(){
  float z=texture(uDepth,vUv).r; vec3 p=wp(vUv); vec3 rd=p-uCam; float dist=length(rd); rd/=dist; float j=ign(gl_FragCoord.xy);
  float ao=1.;
  #ifdef AO
  if(z<.99999&&dist<45.){ vec2 px=1./uVRes; vec3 a=wp(vUv+vec2(px.x,0.)),b=wp(vUv-vec2(px.x,0.)),c=wp(vUv+vec2(0.,px.y)),d=wp(vUv-vec2(0.,px.y));
    vec3 dx=abs(length(a-uCam)-dist)<abs(length(b-uCam)-dist)?a-p:p-b, dy=abs(length(c-uCam)-dist)<abs(length(d-uCam)-dist)?c-p:p-d; vec3 n=normalize(cross(dx,dy)); if(dot(n,rd)>0.) n=-n;
    float occ=0.; for(int i=0;i<AO;i++){ float k=(float(i)+j)/float(AO); float an=float(i)*2.39996+j*6.283; float R=mix(.06,.75,k*k); vec2 of=vec2(cos(an),sin(an))*R/dist*vec2(uProj[0][0],uProj[1][1])*.5; of=clamp(of,-.12,.12); vec3 s=wp(vUv+of)-p; float l=dot(s,s); occ+=max(0.,dot(s,n)-.012*dist*.12-.004)/(l+.015)*smoothstep(1.1,.2,l)*sqrt(l+.015); }
    ao=clamp(1.-occ/float(AO)*1.9,0.,1.); ao=mix(ao,1.,smoothstep(25.,45.,dist)); }
  #endif
  float far=min(dist,62.); vec3 L=vec3(0.); float T=1.; float dt=far/float(STEPS);
  float mu=dot(rd,uMoonDir); float ph=.45+1.1*pow(max(mu,0.),4.)+.25*pow(max(-mu,0.),2.);
  float lift=1.-.72*smoothstep(.12,.75,rd.y);
  for(int i=0;i<STEPS;i++){ float t=(float(i)+j)*dt; vec3 q=uCam+rd*t; float dn=uFog*lift*(q.z<0.?1.-.85*smoothstep(0.,5.,uCam.z):1.)*(.55+.9*texture(uNoise,q.xz*.035+vec2(q.y*.05,uTime*.004)).r);
    vec3 s; if(q.z<.6){ if(q.y>20.) break; vec3 u=(q-VMIN)/VSIZE; float w=texture(uVolW,u).a; s=uWarm*w*w/(w+.8)*.42+uCold*texture(uVolC,u).a*.35*(1.+uFlashE)+uMoonCol*uMoonPow*moonTap(q)*ph*.42*(1.-.65*smoothstep(.2,.8,rd.z)); }
    else { float W=2.5*(1.-cos(uOpen*1.5)); vec3 to=vec3(0.,3.,.6)-q; float dd=dot(to,to); float beam=smoothstep(W+1.4+q.z*.35,W*.3,abs(q.x))*smoothstep(8.4+q.z*.1,4.,q.y); s=uWarm*(W*7./(dd+9.)*mix(8.,1.3,smoothstep(.3,1.,uOpen))*beam*.55*smoothstep(-1.,3.,uCam.z))+vec3(.02,.03,.05)*.2; 
      float shut=1.-smoothstep(0.,.25,uOpen); s+=1.9*uWarm*shut*(22.*exp(-q.y*4.)*exp(-(q.z-.6)*.8)*smoothstep(3.,2.,abs(q.x))+6.*exp(-abs(q.x)*7.)*exp(-(q.z-.6)*1.1)*smoothstep(9.,7.,q.y)); }
    L+=s*dn*T*dt; T*=exp(-dn*dt*.5); }
  o=vec4(L,ao);
}`;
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
export const finalFrag = NOISE_LIB + `in vec2 vUv; out vec4 o; uniform sampler2D uSrc,uBloom; uniform float uExp,uBloomK,uFade,uVig; uniform vec2 uRes;
vec3 aces(vec3 x){ x=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.); }
void main(){ vec3 c=mix(texture(uSrc,vUv).rgb,texture(uBloom,vUv).rgb,uBloomK); vec2 q=vUv-.5; c*=mix(1.,smoothstep(1.05,.25,length(q*vec2(1.05,.95))),uVig); c=aces(c*uExp); c=pow(c,vec3(1./2.2)); float g=ign(gl_FragCoord.xy+fract(uTime*7.13)*100.)-.5; c+=g*(.012+.010*(1.-dot(c,vec3(.33)))); o=vec4(c*uFade,1.); }`;

export const fireVert = NOISE_LIB + `in vec4 aPos; out vec2 q; out float vS; uniform float uFireK; void main(){ q=position.xy; vS=aPos.w; vec4 vc=viewMatrix*vec4(aPos.xyz+vec3(0.,.32,0.),1.); vec2 up=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xy+vec2(0.,1e-4)); vc.xy+=vec2(up.y,-up.x)*q.x*.75+up*q.y*.85; vc.xyz*=.97; gl_Position=projectionMatrix*vc; if(uFireK<.01) gl_Position=vec4(2.,2.,2.,1.); }`;
export const fireFrag = NOISE_LIB + `in vec2 q; in float vS; out vec4 o; uniform float uFireK; void main(){ float t=uTime, y=(q.y*.85+.36)/.78; vec2 p=vec2(q.x*.75,y*.78);
  float a=texture(uNoise,vec2(p.x*.55+vS,p.y*.30-t*.42)).r-.5, b=texture(uNoise,vec2(p.x*1.3-vS,p.y*.75-t*.85)).g-.5; p.x+=(a*.34+b*.16)*smoothstep(0.,.7,y);
  float w=.155*pow(clamp(1.-y*.92,0.,1.),.75)*smoothstep(-.06,.16,y); float d=1.-abs(p.x)/max(w,.001); float body=smoothstep(0.,.55,d+b*.9*y)*step(-.06,y)*step(y,1.08); float core=smoothstep(.25,1.,d+a*.5-y*.45);
  vec3 c=mix(vec3(1.9,.42,.05),vec3(5.2,2.5,.62),core)*body*mix(1.,.45,y); float r=length(q*vec2(.75,.85)+vec2(0.,.12)); c+=vec3(1.,.42,.11)*(exp(-r*r*18.)*.26+exp(-r*5.5)*.12)*smoothstep(.75,.35,r)*(.92+.08*sin(t*9.+vS*40.)); o=vec4(c*uFireK,0.); }`;

// Cut stones: each facet takes the torches on its own, with a second hidden facet behind it for depth. Falling stones are timed here, not on the CPU.
export const gemVert = NOISE_LIB + `in vec3 aCol; in vec4 aFall; out vec3 vP,vN,vC; out float vR; void main(){ mat4 m=instanceMatrix; vR=fract(dot(m[3].xyz,vec3(17.3,9.1,5.7))*13.7); vec3 q=mat3(m)*position, w=m[3].xyz; if(aFall.w>.5){ float t=fract(uTime/aFall.x+aFall.y)*aFall.x, d=4.*t*t; float y=w.y-d; float a=t*7.; q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz; if(y<aFall.z) q*=0.; w.y=max(y,aFall.z); } if(aFall.x<0.) vR=-1.; vP=w+q; vN=mat3(m)*normal; vC=aCol; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
export const gemFrag = NOISE_LIB + LIGHT_LIB + `in vec3 vP,vN,vC; in float vR; out vec4 o; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n; vec3 e=localLight(vP,normalize(n+vec3(0.,.2,.9)))+vec3(.02,.025,.04);
  vec3 b=normalize(n.yzx*vec3(1.,-1.,1.)+vec3(vR-.5,.3,.2)), r=reflect(-v,n), r2=reflect(refract(-v,n,.6),b); float s=0.,s2=0.; for(int i=0;i<NET;i++){ vec3 d=ET[i]-vP; float q=dot(d,d); if(q>30.) continue; d/=sqrt(q); s+=pow(max(dot(r,d),0.),90.)/(1.+q*.25); s2+=pow(max(dot(r2,d),0.),10.)/(1.+q*.25); }
  // Deep body colour, a lit back facet, and a hard white glint: the contrast between the three is what reads as cut stone.
  float lum=dot(e,vec3(.33)), back=pow(abs(dot(b,v)),3.), rim=pow(1.-max(dot(n,v),0.),2.5); vec3 deep=vC*vC; vec3 c=deep*lum*(.05+.10*max(n.y,0.))+vC*lum*back*.85*step(.35,fract(vR*7.+dot(n,vec3(3.1,5.3,2.7))))+mix(vC,vec3(1.),.25)*s2*uEnt*.9+deep*(.030+.020*sin(uTime*.7+vR*40.))+vC*rim*lum*.25+vec3(1.,.86,.66)*s*step(0.,vR)*uEnt*9.*(.6+.4*sin(uTime*5.+vR*60.)); o=vec4(c,1.); }`;
export const blownVert = `out vec3 vP,vN; void main(){ vec4 p=modelMatrix*instanceMatrix*vec4(position,1.); vP=p.xyz; vN=mat3(instanceMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*p; }`;
export const blownFrag = NOISE_LIB + LIGHT_LIB + `in vec3 vP,vN; out vec4 o; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); float nv=dot(n,v); if(nv<0.){ n=-n; nv=-nv; } vec3 r=reflect(-v,n); float f=pow(1.-nv,3.), s=0.; for(int i=0;i<NET;i++){ vec3 d=ET[i]-vP; float q=dot(d,d); if(q>60.) continue; s+=pow(max(dot(r,d/sqrt(q)),0.),260.)/(1.+q*.08); } o=vec4((vec3(1.,.62,.30)*.16*f+vec3(1.,.72,.40)*s*2.2)*uEnt+vec3(.05,.07,.12)*f,0.); }`;
// uLeak: brightness, position of whoever stands behind the door, how present they are.
export const leakVert = `in vec3 aK; out vec3 vK; out vec3 vP; void main(){ vK=aK; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }`;
export const leakFrag = NOISE_LIB + `in vec3 vK,vP; out vec4 o; uniform vec3 uLeak,uLeakC; void main(){ float x=(vK.x*2.-1.)*(vK.z<.5?1.5:1.), d=vK.y, i; float w=.07+.22*d; float feet=1.-uLeak.z*(vK.z<.5?.92*exp(-d*1.1):1.)*clamp(exp(-pow(abs(x-uLeak.y+.17)/w,4.))+exp(-pow(abs(x-uLeak.y-.17)/w,4.)),0.,1.);
  if(vK.z<.5) i=.95*exp(-d*5.)*(1.-d)*smoothstep(1.+.5*d,.80-.35*d,abs(x))*feet*(.75+.5*texture(uNoise,vP.xz*.5).r); else if(vK.z<1.5) i=1.9*feet*feet*smoothstep(1.,.93,abs(x)); else if(vK.z>2.5){ float e=abs(vK.x*2.-1.); i=(.9*smoothstep(.10,.03,e)+.10*exp(-e*4.)*(1.-e))*smoothstep(1.,.8,vK.y)*smoothstep(.28,.5,texture(uNoise,vec2(vP.y*.45,(vP.x+vP.z)*.37)).r)*feet; } else { float e=abs(vK.x*2.-1.); i=(2.2*smoothstep(.08,.02,e)+.42*exp(-e*4.)*(1.-e))*smoothstep(1.,.75,vK.y)*(.35+.65*texture(uNoise,vec2(vP.y*.6,.3)).r); } o=vec4(uLeakC*i*uLeak.x*(.94+.06*sin(uTime*7.)),0.); }`;
