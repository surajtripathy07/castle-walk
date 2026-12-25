// Three stones for the Chamber of Secrets, as lines for the castle's one shader: 29 carved scales, 30 stone a thousand years wet, 31 the Chamber's own floor; inside the bathroom above, 29 reads as old glazed china (32) and 30 as a looking-glass losing its silver (33).
// The floor finds the pillars and the statue by arithmetic (ray against upright cylinders), so its water shows them without drawing the room twice.
export const ZC_FN = `
#if defined(ZCBATH)||defined(ZCDEEP)
const vec3 ZCO=vec3(-90.,-95.,-6.); 
float zcH(vec2 c){ return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453); }
vec3 zcBump(vec3 N,float h,float amp){ vec3 X=dFdx(vP),Y=dFdy(vP); vec3 a=cross(Y,N),b=cross(N,X); float d=dot(X,a); vec3 gr=sign(d)*(dFdx(h)*a+dFdy(h)*b); return normalize(max(abs(d),1e-9)*N-gr*amp); }
float zcT(vec3 p){ return (n2(p.xy)+n2(p.yz+7.3)+n2(p.zx+3.1))*.3333; }
// The chip blends the noise picture in 256 steps, which up close shows as a weave in the relief: here the blending is done in full.
float zcE(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*f*(f*(f*6.-15.)+10.); ivec2 a=ivec2(i)&255, b=(a+1)&255; return mix(mix(texelFetch(uNoise,a,0).r,texelFetch(uNoise,ivec2(b.x,a.y),0).r,f.x),mix(texelFetch(uNoise,ivec2(a.x,b.y),0).r,texelFetch(uNoise,b,0).r,f.x),f.y); }
float zcET(vec3 p){ return (zcE(p.xy)+zcE(p.yz+7.3)+zcE(p.zx+3.1))*.3333; }
float by_(vec3 p,float d){ return d<6.?zcET(p):zcT(p); }
// one layer of small stones, each keeping to its own square: height, and which stone
vec2 zcPeb(vec2 c){ vec2 g=floor(c), f=c-g; float k=zcH(g), r=.16+.30*zcH(g+5.); vec2 o=f-.5-(vec2(zcH(g+1.),zcH(g+2.))-.5)*(.9-2.*r); float w=1.+.5*(zcH(g+8.)-.5), d=length(o*vec2(w,1./w))/r; return vec2(k>.35?sqrt(max(0.,1.-d*d))*r:0.,k); }
// where the green light behind the pillars is cut off by them: long shadows lying across the nave
float zcShade(vec2 p){ float lit=0.,all=.02; float k0=floor((-94.-p.y)/10.2); for(int s=0;s<2;s++){ float px=s==0?33.5:48.5, lx=s==0?29.9:52.1; for(int j=-1;j<3;j++){ float k=k0+float(j); if(k<-1.||k>7.) continue; vec2 L=vec2(lx,-99.1-10.2*k), v=p-L; float d2=dot(v,v), w=1./(6.+d2), sh=1.; vec2 u=v/sqrt(d2+.01); for(int e=0;e<2;e++){ vec2 q=vec2(px,L.y+(e==0?5.1:-5.1))-L; if(k<0.&&e==0) continue; float t=dot(q,u), a=abs(q.x*u.y-q.y*u.x); if(t>0.&&t*t<d2) sh*=smoothstep(.85,1.35+.055*(sqrt(d2)-t),a); } lit+=w*sh; all+=w; } } return lit/all; }
vec3 zcRoom(vec3 ro,vec3 r,out float glow){ vec3 p=ro-ZCO; float best=1e4; vec2 d=r.xz; float A=dot(d,d)+1e-5; int hit=0;
 for(int s=0;s<2;s++){ float px=s==0?33.5:48.5, tx=(px-p.x)/(abs(d.x)<1e-4?1e-4:d.x), zc=p.z+d.y*max(tx,0.); if(abs(d.x)<.04) zc=p.z+d.y*4.; float k0=(-94.-zc)/10.2; for(int j=0;j<3;j++){ float k=clamp(floor(k0+.5)+float(j-1),0.,7.); vec2 o=p.xz-vec2(px,-94.-10.2*k); float B=dot(o,d), y0=p.y, R=1.12, C=dot(o,o)-R*R, D=B*B-A*C; if(D>0.){ float t=(-B-sqrt(D))/A; float y=y0+r.y*t; if(t>0.&&y>4.5&&y<17.){ R=1.12+.42*smoothstep(-.1,.7,sin(y*1.6+atan(o.y+d.y*t,o.x+d.x*t)*(s==0?1.:-1.)+k*1.1)); C=dot(o,o)-R*R; D=B*B-A*C; if(D>0.) t=(-B-sqrt(D))/A; } if(t>0.&&t<best){ best=t; hit=1; } } } }
 if(r.z<-.01){ float t=(-181.2-p.z)/r.z; vec3 q=p+r*t; float w=mix(4.9,2.7,smoothstep(0.,14.,q.y)); if(q.y>16.5) w=mix(3.3,1.5,smoothstep(16.5,18.5,q.y)); if(t>0.&&t<best&&abs(q.x-41.)<w&&q.y<23.2){ best=t; hit=2; } }
 vec3 lo=vec3(28.6,0.,-187.4),hi=vec3(53.4,23.6,-84.6), f=mix(lo-p,hi-p,step(0.,r))/(r+sign(r)*1e-4); float w=min(f.x,min(f.z,f.y)); if(w<best){ best=w; hit=f.y<=min(f.x,f.z)?3:0; }
 vec3 h=ro+r*(best-.4), u=(h-uLo)/uSz; vec4 a=texture(uA,u); float g=min(1.4,length(a.xyz)+a.w); glow=g; vec3 q=h-ZCO; float st=.55+.9*n2(vec2((q.x+q.z)*1.1,q.y*.5)); return uFire*g*g/(.5+g+.5*g*g)*(hit==3?.05:hit==1?.20:hit==2?.42:.16)*st; }
#if ZCDEEP==1
#ifndef REAL
uniform highp sampler2DArray uScan;
#endif
// Scanned rock laid on from three sides by where it is in the world, so that no wall can stretch it. Colour, height, and the tilt it gives the surface.
vec2 zcTri(vec3 p,vec3 w,vec3 dX,vec3 dY,float s,vec3 o,out vec3 tilt){ vec3 q=p*s+o; dX*=s; dY*=s; tilt=vec3(0.); vec2 c=vec2(0.); vec4 t;
 if(w.x>.0){ t=textureGrad(uScan,vec3(q.zy,0.),dX.zy,dY.zy); c+=t.ab*w.x; tilt+=vec3(0.,t.g-.5,t.r-.5)*w.x; } if(w.y>.0){ t=textureGrad(uScan,vec3(q.xz,0.),dX.xz,dY.xz); c+=t.ab*w.y; tilt+=vec3(t.r-.5,0.,t.g-.5)*w.y; } if(w.z>.0){ t=textureGrad(uScan,vec3(q.xy,0.),dX.xy,dY.xy); c+=t.ab*w.z; tilt+=vec3(t.r-.5,t.g-.5,0.)*w.z; } return c; }
#endif
// Myrtle's bathroom as a ray finds it: tiles to the shoulder, stone above, the row of stalls, windows, and every candle where it stands
const vec3 ZBL=vec3(-83.3,12.24,-27.3), ZBH=vec3(-70.7,16.64,-16.2); const vec4 ZBF[8]=vec4[8](vec4(-74.4,12.34,-24.75,1.),vec4(-71.,12.34,-21.4,1.),vec4(-79.,12.34,-24.85,1.),vec4(-71.1,12.34,-21.6,1.),vec4(-79.8,14.95,-16.45,3.),vec4(-83.2,13.17,-23.2,1.),vec4(-83.2,13.17,-20.96,1.),vec4(-83.2,13.17,-18.72,1.));
vec3 zbRoom(vec3 p,vec3 r){ p=clamp(p,ZBL+.02,ZBH-.02); vec3 f=mix(ZBL-p,ZBH-p,step(0.,r))/(r+sign(r)*1e-4); float w=min(f.x,min(f.y,f.z)); vec3 h=p+r*w; float t=(-25.3-p.z)/(r.z-1e-4), a, y; bool stall=r.z<0.&&t>0.&&t<w&&(p.y+r.y*t)<14.45; if(stall){ w=t; h=p+r*w; } y=h.y-12.24; vec3 q=(h+(vec3(-77.,14.2,-21.)-h)*.06-uLo)/uSz; vec4 L=texture(uA,q); float g=length(L.xyz)+L.w, n=n2(vec2(h.x+h.z,h.y)*2.3); vec3 k; vec2 s=vec2(f.x<f.z?h.z:h.x,y);
 if(stall){ float d=fract((h.x+83.3)/1.8), b=fract((h.x+83.3)*2.2); k=vec3(.055,.082,.07)*(.6+.8*n)*smoothstep(.0,.05,min(b,1.-b))*(y<.17||abs(d-.5)>.47?.15:1.); }
 else if(f.y<=min(f.x,f.z)) k=r.y>0.?vec3(.10,.10,.085)*(.4+1.2*n):vec3(.10,.11,.095)*(.4+1.2*n);
 else { bool z0=f.z<f.x&&r.z<0.; if(y<1.9&&!z0){ vec2 e=abs(fract(s/.2+vec2(0.,.5))-.5); k=vec3(.33,.38,.32)*(.55+.45*smoothstep(.5,.44,max(e.x,e.y)))*(.75+.4*n); if(f.z<f.x&&abs(h.x+77.)<.75) k=vec3(.05,.04,.03); } else { vec2 e=vec2(s.x*.9+.5*floor(s.y/.45),s.y/.45); k=vec3(.17,.17,.145)*(.5+.6*zcH(floor(e)))*(.6+.8*n); }
  vec2 wq=z0?vec2(h.x+76.9+3.1*(h.x<-78.45?1.:h.x>-75.35?-1.:0.),y-2.45):vec2(h.z+(h.z<-21.5?23.5:19.5),y-1.7), wh=z0?vec2(.5,1.5):vec2(.55,2.); if((z0||(f.x<f.z&&r.x>0.))&&wq.y>0.&&abs(wq.x)<wh.x*sqrt(clamp((wh.y-wq.y)/.62,0.,1.))){ vec2 e=abs(fract(vec2(wq.x+wq.y*.7,wq.x-wq.y*.7)*3.2)-.5); return SKYC*(.30-.18*uNightK)*smoothstep(.49,.44,max(e.x,e.y)); } }
 vec3 c=uFire*k*1.25*g*g/(.45+g+.6*g*g)+SKYC*texture(uB,q).z*k*.35; for(int i=0;i<8;i++){ vec3 d=ZBF[i].xyz-p; float l=length(d), u=dot(d/l,r); if(l<w+.6&&u>.9){ float o=l*l*(1.-u*u); c+=vec3(1.,.62,.24)*(1.6*exp(-o*260./ZBF[i].w)+.10*exp(-o*9.)); } } return c; }
#endif
`;
// after the shader has its light but before it spends it
export const ZC_SKIN = `
#if defined(ZCBATH)||defined(ZCDEEP)
#ifdef ZCBATH
 bool zbIn=vP.x>-83.45&&vP.x<-70.6&&vP.z>-27.4&&vP.z<-16.1&&vP.y>10.&&vP.y<16.7, zbFlag=zbIn&&vP.y>12.&&vM==1&&Ng.y>.5; int zM=zbIn&&vM>28&&vM<31?vM+3:vM;
#else
 const bool zbIn=false, zbFlag=false; int zM=vM;
#endif
#if ZCDEEP==2
#ifdef ZCLIVE
#define ZCBOSS true
#else
#define ZCBOSS false
#endif
 const bool zcDeep=true, zcCave=false, zcRaw=false, zcMud=false; bool zcWall=vM==0;
 { /* up here the dark leaves a tenth of the light: working it out in full was half the price of the picture */ float h=vP.y+95.; if(h>14.5&&!(vM==30&&vP.z<-184.)&&!(vM==29&&vC.g>.58)){ vec4 A=texture(uA,(vP+Ng*.22-uLo)/uSz); float g=length(A.xyz), d=g+A.w; d=d/(d+uWear.x); float s=dot(N,normalize(vec3(sign(vP.x+49.)*.70,-.12,.55)))*.5+.5; vec3 c=vC.rgb*vC.rgb*.62*(.45+1.1*n2(vec2((vP.x+vP.z)*1.3,vP.y*.5)))*(uFire*(A.w*.62+g*(.08+1.24*max(0.,dot(N,A.xyz/(g+1e-4)))))*d+vec3(.060,.069,.095))*vC.a*vec3(.98,1.30,1.16)*(.22+2.3*s*s)*mix(1.,.10,smoothstep(7.,17.,h)); o=vec4(tone(mix(c,uFire*(.005+.056*exp(-h/4.6)*smoothstep(4.,50.,dist)),1.-exp(-dist*.013))*1.15),1.); return; } }
#elif defined(ZCSKIN)
#define ZCBOSS false
 const bool zcDeep=false, zcWall=false, zcCave=true, zcRaw=false, zcMud=false;
#elif ZCDEEP==1
#ifdef ZCPARTED
#define ZCBOSS true
#else
#define ZCBOSS false
#endif
 bool zcDeep=vP.z<-90.4&&vP.z>-196.&&vP.y<-60.&&vP.y>-96., zcWall=zcDeep&&vM==0, zcCave=!zcDeep&&vP.y<-80.&&vP.z>-90.5&&vP.x>-97.&&vP.x<-41., zcRaw=zcCave&&vM==0&&vP.z<-6., zcMud=zcCave&&vM==1&&Ng.y>.5;
#else
#define ZCBOSS false
 const bool zcDeep=false, zcWall=false, zcCave=false, zcRaw=false, zcMud=false;
#endif
 float zbPool=0., zcWet=0.; bool zcGem=zM==30&&vC.g>.93&&vC.r<.3; vec3 zq=vM>28&&vM<31&&vU.y>30.?(zM==30?vec3(vU.x,vU.y-100.,Ng.z*.2):vec3(vU*.27,0.)):vP; /* a piece that moves carries its stains with it, by its own uv */
#ifdef ZCTRAIL
#define ZCTRACK true
#else
#define ZCTRACK false
#endif
#ifdef ZCLIVE
 bool zcLive=zcDeep&&zM==29&&vC.g>.58;
#else
 const bool zcLive=false;
#endif
 if(ZCBOSS&&zM==29&&vC.g>.555){ /* the beast itself, and the two on the wall: each scale a smooth boss, its slope worked out and not read off its neighbours, or the seams spark as it slides */ vec2 q=vU*4., w=fwidth(q), uX=dFdx(q), uY=dFdy(q); vec3 pX=dFdx(vP), pY=dFdy(vP); float det=uX.x*uY.y-uX.y*uY.x, sg=sign(det); vec3 T=normalize((pX*uY.y-pY*uX.y)*sg+1e-7), B=normalize((pY*uX.x-pX*uY.x)*sg+1e-7); float fa=1.-smoothstep(.30,.90,max(w.x,w.y)); vec2 r=vec2(q.x+q.y,q.x-q.y), f=fract(r); float cx=f.x+f.y-1., cy=f.x-f.y, e=min(min(f.x,1.-f.x),min(f.y,1.-f.y)), id=zcH(floor(r)), band=n2(vec2(q.x*.11,q.y*.16)), gr=smoothstep(.0,.13,e); alb=mix(vec3(.030,.085,.030),vec3(.13,.21,.060),smoothstep(.35,.7,band))*(.70+.6*id*fa)*mix(1.,mix(.28,1.,gr)*(.85+.3*cy),fa); if(!zcLive) alb=mix(vec3(.105,.165,.120),vec3(.200,.285,.215),n2(zq.xy*1.9))*(.80+.4*id*fa)*mix(1.,mix(.30,1.,gr)*(.88+.24*cy),fa)*mix(.75,1.,smoothstep(.2,.6,n2(zq.yx*.8+7.))); N=normalize(Ng+(T*cx*.42+B*(cy*.30+.05))*fa*gr); gloss=zcLive?1.1:.55; ao=vC.a; }
 else if(zM==29){ vec2 q=vU*4., w=fwidth(q); float fa=1.-smoothstep(.30,.85,max(w.x,w.y)); vec2 r=vec2(q.x+q.y,q.x-q.y), c=floor(r), f=fract(r); float a=f.x,b=1.-f.y, e=min(min(a,1.-a),min(b,1.-b)), id=zcH(c), gr=smoothstep(.0,.15,e), old=zcT(zq*1.7), h=(a+b)*.30*gr+.42*sqrt(min(1.,e*3.2))+.14*smoothstep(.10,.0,abs(a-b))*gr; h*=smoothstep(.16,.42,old); 
  float rough=dist>22.?.5:mix(.5,zcT(zq*19.),1.-smoothstep(6.,22.,dist)); alb=vC.rgb*vC.rgb*(.50+.95*old)*mix(1.,.72+.55*id,fa)*mix(1.,mix(.20,1.,gr)*(.72+.42*(a+b)*.5),fa)*(.75+.5*rough); alb=mix(alb,alb*vec3(.55,.85,.50),smoothstep(.45,.75,zcT(zq*.9+4.))*.7); N=zcBump(Ng,h*.05*fa+rough*.006*(1.-smoothstep(6.,22.,dist)),1.); gloss=.85*mix(.5,1.,gr); ao=vC.a; }
 /* the noise keeps to the axes, and on a wall that does too its squares show: turned, they do not */ vec3 zr=zcCave?mat3(.80,.36,-.48,-.60,.48,-.64,0.,.8,.6)*zq:zq;
 bool zcRock=false, zcPipe=false; float zcJ=0., zcGlaze=0.;
#if ZCDEEP==1
 zcRock=zcCave&&(zcRaw||zM==30&&vC.g>=vC.r&&vU.y<30.); zcPipe=!zcDeep&&vM==25&&vP.z>-7.8;
 if(zcRock){ vec3 w=max(pow(abs(Ng),vec3(4.))-.035,0.); w/=w.x+w.y+w.z; vec3 dX=dFdx(vP),dY=dFdy(vP), n1,n2_,n3=vec3(0.); vec2 a=zcTri(vP,w,dX,dY,.29,vec3(.37,.11,.63),n1), b=zcTri(vP,w,dX,dY,.97,vec3(.71,.29,.05),n2_), d=vec2(.5); float near=1.-smoothstep(3.5,8.,dist); if(near>0.) d=mix(d,zcTri(vP,w,dX,dY,3.7,vec3(.13,.57,.31),n3),near);
  float big=zcT(vP*.31+2.), blot=zcT(vP*1.15+6.), run=n2(vec2((vP.x+vP.z*.8)*1.6+a.y*.5,vP.y*.16)), up=clamp(Ng.y,0.,1.), rough=a.y*.45+b.y*.35+d.y*.20, wet=smoothstep(.50,.72,run*.75+big*.35-.12*rough), low=smoothstep(.62,.04,vP.y+95.+.30*(blot-.5)-.35*(rough-.5)), crack=smoothstep(.44,.20,rough);
  float k=vC.g*vC.g*3.0; alb=k*mix(vec3(.108,.112,.106),vec3(.135,.124,.104),smoothstep(.42,.62,blot))*(.30+1.5*a.x*a.x+.55*b.x)*(.62+.76*d.x)*(.62+.9*big); alb*=mix(1.,.40,wet)*(1.-.62*crack); alb=mix(alb,alb*vec3(.62,.92,.50),smoothstep(.50,.66,big*.6+(1.-rough)*.3+.2*up)*.55); alb=mix(alb,vec3(.040,.034,.024)*(.6+.8*b.x),low*.85);
  N=normalize(Ng+(n1*1.25+n2_*1.05+n3*.85*near)*(1.-.25*wet)); ao=vC.a*(.45+.55*smoothstep(.22,.55,rough)); gloss=mix(.42,1.05,max(wet,low*.7)); }
 if(zcPipe){ vec2 q=vU, uX=dFdx(q), uY=dFdy(q); vec3 T=normalize(dFdx(vP)*uY.y-dFdy(vP)*uX.y+1e-7), B=normalize(cross(Ng,T)); vec4 a=textureGrad(uScan,vec3(q*vec2(.9,.42),0.),uX*vec2(.9,.42),uY*vec2(.9,.42)), b=textureGrad(uScan,vec3(q*vec2(2.9,1.3)+.4,0.),uX*vec2(2.9,1.3),uY*vec2(2.9,1.3)); float st=n2(vec2(q.x*7.,q.y*.30)), fine=n2(vec2(q.x*26.,q.y*.9+3.)), j=abs(fract(q.y/3.3+.5)-.5)*3.3, blot=n2(q*vec2(1.7,.8)+5.);
  zcJ=exp(-j*2.2)*(.35+1.1*n2(vec2(q.x*5.,1.+floor(q.y/3.3+.5)*3.7))); float slime=smoothstep(.40,.70,st*.42+blot*.58+.16*Ng.y); alb=mix(vec3(.066,.070,.060),vec3(.105,.062,.036),clamp(zcJ+.7*smoothstep(.56,.74,blot),0.,1.))*(.35+1.3*a.a)*(.5+b.a); alb=mix(alb,mix(vec3(.022,.034,.016),vec3(.036,.046,.018),blot)*(.35+1.5*st*st)*(.5+b.a),slime*.80); alb*=.55+.9*n2(q*vec2(.8,.27)+9.); alb*=mix(.25,1.,smoothstep(.0,.13,j)); N=normalize(Ng+(T*(a.r-.5+.8*(b.r-.5))+B*(a.g-.5+.8*(b.g-.5)))*mix(1.1,.35,slime)+T*(fine-.5)*.35*slime); { float dr=n2(vec2(q.x*70.,q.y*20.)), th=n2(vec2(q.x*15.,q.y*.55+7.)); zcGlaze=mix(.30,1.,slime)*(.10+2.2*pow(fine*th*1.55,3.)+.8*smoothstep(.76,.92,dr)*(1.-smoothstep(1.,3.,dist))); } gloss=mix(.5,1.2,slime); ao=vC.a*mix(.5,1.,smoothstep(.0,.2,j)); }
#endif
 if((zM==30||zcWall)&&!zcRock){ float near=1.-smoothstep(8.,22.,dist), soft=1.-smoothstep(14.,28.,dist); bool by=dist<7., far=dist>28.||(zcDeep&&vP.y>-79.); /* past here the dark hides what the noise would add, and on a phone it is most of the picture */ float big=zcT(zr*.23+2.), mid=by?zcET(zr*1.35):zcT(zr*1.35), fine=far?.5:mix(.5,by?zcET(zr*8.):zcT(zr*8.),soft), grit=dist<4.?zcET(zr*31.):!far&&near>.02?mix(.5,zcT(zr*31.),near):.5; float up=clamp(Ng.y,0.,1.), run=n2(vec2((zq.x+zq.z*.7)*1.9+mid*.8,zq.y*.13)), lime=smoothstep(.60,.80,run)*(1.-up), slime=smoothstep(.40,.62,big*.6+run*.4+.18*up), crack=0.; if(!zcCave&&!far&&near>.02){ float wide=smoothstep(.56,.72,zcT(zq*.47+5.)); if(wide>0.) crack=smoothstep(.005*wide,-.0005,abs((by?zcET(zq*.62+11.):zcT(zq*.62+11.))+.012*(fine-.5)-.5))*near; }
  vec3 base=vC.rgb*vC.rgb*.82; alb=base*(.55+.9*mid*(.6+.8*fine))*(.80+.4*grit); alb=mix(alb,base*vec3(.34,.50,.30),slime*.62); alb=mix(alb,base*vec3(1.35,1.40,1.28),lime*.5); alb*=1.-.55*crack; float h=mid*.12+fine*(zcCave?.022:.030)+grit*(zcCave?.004:.007)*near-crack*.05; N=far?Ng:zcBump(Ng,h*soft,1.); ao=vC.a; ao*=.72+.28*smoothstep(.25,.6,fine+mid-.35); gloss=(.30+.55*slime)*(zcDeep&&vP.z<-184.?.55:1.);
  if(zcWall){ vec2 q=vec2(dot(vP,abs(Ng.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.)),vP.y+95.); float row=floor(q.y/1.18); q=vec2(q.x/2.3+.5*mod(row,2.)+.2*zcH(vec2(row,1.)),q.y/1.18); vec2 f=fract(q), e=min(f,1.-f)*vec2(2.3,1.18); float pw=max(fwidth(vP.y),.004)+.004, j=smoothstep(.008,.035+pw,min(e.x,e.y)+.016*(fine-.5)), k=zcH(vec2(floor(q.x),row)); alb*=(.62+.62*k)*mix(1.,mix(.25,1.,j),1.-smoothstep(.05,.4,pw)); N=normalize(N+(vec3(zcH(vec2(row,q.x-f.x)+4.)-.5,k-.5,0.))*.10); } }

 bool zcShed=false; float zcThin=0., zcPale=0.;
#ifdef ZCSKIN
 zcShed=zcCave&&vM==7;
 if(zcShed){ /* a cast skin: scale upon scale, each lying over the next one back; all of it is thin, the free edges thinnest */
  vec2 q=vU*vec2(1.,2.), uX=dFdx(q), uY=dFdy(q); vec3 pX=dFdx(vP), pY=dFdy(vP); float det=uX.x*uY.y-uX.y*uY.x; vec3 T=normalize((pX*uY.y-pY*uX.y)*sign(det)+1e-7), B=normalize((pY*uX.x-pX*uY.x)*sign(det)+1e-7);
  float torn=vC.g+(n2(q*vec2(.55,.42))-.5)*.16+(n2(q*vec2(1.9,1.5))-.5)*.07; if(torn<.5) discard; float rim=smoothstep(.565,.51,torn);
  bool inside=dot(Ng,Vv)<0.; if(inside) Ng=-Ng; vec2 w=fwidth(q); float fa=1.-smoothstep(.30,.85,max(w.x,w.y)), belly=smoothstep(.735,.765,vC.r), e=1., t0=0., x0=0., cut=1.; vec2 id=vec2(0.);
  if(belly>.5){ /* the broad plates of the underside */ float f=fract(q.y*.62), c=floor(q.y*.62); e=f*1.1; t0=1.-f; id=vec2(c,3.); x0=0.; cut=smoothstep(-.35,.10,1.-f)*smoothstep(.0,.035,1.-f); e=min(e,(vC.r-.735)*22.); }
  else { float top=ceil(q.y); for(int k=2;k>=0;k--){ float j=top+float(k), t=(j-q.y)/2.25; if(t>=1.) continue; float o=.5*mod(j,2.), c=floor(q.x-o+.5), x=q.x-o-c, hw=.56*sqrt(max(0.,1.-pow(t,2.6)))*(.80+.20*smoothstep(0.,.35,t)); float d=hw-abs(x); if(d>0.||k==0){ e=max(d,0.)*1.5; t0=t; x0=x; id=vec2(c,j); break; } cut*=smoothstep(-.03,.20,-d); } }
  float h1_=zcH(id), h2_=zcH(id+17.), edge=smoothstep(.34,.05,e)*(belly>.5?.8:smoothstep(.25,.75,t0))*fa, wear=vC.b, big=zcT(vP*1.3+3.), mot=zcT(vP*4.1), fib=n2(vec2(q.x*9.+h1_*40.,q.y*1.4)), wr=n2(vec2(q.x*.55+q.y*.18,q.y*1.9)), wr2=n2(vec2(q.x*.9-q.y*.5,q.y*3.3+9.)), near=1.-smoothstep(2.5,7.,dist);
  zcPale=clamp(max(belly*.80,wear*.95+.9*(big-.5)+.35*edge)+rim*.8+(inside?.45:0.),0.,1.); zcThin=clamp(.10+.80*edge+.45*rim+.30*zcPale+.16*(h1_-.5)+.25*(mot-.5),0.,1.)*mix(1.,.55,1.-cut);
  vec3 thick=mix(vec3(.018,.085,.012),vec3(.050,.175,.022),h1_*.6+.4*mot), thinc=mix(vec3(.15,.33,.045),vec3(.44,.47,.21),zcPale); alb=.92*mix(thick,thinc,zcThin)*(.72+.5*fib*near+.25*(1.-near))*mix(1.,mix(.30,1.,cut),fa)*(.70+.6*big); alb=mix(alb,vec3(.10,.085,.045),smoothstep(.62,.82,mot*.5+big*.5)*.45); alb=mix(alb,mix(vec3(.055,.10,.030),vec3(.33,.31,.15),zcThin)*(.55+.75*fib),.58*smoothstep(.42,.68,big+.30*(mot-.5)+.25*(wr2-.5)+.18*wear));
  vec3 n=Ng; if(!inside) n+=(T*(x0*1.05+(h2_-.5)*.16)+B*((belly>.5?-.16:-.24)+.42*smoothstep(.62,1.,t0)))*fa; else n+=(T*x0*.4)*fa; n+=(B*(wr-.5)*1.15+T*(wr2-.5)*.75)*(.55+.45*near); n+=(T*(fib-.5)*.22)*near; N=normalize(n); ao=vC.a*mix(1.,mix(.42,1.,cut),fa)*(inside?.62:1.)*(.55+.45*smoothstep(.25,.6,wr)); gloss=mix(.95,.40,zcPale)*(inside?.5:1.); }
#endif
 if(zcMud){ K=3; /* or the castle's own flagstones would shine through the mud */ vec2 c=vP.xz; bool by=dist<7.; float near=1.-smoothstep(5.,18.,dist), a=zcE(c*.55+4.), b=by?zcE(c*2.3):n2(c*2.3), d=by?zcE(c*8.7):n2(c*8.7), e=n2(c*29.), low=a*.55+b*.35+d*.10; vec2 s1=zcPeb(c*5.3), s2=zcPeb(c*mat2(8.8,5.1,-5.1,8.8)+3.); float s0=max(s1.x/5.3,s2.x/10.2), sit=smoothstep(.34,.52,b*.6+d*.4), peb=step(.004,s0*sit); zcWet=smoothstep(.41,.34,low)*(1.-peb*.8);
  float h=a*.10+b*.055+d*.014+(s0*.8*near+e*.0025*near)*sit; float id=s1.x/5.3>s2.x/10.2?s1.y:s2.y; alb=vC.rgb*vC.rgb*vec3(1.05,.92,.72)*(.40+.8*b*d+.45*e*d); alb=mix(alb,vC.rgb*vC.rgb*(.45+1.1*id)*(.7+.6*e),peb*near); alb*=mix(1.,.40,smoothstep(.52,.36,low)); N=mix(zcBump(Ng,h,1.),normalize(Ng+vec3(n2(c*3.+uTime*.05)-.5,0.,n2(c*3.+9.)-.5)*.05),zcWet); gloss=mix(.30+.5*smoothstep(.60,.40,low),1.1,zcWet); ao=vC.a; }
 float zcPool=0.; if(zM==31){ vec2 c=vP.xz-ZCO.xz, s=vec2(2.9,2.35); float row=floor(c.y/s.y); vec2 q=vec2(c.x/s.x+.5*mod(row,2.)+.13*zcH(vec2(row,3.)),c.y/s.y), id=vec2(floor(q.x),row), f=fract(q), e=min(f,1.-f)*s, w=fwidth(c); float px=max(w.x,w.y), far_=smoothstep(.05,.5,px), j=mix(smoothstep(.006,.030+px,min(e.x,e.y)),.94,far_), k=zcH(id), big=n2(c*.21+3.), mid=n2(c*.83), fine=n2(c*7.), tilt=(k-.5); 
  float lie=big*.62+mid*.30+(fine-.5)*.05+tilt*.05+(1.-j)*.12+.10*smoothstep(6.,.0,abs(c.x-41.)); zcPool=smoothstep(.50,.575,lie)*(1.-.5*smoothstep(-171.,-178.,c.y)); vec3 base=vC.rgb*vC.rgb*2.4; alb=base*(.55+.75*k)*(.45+1.1*mid*fine+.5*n2(c*19.)*n2(c*3.1))*mix(.22,1.,j); float damp=smoothstep(.34,.50,lie); if(ZCTRACK&&vU.y>1.){ /* where the great body went: the same floor, only wet, so its edge needs no line */ float s0=vU.y-2., x0=abs(vU.x), drag=n2(vec2(vU.x*11.,s0*.55)), ed=x0+(n2(c*.7+31.)-.5)*.50+(n2(c*2.3+7.)-.5)*.16+(fine-.5)*.20+(n2(c*19.)-.5)*.12, on_=smoothstep(1.,.86,x0)*smoothstep(0.,1.4,s0)*smoothstep(23.5,18.5,s0+3.*mid); damp=max(damp,on_*smoothstep(.98,.70,ed)); zcPool=max(zcPool,on_*smoothstep(.92,.50,ed)*mix(.50,1.,smoothstep(.25,.6,drag))); } alb*=mix(1.,.42,damp); float h=fine*.010+n2(c*23.)*.004-(1.-j)*.03; N=mix(zcBump(Ng,h*(1.-far_)*(1.-damp*.7),1.),Ng,zcPool); N=normalize(N+vec3(zcH(id+7.)-.5,0.,k-.5)*.03*(1.-zcPool)); ao=vC.a*mix(.16,1.,zcShade(c)); gloss=mix(.35,1.1,damp); }
 if(zM==32){ vec2 q=vU; float cz=zcE(q*7.)*.6+zcE(q*17.)*.4, fine=1.-smoothstep(1.5,5.,dist), run=n2(vec2(q.x*7.,q.y*.9)), low=n2(q*1.3+5.); alb=vC.rgb*vC.rgb*(.86+.2*low); alb*=1.-.15*fine*smoothstep(.010,.0,abs(cz-.5)); alb=mix(alb,alb*vec3(.52,.42,.27),smoothstep(.48,.78,run*.7+low*.4)*.8); alb*=mix(vec3(1.),vec3(.34,.36,.27),smoothstep(.46,.76,n2(q*3.1)*.6+n2(q*.7+2.)*.5)); alb*=.62+.38*smoothstep(12.2,13.0,vP.y); N=zcBump(Ng,(n2(q*3.)*.004+n2(q*9.)*.0008)*fine,1.); gloss=.7; ao=vC.a; }
 if(zbFlag){ vec2 c=vP.xz; float a=zcE(c*.42+1.7), b=n2(c*1.5), d=n2(c*7.), lie=a*.62+b*.28+d*.05+.16*smoothstep(3.2,.4,length(c-vec2(-81.4,-20.6)))+dot(alb,vec3(-.35)); zbPool=smoothstep(.485,.535,lie); float damp=smoothstep(.36,.50,lie); alb*=mix(.60,.34,damp)*(.55+.9*b*(.5+d)); N=normalize(mix(N,Ng,zbPool)); gloss=mix(gloss,1.,damp); }
#endif
`;
// the water over the floor, and the dark that keeps the statue's height until the visitor is near
export const ZC_LAST = `
#if defined(ZCBATH)||defined(ZCDEEP)
 float l=max(c.r,max(c.g,c.b)); if(zbIn){ /* the grid's lamps are strongest at arm's length from the floor, and would bleach it */ float g=length(A.xyz)+A.w; c/=1.+(zbFlag?.5:.45)*g*g+(zbFlag?3.:1.2)*max(0.,l-.17); if(zbFlag){ float a=n2(vP.xz*4.3), b=n2(vP.xz*13.), e=n2(vP.xz*37.); c*=.50+.62*a*(.6+.8*b)+.30*e*(1.-smoothstep(3.,9.,dist))-.35*smoothstep(.70,.80,b*.6+e*.4); } }
 if(zM==32&&zbIn){ float e=1.-max(dot(Vv,N),0.); c+=zbRoom(vP,reflect(-Vv,N))*(.045+.75*pow(e,4.)); }
 if(zM==33){ vec2 q=vec2(vP.z,vP.y-12.24); float edge=min(min(q.x+24.3,-17.5-q.x),min(q.y-1.28,2.62-q.y)), n=zcE(q*5.)*.55+zcE(q*17.)*.3+zcE(q*53.)*.15, bloom=zcE(q*.9+3.), rot=smoothstep(.0,.13,n-.63+.24*smoothstep(.22,.0,edge)+.16*(bloom-.5)), spot=smoothstep(.010,.0,abs(n-.63+.24*smoothstep(.22,.0,edge)+.16*(bloom-.5)+.012)); vec3 Nr=normalize(Ng+vec3(0.,n2(q*1.7)-.5,n2(q*1.7+9.)-.5)*.012); vec3 m=zbRoom(vP,reflect(-Vv,Nr))*vec3(.80,.92,.85)*.9, dust=c*(.10+.16*n2(q*2.2)); c=mix(m*(1.-.35*spot)+dust,vec3(.030,.027,.021)*(.5+n)*(.4+2.*l)+m*.07,rot*.93); }
 if(zbFlag){ vec2 g0=floor(vP.xz/2.7), o=vP.xz-(g0+.5+.5*(vec2(zcH(g0),zcH(g0+9.))-.5))*2.7; float ph=fract(uTime/3.7+zcH(g0+3.)), rr=length(o), ring=exp(-pow((rr-ph*1.1)*16.,2.))*(1.-ph)*(1.-ph)*smoothstep(12.,3.,dist), n0=n2(vP.xz*4.+uTime*.05); vec3 Nr=normalize(Ng+vec3(n0-n2(vP.xz*4.+vec2(.2,0.)+uTime*.05),0.,n0-n2(vP.xz*4.+vec2(0.,.2)+uTime*.05))*.05+vec3(o.x,0.,o.y)/(rr+.1)*ring*.14); Nr=normalize(mix(normalize(N+Nr*.6),Nr,zbPool)); vec3 r=reflect(-Vv,Nr); r.y=abs(r.y)+.02; float cs=max(dot(Vv,Nr),0.), fr=.07+.93*pow(1.-cs,2.8); vec3 m=zbRoom(vP+vec3(0.,.03,0.),normalize(r)); c=mix(c,c*.6,zbPool); c=mix(c,m,fr*mix(.10,.95,zbPool)); }
 if(vM==25&&vP.y>8.&&vP.x<-83.2){ float s=zcT(vP*2.1), f=zcT(vP*9.); c*=(.35+1.9*s*f)*exp((vP.x+83.3)*1.5); }
 if(zcMud){ vec3 r=reflect(-Vv,N); r.y=abs(r.y)+.02; vec4 a=texture(uA,(vP+r*2.2-uLo)/uSz); float g=length(a.xyz)+a.w, k=pow(1.-max(dot(Vv,N),0.),3.); c=mix(c,c*.5,zcWet)+uFire*g*(.02+.30*k)*mix(.10,1.,zcWet)*(.5+zcT((vP+r*2.)*2.1)); }
 if(zcPipe){ /* daylight never came here: what there is comes in cold from the side pipes, in pools that the visitor rushes through */ float y=vU.y, pool=pow(.5+.5*cos((y-1.7)*.952),3.), ahead=pow(.5+.5*cos((y+.8)*.952),3.), e=1.-max(dot(Vv,N),0.), fade=exp(-dist*.19); c=(min(c,alb*1.2)*.35+alb*vec3(.72,1.,.88)*(.10+1.05*pool))*fade; c+=vec3(.40,.60,.50)*zcGlaze*ao*(.02+pool*.55*e*e+ahead*.55*pow(e,5.))*exp(-dist*.12); }
 if(zcShed){ /* light that has come through: from behind where the sheet stands up, and out of the hollow below where it lies thin */ float g=dl+A.w, back=max(0.,dot(-N,L)), e=1.-max(dot(Vv,N),0.); vec3 thru=mix(vec3(.20,.60,.05),vec3(.62,.78,.30),zcPale); c+=uFire*thru*zcThin*zcThin*ao*(back*da*1.1+g*(.055+.30*e*e*e)); }
 if(zcDeep&&zM!=31){ vec3 k=zM==30&&vP.z<-184.?normalize(vec3(-.72,-.22,.62)):normalize(vec3(clamp((vP.x+49.)/3.5,-1.,1.)*.70,-.12,.55)); float s=dot(N,k)*.5+.5; c*=vec3(.98,1.30,1.16)*(.22+2.3*s*s); }
 if(zcGem){ float e=max(dot(Ng,Vv),0.); vec3 sd=normalize(cross(vec3(0.,1.,0.),Vv)); float x=dot(Ng,sd), y=dot(Ng,cross(Vv,sd)), slit=smoothstep(.10,.17,abs(x)+.10*y*y), fa=floor((atan(y,x)+3.1416)*1.9099), fc=zcH(vec2(fa,floor(length(vec2(x,y))*3.))), tw=pow(max(0.,sin(fc*40.+dot(Vv,vec3(23.,31.,17.))+uTime*.35)),18.); c=vec3(.015,.62,.22)*(.10+.55*fc*e+.9*pow(e,5.))*slit+vec3(.5,1.,.7)*tw*.9*slit+vec3(.7,1.,.8)*pow(max(dot(reflect(-Vv,Ng),normalize(vec3(.2,.8,.5))),0.),40.); }
 if(zcLive){ float gl; float e=1.-max(dot(Vv,N),0.); vec3 rr=reflect(-Vv,N); c+=(zcRoom(vP,rr,gl)*(.25+2.2*e*e)+vec3(.20,.42,.30)*pow(max(dot(rr,normalize(vec3(.25,.55,-.80))),0.),10.)*.55)*ao; /* up in the mouth it has only what the stone lips throw back, from one side */ float lit=max(dot(N,vec3(-.68,-.32,.66)),0.); c=mix(c,(alb*vec3(.62,.86,.80)+vec3(.012,.020,.016))*(.03+.62*lit*lit*lit),smoothstep(-83.,-79.,vP.y)); }
 if(zM==31){ vec2 c0=vP.xz, g0=floor(c0/6.3), o=c0-(g0+.5+.5*(vec2(zcH(g0),zcH(g0+9.))-.5))*6.3; float ph=fract(uTime/5.2+zcH(g0+3.)), rr=length(o), ring=exp(-pow((rr-ph*2.6)*9.,2.))*(1.-ph)*(1.-ph)*smoothstep(26.,8.,dist); vec2 q=vP.xz*2.1+uTime*.03; float calm=1./(1.+dist*.09), a=n2(q); vec3 Nr=normalize(vec3((a-n2(q+vec2(.2,0.)))*.10*calm+o.x/(rr+.1)*ring*.22,1.,(a-n2(q+vec2(0.,.2)))*.10*calm+o.y/(rr+.1)*ring*.22)); Nr=normalize(mix(normalize(N+Nr*.8),Nr,zcPool)); vec3 r=reflect(-Vv,Nr); r.y=max(r.y,.015); float gl; vec3 m=zcRoom(vP,normalize(r),gl); float cs=max(dot(Vv,Nr),0.), fr=.03+.97*pow(1.-cs,4.6); float wet=smoothstep(.35,1.1,gloss); c=mix(c,c*.45,zcPool*.8); c=mix(c,m*1.9,fr*mix(.16*wet,.94,zcPool)); if(ZCTRACK&&vU.y>1.){ vec3 ld=normalize(vec3(-49.,-80.,-184.)-vP); float to_=max(dot(normalize(r),ld),0.); c+=vec3(.16,.42,.28)*zcPool*(pow(to_,14.)*.20+pow(to_,90.)*1.3+fr*.10)*(.55+.9*n2(vec2(vU.x*13.,vU.y*.5)))*smoothstep(30.,8.,dist); } }
 if(zM==30&&vP.z<-184.){ float up=smoothstep(3.5,13.,vP.y+95.); c*=mix(1.,.04+.96*smoothstep(60.,26.,dist),up); vec3 fc=vP-vec3(-49.,-73.6,-186.4); c+=alb*vec3(.55,1.,.80)*1.5*exp(-dot(fc,fc)*.10)*pow(dot(N,normalize(vec3(-.55,-.62,.62)))*.5+.5,2.)*ao; c*=mix(.62,1.,smoothstep(1.6,4.5,vP.y+95.)); }
 if(zcDeep&&!zcLive&&!(zM==30&&vP.z<-184.)) c*=mix(1.,.10,smoothstep(7.,17.,vP.y+95.));
#endif
`;
// mist that keeps low and holds the light: the far pillars are shapes against it, and above it there is nothing
export const ZC_AIR = `
#if defined(ZCBATH)||defined(ZCDEEP)
 if(zcDeep){ float h=max(vP.y+95.,0.), t=n2(vec2(vP.z*.09+uTime*.03,vP.x*.12+h*.2)); fg=1.-exp(-dist*.013); hz=uFire*(.005+.070*exp(-h/4.6)*(.55+.9*t)*smoothstep(4.,50.,dist)); }
#endif
`;

// Code a chip never runs still costs it on every dot (a millisecond and more on a phone's picture), so the bathroom and the deep places each get a shader of their own, and the rest of the castle none of this.
const NOT_BELOW = ['if(K==20){', 'if(K==21||mire||film){', 'if(K>12&&K<16){', 'if(K==24){', 'if(K==17){', 'if(K==11||K==12){', 'if(K==23){', 'if(vM==21||film){', 'if(K==5){', 'if(K==0&&hgt>.02){', 'if(K==1&&Ng.y>.7&&uDeco.y>.5){'];
const below = (src) => NOT_BELOW.reduce((s, a) => { if (!s.includes(a)) throw new Error('shader without ' + a); return s.replace(a, 'if(false){'); }, src.replace('bool mire=vM==27, film=vM==28;', 'const bool mire=false, film=false;'));
// Special pieces that move are drawn with a coat of their own, for the same reason: the skin's scales alone, unused, made the bare rock beside it cost 7 ms and not 3.
const COATS = { 1: { skin: { ZCSKIN: 1 }, left: { ZCPARTED: 1 }, right: { ZCPARTED: 1 } }, 2: { beast: { ZCLIVE: 1 }, coil: { ZCLIVE: 1 }, trail: { ZCTRAIL: 1 } } };
const deepAt = (own) => { const l = own.uLo?.value; return own.uOcc || !l || own.uSz.value.x > 999 || l.y >= -60 || l.x >= -30 ? 0 : l.z < -100 ? 2 : 1; };
export const zcCoat = (own, k) => COATS[deepAt(own)]?.[k];
const shedOnly = (src) => src.replace(/\bvM\b/g, (w, i) => src.slice(i - 12, i) === 'flat in int ' ? w : '7').replace('int zM=7;', 'const int zM=7;');
const settled = { 1: (s, coat) => coat?.ZCSKIN ? shedOnly(s) : s.replaceAll('if(zM==31){', 'if(false){'), 2: (s, coat) => (coat?.ZCTRAIL ? /* the wet track's uv says how far along the track a dot lies; read as the floor's, it laid small paving in the wet */ s.replace('vec2 Q=vU;', 'vec2 Q=vec2(0.);') : s).replace(' if(K<3){ alb*=mix(', ' if(false){ alb*=mix(') };
// A box of corridor that is given the bathroom's shader, for whoever makes that ready before the bathroom itself is there.
export const BATH_BOX = { lo: [-90, 5, -35], size: [30, 20, 30] };
export const zcStone = (src, own, coat) => { const d = deepAt(own), l = own.uLo?.value, z = own.uSz?.value; if (d) return [settled[d](below(src), coat), { defines: { ZCDEEP: d, ...coat } }]; if (own.uOcc || !l || z.x > 999) return [src]; return l.x < -80 && l.x + z.x > -72 && l.y < 13 && l.y + z.y > 13 && l.z < -25 && l.z + z.z > -17 ? [src, { defines: { ZCBATH: 1, ZCDEEP: 0 } }] : [src]; };
