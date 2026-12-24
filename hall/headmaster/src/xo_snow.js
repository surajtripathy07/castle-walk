// The snowy night outside the office windows and the cold it leaves on the stone (B6 c20). Compiled in only at Christmas, behind XM, XFROST and XGREEN.
import * as L from './layout.js';
const f = (v) => Number(v).toFixed(4), W = L.WINS, SILL = W[0].sill, GHW = W[0].ghw, RG = L.R + .72;
export const CANDLE_R = L.R + .26;
export const XO_GLASS_FN = /* glsl */`#ifdef XM
uniform float uXK; uniform vec3 uXH; // the castle's day share and its horizon colour, the very values the join paints daylight with
vec3 xoSnow(){ return mix(mix(vec3(.030,.042,.070),vec3(.050,.056,.092),uDusk),uXH*.92,uXK); }
float xoRow(float az,float w,float o,float r,out vec2 k){ float x=az*w+o,id=floor(x),h=h12(vec2(id,o*7.+3.)); k=vec2(fract(x)*2.-1.,h); return r*(.55+.65*h)*sqrt(max(0.,1.-k.x*k.x)); }
float xoTrees(float az,float hz){ vec2 a,b; return hz+.016+max(xoRow(az,17.,0.,.024,a),xoRow(az,27.,.4,.018,b)); }
// One depth of falling snow, on a plane z metres beyond the glass, so near flakes slide past far ones as the visitor moves.
float xoFall(vec2 p,float cell,float r,float v,float seed,float keep){ float px=max(fwidth(p.x),fwidth(p.y)); p.x+=uTime*v*.22+.05*sin(uTime*.31+p.y*1.3+seed); vec2 g=p/cell; float col=floor(g.x),hc=h11(col*3.7+seed); g.y+=uTime*v*(.8+.4*hc)/cell+hc*17.; vec2 id=floor(g); float h1=h12(id+seed),h2=h12(id.yx+seed*1.7+5.); if(h1>keep) return 0.;
  vec2 at=.5+(vec2(h2,fract(h1*37.7))-.5)*.62+vec2(.13*sin(uTime*(.7+h2)+h1*40.),0.); float R=r*(.55+.9*fract(h2*13.3)),rr=max(R,px*.75); return smoothstep(rr*1.35,rr*.1,length(fract(g)-at)*cell)*R/rr; }
vec3 xoOutside(vec3 c,vec3 sky,vec3 d,float el,float az,float hz,float mt,float cl,float mu,vec2 q,float wa){
  vec3 S=xoSnow(); float night=1.-uXK;
  // a low sky full of snow: no stars, the clouds a little lit from the white ground under them
  vec3 over=mix(mix(vec3(.0125,.0165,.028),vec3(.0045,.0065,.0135),smoothstep(-.02,.55,el)),mix(vec3(.040,.032,.046),vec3(.010,.013,.028),smoothstep(-.02,.5,el)),uDusk); over*=.75+.6*cl; over+=uMoonCol*(pow(mu,60.)*.012+pow(mu,9.)*.0035)*uMoonK*night; c=mix(c,over,night);
  vec3 air=mix(over*1.35,uXH*1.02,uXK);
  if(el<mt){ float rg=nz(vec2(az*7.,el*16.)).r*.6+nz(vec2(az*17.,el*31.)).g*.4; c=mix(air,S*mix(.34,.86,smoothstep(.34,.66,rg)),.62); }
  float base=hz+.016;
  if(el<base){ float drift=nz(vec2(az*3.,el*19.)).r,far=smoothstep(.0,.45,hz-el); c=S*(.80+.34*drift)*mix(.92,1.06,far);
    float shore=hz-.045+.016*(nz(vec2(az*4.,.3)).r-.5)*2.,side=abs(az-${f(W[1].a - .12)})-.46+.16*nz(vec2(el*5.,.6)).g; float lake=smoothstep(.0,.006,shore-el)*smoothstep(-.215,-.200,el-hz+.09*(nz(vec2(az*1.7,.8)).r-.5))*smoothstep(.03,-.03,side); vec3 water=mix(vec3(.0042,.0062,.0115),uXH*.30,uXK)+air*.10*nz(vec2(az*40.,el*150.+uTime*.2)).r; c=mix(c,water,lake*.94); }
  // the wood: rows of round heads, white on their crowns and dark beneath, larger towards the castle
  for(int i=0;i<4;i++){ float fi=float(i); vec2 k; float w=i==0?27.:i==1?17.:i==2?13.:9.,r=i==0?.018:i==1?.024:i==2?.026:.036,b=i==0?hz+.016:i==1?hz+.016:i==2?hz-.004:hz-.115; float top=xoRow(az,w,i==0?.4:i==1?0.:fi*.31,r,k); if(i==3&&k.y<.62) continue; if(i==2&&k.y<.22) continue; float y=(el-b)/r; if(el<b+top&&el>b-r*.75*(1.-.55*k.x*k.x)){ float clump=nz(vec2(az*w*2.3,el*w*2.6)+fi).r-.5; float crown=smoothstep(.12,.85,y+.35-.30*k.x*k.x+clump*1.1+k.x*.12); vec3 wood=mix(S*vec3(.07,.085,.11),S*vec3(1.08,1.10,1.13),crown); c=mix(wood,air,i<2?.22:i==2?.12:.04); } }
  { vec2 pq=vec2((az-${f(W[2].a - .06)})*26.,(el-hz+.075)*26.); float hoop=0.; for(int e=0;e<2;e++) for(int k=0;k<3;k++){ vec2 hc=vec2((e==0?-1.:1.)*1.5+float(k-1)*.16,(k==1?.62:.5)); hoop=max(hoop,max(smoothstep(.022,.008,abs(length(pq-hc)-.055)),smoothstep(.014,.005,abs(pq.x-hc.x))*step(pq.y,hc.y-.055)*step(.0,pq.y))); } c=mix(c,mix(vec3(.055,.050,.045),uXH*vec3(.42,.34,.20),uXK),hoop*.8); }
  // the hut under its load of snow, one window lit, and the warmth of it on the white in front
  { vec2 h=vec2(az-${f(W[0].a + .1)},el-hz+.11); vec2 e=h-vec2(0.,.0035); float wall=step(abs(h.x),.0135)*step(-.0085,h.y)*step(h.y,.005),roof=smoothstep(.0012,-.0012,length(e*vec2(.62,1.))-.0115)*step(.0,e.y); c=mix(c,S*.16,wall); c=mix(c,S*1.05,roof); c+=vec3(.62,.24,.05)*(.34*exp(-dot((h+vec2(.0,.016))*vec2(46.,120.),(h+vec2(.0,.016))*vec2(46.,120.)))*step(h.y,-.008)+.10*exp(-length(h)*42.))*mix(1.,.12,uXK); c+=vec3(1.8,.8,.25)*smoothstep(.0052,.0018,max(abs(h.x)*1.2,abs(h.y+.0012)))*mix(1.,.35,uXK); }
  c*=mix(vec3(1.),mix(vec3(.13,.23,.44),vec3(.29,.39,.58),smoothstep(mt+.004,mt-.02,el)),uXK); // the room is exposed for firelight: by day a white land would burn out behind the leads
  // snow in the air: bluish flecks at four depths
  { vec3 out3=vec3(cos(wa),0.,sin(wa)); float dn=max(dot(d,out3),.12); vec2 sl=vec2(dot(d,vec3(-out3.z,0.,out3.x)),d.y)/dn; vec3 fleck=mix(vec3(.105,.150,.265),uXH*1.25+.05,uXK); float a=.95*xoFall(q+sl*.25,.40,.036,.42,1.,.62)+.85*xoFall(q+sl*.9,.27,.026,.55,5.,.70)+.62*xoFall(q+sl*2.6,.27,.026,.78,9.,.85)+.34*xoFall(q+sl*6.,.33,.026,.95,13.,.95); float veil=smoothstep(.45,.95,nz(vec2(q.x*1.3+sl.x*1.6+uTime*.05,q.y*.55+sl.y*1.2+uTime*.16)).r); c=mix(c,fleck*.62,veil*.30); c=mix(c,fleck,min(a*(1.+.35*veil),1.)*.88); c=mix(c,air,.10*smoothstep(-.4,.1,el)); }
  // what has settled: a bank on the ledge outside, and a pinch in the foot of the lower panes
  { float up=q.y-${f(SILL)},side=abs(q.x)/${f(GHW)}; float bank=.24+.38*pow(side,2.2)+.045*nz(vec2(q.x*2.1+wa,.2)).r+.012*nz(vec2(q.x*13.,.7)).g; vec2 lat=vec2(q.x+q.y*.58,q.x-q.y*.58)/.21,fr=fract(lat+.5); float hp=h12(floor(lat+.5)+wa*3.),foot=fr.x+1.-fr.y,size=(.34+.46*hp)*smoothstep(2.6,.2,up)+.10*step(.86,hp)*smoothstep(2.6,1.2,up); float pinch=smoothstep(size+.05,size-.05,foot+.10*nz(q*21.).r)*step(.02,size);
    float edge=smoothstep(.012,-.012,up-bank); vec3 lit=S*mix(2.9,1.,uXK)*mix(1.25,.74,smoothstep(.0,.12,bank-up))*(.92+.16*nz(q*vec2(9.,14.)).r)+uFireCol*uFire*.0011+uLampCol*uLampK*.0016*exp(-dot(vec2(q.x,up-.12)*vec2(1.6,4.),vec2(q.x,up-.12)*vec2(1.6,4.))); c=mix(c,lit*.94,pinch*.9); c=mix(c,lit,edge); }
  // feathers of ice growing out of the two lower corners and thinly down from the arch, the middle left clear
  { vec2 k=vec2(${f(GHW)}-abs(q.x),q.y-${f(SILL)}); float r=length(k*vec2(1.,.62)),E=${f(GHW)}*(.98+.5*(nz(q*1.3+wa).r-.5)),a=atan(k.y,k.x)*4.2+.5*nz(q*2.1).g+step(0.,q.x)*.37,m=abs(fract(a)-.5),b=abs(fract(r*24.-m*3.2+h12(vec2(floor(a),2.)))-.5); float fern=max(smoothstep(.09,.0,m)*.9,smoothstep(.20,.03,b)*smoothstep(.5,.12,m)*.75)+.35*pow(1.-abs(nz(q*vec2(9.,11.)).g*2.-1.),4.); float cover=max(smoothstep(E,E*.12,r),max(.80*smoothstep(.20+.16*nz(q*vec2(1.,2.3)+wa).r,.0,k.x),.85*smoothstep(4.2,5.6,q.y+.5*nz(q*.9+wa).g))); float fr=cover*(.40+.95*fern*smoothstep(0.,.5,cover)); vec3 ice=S*mix(2.7,1.05,uXK)*(.42+.85*fern)+uLampCol*uLampK*.0010; c=mix(c,max(ice,c*1.05),clamp(fr,0.,.86)); }
  return c; }
#endif
`;
// Warm pools from the candles standing in each window, so the sill and the fir answer flames that the light bake never knew.
export const XO_GLOW = /* glsl */`#ifdef XSNOW
// Snowlight falling in from each window, as from a tall pale panel: it reaches the floor and the nearest furniture and dies before the fire.
float xoSide(vec3 p){ return smoothstep(4.,-5.5,p.x); } // the windows are all on -x and the fire on +x: cold and warmth meet in the middle of the room
// By day the join sends a near-white sky; snowlight has to stay blue to be read as cold beside the fire.
float xoDay(){ return smoothstep(.3,.6,uSkyCol.r); }
vec3 xoBlue(){ return mix(vec3(1.),vec3(.40,.70,1.15),xoDay()); }
// The landing beyond the door lies past this line and gets none of the room's cold.
float xoRoom(vec3 p){ return max(step(p.z,6.98),step(3.3,p.y)); }
float xoCold(vec3 p,vec3 n){ float s=0.; for(int i=0;i<NW;i++){ vec3 e=vec3(cos(WA[i]),0.,sin(WA[i])),w=e*${f(L.R)}+vec3(0.,2.7,0.)-p; float d2=dot(w,w); vec3 l=w*inversesqrt(d2+1e-3); s+=max(dot(n,l),0.)*max(dot(l,e),0.)/(d2+1.2); } return (s*(1.05+.75*xoDay())+.020*xoSide(p)+.016*smoothstep(4.2,8.,p.y))*xoRoom(p); }
float xoGlow(vec3 p){ float g=0.; for(int i=0;i<NW;i++){ vec3 e=p-vec3(cos(WA[i])*${f(CANDLE_R)},${f(SILL + .2)},sin(WA[i])*${f(CANDLE_R)}); g+=.030/(dot(e,e)*1.6+.07); } return g*smoothstep(3.,1.2,p.y)*step(p.x,-4.)*.55; }
#endif
`;
export const XO_SURF = /* glsl */`  #ifdef XFROST
  { float rad=length(vP.xz),deep=${f(RG)}-rad,flat1=smoothstep(.6,.9,gn.y); vec3 fn=nz(vP.xz*3.+vP.y*2.1).rgb; float vein=pow(1.-abs(nz(vec2(atan(vP.z,vP.x)*13.+rad*4.,vP.y*2.6+rad*5.)).g*2.-1.),3.); float rime=smoothstep(.52,.04,deep+.30*(fn.r-.5))*(.30+.55*vein)*step(vP.x,-4.); alb=mix(alb,vec3(.50,.60,.74),clamp(rime,0.,.8)*(1.-.45*xoDay())); float sift=flat1*smoothstep(.02,-.02,deep-.24-.14*fn.g)*step(vP.x,-4.); alb=mix(alb,vec3(.78,.84,.94),sift); n=normalize(mix(n,gn,sift*.8)); rough=mix(rough,.62,max(rime,sift)); }
  #endif
  #if defined(XSNOW)&&(KIND==0||KIND==1)
  { float ang=atan(vP.z,vP.x),near=1e9; for(int i=0;i<NW;i++) near=min(near,abs(atan(sin(ang-WA[i]),cos(ang-WA[i])))*${f(L.R)}-.9); float rr=length(vP.xz),deep=step(${f(L.R + .03)},rr),dome=smoothstep(6.6,7.2,vP.y); vec2 fq=mix(mix(vec2(ang*${f(L.R)},vP.y),vec2(ang*4.,vP.y*.6-rr*.7),dome),vec2(rr*1.3+WA[1],vP.y),deep); fq=mat2(.80,.60,-.60,.80)*fq; vec4 f1=nz(fq*.31);
    float cover=max(smoothstep(2.4,-.2,near+1.6*(f1.r-.5))*smoothstep(8.5,4.5,vP.y),(.45+.45*xoSide(vP))*smoothstep(4.9,7.6,vP.y+3.4*(f1.g-.5)))*xoRoom(vP)*smoothstep(1.6,4.2,length(vec2(vP.z,vP.x-7.)))*(1.-soot(vP));
    if(cover>.01){ vec4 f2=nz(mat2(.6,.8,-.8,.6)*fq*.83+f1.xy*.45); float vein=.75*pow(1.-abs(f2.g*2.-1.),7.)+.55*pow(1.-abs(nz(fq*2.3+f2.xy*.6).g*2.-1.),5.)+.22*nz(fq.yx*5.7).r; float rime=clamp(cover*(.24+1.25*vein),0.,.90)*mix(1.,.6-.35*xoDay(),deep); float grain=clamp(.45+2.6*dot(alb,vec3(.33)),.5,1.15); alb=mix(alb,vec3(.46,.62,.88)*grain,rime); emi+=uSkyCol*xoBlue()*uSkyK*rime*grain*mix(.0085,.0045,xoDay()); rough=mix(rough,.6,rime); } }
  #endif
  #ifdef XGREEN
  // needles and leaves are lit as parts of a round bough, never as single flat blades
  { n=normalize(vN); if(dot(n,v)<0.) n=normalize(n-1.6*dot(n,v)*v); metal=0.; refl=0.; if(vUv2.x<.5){ alb=mix(vec3(.030,.095,.040),vec3(.15,.42,.13),clamp(vUv2.y,0.,1.)); alb=mix(alb,vec3(.74,.82,.92),smoothstep(.30,.80,vUv2.y)*(.22+.70*smoothstep(.46,.66,nz(vP.xz*1.9+vP.y*1.3).r))); rough=.55; sheen=vec3(.020,.040,.022)*vUv2.y; } else if(vUv2.x<1.5){ alb=vec3(.085,.045,.020); rough=.8; } else if(vUv2.x<2.5){ alb=mix(vec3(.040,.110,.040),vec3(.011,.052,.018),smoothstep(.0,.16,vUv2.y)); rough=.46; } else if(vUv2.x<3.5){ alb=vec3(.40,.012,.010); rough=.24; } else { alb=mix(vec3(.17,.08,.035),vec3(.05,.022,.010),smoothstep(.3,.8,fract(vUv2.y*6.))); rough=.7; } }
  #endif
`;
