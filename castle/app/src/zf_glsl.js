// The light every living thing under the trapdoor is seen by: the room's own baked light, and up to three flames near enough to glint in an eye.
export const HEAD_F = `precision highp float; precision highp int; precision highp sampler3D;
uniform sampler3D uA,uB; uniform vec3 uLo,uSz,uFire,uEye; uniform vec4 uWear; uniform sampler2D uNoise; uniform float uTime; uniform vec4 uTo[3]; uniform vec3 uToC;
float h1(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); }
float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float n2(vec2 p){ vec2 i=floor(p),f=p-i; return textureLod(uNoise,(i+f*f*(3.-2.*f)+.5)/256.,0.).r; }
float fbm(vec2 p){ return n2(p)*.5+n2(p*2.1+7.)*.27+n2(p*4.3+3.)*.15+n2(p*8.7)*.08; }
float flick(float s){ return 1.+.07*sin(uTime*7.3+s)*sin(uTime*3.1+s*1.7)+.035*sin(uTime*13.+s*2.3); }
vec3 tone(vec3 c){ float Y=dot(c,vec3(.3,.59,.11)); c=mix(c,vec3(Y)*vec3(1.06,1.,.90),.42*smoothstep(.35,2.2,Y)); c=pow(1.-exp(-c*1.5),vec3(1./2.2)); c=mix(c,c*c*(3.-2.*c),.55); float y=dot(c,vec3(.3,.59,.11)); c=max(vec3(0.),mix(vec3(y),c,1.10)); return c+(h1(gl_FragCoord.xy)-.5)/255.; }
/* rgb is the light on a face looking along N; D and the last number are where most of it comes from and how strong */
vec3 room(vec3 P,vec3 N,float wrap,out vec4 D){ vec3 p=clamp((P+N*.12-uLo)/uSz,0.,1.); vec4 A=texture(uA,p); float dl=length(A.xyz)+1e-4; vec3 L=A.xyz/dl; float E=dl+max(A.w,0.),held=E/(E+uWear.x); D=vec4(L,dl*held); return uFire*vec3(1.,.93,1.15)*(max(A.w,0.)*held*.62+dl*held*1.35*max(0.,(dot(N,L)+wrap)/(1.+wrap)))+vec3(.012,.014,.020); }
vec3 flames(vec3 P,vec3 N,float wrap){ vec3 s=vec3(0.); for(int i=0;i<3;i++) if(uTo[i].w>0.){ vec3 d=uTo[i].xyz-P; float q=dot(d,d); s+=uToC*uTo[i].w*flick(float(i)*3.)*max(0.,(dot(N,d)*inversesqrt(q)+wrap)/(1.+wrap))/(1.+q*.55); } return s; }
vec3 glints(vec3 P,vec3 N,vec3 V,float gloss){ vec3 s=vec3(0.); for(int i=0;i<3;i++) if(uTo[i].w>0.){ vec3 d=uTo[i].xyz-P; float q=dot(d,d); vec3 H=normalize(d*inversesqrt(q)+V); s+=uToC*uTo[i].w*flick(float(i)*3.)*pow(max(0.,dot(N,H)),gloss)*(gloss+8.)*.04/(1.+q*.25); } return s; }
`;
export const UNPACK = `in vec4 aN,aC; in vec2 aU; uniform vec3 uK,uO;`;
