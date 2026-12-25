// The three-headed dog (B1 c9, c16): one skin, sculpted and boned by tools/dog/bake.py, fetched by itself when the corridor is first made.
// This file is also read by the builder thread, which has no three.js, so three is only touched inside functions.
import { HEAD_F } from './zf_glsl.js'; import { HITS } from './zf_voice.js';
const T3 = () => window.THREE_SHARED, BONES = 24, LIGHTS = ['uA', 'uB', 'uLo', 'uSz', 'uFire', 'uWear', 'uNoise', 'uTime', 'uEye'];
export const DOG = { paw: [87.75, -42.3], torch: [85.3, 2.6], torchAt: (y) => [85.3, y + 2.95, -39.95], torch2: [85.3, 2.6], torch2At: (y) => [85.3, y + 2.95, -43.05] };

// ---------- the file ----------
let came = null;
const fetchShape = () => came ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'dog/shape.js'; s.onload = ok; s.onerror = no; document.head.append(s); }).then(async () => {
  const t = atob(window.DOG_SHAPE), packed = new Uint8Array(t.length); window.DOG_SHAPE = null; for (let i = 0; i < t.length; i++) packed[i] = t.charCodeAt(i); const z = new Blob([packed]);
  const b = new Uint8Array(await new Response(z.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()), hl = new DataView(b.buffer).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))); let o = 4 + hl;
  const wide = (Kind, n, c, pad = c) => { const out = new Kind(n * pad); for (let k = 0; k < c; k++) { let v = 0; for (let i = 0; i < n; i++) { v = (v + (b[o + i] | b[o + n + i] << 8)) & 65535; out[i * pad + k] = v; } o += 2 * n; } return out; }, thin = (n, c, from, to) => { const out = new Uint8Array(n * (to - from)); for (let k = 0; k < c; k++) { if (k >= from && k < to) for (let i = 0; i < n; i++) out[i * (to - from) + k - from] = b[o + i]; o += n; } return out; };
  for (const id of ['head', 'body']) { const p = info.parts[id], n = p.n; p.P = wide(Uint16Array, n, 3, 4); p.N = wide(Int16Array, n, 2); p.A = thin(n, 4, 0, 4); if (id === 'head') p.B = thin(n, 4, 0, 4); else { const at = o; p.B = thin(n, 8, 0, 4); o = at; p.W = thin(n, 8, 4, 8); } p.I = wide(Uint16Array, p.t * 3, 1); if (p.lie) { p.D = wide(Uint16Array, n, 3, 4); p.M = wide(Int16Array, n, 2); } }
  return info; }).catch((e) => { came = null; throw e; });

// ---------- how it is drawn ----------
const OCT = `vec3 un(vec2 o){ vec3 n=vec3(o,1.-abs(o.x)-abs(o.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }`;
const skinV = `precision highp float; in vec4 aP,aA,aB; in vec2 aO; uniform vec3 uLow,uSize; uniform float uT; out vec3 vP,vN,vR,vRN,vT; out vec4 vM; out float vV; flat out int vK,vI; ${OCT}
#ifdef FUR
in vec4 aC; out vec4 vC;
/* one tuft: a leaf rooted in the skin, lying the way the coat lies, its tip a little off it, so that the outline is hair */
void tuft(inout vec4 w,float grow){ vec3 S=normalize(cross(vN,vT)); vec4 c=aC*vec4(1.,1.,1.,.25); float k=fract(c.z*7.31), l=c.w*2.6*grow*(.7+.6*fract(c.z*5.13)); /* hairs as thin on a big card as on a small one */ vC=vec4(c.x*.5*max(9.,c.w*170.)+64.,c.yz,l); vec3 T=normalize(vT+S*(k-.5)*.7); /* rooted in rows they read as scales */ w.xyz+=S*c.x*c.w*.95*(1.-.25*c.y)+T*l*(c.y-.55*fract(c.z*11.7))+vN*(l*c.y*(.10+.26*fract(c.z*3.7))-.004); }
#endif
#ifdef HEAD
uniform mat4 uH[3]; uniform vec4 uMood[3],uLids[3]; uniform vec3 uNape,uDoze,uFar; in vec4 aD; in vec2 aL; out vec4 vZ;
vec2 turn(vec2 v,float a){ float c=cos(a),s=sin(a); return vec2(c*v.x-s*v.y,s*v.x+c*v.y); }
void main(){ int i=gl_InstanceID; vec3 p=uLow+uSize*aP.xyz, n=un(aO/2047.); vec4 m=uMood[i]; vI=i; vK=int(aB.w*255.+.5); vR=p; vRN=n; vV=aB.y; vM=vec4(aB.x,aB.y,aA.z,aA.w); float jaw=aA.x,lip=aA.y,ear=aB.z,side=p.x<0.?-1.:1.;
  if(vK==4){ /* a shut eye sinks a little, or it shines through the lids */ vec3 e=vec3(side*EYEX,EYEY,EYEZ); p=e+(p-e)*mix(.72,1.,smoothstep(.0,.35,uLids[i].z)); }
  if(vK==0){ /* the lids slide over the ball, the upper one much the further */ vec3 e=vec3(side*EYEX,EYEY,EYEZ), q=p-e; float r=length(q), near=1.-smoothstep(.052,.105,r), up=smoothstep(-.012,.014,q.y+.12*side*q.x), shut=1.-uLids[i].z; if(near>0.&&q.z>-.02){ q.yz=turn(q.yz,mix(-.22,.62,up)*shut*near-(up*.20*max(0.,uLids[i].z-1.)*near)); p=e+q; }
    p.z-=ear*m.w*.10; p.x+=side*ear*abs(m.w)*.035+ear*uLids[i].x*.10; p.z+=ear*uLids[i].y*.08; p.y+=ear*ear*m.w*.05;
    float sn=smoothstep(.83,.90,p.z)*step(-.10,p.y); p.y+=sn*uLids[i].w*.010; p.x+=side*sn*uLids[i].w*.004*smoothstep(.02,.06,abs(p.x));
    float brow=smoothstep(.075,.0,length(p.xy-vec2(side*.085,.135)))*smoothstep(.05,.15,p.z); p.y-=brow*m.z*.018; }
  p.y+=lip*m.y*.052; p.x+=side*lip*m.y*.012; p.z-=lip*m.y*.014;
  if(vK==5){ float t=aB.y; p.x+=t*t*uLids[i].x*.10; p.z+=t*t*uLids[i].y*.10; }
  if(vK==2) p.y+=.010*sin(uT*3.1+float(i)*2.+p.z*4.)*smoothstep(.2,.7,p.z);
  float a=m.x*jaw; vec2 h=vec2(HINY,HINZ); p.yz=turn(p.yz-h,a)+h; n.yz=turn(n.yz,a);
  /* asleep it is another face: sculpted apart, shorter, its lids and lips really shut */ float z=uDoze[i]; vec3 s=vR+(aD.xyz-32768./65535.)*2.*uFar; vZ=vec4(s,z); if(z>0.){ p=mix(p,s,z); p.y+=lip*z*.006*sin(uT*1.4+float(i)*2.); n=normalize(mix(n,un(aL/2047.),z)); }
  if(vK==0){ /* the neck bends behind the skull; its cut end dives under the skin of the body */ float q=dot(p-vec3(0.,NAY,NAZ),vec3(0.,NDY,NDZ)); if(q>0.){ p-=n*.045*smoothstep(.34,.43,q); float b=uNape[i]*smoothstep(0.,.35,q); vec2 e=vec2(NAY,NAZ); p.yz=turn(p.yz-e,b)+e; n.yz=turn(n.yz,b); } }
  vec4 w=uH[i]*vec4(p,1.); if(vK==5){ /* it hangs straight down whatever the head does */ float t=aB.y; vec3 top=(uH[i]*vec4(p.x,p.y+t*.3,p.z,1.)).xyz; w.y=min(w.y,top.y-t*.40); }
  mat3 R=mat3(uH[i]); vN=normalize(R*n); vec3 comb=vec3(0.,-.18,-1.); if(vR.z<.0) comb=normalize(vec3(0.,-.55,-.8)); vT=normalize(R*(comb-n*dot(comb,n))); vR*=1.55;
#ifdef FUR
  tuft(w,mix(.36,1.15,smoothstep(-.10,-.42,vR.z))*(1.-.55*ear)*mix(.6,1.,smoothstep(.06,.15,distance(vec3(abs(vR.x),vR.yz)/1.55,vec3(EYEX,EYEY,EYEZ))))
    *(1.-z*max(.62*smoothstep(-.30,-.05,s.z)*(1.-ear),smoothstep(.120,.075,distance(vec3(abs(s.x),s.yz),LID)))));
#endif
  vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }
#else
in vec4 aW,aD; in vec2 aL; uniform vec3 uFar; uniform mat4 uBone[${BONES}]; uniform vec4 uBreath;
void main(){ vec3 p=uLow+uSize*aP.xyz, n=un(aO/2047.); vI=3; vK=int(aA.w*255.+.5); vR=p; vRN=n; vV=aA.y; vM=vec4(aA.x,aA.y,0.,0.); ivec4 b=ivec4(aB*255.+.5);
  float rib=smoothstep(-3.6,-2.4,p.z)*smoothstep(-.1,-1.1,p.z)*smoothstep(1.2,1.9,p.y), belly=smoothstep(-4.,-3.,p.z)*smoothstep(-1.8,-2.8,p.z)*smoothstep(2.6,1.9,p.y), breast=smoothstep(-.9,0.,p.z)*smoothstep(1.2,1.8,p.y)*smoothstep(3.,2.4,p.y); p+=n*(rib*uBreath.x+breast*uBreath.x*.7-belly*uBreath.x*.5+belly*uBreath.y*.08);
  /* bytes do not quite add up to one, and ninety metres from the origin that tears the skin */ vec4 k=aW/dot(aW,vec4(1.)); mat4 S=uBone[b.x]*k.x+uBone[b.y]*k.y+uBone[b.z]*k.z+uBone[b.w]*k.w; vec4 w=S*vec4(p,1.); mat3 R=mat3(S); vN=normalize(R*n);
  /* bones alone fold the lying body like paper; this carries every corner on to the shape sculpted for sleep */ if(uBreath.z>0.){ vec3 d=(aD.xyz-32768./65535.)*2.*uFar; w.xyz+=SCALE*vec3(-d.z,d.y,d.x)*uBreath.z; vec3 l=un(aL/2047.); vN=normalize(mix(vN,vec3(-l.z,l.y,l.x),uBreath.z)); }
  vec3 comb=vR.y<1.6?vec3(0.,-1.,-.25):normalize(vec3(0.,-.62,-.78)); vT=R*comb; vT=normalize(vT-vN*dot(vT,vN)*.98);
#ifdef FUR
  tuft(w,mix(.27,mix(.75,1.15,smoothstep(2.6,3.2,vR.y)),smoothstep(1.2,2.1,vR.y)));
#endif
  vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }
#endif
`;
const skinF = `${HEAD_F} in vec3 vP,vN,vR,vRN,vT; in vec4 vM; in float vV; flat in int vK,vI; out vec4 o; uniform vec4 uLook[3];
#ifdef FUR
in vec4 vC;
#endif
#ifdef HEAD
in vec4 vZ; const vec3 MOUTH[6]=vec3[6](MOUTHS);
/* the dark in the crease of a shut lid, and between shut lips */
float seam(vec3 s){ s.x=abs(s.x); float u=(s.x-LID.x)/.9, m=9.; for(int i=0;i<5;i++){ vec3 a=MOUTH[i],d=MOUTH[i+1]-a,q=s-a; m=min(m,length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))); } return max(smoothstep(.0135,.005,length(vec2(max(0.,abs(u)-.058),s.y-(LID.y-.020+.022*u*u/.0036)))*step(.12,s.z)+step(s.z,.12)),smoothstep(.020,.006,m)); }
#endif
vec3 bump(vec3 N,float h){ vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N),r2=cross(N,dx); float d=dot(dx,r1); vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2); return normalize(abs(d)*N-g); }
/* streaks that run the way the coat lies, whichever way the surface faces */
float streak(vec3 q,vec3 w,float f,float l){ vec2 k=vec2(f,f*l); float a=n2(vec2(q.y+q.z*.35,q.z-q.y*.35)*k+vec2(3.7,1.1)), b=n2(q.xz*k+vec2(9.1,4.4)), c=n2(q.xy*k+vec2(5.2,7.7)); return a*w.x+b*w.y+c*w.z; }
float cut(vec3 p,vec3 a,vec3 b,float r){ vec3 d=b-a,e=p-a; float t=clamp(dot(e,d)/dot(d,d),0.,1.); return smoothstep(r,r*.25,length(e-d*t)*(1.+.5*n2(p.xy*40.)))*smoothstep(0.,.15,t)*smoothstep(1.,.8,t); }
/* a black hound with tan points; a little brindle where the two meet */
vec3 pelt(vec3 q,float black,float s1,float lumps,vec3 w){ float bri=streak(q+vec3(0.,float(vI)*3.1,0.),w,2.6,1.6), k=smoothstep(.28,.74,black+(lumps-.5)*.45*black*(1.-black)*4.+(bri-.5)*.5*(1.-abs(black*2.-1.))); return mix(vec3(.128,.074,.040)*(.75+.5*lumps),vec3(.032,.028,.028)*(.70+.6*lumps),k); }
void main(){
#ifdef FUR
  { float x=vC.x, id=floor(x), h=fract(sin(id*12.9898+vC.z*511.7)*43758.55), e=.50+.50*h, y=vC.y/e, fw=fwidth(x); if(y>1.) discard; if(abs(fract(x)-.5)>mix(.46*pow(1.-y,.6),.5,smoothstep(.30,.75,fw))) discard;
    vec3 N=normalize(vN),V=normalize(uEye-vP); if(dot(N,V)<0.) N=normalize(N-V*dot(N,V)*1.02); vec4 D; vec3 w=pow(abs(normalize(vRN)),vec3(4.)); w/=w.x+w.y+w.z; float lumps=streak(vR*1.3+1.7,w,2.6,.8), occ=vM.x*vM.x*.75+vM.x*.25; vec3 col=pelt(vR,vM.y,.5,lumps,w)*(.72+.36*vC.y)*(.80+.4*h);
    vec3 T=normalize(vT+N*(h-.5)*.35), li=room(vP,N,.30,D)*1.15+flames(vP,N,.14)*1.55, sp=vec3(0.); for(int i=0;i<3;i++) if(uTo[i].w>0.){ vec3 d=uTo[i].xyz-vP; float q2=dot(d,d); vec3 L=d*inversesqrt(q2),H=normalize(L+V); float th=dot(T,H); sp+=uToC*uTo[i].w*flick(float(i)*3.)*max(0.,dot(N,L)+.10)*(pow(sqrt(max(0.,1.-th*th)),30.)*.42+.04)/(1.+q2*.24); }
    float fr=pow(1.-max(0.,dot(N,V)),3.); vec3 c=(col*li+sp*(.035+col*.7)*vC.y+fr*(li*.05+vec3(.010,.012,.020)*(.4+.6*max(0.,N.y+.2))))*occ; o=vec4(tone(c),1.); return; }
#endif
  vec3 V=normalize(uEye-vP), N=normalize(vN); if(dot(N,V)<0.&&vK!=5) N=normalize(N-V*dot(N,V)*1.02); vec4 D; float far=distance(uEye,vP), ao=vM.x; vec3 c; float al=1.;
  if(vK==0){ vec3 w=pow(abs(normalize(vRN)),vec3(4.)); w/=w.x+w.y+w.z; vec3 q=vR; float close=1.-smoothstep(5.,13.,far), s1=streak(q,w,38.,.22), s2=streak(q+3.3,w,105.,.16), lumps=streak(q*1.3+1.7,w,2.6,.8), fold=streak(q+7.,w,8.,.55);
    float flesh=vM.z, lea=vM.w, rim=1.;
    #ifdef HEAD
    /* the wet edge of a shut lid would show as broken sparks */ rim=mix(smoothstep(.07,.13,distance(vec3(abs(vR.x),vR.yz)/1.55,vec3(EYEX,EYEY,EYEZ))),1.,smoothstep(.05,.4,uLook[vI].z)); flesh*=rim; lea*=mix(.25,1.,rim);
    #endif
    float coat=(1.-flesh)*(1.-lea), hair=(s1-.5)*.10+(s2-.5)*.6*close; float scar=0.;
    #ifdef HEAD
    vec3 h=vR/1.55; if(vI==0) scar=max(cut(h,vec3(.02,.17,.36),vec3(.20,-.05,.36),.016),cut(h,vec3(-.20,.20,.10),vec3(-.27,-.10,.12),.013)); else if(vI==1) scar=max(cut(h,vec3(-.24,.20,.12),vec3(-.06,-.02,.42),.017),max(cut(h,vec3(.05,.12,.40),vec3(.17,-.06,.52),.011),cut(h,vec3(.09,.12,.43),vec3(.20,-.05,.55),.009))); else scar=max(cut(h,vec3(.25,.16,.05),vec3(.12,-.10,.50),.015),cut(h,vec3(-.10,.13,.32),vec3(-.22,-.12,.30),.012)); scar*=coat*(1.-.85*vZ.w);
    #else
    { vec3 h=vR; scar=max(cut(h,vec3(-.35,2.35,.5),vec3(.42,1.75,.5),.10*.45),cut(h,vec3(.65,2.6,-.1),vec3(.30,2.0,.4),.035)); scar*=coat; }
    #endif
    vec3 col=pelt(vR,vM.y,s1,lumps,w)*(1.+hair*.45);
    col=mix(col,vec3(.19,.11,.09)*(.8+.5*s1),scar*.6);
    #ifdef HEAD
    float doze=vZ.w; if(doze>0.){ vec3 s=vec3(abs(vZ.x),vZ.yz); float lid=smoothstep(.085,.050,distance(s,LID)); flesh*=1.-doze; lea*=mix(1.,smoothstep(.580,.600,s.z)*step(-.09,s.y),doze); coat=(1.-flesh)*(1.-lea); hair*=1.-.6*doze*lid; col=mix(col,vec3(.115,.074,.048)*(.8+.4*s1),lid*doze*.75); rim=mix(rim,1.,doze*(1.-lid));
      /* the short coat of the face, combed fine: without it a shut face is clay */ float nap=(s1-.5)*.6+(s2-.5)*1.1*close; col*=1.+doze*coat*(.35+nap*(1.-.5*lid)); hair+=doze*(1.-.5*lid)*(s1-.5)*.18; }
    #endif
    vec3 lipc=vec3(.030,.024,.026)*(.7+.7*fold), meat=mix(vec3(.115,.028,.030),vec3(.26,.075,.070),fold*.9+.1); meat=mix(meat,vec3(.028,.018,.022),smoothstep(.52,.70,n2(vR.xy*5.+vR.z*4.))*.75);
    col=mix(mix(col,lipc,lea),meat,flesh);
    float hgt=(coat*(hair*.0036+(fold-.5)*.012*(1.-scar))+lea*(n2(vR.xy*62.+vR.z*50.)*.0028+(fold-.5)*.004)+flesh*(fold*.006)+scar*.004)*min(1.,4.5/far); vec3 B=bump(N,hgt);
    #ifdef HEAD
    if(doze>0.){ float k=seam(vZ.xyz)*doze; col*=1.-.88*k; ao=mix(ao,max(ao,.72),doze*smoothstep(-.1,.1,vZ.z))*(1.-.5*k); }
    #endif
    vec3 li=room(vP,B,.30,D)*1.15+flames(vP,B,.14)*1.55; float occ=ao*ao*.75+ao*.25; c=col*li*occ;
    /* the coat shines along the hair, in bands that slide as it breathes; skin and gums shine like something wet */
    vec3 T=normalize(vT-B*dot(vT,B)+B*(hair*.42+(lumps-.5)*.25)), sp=vec3(0.),wet=vec3(0.); for(int i=0;i<3;i++) if(uTo[i].w>0.){ vec3 d=uTo[i].xyz-vP; float q2=dot(d,d); vec3 L=d*inversesqrt(q2),H=normalize(L+V); float th=dot(T,H),k=max(0.,dot(B,L)+.08),s=sqrt(max(0.,1.-th*th)); sp+=uToC*uTo[i].w*flick(float(i)*3.)*k*(pow(s,46.)*.34+pow(s,9.)*.07)/(1.+q2*.24); }
    { vec3 H=normalize(D.xyz+V); float th=dot(T,H); sp+=uFire*D.w*pow(sqrt(max(0.,1.-th*th)),24.)*max(0.,dot(B,D.xyz)+.15)*.22; }
    float drip=smoothstep(.50,.62,n2(vR.xy*13.+vR.z*9.)); wet=glints(vP,B,V,38.)*(.08+.22*flesh)+glints(vP,normalize(mix(B,N,.5)),V,160.)*(.35+.5*drip);
    #ifdef HEAD
    wet*=1.-.65*doze;
    #endif
   
    c+=sp*coat*(.045+col*.85)*(1.-.7*scar)*occ+wet*(lea*.55*rim+flesh*1.0+scar*.06)*min(1.,occ*1.6);
    float fr=pow(1.-max(0.,dot(N,V)),3.5); c+=fr*coat*occ*(li*.060+vec3(.010,.012,.020)*(.4+.6*max(0.,N.y+.2))); }
  else { vec3 li=room(vP,N,.25,D)*1.15+flames(vP,N,.2)*1.55;
    if(vK==1){ float b=n2(vR.xy*30.+vR.z*21.), l=n2(vec2(vR.x*60.+vR.z*60.,vR.y*9.)); vec3 t=mix(vec3(.17,.085,.035),vec3(.56,.45,.27),smoothstep(.02,.42,vV+(b-.5)*.22)); t=mix(t,vec3(.62,.55,.40),smoothstep(.5,1.,vV)); t*=.72+.5*l; c=t*li*mix(.45,1.,smoothstep(0.,.35,vV))+glints(vP,N,V,90.)*.34+glints(vP,N,V,18.)*.05; }
    else if(vK==2){ float b=n2(vR.xz*26.),d=n2(vR.xz*7.); vec3 B=bump(N,b*.004); c=mix(vec3(.17,.045,.05),vec3(.33,.10,.10),d)*li*(.75+.4*b)*(.35+.65*vV)+(glints(vP,B,V,40.)*.35+glints(vP,B,V,170.)*.35)*vV; }
    else if(vK==3){ float b=n2(vec2(vR.x*50.,vR.y*20.+vR.z*14.)); c=mix(vec3(.040,.032,.030),vec3(.15,.12,.09),smoothstep(.3,1.,vV))*(.7+.6*b)*li*smoothstep(-.02,.10,vR.y+.03)+glints(vP,N,V,34.)*.14; }
    else if(vK==4){ int i=min(vI,2); vec4 k=uLook[i]; float sd=vV>.5?1.:-1.; vec3 d=normalize(vRN),g=normalize(vec3(k.x+sd*.16,k.y,1.)); float a=acos(clamp(dot(d,g),-1.,1.)), ang=atan(d.y-g.y,d.x-g.x), pu=.17+.10*k.w, ir=.56;
      float vein=smoothstep(.50,.80,n2(vec2(ang*7.,a*2.4))*.6+n2(vec2(ang*17.,a*5.))*.4+.10*smoothstep(.6,1.3,a)); vec3 white=mix(vec3(.50,.40,.27),vec3(.36,.05,.03),vein*.85*smoothstep(.5,.9,a)+.18); vec3 iris=mix(vec3(.72,.34,.055),vec3(.16,.045,.012),smoothstep(.22,.56,a)+.25*n2(vec2(ang*9.,a*3.))); c=mix(white,iris,smoothstep(ir+.05,ir-.05,a))*smoothstep(pu-.03,pu+.05,a)*mix(1.,.35,smoothstep(ir-.10,ir,a)*smoothstep(ir+.09,ir,a));
      float lid=smoothstep(.62,.02,d.y); c*=li*1.35*(.35+.65*lid); float back=smoothstep(.72,1.,dot(V,normalize(N)))*smoothstep(ir,.05,a); c+=back*vec3(.42,.20,.045)*.32*min(1.,length(li)*2.2)*k.z; c+=(glints(vP,N,V,520.)*.65+glints(vP,N,V,70.)*.06)*smoothstep(.0,.3,k.z); }
    else { vec3 n=dot(N,V)<0.?-N:N; float fr=pow(1.-abs(dot(n,V)),2.); c=li*(.05+.22*fr)*vec3(1.,.93,.82)+glints(vP,n,V,60.)*.75+glints(vP,n,V,9.)*.02; al=.24+.50*fr; } }
  o=vec4(tone(c)*al,al); }`;
/* what its weight does to the floor: dark under each foot and under the chins, and dust that its breath pushes about */
const shadeV = `precision highp float; uniform vec3 uAt; out vec3 vP; void main(){ vP=vec3(position.x*10.+uAt.x,uAt.y+.012,position.z*4.4+uAt.z); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`;
const shadeF = `precision highp float; in vec3 vP; uniform vec4 uSpot[10]; out vec4 o; void main(){ float k=1.; for(int i=0;i<10;i++){ vec4 s=uSpot[i]; float d=length((vP.xz-s.xy)*vec2(1.,1.15))/s.z; k*=1.-s.w*exp(-d*d*2.2); } vec2 e=smoothstep(vec2(0.),vec2(.5,.12),vec2(5.-abs(vP.x-91.8),1.92-abs(vP.z+41.5))); float hole=step(max(abs(vP.x-88.2),abs(vP.z+41.5)),.75); o=vec4(0.,0.,0.,(1.-k)*e.x*(1.-hole*.6)); }`;
const dustV = `precision highp float; uniform vec4 uNose[3]; uniform float uT,uPx,uFloor; out float vA; void main(){ int i=int(position.x+.5); vec4 n=uNose[i]; float u=n.w-position.z*.12, k=clamp(u,0.,1.), a=(position.y-.5)*2.1+sin(position.z*40.)*.2; float go=(1.-exp(-k*3.))*(.45+.9*position.z); vec3 p=vec3(n.x-cos(a)*go,uFloor+.03+.16*k*position.z+.03*sin(uT+position.y*30.),n.z+sin(a)*go); vA=smoothstep(0.,.10,u)*(1.-k)*(1.-k)*.34; vec4 e=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*e; gl_PointSize=uPx*(.05+.16*k)/max(.4,-e.z); }`;
const dustF = `precision highp float; in float vA; out vec4 o; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=vA*exp(-r*r*3.)*step(r,1.); o=vec4(vec3(.42,.27,.15)*a,a*.55); }`;

const glintV = `precision highp float; uniform vec4 uAt; uniform float uPx; out float vA; void main(){ vA=uAt.w; vec4 e=viewMatrix*vec4(uAt.xyz+position,1.); gl_Position=projectionMatrix*e; gl_PointSize=uPx*.42/max(.4,-e.z); }`;
const glintF = `precision highp float; in float vA; out vec4 o; void main(){ vec2 p=(gl_PointCoord-.5)*2.; float r=length(p), rays=exp(-abs(p.x)*34.)*exp(-abs(p.y)*4.5)+exp(-abs(p.y)*34.)*exp(-abs(p.x)*6.); float a=vA*(exp(-r*r*60.)*1.2+rays*.7+exp(-r*r*7.)*.10)*smoothstep(1.,.6,r); o=vec4(vec3(1.,.80,.48)*a,0.); }`;

// ---------- how it moves ----------
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = cl(t); return t * t * (3 - 2 * t); }, toward = (v, to, rate, dt) => v + (to - v) * (1 - Math.exp(-rate * dt)), wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a)), any = () => Math.random() * 3 | 0;
/* In the animal's own metres: x to the visitor's right, y up from the floor, z toward the visitor. `after`: when, in the whole beast's falling asleep, this head goes. */
const HEADS = [{ up: [-1.02, 2.90, .74], down: [-1.10, .84, .46], nape: .72, lie: [.14, .04, -.13], slow: 3.2, after: .20 }, { up: [0, 3.66, .60], down: [-.02, .53, .84], nape: .55, lie: [.26, .08, .12], slow: 2.2, after: .52 }, { up: [1.02, 2.78, .72], down: [1.12, .82, .40], nape: .72, lie: [-.12, .04, .15], slow: 4.0, after: .36 }];
/* paws: two in front, two behind; where they stand and where they lie, and when they go */
const PAWS = [{ x: -.72, up: .74, x2: -.98, down: 1.10, at: .50, flat: .9, off: [.12, .24, .36] }, { x: .74, up: .06, x2: 1.00, down: .90, at: .56, flat: .9, off: [.05, .17, .29] }, { x: -.74, up: .10, x2: -1.00, down: .75, at: .60, flat: 1.0, off: [.09, .21, .33] }, { x: .74, up: -.35, x2: 1.02, down: .55, at: .64, flat: 1.0, off: [.02, .14, .26] }];
/* It stands on the trapdoor. Falling asleep it staggers back off it, and its heads come to rest at the edge. */
const STAND = 88.0, BACK = 3.65, MIDZ = -41.5, SCALE = 1.17;

/* Where the tufts grow: on every corner of the skin that is coat, as wide as the skin around it, so that nothing more has to be sent */
const furry = (s, p, head) => { const n = p.n, P = p.P, area = new Float32Array(n), I = p.I, top = head ? p.solid * 3 : I.length, S = p.size.map(v => v / 65535 * (head ? s.big : 1) * SCALE), kind = (i) => head ? p.B[i * 4 + 3] : p.A[i * 4 + 3]; for (let t = 0; t < top; t += 3) { const [a, b, c] = [I[t] * 4, I[t + 1] * 4, I[t + 2] * 4], u = [0, 1, 2].map(k => (P[b + k] - P[a + k]) * S[k]), v = [0, 1, 2].map(k => (P[c + k] - P[a + k]) * S[k]), w = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]) / 6; for (let k = 0; k < 3; k++) area[I[t + k]] += w; }
  const root = [], card = []; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < n; i++) { if (kind(i) || !area[i] || head && (p.A[i * 4 + 2] > 12 || p.A[i * 4 + 3] > 90)) continue; const wide = Math.sqrt(area[i]), more = Math.min(3, Math.ceil(wide / .055)), size = Math.min(1, Math.max(.022, wide * 1.15 / Math.sqrt(more)) / .25); for (let k = 0; k < more; k++) { root.push(i); const z = rnd() * 127 | 0; for (const [u, v] of [[-127, 0], [127, 0], [-127, 127], [127, 127]]) card.push(u, v, z, size * 127 | 0); } }
  const index = new Uint32Array(root.length * 6); for (let i = 0; i < root.length; i++) index.set([0, 1, 2, 2, 1, 3].map(k => i * 4 + k), i * 6); return { root, card: new Int8Array(card), index }; };

export function makeDog(movers, floor, torches, warm, cry, harp) { const THREE = T3(), v3 = (...a) => new THREE.Vector3(...a), group = movers.zBeast, src = group.children[0], base = {}; for (const k of LIGHTS) base[k] = src.material.uniforms[k]; src.visible = false;
  const V4 = (n) => Array.from({ length: n }, () => new THREE.Vector4()), M4 = (n) => Array.from({ length: n }, () => new THREE.Matrix4()), t2 = { value: 0 }, to = { value: [0, 1, 2].map(i => new THREE.Vector4(...torches[i] || [0, 0, 0, 0])) };
  const U = { ...base, uTo: to, uToC: { value: v3(1.0, .56, .26) }, uT: t2, uH: { value: M4(3) }, uBone: { value: M4(BONES) }, uMood: { value: V4(3) }, uLids: { value: V4(3) }, uLook: { value: V4(3) }, uNape: { value: v3() }, uDoze: { value: v3() }, uBreath: { value: new THREE.Vector4() } }, glint = { value: new THREE.Vector4() }, spots = { value: V4(10) }, noses = { value: V4(3) }, made = []; let shape = null, gone = false, R = null;
  const add = (geo, mat, order, Kind = THREE.Mesh) => { geo.boundingSphere = new THREE.Sphere(v3(), 1e5); const m = new Kind(geo, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, ...mat })); m.frustumCulled = false; m.renderOrder = order; m.visible = false; group.add(m); made.push(m); return m; };
  /* each coat is hundreds of kilobytes of hairs: one a picture */ const picture = () => new Promise(r => requestAnimationFrame(r));
  const done = fetchShape().then(async (s) => { if (gone) return; shape = s; const buf = {};
    for (const id of ['head', 'body']) { const p = s.parts[id], g = new THREE.InstancedBufferGeometry(), at = (a, n, norm) => { const b = new THREE.BufferAttribute(a, n, norm); return b; }; g.setAttribute('aP', at(p.P, 4, true)); g.setAttribute('aO', at(p.N, 2, false)); g.setAttribute('aA', at(p.A, 4, true)); g.setAttribute('aB', at(p.B, 4, true)); if (p.W) g.setAttribute('aW', at(p.W, 4, true)); { g.setAttribute('aD', at(p.D || new Uint16Array(p.n * 4).fill(32768), 4, true)); g.setAttribute('aL', at(p.M || p.N, 2, false)); } g.setIndex(at(p.I, 1)); g.instanceCount = id === 'head' ? 3 : 1; buf[id] = g; }
    const mat = (id, more = {}) => ({ side: THREE.DoubleSide, vertexShader: skinV, fragmentShader: skinF, uniforms: { ...U, uLow: { value: v3(...s.parts[id].lo) }, uSize: { value: v3(...s.parts[id].size) }, uFar: { value: v3(...s.parts[id].lie || [0, 0, 0]) } }, defines: id === 'head' ? { HEAD: 1, LID: `vec3(${s.lid.map(v => v.toFixed(4))})`, MOUTHS: s.mouth.map(m => `vec3(${m.map(v => v.toFixed(4))})`).join(','), SCALE: SCALE.toFixed(3), EYEX: s.eye[0].toFixed(4), EYEY: s.eye[1].toFixed(4), EYEZ: s.eye[2].toFixed(4), HINY: s.hinge[1].toFixed(4), HINZ: s.hinge[2].toFixed(4), NAY: s.neck[0][1].toFixed(4), NAZ: s.neck[0][2].toFixed(4), NDY: s.neck[1][1].toFixed(4), NDZ: s.neck[1][2].toFixed(4) } : { SCALE: SCALE.toFixed(3) }, ...more });
    const wet = buf.head.clone(); for (const k in buf.head.attributes) wet.setAttribute(k, buf.head.attributes[k]); wet.index = buf.head.index; buf.head.setDrawRange(0, s.parts.head.solid * 3); wet.setDrawRange(s.parts.head.solid * 3, Infinity); wet.instanceCount = 3;
    const hair = (id) => { const p = s.parts[id], m = furry(s, p, id === 'head'), g = buf[id].clone(); for (const k in buf[id].attributes) g.setAttribute(k, at4(buf[id].attributes[k], m.root)); g.setAttribute('aC', new THREE.BufferAttribute(m.card, 4, true)); g.setIndex(new THREE.BufferAttribute(m.index, 1)); g.setDrawRange(0, Infinity); g.instanceCount = id === 'head' ? 3 : 1; const t = mat(id); t.defines.FUR = 1; return add(g, t, 0); };
    const at4 = (a, root) => { const n = a.itemSize, out = new a.array.constructor(root.length * 4 * n); for (let i = 0; i < root.length; i++) for (let k = 0; k < 4; k++) for (let c = 0; c < n; c++) out[(i * 4 + k) * n + c] = a.array[root[i] * n + c]; return new THREE.BufferAttribute(out, n, a.normalized); };
    add(buf.body, mat('body'), 0); add(buf.head, mat('head'), 0); for (const id of ['body', 'head']) { await picture(); if (gone) return; hair(id); } await picture(); if (gone) return; const over = { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
    { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); add(g, { vertexShader: shadeV, fragmentShader: shadeF, uniforms: { uSpot: spots, uAt: { value: v3(91.8, floor, MIDZ) } }, ...over, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }, 1); }
    add(wet, mat('head', over), 3); { const n = 42, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = i % 3; a[i * 3 + 1] = Math.random(); a[i * 3 + 2] = Math.random(); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3)); add(g, { vertexShader: dustV, fragmentShader: dustF, uniforms: { uNose: noses, uT: t2, uPx: { value: innerHeight * devicePixelRatio * .62 }, uFloor: { value: floor } }, ...over }, 4, THREE.Points); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3), 3)); add(g, { vertexShader: glintV, fragmentShader: glintF, uniforms: { uAt: glint, uPx: { value: innerHeight * devicePixelRatio * .62 } }, ...over }, 5, THREE.Points); }
    await Promise.all(made.map(m => warm?.(m))); if (gone) return; R = rest(s); made.forEach(m => m.visible = true); }).catch(() => {});

  /* ---- bones ---- */
  const Q = () => new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = v3(1, 1, 1), G = new THREE.Matrix4(), C = new THREE.Matrix4(), PV = new THREE.Matrix4(), tmp = new THREE.Matrix4(), a1 = v3(), b1 = v3(), c1 = v3(), d1 = v3(), e1 = v3(), f1 = v3(), g1 = v3(), q1 = Q(), q2 = Q(), q3 = Q();
  const about = (M, pivot, off, yaw, pitch, roll) => M.compose(a1.copy(pivot).add(off), q1.setFromEuler(E.set(pitch, yaw, roll)), ONE).multiply(tmp.makeTranslation(-pivot.x, -pivot.y, -pivot.z));
  const rest = (s) => { const B = s.bones.map(([a, b]) => [v3(...a), v3(...b)]), H = s.heads.map(h => { const m = new THREE.Matrix4().compose(v3(...h.at), Q().setFromEuler(new THREE.Euler(h.pitch, h.yaw, h.roll, 'YXZ')), v3(s.big, s.big, s.big)); return { inv: m.clone().invert(), at: v3(...h.at), q: Q().setFromEuler(new THREE.Euler(h.pitch, h.yaw, h.roll, 'YXZ')) }; });
    const top = v3(...s.neck[0]).addScaledVector(v3(...s.neck[1]), .45), nd = v3(...s.neck[1]).negate(); /* a leg: the frame of each of its two long bones, made from its own direction and the way the joint points */
    const legs = [[11, -1], [14, -1], [17, 1], [20, 1]].map(([i, bend]) => { const [S, K] = B[i], W = B[i + 1][1], d = W.clone().sub(S).normalize(), pole = K.clone().sub(S); pole.addScaledVector(d, -pole.dot(d)).normalize(); return { i, bend, S, K, W, a: S.distanceTo(K), b: K.distanceTo(W), toe: B[i + 2][1], fa: frame(S, K, pole, new THREE.Matrix4()).invert(), fb: frame(K, W, pole, new THREE.Matrix4()).invert() }; });
    const necks = [0, 1, 2].map(i => { const [a, m] = B[2 + i], b = B[5 + i][1], d0 = m.clone().sub(a).normalize(), d1_ = nd.clone().transformDirection(new THREE.Matrix4().compose(v3(), H[i].q, ONE)), L = a.distanceTo(b), h = a.clone().add(b).multiplyScalar(.5).addScaledVector(d0, L * .125).addScaledVector(d1_, -L * .125); return { a, m, b, d0, slip: m.clone().sub(h), dA: m.clone().sub(a).normalize(), dB: b.clone().sub(m).normalize() }; });
    return { B, H, top, nd, legs, necks, na: v3(...s.neck[0]), big: v3(s.big, s.big, s.big) }; };
  const fx = v3(), fy = v3(), fz = v3(); const frame = (a, b, pole, M) => { fy.copy(b).sub(a).normalize(); fx.copy(pole).addScaledVector(fy, -pole.dot(fy)).normalize(); fz.crossVectors(fx, fy); return M.makeBasis(fx, fy, fz).setPosition(a); };
  const put = (i, M) => U.uBone.value[i].multiplyMatrices(G, M);
  const leg = (L, body, foot) => { a1.copy(L.S).applyMatrix4(body); b1.copy(L.W).applyMatrix4(foot); d1.copy(b1).sub(a1); const d = Math.min(d1.length(), (L.a + L.b) * .999); d1.normalize(); const x = (L.a * L.a - L.b * L.b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L.a * L.a - x * x)); e1.set(L.S.x * .10, -.10, L.bend); e1.addScaledVector(d1, -e1.dot(d1)).normalize(); c1.copy(a1).addScaledVector(d1, x).addScaledVector(e1, h); f1.copy(e1); tmp.multiplyMatrices(frame(a1, c1, f1, m1), L.fa); put(L.i, tmp); tmp.multiplyMatrices(frame(c1, b1, f1, m1), L.fb); put(L.i + 1, tmp); put(L.i + 2, foot); }, m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), m3 = new THREE.Matrix4(), m4 = new THREE.Matrix4(), m5 = new THREE.Matrix4(), q5 = Q(), q6 = Q(), X_ = v3(1, 0, 0), feet = M4(4);
  const swingTo = (M, from, dir0, at, dir1, q) => { q3.setFromUnitVectors(g1.copy(dir0).applyQuaternion(q), dir1); q3.multiply(q); return M.compose(at, q3, ONE).multiply(tmp.makeTranslation(-from.x, -from.y, -from.z)); };
  const neck = (i, H0, hq0, bend) => { U.uNape.value.setComponent(i, bend); const hq = q5.copy(hq0).multiply(q6.setFromAxisAngle(X_, bend)), H = m4.copy(H0).multiply(tmp.makeTranslation(R.na.x, R.na.y, R.na.z)).multiply(m5.makeRotationX(bend)).multiply(tmp.makeTranslation(-R.na.x, -R.na.y, -R.na.z)), n = R.necks[i], qc = q1.setFromRotationMatrix(C); a1.copy(n.a).applyMatrix4(C); b1.copy(R.top).applyMatrix4(H); const L = a1.distanceTo(b1), d0 = c1.copy(n.d0).applyQuaternion(qc), dH = d1.copy(R.nd).applyQuaternion(hq), m = e1.copy(a1).add(b1).multiplyScalar(.5).addScaledVector(d0, L * .125).addScaledVector(dH, -L * .125).add(f1.copy(n.slip).applyQuaternion(qc)); q2.copy(R.H[i].q).invert().premultiply(hq); /* how the head has turned since it was modelled */
    f1.copy(m).sub(a1).normalize(); put(2 + i, swingTo(m1, n.a, n.dA, a1, f1, qc)); q2.slerp(qc, .5); f1.copy(b1).sub(m).normalize(); put(5 + i, swingTo(m1, n.m, n.dB, m, f1, q2)); put(8 + i, m1.multiplyMatrices(H, R.H[i].inv)); };

  /* ---- mind ---- */
  const st = HEADS.map((h, i) => ({ yaw: 0, pitch: 0, roll: 0, jaw: .1, snarl: .4, lid: 1, gx: 0, gy: 0, ear: 0, bark: 0, next: 1 + i * 1.7, dx: 0, dy: 0, dr: 0, ox: 0, oy: 0, oz: 0, px: 0, py: 0, pz: 0, kind: 0, since: 99, growl: 0, sniff: 0, flick: 0, blink: 1 + i, sx: 0, sz: 0, vx: 0, vz: 0, lx: 0, lz: 0 }));
  const string = { t: 0, next: 3.5 }, step_ = { who: -1, u: 0, next: 2, shift: 0, x: 0, plant: [0, 0, 0, 0], from: 0, to: 0 };
  /* The mouth moves with the sound: `since` counts from the moment it was let out */
  const spot = (i) => { const e = U.uH.value[i].elements; return [e[12], e[13], e[14]]; }, call = (i, what, kind = 0, delay = 0, vol = 1) => { const q = st[i]; if (what === 'bark') { q.kind = kind; q.since = -delay; } else if (what === 'growl') q.growl = 2.4 + kind * .5; else if (what === 'sniff') q.sniff = 1.5; cry(what, i, kind, spot(i), { delay, vol }); };
  const mind = { t: 0, next: 0, said: 0, roared: -99, snore: [1.2, 2.5, 3.7] };
  const roar = () => { mind.roared = mind.t; mind.next = mind.t + 3.6; call(1, 'bark', 2, 0, 1); call(0, 'bark', 1, .22, .8); call(2, 'bark', 0, .40, .8); };
  /* It stands quite still at first and looks. Then one throat, then the others, then teeth. */
  const temper = (dt, s, d, there) => { if (!there) { mind.t = mind.next = mind.said = 0; mind.roared = -99; return; } mind.t += dt; const t = mind.t;
    if (s > .02) { mind.next = t + 2.5; mind.said = Math.max(mind.said, 4); HEADS.forEach((h, i) => { if (s > h.after + .5 && (mind.snore[i] -= dt) < 0) { mind.snore[i] = 4.4 + i * .35 + Math.random() * .4; st[i].puff = 0; call(i, 'snore', 0, 0, .8); } }); return; }
    if (d < 5.2 && t > 2.4 && t - mind.roared > 9) return roar(); if (t < mind.next) return;
    if (mind.said === 0) { mind.said = 1; mind.next = 1.5; } else if (mind.said === 1) { mind.said = 2; call(1, 'growl', 0); mind.next = t + 1.3; } else if (mind.said === 2) { mind.said = 3; call(0, 'growl', 1); call(2, 'growl', 0, .5); mind.next = t + 2.1; } else if (mind.said === 3) { mind.said = 4; roar(); }
    else { const i = any(), hot = d < 7 ? .55 : .34, x = Math.random(); if (x < hot) { call(i, 'bark', Math.random() < .6 ? 0 : 1, 0, .95); if (Math.random() < .45) call((i + 1) % 3, 'bark', 0, .3 + Math.random() * .35, .75); mind.next = t + 1.9 + Math.random() * 2.6; } else if (x < .85) { call(i, 'growl', Math.random() < .5 ? 0 : 1); mind.next = t + 2.2 + Math.random() * 1.6; } else { call(i, 'sniff'); mind.next = t + 1.8; } } };

  /* s runs 0 to 1 over the whole falling asleep */
  const step = (dt, s, t, eye, there) => { t2.value = t; const sit = ease((s - .42) / .28), drop = ease((s - .48) / .32), back = ease((s - .03) / .44) * BACK / SCALE, rate = mix(there ? 2.5 : 1.9, 1.05, ease(s * 1.4)); step_.ph = (step_.ph || 0) + dt * rate; const wave = Math.sin(step_.ph), breath = wave * .5 + .5, inhale = Math.pow(breath, 1.3), br = inhale * mix(.10, .085, s);
    G.makeRotationY(-Math.PI / 2).scale(S3).setPosition(STAND + back * SCALE, floor, MIDZ); const near = Math.hypot(eye.x - STAND, eye.z - MIDZ); temper(dt, s, near, there); if (!R) return { breath, st, mind };
    { string.t += dt; if (there && s < .02 && string.t > string.next) { string.t = 0; string.next = 6.5 + Math.random() * 4; harp.pluck(); } const u = cl(string.t / 1.6), a = mix(-.22, .26, u); glint.value.set(harp.at[0] + Math.cos(harp.yaw) * a, harp.at[1] + mix(.35, 1.25, u), harp.at[2] - Math.sin(harp.yaw) * a, there && s < .5 ? Math.sin(Math.PI * u) + .12 : 0); }
    const loud = Math.max(...st.map(q => q.bark)), draw = Math.max(...st.map(q => q.w || 0)), close = there ? ease((6.6 - near) / 2.2) * (1 - ease(s / .15)) : 0;
    /* a step: the weight goes over first, then the foot, then the weight comes down on it */
    step_.next -= dt; /* a bark is thrown with the whole body: a fore foot comes down with it */ if (step_.who < 0 && s < .02 && st.some(q => q.since >= 0 && q.since < .12) && mind.t - (step_.stamp || -9) > 1.1) { step_.stamp = mind.t; step_.who = step_.plant[0] > step_.plant[1] + .1 ? 1 : 0; step_.fast = 1; step_.u = .16; step_.from = step_.plant[step_.who]; step_.to = step_.from > .12 ? -.16 : .30; }
    if (step_.who < 0 && step_.next < 0 && s < .02) { step_.fast = 0; step_.who = Math.random() < .7 ? Math.random() * 2 | 0 : 2 + (Math.random() * 2 | 0); step_.u = 0; step_.from = step_.plant[step_.who]; step_.to = step_.who === 0 ? (Math.random() - .5) * .22 : (Math.random() - .35) * .46; }
    let lifted = 0; if (step_.who >= 0) { step_.u += dt / (step_.fast ? .62 : 1.25); const u = step_.u; lifted = Math.sin(Math.PI * cl((u - .25) / .5)); step_.plant[step_.who] = mix(step_.from, step_.to, ease((u - .28) / .44)); if (u >= 1) { step_.who = -1; step_.next = (there ? 1.4 : 4) + Math.random() * 3; } }
    const lean = step_.who >= 0 ? (step_.who % 2 ? -1 : 1) * Math.sin(Math.PI * cl(step_.u / .95)) * .13 : Math.sin(t * .83) * .075 + Math.sin(t * .31 + 1) * .05; step_.x = toward(step_.x, lean * (1 - drop), 4.5, dt); const land = step_.who >= 0 && step_.u > .74 ? Math.sin(Math.PI * cl((step_.u - .74) / .24)) * .035 : 0, drunk = Math.sin(t * 2.1) * .09 * ease(s / .12) * (1 - drop) * (s < 1 ? 1 : 0);
    step_.lunge = toward(step_.lunge || 0, (loud * .50 - draw * .26) * (1 - ease(s * 5)), loud > .1 ? 14 : 6, dt); const L_ = step_.lunge, crouch = close * .12 + Math.max(0, L_) * .34; about(C, C0, v3(step_.x + drunk, -1.27 * drop - .30 * sit * (1 - drop) - crouch - land + inhale * .018 * (1 - drop) + .035 * Math.sin(t * .91) * (1 - s), close * .14 + L_ * .85), step_.x * .10, close * .05 + .03 * Math.sin(t * .57) * (1 - s) + L_ * .10 - .10 * sit * (1 - drop) + .03 * drop, -step_.x * .22 + drunk * .3); about(PV, P0, v3(step_.x * .7 + drunk * .6 + .10 * sit, -1.48 * sit - land * .3 - close * .05 + Math.max(0, L_) * .10, -.02 + .25 * sit + L_ * .45), -step_.x * .1, .02 * Math.sin(t * .31 + 2), step_.x * .16 + .16 * sit); put(1, C); put(0, PV);
    U.uBreath.value.set(br - Math.max(0, L_) * .10, inhale * mix(.3, 1, s), ease((s - .40) / .50), 0);
    m1.copy(PV); { m3.makeRotationFromEuler(E.set(.10 * Math.sin(t * .9) + .95 * (1 - sit) - .75 * sit, .16 * Math.sin(t * 1.3) * (1 - s), 0)); tmp.makeTranslation(0, 2.9, -4.75); m1.multiply(tmp).multiply(m3).multiply(tmp.makeTranslation(0, -2.9, 4.75)); put(23, m1); }
    PAWS.forEach((w, i) => { const L = R.legs[i], z = ease((s - w.at) / .20), f = ease((s - w.at - .12) / .34), go = w.off.map(a => ease((s - a) / .10)), hop = Math.sin(Math.PI * z) * .13 + go.reduce((v, k) => v + Math.sin(Math.PI * k) * .20, 0) + (step_.who === i ? lifted * (step_.fast ? .30 : .17) : 0), curl = step_.who === i ? lifted * .45 : Math.sin(Math.PI * z) * .5, gz = mix(w.up + step_.plant[i], w.down, z) + back - go.reduce((v, k) => v + k, 0) / go.length * BACK / SCALE; const hind = i > 1; a1.set(L.toe.x, hind ? .10 : .16, L.toe.z); m2.makeTranslation(mix(w.x, w.x2, z) - L.toe.x, hop, gz); m3.makeRotationFromEuler(E.set(curl - (hind ? 1.05 : .72) * f * w.flat, (i % 2 ? 1 : -1) * (.05 + .10 * z), 0)); feet[i].copy(m2).multiply(tmp.makeTranslation(a1.x, a1.y, a1.z)).multiply(m3).multiply(tmp.makeTranslation(-a1.x, -a1.y, -a1.z)); });
    PAWS.forEach((w, i) => leg(R.legs[i], i < 2 ? C : PV, feet[i]));
    HEADS.forEach((h, i) => { const q = st[i], z = ease((s - h.after) / .46), awake = 1 - z, ex = (eye.z - MIDZ) / SCALE, ey = (eye.y - floor) / SCALE, ez = (STAND - eye.x) / SCALE + back, dx = ex - h.up[0], dz = ez - h.up[2], d = Math.hypot(dx, dz);
      q.next -= dt; if (q.next < 0) { q.next = 1.1 + Math.random() * 3.0; const r = Math.random(), idle = there ? .30 : .7; q.dx = r < idle ? (Math.random() - .5) * 1.0 : (Math.random() - .5) * .20; q.dy = (Math.random() - .5) * .20; q.dr = (Math.random() - .5) * (r > .8 ? .42 : .14); q.ox = (Math.random() - .5) * .12; q.oy = (Math.random() - .6) * .30; q.oz = (Math.random() - .4) * .46; if (Math.random() < .5) q.flick = 1; }
      q.since += dt; q.growl = Math.max(0, q.growl - dt); q.sniff = Math.max(0, q.sniff - dt); q.flick = Math.max(0, q.flick - dt * 3.2); q.blink -= dt; if (q.blink < -.16) q.blink = 1.6 + Math.random() * 4.5;
      let snap = 0, wind = 0; for (const at of HITS[q.kind]) { const long = q.kind === 2, u = (q.since - at) / (long ? 1.5 : .40); if (u > 0 && u < 1) snap = Math.max(snap, long ? Math.min(1, u * 7) * Math.cos(Math.PI * .5 * u ** 2.2) : Math.min(1, u * 5) * (1 - ease((u - .35) / .65))); if (u > -.5 && u < 0) wind = Math.max(wind, 1 + u * 2); } q.bark = snap * awake; wind *= awake;
      const lunge = close * awake, toY = there ? cl(wrapA(Math.atan2(dx, dz)), -.60, .60) : 0, toP = cl(Math.atan2(h.up[1] - ey, d), -.1, .55), sn = q.sniff > 0 ? 1 : 0; q.yaw = toward(q.yaw, toY + q.dx, h.slow, dt); q.pitch = toward(q.pitch, toP * .85 - .02 + q.dy + sn * .14, h.slow, dt); q.roll = toward(q.roll, q.dr, h.slow * .7, dt); q.px = toward(q.px, q.ox, 1.5, dt); q.py = toward(q.py, q.oy, 1.3, dt); q.pz = toward(q.pz, q.oz + sn * .16, 1.4, dt); q.w = toward(q.w || 0, wind, 18, dt);
      const menace = there ? .50 + .50 * lunge : .15, grr = q.growl > 0 ? 1 : 0; q.snarl = toward(q.snarl, awake * Math.min(1.35, menace * .55 + q.bark * .55 + grr * (.62 + .10 * Math.sin(t * 57))) - z * 1.0, q.snarl < .8 && grr ? 5 : 11, dt); q.jaw = toward(q.jaw, awake * (.13 + .13 * menace + .74 * q.bark + .035 * breath - .07 * grr - q.w * .06) + z * (.015 + .03 * breath), q.bark > .1 ? 30 : 10, dt); q.ear = toward(q.ear, z * 2.3 + awake * (menace * .55 + q.bark * .5) - q.flick * .5 * Math.sin(q.flick * 19), 12, dt);
      const sag = ease((s - h.after + .06) / .2) * awake, twitch = z > .99 ? Math.max(0, Math.sin(t * .23 + i * 2.2) - .985) * 6 : 0, shake = grr * awake * Math.sin(t * 61 + i) * .006;
      const carry = (k) => (k === 0 ? step_.x * .55 + drunk * .8 : k === 1 ? -(1 - drop) * land * .6 - crouch * .7 * awake + inhale * .03 * awake + (Math.sin(t * (.8 + .13 * i) + i * 2) * .035) * awake : (close * .20 + L_ * .7) * awake), P = b1.set(mix(h.up[0] + q.px + carry(0), h.down[0], z), mix(h.up[1] + q.py + carry(1) - lunge * (i === 1 ? .26 : .12) + q.bark * .07 - q.w * .05 - sag * .45 + shake, h.down[1] + /* its chin lies on the floor, so breath lifts only the other two */ (i === 1 ? 0 : br * .58), z), mix(h.up[2] + q.pz + carry(2) + q.bark * .34 - q.w * .16, h.down[2], z));
      P.y += Math.sin(Math.PI * z) * (i === 1 ? .15 : .25) * (1 - sit); q3.setFromEuler(E.set(mix(q.pitch - q.bark * .20 + q.w * .12 + sag * .42 + sn * .04 * Math.sin(t * 21), h.lie[1], z), mix(q.yaw, h.lie[0], z), mix(q.roll + Math.sin(t * .37 + i * 2.1) * .04 + q.bark * .10 * Math.sin(t * 31 + i), h.lie[2], z))); const hq = q4[i].copy(q3), H = heads[i].compose(P, hq, R.big); const hx_ = P.x, hz_ = P.z; U.uH.value[i].multiplyMatrices(G, H); neck(i, H, hq, mix(-.55 * q.pitch - .25 * sag, h.nape, z));
      /* the rope of drool is late for whatever the mouth does */ const ax = (hx_ - (q.lx || hx_)) / Math.max(dt, .004), az = (hz_ - (q.lz || hz_)) / Math.max(dt, .004); q.lx = hx_; q.lz = hz_; q.vx += (-q.sx * 34 - q.vx * 2.2 - cl(ax, -3, 3) * 9) * dt; q.vz += (-q.sz * 34 - q.vz * 2.2 - cl(az, -3, 3) * 9) * dt; q.sx = cl(q.sx + q.vx * dt, -1.6, 1.6); q.sz = cl(q.sz + q.vz * dt, -1.6, 1.6);
      U.uDoze.value.setComponent(i, ease((s - h.after - .10) / .34)); U.uMood.value[i].set(q.jaw - s_gape, q.snarl, awake * menace, q.ear);
      /* eyes go before the head does: heavy, a last look, shut */ const wink = q.blink < 0 && z < .5 ? 0 : 1, heavy = ease((s - h.after + .14) / .34), wild = .98 + .22 * menace + q.bark * .15; q.lid = toward(q.lid, heavy > .97 ? 0 : wild * wink * (1 - .80 * heavy + .22 * Math.sin(t * 3.1 + i) * heavy * (1 - heavy)), wink ? 10 : 34, dt); const roll = Math.max(0, Math.sin(t * .47 + i * 2.4) - .90) * 5; q.gx = toward(q.gx, cl(toY - q.yaw + roll * (i % 2 ? .5 : -.5), -.55, .55), 11, dt); q.gy = toward(q.gy, cl(q.pitch - toP + .05 + roll * .35 + heavy * .4, -.4, .45), 11, dt);
      U.uLids.value[i].set(q.sx, q.sz, q.lid, sn * Math.sin(t * 27) + .35 * Math.sin(t * 19) * Math.max(0, Math.sin(t * 1.3 + i * 2))); U.uLook.value[i].set(q.gx, q.gy, cl(q.lid), there ? .25 : .8);
      q.puff = (q.puff ?? 1) + dt * .55; /* the sleeping muzzle is shorter */ c1.set(0, -.10, mix(.93, .66, z)).applyMatrix4(U.uH.value[i]); noses.value[i].set(c1.x, c1.y, c1.z, z > .95 ? q.puff : 1); spots.value[4 + i].set(c1.x + (i === 1 ? .37 : .16), c1.z - (i === 1 ? .12 : 0) * z, i === 1 ? .56 : .85, (i === 1 ? .97 : .75) * z); });
    feet.forEach((f, i) => { a1.set(R.legs[i].toe.x, 0, R.legs[i].toe.z - .15).applyMatrix4(f); const up = Math.max(0, a1.y); a1.applyMatrix4(G); spots.value[i].set(a1.x - .20 * U.uBreath.value.z, a1.z, .55, .82 * (1 - Math.min(1, up * 3))); }); const bx = STAND + back * SCALE; /* the eye grows used to the dark while the visitor waits for it to sleep */ to.value.forEach((l, i) => { l.w = (torches[i]?.[3] || 0) * mix(1, 3.1, ease(s)); }); spots.value[7].set(bx + 1.2, MIDZ, 2.2, .55 + .4 * drop); spots.value[8].set(bx + 4.0, MIDZ, 2.2, .6 + .3 * sit); spots.value[9].set(bx - .1, MIDZ, 1.4, .35 + .35 * drop); return { breath, st, mind }; };
  const s_gape = .50, q4 = [Q(), Q(), Q()], heads = M4(3), C0 = v3(0, 2.6, -1.5), P0 = v3(0, 2.6, -4.0), S3 = v3(SCALE, SCALE, SCALE);
  return { step, done, roar: () => { if (mind.t - mind.roared > 1.6) roar(); }, movers, ready: () => !!R, dispose: () => { gone = true; made.forEach(m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); } }; }

// All the builder has to make is one speck, so that the dog is lit by the light baked for this corridor.
export const beastSeed = (Mesh) => { const g = new Mesh(); g.quad([0, 0, 0], [.001, 0, 0], [.001, .001, 0], [0, .001, 0], 0, [0, 0, 0], [0, 0, 1], 1, [0, 0, 1, 1]); return { zBeast: g.done() }; };
