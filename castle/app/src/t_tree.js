// Trees grown from a skeleton: a trunk, boughs that leave it, twigs, and sprays of leaf or needle on the twigs, with sky between them.
// One skeleton gives three models of the same tree: whole for near, plainer for the middle distance, a handful of faces for far. They share one outline, so one can take over from another by a dither with no jump.
// Everything is in a unit space (the tree is 1 high) and packed small: 16 bytes a corner, corners shared.
import * as THREE from 'three'; import { LEAF, BARK } from './t_art.js'; import { XM_TREE_DECL, XM_TREE } from './xm_snow.js'; import { XMAS } from './season.js';

export const hsh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const rnd = (seed) => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mixv = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const perp = (d) => unit(cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
const turn = (d, axis, a) => { const c = Math.cos(a), s = Math.sin(a), k = dot(axis, d) * (1 - c), x = cross(axis, d); return [d[0] * c + x[0] * s + axis[0] * k, d[1] * c + x[1] * s + axis[1] * k, d[2] * c + x[2] * s + axis[2] * k]; };
export const V = { add, sub, len, unit, cross, dot, mixv, perp, turn };

// ---- The skeleton: limbs (each a run of points with a radius) and sprays (where foliage sits: a centre, a size, the way it faces, and which bough bears it).
export function skeleton(seed) {
  const r = rnd(seed), S = { r, limbs: [], sprays: [], bough: 0, grp: 0 };
  // a limb grows from p along d: it wanders, and is pulled up (lift > 0) or sags (lift < 0); `end` bends the pull toward the tip
  S.limb = (p, d, L, r0, r1, { n = 6, wander = .12, lift = 0, end = 0, level = 1, bough = S.bough, kink = 0 } = {}) => { const pts = [[...p, r0]]; d = unit(d); for (let i = 1; i <= n; i++) { const u = i / n, w = wander * (kink && i % 2 ? 2.2 : 1); d = unit([d[0] + (r() - .5) * w, d[1] + (r() - .5) * w * .7 + (lift + end * u) / n, d[2] + (r() - .5) * w]); p = add(p, d, L / n); pts.push([...p, r0 + (r1 - r0) * u]); } const l = { pts, level, bough, d }; S.limbs.push(l); return l; };
  S.at = (l, u) => { const f = u * (l.pts.length - 1), i = Math.min(l.pts.length - 2, Math.floor(f)), a = l.pts[i], b = l.pts[i + 1], k = f - i; return { p: mixv(a, b, k), d: unit(sub(b, a)), r: a[3] + (b[3] - a[3]) * k }; };
  S.spray = (c, size, face, { bough = S.bough, kind = 1, hang = 0, along = null, grp = S.grp } = {}) => S.sprays.push({ c, size, face: unit(face), bough, kind, hang, along, grp });
  // a card laid exactly: its top edge's middle, half its width, and its whole fall (for foliage that hangs, or lies flat along a bough). `mid` ones are kept, larger, in the plain model.
  S.sheet = (top, xv, fall, { bough = S.bough, mid = 0 } = {}) => S.sprays.push({ top, xv, fall, bough, mid, kind: 1 });
  return S;
}

// ---- Packing. p: place and how many pattern tiles cross the card. n: the way it faces and how open to the sky it is. e: u, v, what it is (0 bark, 1 foliage, 2 a thin dead twig), which bough.
export function mesh() {
  const P = [], N = [], E = [], I = []; let sky = 1, bough = 0, mass = null, shelf = 0;
  const M = { set: (o) => { if (o.sky !== undefined) sky = o.sky; if (o.bough !== undefined) bough = o.bough; if (o.mass !== undefined) mass = o.mass; if (o.shelf !== undefined) shelf = o.shelf; },
    v: (p, n, u, v, kind, tile = 0) => { P.push(p[0], p[1], p[2], tile); N.push(n[0], n[1], n[2], sky); E.push(u, v, kind, bough); return P.length / 4 - 1; },
    // a limb as a tube; `flare` spreads its foot into root buttresses
    tube: (pts, sides, kind = 0, flare = 0, lobes = 5, ph = 0, tiles = 1, rib = 0, twist = 0) => { let nrm = perp(unit(sub(pts[1], pts[0]))); const rings = []; for (let i = 0; i < pts.length; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = unit(sub(b, a)); nrm = unit(sub(nrm, [d[0] * dot(nrm, d), d[1] * dot(nrm, d), d[2] * dot(nrm, d)])); const bi = cross(d, nrm), ring = [], last = i === pts.length - 1 && pts[i][3] < 1e-4;
        for (let k = 0; k <= sides; k++) { const an = k / sides * 6.2832, c = Math.cos(an), s = Math.sin(an); let rr = pts[i][3]; if (flare && i < 3) { const f = flare * (i === 0 ? 1 : i === 1 ? .38 : .08); rr *= 1 + f * (.55 + Math.pow(Math.max(0, Math.cos(an * lobes + ph)), 2) * 1.6); } if (rib) rr *= 1 + rib * (Math.cos(an * lobes + ph + twist * i) + .5 * Math.cos(an * (lobes * 2 + 1) + ph * 3 - twist * i * .6)); const o = [nrm[0] * c + bi[0] * s, nrm[1] * c + bi[1] * s, nrm[2] * c + bi[2] * s]; ring.push(M.v(add(pts[i], o, last ? 0 : rr), o, k / sides, i / (pts.length - 1), kind, tiles)); } rings.push(ring); }
      for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < sides; k++) { const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k]; I.push(a, b, c, a, c, d); } },
    // a card of foliage: centre, half-width along x, half-length along y, facing n (bent toward `out`, the way out of the crown, so the light falls on it as on a mass)
    card: (c, x, y, n, out, tile, kind = 1) => { const nn = unit([n[0] * .55 + out[0] * .7, n[1] * .55 + out[1] * .7, n[2] * .55 + out[2] * .7]), was = sky, rise = Math.abs(x[1]) + Math.abs(y[1]) + 1e-6, stand = Math.min(1, 1.6 * rise / (len(x) + len(y))), at = (p, u, v) => { if (!mass) return M.v(p, nn, u, v, kind, tile); const [o, open] = mass(p); sky = XMAS ? (shelf ? (.62 + .38 * open) * (.62 + .64 * (p[1] - c[1]) / rise) : open * (.70 + .46 * stand * (p[1] - c[1]) / rise)) : open; /* snow lies on top of each tuft and not under it, so a winter card is told which of its corners is the upper */ return M.v(p, o, u, v, kind, tile); };
      const a = at(sub(sub(c, x), y), 0, 0), b = at(sub(add(c, x), y), 1, 0), d = at(add(add(c, x), y), 1, 1), e = at(add(sub(c, x), y), 0, 1); sky = was; I.push(a, b, d, a, d, e); },
    done: (plain, fit) => { const n = P.length / 4; if (fit) { let top = 1; for (let i = 1; i < P.length; i += 4) top = Math.max(top, P[i]); for (let i = 1; i < P.length; i += 4) if (P[i] > .45) P[i] = .45 + (P[i] - .45) * .55 / (top - .45); } const  p = new Int16Array(n * 4), q = new Int8Array(n * 4), e = new Uint8Array(n * 4), c = (v, m) => Math.max(-m, Math.min(m, Math.round(v * m)));
      for (let i = 0; i < n; i++) { p[i * 4] = c(P[i * 4], 32767); p[i * 4 + 1] = c(P[i * 4 + 1], 32767); p[i * 4 + 2] = c(P[i * 4 + 2], 32767); p[i * 4 + 3] = c(P[i * 4 + 3] / 16, 32767); const l = Math.sqrt(N[i * 4] ** 2 + N[i * 4 + 1] ** 2 + N[i * 4 + 2] ** 2) || 1; q[i * 4] = c(N[i * 4] / l, 127); q[i * 4 + 1] = c(N[i * 4 + 1] / l, 127); q[i * 4 + 2] = c(N[i * 4 + 2] / l, 127); q[i * 4 + 3] = c(N[i * 4 + 3], 127); e[i * 4] = Math.round(E[i * 4] * 255); e[i * 4 + 1] = Math.round(E[i * 4 + 1] * 255); e[i * 4 + 2] = E[i * 4 + 2]; e[i * 4 + 3] = E[i * 4 + 3] & 255; }
      const g = plain ? new THREE.BufferGeometry() : new THREE.InstancedBufferGeometry(); g.setAttribute('p', new THREE.BufferAttribute(p, 4, true)); g.setAttribute('n', new THREE.BufferAttribute(q, 4, true)); g.setAttribute('e', new THREE.BufferAttribute(e, 4, false)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.userData = { tris: I.length / 3, bytes: n * 16 + I.length * (n > 65535 ? 4 : 2) }; return g; } };
  return M;
}

// ---- One model from a skeleton. lod 0 whole, 1 plain, 2 far. `sp` says how the kind bears its foliage.
export function model(S, sp, lod) {
  const M = mesh(), r = rnd(977 + lod), core = sp.core || [0, .62, 0], open = (c) => Math.max(.12, Math.min(1, Math.pow(len([c[0] - core[0], (c[1] - core[1]) * (sp.squash || .8), c[2] - core[2]]) / (sp.reach || .3), 1.6) * (c[1] < core[1] ? .8 : 1)));
  // foliage is shaded as one mass: each corner of each card looks out from the middle of the crown, and is darker the deeper in it lies
  M.set({ mass: (p) => [unit([p[0] - core[0], (p[1] - core[1]) * 1.1 + .12 * (sp.reach || .3), p[2] - core[2]]), open(p)] });
  for (const l of S.limbs) { if (l.bare) continue; if (lod === 2 && l.level > 0) continue; if (lod === 1 && l.level > (sp.midLevel ?? 1) && !(XMAS && l.level < 4 && len(sub(l.pts[l.pts.length - 1], l.pts[0])) > .22)) continue; const sides = l.level === 0 ? [sp.sides || 9, 6, 4][lod] : l.level === 1 ? [6, 3, 3][lod] : l.level === 2 ? 4 : 3; let pts = l.pts; if (lod > 0) { const keep = lod === 2 ? 3 : l.level === 0 ? 6 : 3, q = []; for (let i = 0; i < keep; i++) q.push(pts[Math.round(i * (pts.length - 1) / (keep - 1))]); pts = q; }
    M.set({ bough: l.level === 0 ? 0 : l.bough, sky: l.level === 0 ? 1 : open(pts[pts.length - 1]) }); const mid = l.pts[l.pts.length >> 1][3] * .5 + l.pts[0][3] * .5; M.tube(pts, sides, l.dead ? 2 : 0, l.level === 0 && lod < 2 ? (sp.flare ?? .9) : 0, sp.lobes || 5, S.seedPh || 0, Math.max(1, Math.min(15, Math.round(6.283 * mid * (sp.grain || 22))))); }
  const T = sp.tile || 9, out = (c) => unit([c[0] - core[0], (c[1] - core[1]) * .6 + .05, c[2] - core[2]]);
  const one = (s, k, grow, face) => { const o = out(s.c), f = unit(face || s.face), x0 = s.along ? unit(cross(f, s.along)) : perp(f), a = s.along ? 0 : r() * 6.2832, x = turn(x0, f, a), y = cross(f, x), hw = s.size * grow * (s.along ? (sp.narrow || 1) : 1), hl = s.size * grow * (s.hang ? 1 + s.hang : 1), c = s.hang ? add(s.c, y, hl * .6) : s.c; M.set({ bough: s.bough, sky: open(s.c) }); M.card(c, [x[0] * hw, x[1] * hw, x[2] * hw], [y[0] * hl, y[1] * hl, y[2] * hl], f, o, 1 + r() * 14, k); };
  const all = S.sprays; S = { ...S, sprays: all.filter(s => !s.xv) }; if (lod < 2) for (const s of all) { if (!s.xv || (lod && !s.mid)) continue; const g = lod ? s.mid : 1, yv = [s.fall[0] * .5 * g, s.fall[1] * .5 * g, s.fall[2] * .5 * g], xv = [s.xv[0] * g, s.xv[1] * g, s.xv[2] * g], c = add(s.top, yv); M.set({ bough: s.bough, shelf: 1 }); M.card(c, xv, yv, unit(cross(xv, yv)), out(c), 1 + r() * 14, 1); } M.set({ shelf: 0 });
  if (lod === 0 && sp.exact) for (const s of S.sprays) one(s, s.kind, 1, s.face); /* the grower has laid each card itself */
  else if (lod === 0 && sp.clump) for (const s of S.sprays) { const f = unit([s.face[0] + (r() - .5) * 1.6, s.face[1] + (r() - .5) * 1.6, s.face[2] + (r() - .5) * 1.6]); one(s, s.kind, .85 + .3 * r(), f); }
  else if (lod === 0) for (const s of S.sprays) { const n = s.hang ? 2 : (sp.cards || 4); for (let i = 0; i < n; i++) { const tilt = (sp.tilt ?? .7) * (i ? 1 : .25), ax = perp(s.face), f = turn(turn(s.face, ax, i && sp.stand ? 1.05 + .5 * r() /* one card of each tuft stands up: lying flat they all vanish edge-on from a low broom or from far along the ground, and the top looks bare */ : tilt * (r() - .2)), s.face, r() * 6.2832), c = add(s.c, [(r() - .5) * s.size * .9, (r() - .5) * s.size * .5, (r() - .5) * s.size * .9]); one({ ...s, c }, s.kind, .78 + .4 * r(), s.hang ? s.face : f); } }
  else if (lod === 1 && XMAS) { // plain, in winter: many small tufts in place of a few great cards, whose straight tops showed as torn board once they were white
    const L = S.sprays, k = Math.min(sp.tufts || 120, Math.ceil(L.length * .55)), seat = [], near = L.map(() => 1e9), own = L.map(() => 0); let next = 0;
    while (seat.length < k) { const c = L[next].c; let far = -1; L.forEach((s, i) => { const d = len(sub(s.c, c)); if (d < near[i]) { near[i] = d; own[i] = seat.length; } }); seat.push([]); L.forEach((s, i) => { if (near[i] > far) { far = near[i]; next = i; } }); }
    L.forEach((s, i) => seat[own[i]].push(s));
    for (const list of seat) { if (!list.length) continue; let c = [0, 0, 0], d = 0; for (const s of list) c = add(c, s.c, 1 / list.length); for (const s of list) d += len(sub(s.c, c)) / list.length; const s0 = { ...list[0], c, along: null, hang: 0, size: d * 1.25 + list[0].size * .85 }, hz = unit([c[0] - core[0] + 1e-4, 0, c[2] - core[2]]), a = r() * 1.4 - .7, q = turn(hz, [0, 1, 0], a); one(s0, s0.kind, 1, unit([q[0] * .8, .5, q[2] * .8])); one(s0, s0.kind, .95, unit([-q[2], .25, q[0]])); } }
  else if (lod === 1) { // plain: the sprays of each twig-bearing branch gathered into one card (and one across it), lying as they lay
    const by = new Map(); for (const s of S.sprays) (by.get(s.grp) || by.set(s.grp, []).get(s.grp)).push(s); let i = 0;
    for (const list of by.values()) { let c = [0, 0, 0], f = [0, 0, 0], rad = 0; for (const s of list) { c = add(c, s.c); f = add(f, s.face); } c = [c[0] / list.length, c[1] / list.length, c[2] / list.length]; for (const s of list) rad = Math.max(rad, len(sub(s.c, c)) + s.size * .8); f = unit(len(f) > .01 ? f : [0, 1, 0]); const s0 = { ...list[0], c, size: rad * (sp.midGrow || .95) };
      /* two faces, one leaning out and up, one upright along the way out, so the mass has body from the side and from above */ const hz = unit([c[0] - core[0] + 1e-4, 0, c[2] - core[2]]); one(s0, s0.kind, 1, unit([hz[0] * .6 + f[0] * .3, .62 + f[1] * .3, hz[2] * .6 + f[2] * .3])); one(s0, s0.kind, .92, [-hz[2], 0, hz[0]]); } }
  else { // far: the sprays of each bough gathered into one or two big cards that keep the bough's own lie
    const by = new Map(); for (const s of S.sprays) { const k = sp.farGroups ? s.bough % sp.farGroups : s.bough; (by.get(k) || by.set(k, []).get(k)).push(s); }
    for (const [k, list] of by) { let c = [0, 0, 0], f = [0, 0, 0], rad = 0; for (const s of list) { c = add(c, s.c); f = add(f, s.face); } c = [c[0] / list.length, c[1] / list.length, c[2] / list.length]; for (const s of list) rad = Math.max(rad, len(sub(s.c, c)) + s.size); f = unit(len(f) > .01 ? f : [0, 1, 0]); const hz = unit([c[0] - core[0] + 1e-4, 0, c[2] - core[2]]), s0 = { c, size: rad * .86, bough: list[0].bough, kind: list[0].kind };
      one(s0, s0.kind, 1, unit([hz[0] * .75 + f[0] * .3, .55 + f[1] * .3, hz[2] * .75 + f[2] * .3])); if (sp.farCross) one({ ...s0, size: rad * .8 }, s0.kind, 1, unit(cross(hz, [0, 1, 0]))); } }
  return M.done(false, XMAS); // a corner cannot be packed higher than 1: a taller crown was cut off level there
}

// A tree that is one of a kind and moves (the Willow) is placed by its own mesh, not by the list. Its hanging shoots trail behind the bough that carries them: uOmega is how fast, and about what line, the bough is turning.
const OWN = `attribute vec4 p, n, e; uniform float uTime; uniform vec4 uVar; uniform vec3 uOmega; varying vec3 vW, vN, vL; varying vec4 vE; varying float vS, vD, vSky, vTile, vId; varying vec2 vF;
  void main(){ vF=vec2(1.,0.); vS=.37; float id=e.w; vec3 q=p.xyz; vL=q*length(modelMatrix[0].xyz); vec4 w=modelMatrix*vec4(q,1.); vec3 o=modelMatrix[3].xyz;
    if(e.z>.5&&e.z<1.5){ float h=e.y/255.; h*=h; vec3 lag=-cross(uOmega,w.xyz-o)*.2; float m=length(lag); lag*=min(1.,2.6/max(m,1e-4)); w.xyz+=lag*h; w.xz+=h*uVar.z*vec2(sin(uTime*.8+id*1.7)+.5*sin(uTime*1.9+id),cos(uTime*.63+id*2.1))*.16; }
    vW=w.xyz; vN=normalize(mat3(modelMatrix)*n.xyz); vE=e; vE.xy/=255.; vSky=n.w; vTile=p.w*16.; vId=id; vD=length(cameraPosition-o); gl_Position=projectionMatrix*viewMatrix*w; }`;
// ---- One material for every tree. What differs between kinds is passed in `u`.
export function treeMaterial(far, u = {}, own = false) {
  const vs = own ? OWN : `attribute vec4 p, n, e, t; attribute float o; uniform float uTime, uThin; uniform vec4 uVar, uFade, uFadeD; varying vec2 vF; varying vec3 vW, vN, vL; varying vec4 vE; varying float vS, vD, vSky, vTile, vId;
    void main(){ float a=t.x*3.+t.z; vS=fract(sin(t.x*12.9+t.z*78.2)*437.5); float s2=fract(vS*17.3), c=cos(a), s=sin(a); mat2 r=mat2(c,s,-s,c);
      float id=e.w, h=fract(sin(id*91.7+vS*311.)*43758.5), gone=step(.5,id)*step(h,uVar.x+uThin*o*step(.5,e.z));
      vec3 q=p.xyz*vec3(.9+.28*s2,1.,.9+.28*s2); q.xz+=q.y*q.y*vec2(sin(a*5.),cos(a*3.))*uVar.w;
      if(e.z>.5){ float w=uVar.z*(.5+.5*q.y); q.x+=sin(uTime*.9+id*1.7+vS*40.+q.y*7.)*.0035*w; q.y+=sin(uTime*1.3+id*2.3+q.x*31.)*.002*w; }
      q=mix(q,vec3(0.,.3,0.),min(gone,1.)); vL=q*t.w; vec3 l=vL; l.xz=r*l.xz; vW=l+t.xyz; vN=n.xyz; vN.xz=r*vN.xz; vE=e; vE.xy/=255.; vSky=n.w; vTile=p.w*16.; vId=id; { vec3 g=cameraPosition-t.xyz; g.y-=clamp(g.y,0.,t.w*.8); vD=length(g); }
      gl_Position=projectionMatrix*viewMatrix*vec4(vW,1.); /* outside its own distances a model is not drawn at all, rather than drawn and thrown away dot by dot */ vec4 fd=mix(uFade,uFadeD,o); vF=vec2(fd.y>0.?smoothstep(fd.x,fd.y,vD):1.,smoothstep(fd.z,fd.w,vD)); if(vF.y>=1.||vF.x<=0.) gl_Position=vec4(2.,2.,2.,1.); }`;
  const fs = `precision highp sampler2DArray; uniform sampler2DArray uT, uBarkT; uniform sampler2D uLeafT; uniform vec4 uCell; uniform float uLayer, uArt; uniform vec3 uSun,uSunD,uUp,uSide,uBarkA,uBarkB,uLeafA,uLeafB; uniform float uSil,uClip,uTime; uniform vec4 uLeaf,uBark; varying vec2 vF; varying vec3 vW,vN,vL; varying vec4 vE; varying float vS,vD,vSky,vTile,vId; ${far.COMMON} ${XM_TREE_DECL}
    float nz(vec2 q){ return texture(uT,vec3(q,5.)).a; }
    void main(){ if(uClip>.5&&vW.y<uLevel) discard;
      float dth=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+vS*.618);
      if(dth>=vF.x||dth<vF.y) discard;
      vec3 V=cameraPosition-vW; float d=length(V); V/=d; vec3 N=normalize(vN); vec3 alb; float lit=1., thin=0.;
      if(vE.z>.5&&vE.z<1.5){ // foliage: the card is cut to sprays by the noise sheet; its edge is never the card's own
        vec2 uv=vE.xy, q=uv*vTile+vec2(vId*.37,vS*9.+vId*.11); float rr=length(uv-.5)*2., m;
        if(uLeaf.w>.5){ if(fract(vId*.37+vS*5.3)>.5) uv.x=1.-uv.x; if(dth>=uArt) discard; if(uLeaf.w>1.5){ float w4=floor(fract(vTile*.0731+vId*.19)*4.); uv=(clamp(uv,.012,.988)+vec2(mod(w4,2.),floor(w4*.5)))*.5; } float tv=texture(uLeafT,uCell.xy+uv*uCell.zw).r; if(tv<mix(.2,.035,smoothstep(6.,45.,d))) discard; m=clamp((tv-.35)/.65,0.,1.)*.5-.05; }
        else if(uLeaf.x<.5){ m=nz(q*.23)*.55+nz(q*.61+.4)*.45; m-=mix(uLeaf.y,.95,smoothstep(.45,1.,rr)); }
        else { float st=nz(vec2(q.x*1.9,q.y*.16))*.6+nz(vec2(q.x*4.3+.3,q.y*.33))*.4; float sh=1.-smoothstep(.0,1.,abs(uv.x-.5)*2./(1.02-uv.y*uLeaf.z)); m=st*.8+sh*.55-mix(uLeaf.y+.28,1.1,smoothstep(.75,1.,max(uv.y,abs(uv.x-.5)*2.))); }
        if(m<0.) discard; if(d<4.2&&dth>(d-1.4)/2.8) discard; /* a card close to the eye thins away, on foot or flying through */
        { vec3 gn=normalize(cross(dFdx(vW),dFdy(vW))); float eo=abs(dot(gn,V)); if(eo<.1+.3*dth) discard; } // a leaf card seen along its own plane is a streak across the view: it thins out to nothing as it turns edge-on
        float tone=uLeaf.w>.5?fract(vTile*.617+vS*3.1):fract(vId*.373+vS*3.1);
        alb=mix(uLeafA,uLeafB,tone)*(.7+.5*fract(vS*9.1))*(.55+.6*smoothstep(-.05,.35,m))*(uLeaf.w>.5?.72+.56*fract(vTile*.377+.2):1.); lit=(.3+.7*vSky)*mix(.64,1.,smoothstep(-.7,.25,N.y)); thin=.45;
      } else { // bark: ridges that run with the limb, raised so that the moon catches them
        float along=length(vL)*uBark.y, k=1.-smoothstep(30.,80.,d); vec2 q=vec2(vE.x*uBark.x,along);
        float b, ridge; if(uLeaf.w>.5){ vec2 qq=vec2(vE.x*max(vTile,1.),along); b=texture(uBarkT,vec3(qq,uLayer)).r*.8+texture(uBarkT,vec3(qq*3.1+.3,uLayer)).r*.2*k+.1*(1.-k); b=mix(.5,b,uArt); ridge=b; } else { b=nz(q)*.55+nz(q*vec2(2.,2.7)+.37)*.3+nz(q*vec2(5.,6.1)+.11)*.15; ridge=smoothstep(.32,.62,b); }
        vec3 dp1=dFdx(vW), dp2=dFdy(vW); float db1=dFdx(ridge), db2=dFdy(ridge); vec3 r1=cross(dp2,N), r2=cross(N,dp1); float det=dot(dp1,r1); vec3 g=sign(det)*(db1*r1+db2*r2); if(!gl_FrontFacing) N=-N; N=normalize(abs(det)*N-uBark.z*k*g*.045);
        float up=clamp(vL.y/max(uBark.w,.01),0.,1.); alb=mix(uBarkA,uBarkB,smoothstep(.55,1.,up+(b-.5)*.35))*(uLeaf.w>.5?.3+1.2*ridge:.62+.6*ridge*k+.2*(1.-k));
        float moss=smoothstep(.52,.74,nz(vW.xz*.13+vW.y*.07)*.8+.2*b+.3*(1.-smoothstep(0.,1.2,vL.y))+.12*vN.x)*(1.-smoothstep(.6,3.2,vL.y))*step(vE.z,.5); alb=mix(alb,vec3(.03,.05,.018),moss*.7);
        if(vE.z>1.5) alb=vec3(.05,.044,.038); lit=.6+.55*vSky; }
      if(uSil>.5){ if(length(vW.xz)>200.) discard; gl_FragColor=vec4(.035,.037,.04,1.); return; }
      ${XM_TREE} float nl=pow(max(dot(N,uSunD)*(1.-thin)+thin,0.),1.+thin), back=thin*(pow(max(dot(-V,uSunD),0.),4.)*1.1+max(dot(-N,uSunD),0.)*.5) /* light through the leaf, seen from under the crown */, rim=pow(1.-max(dot(N,V),0.),3.)*(1.-thin*1.3);
      vec3 li=mix(uSide,uUp,N.y*.5+.5)*(1.05+.9*rim)*lit+uSun*(nl+back)*.7*lit*lit;
      gl_FragColor=vec4(air(alb*li*1.95,vW),1.); ${far.OUT} }`;
  return far.mat(vs, fs, { side: THREE.DoubleSide, uniforms: { uFade: { value: new THREE.Vector4(0, 0, 1e9, 2e9) }, ...(XMAS ? { uTuft: { value: 0 } } : {}), uFadeD: { value: new THREE.Vector4(0, 0, 1e9, 2e9) }, uVar: { value: new THREE.Vector4(0, 2, 1, .03) }, uLeaf: { value: new THREE.Vector4(0, .42, .7, 0) }, uBark: { value: new THREE.Vector4(6, .5, 1, .5) }, uBarkA: { value: new THREE.Vector3(.05, .042, .034) }, uBarkB: { value: new THREE.Vector3(.05, .042, .034) }, uLeafA: { value: new THREE.Vector3(.04, .06, .03) }, uLeafB: { value: new THREE.Vector3(.06, .07, .032) }, uCell: { value: new THREE.Vector4(0, 0, .5, .5) }, uLayer: { value: 0 }, ...(own ? { uOmega: { value: new THREE.Vector3() } } : {}), uLeafT: ART.uLeafT, uBarkT: ART.uBarkT, uArt: ART.uArt, uThin: THIN, ...u } });
}

// ---- The two scanned pictures (tools/t_atlas.py): leaf and needle cut-outs, and the relief of three barks. One channel each; they are unpacked once, off the first frame.
// They are held only while a tree that needs them is near enough to show its own leaf: far trees are pictures already. uArt brings them in over a second or so by the dither, and out again.
export const THIN = { value: 0 }; /* where trees crowd, each shows fewer of its own leaf masses: the ones behind fill the gaps */
const ART = { uLeafT: { value: null }, uBarkT: { value: null }, uArt: { value: 0 } }; export const artUniforms = ART;
export function freeArt() { ART.uLeafT.value?.dispose(); ART.uBarkT.value?.dispose(); ART.uLeafT.value = ART.uBarkT.value = null; ART.wait = null; ART.uArt.value = 0; }
 const T3 = 1 / 3; export const CELLS = { oak: [0, 0, .5, T3], pine: [.5, 0, .5, T3], hung: [0, T3, .5, T3], fern: [.5, T3, .25, T3], whip: [.75, T3, .25, T3], beech: [0, 2 * T3, .5, T3], oakFar: [.5, 2 * T3, .25, T3 / 2], beechFar: [.75, 2 * T3, .25, T3 / 2], pineFar: [.5, 2.5 * T3, .25, T3 / 2], lowFar: [.75, 2.5 * T3, .25, T3 / 2] }; /* oak and beech each hold four sprays, two by two: a kind whose uLeaf.w is 2 takes one of the four for each card */
export const ART_BYTES = Math.round((512 * 768 + 256 * 256 * 3) * 4 / 3);
export async function treeArt() { if (ART.uLeafT.value) return ART.bytes; if (ART.wait) return ART.wait; return ART.wait = load(); }
async function load() {
  const px = async (b64, w, h) => { const im = await createImageBitmap(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/webp' })), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); im.close?.(); const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; c.width = c.height = 1; return o; };
  const set = (t) => { t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t; };
  const leaf = set(new THREE.DataTexture(await px(LEAF, 512, 768), 512, 768)); leaf.anisotropy = 4;
  const strip = await px(BARK, 768, 256), layers = new Uint8Array(256 * 256 * 3); for (let l = 0; l < 3; l++) for (let y = 0; y < 256; y++) layers.set(strip.subarray(y * 768 + l * 256, y * 768 + l * 256 + 256), l * 65536 + y * 256);
  const bark = set(new THREE.DataArrayTexture(layers, 256, 256, 3)); bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.anisotropy = 4;
  ART.uLeafT.value = leaf; ART.uBarkT.value = bark; return ART.bytes = Math.round((512 * 768 + 256 * 256 * 3) * 4 / 3); }
export const leafSheet = () => ART.uLeafT.value;
