// The lawn: one colour function shared by the ground's paint and by every blade, and blades in three rings tied to the ground.
// A blade takes the ground's colour at its root and the ground's own baked light, and each one shrinks into the ground at its own distance, so there is no line where the blades stop.
// Colours are the grass's own; all light comes from the shared sun, sky and baked values, so the same lawn holds at any hour.

// soft: a blade asks for the ground's colour a little blurred, or one rooted on a dark dot would be a dark blade.
// big, mid, grb, g2b: the slow tone values the ground paint already has. n1: slow noise that marks where the grass stands long.
export const W_LAWN = `uniform sampler2D uG,uF,uShade,uWood; uniform vec4 uShadeR; uniform float uStars;
  /* x: the trees' shade at this spot, y: how far inside the Forest it is (clearings count as inside) */
  vec2 wWoodAt(vec2 p){ vec2 su=(p-uShadeR.xy)/uShadeR.zw; float in_=step(0.,su.x)*step(su.x,1.)*step(0.,su.y)*step(su.y,1.); return vec2(texture2D(uShade,su).r,texture2D(uWood,su).r)*in_; }
  /* pools where the sun or moon comes down between the crowns: a slow noise places them, a leaf-sized one cuts their edge, so they read as light through leaves; fewer where the shade is deep */
  float wPool(vec2 p,float sd){ float slow=texture(uT,vec3(p/23.+.37,5.)).a, mid=texture(uT,vec3(p/5.3+.11,5.)).b*1.667, leaf=texture(uT,vec3(p/.9+.5,5.)).a; float e=.46+.10*sd; return smoothstep(e,e+.08,slow*.62+mid*.38)*smoothstep(.31,.43,leaf*.55+mid*.45); }
  /* The baked light under the model's Forest holds neither sky nor moon, in the clearings as little as under the crowns. Inside the Forest the light is made here: full under open sky, pools under the trees, and a share of the sky everywhere. */
  vec4 wWoodLight(vec4 a,float sd,float wood,float pool){ float open=1.-smoothstep(.06,.40,sd); a.gba=mix(a.gba,vec3(max(open,pool*1.5)),wood); /* over 1: the sky's share is small under the crowns, and a pool must still stand out from it */ a.r=mix(a.r,mix(.5,1.,open),wood); return a; }
  float wLong(float n1,float g2b){ return smoothstep(.50,.64,n1*.7+g2b*.45); }
  vec3 wLawn(vec2 p,float big,float mid,float grb,float g2b,float n1,float soft){ float long_=wLong(n1,g2b); vec2 ga=texture(uG,p/.93,soft).rg, gb=texture(uG,vec2(p.y,-p.x)/6.7+.37,soft*.5).rg; float l=(ga.r*ga.r/.124)*(.40+.60*gb.r*gb.r/.124);
    /* the old lawn's muted, uneven tones: olive to straw, and nothing here is one green */
    vec3 c=mix(vec3(.046,.070,.026),vec3(.124,.120,.058),clamp(big*1.5-.25,0.,1.))*(.3+grb*1.35)*(.4+g2b*.95)*(.7+.6*mid);
    c*=mix(1.,l,.72); c=mix(c,c*vec3(.80,.90,.78),long_); /* long grass shades itself: darker and greyer */
    c=mix(c,vec3(.118,.108,.066)*(.5+.6*l),.55*smoothstep(1.25,2.4,l)*(1.-.5*long_)); /* dry bents among the green */
    float bare=smoothstep(.58,.74,(1.-gb.g)*.55+(1.-n1)*.42+(.5-grb)*.3)*(1.-long_); c=mix(c,vec3(.078,.064,.046)*(.55+.5*l),bare*.8); /* worn through to the earth */
    float mown=(1.-long_)*(1.-smoothstep(120.,200.,length(p))); c*=1.+.07*mown*(smoothstep(-.3,.3,sin(dot(p,vec2(.94,.34))*1.31))-.5); /* the scythe went up and down */
    c*=1.+.05*sin(dot(p,vec2(.11,.07))-uTime*.6+n1*6.)*(.3+.7*long_);
    c*=mix(vec3(1.14),vec3(1.24,1.42,1.16),step(.5,uStars)); return mix(c,vec3(dot(c,vec3(.3,.55,.15)))*vec3(.93,1.,1.04),.08*step(.5,uStars)); } /* by moonlight the eye loses most of the green */
`;
// Under the trees (far.shade from the trees' builder: 0 open lawn, 1 deep shade; nothing given = 0 everywhere) the lawn gives way, in patches, to dark earth with needle and leaf litter, moss, and the dark lines of roots.
// The rim is broken by the ground's own slow tones, so no line shows where the Forest begins.
export const W_FLOOR = `float wWd=0.,wL=1.; if(uShadeR.z>1.5){ /* no shade given: one uniform test, no readings */ vec2 wd=wWoodAt(vW.xz); wWd=wd.y; float sd=wd.x; if(wWd>.003||sd>.004){
    float fl=smoothstep(.22,.70,sd+(mid-.5)*.55+(gr.b-.5)*.35+(g2.b-.5)*.25)*step(.004,sd);
    vec2 fu=vW.xz/1.5; vec2 f1=texture(uF,fu).rg, f2=texture(uF,vec2(vW.z,-vW.x)/5.3+.31).rg; float l=(f1.r*f1.r/.14)*(.55+.45*f2.r*f2.r/.14);
    /* the photographed litter: dry leaves, needles and twigs, tan where a leaf lies face up and dark in the gaps between */
    vec3 lit=mix(vec3(.31,.165,.07),vec3(.58,.37,.16),smoothstep(.5,1.7,l))*l;
    wL=l; vec3 earth=vec3(.062,.050,.038)*(.5+.6*gr.b)*(.6+.5*f2.r*f2.r/.14);
    float cov=smoothstep(.30,.52,g2.a*.55+mid*.45+(f2.g-.5)*.3); vec3 fc=mix(earth,lit,cov);
    /* moss lies in banks where the crowns are thickest, which is about the trunks, and over the lines of the roots */
    float root=1.-smoothstep(.0,.06,abs(g2.a-.5)+abs(mid-.52)*.4); float moss=max(smoothstep(.60,.84,sd+(g2.b-.5)*.55+(big-.5)*.3),root*.8)*smoothstep(.25,.6,sd); moss*=smoothstep(.2,.55,f2.g+.25*root);
    fc=mix(fc,vec3(.060,.125,.036)*(.55+.9*f1.r*f1.r/.14*.5+.45*f2.g),moss*.9); fc*=1.-.35*root*(1.-moss);
    gc=mix(gc,fc,fl);
    /* the litter's own relief, read from the photograph's height: it only shows where light strikes it, and near the eye */
    float e=.0052, hx=texture(uF,fu+vec2(e,0.)).g-f1.g, hz=texture(uF,fu+vec2(0.,e)).g-f1.g, rel=fl*cov*(1.-.7*moss)*(1.-smoothstep(5.,13.,d));
    sl=mix(sl,clamp(vec2(.5)+vec2(hx,hz)*2.6,0.,1.),rel); gc*=mix(1.,.72+.56*f1.g,rel);
    a=wWoodLight(a,sd,wWd,wPool(vW.xz,sd)*fl); } }`;
// The ways through the Forest lie under a gap in the crowns: some moon reaches them.
export const W_WAYLIGHT = 'if(wWd>.003){ gc=mix(gc,vec3(.135,.100,.068)*(.45+.6*wL),ww*wWd*.8); /* in the Forest the way is trodden earth, not the lawns\' gravel */ a.gba=max(a.gba,vec3(.7*ww*wWd)); }';
// uWood: made once from the trees' shade when it arrives (the Forest as one mass, its clearings filled in). uFoot: the ground under the eye, for the low mist.
export const wShade = (THREE) => { const t = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); t.needsUpdate = true; return { uShade: { value: t }, uWood: { value: t }, uShadeR: { value: new THREE.Vector4(0, 0, 1, 1) }, uFoot: { value: -1e4 } }; };
// Beside a wall the baked light falls to nothing and the ground went black; the sky still reaches a wall's foot, so the dark stops short of black.
export const W_FOOT = 'a.r=max(a.r,.26);';
// The baked light still holds the shadow of the model's own front steps, which are not drawn (the grounds build their own, shorter): it lay as a black strip on the ground at the foot of the new steps.
export const W_STEPFOOT = 'if(vK>1.5){ float sf=(1.-smoothstep(11.,13.5,abs(vW.x)))*smoothstep(7.6,8.3,vW.z)*(1.-smoothstep(10.2,11.6,vW.z)); a=mix(a,max(a,vec4(.85)),sf); }';
export const W_LAWN_AT = 'vW.xz,big,mid,gr.b,g2.b,texture(uT,vec3(vW.xz/53.+.31,5.)).a,0.';

// The Forest as one mass: the trees' shade with its gaps closed (grown by some 50 m, then shrunk by as much), so a clearing is inside and the lawn at the rim is not. A quarter of the shade's own dots is enough.
export function wWood(shade, THREE) { const src = shade.tex.image.data, n = shade.tex.image.width, m = n >> 1, R = 3, a = new Float32Array(m * m), b = new Float32Array(m * m), pass = (from, to, grow) => { for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let v = grow ? 0 : 1; for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { if (di * di + dj * dj > R * R + 1) continue; const q = from[Math.max(0, Math.min(m - 1, j + dj)) * m + Math.max(0, Math.min(m - 1, i + di))]; v = grow ? Math.max(v, q) : Math.min(v, q); } to[j * m + i] = v; } };
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) a[j * m + i] = (src[2 * j * n + 2 * i] + src[2 * j * n + 2 * i + 1] + src[(2 * j + 1) * n + 2 * i] + src[(2 * j + 1) * n + 2 * i + 1]) / 1020 > .45 ? 1 : 0;
  pass(a, b, true); pass(b, a, false); const d = new Uint8Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { let v = 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) v += a[Math.max(0, Math.min(m - 1, j + dj)) * m + Math.max(0, Math.min(m - 1, i + di))]; d[j * m + i] = Math.round(255 * v / 9); }
  const t = new THREE.DataTexture(d, m, m, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; const [x0, z0, x1, z1] = shade.rect;
  return { tex: t, at: (x, z) => { const i = Math.floor((x - x0) / (x1 - x0) * m), j = Math.floor((z - z0) / (z1 - z0) * m); return i < 0 || j < 0 || i >= m || j >= m ? 0 : d[j * m + i] / 255; } }; }

const RINGS = [{ st: .2, fade: 6, slack: 1.5, size: [.17, .15] }, { st: .7, fade: 13, slack: 3, size: [.20, .16] }, { st: 2.2, fade: 30, slack: 6, size: [.24, .22] }];

export function wGrass(api, { THREE, hsh, land, maxG }) { const { S, cam, mat, COMMON, OUT, U } = api, sheet = land.solids.children[1], body = sheet.material, { a, b } = land.head.grids[0], P = sheet.geometry.attributes.position, LU = sheet.geometry.attributes.luv;
  // The ground's grid is uneven in metres but straight, and its light picture steps evenly by grid line: a blade finds its place in the light picture from the two lists of lines.
  const xs = Float32Array.from({ length: a }, (_, i) => P.getX(i * b)), zs = Float32Array.from({ length: b }, (_, j) => P.getZ(j)), us = Float32Array.from({ length: a }, (_, i) => LU.getX(i * b)), vs = Float32Array.from({ length: b }, (_, j) => LU.getY(j));
  const find = (L, v) => { let lo = 0, hi = L.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (L[m] <= v) lo = m; else hi = m; } return lo + Math.min(1, Math.max(0, (v - L[lo]) / (L[hi] - L[lo]))); }, lerp = (L, f) => { const i = Math.min(L.length - 2, Math.floor(f)); return L[i] + (L[i + 1] - L[i]) * (f - i); };
  const cap = RINGS.map(r => Math.ceil(Math.PI * (r.fade + r.slack) ** 2 / (r.st * r.st) * 1.04)), first = cap.map((_, i) => cap.slice(0, i).reduce((s, v) => s + v, 0)), total = first[2] + cap[2], gg = new THREE.InstancedBufferGeometry();
  { const p = [], v = [], ix = []; /* a tuft of four blades, each a broad base, a waist and a tip, so it can bend */ for (let q = 0; q < 4; q++) { const an = q * 1.7, x = Math.sin(an * 3) * .22, z = Math.cos(an * 5) * .22, dx = Math.sin(an) * .075, dz = Math.cos(an) * .075, h = .62 + .38 * hsh(q, 2), lx = Math.sin(an * 2.3) * .30, lz = Math.cos(an * 1.9) * .30, o = q * 5; p.push(x - dx, -.04, z - dz, x + dx, -.04, z + dz, x + lx * .3 - dx * .6, h * .55, z + lz * .3 - dz * .6, x + lx * .3 + dx * .6, h * .55, z + lz * .3 + dz * .6, x + lx, h, z + lz); v.push(0, 0, .55, .55, 1); ix.push(o, o + 1, o + 3, o, o + 3, o + 2, o + 2, o + 3, o + 4); } gg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); gg.setAttribute('v', new THREE.Float32BufferAttribute(v, 1)); gg.setIndex(ix); gg.setAttribute('t', new THREE.InstancedBufferAttribute(new Float32Array(total * 4), 4)); gg.setAttribute('u', new THREE.InstancedBufferAttribute(new Uint16Array(total * 4), 4, true)); gg.instanceCount = total; }
  const grass = new THREE.Mesh(gg, mat(`attribute float v; attribute vec4 t,u; uniform float uTime; uniform sampler2DArray uT; varying vec3 vW,vRoot; varying vec2 vL; varying vec4 vB; varying float vKind;
    void main(){ float an=t.x*17.+t.z*5.; mat2 r=mat2(cos(an),sin(an),-sin(an),cos(an)); float dist=distance(t.xyz,cameraPosition), fd=u.z*64., keep=1.-smoothstep(fd*.72,fd,dist);
      float n1=textureLod(uT,vec3(t.xz/53.+.31,5.),0.).a, g2b=textureLod(uT,vec3(t.xz/29.,3.),0.).b, long_=smoothstep(.50,.64,n1*.7+g2b*.45);
      /* one tuft in a dozen is a seeding stalk, tall, thin and pale; a few are weeds, low and broad; tall weeds stand along the foot of a wall (u.w over 1) */
      float hh=fract(u.w*2.), foot=step(.5,u.w), seed=step(.90,hh)*(.35+.65*long_), weed=step(hh,.035)*(1.-foot), tall=min(1.+1.5*long_+1.9*seed*(1.-foot)+1.2*foot,3.2), /* a seeding weed by a stone once stood three metres: a pale line across the sky from far off */ wide=(1.+dist*.06)*(1.-.7*seed)*(1.+2.2*weed)*(.7+.6*fract(hh*7.7));
      vec3 p=position; p.xz=r*p.xz; p.xz*=wide; p.y*=tall*(1.-.55*weed)*(.65+.7*fract(hh*13.3)); p.xz+=v*p.y*vec2(cos(hh*40.),sin(hh*40.))*(.10+.32*fract(hh*5.1)); p*=t.w*keep; /* further off a blade is broader: fewer of them must cover the same ground */
      float gust=sin(dot(t.xz,vec2(.11,.07))-uTime*.6+n1*6.); p.xz+=v*(vec2(.045,.028)*(.6+gust)+.02*sin(uTime*2.3+an))*t.w*tall*(1.-.7*weed);
      vB=vec4(v,hh,keep,long_); vKind=seed-weed; vRoot=t.xyz; vL=u.xy; vW=p+t.xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(vW,1.); }`,
    `precision highp sampler2DArray; uniform sampler2DArray uT; uniform sampler2D uA,uB; uniform vec3 uSun,uUp,uSide,uWhich; uniform float uGlow,uTime; varying vec3 vW,vRoot; varying vec2 vL; varying vec4 vB; varying float vKind; ${COMMON} ${W_LAWN}
    void main(){ vec2 q=vRoot.xz; float big=texture(uT,vec3(q*.011+vRoot.y*.013,5.)).b*1.667; vec3 base=wLawn(q,big,texture(uT,vec3(q*.031,5.)).a,texture(uT,vec3(q/5.,3.)).b,texture(uT,vec3(q/29.,3.)).b,texture(uT,vec3(q/53.+.31,5.)).a,3.);
      /* dark at the root where the neighbours shade it, pale at the tip; as the blade shrinks away it takes the ground's flat colour */
      vec3 alb=base*mix(1.,mix(.80,2.0,vB.x*vB.x)*(.86+.30*fract(vB.y*3.3)),vB.z); alb=mix(alb,mix(alb,vec3(dot(alb,vec3(.4,.5,.1)))*vec3(1.5,1.32,.82),max(vKind,0.)*vB.x),vB.z); alb*=mix(1.,.72,max(-vKind,0.)*vB.z);
      vec4 a=texture2D(uA,vL); float g=texture2D(uB,vL).r; a*=a; g*=g*${maxG.toFixed(2)}; ${W_FOOT} if(uShadeR.z>1.5){ vec2 wd=wWoodAt(q); a=wWoodLight(a,wd.x,wd.y,wPool(q,wd.x)); } float sun=dot(a.gba,uWhich)*mix(1.,smoothstep(8.,66.,vRoot.y+(big-.5)*14.),uWhich.y);
      vec3 li=a.r*(mix(uSide,uUp,.95)*1.25+uSun*.018)+uSun*sun+vec3(1.,.47,.17)*g*uGlow; gl_FragColor=vec4(air(alb*li*3.1416*.62,vW),1.); ${OUT} }`, { side: THREE.DoubleSide, uniforms: { uA: body.uniforms.uA, uB: body.uniforms.uB } }));
  grass.frustumCulled = false; grass.visible = false; S.add(grass); api.hideInMirror.push(grass); S.remove(api.grass); api.grass = grass;
  const at = RINGS.map(() => [1e9, 1e9]), T = gg.attributes.t, Uu = gg.attributes.u;
  // What stands in a cell of the sowing grid never changes, so it is worked out once and kept while the cell is near: a step forward then costs only the strip of new cells, not the whole ring.
  const keep = RINGS.map(({ st, fade, slack }) => { const M = Math.ceil(2 * (fade + slack) / st) + 1; return { M, i: new Int32Array(M * M).fill(1 << 30), j: new Int32Array(M * M), ok: new Uint8Array(M * M), t: new Float32Array(M * M * 4), u: new Uint16Array(M * M * 4) }; }), W16 = (v) => Math.round(Math.min(1, Math.max(0, v)) * 65535);
  let wood = null;
  const cell = (k, i, j, C, s) => { const { st, fade, size } = RINGS[k], X = (i + hsh(i, j, 1 + k * 7)) * st, Z = (j + hsh(i, j, 2 + k * 7)) * st; C.i[s] = i; C.j[s] = j; C.ok[s] = 0; const h3 = hsh(i, j, 3 + k * 7), foot = api.stoneAt && !api.stoneAt(X, Z) && (api.stoneAt(X + .9, Z) || api.stoneAt(X - .9, Z) || api.stoneAt(X, Z + .9) || api.stoneAt(X, Z - .9)); if (!foot && api.bare && api.bare(X, Z, h3)) return; if (Math.abs(X) < 11.6 && Z > 7.9 && Z < 11.8) return; /* gravel at the foot of the front steps */ if (Math.hypot(X + 236, Z - 86) < 5.6) return; const gy = api.groundAt(X, Z); if (gy < api.head.level + .9 + hsh(i, j, 6)) return; const dark = api.shadeAt ? api.shadeAt(X, Z) : 0; if (dark > .25 + h3 * .7) return;
    const o = s * 4; C.ok[s] = 1; C.t[o] = X; C.t[o + 1] = gy - .02; C.t[o + 2] = Z; const glade = wood ? wood.at(X, Z) * (1 - Math.min(1, dark * 4)) : 0; /* a clearing's grass is cropped short and even: no long tufts, no seeding stalks, no weeds */ C.t[o + 3] = (size[0] + size[1] * hsh(i, j, 4 + k * 7)) * (1 - .4 * dark) * (1 - .62 * glade); C.u[o] = W16(lerp(us, find(xs, X))); C.u[o + 1] = W16(lerp(vs, find(zs, Z))); C.u[o + 2] = W16(fade * (.70 + .30 * hsh(i, j, 5 + k * 7)) / 64); C.u[o + 3] = W16((glade > .5 ? .05 + h3 * .4 : h3 * .499) + (foot ? .5 : 0)); };
  const ring = (k, x, z) => { const { st, fade, slack } = RINGS[k], r = fade + slack, rr = r * r, C = keep[k], M = C.M, i0 = Math.floor((x - r) / st), j0 = Math.floor((z - r) / st), end = first[k] + cap[k], ta = T.array, ua = Uu.array; let n = first[k];
    for (let i = i0; i < i0 + M && n < end; i++) { const dx = Math.max(0, Math.abs((i + .5) * st - x) - st * .5), si = ((i % M) + M) % M * M; for (let j = j0; j < j0 + M && n < end; j++) { const dz = Math.max(0, Math.abs((j + .5) * st - z) - st * .5); if (dx * dx + dz * dz > rr) continue; const s = si + ((j % M) + M) % M; if (C.i[s] !== i || C.j[s] !== j) cell(k, i, j, C, s); if (!C.ok[s]) continue; const o = s * 4, X = C.t[o], Z = C.t[o + 2]; if ((X - x) ** 2 + (Z - z) ** 2 > rr) continue;
      const q = n++ * 4; ta[q] = X; ta[q + 1] = C.t[o + 1]; ta[q + 2] = Z; ta[q + 3] = C.t[o + 3]; ua[q] = C.u[o]; ua[q + 1] = C.u[o + 1]; ua[q + 2] = C.u[o + 2]; ua[q + 3] = C.u[o + 3]; } }
    for (; n < end; n++) ta[n * 4 + 3] = 0; at[k] = [x, z]; send(k); };
  const send = (k) => { for (const b of [T, Uu]) { b.addUpdateRange(first[k] * 4, cap[k] * 4); b.needsUpdate = true; } };
  // Each ring is sown again only when the eye has used up that ring's own margin; from high up the near rings are not sown at all, their blades would be smaller than a dot.
  api.sow = (x, z) => { if (api.shade && U.uShade.value !== api.shade.tex) { const [x0, z0, x1, z1] = api.shade.rect; U.uShade.value = api.shade.tex; U.uShadeR.value.set(x0, z0, x1 - x0, z1 - z0); wood = wWood(api.shade, THREE); U.uWood.value = wood.tex; for (const C of keep) C.i.fill(1 << 30); at.forEach(a => { a[0] = 1e9; }); } /* the trees are grown after the ground's paint is made: their shade is taken up when it appears */ const gy0 = api.groundAt(x, z), up = cam.position.y - gy0, lim = [9, 22, 50]; for (let k = 0; k < 3; k++) { if (up > lim[k]) { if (at[k][0] < 1e8) { for (let n = first[k]; n < first[k] + cap[k]; n++) T.setW(n, 0); at[k] = [1e9, 1e9]; send(k); } continue; } if (Math.hypot(x - at[k][0], z - at[k][1]) > RINGS[k].slack - 1.5) ring(k, x, z); } grass.visible = true; };
  return grass; }
