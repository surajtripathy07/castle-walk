// KIND 20: every Christmas thing in one material. The id rides in uv.x (see xq_geo.js).
export const XQ_FN = /* glsl */`
#if defined(KIND) && KIND==20
float xstar(vec2 p,float r){ float a=atan(p.x,p.y)/6.2832*5.; a=abs(fract(a+.5)-.5)*6.2832/5.; float l=length(p); vec2 q=l*vec2(cos(a),sin(a)); return q.x*.80+q.y*1.05-r*.62; }
vec4 xknit(vec2 p,float rib){ vec2 s=vec2(.0095,.0075); vec2 q=p/s; float fx=fract(q.x)-.5; q.y+=abs(fx)*1.5; float fy=fract(q.y)-.5; float a=(abs(fx)-.25)/.25,h=sqrt(max(0.,1.-a*a))*(1.-fy*fy*1.6); float k=smoothstep(.75,.25,fwidth(p.x/s.x)); vec2 g=vec2(a*sign(fx)*.9,fy*1.1)*k; float r=sin(p.x/.028*6.2832); if(rib>.5){ g.x+=cos(p.x/.028*6.2832)*-.9; h*=.62+.38*r; } return vec4(g,mix(.62,h,k),k); }
#endif
`;
export const XQ_KIND = /* glsl */`
  #elif KIND==20
    float raw=floor(vUv2.x/8.); vec2 u=vec2(vUv2.x-raw*8.-4.,vUv2.y); float rib=step(63.5,raw); raw-=rib*64.; float sheet=step(31.5,raw); int id=int(raw-sheet*32.+.5);
    vec3 dpx=dFdx(vP),dpy=dFdy(vP); vec2 dux=dFdx(u),duy=dFdy(u); vec3 tT=normalize(dpx*duy.y-dpy*dux.y+1e-7),tB=normalize(cross(n,tT)); tB*=sign(dot(tB,dpy*dux.x-dpx*duy.x)+1e-9);
    metal=0.; refl=0.; rough=.8; vec4 f1=nz(u*2.3+raw*.37),f2=nz(u*9.+raw*.11);
    bool wool=id==4||id==2||id==3||id==5||id==6||id==15||id==21||id==22||id==26||id==27, paper=id==0||(id>=7&&id<=11)||id==23;
    if(wool){
      vec4 k=xknit(u,rib); vec3 c=id==2?vec3(.006,.105,.045):id==3?vec3(.105,.010,.018):id==5?vec3(.26,.012,.010):id==6?vec3(.015,.12,.03):id==15?vec3(.50,.125,.008):id==21?vec3(.55,.36,.04):id==22?vec3(.18,.06,.30):id==26?vec3(.40,.02,.016):id==4?vec3(.018,.075,.30):vec3(.02,.05,.16);
      if(rib<.5&&id==4&&u.x<1.5&&u.y>.06&&u.y<.4){ float g=step(.5,u.x); vec2 q=vec2(u.x-g,.21-u.y); float d; if(g<.5) d=min(max(abs(q.x+.034)-.016,abs(q.y)-.085),min(max(abs(q.x-.004)-.05,abs(q.y-.069)-.016),max(abs(q.x+.004)-.04,abs(q.y-.004)-.015))); else { d=abs(length(q*vec2(1.,.82))-.058)-.0155; if(q.x>.0&&q.y>-.012&&q.y<.042) d=max(d,.004+min(q.x-.01,.02)); d=min(d,max(abs(q.x-.034)-.028,abs(q.y+.012)-.014)); } c=mix(c,vec3(.62,.42,.045),smoothstep(.003,-.002,d)); }
      if(rib<.5&&(id==5||id==6)){ vec2 q=vec2(u.x,u.y)/.05; vec2 ci=floor(q); vec2 g=fract(q)-.5; g=mod(ci.x+ci.y,2.)<.5?g:vec2(9.); if(id==5){ float st=min(max(abs(g.x-g.y*.4)-.035,abs(g.y)-.36),max(abs(g.x-g.y*.4)-.13*smoothstep(.05,.4,g.y),abs(g.y-.25)-.13)); c=mix(c,vec3(.62,.44,.12),smoothstep(.04,-.02,st)); } else { float sn=min(length(g)-.13,max(abs(g.y+.1*abs(g.x)*2.)-.035,abs(g.x)-.42)); c=mix(c,vec3(.72,.50,.09),smoothstep(.04,-.02,sn)); } }
      alb=c*(.35+.95*k.z)*(.82+.36*f1.r); vec2 fz=texture(uWool,u*vec2(9.,9.)).rg*2.-1.; n=normalize(n+tT*(k.x*.75+fz.x*.25)+tB*(k.y*.6+fz.y*.25)); sheen=c*.35+.006; rough=.96;
    } else if(paper){
      // creases: a few straight folds that fade in and out along their length
      vec2 gr=vec2(0.); float a0=.06; for(int i=0;i<5;i++){ float an=float(i)*1.31+raw*.7+.3,fr=float(i)*2.3+9.; vec2 dr=vec2(cos(an),sin(an)); float q=dot(u,dr)*fr+float(i)*.37+f1.b*.35,w=fract(q)-.5,dd=abs(w)/fr,on=smoothstep(.42,.7,nz(vec2(dot(u,dr.yx*vec2(-1.,1.))*4.+floor(q)*.37,raw*.13+float(i)*.21)).r); gr+=dr*sign(w)*smoothstep(.014,.0,dd)*on; a0=min(a0,mix(.06,dd*8.,on)); } gr*=.22+.3*sheet;
      n=normalize(n+tT*gr.x+tB*gr.y+(f2.rgb-.5)*.07); vec3 c; float aa=fwidth(u.x)+fwidth(u.y); rough=.62;
      if(id==0){ c=vec3(.25,.135,.058)*(.8+.3*f1.g); float fib=nz(vec2(u.x*60.,u.y*5.)).r; c*=.90+.2*fib; rough=.85; }
      else if(id==7){ c=vec3(.19,.010,.014); vec2 q=u/.055; vec2 ci=floor(q),g=fract(q)-.5; g+=(vec2(h12(ci),h12(ci+7.))-.5)*.45; float d=xstar(g,.24); float s=smoothstep(aa/.055*.6,-aa/.055*.6,d); c=mix(c,vec3(.55,.36,.10),s); metal=s*.8*(1.-.9*sheet); rough=mix(.5,.34,s); refl=s*.8+.08; }
      else if(id==8){ c=vec3(.014,.022,.085); vec2 q=u/.07; vec2 ci=floor(q),g=fract(q)-.5; g+=(vec2(h12(ci+3.),h12(ci+17.))-.5)*.4; float d=h12(ci)<.45?max(length(g)-.2,.17-length(g-vec2(.09,.04))):xstar(g,h12(ci+5.)*.12+.1); float s=smoothstep(aa/.07*.6,-aa/.07*.6,d); c=mix(c,vec3(.62,.65,.70),s); metal=s*.85*(1.-.9*sheet); rough=mix(.45,.3,s); refl=s*.8+.08; }
      else if(id==9){ c=vec3(.36,.31,.21); vec2 q=u/.075; q.x+=.5*floor(mod(floor(q.y),2.)); vec2 ci=floor(q),g=fract(q)-.5; float an=h12(ci)*6.28; g=mat2(cos(an),-sin(an),sin(an),cos(an))*g; float lf=9.; for(int i=0;i<2;i++){ vec2 l=g; l.x=abs(l.x)-.17; l.y+=l.x*.5-.05; float w=.12*(1.-pow(abs(l.x)/.19,2.))*(.75+.35*abs(sin(l.x*34.))); lf=min(lf,max(abs(l.y)-w,abs(l.x)-.18)); } float s=smoothstep(aa/.075*.6,-aa/.075*.6,lf); c=mix(c,vec3(.03,.13,.05),s); float b=min(length(g-vec2(.0,-.03))-.05,length(g-vec2(.07,-.09))-.045); c=mix(c,vec3(.45,.015,.012),smoothstep(aa/.075*.6,-aa/.075*.6,b)); }
      else if(id==10){ float t=u.x+u.y; float w=.03; float s=smoothstep(-aa/w,aa/w,abs(fract(t/w)-.5)-.25),s2=smoothstep(aa/w,0.,abs(abs(fract(t/w)-.5)-.38)-.02); c=mix(vec3(.36,.29,.18),vec3(.025,.10,.05),s); c=mix(c,vec3(.5,.33,.1),s2); metal=s2*.7; rough=.5; }
      else if(id==23){ c=vec3(.62,.54,.38); float ln=step(.5,fract(u.y/.0085))*step(abs(u.x),.027)*step(abs(u.y),.014)*step(.35,nz(u*vec2(90.,40.)).r); c=mix(c,vec3(.04,.02,.06),ln*.8); }
      else c=vec3(.60,.55,.45);
      if(sheet>.5){ vec2 b=vec2(.16,.12)-abs(u); float ed=min(b.x,b.y)-.012*f1.b-.02*nz(u*5.+3.).g*step(b.x,b.y)-.006*f2.r; if(ed<0.) discard; if(gl_FrontFacing){ c=id==0?c*1.05:vec3(.34,.31,.25)*(.85+.25*f1.r); metal=0.; refl=0.; rough=.85; } c=mix(vec3(.36,.33,.27),c,smoothstep(.0,.005,ed)); }
      alb=c*(.80+.24*smoothstep(0.,.05,a0));
    } else if(id==1){ float tw=fract((u.y+u.x*1.2)/.0062); alb=vec3(.36,.26,.14)*(.5+.6*sin(tw*3.1416)); rough=.9; sheen=alb*.15; }
    else if(id==12){ n=normalize(vN); if(dot(n,v)<0.) n=normalize(n-1.6*dot(n,v)*v); n=normalize(n+.45*v); if(u.x<-2.5){ alb=vec3(.20,.045,.030); rough=.45; } else if(u.x<-1.5){ alb=vec3(.006,.005,.005); rough=.12; refl=.7; } else if(u.x<-.5){ alb=vec3(.62,.33,.02); rough=.1; refl=.7; }
      else { float st=floor(u.y/4.+.5), q=u.y-st*4.; float dk=smoothstep(.25,.8,q)*(1.-.45*st); alb=mix(vec3(.50,.185,.030),vec3(.25,.070,.012),dk); alb=mix(alb,vec3(.66,.42,.20),clamp(st*.42,0.,.84)); alb*=.35+1.05*clamp(u.x,0.,1.); rough=.85; sheen=alb*.22; } }
    else if(id==13){ float gr=nz(vec2(u.y*4.,u.x*40.)).r; alb=vec3(.44,.27,.125)*(.62+.6*gr); float hx=u.y-.095,dk=1.; for(int i=0;i<6;i++) dk=min(dk,smoothstep(.0050,.0068,length(vec2(hx-.0245*float(i),u.x)))); vec2 mw=abs(vec2(u.y-.282,u.x))-vec2(.007,.009); dk=min(dk,smoothstep(-.001,.001,max(mw.x,mw.y))); alb*=dk*.97+.03; n=normalize(n+(f2.rgb-.5)*.45); rough=.7; }
    else if(id==14){ alb=vec3(.10,.018,.13); vec2 q=u; float r=max(max(abs(q.x)*.866+abs(q.y)*.5,abs(q.y)),0.); float g=step(q.x,.5)*max(smoothstep(.0022,.001,abs(r-.056)),max(smoothstep(.0016,.0007,abs(r-.05)),smoothstep(.001,-.001,xstar(q,.034)))); g=max(g,step(.5,q.x)*smoothstep(.0015,.0007,abs(q.y-.012))); alb=mix(alb,vec3(.8,.55,.17),g); metal=g*.85; rough=mix(.42,.3,g); refl=.12+g*.8; }
    else if(id==16||id==30){ alb=(id==16?vec3(.24,.010,.012):vec3(.42,.26,.06))*(.75+.4*f1.r); float e=smoothstep(.0085,.0098,abs(u.x)); alb*=1.-.35*e; rough=.36; refl=.25; metal=id==30?.45:0.; sheen=alb*.3; n=normalize(n+tT*(nz(vec2(u.x*3.,u.y*160.)).r-.5)*.08); }
    else if(id==17){ alb=mix(vec3(.36,.19,.07),vec3(.17,.07,.02),smoothstep(.4,.75,f2.r)); float sg=step(.52,nz(u*45.).g)*step(.045,u.y); alb=mix(alb,vec3(.5,.48,.44),sg*.6); rough=.7; n=normalize(n+(f2.rgb-.5)*.4); }
    else if(id==18){ alb=vec3(.55,.55,.57)*(.8+.3*f1.r); metal=.9; rough=.38; refl=.8; }
    else if(id==19){ float gr=nz(vec2(u.x*18.,u.y*1.6)).r*.6+nz(vec2(u.x*60.,u.y*5.)).g*.4; alb=mix(vec3(.05,.018,.008),vec3(.20,.075,.028),gr); rough=.22; refl=.9; if(u.x>1.5){ float w=nz(u*vec2(14.,9.)).r; alb=mix(vec3(.022,.012,.008),vec3(.055,.030,.017),w); rough=.5+.2*w; refl=.16; n=normalize(n+(nz(u*30.).rgb-.5)*.18); } }
    else if(id==20){ alb=vec3(.12,.062,.026)*(.4+1.*nz(u*31.+vL.yz*20.).r); rough=.8; }
    else if(id==24){ alb=vec3(.80,.56,.20); metal=1.; rough=.3; refl=1.; }
    else if(id==25){ alb=vec3(.36,.20,.09)*(.8+.4*f2.r); rough=.65; n=normalize(n+(f2.rgb-.5)*.4); }
    else if(id==28){ alb=mix(vec3(.014,.065,.022),vec3(.05,.13,.045),smoothstep(.003,.0,abs(u.x)))*(.7+.6*f1.r); if(!gl_FrontFacing) alb=alb*1.3+vec3(.02,.03,.01); rough=.32; refl=.28; }
    else if(id==31){ n=normalize(vN); if(dot(n,v)<0.) n=normalize(n-1.6*dot(n,v)*v); alb=mix(vec3(.016,.045,.022),vec3(.075,.165,.055),clamp(u.y*.75+u.x*.35-.1,0.,1.)); rough=.55; refl=.10; sheen=vec3(.012,.026,.014)*u.y; }
    else if(id==29){ alb=vec3(.42,.012,.01); rough=.25; refl=.4; }
    { float up=vP.y-.537; ao*=mix(1.,.5+.5*smoothstep(.0,.045,abs(up)),step(-.001,up)*step(up,.055)); }
`;
