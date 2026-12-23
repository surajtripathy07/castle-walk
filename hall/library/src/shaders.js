import * as L from './layout.js';
const { BOARDS, BAY } = L;
const f = (x) => { const s = String(+(+x).toFixed(4)); return /[.e]/.test(s) ? s : s + '.'; };
export const NOISE_LIB = /* glsl */`
uniform sampler2D uNoise; uniform float uTime;
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h12(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 r3(int a,int b,int c){ uvec3 v=uvec3(a,b,c)*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return vec3(v)*(1./4294967295.); }
vec4 nz(vec2 p){ return textureLod(uNoise,p,0.); }
// Coursed blocks with uneven lengths: x distance to joint, y id, z column, w row.
vec4 masonry(vec2 p,float rowH,float wid){
  p+=(nz(p*.11).rg-.5)*.05; float r=floor(p.y/rowH),a=h11(r*7.13+3.1),W=wid*(.72+.62*a),x=p.x/W+a*9.,i=floor(x);
  float lo=i+(h12(vec2(i,r))-.5)*.46,hi=i+1.+(h12(vec2(i+1.,r))-.5)*.46;
  if(x<lo){ hi=lo; i-=1.; lo=i+(h12(vec2(i,r))-.5)*.46; } else if(x>hi){ lo=hi; i+=1.; hi=i+1.+(h12(vec2(i+1.,r))-.5)*.46; }
  float fy=fract(p.y/rowH); vec2 e=vec2(min(x-lo,hi-x)*W,min(fy,1.-fy)*rowH); const float RR=.03; float d=min(min(e.x,e.y),RR-length(max(RR-e,0.)));
  return vec4(d,h12(vec2(i+31.7,r*1.7)),i,r);
}`;
export const fsVert = `in vec3 position; out vec2 vUv; void main(){ vUv=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`.replace('in vec3 position; ', '');

// ---------------------------------------------------------------- where the light comes from
const S = L.STACK, W0 = L.WINS[0];
const LIGHT = /* glsl */`
uniform vec4 uEL[${L.ENDL.length}]; uniform vec4 uTL[${L.TLAMPS.length}]; uniform sampler2D uRow; uniform vec4 uCar; uniform vec3 uLampCol,uMoonCol,uMoonDir,uCam,uSkyL; uniform float uAmb,uDay,uSoft; uniform vec2 uReach;
const float GAPH=${f(S.h)};
const float AX=${f(S.aisle)},RZ=${f(L.rowZ(0))},PT=${f(S.pitch)},GH=${f((S.pitch - S.t) / 2)};
float win(vec2 q,float s){ float h=(q.y-${f(W0.spring)})/${f(W0.apex - W0.spring)},w=${f(W0.hw)}*(h<0.?1.:sqrt(max(0.,1.-h*h))),o=0.; ${L.WINS.map(o => `o=max(o,smoothstep(s,-s,abs(q.x-(${f(o.z)}))-w));`).join(' ')} return o*smoothstep(-s,s,q.y-${f(W0.sill)})*step(h,1.); }
float leads(vec2 q,float s){ vec2 a=abs(fract(vec2(q.x+q.y*.62,q.x-q.y*.62)/.24)-.5)*.24; float d=.12-max(a.x,a.y); float k=smoothstep(-s,s,d-.009); float b=abs(fract(q.y/1.06+.1)-.5)*1.06; return k*smoothstep(-s,s,.53-b-.016); }
bool box(vec3 P,vec3 d,float far,vec3 lo,vec3 hi){ vec3 i=1./(d+vec3(1e-6)),a=(lo-P)*i,b=(hi-P)*i,m=min(a,b),M=max(a,b); float t0=max(max(m.x,m.y),m.z),t1=min(min(M.x,M.y),M.z); return t1>max(t0,.004)&&t0<far; }
const vec3 TA=vec3(${f(L.TABLE.x - L.TABLE.hw)},${f(L.TABLE.h - .05)},${f(L.TABLE.z - L.TABLE.hl)}),TB=vec3(${f(L.TABLE.x + L.TABLE.hw)},${f(L.TABLE.h - .004)},${f(L.TABLE.z + L.TABLE.hl)}),DA=vec3(${f(L.DESK.x - L.DESK.hw)},.0,${f(L.DESK.z - L.DESK.hd)}),TC=vec3(${f(L.TABLE2.x - L.TABLE2.hw)},TA.y,${f(L.TABLE2.z - L.TABLE2.hl)}),TD=vec3(${f(L.TABLE2.x + L.TABLE2.hw)},TB.y,${f(L.TABLE2.z + L.TABLE2.hl)}),DB=vec3(${f(L.DESK.x + L.DESK.hw)},${f(L.DESK.h - .004)},${f(L.DESK.z + L.DESK.hd)});
const vec3 HA=vec3(${f(L.HIDE.x - L.HIDE.t / 2)},0.,${f(L.HIDE.z1)}),HB=vec3(${f(L.HIDE.x + L.HIDE.t / 2)},${f(L.HIDE.h)},${f(L.HIDE.z0)});
float moonAt(vec3 P){ float t=(${f(-L.FRONT.hw - .25)}-P.x)/uMoonDir.x; if(t<0.) return 0.; vec3 q=P+uMoonDir*t; float s=.004+t*(.0035+uSoft),w=win(q.zy,s*2.); if(w<=0.) return 0.; return w*mix(leads(q.zy,s),.72,smoothstep(9.,24.,t+uSoft*400.)); }
// The morning sun slants on into the stacks, where only what passes over the first shelf or down the main aisle gets by.
float sunIn(vec3 P){ if(P.z>-14.15) return 1.; float t=(-14.15-P.z)/uMoonDir.z; vec3 q=P+uMoonDir*t; return max(smoothstep(AX+.03,AX-.05,abs(q.x)),smoothstep(GAPH,GAPH+.1,q.y)); }
struct Sf{ vec3 P,n,v,alb; float r,f0,ao,bd,dep; vec3 sn; };
vec3 gD,gS;
// What a lamp gives back off the wood and leather around it: least in the open front, most down a row, where two walls of books pass it along.
const float BF=.01,BA=.024,BR=.23,HW=.2;
float ggx(vec3 n,vec3 v,vec3 l,float r){ vec3 h=normalize(v+l); float a=r*r,nh=max(dot(n,h),0.),nv=max(dot(n,v),.05),nl=max(dot(n,l),0.),d=nh*nh*(a*a-1.)+1.,k=(r+1.)*(r+1.)*.125; return a*a/(3.1416*d*d)/(4.*(nl*(1.-k)+k)*(nv*(1.-k)+k))*nl; }
// The shade throws the light down; only a little goes up. What leaves by the open chimney lands on the roof as a dim round patch, stronger than true so the eye finds the beams at all.
void lamp(Sf s,vec3 L,float k,float vis,float bare,float hall){
  if(vis<=0.) return; vec3 D=L-s.P; float d2=dot(D,D),d=sqrt(d2); vec3 l=D/d; float dn=mix(mix(.2,1.,smoothstep(-.28,.5,l.y)),1.,bare)*(1.25-.25*bare); dn+=(1.-bare)*2.7*smoothstep(.76,.99,-l.y)*smoothstep(3.,6.,d); k*=vis*dn;
  float bs=1.; if(s.dep>0.){ float ln=dot(l,s.sn); bs=ln<=.0?0.:smoothstep(-.012,.03,s.bd-s.dep*l.y/ln); }
  float a=k/(d2+mix(.85,.3,bare))*exp(-d2*.012);
  gD+=uLampCol*(a*bs*max(dot(s.n,l),0.)+k*s.ao*(.05/(1.+d2*.55)+hall*(1.-.82*max(s.n.y,0.))*exp(-d*.17))); gS+=uLampCol*(a*bs*min(ggx(s.n,s.v,l,s.r),12.));
}
vec4 rowL(int r,int k){ return texelFetch(uRow,ivec2(k,clamp(r,0,${S.n})),0); }
// Each side of a row has four lamps in order of distance; a place takes the two it lies between.
int nearK(int r,int b,float ax){ return ax<abs(rowL(r,b+1).x)?b:ax<abs(rowL(r,b+2).x)?b+1:b+2; }
void lampRow(Sf s,vec4 l,float z,float vis,float hall){ if(l.w>0.) lamp(s,vec3(l.xy,z+sign(l.z)*.38),l.w,vis,0.,hall); }
// Light from a lamp in row r reaches a place outside that row only through the row's own mouth, at x = xe.
float mouth(vec3 P,vec3 L,float xe,float rc,float soft){ float t=(xe-P.x)/(L.x-P.x); if(t<0.||t>1.) return 1.; return smoothstep(GH+.05+soft,GH-.1-soft*.6,abs(mix(P.z,L.z,t)-rc)); }
void lights(Sf s){
  gD=vec3(0.); gS=vec3(0.); vec3 P=s.P,Q=P+s.sn*.12; float ax=abs(Q.x),sx=sign(P.x);
  if(P.z<${f(L.BACK - .001)}){
    gD+=uAmb*s.ao*vec3(.5,.6,1.)*.6;
    // The library's last two lamps reach in only through the arch, and lay its shape on the floor.
    for(int j=${L.ENDL.length - 2};j<${L.ENDL.length};j++){ vec3 l=uEL[j].xyz; float t=(${f(L.BACK - .2)}-P.z)/(l.z-P.z); vec2 q=mix(P.xy,l.xy,t); float h=max(0.,(q.y-${f(L.ARCH.spring)})/${f(L.ARCH.apex - L.ARCH.spring)}),w=${f(L.ARCH.hw)}*sqrt(max(0.,1.-h*h)); lamp(s,l,uEL[j].w,t<0.?1.:h<1.?smoothstep(w+.05,w-.08,abs(q.x)):0.,0.,0.); }
    if(uCar.w>0.){ vec3 D=uCar.xyz-P; float d=length(D),v=1.; D/=d; if(d<14.){ for(int i=0;i<${L.RS.n};i++){ float z=${f(L.RS.zc)}-${f(L.RS.pitch)}*float(i); vec3 a=vec3(${f(L.RS.x0)},0.,z-${f(L.RS.t / 2 - .012)}),b=vec3(${f(L.RS.x1)},${f(L.RS.sh)},z+${f(L.RS.t / 2 - .012)}); vec3 o=P+s.sn*.03; if(s.dep>0.) o+=s.sn*(s.dep); if(box(o,D,d,a,b)||box(o,D,d,vec3(-b.x,a.y,a.z),vec3(-a.x,b.y,b.z))){ v=0.; break; } } float e=dot(uCar.xyz-P,uCar.xyz-P); lamp(s,uCar.xyz,uCar.w*(.12+.88*e/(e+1.6)),v,1.,0.); } }
    return; }
  gD+=uAmb*s.ao*mix(vec3(1.,.72,.5),vec3(.5,.65,1.),smoothstep(-16.,-6.,P.z));
  if(P.z>-17.){ float k=smoothstep(-17.,-12.6,P.z); if(ax<9.2) for(int i=0;i<${L.TLAMPS.length};i++){ vec4 l=uTL[i]; vec3 D=l.xyz-P; float far=smoothstep(80.,40.,dot(D,D)),v=1.; if(far<=0.) continue; if(P.y<.8){ float d=length(D); D/=d; if(i<2?box(P,D,d,TA,TB):i<3?box(P,D,d,DA,DB):box(P,D,d,TC,TD)) v=0.; } if(i!=2&&(P.x>HA.x-.02)==(i<2)&&v>0.){ float d=length(D); if(box(P+s.sn*.02,D/d,d,HA,HB)&&s.dep<=0.) v=.12; } lamp(s,l.xyz,l.w*k*far,v,0.,BF); }
    if(P.z>uReach.x){ float m=moonAt(P); if(uDay>0.&&m>0.){ m*=sunIn(P); if(P.y<.81&&(box(P,uMoonDir,20.,TC,TD)||box(P,uMoonDir,20.,DA,DB))) m=0.; } if(m>0.&&P.y<.76&&box(P,uMoonDir,20.,TA,TB)) m=0.; if(m>0.&&P.x>HA.x+.02&&box(P,uMoonDir,20.,HA,HB)) m*=.18; float ln=dot(uMoonDir,s.sn),bs=s.dep>0.?(ln<=0.?0.:smoothstep(-.01,.03,s.bd-s.dep*uMoonDir.y/ln)):1.; gD+=uMoonCol*m*bs*max(dot(s.n,uMoonDir),0.); gS+=uMoonCol*m*bs*min(ggx(s.n,s.v,uMoonDir,s.r),6.);
      gD+=uMoonCol*.012*s.ao*exp(-max(0.,P.x+9.)*.28)*(.6-.4*s.n.x*-1.); }
    // By day the sky fills the reading end from the windows' side and thins out down the aisle and over the shelf tops.
    if(uDay>0.) gD+=uSkyL*s.ao*(.6-.4*s.n.x)*(.3+.7*exp(-max(0.,P.x+9.)*.17))*exp(-max(0.,-12.4-P.z)*.16-max(0.,ax-9.)*.35)*(P.z>-13.9?1.:max(smoothstep(AX+.6,AX-.4,ax),.5*smoothstep(GAPH-1.5,GAPH+2.,P.y))); }
  // Light comes over the shelf tops too, so the walls above them fade into the shade below instead of stopping at a line.
  bool wall=P.z>${f(L.FRONT.z1 - .3)}||P.z<${f(L.BACK + .3)}; float up=smoothstep(wall?${f(S.h - 4.6)}:${f(S.h - 2.6)},${f(S.h + .3)},P.y); bool inRow=ax>AX+.01; float rf=(RZ-Q.z)/PT; int r=int(floor(rf+.5)); float rc=RZ-PT*float(r);
  // Lamps on the shelf ends along the main aisle.
  int m=int(floor((${f(S.z0)}-P.z)/(PT*2.)+.35)); for(int j=m-1;j<=m+2;j++){ if(j<0||j>=${L.ENDL.length}) continue; vec4 l=uEL[j]; float v=1.; if(inRow&&P.y<${f(S.h)}) v=mix(mouth(P,l.xyz,AX*sx,rc,0.),1.,up); else if(ax>1.8&&!inRow) v=1.; lamp(s,l.xyz,l.w,v,0.,BA); }
  if(P.z<-12.3&&P.z>${f(L.BACK - .2)}){ int b=Q.x<0.?0:4; bool w=ax>${f(S.banks[1][1])},c=ax>${f(S.banks[0][1])}&&ax<${f(S.banks[1][0])},over=P.y>${f(S.h)};
    if(over||inRow&&!w&&!c){ int e=over||wall&&up>0.?1:0; float hall=mix(BR,BA,wall?up:over?1.:0.); for(int j=r-e;j<=r+e;j++){ int k=nearK(j,b,ax); float z=RZ-PT*float(j); for(int i=k;i<k+2;i++) lampRow(s,rowL(j,i),z,j==r||over?1.:up,hall); if(over&&k==b) lampRow(s,rowL(j,4-b),z,1.,BA); } }
    else for(int j=r-1;j<=r+1;j++){ float z=RZ-PT*float(j); for(int i=0;i<2;i++){ if(w&&i==1) break; int k=!inRow?i*4:w?b+3:b+1+i; vec4 l=rowL(j,k); float xe=!inRow?AX*(i==0?-1.:1.):sx*(w?${f(S.banks[1][1])}:i==0?${f(S.banks[0][1])}:${f(S.banks[1][0])}); lampRow(s,l,z,mix(mouth(P,vec3(l.xy,z),xe,z,inRow?.35:0.),1.,up),mix(HW,BA,up)); } } }
}
vec3 shade(Sf s,float metal){ lights(s); return s.alb*(1.-metal)*gD+mix(vec3(s.f0),s.alb,metal)*gS+(metal>0.?s.alb*metal*gD*.35:vec3(0.)); }
`;

// Only one book in the whole section has the stain, so the shelf it stands on is named here: first range, right hand, second face.
const STAINED = 11 + 16 * (L.STACK.n * L.STACK.banks.length * 2 + 2) + 1;
export const surfVert = /* glsl */`
in vec2 aDummy;
#ifdef USE_INSTANCING
in vec4 aI;
#endif
uniform float uHold;
#if KIND==4
in vec4 aK; in vec3 aT; flat out vec4 vK; flat out vec3 vT;
#endif
#if KIND==5
out vec3 vL,vLn; flat out vec3 vS;
#endif
out vec3 vP,vN; out vec2 vQ; flat out vec4 vI; invariant gl_Position;
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vI=vec4(0.);
#ifdef USE_INSTANCING
  p=instanceMatrix*p; mat3 m=mat3(instanceMatrix); n=m*(n/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))); vI=aI;
#endif
#if KIND==4
  vK=aK; vT=aT;
#endif
#if KIND==5
  vL=position; vLn=normal; vS=vec3(1.);
 #ifdef USE_INSTANCING
  vS=vec3(length(m[0]),length(m[1]),length(m[2]));
 #endif
#endif
  p=modelMatrix*p; vP=p.xyz; vN=mat3(modelMatrix)*n; vQ=uv; gl_Position=projectionMatrix*viewMatrix*p;
  if(uHold>0.) gl_Position.z=mix(gl_Position.z,(gl_Position.z+gl_Position.w)*.7-gl_Position.w,uHold);
}`.replace('in vec2 aDummy;\n', '');

const HEAD = /* glsl */`
in vec3 vP,vN; in vec2 vQ; flat in vec4 vI; out vec4 o;
#if KIND==5
in vec3 vL,vLn; flat in vec3 vS; uniform float uOpen,uHeld;
#elif KIND==2
uniform int uKind; uniform vec3 uTint,uFin; // uFin: rough, metal, mark (1 a written page, 2 rope, 3 the carried lamp's glass)
#endif
uniform sampler2D uDiff,uNor,uRefl; uniform sampler2D uTitles; uniform float uFlip,uShriek,uExp; uniform vec2 uRes;
vec2 lineAt(int id,vec2 q){ q=clamp(q,.004,.996); return vec2((float(id%3)+q.x)/3.,(float(id/3)+q.y)/32.); }
vec3 tri(vec3 p,vec3 n,float s,float k,out vec3 nn){ vec3 w=pow(abs(n),vec3(6.)); w/=w.x+w.y+w.z; vec3 c=vec3(0.),t; vec3 q=vec3(0.); if(w.x>.02){ c+=texture(uDiff,p.zy*s).rgb*w.x; t=texture(uNor,p.zy*s).xyz*2.-1.; q+=vec3(0.,t.y,t.x)*w.x; } if(w.y>.02){ c+=texture(uDiff,p.xz*s).rgb*w.y; t=texture(uNor,p.xz*s).xyz*2.-1.; q+=vec3(t.x,0.,t.y)*w.y; } if(w.z>.02){ c+=texture(uDiff,p.xy*s).rgb*w.z; t=texture(uNor,p.xy*s).xyz*2.-1.; q+=vec3(t.x,t.y,0.)*w.z; } nn=normalize(n+q*k); return c*c; }
`;
// ---------------------------------------------------------------- the shelves
// Each face is one flat sheet; the books on it are worked out per pixel, by walking the line of sight through a row of
// books of uneven width, height, depth and lean. No two shelves share a seed, so nothing repeats however far you walk.
const SHELF = /* glsl */`
flat in vec4 vK; flat in vec3 vT;
const float BD[${BOARDS.length}]=float[${BOARDS.length}](${BOARDS.map(f).join(',')});
const float BW=${f(BAY)},DEP=.25,TH=.024;
// A lattice instead of a random pick: the same title is never nearer than some twenty books or four boards.
int titleOf(int seed,int bay,int board,int k){ return 8+(k*49+board*44+bay*50+seed*17+5200)%52; }
vec3 leather(vec3 h,float rs){ int i=int(h.x*12.); vec3 c=i<2?vec3(.095,.034,.026):i<4?vec3(.17,.085,.036):i==4?vec3(.075,.04,.022):i==5?vec3(.03,.075,.04):i==6?vec3(.028,.042,.10):i==7?vec3(.028,.024,.022):i==8?vec3(.165,.13,.085):i==9?vec3(.30,.26,.185):i==10?vec3(.115,.06,.038):vec3(.11,.105,.095); c*=.6+.75*h.y; c=mix(c,vec3(dot(c,vec3(.34)))*vec3(1.08,.96,.8),.24)*.86; if(rs>.5){ c=min(c,vec3(.15,.085,.05)); c=mix(c,vec3(dot(c,vec3(.4)))*vec3(1.1,.85,.65),.3)*.42; } return c; }
void main(){
  vec3 N=normalize(vN),T=vT,V=normalize(uCam-vP); float u=vQ.x,y=vQ.y,rs=vK.y; int seed=int(vK.x+.5);
  vec3 vd=-V; float dn=max(dot(vd,-N),.02); vec2 sl=vec2(dot(vd,T),vd.y)/dn; vec2 fw=vec2(fwidth(u),fwidth(y)); vec2 gu=vec2(dFdx(u),dFdy(u)),gy=vec2(dFdx(y),dFdy(y)); float rt=dot(T,cross(vec3(0.,1.,0.),N))>0.?1.:-1.;
  int bay=int(floor(u/BW)),i=0; for(int k=1;k<${BOARDS.length};k++) if(y>BD[k]) i=k; float bu=u-float(bay)*BW,y0=BD[i]+TH*.5,H=(i<${BOARDS.length - 1}?BD[i+1]:vK.w)-TH*.5-y0,yy=y-y0;
  vec3 a=r3(seed*32+bay,i,1),b=r3(seed*32+bay,i,2);
  Sf s; s.v=V; s.sn=N; s.f0=.035; s.r=.55; s.ao=1.; s.bd=9.; s.dep=0.; s.n=N; s.P=vP; vec3 wood=vec3(.085,.045,.022); float metal=0.; float hit=0.; // 1 book, 2 wood
  vec3 wt=texture(uDiff,vec2(u*.9,y*2.3+float(seed)*.37)).rgb; wood=wt*wt*vec3(.29,.25,.185)*(rs>.5?.55:1.);
  if(y<BD[0]||yy<0.||yy>H||bu<.022||bu>BW-.022){ s.alb=wood; hit=2.; }
  else {
    float w=mix(.024,.05,a.x*a.x)*(i<3?1.25:1.),fill=a.y<.52?1.2:mix(.42,.98,fract(a.y*9.7)),lean=a.y<.52?(b.x-.5)*.03:(b.x<.75?mix(.1,.36,b.y):.02)*smoothstep(fill-.24,fill-.04,bu/BW);
    float lod=smoothstep(.45,1.3,fw.x/w)*(uFlip<0.?0.:1.); vec2 p=vec2(bu-yy*lean,yy),d=vec2(sl.x-sl.y*lean,sl.y); if(uFlip<0.||fw.x>w*1.2) d*=.0;
    int k=int(floor(p.x/w)); { float lo=(float(k)+(r3(seed*32+bay,i*64+k,5).x-.5)*.62)*w; if(p.x<lo) k--; else { float hi=(float(k+1)+(r3(seed*32+bay,i*64+k+1,5).x-.5)*.62)*w; if(p.x>hi) k++; } }
    float t=0.; float side=0.; vec3 h=vec3(0.),g=vec3(0.); float bx=0.,bw=w,bh=0.,bd0=.03; vec3 nn=N; int dir=d.x>=0.?1:-1;
    // A few flat piles where a shelf is half empty.
    float px=fill*BW+.07; if(b.z<.5&&px+.25<BW-.03){ float n=2.+floor(fract(b.z*17.)*3.),ph=.042*n; vec2 q=p+d*.02; float pc=floor((yy+sl.y*.02)/.042),pw=h12(vec2(pc,float(seed*32+bay)+b.z*7.))*.05; if(p.x+yy*lean>px+pw*.6&&p.x+yy*lean<px+.235-pw&&yy+sl.y*.02<ph){ float c=pc,fy=fract((yy+sl.y*.02)/.042); h=r3(seed*32+bay,i,40+int(c)); s.alb=leather(h,rs); if(fy>.13&&fy<.87&&h.z>.5){ s.alb=vec3(.25,.19,.115)*(.6+.4*h12(vec2(floor(yy*900.),1.)))*(.6+.6*h.y); nn=N; } else { float L=.235-pw*1.6,X=(p.x+yy*lean-px-pw*.6)/L,e=min(X,1.-X)*L; nn=normalize(N+vec3(0.,(fy-.5)*1.5,0.)); float bz=abs(e-.026),gl=smoothstep(.0014,.0006,abs(e-.012)); s.alb*=1.+.45*smoothstep(.0045,.002,bz)-.4*smoothstep(.004,.006,bz)*smoothstep(.010,.006,bz); s.alb=mix(s.alb,s.alb*1.9+.03,smoothstep(.007,.0,e)*.6); vec2 q=vec2(rt>0.?X:1.-X,(1.-fy)); q=vec2((q.x-.5)*L/.13,(q.y-.5)*.042/.0135)+.5; if(rs<.5&&max(abs(q.x-.5),abs(q.y-.5))<.5) gl=max(gl,textureGrad(uTitles,lineAt(titleOf(seed,bay,i,40+int(c)),q),vec2(gu.x*rt/.39,-gy.x/.432),vec2(gu.y*rt/.39,-gy.y/.432)).r); bool pl=dot(s.alb,vec3(.33))>.105; metal=pl?0.:gl*.8; s.alb=mix(s.alb,pl?vec3(.04,.018,.009):vec3(.62,.42,.16),gl*.85); } s.alb*=smoothstep(0.,.12,min(fy,1.-fy)); hit=1.; t=.02; bh=ph; } }
    if(hit<.5) for(int q=0;q<9;q++){
      float lo=(float(k)+(r3(seed*32+bay,i*64+k,5).x-.5)*.62)*w,hi=(float(k+1)+(r3(seed*32+bay,i*64+k+1,5).x-.5)*.62)*w; h=r3(seed*32+bay,i*64+k,7); g=r3(seed*32+bay,i*64+k,9);
      float te=abs(d.x)<1e-4?9.:((dir>0?hi:lo)-p.x)/d.x; bool on=hi<fill*BW&&g.z>.035&&lo>.0; bh=H*(.60+.36*h.z*(1.-.25*g.x)); bd0=.008+.045*g.y*g.y;
      // Now and then a book eases out and settles back.
      if(g.x>.982){ float c=uTime*(.05+.05*h.x)+h.y*40.; bd0-=.0; bd0=mix(bd0,.0,smoothstep(.35,.45,fract(c))-smoothstep(.8,.97,fract(c)))+.0; bd0+=.05*(1.-smoothstep(.35,.45,fract(c))+smoothstep(.8,.97,fract(c))); }
      if(on){ float yt=yy+d.y*max(t,bd0); if(t<=bd0){ if(te>bd0){ if(yt<bh){ t=bd0; hit=1.; bx=(p.x+d.x*t-lo)/(hi-lo); bw=hi-lo; break; } } else { t=te; k+=dir; if(t>DEP) break; continue; } } else if(yt<bh){ side=1.; hit=1.; bw=hi-lo; break; }
        if(d.y<0.){ float tt=(bh-yy)/d.y; if(tt>=max(t,bd0)&&tt<min(te,DEP)){ t=tt; side=2.; hit=1.; bx=(p.x+d.x*t-lo)/(hi-lo); break; } } }
      if(te>DEP) { t=DEP; break; } t=te; k+=dir; }
    if(hit<.5&&abs(d.x)>.0) t=DEP;
    float yb=yy+sl.y*t; if(hit<.5||yb<0.||yb>H){ float tb=yb<0.?-yy/sl.y:yb>H?(H-yy)/sl.y:t;
      if(yb<0.||yb>H){ hit=2.; t=tb; s.alb=wood*.8; nn=vec3(0.,yb<0.?1.:-1.,0.); side=0.; }
      else { if(vK.z>.5&&uFlip>0.) discard; hit=2.; t=DEP; s.alb=wood*.35; } }
    else if(side<.5&&bh>.13&&t!=.02){ // a spine
      float x=bx*2.-1.,yn=yy/bh; vec3 c=leather(h,rs); float wear=nz(vec2(u*3.1+h.x*9.,y*2.3)).r,fine=nz(vec2(u*13.,y*7.)+h.xy).g; c*=.72+.5*wear; float hide=(1.-step(.5,lod));
      nn=normalize(N+T*x*x*x*.95+vec3(0.,.0,0.)); s.r=mix(.42,.72,g.x); c=mix(c,c*1.8+vec3(.05,.034,.018),smoothstep(.42,.62,fine)*(smoothstep(.74,.95,abs(x))*.55+smoothstep(.0085,.001,min(yn,1.-yn)*bh)*.8)); c=mix(c,c*1.7+.02,smoothstep(.62,.95,wear)*smoothstep(.5,1.,abs(x))*.7+smoothstep(.965,1.,yn)*.35+smoothstep(.03,.0,yn)*.3);
      float bands=0.; if(g.x<.62){ float n=3.+floor(g.x*6.),q=abs(fract(yn*n+.5)-.5)/n*bh; bool lab=abs(yn-.53)*bh<min(.56*bh,8.6*bw)*.5+.012; float bon=lab?0.:step(.06,yn)*step(yn,.95); bands=smoothstep(.0062,.0025,q)*bon; c*=1.+.45*bands-.5*bon*smoothstep(.0045,.0062,q)*smoothstep(.011,.0062,q); float e=(fract(yn*n+.5)-.5)/n*bh; nn=normalize(nn+vec3(0.,1.,0.)*bands*sign(e)*.5); }
      vec3 gold=rs>.5?vec3(.42,.30,.13):vec3(.62,.42,.16); float gl=0.; if(h.y>.3){ float e=min(abs(yn-.045),abs(yn-.955))*bh; gl=smoothstep(.0022,.0012,e); if(h.y>.6){ float q=min(abs(yn-.075),abs(yn-.925))*bh; gl=max(gl,smoothstep(.0014,.0008,q)); } }
      float ink=0.,lb=abs(yn-.53)*bh,lh=min(.56*bh,8.6*bw)*.5+.006; bool pale=dot(c,vec3(.33))>.105&&!(g.z>.45&&rs<.5&&bw>.02); if(g.z>.45&&rs<.5&&bw>.02){ float in1=smoothstep(.001,-.001,lb-lh)*smoothstep(.96,.9,abs(x)); vec3 lc=g.z>.8?vec3(.12,.03,.022):g.z>.65?vec3(.02,.05,.03):vec3(.025,.02,.018); c=mix(c,lc,in1); gl=max(gl,in1*smoothstep(.0022,.0012,abs(lb-lh+.004))); }
      if(rs<.5||g.z>=.45){ float w=min(.56*bh,8.6*bw),q0=(.53-yn)*bh/w+.5,q1=.5-x*rt*.5*bw/(w*.096); if(max(abs(q0-.5),abs(q1-.5))<.5){ int id=titleOf(seed,bay,i,k); vec2 e=vec2(-1./(w*3.),-rt/(w*.096*32.)); ink=textureGrad(uTitles,lineAt(id,vec2(q0,q1)),vec2(gy.x*e.x,gu.x*e.y),vec2(gy.y*e.x,gu.y*e.y)).r; } }
      gl=max(gl,ink); gl*=smoothstep(rs>.5?.62:.12,rs>.5?.68:.35,fine*.6+wear*.4+(rs>.5?.12:.1)); metal=gl*.85*(1.-lod); if(pale){ c=mix(c,vec3(.04,.018,.009),metal); metal=0.; } c=mix(c,gold,metal); s.r=mix(s.r,.38,metal);
      if(seed==${STAINED}&&bay==2&&i==2&&k==6){ vec2 q=vec2(x*.4,yn*2.-1.05); float d2=length(q)+.55*(fine-.5); c=mix(c,vec3(.030,.004,.003),smoothstep(.52,.4,d2)); s.r=mix(s.r,.24,smoothstep(.5,.4,d2)); }
      c*=smoothstep(1.02,.8,abs(x))*.75+.25; s.alb=c; s.ao=.75; }
    else if(side>1.5){ s.alb=vec3(.34,.27,.18)*(.6+.4*h12(vec2(floor(bx*bw*1400.),3.))); nn=vec3(0.,1.,0.); s.r=.9; s.ao=.5; }
    else if(side>.5){ s.alb=leather(h,rs)*.9; nn=normalize(-T*float(dir)+N*.15); s.ao=.5; }
    if(lod>0.&&hit<1.5){ vec3 m=vec3(.105,.062,.035)*(.65+.7*nz(vec2(float(seed)*.13+u*.21,y*.4)).r); if(rs>.5) m*=.5; m*=smoothstep(1.,.78,yy/H)*.85+.15; s.alb=mix(s.alb,m,lod); nn=normalize(mix(nn,N,lod)); t=mix(t,.03,lod); s.ao=mix(s.ao,.7,lod); }
    s.n=nn; s.dep=max(t,.004); s.bd=H-(yy+sl.y*t); s.P=vP+vd*(t/dn); s.ao*=smoothstep(.27,.0,t)*.85+.15; s.ao*=.55+.45*smoothstep(0.,.09,s.bd);
  }
  o=vec4(shade(s,metal),1.);
}`;
const SOLID = /* glsl */`
#ifdef CSTONE
// The lining of the way out is laid in the castle's stone, at the castle's own places, so the corridor's courses run on to the corner of the room.
uniform highp sampler2DArray uCS; uniform sampler2D uCN; uniform vec4 uCO; uniform vec2 uCR; // Measured against the corridor: at the seam both sides have one brightness and one colour; from there the room's lamps take over toward the corner.
const vec3 CSK=vec3(.041,.064,.17),CSR=vec3(.16,.19,.29);
float cn2(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uCN,(i+f*f*(3.-2.*f)+.5)/256.,0.).r; }
vec2 toCastle(vec2 v){ return vec2(v.x*uCR.x+v.y*uCR.y,-v.x*uCR.y+v.y*uCR.x); }
vec3 castleStone(vec3 p,vec3 n){ vec3 W=p; W.xz=toCastle(p.xz); W+=uCO.xyz; vec3 cn=n; cn.xz=toCastle(n.xz);
  vec2 Q=abs(cn.y)>.7?W.xz:vec2(W.x*-cn.z+W.z*cn.x,W.y); vec4 t=texture(uCS,vec3(Q*.44,0.)); vec3 a=vec3(.84,.70,.60); a=a*a*.80*mix(.45,1.35,t.a)*mix(.34,1.,t.b);
  float bl=cn2(Q*.55)*.6+cn2(Q*1.9+9.)*.4; a*=.55+.80*bl*bl*1.6; a*=mix(vec3(1.12,1.,.84),vec3(.90,.97,1.06),smoothstep(.25,.75,t.a))*.97; return mix(a,vec3(dot(a,vec3(.3,.59,.11)))*vec3(1.06,.98,.93),.5)*mix(CSK*mix(vec3(1.),vec3(2.3,1.95,1.45),uDay),CSR*mix(vec3(1.),vec3(1.5,1.4,.9),uDay),smoothstep(.02,-.42,p.z)); } // by day the eye closes a little in here, and the corridor does not
#endif
// Lines of close script on an open page: too fine to read, uneven like handwriting. q.x runs along a line, q.y down the page.
float script(vec2 q,float sd){ vec2 m=smoothstep(vec2(.08,.06),vec2(.1,.08),min(q,1.-q)); float l=floor(q.y*32.),y=fract(q.y*32.),w=nz(vec2(q.x*.9+l*.37+sd,l*.29)).r,g=nz(vec2(q.x*11.+l*.71,y*.2+l*.53+sd)).g; return smoothstep(.5,.2,abs(y-.5))*smoothstep(.4,.55,g)*step(.36,w)*step(q.x,.55+.6*h11(l*3.1+sd))*m.x*m.y; }
void main(){
  vec3 n=normalize(vN),V=normalize(uCam-vP),nn=n; if((gl_FrontFacing?1.:-1.)*uFlip<0.) n=-n; nn=n; Sf s; s.P=vP; s.v=V; s.sn=n; s.f0=.04; s.r=.7; s.ao=1.; s.bd=9.; s.dep=0.; vec3 c; float metal=0.,refl=0.; vec3 add=vec3(0.);
#if KIND==0
#ifdef CSTONE
  if(vP.z>-.399){ if(n.y>.7&&vP.y<.01) discard; c=castleStone(vP,n); nn=n; s.r=1.; } else {
#endif
  vec2 q=abs(n.y)>.6?vP.xz:abs(n.x)>.5?vP.zy:vP.xy; vec4 m=masonry(q+7.,.44,.86); vec3 rk=tri(vP+m.y*7.,n,.42,.9,nn); float l=dot(rk,vec3(.33)); c=mix(vec3(l),rk,.35)*(.62+.55*m.y)*vec3(1.,.93,.84); float j=smoothstep(.004,.016,m.x); c*=mix(.38,1.,j); nn=normalize(mix(n,nn,.75*j+.2)); c*=.8+.4*nz(vP.zy*.05+vP.x*.05).r; if(vP.z<${f(L.BACK)}+.5) c*=.3; s.r=.85; if(vP.x<${f(-L.FRONT.hw - .01)}){ nn=normalize(mix(n,nn,.2)); s.r=1.; c*=.7; } if(vP.y<1.2) c*=.7+.25*vP.y;
#ifdef CSTONE
  }
#endif
#elif KIND==1
  vec4 m=masonry(vP.xz+31.,.74,1.0); vec3 rk=tri(vP+vec3(m.y*9.,0.,m.y*5.),n,.36,.55,nn); float l=dot(rk,vec3(.33)); float wear=smoothstep(1.9,.3,abs(vP.x))*.6; c=mix(vec3(l),rk,.3)*(.55+.4*m.y)*vec3(1.,.92,.82)*mix(.8,.48,smoothstep(-9.,-15.,vP.z)); float j=smoothstep(.003,.014,m.x); c*=mix(.35,1.,j); nn=normalize(mix(n,nn,.55*j+.1)); nn=normalize(nn+vec3((nz(vP.xz*.07).r-.5)*.05,0.,(nz(vP.xz*.07+.4).g-.5)*.05)); s.r=mix(.58,.46,wear)+.1*(nz(vP.xz*.23).r-.5); refl=j;
#elif KIND==2
  if(uKind==2){
  vec3 an=abs(n); vec2 q=an.y>.6?vP.xz:an.x>an.z?vP.zy:vP.xy; float id=floor(vP.z*1.7)+floor(vP.x*.31)*7.; vec4 tx=texture(uDiff,q*vec2(.9,1.6)+h11(id)*vec2(.7,.3)); vec3 t=texture(uNor,q*vec2(.9,1.6)+h11(id)*vec2(.7,.3)).xyz*2.-1.; nn=normalize(n+.35*(an.y>.6?vec3(t.x,0.,t.y):an.x>an.z?vec3(0.,t.y,t.x):vec3(t.x,t.y,0.))); c=tx.rgb*tx.rgb*uTint; s.r=.42+.25*(1.-tx.g); s.f0=.045; if(vP.y<.14) c*=.55;
  // Shelf ends facing the main aisle are panelled: three sunk fields inside a frame, with a bevel that catches the lamps.
  if(an.x>.9&&n.x*vP.x<0.&&abs(vP.x)<${f(L.STACK.aisle + .1)}&&vP.y<${f(L.STACK.h)}){
    bool rst=vP.z<${f(L.BACK)}; float z0=rst?${f(L.RS.zc)}:${f(L.STACK.z0)},pt=rst?${f(L.RS.pitch)}:${f(L.STACK.pitch)},dz=vP.z-z0; dz-=floor(dz/pt+.5)*pt;
    if(vP.z<${f(L.STACK.z0 + .5)}&&abs(dz)<.3){ float y=vP.y,y0=y<1.3?.30:y<3.16?1.42:3.28,y1=y<1.3?1.18:y<3.16?3.04:4.5; vec2 e=vec2(.185-abs(dz),min(y-y0,y1-y)); float m=min(e.x,e.y);
      float bev=smoothstep(-.003,.003,m)*smoothstep(.024,.018,m); vec2 to=e.x<e.y?vec2(-sign(dz),0.):vec2(0.,y-y0<y1-y?1.:-1.); nn=normalize(nn+bev*.85*vec3(0.,to.y,to.x)); c*=mix(1.,.72,smoothstep(.0,.02,m))*(1.-.55*smoothstep(.005,.0,abs(m-.021)))*(1.-.4*smoothstep(.004,.0,abs(m))); } }
  } else if(uKind==3){
  c=uTint; s.r=uFin.x; metal=uFin.y; c*=.75+.5*nz(vP.xy*1.7+vP.z*1.3).r; s.f0=.04;
 if(uFin.z==1.&&vQ.x<5.){ float e=min(min(vQ.x,1.-vQ.x),min(vQ.y,1.-vQ.y)); c*=mix(.45,1.,smoothstep(0.,.2,e+.1*nz(vQ*.7).r)); c=mix(c,vec3(.03,.015,.01),script(vQ.yx,3.7)*.85); }
 if(uFin.z==2.){ float a=atan(vP.y-(.92-.2*(1.-pow(vP.x/${f(L.ARCH.hw - .03)},2.))),vP.z-(${f(L.ROPE.z)}))/6.2832; float w=abs(fract(vP.x*13.+a*2.)-.5)*2.; c*=.35+.9*sqrt(w); nn=normalize(n+vec3((fract(vP.x*13.+a*2.)-.5)*1.1,0.,0.)); }
  } else if(uKind==6){
  vec4 tx=texture(uTex,vQ); c=tx.rgb*tx.rgb*.55; s.r=.8;
  } else if(uKind==7){
  // Green glass over a flame: bright and gold inside, deep green outside.
  bool ins=dot(n,vec3(0.,1.,0.))<-.05; c=vec3(.02,.09,.04); s.r=.15; float up=ins?1.:0.; add=ins?vec3(2.4,1.25,.42):vec3(.10,.42,.13)*(.55+.45*smoothstep(1.,.1,abs(dot(n,V)))); add*=uLampCol.r*.13; if(!ins) s.P.y+=9.;
  } else if(uKind==8){
  c=vec3(.02); s.r=.06; add=uLampCol*vec3(1.,.9,.7)*(.35+.5*pow(abs(dot(n,V)),2.))*(uFin.z==3.?(.03+.6*exp(-pow((vP.y-uCar.y+.02)*22.,2.))):1.);
  } else {
  float pk=floor(vP.x/.27); vec4 tx=texture(uDiff,vec2(vP.z*.35+h11(pk)*3.,vP.x*.9)); c=tx.rgb*tx.rgb*vec3(.42,.34,.25)*(.6+.6*h11(pk+3.)); c*=smoothstep(.0,.012,min(fract(vP.x/.27),1.-fract(vP.x/.27))*.27); s.r=.7;
  }
#elif KIND==5
  float pg=vQ.x; vec3 L=vL*vS,ln=abs(vLn); vec2 q=ln.y>.6?L.xz:ln.x>.6?L.yz:L.xy;
  if(pg>.5){ c=vec3(.30,.235,.15)*(.72+.28*h12(vec2(floor(L.y*1500.),2.))); s.r=.9; }
  else if(vQ.y>1.5&&vQ.y<2.5){ c=vI.rgb*.62*(.75+.35*abs(fract(L.z*900.)-.5)); s.r=.45; }
  else if(vQ.y>3.5){ c=vQ.y>4.5?vI.rgb*(.55+.9*h12(vec2(floor(vL.x*900.),floor(vL.y*900.)))):vec3(.085,.04,.018); s.r=vQ.y>4.5?.9:.4; }
  else { float grain=nz(q*31.+vI.w).g,e=9.; vec3 hide=nz(q*4.+vI.w).rgb; c=vI.rgb*(.36+.22*hide.r+.3*hide.b)*(.78+.45*grain); s.r=.74+.14*grain;
    if(vQ.y>2.5){ // a bound book: tooled in gold, with its title down the spine and on the front board
      bool pale=dot(vI.rgb,vec3(.33))>.115; float gl=0.; vec2 uv=vec2(0.); float on=0.; int id=vI.w>19.5?int(vI.w-19.5):8+int(fract(vI.w*37.7)*51.);
      if(ln.y>.6){ vec2 m=(.5-abs(vL.xz))*vS.xz; e=min(m.x,m.y); gl=max(smoothstep(.0011,.0005,abs(e-.0085)),smoothstep(.0008,.0003,abs(e-.0115))); vec2 k=abs(m-.0215); float d=k.x+k.y; gl=max(gl,max(smoothstep(.0012,.0004,abs(d-.0062)),smoothstep(.003,.002,d)));
        if(vLn.y>.6){ if(vI.w>19.5){ float w=.74*vS.x; uv=vec2(L.x/w,(L.z+.012*vS.z)/(w*.75))+.5; on=step(max(abs(uv.x-.5),abs(uv.y-.5)),.5); uv=vec2((float(id%4)+uv.x)*.25,.625+(float(id/4)+uv.y)*.1875); vec2 b=abs(vec2(L.x,L.z+.012*vS.z))-vec2(w*.5+.002,w*.375); float f=max(b.x,b.y); gl=max(gl,smoothstep(.0009,.0004,abs(f))); }
          else { float w=.78*vS.x; uv=vec2(L.x/w,(L.z+.16*vS.z)/(w*.096))+.5; on=step(max(abs(uv.x-.5),abs(uv.y-.5)),.5); uv=lineAt(id,uv); } } }
      else if(vLn.x<-.3){ float z=vL.z+.5,b=abs(fract(z*5.)-.5),bz=(.5-b)*vS.z*.2*2.*.5; e=min(z,1.-z)*vS.z; bool mid=abs(L.z)<.29*vS.z; if(!mid){ float bump=smoothstep(.005,.002,bz); c*=1.+.5*bump-.45*smoothstep(.0045,.006,bz)*smoothstep(.0095,.006,bz); gl=max(gl,smoothstep(.001,.0004,abs(bz-.0085))); } gl=max(gl,smoothstep(.001,.0004,abs(e-.006)));
        float w=min(.56*vS.z,6.6*vS.y); uv=vec2(L.z/w+.5,.5-(vL.y-.5)*vS.y/(w*.096)); on=step(max(abs(uv.x-.5),abs(uv.y-.5)),.5); uv=lineAt(id,uv); }
      gl=max(gl,texture(uTitles,uv).r*on); gl*=smoothstep(.12,.4,nz(q*9.+vI.w).b+.12);
      c=mix(c,pale?vec3(.035,.016,.008):vec3(.66,.45,.17),gl*.9); metal=pale?0.:gl*.8; s.r=mix(s.r,.36,metal);
      c=mix(c,vI.rgb*1.6+vec3(.02,.016,.01),smoothstep(.0055,.0005,e)*smoothstep(.38,.62,nz(q*17.+vI.w).r)*.8); } }
 if((vQ.y>1.5&&vQ.y<2.5)||vQ.y>4.5) if(dot(nn,uCam-vP)<0.) nn=-nn;
 if(uOpen>0.) c=mix(c,vec3(.05,.035,.02),script(vQ.yx-2.,vI.w)*.75);
#endif
  s.n=nn; s.alb=c; vec3 r=shade(s,metal)+add;
#if KIND==5
  // Held up to a lamp the book is nearer it than any shelf: ease the top so that page edges and boards keep their colour.
  if(uHeld>0.){ r+=c*.05/uExp; r/=1.+dot(r,vec3(.33))*uExp*.75; }
#endif
#if KIND==1
  if(uFlip>0.){ vec2 q=gl_FragCoord.xy/uRes; q+=(nn.xz-n.xz)*vec2(.12,.22)/(1.+.12*length(uCam-vP)); float nv=max(dot(n,V),0.),fr=.035+.55*pow(1.-nv,4.),lod=2.9+2.4*s.r; vec3 e=vec3(0.); for(int i=0;i<4;i++) e+=min(textureLod(uRefl,q+vec2(0.,(float(i)-1.5)*.02),lod).rgb,vec3(1.3)); r+=e*.25*fr*refl; }
#endif
  o=vec4(r,1.);
}`;
// Every program costs the graphics chip an eighth of a second the first time it draws, nearly all of it for the shared light. So the plain surfaces are one program told apart by numbers.
export const PLAIN = [2, 3, 6, 7, 8, 9];
export const surfFrag = (KIND) => NOISE_LIB + LIGHT + HEAD + (KIND === 4 ? SHELF : 'uniform sampler2D uTex;\n' + SOLID);
export const depthFrag = `out vec4 o; void main(){ o=vec4(0.); }`;

// ---------------------------------------------------------------- night at the windows
export const glassFrag = NOISE_LIB + LIGHT + /* glsl */`uniform vec3 uDayZ,uDayH,uDaySD,uDaySC,uDayCl; uniform float uWet; in vec3 vP,vN; in vec2 vQ; flat in vec4 vI; out vec4 o;
void main(){ vec2 q=vP.zy; float ld=leads(q,.0025+fwidth(q.x)*.5); vec3 d=normalize(vP-uCam); float az=atan(d.z,-d.x),el=d.y; vec2 id=floor(vec2(q.x+q.y*.62,q.x-q.y*.62)/.24); float pane=h12(id); el+=(pane-.5)*.012; az+=(h12(id+9.)-.5)*.012;
  float hill=.03+.10*nz(vec2(az*.32+.3,.21)).r+.02*nz(vec2(az*1.7,.6)).g,tree=-.05+.05*nz(vec2(az*2.6,.4)).r; vec3 md=uMoonDir; float mo=max(dot(d,md),0.);
  vec3 c=mix(vec3(.055,.095,.21),vec3(.012,.022,.07),smoothstep(0.,.6,el))*1.1+vec3(.35,.42,.55)*pow(mo,14.)*.55+vec3(.6,.66,.75)*pow(mo,220.)*2.+vec3(3.4,3.3,3.)*smoothstep(.99965,.99975,mo);
  float cl=nz(vec2(az*.35+uTime*.0006,el*1.3)).r; c*=.6+.7*smoothstep(.7,.3,cl); c+=vec3(.10,.13,.2)*smoothstep(.45,.75,cl)*pow(mo,3.)*.8;
  vec2 sg=vec2(az*90.,el*90.),si=floor(sg); float st=h12(si); c+=step(.988,st)*smoothstep(.32,.0,length(fract(sg)-.5))*vec3(.7,.8,1.)*.9*(.6+.4*sin(uTime*(1.+st*3.)+st*60.));
  if(el<hill) c=vec3(.016,.026,.052)*(.8+.4*smoothstep(.0,.1,el)); if(el<tree) c=vec3(.004,.007,.012); c*=.75+.5*pane; c+=vec3(.012,.018,.03);
  if(uDay>0.){ float sn=max(dot(d,uDaySD),0.); vec3 s=mix(uDayH,uDayZ,smoothstep(-.02,.6,el)),lit=mix(uDayCl,uDayH,.35); s=mix(s,lit*1.1,max(smoothstep(.42,.72,nz(vec2(az*.55+uTime*.0009,el*2.1)).r)*.6,uWet)); s+=uDaySC*(pow(sn,30.)*.5+pow(sn,5.)*.12); s+=uDaySC*vec3(1.,.9,.35)*.3*max(0.,uDaySD.x)*(1.-smoothstep(-.02,.45,el));
    // Far slopes stand in the haze; low light from behind the castle still reaches their tops.
    if(el<hill){ float up=smoothstep(-.02,.1,el); s=mix(uDayH*vec3(.34,.42,.46),uDayH*vec3(.62,.66,.74),up)*(.86+.28*nz(vec2(az*3.1,el*9.)).g); s+=uDaySC*.10*up*max(0.,uDaySD.x); }
    if(el<tree) s=uDayH*vec3(.10,.14,.09)*(.8+.5*nz(vec2(az*14.,el*20.)).r); s*=.93+.14*pane; c=mix(c,s*.62,uDay); } o=vec4(c*ld*.85+vec3(.0015)*(1.-ld),1.); }`;

// ---------------------------------------------------------------- air
// Half-size pass: moonlight hanging in the dust by the windows, and soft shading where things meet.
export const volFrag = NOISE_LIB + LIGHT + /* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D uDepth; uniform mat4 uInvVP,uProj; uniform vec2 uVRes; uniform float uFog;
vec3 wp(vec2 u,float z){ vec4 p=uInvVP*vec4(vec3(u,z)*2.-1.,1.); return p.xyz/p.w; }
void main(){ float z=texture(uDepth,vUv).r; vec3 P=wp(vUv,z),D=P-uCam; float L=length(D); D/=L; vec2 e=1./uVRes; float n0=ign(gl_FragCoord.xy);
  vec3 a=wp(vUv+vec2(e.x,0.),texture(uDepth,vUv+vec2(e.x,0.)).r)-P,b=P-wp(vUv-vec2(e.x,0.),texture(uDepth,vUv-vec2(e.x,0.)).r),c=wp(vUv+vec2(0.,e.y),texture(uDepth,vUv+vec2(0.,e.y)).r)-P,d=P-wp(vUv-vec2(0.,e.y),texture(uDepth,vUv-vec2(0.,e.y)).r); vec3 N=normalize(cross(dot(a,a)<dot(b,b)?a:b,dot(c,c)<dot(d,d)?c:d)); if(dot(N,D)>0.) N=-N;
  float occ=0.; if(L<26.){ float R=.5; for(int i=0;i<AO;i++){ float f=(float(i)+.5)/float(AO),an=(f*7.+n0)*6.2832; vec3 q=normalize(vec3(cos(an),sin(an),.35+f)); vec3 T=normalize(abs(N.y)<.9?cross(N,vec3(0.,1.,0.)):vec3(1.,0.,0.)),B=cross(N,T); vec3 s=P+(T*q.x+B*q.y+N*q.z)*R*(.15+.85*f*f)+N*.012; vec4 cp=uProj*vec4(s,1.); vec2 u=cp.xy/cp.w*.5+.5; float dz=length(wp(u,texture(uDepth,u).r)-uCam),ds=length(s-uCam); occ+=step(dz,ds-.012)*smoothstep(R*2.2,R*.5,ds-dz); } occ/=float(AO); }
  vec3 S=vec3(0.); 
  // Only the stretch of the line of sight that lies by the windows can hold moonlight.
  float t0=0.,t1=min(L,30.); { float ta=(uReach.y-uCam.z)/D.z; if(uCam.z<uReach.y){ if(D.z>0.) t0=max(t0,ta); else t1=0.; } else if(D.z<0.) t1=min(t1,ta); float tx=(4.-uCam.x)/D.x; if(uCam.x>4.){ if(D.x<0.) t0=max(t0,tx); else t1=0.; } else if(D.x>0.) t1=min(t1,tx); }
  if(t1>t0){ float ds=(t1-t0)/float(STEPS); for(int i=0;i<STEPS;i++){ vec3 p=uCam+D*(t0+ds*(float(i)+n0)); float w=moonAt(p); if(p.x>HA.x&&box(p,uMoonDir,20.,HA,HB)) w*=.2; S+=uMoonCol*w*ds*(.65+.7*nz(p.xz*.13+p.y*.09+uTime*.004).r); } S*=uFog*(.3+.4*pow(.5+.5*dot(D,uMoonDir),3.)); }
  o=vec4(S,1.-occ*.85); }`;
export const haloVert = /* glsl */`in vec4 aPos; out vec2 vQ; out float vK; flat out float vBig; uniform float uCamK; 
void main(){ vec4 m=viewMatrix*modelMatrix*vec4(aPos.xyz,1.); float d=-m.z; vBig=step(1.,aPos.w); float r=vBig>.5?.62:.02; r=max(r,d*.0011); vQ=position.xy; vK=vBig>.5?.9*smoothstep(.5,3.,d):min(1.,.02/(d*.0011)); m.xyz*=1.-(vBig>.5?-.11:.02)/max(d,.3); vec4 p=projectionMatrix*vec4(m.xy+position.xy*r*(vBig>.5?vec2(1.):vec2(.8,1.7)),m.z,1.); gl_Position=p; }`;
export const haloFrag = /* glsl */`in vec2 vQ; in float vK; flat in float vBig; out vec4 o; uniform vec3 uLampCol; uniform float uTime; void main(){ float r=length(vQ); if(r>1.) discard; float k=1.-r; o=vec4(vBig>.5?uLampCol*vec3(1.,.95,.7)*k*k*k*.045:uLampCol*vec3(1.,.85,.6)*smoothstep(0.,.7,k)*2.4*vK,1.); }`;
export const dustVert = NOISE_LIB + LIGHT + /* glsl */`in vec3 aR; out float vA; uniform float uPxH; void main(){ vec3 p=vec3(-9.+8.*position.x,position.y*6.,-12.*position.z); p+=.25*vec3(sin(uTime*.11+aR.x*40.),sin(uTime*.07+aR.y*40.),cos(uTime*.09+aR.z*40.)); vA=moonAt(p)*(.4+.6*aR.x)*(.6+.4*sin(uTime*.6+aR.y*50.)); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPxH*.006/max(.4,-m.z),1.,5.); }`;
export const dustFrag = `in float vA; out vec4 o; uniform vec3 uDust; void main(){ float r=length(gl_PointCoord-.5); if(vA<.02||r>.5) discard; o=vec4(uDust*vA*.35*(1.-r*2.),1.); }`;

// ---------------------------------------------------------------- books in the hand
// A page is lit like everything round it. The least it can be is dim but readable, so that a book still opens in the darkest row.
// uHold draws the held book nearer than it is: a row is narrower than an arm and a book.
export const leafVert = 'out vec2 vQ; out vec3 vP; uniform float uHold; void main(){ vQ=uv; vec4 p=modelMatrix*vec4(position,1.); vP=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; gl_Position.z=mix(gl_Position.z,(gl_Position.z+gl_Position.w)*.7-gl_Position.w,uHold); }';
export const leafFrag = NOISE_LIB + LIGHT + `in vec2 vQ; in vec3 vP; out vec4 o; uniform sampler2D uPic; uniform float uGlow,uExp; void main(){
  vec3 c=texture(uPic,vQ).rgb,V=normalize(uCam-vP),n=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(n,V)<0.) n=-n; c=pow(c,vec3(2.2))*vec3(.92,.74,.52);
  Sf s; s.P=vP; s.v=V; s.sn=n; s.n=normalize(n+vec3(0.,.35,0.)); s.alb=c; s.r=.9; s.f0=.03; s.ao=1.; s.bd=9.; s.dep=0.; lights(s);
  vec3 L=mix(gD,vec3(dot(gD,vec3(.4,.4,.2))),.45)*uExp; float l=dot(L,vec3(.33)); L=L*1.5/(1.+l*1.1)+vec3(.62,.50,.37)*smoothstep(.9,.1,l); o=vec4(c*L*(.15+.85*min(uGlow,1.))/uExp,1.); }`;
export const puffVert = 'in vec3 aR; out float vA; uniform float uAge,uPxH; uniform vec3 uAt; void main(){ float k=1.-exp(-uAge*2.6); vec3 p=uAt+vec3((aR.x-.5)*1.1*k,.02+aR.y*aR.y*.42*k-.02*uAge,(aR.z-.5)*1.1*k); vA=smoothstep(0.,.08,uAge)*exp(-uAge*1.25); vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; gl_PointSize=clamp(uPxH*(.05+.12*k)*(.5+aR.x)/max(.4,-m.z),2.,90.); }';
export const puffFrag = `in float vA; out vec4 o; uniform float uExp; void main(){ float r=length(gl_PointCoord-.5)*2.; if(r>1.) discard; o=vec4(vec3(.5,.4,.3)*vA*(1.-r)*(1.-r)*.22/uExp,1.); }`;
