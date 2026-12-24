import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as L from './layout.js'; import { box, strip } from './geo.js'; import { m4 } from './scene.js';

// Christmas in the headmaster's office: a pile of parcels that are all plainly books, and the visitor's purple and gold dressing gown thrown over a chair (B1 c12, B5 c22).
const PAPER = ['.34,.030,.028', '.040,.120,.070', '.050,.070,.200', '.44,.33,.17', '.30,.26,.20', '.150,.045,.170'], pick = `vec3[6](${PAPER.map(c => `vec3(${c})`).join(',')})[int(vUv2.x+.5)%6]`;
const WRAP = `(vUv2.y>.5?vec3(.78,.50,.13):${pick}*(.80+.30*nz(vL.xy*3.+vL.z*2.).r)*(1.+(mod(vUv2.x,2.)<.5?.55*step(.86,fract((vL.x*.8+vL.y+vL.z)*26.)):.0)))`;
const mark = (g, a, b) => { const N = g.attributes.position.count, u = new Float32Array(N * 2); for (let i = 0; i < N; i++) { u[i * 2] = a; u[i * 2 + 1] = b; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
function parcel(w, h, d, c, bow) { const g = [mark(box(-w / 2, w / 2, 0, h, -d / 2, d / 2, .006), c, 0)], r = .011, e = .0016; g.push(mark(box(-r, r, -e, h + e, -d / 2 - e, d / 2 + e, .001), c, 1), mark(box(-w / 2 - e, w / 2 + e, -e, h + e, -r, r, .001), c, 1));
  if (bow) for (const [s, y] of [[-1, .3], [1, -.25]]) { const t = new THREE.TorusGeometry(.026, .0075, 5, 14); t.scale(1, .55, 1.6).rotateX(Math.PI / 2 - .5).translate(s * .024, h + .016, 0).rotateY(y); g.push(mark(strip(t), c, 1)); }
  return mergeGeometries(g); }

function gown() { const p = [], n = [], uv = [], ix = [], mix = (a, b, t) => a + (b - a) * t;
  const sheet = (nu, nv, f, k) => { const b = p.length / 3, at = (u, v) => new THREE.Vector3(...f(u, v)); for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, a = at(u, v), du = at(u + .004, v).sub(a), dv = at(u, v + .004).sub(a), c = du.cross(dv).normalize(); p.push(a.x, a.y, a.z); n.push(c.x, c.y, c.z); uv.push(k + u * .98, v); } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b + j * (nu + 1) + i; ix.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); } };
  // The back: over the chair's top rail from in front, then down behind it to a hem that swings clear of the floor.
  sheet(44, 34, (u, v) => { const s = u * 2 - 1, over = Math.min(1, v / .14), down = Math.max(0, (v - .14) / .86), hw = mix(.225, .37, Math.pow(down, .8)), fold = Math.sin(u * 21 + 1.2 * Math.sin(u * 5)) * .030 * Math.pow(down, .7), droop = .055 * s * s * (1 - down * .6) + .02 * Math.sin(u * 9) * down; if (v < .14) { const a = over * Math.PI; return [s * hw, 1.075 + .045 * Math.sin(a) - .10 * (1 - over) - .055 * s * s, -.2 + .05 * Math.cos(a)]; } return [s * hw, 1.075 - down * .90 - droop, -.25 - .05 * down - fold - .03 * Math.sin(Math.PI * down) * (1 - s * s)]; }, 0);
  for (const e of [-1, 1]) sheet(16, 18, (u, v) => { const a = u * Math.PI * 2, r = mix(.050, .105, v), y = 1.03 - v * .60; return [e * (.215 + .10 * Math.sin(v * 1.5) + Math.cos(a) * r * .75), y + .03 * Math.cos(a) * v, -.255 - .045 * v + Math.sin(a) * r * .42 + .008 * Math.sin(a * 3) * v]; }, 2);
  sheet(28, 8, (u, v) => { const s = u * 2 - 1, a = v * Math.PI * 2; return [s * .16, 1.112 - .085 * s * s + Math.cos(a) * .034, -.232 + Math.sin(a) * .036 - .02 * (1 - s * s)]; }, 4);
  const g = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', p, 3], ['normal', n, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), z)); g.setIndex(ix); return g; }
// uv.x: 0 to 1 the back, 2 to 3 a sleeve, 4 to 5 the collar. Embroidered suns and moons, close at the hem and fewer above, inside gold bands.
const PURPLE = 'vec3(.070,.013,.110)', GOLD = 'vec3(.74,.44,.10)', STITCH = /* glsl */`
float gownGold(vec2 uv){ float part=floor(uv.x*.5+.001); vec2 q=vec2(uv.x-2.*part,uv.y); if(part>1.5) return .12+.8*smoothstep(.55,.75,sin(q.x*110.)*.5+sin(q.y*25.)*.5); vec2 s=part<.5?vec2(.72,.98):vec2(.42,.60); float band=part<.5?smoothstep(.012,.004,abs(q.y-.965))+smoothstep(.006,.002,abs(q.y-.80))+smoothstep(.006,.002,abs(q.y-.815)):smoothstep(.03,.01,abs(q.y-.96))+smoothstep(.012,.004,abs(q.y-.84));
  float dense=part<.5?step(.82,q.y):step(.86,q.y); float c=mix(.155,.075,dense); vec2 g=q*s/c; g.x+=.5*mod(floor(g.y),2.); vec2 id=floor(g),d=(fract(g)-.5)*c; float h=fract(sin(dot(id,vec2(12.9,78.2))+part)*43758.5), r=length(d), a=atan(d.y,d.x)+h*6., R=c*(.20+.12*h), sh;
  if(h<.36) sh=smoothstep(.003,.0,r-R)*smoothstep(.0,.003,length(d-vec2(R*.45,R*.2))-R*.85); else { float ray=R*(.62+.62*pow(abs(cos(a*(h<.7?2.5:4.))),3.)); sh=smoothstep(.003,.0,r-ray); }
  return clamp(band+sh*step(.17,q.y),0.,1.)*(.72+.28*sin((uv.x+uv.y*.6)*700.)); }
`;
export function makeGifts({ add, rk, M, S }) {
  const wrap = rk(3, { USE_UV: 1, SIMPLE: WRAP, SROUGH: '.42' }), silk = rk(5, { USE_UV: 1, TINT: 'vec3(.12)' });
  // Velvet's own weave stays; only its dye and the metal thread are swapped in.
  silk.fragmentShader = S.surfFrag.replace('void main(){', STITCH + 'void main(){').replace('  #if KIND==4\n  { vec2 fu', `  { float gt=gownGold(vUv2); alb=mix(${PURPLE}*(.55+.9*mid),${GOLD},gt); metal=gt*.75; rough=mix(.62,.34,gt); sheen=mix(vec3(.11,.025,.17)*pow(1.-max(dot(n,v),0.),2.),vec3(0.),gt); }\n  #if KIND==4\n  { vec2 fu`);
  const g = [], put = (x, y, z, ry, ...a) => g.push(parcel(...a).applyMatrix4(m4(x, y, z, ry))), r = L.rng(12), D = L.DESK, front = D.z + D.d / 2;
  let y = 0; for (const [w, h, d, c] of [[.42, .085, .31, 0], [.38, .060, .28, 3], [.40, .075, .29, 1], [.33, .050, .25, 5], [.35, .070, .26, 2], [.27, .045, .20, 4]]) { put(-.03 + (r() - .5) * .05, y, front + .19 + (r() - .5) * .02, (r() - .5) * .5, w, h, d, c, h === .045); y += h + .001; }
  { const a = m4(.36, .008, front + .13, .12, -1.28); g.push(parcel(.26, .045, .36, 1, true).applyMatrix4(a)); }
  y = .485; for (const [w, h, d, c] of [[.34, .065, .26, 2], [.30, .055, .24, 0], [.24, .040, .18, 3]]) { put(L.CHAIRS[1][0] + (r() - .5) * .03, y, L.CHAIRS[1][1] - .02, L.CHAIRS[1][2] + (r() - .5) * .6, w, h, d, c, h === .04); y += h + .001; }
  put(D.x - .42, D.h + .002, D.z + .30, .35, .26, .05, .20, 5, true); put(D.x + .98, D.h + .002, D.z + .28, -.2, .30, .06, .22, 0, true);
  add(mergeGeometries(g), wrap); const c = L.CHAIRS[0]; add(gown(), silk, m4(c[0], 0, c[1], c[2]));
}
