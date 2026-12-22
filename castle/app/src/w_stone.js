// The castle's stone, worked out in the paint itself: no picture of a wall is stored, so nothing repeats and nothing is added to memory.
// Courses of uneven height, stones of uneven length, each with its own tone, tilt and worn corners; pale lime joints set back; weather by height and by the way a face looks.
// Everything at the size of a stone fades by how much wall one screen point covers (not by distance), so a wide window and a phone both stay still.
export const W_STONE = `
float wH(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
vec2 wH2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
// p: metres along the wall and up it. px: metres of wall under one screen point. kind: 0 rubble-coursed wall, 1 dressed work (larger, squarer, tighter joints).
// Gives back the slope of the surface (for the light), how much of the point is stone face (1) or joint (0), and three numbers that belong to the one stone.
void wCourse(vec2 p, float px, float kind, sampler2DArray T, out vec2 slope, out float face, out vec3 own, out vec2 inStone){
  float H=mix(.26,.46,kind), k0=floor(p.y/H), jit=mix(.56,.16,kind);
  float ya=(k0+(wH(vec2(k0,3.))-.5)*jit)*H, yb=(k0+1.+(wH(vec2(k0+1.,3.))-.5)*jit)*H, c=k0;
  if(p.y<ya){ c=k0-1.; yb=ya; ya=(c+(wH(vec2(c,3.))-.5)*jit)*H; } else if(p.y>=yb){ c=k0+1.; ya=yb; yb=(c+1.+(wH(vec2(c+1.,3.))-.5)*jit)*H; }
  float ch=yb-ya, L=ch*mix(1.1+1.7*wH(vec2(c,5.)),1.7+.9*wH(vec2(c,5.)),kind), xs=p.x/L+wH(vec2(c,7.))*9., i0=floor(xs), cj=c*1.37+11.;
  float xa=i0+(wH(vec2(i0,cj))-.5)*.6, xb=i0+1.+(wH(vec2(i0+1.,cj))-.5)*.6, id=i0;
  if(xs<xa){ id=i0-1.; xb=xa; xa=id+(wH(vec2(id,cj))-.5)*.6; } else if(xs>=xb){ id=i0+1.; xa=xb; xb=id+1.+(wH(vec2(id+1.,cj))-.5)*.6; }
  vec2 hs=vec2((xb-xa)*L,ch)*.5, q=vec2((xs-xa)*L,p.y-ya)-hs; vec3 h3=vec3(wH(vec2(id,c)),wH(vec2(id+17.,c)),wH(vec2(id,c+31.)));
  // now and then two thin stones lie where one would, or a long one is cut by an upright joint: the mason used what came to hand
  if(kind<.5&&h3.z>.72&&hs.y>.11){ float sp=(h3.y-.5)*.5*hs.y, up=step(sp,q.y), nh=mix((hs.y+sp)*.5,(hs.y-sp)*.5,up); q.y=q.y-mix(sp-nh,sp+nh,up); hs.y=nh; h3=fract(h3*7.31+up*.37+.11); }
  else if(kind<.5&&h3.x>.80&&hs.x>.3){ float sp=(h3.z-.5)*.5*hs.x, rt=step(sp,q.x), nh=mix((hs.x+sp)*.5,(hs.x-sp)*.5,rt); q.x=q.x-mix(sp-nh,sp+nh,rt); hs.x=nh; h3=fract(h3*5.17+rt*.53+.23); }
  float j=mix(.0055,.003,kind)*(.7+.9*h3.x), r=mix(.012+.045*h3.y*h3.y,.006,kind);
  float e=(texture(T,vec3(p*1.9,5.)).a-.5)*.020+(texture(T,vec3(p*6.3+.37,5.)).a-.5)*.009; e*=1.-.7*kind;
  vec2 a=abs(q)-(hs-j-r); float d=length(max(a,0.))+min(max(a.x,a.y),0.)-r+e;
  float b=mix(.007+.014*h3.z,.005,kind), aa=max(px*.8,.0012); face=1.-smoothstep(-b-aa,aa,d);
  vec2 g=(a.x>0.&&a.y>0.)?normalize(a):(a.x>a.y?vec2(1.,0.):vec2(0.,1.)); g*=sign(q);
  // the arris falls away into the joint; each face also leans its own way and swells a little, as a hand-dressed stone does
  slope=g*face*(1.-face)*4.*mix(.9,.6,kind)+((h3.xy-.5)*mix(.34,.10,kind)+q/hs*mix(.10,.03,kind)*(.4+h3.z))*face;
  own=h3; inStone=q/hs; }
`;
// The wall itself. Written into the castle's paint in place of the old tile (d_far.js, branch k<.5).
// It reads: vT (metres on the face), vW, N, alb (the builder's colour), big and mid (slow noises already read), uT. It sets alb, sl, sh.
export const W_WALL = `{
  float px=max(max(fwidth(vT.x),fwidth(vT.y)),1e-4), fs=1.-smoothstep(.035,.15,px), fm=1.-smoothstep(.25,1.6,px);
  vec2 slp; float face; vec3 own; vec2 ins; wCourse(vT,px,0.,uT,slp,face,own,ins);
  // the grain of the stone: one rough picture read at two sizes, shifted for every stone so that no two are alike
  vec4 g1=texture(uT,vec3(vT/1.15+own.xy*5.,2.)), g2=texture(uT,vec3(vT/.31+own.yz*3.,2.)); float grain=g1.b*.62+g2.b*.38;
  // slow change over the wall: beds of darker and lighter stone, patches of later repair, and the long wet marks that run down from above
  vec4 t2=texture(uT,vec3(vT.yx/31.,2.)); float patchy=texture(uT,vec3(vT/vec2(7.3,4.1)+.21,5.)).a, run=texture(uT,vec3(vT.x*.09,vT.y*.006,5.)).a, run2=texture(uT,vec3(vT.x*.31+.5,vT.y*.011,5.)).a;
  float north=smoothstep(-.2,.9,-N.x), lowness=smoothstep(22.,-6.,vW.y+big*22.);
  // each stone its own tone: most near the wall's colour, some paler and sandier, a few dark with iron, a few grey-green
  float tone=.72+.62*own.x*own.x+.25*(own.z-.5); vec3 hue=mix(vec3(1.),mix(vec3(1.16,1.02,.82),vec3(.80,.94,1.06),step(.5,own.y)),abs(own.y-.5)*1.1*(.4+.6*own.z)); hue=mix(hue,vec3(.62,.50,.42),step(.93,own.z)*.7);
  float rim=max(abs(ins.x),abs(ins.y)), pit=smoothstep(.30,.12,g2.b)*fs; vec3 stoneC=alb*mix(vec3(1.),hue*tone,fs)*(.86+.62*(grain-.33)*mix(.5,1.,fs))*(1.-.16*smoothstep(.55,1.,rim)*fs)*(1.-.45*pit);
  // lime in the joints: paler than the stone, greyed, and lying in the shade of the stones round it
  vec3 lime=mix(vec3(.46,.44,.39),alb*1.9,.4)*(.8+.4*g2.b); float jointShade=mix(.80,1.,face);
  alb=mix(mix(lime,stoneC,face),mix(lime,stoneC,.86),1.-fs);
  // weather
  float wet=smoothstep(.50,.74,run)*(.55+.45*smoothstep(.3,.7,run2)); alb*=1.-.40*wet*mix(.6,1.,north);
  float moss=smoothstep(.42,.72,patchy*.55+lowness*.5+north*.22+(grain-.5)*.5*fs+(1.-face)*.18*fs-.02*vW.y*.0)*(.25+.75*lowness)*(.5+.5*north); alb=mix(alb,vec3(.045,.066,.030)*(.6+.9*grain),moss*.72);
  float lich=smoothstep(.60,.70,texture(uT,vec3(vT/2.3+.6,5.)).a+(g1.b-.5)*.25*fs)*(1.-moss)*(1.-.6*north)*smoothstep(.35,.6,patchy+own.x*.2*fs); alb=mix(alb,mix(vec3(.36,.37,.30),vec3(.42,.36,.20),own.y),lich*.34);
  alb*=(.84+.34*smoothstep(.25,.75,patchy))*(.80+.40*t2.b)*(.80+.40*big);
  sh=mix(1.,jointShade,fs)*mix(1.,.80+.40*grain,fm);
  vec2 rough=(g1.rg-.5)*1.1+(g2.rg-.5)*1.3; sl=vec2(.5)-(slp*.85*fs+rough*.9*face*mix(.3,1.,fs))*.5; }
`;

// Photographs of real surfaces shipped with the castle (THIRD_PARTY.md). One file holds brightness and height as two grey squares side by side, and below them a small square of hue.
// Brightness and height go to the chip as a two-byte picture: half the memory of a coloured one, and the hue is far coarser than the stones.
const wPhoto = async (bytes, THREE, hue) => { const bm = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { colorSpaceConversion: 'none' }), n = bm.width >> 1, q = bm.height - n, c = document.createElement('canvas'); c.width = bm.width; c.height = bm.height; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0); bm.close();
  const a = x.getImageData(0, 0, n, n).data, b = x.getImageData(n, 0, n, n).data, rg = new Uint8Array(n * n * 2); for (let y = 0; y < n; y++) for (let i = 0; i < n; i++) { const o = (y * n + i) * 4, t = ((n - 1 - y) * n + i) * 2; rg[t] = a[o]; rg[t + 1] = b[o]; }
  const set = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t; }, T = set(new THREE.DataTexture(rg, n, n, THREE.RGFormat)); T.anisotropy = 4; if (!hue) { c.width = c.height = 1; return [T]; }
  const h = x.getImageData(0, n, q, q).data, hc = new Uint8Array(q * q * 4); for (let y = 0; y < q; y++) hc.set(h.subarray(y * q * 4, (y + 1) * q * 4), (q - 1 - y) * q * 4); c.width = c.height = 1; return [T, set(new THREE.DataTexture(hc, q, q, THREE.RGBAFormat))]; };
export async function wScans(stone, turf, THREE, floor) { const u = {}; if (floor) { const [a] = await wPhoto(floor, THREE, false); u.uF = { value: a }; } else u.uF = { value: new THREE.DataTexture(new Uint8Array([96, 128]), 1, 1, THREE.RGFormat) }; if (stone) { const [a, b] = await wPhoto(stone, THREE, true); u.uS = { value: a }; u.uSc = { value: b }; } if (turf) { const [a] = await wPhoto(turf, THREE, false); u.uG = { value: a }; } return u; }
// What the paint cannot know from one dot of wall: how far the nearest true corner is, how high the dot stands over the ground, and which stretch of wall it belongs to.
// Worked out once from the castle's own faces. A corner is true where no wall goes on past the face's edge in nearly the same plane: the facets of a round tower go on, a buttress edge does not.
export async function wEdges(geo, nq, groundAt, turn = async () => { }) { const P = geo.attributes.position, NO = geo.attributes.nor, CK = geo.attributes.ck, TU = geo.attributes.tuv, nv = P.count, E = new Float32Array(nv * 4), Q = [], cells = new Map(), CELL = 8;
  for (let v = 0; v < nv; v++) { E[v * 4] = E[v * 4 + 1] = 99; E[v * 4 + 2] = P.getY(v) - groundAt(P.getX(v), P.getZ(v)); E[v * 4 + 3] = .5; }
  for (let i = 0; i < nq; i++) { const j = i * 4, N = [NO.getX(j), NO.getY(j), NO.getZ(j)], kind = Math.round(CK.getW(j) * 255); if (kind > 1 || Math.abs(N[1]) > .35) continue; const tl = Math.hypot(N[0], N[2]), T = [N[2] / tl, -N[0] / tl]; let u0 = 1e9, u1 = -1e9, y0 = 1e9, y1 = -1e9, cx = 0, cz = 0; for (let v = j; v < j + 4; v++) { const u = TU.getX(v), y = P.getY(v); u0 = Math.min(u0, u); u1 = Math.max(u1, u); y0 = Math.min(y0, y); y1 = Math.max(y1, y); cx += P.getX(v) / 4; cz += P.getZ(v) / 4; }
    const q = { i, j, N, T, u0, u1, y0, y1, cx, cz, uc: cx * T[0] + cz * T[1], d: N[0] * P.getX(j) + N[1] * P.getY(j) + N[2] * P.getZ(j), wall: kind === 0, g: Q.length }; Q.push(q); const hw = (u1 - u0) / 2 + .3, ax = Math.abs(T[0]) * hw + .3, az = Math.abs(T[1]) * hw + .3; for (let a = Math.floor((cx - ax) / CELL); a <= Math.floor((cx + ax) / CELL); a++) for (let b = Math.floor((cz - az) / CELL); b <= Math.floor((cz + az) / CELL); b++) { const k = a * 4096 + b; let l = cells.get(k); if (!l) cells.set(k, l = []); l.push(q); } }
  const root = (q) => { while (Q[q.g] !== q) q = Q[q.g]; return q; }, on = (q, x, y, z) => { const l = cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)); if (!l) return null; for (const o of l) { if (o === q || o.N[0] * q.N[0] + o.N[1] * q.N[1] + o.N[2] * q.N[2] < .8) continue; if (y < o.y0 - .05 || y > o.y1 + .05) continue; if (Math.abs(o.N[0] * x + o.N[1] * y + o.N[2] * z - o.d) > .22) continue; const u = x * o.T[0] + z * o.T[1]; if (u > o.u0 - .06 && u < o.u1 + .06) return o; } return null; };
  let n = 0; for (const q of Q) { if (++n % 400 === 0) await turn('far: corners'); const hw = (q.u1 - q.u0) / 2; for (const s of [0, 1]) { const du = (s ? 1 : -1) * (hw + .3), x = q.cx + q.T[0] * du, z = q.cz + q.T[1] * du; let go = 0, hit = null; for (const f of [.2, .5, .8]) { const o = on(q, x, q.y0 + (q.y1 - q.y0) * f, z); if (o) { go++; hit = o; } } if (hit) { const a = root(q), b = root(hit); if (a !== b) b.g = a.g; } if (go === 0 && q.wall && q.y1 - q.y0 > 1.2) for (let v = q.j; v < q.j + 4; v++) E[v * 4 + s] = s ? q.u1 - TU.getX(v) : TU.getX(v) - q.u0; } }
  for (const q of Q) { const r = root(q), t = (Math.sin(r.i * 12.9898) * 43758.5453) % 1; for (let v = q.j; v < q.j + 4; v++) E[v * 4 + 3] = Math.abs(t); }
  /* sixteen bits each: corner distances up to 8 m, height from 8 m under to 128 m over the ground */ const W = new Uint16Array(nv * 4), cl = (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535); for (let v = 0; v < nv; v++) { W[v * 4] = cl(E[v * 4] / 8); W[v * 4 + 1] = cl(E[v * 4 + 1] / 8); W[v * 4 + 2] = cl((E[v * 4 + 2] + 8) / 136); W[v * 4 + 3] = cl(E[v * 4 + 3]); } geo.setAttribute('we', new (geo.attributes.luv.constructor)(W, 4, true)); }
// The wall from the photograph: two readings of it at different sizes, one mirrored, chosen patch by patch and stone by stone (the higher stone wins), so the eye finds no repeat.
// Over it: dressed corner stones, a plinth, and the weather. Colours here are the stone's own; all light comes later from the shared sun, sky and baked values.
export const W_WALL2 = `{
  float px=max(max(fwidth(vT.x),fwidth(vT.y)),1e-4), fs=1.-smoothstep(.035,.15,px), mag=1.-smoothstep(.0008,.004,px), above=vE.z*136.-8.;
  float m=texture(uT,vec3(vT/vec2(5.3,3.7)+.13,5.)).a; vec2 ua=vT/2.3, ub=vec2(-vT.x,vT.y)/4.1+vec2(.37,.61); vec2 sa=texture(uS,ua).rg, sb=texture(uS,ub).rg; float w=smoothstep(-.10,.10,(m-.56)*1.5+(sb.g-sa.g)*.22); vec2 sc=mix(sa,sb,w); vec3 hue=mix(texture(uSc,ua).rgb,texture(uSc,ub).rgb,w)*2.;
  float h=sc.g, l=sc.r*sc.r/.231; l=min(l,1.45+(l-1.45)*.35); /* lime that glares under the moon is no older than last year */ l=mix(l,1.,.30*smoothstep(.004,.03,px));
  /* from sixty metres the photograph's stones are smaller than a dot and the wall went to one flat tone, though a course is still several dots high. So there each stone of each course has a tone of its own, reckoned from where it lies and not read from the photograph: nothing repeats along the wall, and it is gone before a course is two dots high, where it would crawl */
  float fk=smoothstep(.02,.055,px)*(1.-smoothstep(.11,.22,px)), cr=floor(vT.y/.44), cs=floor(vT.x/.78+fract(cr*.618)*3.1); vec2 far2=textureLod(uT,vec3(cs*.137+cr*.031,cr*.291+cs*.017,5.),0.).aa; l*=1.+fk*clamp((far2.x-.5)*1.1,-.2,.2);
  vec2 tx=dFdx(vT), ty=dFdy(vT); float hx=dFdx(h), hy=dFdy(h), det=tx.x*ty.y-tx.y*ty.x; vec2 gh=abs(det)>1e-12?vec2(hx*ty.y-hy*tx.y,tx.x*hy-ty.x*hx)/det:vec2(0.);
  vec4 g2=texture(uT,vec3(vT/.31,2.)); float patchy=texture(uT,vec3(vT/vec2(7.3,4.1)+.21,5.)).a, run=texture(uT,vec3(vT.x*.09,vT.y*.006,5.)).a;
  /* dressed stones: long and short by turns up every true corner, and a plinth of large blocks under every wall */
  float aa=px*.8+.002, crs=vT.y/.44, row=floor(crs), par=mod(row+floor(atan(N.z,N.x)/1.5708+.5),2.), qd=min(vE.x,vE.y)*8., ql=mix(.33,.60,par), quoin=1.-smoothstep(ql-aa,ql+aa,qd), pl=1.-smoothstep(.92-aa,.92+aa,above+(m-.5)*.0);
  float pr=floor(above/.46), pu=vT.x/1.05+mod(pr,2.)*.5, dress=max(quoin,pl), jn=mix(min(min(fract(crs),1.-fract(crs))*.44,abs(qd-ql)),min(min(fract(above/.46),1.-fract(above/.46))*.46,min(fract(pu),1.-fract(pu))*1.05),pl*(1.-quoin)), jd=(1.-smoothstep(.006,.006+aa,jn))*dress*(1.-smoothstep(.1,.5,px));
  l=mix(l,(.55+.45*l)*1.16,dress); h=mix(h,.62+.1*h,dress); hue=mix(hue,mix(hue,vec3(1.03,1.,.95),.5),dress); gh*=1.-.75*dress;
  float north=smoothstep(-.2,.9,-N.x), lowness=smoothstep(9.,0.,above+big*5.), joint=max(1.-smoothstep(.10,.34,h),jd);
  float nearK=1.-smoothstep(.012,.07,px); alb=alb*l*mix(vec3(1.),hue,mix(.46,.72,nearK))*mix(mix(vec3(1.12),vec3(1.05,1.09,1.17)*1.21,step(.5,uStars)),vec3(1.),nearK) /* far off under the moon the stone goes blue-silver; by day it only lightens */*(.90+.20*g2.b*fs)*mix(1.,.72+.56*g2.b,mag)*(1.-.45*jd);
  /* each stretch of wall and each tower has its own tone; rain has run down it in broad bands; the foot is dark and the top is bleached */
  alb*=(.97+.06*vE.w)*mix(vec3(1.015,1.,.975),vec3(.985,1.,1.02),fract(vE.w*7.31));
  float band=texture(uT,vec3(vT.x*.023+vE.w,vT.y*.0021,5.)).a, wet=smoothstep(.50,.74,run)*(.55+.45*smoothstep(.3,.7,m)); alb*=(1.-.40*wet*mix(.6,1.,north))*(.80+.40*smoothstep(.3,.7,band));
  alb*=mix(.60,1.,smoothstep(-.2,3.2,above+(patchy-.5)*2.))*(1.+.22*smoothstep(7.,38.,above+(band-.5)*16.));
  float moss=smoothstep(.42,.72,patchy*.55+lowness*.5+north*.22+joint*.22*fs+(g2.b-.5)*.3*fs)*(.25+.75*lowness)*(.5+.5*north); alb=mix(alb,vec3(.045,.066,.030)*(.6+.9*g2.b),moss*.72);
  alb=mix(alb,vec3(.060,.050,.036)*(.6+.8*g2.b),.55*smoothstep(.34,.0,above+(g2.b-.5)*.2)); /* earth thrown up by the rain */
  alb*=(.84+.34*smoothstep(.25,.75,patchy))*(.80+.40*big);
  float lip=smoothstep(.90,.94,above)*(1.-smoothstep(.97,1.03,above))*(1.-smoothstep(.2,.8,px)); /* the plinth's weathered top catches the sky */
  sh=mix(1.,.66+.46*smoothstep(.05,.5,h),fs)*(1.+.5*lip);
  /* a height picture enlarged past its dots lights as flat facets, so close up the grain takes over part of the relief */
  sl=vec2(.5)-(clamp(gh*.045,-1.5,1.5)*fs*mix(1.,.4,mag)+(g2.rg-.5)*mix(.5,1.3,mag)*fs)*.5; }
`;
// Dressed stone for the parts of the model marked as such (the door's surround): the mason's courses from code, the stone's own surface from the photograph.
export const W_DRESS = `{ float px=max(max(fwidth(vT.x),fwidth(vT.y)),1e-4), fs=1.-smoothstep(.035,.2,px); vec2 slo,ins; float face; vec3 own; wCourse(vT,px,1.,uT,slo,face,own,ins); vec2 sc=texture(uS,vT/2.9).rg; float l=sc.r*sc.r/.231; l=(.5+.5*min(l,1.6))*1.1;
  alb*=l*mix(vec3(1.),texture(uSc,vT/2.9).rgb*2.,.45)*mix(1.,.80+.34*own.x,fs); sh=mix(1.,mix(.62,1.,face),fs); sl=vec2(.5)-slo*.6*fs*.5; }
`;
// Round every window: a dressed surround with a hood over the head and a sill under the foot, and the glass set back, so that from the side the far jamb's stone shows inside the opening.
export const W_WIN = `vec3 wn=vec3(vQ.z,0.,vQ.w); float dz=max(.08,dot(V,wn)); vec2 q2=vQ.xy+vec2(-(V.x*vQ.w-V.z*vQ.z),-V.y)*(.30/dz); float d2=openAt(q2,vI.xy,vI.z), isDoor=step(3.5,ty)*step(ty,4.5), rv=step(d2,0.)*step(.02,d)*(1.-isDoor);
  float head=step(vI.y-vI.x*.5,vQ.y), hood=smoothstep(-.225,-.20,d)*(1.-smoothstep(-.165,-.14,d))*head, under=smoothstep(-.14,-.12,d)*(1.-smoothstep(-.10,-.06,d))*head, sill=step(vQ.y,0.)*smoothstep(-.10,-.07,vQ.y), below=step(vQ.y,-.07);
  float lit=.7+.6*max(dot(wn,uSunD),0.)*dot(uSun,vec3(.33)); vec3 stone=vec3(.150,.143,.128)*(uSide*1.5+uUp*.9)*lit*(1.+.55*hood+.45*sill)*(1.-.40*under)*(1.-.35*below)*(.82+.18*smoothstep(-.02,-.10,d))+warm*on*.025;
  vec3 c=mix(mix(stone,tr,isDoor),gl+warm*on*body*2.5,glass*(1.-bar*.93)); c=mix(c,vec3(.115,.108,.098)*(uSide*1.4+uUp*.4)*(.55+.45*smoothstep(0.,.3,d))+warm*on*.75,rv*(1.-far));`;
// Old slates: no two the same grey, rain marks down the slope, pale lichen in spots. Added to the roof paint, which keeps its own slate pattern.
export const W_ROOF = `{ float px=max(fwidth(vT.x),fwidth(vT.y)), fs=1.-smoothstep(.04,.3,px); vec4 g=texture(uT,vec3(vT/1.3,2.)); float run=texture(uT,vec3(vT.x*.17,vT.y*.013,5.)).a; alb*=mix(1.,.76+.5*g.b,fs)*(.80+.40*smoothstep(.3,.7,run)); alb=mix(alb,vec3(.20,.205,.17),smoothstep(.62,.70,g.b)*.35*fs); sl=mix(sl,sl+(g.rg-.5)*.35,fs); }`;
