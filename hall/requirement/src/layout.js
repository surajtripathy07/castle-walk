export const COR = { x: 7.5, z: 3.6, spring: 3.5, apex: 5.0 };
export const ROOM = { x: 6.2, z0: -.6, z1: -19.6, spring: 3.35, apex: 5.9 };
export const PIER_Z = [-1.0, -4.6, -8.2, -11.8, -15.4, -19.0];
export const DOOR = { hw: .74, spring: 1.72, apex: 2.82, frame: .34 };
export const VOL = { n: [56, 22, 84], min: [-7.8, 0, -19.9], size: [15.6, 6.0, 23.8] };
export const FLOORMAP = { w: 384, h: 592 };
export const MOON = (() => { const v = [.90, .30, .20], l = Math.hypot(...v); return v.map(a => a / l); })();
export const WIN = { x: 7.5, z: 1.9, hw: .95, sill: 1.0, spring: 2.6, apex: 3.9 };
export const MIRROR = { z: -19.15, hw: 1.15, h: 3.3 };
export const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const norm2 = (x, y) => { const l = Math.hypot(x, y); return l < 1e-9 ? null : [x / l, y / l]; };
// Two-centred pointed arch; returns the half-curve height at |x|.
export const archY = (x, hw, spring, apex) => { const h = apex - spring, c = (h * h - hw * hw) / (2 * hw), R = hw + c; return spring + Math.sqrt(Math.max(0, R * R - (Math.abs(x) + c) ** 2)); };
// A low pointed vault: too flat for two true circle arcs, which would dip at the crown.
export const vaultY = (x, hw, spring, apex) => spring + (apex - spring) * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / hw), 1.28)), .60);
export const vaultPts = (hw, spring, apex, n = 14) => { const o = []; for (let i = -n; i <= n; i++) { const x = Math.sin(i / n * 1.5708) * hw; o.push([x, vaultY(x, hw, spring, apex)]); } return o; };
export const archPts = (hw, spring, apex, n = 14) => { const h = apex - spring, c = (h * h - hw * hw) / (2 * hw), R = hw + c, a1 = Math.atan2(h, c), o = []; for (let i = 0; i <= n; i++) { const a = a1 * i / n; o.push([-(Math.cos(a) * R - c), spring + Math.sin(a) * R]); } for (let i = n - 1; i >= 0; i--) o.push([-o[i][0], o[i][1]]); return o; };
// [x, y, z, group]: groups flicker apart, so neighbouring pools breathe out of step.
export const TORCHES = [];
PIER_Z.slice(1, 5).forEach((z, i) => { for (const s of [-1, 1]) TORCHES.push([s * 5.28, 2.42, z, (i + (s > 0 ? 1 : 0)) % 2]); });
for (const s of [-1, 1]) TORCHES.push([s * 3.95, 2.42, -19.12, s > 0 ? 1 : 0]);
// [x, z, height of wax, radius]: stubs burning low on saucers between the cushions.
export const CANDLES = [[-.62,-6.15,.16,.030],[-.50,-6.30,.10,.026],[-.74,-6.33,.07,.032],[.62,-12.35,.14,.028],[.74,-12.20,.20,.026],[.50,-12.18,.08,.034],[.80,-12.42,.06,.030],[-2.55,-9.75,.12,.028],[-2.43,-9.88,.18,.026],[2.65,-8.15,.15,.030],[2.77,-8.02,.08,.034],[1.55,-16.1,.12,.030],[1.43,-16.22,.18,.026]];
// Stubs along the bookcase tops and the instrument cabinets light the vault and the far wall from below. Fifth number: the height they stand at.
const LEDGE = 3.10, stub = (() => { const r = rng(404); return (x, z, y, n, along) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * .115 + (r() - .5) * .03, q = (r() - .5) * .07; CANDLES.push([x + (along ? q : o), z + (along ? o : q), .06 + r() * .15, .025 + r() * .010, y]); } }; })();
// [x, y, z, group, strength, softness]: one lamp per cluster for the baker.
export const GLOWS = [];
for (let i = 0; i < 5; i++) for (const s of [-1, 1]) for (const o of [-.85, .85]) { const z = (PIER_Z[i] + PIER_Z[i + 1]) / 2 + o; stub(s * 5.88, z, LEDGE, 3 + (i + (o > 0)) % 2, true); GLOWS.push([s * 5.62, LEDGE + .22, z, (i + (o > 0 ? 1 : 0) + (s > 0 ? 1 : 0)) % 2, .62, .10]); }
for (const s of [-1, 1]) for (const x of [2.05, 3.15]) { stub(s * x, -19.28, 2.79, 4, false); GLOWS.push([s * x, 3.02, -19.2, x > 3 ? 1 : 0, .55, .10]); }
for (const s of [-1, 1]) { stub(s * 2.86, -19.22, 1.39, 1, false); stub(s * 2.30, -19.22, .89, 1, false); stub(s * 2.36, -19.22, 1.89, 1, false); for (const [x, y] of [[2.86, 1.62], [2.30, 1.10], [2.36, 2.1]]) GLOWS.push([s * x, y, -19.12, 0, .13, .04]); }
export const COR_TORCH = [-5.2, 2.2, 3.12];
// [x, z, size, height, yaw, tint]
export const CUSHIONS = (() => { const r = rng(77), o = []; const tint = [0, 1, 2, 3, 4, 5];
  const ring = (cx, cz, R, n, a0, a1) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * (i + .5) / n + (r() - .5) * .18, q = R * (1 + (r() - .5) * .22); o.push([cx + Math.cos(a) * q, cz + Math.sin(a) * q, .42 + r() * .16, .17 + r() * .06, r() * 6.28, tint[(i * 5 + (r() * 3 | 0)) % 6]]); } };
  ring(0, -6.3, 1.95, 8, .5, 5.8); ring(-.2, -12.6, 2.1, 9, 3.6, 9.0); ring(.1, -9.5, .55, 2, 0, 6.28);
  o.push([-4.75, -3.0, .56, .22, .5, 1], [-4.62, -6.6, .5, .2, 2.1, 4], [4.7, -10.0, .54, .21, 1.0, 0], [4.6, -13.4, .5, .2, 2.6, 3], [-4.7, -13.7, .55, .21, .2, 2], [2.35, -16.9, .55, .22, 1.2, 1], [-2.5, -16.7, .5, .2, .3, 5]); return o; })();
export const SCARF = 7;
export const STACKED = [[CUSHIONS[2][0] + .06, CUSHIONS[2][1] - .05, .46, .18, 2.2, 3, .24], [-4.7, -3.1, .48, .18, 1.4, 5, .30], [2.4, -16.85, .47, .18, 2.0, 0, .30]];
const box = (a, b, mat) => ({ min: [0, 1, 2].map(k => Math.min(a[k], b[k])), max: [0, 1, 2].map(k => Math.max(a[k], b[k])), mat });
// Materials: 0 stone, 1 wood and books, 2 floor, 3 silk, 4 window (emits moonlight only).
export function proxies() {
  const o = [], R = ROOM, C = COR, b = (x0, y0, z0, x1, y1, z1, m) => o.push(box([x0, y0, z0], [x1, y1, z1], m));
  b(-8.4, -.3, -20.4, 8.4, 0, 4.4, 2);
  b(-8.4, 0, -.55, -.74, 6, -.02, 0); b(.74, 0, -.55, 8.4, 6, -.02, 0); b(-.74, 2.6, -.55, .74, 6, -.02, 0); b(-.74, 0, -.5, .74, 2.6, -.1, 1);
  for (const s of [-1, 1]) { b(s * R.x, 0, R.z1 - .6, s * 8.4, 7, R.z0, 0); for (let i = 0; i < 5; i++) { const z0 = PIER_Z[i], z1 = PIER_Z[i + 1]; b(s * 5.78, 0, z0 - .3, s * 6.3, 3.15, z1 + .3, 1); b(s * 5.70, 3.0, z0 - .3, s * 6.3, 3.18, z1 + .3, 1); } for (const z of PIER_Z) b(s * 5.45, 0, z - .28, s * 6.3, R.spring, z + .28, 0); }
  b(-7, 0, R.z1 - .6, 7, 7, R.z1, 0); b(-MIRROR.hw - .2, 0, -19.6, MIRROR.hw + .2, MIRROR.h + .3, -19.1, 1);
  for (const s of [-1, 1]) for (const y of [.85, 1.35, 1.85, 2.35]) b(s * 1.75, y, -19.6, s * 3.45, y + .04, -19.1, 1);
  const vault = (hw, spring, apex, n, put, archY = vaultY) => { for (let i = 0; i < n; i++) { const x0 = -hw + 2 * hw * i / n, x1 = -hw + 2 * hw * (i + 1) / n, y = Math.min(archY(x0, hw, spring, apex), archY(x1, hw, spring, apex)); put(x0, x1, y); } };
  vault(R.x, R.spring, R.apex, 16, (x0, x1, y) => b(x0, y, R.z1 - .3, x1, 7.5, R.z0 + .05, 0));
  for (const z of PIER_Z) vault(5.5, R.spring - .1, R.apex - .42, 12, (x0, x1, y) => b(x0, y, z - .2, x1, 7, z + .2, 0));
  b(-8.4, 0, C.z, 8.4, 6, C.z + .6, 0); vault(1.8, C.spring, C.apex, 8, (z0, z1, y) => b(-8.4, y, z0 + 1.8, 8.4, 6.5, z1 + 1.8, 0), archY); b(-8.4, 0, -.1, -7.5, 6, 4, 0);
  b(7.5, 0, 0, 8, WIN.sill, 3.6, 0); b(7.5, WIN.apex - .3, 0, 8, 6, 3.6, 0); b(7.5, WIN.sill, 0, 8, 5, WIN.z - WIN.hw, 0); b(7.5, WIN.sill, WIN.z + WIN.hw, 8, 5, 3.7, 0); b(8.0, .5, 0, 8.1, 5, 3.6, 4);
  for (const c of [...CUSHIONS, ...STACKED]) { const k = c[2] * .78, y = c[6] || 0; b(c[0] - k, y, c[1] - k, c[0] + k, y + c[3] * 1.1, c[1] + k, 3); }
  return o;
}
