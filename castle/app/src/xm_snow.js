// Snow, painted by the shaders that already draw the ground, the castle, the props and the trees. Every piece is an empty string in the ordinary castle, so its shaders stay word for word the same.
import { XMAS } from './season.js';
import { PLAN } from './d_where.js';
const on = (s) => (XMAS ? s : '');

// Snow is far paler than anything the hours were lit for: at night it is held to a third of its true paleness, or the lawn outshines the lit windows.
const LOOK = `float xmK(){ return mix(mix(.50,.62,uWhich.y)*mix(.70,1.,smoothstep(0.,.2,uStars)),.215,uStars); } vec3 xmTint(float shade){ return mix(vec3(1.02,1.,.97),vec3(.80,.90,1.10),shade); }`;
const HASH = `vec2 xmH(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }`;
// The wind's shapes: long low drifts, shorter ones across their backs, ripples close to the eye. xyz: slope east, slope south, how far up a crest.
const DRIFT = `vec3 xmDrift(vec2 p,float d,float big,float mid,float fine){ vec2 w=vec2(.84,.54), v=vec2(.52,.86);
    float a=dot(p,w)*.17+big*8.+mid*2.2, b=dot(p,v)*.62+mid*7.+big*5., c=dot(p,w)*5.1+mid*21.+fine*3.2;
    float ka=.17*(.35+1.1*mid), kb=.13*smoothstep(.35,.7,mid), kc=.085*(1.-smoothstep(5.,17.,d))*smoothstep(.40,.62,fine*.5+big*.35);
    vec2 s=w*(cos(a)+.35*cos(a*2.+.8))*ka+v*cos(b)*kb+w*(cos(c)+.3*cos(2.*c+.6))*kc; return vec3(s,.5+.3*sin(a)+.2*sin(b)*smoothstep(.35,.7,mid)); }`;
const SPARK = `float xmSpark(vec2 p,vec3 v,float d){ if(d>16.) return 0.; float s=0.; for(int i=0;i<2;i++){ vec2 q=p*(i==0?46.:17.), c=floor(q), h=xmH(c), o=fract(q)-.5-(xmH(c+7.7)-.5)*.6; float on=step(.955,h.x)*pow(max(0.,sin(h.y*37.+dot(v,vec3(61.,47.,53.))*1.3)),9.); s+=on*(1.-smoothstep(.10,.34,length(o)))*(i==0?1.-smoothstep(2.5,8.,d):smoothstep(3.,7.,d)*(1.-smoothstep(9.,16.,d))); } return s; }`;

export const XM_DECL = on(`${LOOK} ${HASH} ${DRIFT} ${SPARK} float xmW=0., xmE=0., xmZ=.5;`);
// The land's baked light still holds the shadow of the model's own steps, which are not drawn: black holes in the snow in front of the doors.
export const XM_FOOT = on(`if(vK>1.5){ float xa=(1.-smoothstep(13.,24.,abs(vW.x)))*smoothstep(7.6,8.3,vW.z)*(1.-smoothstep(20.,34.,vW.z)); a.r=max(a.r,.85*xa); a.g=max(a.g,.55*xa); } { /* the bank in front of the gamekeeper's door is a thing apart from the land and knows none of its baked shade: round it the land takes one even light, fading out over some metres, so that the two meet */ float hb=1.-smoothstep(1.,1.9,length((vW.xz-vec2(-336.5,141.7))/vec2(9.,8.6))); a=mix(a,vec4(.85,.50,.05,.75),hb); }`);
export const XM_WOOD = on('xmW=wWd;');

export const XM_LAND = on(`/*[L*/{ float fl=smoothstep(.50,.70,N.y+(r2.b-.4)*.4+(mid-.5)*.2), fine=.5+.75*(texture(uT,vec3(vW.xz/2.9,5.)).a+texture(uT,vec3(mat2(.79,.61,-.61,.79)*vW.xz/4.7+.4,5.)).a-1.);
      fl*=mix(1.,.35+.65*smoothstep(.34,.56,mid*.55+fine*.45),xmW*.9);
      float ap=(1.-smoothstep(1.,9.,max(abs(vW.x)-16.5,vW.z-19.6)))*step(6.,vW.z); fl=mix(fl,1.,ap); /* where the gravel under the steps gives way to the land: bare earth there would show the seam */
      float trod=clamp(max(ww,dr*.45),0.,1.)*(1.-.85*ap); vec3 dv=xmDrift(vW.xz,d,big,mid,fine); vec2 s2=(texture(uT,vec3(vW.zx/1.55,2.)).rg+texture(uT,vec3(mat2(.79,.61,-.61,.79)*vW.xz/2.6+.3,2.)).rg-1.)*-.55*near; /* two sizes, turned against each other: one alone showed its repeat beside the path */
      vec2 sd=mix(dv.xy,s2,trod*.9); vec3 off=vec3(sd.x,0.,sd.y); float kk=max(.75*near+.22,.3); vec2 ns=vec2(.5)-.5*vec2(dot(off,T),dot(off,B))/kk;
      float shade=1.-clamp(dot(a.gba,uWhich)*1.2,0.,1.); float calmer=(1.-smoothstep(45.,150.,d))*(1.-.9*smoothstep(4.,16.,cameraPosition.y-vW.y)), face=1.-dot(dv.xy,normalize(uSunD.xz+1e-4))*mix(mix(4.6,2.6,smoothstep(0.,.2,uStars)),3.6,uStars), crest=smoothstep(.12,.95,dv.z+(fine-.5)*.25), hollow=1.-crest; float wl=ww*(1.-ap), berm=smoothstep(.02,.22,wl)*(1.-smoothstep(.22,.55,wl)), lip=smoothstep(.45,.7,wl)*(1.-smoothstep(.8,1.,wl));
      vec3 sc=xmK()*xmTint(clamp(shade*.85+.40*hollow*(.3+.7*calmer)-.35*(face-1.),0.,1.))*mix(1.,mix(1.0,.84,calmer)+mix(.10,.46,calmer)*crest,1.-trod*.7)*mix(1.,clamp(face,.55,1.5),.35+.65*calmer)*(.93+.14*fine)*(1.+.30*berm-.38*lip);
      sc=mix(sc,sc*vec3(.80,.78,.78)*(.86+.32*fine),trod*.85); sc*=1.+7.*xmSpark(vW.xz,normalize(cameraPosition-vW),d)*(1.-trod);
      sc*=mix(1.,.84,xmW);
      fl*=smoothstep(uLevel-.40,uLevel-.05,vW.y); /* right down onto the ice: bare earth there drew a ruled line round the lake */
      alb=mix(alb,sc,fl); sl=mix(sl,ns,fl); rock*=1.-fl;
      float sn=.75*smoothstep(.30,.70,mid*.45+fine*.35+big*.20); xmE=1.-smoothstep(sn,sn+.40,vW.y-uLevel); xmZ=dv.z; }/*L]*/`);
// The ice lies in the open sun and the bank in its own baked shade, so by day the two met in a ruled line, the ice's plane cutting the land's flat faces. The lowest of the bank is lit as the ice is, up to a wandering height, and the change falls there.
export const XM_SHORE = on(`if(xmE>0.){ alb=mix(alb*sh*li,xmK()*xmTint(.15)*(.8+.4*xmZ)*(uUp*1.2+uSun*max(uSunD.y,0.)),xmE); sh=1.; li=vec3(1.); }`);

// Roofs, ledges, battlements, and the drift the wind piles at a wall's foot.
export const XM_TOP = on(`/*[T*/if(k<9.5){ float fine=texture(uT,vec3((abs(N.y)>.6?vW.xz:vec2(vT.x,vT.y*.45))/2.3,5.)).a, c, hg=vE.z*136.-8.;
      if(k>.5&&k<1.5){ c=smoothstep(.10,.34,N.y+(mid-.5)*.55+(fine-.5)*.35-.06); c*=.93; } else c=smoothstep(.45,.72,N.y+(fine-.5)*.3);
      float dn=texture(uT,vec3(vec2(vT.x,3.)*.043,5.)).a, dh=.10+1.0*smoothstep(.40,.72,dn)+.22*(fine-.5); float dr=hg>-1.5&&abs(N.y)<.5?1.-smoothstep(dh-.10,dh+.03,hg):0.;
      if(abs(vW.x)<11.&&vW.z>1.&&vW.z<12.) dr=0.;
      if(length((vW.xz-vec2(67.5,215.))/vec2(36.,57.))<1.&&vW.y>-15.2){ /* the pitch's stands: wind-packed on every bench, blown in streaks on the boards, banked at their foot */ float dn2=texture(uT,vec3(vW.xz*.05+vW.y*.01,5.)).a; c=max(c,smoothstep(.35,.6,N.y+(fine-.5)*.3)); if(abs(N.y)<.5) c=max(c,.85*smoothstep(.60,.74,fine*.45+dn2*.40+mid*.25)); if(k<1.5||k>5.) dr=max(dr,1.-smoothstep(.0,.25,vW.y+15.2-.3-1.5*smoothstep(.35,.7,dn2))); }
      float shade=1.-clamp(dot(a.gba,uWhich)*1.2,0.,1.); vec3 sc=xmK()*xmTint(shade)*(.86+.28*fine);
      c=max(c,dr); alb=mix(alb,sc,c); sh=mix(sh,mix(1.,sh,.12),c); sl=mix(sl,vec2(.5),c*.8); if(dr>.0) N=normalize(mix(N,vec3(N.x*.5,.8,N.z*.5),dr)); }/*T]*/`);

export const XM_KIT_DECL = on(`uniform float uStars; ${LOOK}`);
// The gamekeeper's cabin has a material of its own (h_kit.js).
export const XM_HUT_DECL = on(`uniform vec3 uWhich; uniform float uStars; ${LOOK}`);
export const XM_HUT = on(`if(inside<.5&&k<8.5){ float fine=texture(uT,vec3(vW.xz/2.1+vW.y*.21,5.)).a, broad=texture(uT,vec3(vW.xz/9.,5.)).b, c=smoothstep(.40,.62,N.y+(fine-.5)*.30); vec3 sc=xmK()*xmTint(.35)*(.72+.34*fine+.22*broad); alb=mix(alb,sc,c); sh=mix(sh,1.,c); }`);
export const XM_KIT = on(`if(uInside<.5){ float fine=texture(uT,vec3(vW.xz/2.1+vW.y*.21,5.)).a, ny=N.y; if(vC.r>2.*vC.g&&k>1.5&&k<2.5){ vec3 gn=normalize(cross(dFdx(vW),dFdy(vW))); if(dot(gn,cameraPosition-vW)<0.) gn=-gn; ny=gn.y; } /* a pumpkin's own normals point inward */ if(vW.x>700.) ny=abs(normalize(cross(dFdx(vW),dFdy(vW))).y)+.14; /* the village's steep thatch, and its street, whose own normals lean */ float c=smoothstep(.42,.66,ny+(fine-.5)*.35), grey=0.; vec3 warm=vec3(1.); float f3=texture(uT,vec3(vW.zx/5.3+.4,5.)).a;
      if(vW.x>700.) warm=vec3(mix(1.45,2.1,step(1.10,ny)));
      if(length(vW.xz-vec2(-346.,144.))<17.&&N.y>.7){ float fr=smoothstep(-349.,-346.,vW.x); /* the bank before the door lies in the wood's shade at dusk, which only the land's baked light knows: unshaded, its edge was a ruled curve */ warm=mix(mix(mix(vec3(.76,.78,.82),vec3(1.02,1.06,.98),fr),mix(vec3(.68,.77,.94),vec3(1.66,1.52,1.28),fr),uWhich.z),mix(vec3(.60,.68,.95),vec3(.40,.52,.66),fr),uWhich.y)*(.84+.32*f3)*mix(1.,.86+.28*texture(uT,vec3(vW.xz/13.,5.)).a,fr); c=max(c,smoothstep(.72,.80,N.y)); }
      if(abs(vW.x)<13.&&vW.z>-3.&&vW.z<21.){ /* the landing and the steps: deep at the sides, trodden down the middle, banked in the angle of every step */
        float f2=texture(uT,vec3(mat2(.79,.61,-.61,.79)*vW.xz/3.7+.2,5.)).a, lane=1.-smoothstep(1.0,3.2,abs(vW.x+.5*sin(vW.z*.9))+(f2-.5)*2.4); c*=(1.-.40*lane*smoothstep(.54,.68,fine*.5+f2*.5))*smoothstep(.9,2.6,vW.z+(f2-.5)*2.6); grey=lane; /* none blows in under the arch */
        if(N.z>.6&&vW.z<9.&&vW.y<.05) c=max(c,1.-smoothstep(.55,.80,fract(vW.y/${PLAN.steps.rise.toFixed(5)}+.002)+(f2-.5)*.9+lane*.30));
        float q=max(0.,1.-length(vW-vec3(0.,3.4,2.))/17.); warm*=mix(vec3(1.),vec3(.72,.88,1.04),min(1.,q*q*2.2)*c*(1.-uWhich.y-uWhich.z)); /* the hall's torches are orange enough to turn white snow pink */ }
      vec3 sc=xmK()*xmTint(.35)*(.90+.18*fine)*mix(vec3(1.),vec3(.74,.75,.80),grey); tint=mix(tint,sc/max(vC,vec3(.002)),c)*warm; sh=mix(sh,1.,c); }`);

export const XM_TREE_DECL = on(`uniform float uStars,uTuft; uniform vec3 uWhich; ${LOOK}`);
// The noise is read along two slanted lines through the world, not over the level plane: read there, a crown wore its snow in level stripes.
export const XM_TREE = on(`{ float broad=smoothstep(.48,.54,uLeafA.r/uLeafA.g), leaf=step(.5,vE.z)*step(vE.z,1.5), close=1.-smoothstep(9.,38.,d), fk=1.-smoothstep(40.,95.,d); vec2 pq=vec2(dot(vW,vec3(.80,.34,-.50)),dot(vW,vec3(.42,.66,.62)));
      float n=smoothstep(.28,.72,nz(pq*.31)*.30+nz(pq.yx*.83+.3)*.34+nz(pq*2.3+.7)*.36); float lum=dot(alb,vec3(.33)), avg=dot(uLeafA+uLeafB,vec3(.165)), tip=1.-smoothstep(.55,1.15,lum/max(avg,1e-3));
      if(leaf*broad>.5&&nz(pq*7.3)*.6+nz(pq.yx*17.)*.4>mix(.62,.47,close)) discard;
      if(leaf*uTuft>.5){ /* A bush is so dense that the sky baked into it is nearly nought: by that alone it carried no snow and turned black where this model took over from the far picture (XM_FARTREE), which has no such shade. So it is snowed by height, over the picture's own floor of rime; its noise is read over two upright planes, since along the slanted lines a bush's round side came out combed. */
        vec3 sk=vec3(vW.x,vW.y*.6,vW.z); float hl=clamp(vL.y/(length(vL)+.4),0.,1.), nn=smoothstep(.32,.68,nz(sk.xy*1.1)*.34+nz(sk.zy*1.1+.4)*.34+nz(sk.xy*3.3+.2)*.16+nz(sk.zy*3.3+.6)*.16), c=smoothstep(.46,.70,hl*.55+vSky*.35+N.y*.10+(nn-.5)*.62); vec3 sn=xmK()*xmTint(.42);
        alb=mix(mix(alb,sn*(.16+.21*tip),.88),sn*(.56+.24*tip+.16*nn),c*.95); lit=mix(lit,1.,.7+.2*c); thin*=1.-.5*c; }
      else if(leaf>.5){ float top=smoothstep(.34,.80,vSky*.85+N.y*.18);  alb=mix(alb,xmK()*xmTint(.6)*(.17+.24*tip),mix(.55,.75,broad)); /* rime on every twig: a broad crown is silver, not green */
        float c=smoothstep(.22,.78,top*1.25-.1+(n-.5)*mix(.8,1.1,close)*fk); alb=mix(alb,xmK()*xmTint(.4)*mix(.62,1.,top)*(1.+(n-.5)*.30*fk)*(.74+.36*tip),c*.95); lit=mix(lit,.40+.60*vSky,c*.5); thin*=1.-.5*c; }
      else { float c=max(smoothstep(.25,.6,N.y+(n-.5)*.5),.55*smoothstep(.52,.66,n)*smoothstep(.2,.7,dot(N,vec3(-.84,0.,-.54))))*smoothstep(.05,.4,vSky); alb=mix(alb,xmK()*xmTint(.35)*(.70+.5*n),c*.95); } }`);
export const XM_FARTREE_DECL = on(`uniform vec4 uXL[16],uXB[16]; precision highp sampler2DArray; uniform sampler2DArray uT; uniform float uStars; uniform vec3 uWhich; ${LOOK}`);
// The far picture of a tree carries its own snow (tools/xm_fartrees.mjs): over .70 a dot is snow, under .60 leaf or bark in its shade. A dot at the rim, thinned by the sky beside it, takes the value of its fullest neighbour: read as it stands it would draw a dark outline. Seen from above, the round top is snow broken by noise.
// Close to, one dot of the picture is a hand wide and a crown's outline smooth as torn paper: the picture is read a little to and fro, in the size of twigs. xmF: how much, by distance.
export const XM_FAREDGE = on(`if(vCap<.5&&vD<120.){ float w1=1.3*uFS[ki]*abs(vH), am=(1.-smoothstep(60.,120.,vD)); vec2 lq=vec2((vU.x-.5)*w1+vS*39.,vW.y); am*=max(vSm,smoothstep(-.06,.06,(-.05+1.3*vU.y)*uFS[ki]-uCR[ki].x+uCR[ki].y)); /* a trunk keeps its straight sides */ if(vSm<.5) am*=max(smoothstep(.12,.20,(-.05+1.3*vU.y)*uFS[ki]),smoothstep(.10,.16,abs(vU.x-.5)*1.3*uFS[ki])); /* so does one whose crown hangs to the ground */ vec4 e1=texture(uT,vec3(lq/2.1+.6,5.)), e2=texture(uT,vec3(lq.yx/.8+.1,5.)); pu=clamp(pu+(vec2(e1.a,e2.a)-.5)*am*.045+(vec2(e2.b*1.667,e1.b*1.667)-1.)*am*.02,mg,1.-mg); }`);
// The nearer model shades itself (lit, by the sky baked into it); the picture had no such shade, took too much of a low sun and stood paler and redder than the model that replaced it. uXL, per kind: light left in the crown's shade, light on its snow, share of the direct sun, how far the shade goes to the needles' blue-green; uXB: the bark, and how broken the snow lies; measured with tools/xm_fit.mjs. By 200 m it is let go: the Forest from the castle is as it was.
export const XM_FARTREE = on(`vec2 xl=vec2(1.); { float w0=1.3*uFS[ki]*abs(vH), f=1.-smoothstep(150.,240.,vD), n=.5; if(vCap<.5&&dth<smoothstep(mix(.55,.30,vSm),mix(.80,.55,vSm),(cameraPosition.y-vW.y)/max(vD,1.))) discard; /* from over it a tree is its round top alone: the upright picture shows there as a blade */
      vec2 lp=vCap>.5?vW.xz:vec2((vU.x-.5)*w0+vS*39.,vW.y); if(f>.01) n=mix(.5,smoothstep(.28,.72,texture(uT,vec3(lp/3.2,5.)).a*.40+texture(uT,vec3(lp.yx/1.2+.3,5.)).a*.34+texture(uT,vec3(lp/.43+.7,5.)).a*.26),f);
      float v1=v, rim=0.; vec2 q0=cell+pu/4.; if(vD<130.){ vec2 q=cell+pu/4., gx=dFdx(vU)/4., gy=dFdy(vU)/4., e=vec2(1.6/(4.*128.),0.); vec4 b=vec4(textureGrad(uFarT,q+e.xy,gx,gy).r,textureGrad(uFarT,q-e.xy,gx,gy).r,textureGrad(uFarT,q+e.yx,gx,gy).r,textureGrad(uFarT,q-e.yx,gx,gy).r); float lo=min(min(b.x,b.y),min(b.z,b.w)); if(lo<.30) v1=max(v,max(max(b.x,b.y),max(b.z,b.w))); } else rim=1.-smoothstep(.28,.36,v); if(vCap<.5) v1=max(v1,textureLod(uFarT,q0,2.).r-.04); /* a gap one dot wide inside the snow drew a black dot */
      float up=smoothstep(.15,.75,hf), snow=mix(smoothstep(.56,.74,v1),.25+.6*up,rim), far=smoothstep(80.,190.,vD), top=vCap>.5?1.-.55*rq*rq:mix(.55,1.,up), c=vCap>.5?clamp(top+(n-.5)*.7+.1,0.,1.):clamp(mix(snow,max(snow,.24+.42*up),far)+(n-.5)*.25+(n-.5-.12*f)*uXB[ki].w,0.,1.); vec3 sn=xmK()*xmTint(.42); float bark=step(v1,.42)*(1.-rim)*step(hf,.12)*step(vCap,.5); if(vCap<.5) c=mix(c,.16+.84*smoothstep(.30,.68,n)*(.45+.55*up),.5*(1.-bark)*smoothstep(.02,.10,hf)*(1.-smoothstep(95.,170.,vD))); /* the sheet's snow lies in two or three great patches, the model's on every spray */
      alb=mix(mix(max(alb,sn*.20),uXB[ki].rgb,bark),sn*top*(vCap>.5?mix(.66,.42,f)+mix(.26,.80,f)*smoothstep(.15,.95,sh):mix(.62+.42*smoothstep(.70,1.,v1),.86,max(rim,.4*far)))*(1.+(n-.5)*.35)*(.90+.2*fract(vS*7.7)),c*.95);
      if(vCap<.5&&vSm<.5){ float l=mix(mix(uXL[ki].x,uXL[ki].y,c),1.,bark), g=1.-smoothstep(155.,270.,vD); xl=mix(vec2(1.),vec2(l,l*l*uXL[ki].z),g); thin*=1.-.5*c*g; alb*=mix(vec3(1.),vec3(.82,1.04,1.18),uXL[ki].w*(1.-c)*(1.-bark)*g); }
      if(vCap<.5){ /* lit as one ball a crown has a pale cap and a black underside; its real sprays lie level all the way down and each carries snow */ float nw=1.-smoothstep(95.,170.,vD); N=normalize(N+vec3(0.,1.5*nw,0.)); alb*=mix(1.,.80+.62*smoothstep(.40,.92,v),nw*(1.-bark)); alb=max(alb,sn*nw*(1.-bark)*(vSm>.5?.22:.15+.24*smoothstep(.36,.60,v)+.14*(1.-smoothstep(.12,.17,(-.05+1.3*vU.y)*uFS[ki]))*(1.-smoothstep(.07,.12,abs(vU.x-.5)*1.3*uFS[ki])))); /* rime in the shade too, as on the model */ } }`);
// The dark sheet that closes the far Forest from above is snow-lit too: black, it showed as holes between white crowns, and its thinning rim as dots over the pale hill.
export const XM_DEEP_DECL = on(`uniform vec3 uWhich; uniform float uStars; ${LOOK}`);
export const XM_DEEP = on(`c=xmK()*xmTint(.6)*(.44+.10*n)*(mix(uSide,uUp,.8)*1.05+uSun*.32);`);
export const XM_MOUNT_DECL = XM_TREE_DECL;
export const XM_MOUNT = on(`{ float c=smoothstep(.40,.66,N.y+(t.b-.5)*.9+(t2.b-.5)*.5+.10*smoothstep(100.,400.,H)); alb=mix(alb,xmK()*xmTint(.3)*(.8+.4*t2.b),c*mix(.9,.45,fo)); }`);

// The lake frozen: dark ice swept bare in long tongues, wind-laid snow between them, cracks healed white.
export const XM_LAKE_DECL = on(`uniform vec3 uUp,uSide,uSun,uSunD,uWhich; uniform float uStars; ${LOOK} ${HASH} ${DRIFT} ${SPARK}`);
export const XM_LAKE = on(`{ float big=texture(uT,vec3(p*.011,5.)).b*1.667, mid=texture(uT,vec3(p*.031,5.)).a, fine=texture(uT,vec3(p/2.9,5.)).a, wide=texture(uT,vec3(p/530.+.2,5.)).b*1.667;
      vec2 q=vec2(dot(p,vec2(.84,.54)),dot(p,vec2(-.54,.84))); float tong=texture(uT,vec3(q*vec2(.006,.021),5.)).a; float cv=smoothstep(.42,.56,tong*.62+mid*.22+wide*.22+(fine-.5)*.12);
      vec3 dv=xmDrift(p,l,big,mid,fine); vec3 N=normalize(vec3(-dv.x*.7,1.,-dv.y*.7)); vec3 li=uUp*1.2+uSun*max(dot(N,uSunD),0.); vec3 sn=xmK()*xmTint(.15)*(.8+.4*dv.z)*li*3.1416*.62; sn*=1.+7.*xmSpark(p,vd,l);
      float cr=abs(texture(uT,vec3(p*.023+.4,5.)).a-.5), c2r=abs(texture(uT,vec3(p.yx*.061+.1,5.)).a-.52); float crack=(1.-smoothstep(.0,.004+.00002*l,cr))*.5+(1.-smoothstep(.0,.006,c2r))*.25*(1.-smoothstep(20.,90.,l));
      vec3 ice=c*.72+vec3(.30,.42,.52)*li*.05*(.5+mid); ice=mix(ice,sn*.8,crack*.6+.10*fine); c=mix(ice,sn,cv); }`);

// Where the snow lies and how trodden it is, for whatever else stands out there. depth: metres of snow over the land's own height; the ground the visitor sees and walks on IS the snow's top, so a thing that stands in it sinks by `depth`. trod: 0 untouched to 1 a beaten way.
const COVER = []; // [x0, x1, z0, z1, y]: roofed places outside the castle's own roof map
export const SNOW = { on: XMAS, G: null, cover: (x0, x1, z0, z1, y = 1e9) => COVER.push([x0, x1, z0, z1, y]), covered: (x, z, y) => COVER.some(c => x > c[0] && x < c[1] && z > c[2] && z < c[3] && y < c[4]),
  at(x, z) { const G = SNOW.G; if (!XMAS || !G) return { depth: 0, trod: 0, y: 0 }; const y = G.groundAt0(x, z); let trod = 0;
    for (const w of PLAN.ways || []) { const dx = w[2] - w[0], dz = w[3] - w[1], t = Math.max(0, Math.min(1, ((x - w[0]) * dx + (z - w[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - w[0] - dx * t, z - w[1] - dz * t); trod = Math.max(trod, Math.min(1, Math.max(0, (w[4] * 2 - d) / (w[4] || 1)))); }
    if (Math.abs(x) < 13 && z > 1 && z < 21) trod = 1; if (y < G.level + .2 || SNOW.covered(x, z, y) || G.roofs?.stoneAt?.(x, z)) return { depth: 0, trod, y };
    const drift = .75 + .35 * Math.sin((x * .84 + z * .54) * .17) + .15 * Math.sin(x * .33 - z * .41), wood = x < -330 ? .5 : 1; return { depth: (.30 * drift * wood) * (1 - trod) + .04 * trod, trod, y }; } };

// The snow before the front steps, drawn with the land's own paint and light: a sheet of another material there showed its edge over the land as torn dark patches. Its rim dips under the land.
export function snowApron(far, gx, z0, gz, height) {
  const land = far.lands[0], sheet = land.solids.children[1], { a, b } = land.head.grids[0], A = sheet.geometry.attributes, P = A.position, L = A.luv;
  const xs = Float32Array.from({ length: a }, (_, i) => P.getX(i * b)), zs = Float32Array.from({ length: b }, (_, j) => P.getZ(j)), at = (l, v) => { let i = 0; while (i < l.length - 2 && l[i + 1] <= v) i++; return [i, (v - l[i]) / (l[i + 1] - l[i])]; };
  const nx = 48, nz = 20, p = [], n = [], ck = [], lu = [], tu = [], ix = [];
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) { const x = -gx + 2 * gx * i / nx, z = z0 + gz * j / nz, [u, fu] = at(xs, x), [v, fv] = at(zs, z), o = u * b + v; const rim = i === 0 || i === nx || j === nz;
    const mix = (get) => (get(o) * (1 - fv) + get(o + 1) * fv) * (1 - fu) + (get(o + b) * (1 - fv) + get(o + b + 1) * fv) * fu;
    p.push(x, height(x, z) - (rim ? .12 : 0), z); const sx = height(x - .5, z) - height(x + .5, z), sz = height(x, z - .5) - height(x, z + .5), sl = Math.hypot(sx, 1, sz); n.push(...[sx, 1, sz].map(v => Math.round(127 * v / sl))); ck.push(255, 255, 255, land.head.grids[0].m); lu.push(...[L.getX, L.getY].map(g => Math.round(65535 * mix(k => g.call(L, k))))); tu.push(x, z);
    if (i < nx && j < nz) { const q = i * (nz + 1) + j; ix.push(q, q + nz + 1, q + nz + 2, q, q + nz + 2, q + 1); } }
  const m = new sheet.constructor(far.geoOf(new Float32Array(p), new Int8Array(n), new Uint8Array(ck), new Uint16Array(lu), new Float32Array(tu), new Uint32Array(ix)), sheet.material); m.frustumCulled = false; land.solids.add(m); return m; }
