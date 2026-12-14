export const HALF_W = 13, LEN = 72, BAYS = 8, BAY = 8.5, BAY0 = -2;
export const TABLE_X = [-8.3, -3.4, 3.4, 8.3], TABLE_Z0 = -7, TABLE_Z1 = -57, TABLE_HW = 0.62, TABLE_Y = 0.8;
export const BENCH_OFF = 1.02, BENCH_HW = 0.17, BENCH_Y = 0.46;
export const DAIS_Z = -60, DAIS_STEPS = 3, DAIS_RISE = 0.18, DAIS_TREAD = 0.45;
export const DAIS_Y = DAIS_STEPS * DAIS_RISE;
export const HIGH_Z = -65, HIGH_HX = 8;
export const DOOR_HW = 2.5, DOOR_Z = 0.6, DOOR_SPRING = 5.2, DOOR_H = 8.4;
export const WIN = { hw: 1.7, sill: 5.9, spring: 11.4, depth: 0.95 };
export const ENDWIN = [{ x: 0, hw: 2.5, sill: 6.2, spring: 13.2 }, { x: -7.6, hw: 1.8, sill: 6.2, spring: 11.2 }, { x: 7.6, hw: 1.8, sill: 6.2, spring: 11.2 }];
// Entrance Hall, from the book plan. Looking out of the Great Hall (+z) your right is -x: the stair climbs that way, the front doors are at +x.
export const ENT = { z0: 6, z1: 17.5, x0: -16, x1: 13, top: 15, vest: 7, stairZ: 10.7, footX: -3.6, run: .32, rise: .18, steps: 28, corHW: 1.8, corEnd: 31, upZ: 14.1, upHW: 1.6, upEnd: -26, frontZ: 11.75 };
export const LANDING = ENT.steps * ENT.rise, LANDING_X = ENT.footX - ENT.steps * ENT.run;
// [x, y, z, wall yaw]: the side the bracket is fixed to.
export const ENT_TORCHES = [[-2.75, 3.3, 17.5, -1.5708], [3.0, 3.3, 17.5, -1.5708], [9.2, 3.3, 17.5, -1.5708], [9.6, 3.3, 6, 1.5708], [-9.625, 2.9, 6, 1.5708], [-13.725, 2.9, 6, 1.5708], [13, 3.4, 7.2, 0], [13, 3.4, 16.3, 0], [-16, 2.9, 9.7, 3.1416], [-16, 8.2, 11.7, 3.1416], [-16, 8.2, 16.6, 3.1416], [1.8, 2.7, 24.5, 0], [-21, 7.7, 15.7, -1.5708], [-1.8, 2.7, 29.2, 3.1416], [-24.4, 7.7, 12.5, 1.5708]];
// Free-standing columns [x, z], drawn and walked around from the same list.
export const ENT_COLS = [[5.6, 17.3], [11.6, 17.3], [11.6, 6.2], [-11.675, 6.2]];
// House-point hourglasses on the Great Hall side, Slytherin nearest the doors like the tables. col is the banner atlas column, fill the points earned.
export const HOURS = [{ x: -8.6, col: 1, fill: .62, gem: [.02, .70, .20] }, { x: -10.65, col: 2, fill: .50, gem: [.05, .19, .95] }, { x: -12.7, col: 3, fill: .42, gem: [1.0, .43, .02] }, { x: -14.75, col: 0, fill: .70, gem: [.85, .025, .045] }];
export const HOUR = { hw: .72, y0: .95, spring: 3.9, depth: 1.15, glass0: 1.12, glassH: 2.76, z: 5.48 };
// Radius of the glass at height t in 0..1, waisted in the middle.
export const hourR = (t) => { const u = Math.abs(t * 2 - 1), b = Math.min(1, Math.max(0, (u - .04) / .5)), e = Math.max(0, (u - .62) / .38); return .045 + .40 * (b * b * (3 - 2 * b)) * Math.sqrt(1 - .55 * e * e); };
// Where a visitor stands to try a closed door: [x, z, direction to the door x, z].
export const TRY = [[-4.2, -70.75, 0, -1], [-14.8, 8, -1, 0], [0, 29.5, 0, 1], [-24.5, 14.1, -1, 0], [12.2, 11.75, 1, 0]];
export const PIER_D = 0.85, PIER_HW = 0.75;
export const MOON = norm([0.80, 0.56, 0.20]);
export const VOL = { min: [-13, 0, -72], size: [26, 20, 72], n: [40, 30, 108] };
export const FLOORMAP = { w: 384, h: 1064 };

export function norm(v) { const l = Math.hypot(...v); return v.map(x => x / l); }
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// Equal-centred pointed arch: each side is an arc whose centre sits on the springing line.
export function archPoints(hw, spring, sharp = 1, n = 12) {
  const R = hw * (1 + sharp), cx = R - hw, a1 = Math.acos(cx / R), pts = [];
  for (let i = 0; i <= n; i++) { const a = a1 * i / n; pts.push([-(Math.cos(a) * R - cx) , spring + Math.sin(a) * R]); }
  const right = pts.slice(0, -1).reverse().map(([x, y]) => [-x, y]);
  return pts.concat(right);
}
export function archApex(hw, spring, sharp = 1) { const R = hw * (1 + sharp); return spring + Math.sqrt(R * R - (R - hw) ** 2); }

// Order is shuffled, so a prefix of the list is still an even field: the phone tier and the baker both use prefixes.
export function candles(total = 2400) {
  const r = rng(77), out = [], cell = new Map(), key = (x, y, z) => `${Math.floor(x / .9)},${Math.floor(y / .9)},${Math.floor(z / .9)}`;
  let guard = 0;
  while (out.length < total && guard++ < total * 40) {
    const overTable = r() < 0.62;
    const tx = TABLE_X[Math.floor(r() * 4)];
    let x = overTable ? tx + (r() + r() - 1) * 2.1 : (r() * 2 - 1) * 11.2;
    let z = -3 - r() * 66;
    const edge = Math.abs(x) / 11.5;
    let y = 4.3 + Math.pow(r(), 1.35) * 8.2 + edge * edge * 0.8 + Math.sin(z * .21 + x * .35) * .7;
    const high = r() < .07;
    if (high) { x = (r() * 2 - 1) * 9; z = -61.5 - r() * 8; y = 3.1 + r() * r() * 3.4; }
    const k = key(x, y, z);
    if (cell.has(k)) continue;
    cell.set(k, 1);
    out.push([x, y, z, 0.2 + r() * 0.3, r()]);
  }
  return out;
}

// Axis-aligned stand-ins the light baker traces against. mat: 0 stone, 1 floor, 2 wood, 3 side window, 4 end window.
export function proxies() {
  const b = [], box = (x0, x1, y0, y1, z0, z1, mat) => b.push({ min: [x0, y0, z0], max: [x1, y1, z1], mat });
  box(-14, 14, -1, 0, -73, 0.4, 1);
  for (const s of [-1, 1]) {
    const X0 = s > 0 ? 13 : -14.5, X1 = s > 0 ? 14.5 : -13;
    box(X0, X1, 0, WIN.sill, -73, 1, 0); box(X0, X1, 15, 17, -73, 1, 0);
    for (let i = 0; i <= BAYS; i++) {
      const z = BAY0 - i * BAY, zc = z - BAY / 2;
      box(s > 0 ? 13 - PIER_D : -13, s > 0 ? 13 : -13 + PIER_D, 0, 16, z - PIER_HW, z + PIER_HW, 0);
      box(X0, X1, WIN.sill, 15, zc + WIN.hw, z + BAY / 2 - WIN.hw, 0);
      if (i < BAYS) box(s > 0 ? 13.9 : -14.1, s > 0 ? 14.1 : -13.9, WIN.sill, 14.2, zc - WIN.hw, zc + WIN.hw, 3);
    }
  }
  box(-14, 14, 0, 6.2, -73.5, -72, 0); box(-14, 14, 16, 18, -73.5, -72, 0);
  let px = -14; for (const w of [...ENDWIN].sort((a, c) => a.x - c.x)) { box(px, w.x - w.hw, 6.2, 16, -73.5, -72, 0); box(w.x - w.hw, w.x + w.hw, 6.2, 16, -73.3, -73, 4); px = w.x + w.hw; } box(px, 14, 6.2, 16, -73.5, -72, 0);
  box(-14, 14, 0, 18, 0, 1, 0);
  for (const x of TABLE_X) {
    box(x - TABLE_HW, x + TABLE_HW, TABLE_Y - .09, TABLE_Y, TABLE_Z1, TABLE_Z0, 2);
    for (const s of [-1, 1]) box(x + s * BENCH_OFF - BENCH_HW, x + s * BENCH_OFF + BENCH_HW, BENCH_Y - .06, BENCH_Y, TABLE_Z1 + .1, TABLE_Z0 - .1, 2);
    for (let i = 0; i <= 15; i++) { const z = TABLE_Z0 - .7 - i * (TABLE_Z0 - TABLE_Z1 - 1.4) / 15;
      box(x - .42, x + .42, 0, .72, z - .05, z + .05, 2);
      for (const s of [-1, 1]) box(x + s * BENCH_OFF - .13, x + s * BENCH_OFF + .13, 0, .42, z - .04, z + .04, 2); }
  }
  for (let i = 0; i < DAIS_STEPS; i++) box(-13, 13, 0, (i + 1) * DAIS_RISE, -72, DAIS_Z - i * DAIS_TREAD, 0);
  box(-HIGH_HX, HIGH_HX, DAIS_Y, DAIS_Y + .82, HIGH_Z - .55, HIGH_Z + .55, 2);
  for (let i = -7; i <= 7; i++) box(i * 1.05 - .3, i * 1.05 + .3, DAIS_Y + .4, DAIS_Y + (i ? 1.75 : 2.6), HIGH_Z - 1.35, HIGH_Z - 1.2, 2);
  return b;
}
export function norm2(x, y) { const l = Math.hypot(x, y); return l > 1e-9 ? [x / l, y / l] : null; }
