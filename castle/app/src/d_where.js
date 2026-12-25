// Where things stand in the grounds. Positions follow maps/GROUNDS.md; where that file is silent, the outside design's own.
// x south, z west, metres from the front doors.
export const DRIVE = [[0, 18], [-12, 60], [-50, 140], [-115, 225], [-190, 300], [-255, 362], [-320, 420]];
const seg = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t); };
export const along = (line, x, z) => { let d = 1e9; for (let i = 0; i < line.length - 1; i++) d = Math.min(d, seg([x, z], line[i], line[i + 1])); return d; };
// The stopping place on the drive: between its third and fourth turns, 330 m out.
export const LOOK = [DRIVE[3][0] + (DRIVE[4][0] - DRIVE[3][0]) * .4, DRIVE[3][1] + (DRIVE[4][1] - DRIVE[3][1]) * .4];
export const PLAN = {
  steps: { z0: 3.4, n: 13, rise: 2 / 13, going: .4, w0: 8, w1: 10.5, get z1() { return this.z0 + this.n * this.going; } },
  hut: { x: -352, z: 144 }, gates: { x: -320, z: 420 }, willow: { x: -167, z: 191 }, beech: { x: -238, z: 66 }, pitch: { x: 67, z: 215 }, glass: { x: -154, z: -70 },
  ways: DRIVE.slice(0, -1).map((a, i) => [a[0], a[1], DRIVE[i + 1][0], DRIVE[i + 1][1], 2.5]),
  gone: [[-352, 144, 9, 9], [-560, 0, 164, 352], [-96, 342, 301, 18], [282, 155, 78, 190] /* the last three: the outside design's own wall, never solid: it crossed both of the Forest's paths and the drive. The wall that counts is in w_wall.js */],
  // Names shown once each, in our own words: [title, line, x, z, how far it reaches]
  names: [['The front steps', 'The oak doors behind you, the lawns falling away in front.', 0, 6, 16]],
  prep(groundAt, head) { for (const f of this.preps) f(groundAt, head); }, preps: [],
  // Trees are solid: a grid of trunks is kept so that walking asks only the few near the visitor. Kinds 5 and 7 are brambles and bushes.
  async trees(list, groundAt, turn = async () => { }) { for (const f of this.growers) { await f(list, groundAt, turn); await turn('grounds: grown'); } const m = this.trunks = new Map(); for (const t of list) { if (t[4] === 5 || t[4] === 7) continue; const k = Math.floor(t[0] / 8) + ',' + Math.floor(t[2] / 8); (m.get(k) || m.set(k, []).get(k)).push([t[0], t[2], t[4] === 2 ? 1.2 : Math.min(.8, Math.max(.22, t[3] * .02))]); } }, growers: [], trunks: new Map(),
  treeAt(x, z, R) { const i = Math.floor(x / 8), j = Math.floor(z / 8); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const t of this.trunks.get(a + ',' + b) || []) if ((x - t[0]) ** 2 + (z - t[1]) ** 2 < (t[2] + R) ** 2) return true; return false; },
  out(x, z) { return Math.hypot(x, z) > 1700; } };
// No grass blades on the drive, the steps or the gravel.
export const bare = (X, Z, h) => along(DRIVE, X, Z) < 2.7 + h || (Math.abs(X) < 17 && Z < 18.5) || PLAN.bares.some(f => f(X, Z)); PLAN.bares = [];
