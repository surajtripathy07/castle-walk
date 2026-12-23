// Stone with depth, for the places marked `real` in theme.js: courses laid out by number so no two metres are alike, each stone its own piece of a scan.
export const HEWN = `
#ifndef REAL
#define PAINTED -1.
#else
#define PAINTED 1.5 // sheets below this are the painted wall and floor, which hewn stone never shows
#define uFire (uFire*vec3(.98,1.09,1.12)) // whiter than the plain places' flames, which turn grey stone brown
uniform sampler3D uOcc; uniform highp sampler2DArray uScan; uniform vec3 uOcL,uOcZ; uniform float uOcH; uniform vec4 uWalk;
vec4 h4(vec2 p){ vec4 q=fract(vec4(p.xyxy)*vec4(.1031,.1030,.0973,.1099)); q+=dot(q,q.wzxy+33.33); return fract((q.xxyz+q.yzzw)*q.zywx); }
float edge(float i,float s,float j){ return i+j*(h4(vec2(i,s)).x-.5); }
void span(float x,float s,float j,out float i,out vec2 e){ i=floor(x); e=vec2(edge(i,s,j),edge(i+1.,s,j)); if(x<e.x){ i-=1.; e=vec2(edge(i,s,j),e.x); } else if(x>e.y){ i+=1.; e=vec2(e.y,edge(i+1.,s,j)); } }
struct Hewn { vec3 alb; vec2 n; float ao, face, rough; };
Hewn hewn(vec2 Q,vec2 gX,vec2 gY,vec3 base,bool flag,float worn){ Hewn o; vec2 pw=vec2(length(vec2(gX.x,gY.x)),length(vec2(gX.y,gY.y))); /* seen along a wall a dot covers far more stone one way than the other: each joint fades by its own width, the grain by what four samples in a row still hold */ float px=max(min(pw.x,pw.y),max(pw.x,pw.y)*.3); vec2 size=flag?vec2(1.02,.78):vec2(.58,.31);
 vec4 big=textureLod(uScan,vec3(Q*.17,1.),log2(px*87.)+2.5), mid=textureLod(uScan,vec3(Q*.61+.3,0.),max(3.,log2(px*312.)+2.)); /* these two are read blurred, so one look-up does; left to itself the card takes several along a wall */
 vec2 p=Q+(flag?(mid.rg-.5)*.030:(n2(Q*2.3)-.5)*vec2(.018,-.015)+(mid.rg-.5)*.026); float r,c; vec2 ey,ex; span(p.y/size.y,flag?91.:17.,.42,r,ey); vec4 row=h4(vec2(r,5.)); float w=size.x*(.78+.55*row.y); span(p.x/w+row.x*9.,r,.62,c,ex); vec4 h=h4(vec2(c+3.,r+40.)), g=h4(vec2(r+71.,c+19.));
 vec2 lo=vec2((ex.x-row.x*9.)*w,ey.x*size.y), hi=vec2((ex.y-row.x*9.)*w,ey.y*size.y), mdl=(lo+hi)*.5, q=p-mdl, e=(hi-lo)*.5-abs(q), sg=sign(q);
 float R=flag?.022:.040; vec2 v=max(R-e,0.); float L=length(v), d=R-L; vec2 dir=L>1e-4?v/L:vec2(0.); if(e.x>=R&&e.y>=R) d=min(e.x,e.y); dir*=sg; bool upr=e.x<e.y; float pj=upr?pw.x:pw.y, few=pj/(upr?w:size.y), keep=(1.-smoothstep(.10,.50,few))*mix(.62,1.,smoothstep(.05,.008,pj));
 float full=flag?.55:smoothstep(.25,.75,mid.b*.7+row.z*.5), j=(flag?.0025:.0035)+(flag?.004:.006)*h.w*(.6+.4*mid.b), near=1.-smoothstep(.006,.030,pj); float face=1.-(1.-smoothstep(j-pj*.6,j+.007+pj,d))*keep; float B=flag?.016+.02*g.x:.030+.03*g.x, t=clamp((d-j)/B,0.,1.);
 vec2 fl=vec2(g.y<.5?-1.:1.,g.z<.5?-1.:1.); float sc=flag?.80:.46, soft=flag?1.:1.5, blur=flag?.0015:.0050; /* read a little out of focus: sharp, the scan's pits look like coral */ vec4 s=textureGrad(uScan,vec3(p*sc*fl+h.xy*5.,flag?1.:0.),gX*sc*fl*soft+vec2(blur,0.),gY*sc*fl*soft+vec2(0.,blur));
 float rough_=flag?mix(1.,.30,worn):1.; o.n=((s.rg-.5)*2.*fl*(flag?.50:.46+.56*g.y*g.y)*rough_+dir*(1.-t)*(1.-t)*(flag?.55:.62)*face*near+(h.xy-.5)*(flag?.045:.12)+q/(hi-lo)*(flag?.05:.11))*(1.-smoothstep(.02,.09,px)*.8);
 float tone=mix(mix(flag?.70:.66,flag?1.26:1.36,h.z),1.,smoothstep(.35,1.,max(pw.x/w,pw.y/size.y))); vec3 hue=mix(vec3(1.07,1.,.90),vec3(.92,.985,1.07),g.w); float grain=flag?mix(.55,1.42,s.a)*mix(.80,1.16,s.b):mix(.74,1.24,s.a)*mix(.88,1.10,s.b);
 o.alb=base*tone*hue*mix(grain,1.,smoothstep(.02,.10,px)*.6)*(.62+.72*big.b); o.alb=mix(base*mix(vec3(.42,.40,.38),vec3(.95,.92,.85),full)*(.55+.8*s.a)*(.62+.72*big.b),o.alb,face);
 float chip=smoothstep(.30,.12,s.b)*(1.-t*.7); o.alb*=1.-.35*chip*near; o.face=face; o.ao=mix(mix(.30,.82,full),1.,face)*mix(1.,mix(mix(.66,.86,full),1.,t),near); o.rough=clamp(.9-.5*worn+.5*(.5-s.b)+.3*(1.-face),.15,1.); return o; }
#endif
`;
