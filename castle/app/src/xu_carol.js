// The suits of armour at Christmas: a candle burns in every helmet, and whoever walks past is sung to. A suit knows about half the words.
// Two sing at most, the second a little late. Each keeps its own mistakes: where the words are gone it hums, loses itself, or looks across at its neighbour.
// The sound is window.XSOUND's; with the sound off the same tune is kept here so the visor still moves with it.
import * as THREE from 'three';

const BEAT = .58, PASS = 10.5, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// syllable lengths in beats, line by line, of the opening of "O Come, All Ye Faithful"
const TUNE = [[1, 2, 1, 1, 2, 2], [1, 1, 1, 1, 2, 1], [1, 2, 1, 1, 1, 1], [1, 2, 1.5, 3]];
const dice = (seed) => { let a = (seed * 2654435761) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const score = (seed) => { const r = dice(seed), notes = []; let t = 0; TUNE.forEach((line, l) => { const lost = line.length - 2 + Math.floor(r() * 2); line.forEach((b, i) => { notes.push({ t, l: b * BEAT, gap: i >= lost && (l < 3 || i < line.length - 1), first: i === 0 }); t += b * BEAT; }); }); return { notes, end: t }; };
const silent = (seed) => { const S = score(seed), t0 = performance.now(), at = () => (performance.now() - t0) / 1000, note = () => { const t = at(); return S.notes.find(n => t >= n.t && t < n.t + n.l); };
  return { stop() { }, get time() { return at(); }, get done() { return at() > S.end; }, gap: () => !!note()?.gap, open() { const n = note(); if (!n || n.gap) return 0; const u = at() - n.t; return Math.min(smooth(0, .09, u), 1 - .8 * smooth(n.l * .72, n.l * .98, u)) * (n.l > .7 ? 1 : .72); } }; };

// What Peeves and the visitor's suit share: which suit the visitor is in, and what it is doing.
export const PRANK = { suit: null, inside: false, sings: false, gap: false, pop: 0 };

export function makeCarol({ suits, U, creak }) {
  U.uLean.value.forEach(v => v.set(0, 0, 0, 0)); const now = () => performance.now() / 1000, E = new THREE.Matrix4(), A = new THREE.Matrix4(), B = new THREE.Matrix4(); let lastStart = -9;
  const singing = () => suits.filter(s => s.song).length, seedOf = (s) => Math.abs(Math.round(s.at.x * 31 + s.at.z * 17)) % 997;
  const start = (s) => { const peeves = PRANK.suit === s && PRANK.inside, seed = seedOf(s) + 1000 * Math.floor(Math.random() * 3), at = [s.helm.x, s.helm.y + .15, s.helm.z];
    s.song = { h: null, at, seed, peeves, wait: lastStart > now() - 3 ? 1.3 + Math.random() * 1.2 : .25, t: 0, shut: 0, was: false, how: 0, r: dice(seed + 5), loud: 0, beat: 0 }; s.kind = 'sing'; s.last = 'sing'; s.t = 0; lastStart = now(); s.c ||= { open: 0, roll: 0, back: 0, side: 0, hop: 0, lx: 0, lz: 0, shake: 0 }; if (peeves) PRANK.sings = true; };
  const finish = (s, dt) => { const g = s.song; g.h?.stop?.(); if (g.peeves) { PRANK.sings = PRANK.gap = false; PRANK.ended = now(); } s.song = null; s.ebb = 1.6; s.quiet = now() + 5 + Math.random() * 4; };
  const to = (c, k, v, dt, rate) => { c[k] += (v - c[k]) * Math.min(1, dt * rate); };
  return {
    // true while this suit is singing, or coming to rest after it
    turn(s, dt, near01) {
      if (!s.song && !(s.ebb > 0)) { if (!s.on || s.kind || s.d > PASS || !(s.visor || PRANK.suit === s) || !(s.view || s.front) || now() < (s.quiet || 0) || singing() > 1) return false; start(s); }
      const c = s.c, g = s.song; s.t += dt;
      if (!g) { s.ebb -= dt; const sag = smooth(1.6, 1.1, s.ebb) * smooth(0, .7, s.ebb); to(c, 'open', 0, dt, 7); to(c, 'back', -.16 * sag, dt, 5); for (const k of ['roll', 'side', 'lx', 'lz', 'shake', 'hop']) to(c, k, 0, dt, 4); if (s.ebb <= 0) { for (const k in c) c[k] = 0; s.kind = null; s.vis = s.pitch = 0; s.next = 1 + Math.random() * 2; } }
      else if ((g.wait -= dt) > 0) { to(c, 'back', .05, dt, 6); }
      else { if (!g.h) { g.h = window.XSOUND?.sing?.('armour', g.at, { seed: g.seed, peeves: g.peeves }) || silent(g.seed); g.t = 0; } g.t += dt;
        const gap = !!g.h.gap(), o = clamp(g.h.open(), 0, 1); if (gap && !g.was) g.how = Math.floor(g.r() * 3); if (!gap && g.was) g.loud = .7; if (gap && (g.gapT = (g.gapT || 0) + dt) > 2.3) { g.gapT = 0; g.how = (g.how + 1 + Math.floor(g.r() * 2)) % 3; } if (!gap) g.gapT = 0; g.was = gap; g.loud = Math.max(0, g.loud - dt); if (g.peeves) PRANK.gap = gap;
        const sway = Math.sin(g.t / BEAT * Math.PI / 2), bang = g.peeves && gap; g.shut = o < .02 && !gap ? g.shut + dt : 0;
        to(c, 'open', bang ? .25 + .75 * Math.abs(Math.sin(g.t * 13)) : gap ? .20 + .22 * Math.abs(Math.sin(g.t / BEAT * Math.PI / 2)) + .03 * Math.sin(g.t * 39) : Math.min(1, o * (g.loud ? 1.25 : 1)), dt, bang ? 40 : 22);
        to(c, 'shake', bang ? 1 : 0, dt, 10); to(c, 'hop', bang ? .02 : 0, dt, 10);
        const lost = gap && !bang; to(c, 'roll', lost && g.how === 1 ? .24 : sway * .07, dt, lost ? 3 : 6); to(c, 'back', lost && g.how === 1 ? .26 : lost && g.how === 0 ? -.08 : .04 + c.open * .10 + (g.loud ? .1 : 0), dt, 5); to(c, 'side', lost && g.how === 2 ? .85 * (g.seed % 2 ? 1 : -1) : 0, dt, 4);
        to(c, 'lx', (lost && g.how === 1 ? .1 : 1) * sway * .034, dt, 5); to(c, 'lz', (gap ? -.012 : .010 + .014 * c.open), dt, 4);
        const n = Math.floor(g.t / (BEAT * 8)); if (n > g.beat && !gap) { g.beat = n; g.tap = .34; } if (g.tap > 0) { g.tap -= dt; const u = 1 - g.tap / .34; s.lift = .04 * Math.sin(Math.min(1, u) * Math.PI); if (g.tap <= 0) { s.lift = 0; creak(near01 * .5, 'clunk'); } }
        if (!s.on || g.h.done || g.shut > 3 || g.t > 32) { s.lift = 0; finish(s, dt); } }
      if (s.visor) { s.vis = (g && g.wait <= 0 ? .16 : 0) + c.open * 1.42; s.pitch = 0; } else s.pitch = c.open * .2; return true; },
    pose(i, s) { const L = U.uLean.value[i]; if (!s) { L.set(0, 0, 0, 0); return; } const c = s.c, M = U.uArmM.value, h = s.helm, pop = PRANK.suit === s ? PRANK.pop : 0; const far = s.visor ? smooth(12.4, 10, s.d ?? 9) : smooth(7.4, 5.4, s.d ?? 9), yaw = Math.atan2(s.fwd.x, s.fwd.z) ; U.uLean.value[i + 4].set(c?.side || 0, s.visor ? 1 : 0, s.visor ? (.30 + (s.song ? .30 : 0) + .75 * (c?.open || 0) + .6 * pop) * far : 0, 0); if (!c && !pop) { L.set(0, 0, .42 * far, yaw); return; }
      const q = c || { roll: 0, back: 0, side: 0, hop: 0, lx: 0, lz: 0, shake: 0, open: 0 }, j = q.shake, T = s.rt, hop = q.hop * Math.abs(Math.sin(T * 21)) + (s.visor ? 0 : q.open * .028) + pop * .34;
      E.makeTranslation(h.x, h.y + hop, h.z).multiply(A.makeRotationY(q.side + j * .09 * Math.sin(T * 43))).multiply(A.makeRotationAxis(s.tip, q.back - pop * .5 + j * .05 * Math.sin(T * 57))).multiply(A.makeRotationAxis(s.fwd, q.roll + j * .08 * Math.sin(T * 37))).multiply(B.makeTranslation(-h.x, -h.y, -h.z));
      M[i * 3].premultiply(E); M[i * 3 + 1].premultiply(E); const x = q.lx + j * .016 * Math.sin(T * 33), z = q.lz + j * .012 * Math.sin(T * 41); L.set(s.tip.x * x + s.fwd.x * z, s.tip.z * x + s.fwd.z * z, (.42 + .58 * q.open + .3 * pop) * far, yaw); },
  };
}

const swap = (src, from, to) => { if (!src.includes(from)) throw new Error('xu_carol: shader line not found: ' + from.slice(0, 40)); return src.replace(from, to); };
// The whole suit sways from its feet, and its dark openings (marked PLAIN in a helmet or visor) are lit from inside.
export const armourVert = (src) => swap(swap(swap(src, 'uniform mat4 uArmM[12];', 'uniform mat4 uArmM[12]; uniform vec4 uLean[8]; flat out vec4 vHm; out vec4 vHl;'), 'if(tg>0) for(int i=0;i<4;i++){', 'vHm=vHl=vec4(0.); if(tg>0||mk==10) for(int i=0;i<4;i++){'), 'mat4 X=uArmM[i*3+tg-1]; w=X*w; R=mat3(X); }', 'vec3 p0=w.xyz; float y0=a.y; if(tg>0){ mat4 X=uArmM[i*3+tg-1]; w=X*w; R=mat3(X); } vec4 l=uLean[i]; w.xz+=l.xy*max(0.,w.y-y0); if(tg>0&&tg<3){ float sy=sin(l.w), cy=cos(l.w); vec3 h=(p0-a.xyz)*.62/a.w; vHl=vec4(h.x*cy-h.z*sy, h.y, h.x*sy+h.z*cy, uLean[i+4].y>.5?float(tg):0.); vec4 c=uArmM[i*3]*vec4(a.x,a.y+1.685*a.w/.62,a.z,1.); c.xz+=l.xy*(c.y-y0); vHm=vec4(c.xyz,max(l.z,.55)); } }').replace('vM=mk&31;', 'vM=mk&31; if(vM==3&&tg>0&&tg<3) vM=27;');
export const armourFrag = (src) => swap(swap(swap(src, 'flat in int vM;', 'flat in int vM; flat in vec4 vHm; in vec4 vHl; uniform vec4 uArm[4], uLean[8];\nvec3 candle(vec3 p, vec3 n, float tm){ vec3 s=vec3(0.); for(int i=0;i<4;i++){ float g=uLean[i].z; if(g<=0.||uArm[i].w<=0.) continue; float yw=uLean[i].w+uLean[i+4].x; vec3 f=vec3(sin(yw),0.,cos(yw)), l=uArm[i].xyz+vec3(uLean[i].x*1.6,1.665*uArm[i].w/.62,uLean[i].y*1.6)+f*.32-p; float d2=dot(l,l); if(d2>34.) continue; vec3 u=l/sqrt(d2); s+=vec3(1.,.46,.14)*g*(.86+.10*sin(tm*7.3+float(i))+.07*sin(tm*12.7))*(.4+.6*max(dot(n,u),0.))*smoothstep(-.25,.75,dot(-u,f))*1.5/(.12+d2)*max(0.,1.-d2/7.); /* and thrown wide, on the floor and the wall across, so that the visitor sees it from down the corridor */ float W=uLean[i+4].z, e=max(0.,1.-d2/34.); s+=vec3(1.,.50,.17)*W*(.88+.08*sin(tm*7.3+float(i))+.06*sin(tm*12.7))*(.10+.90*max(dot(n,u),0.))*smoothstep(-.35,.55,dot(-u,f))*smoothstep(.6,3.2,d2)*21./(2.+d2)*e*e; } return s; }'), ' if(K==24){', ` if(vHl.w>.5&&vHl.w<1.5&&K==10&&vHl.z>.05){ vec2 fq=vec2(vHl.x/.080,(vHl.y-1.655)/.085); if(dot(fq*fq,fq*fq)<1.) K=27; }
 if(K==27){ /* a candle in the hollow of the helmet: its flame where the eye would meet it, and its light on the inside of the plate */
  float fk=.84+.10*sin(uTime*7.3+vP.x*3.)+.08*sin(uTime*12.7+vP.z*5.); vec3 c=vec3(1.,.44,.10)*.62*fk; if(vHm.w>0.){ vec3 r=vP-vHm.xyz, d=-Vv, q=r-d*dot(r,d); float h=length(q.xz), y=q.y+.018, tip=.052*(.9+.2*fk), f=y>0.?smoothstep(1.,.2,h/(.0125*pow(max(0.,1.-y/tip),.7)*(1.-.45*exp(-y*140.))+1e-4)):0.; c=vec3(.050,.016,.005)+vec3(1.,.43,.095)*(1.0*exp(-dot(q,q)/.0016)+.20*exp(-dot(q,q)/.011))*fk*vHm.w*1.25+vec3(1.9,1.35,.62)*f; } if(vHl.w>.5&&vHl.w<1.5){ vec2 eq=vec2(vHl.x/.082,(vHl.y-1.655)/.087); c*=mix(.16,1.,smoothstep(1.,.30,dot(eq,eq))); } c*=.62+.38*uNightK; o=vec4(tone(c),1.); return; }
 if(K==24){`), 'c=alb*(fire+night)*ao+shine;', 'c=alb*(fire+night)*ao+shine+(uLean[0].z+uLean[1].z+uLean[2].z+uLean[3].z>0.?candle(vP,N,uTime)*(alb+(K==10?.07:0.)):vec3(0.))+(vHm.w>0.?vec3(1.,.42,.11)*vHm.w*(.88+.12*sin(uTime*7.3))*pow(max(dot(N,normalize(vHm.xyz-vP)),0.),1.5)*.55:vec3(0.));');
