// The wall round the grounds: plain mortared rubble, running on from both ends of the short stretch at the gates. The lake closes the east side and the Forest hides the north end.
// Its line is castle/outside/GROUNDS.md section 7, kept inside the lane to the village so the lane stays outside it.
import { STONE, WOOD, ROUGH, PLAIN } from './d_kit.js'; import { PLAN } from './d_where.js'; import { GATE } from './d_lawns.js'; import { hsh } from './h_kit.js';

const stub = (s) => { const { c, e, half } = GATE, u = s * (half + 1.6 + 46); return [c[0] + e[0] * u, c[1] + e[1] * u]; };
export const WALL = {
  // from the gates' south stub round the lawns to the lake shore
  south: [stub(1), [-200, 492], [-80, 527], [60, 556], [200, 574], [320, 566], [400, 516], [430, 400], [432, 200], [412, 60], [392, -70], [384, -150]],
  // from the gates' north stub on into the trees
  north: [stub(-1), [-392, 338], [-432, 292], [-470, 240]],
  // the field gate left standing open, where a walk due south from the lawns meets the wall
  gateAt: 60,
};

export function boundary({ G, KO, g0, far }) {
  const L = far.head.level, len = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const round = (pts) => { let p = pts; for (let r = 0; r < 2; r++) { const q = [p[0]]; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); } q.push(p.at(-1)); p = q; } return p; };
  const walk = (pts, step) => { const out = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.round(len(a, b) / step)); for (let k = 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); } return out; };
  const COL = [[.082, .08, .075], [.075, .073, .068], [.088, .085, .077], [.07, .069, .065]], MOSS = [.05, .064, .036], WOODC = [.17, .16, .14];
  // Seen from a few metres the wall must not be a clean box: near the gates, the field gate and the lake end each length is three stones' runs of uneven height and thickness under rough overhanging cope stones, green at the foot. Elsewhere it is only ever a line, and stays one box and a cope.
  const NEAR = [412, 61], close = (m, along) => along < 90 || len(m, NEAR) < 135;
  let n = 0, gate = null;
  const piece = (a, b, sd, h, rich, rag = 0) => {
    const l = len(a, b), an = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), parts = rich ? 3 : 1;
    for (let q = 0; q < parts; q++) { const u0 = q / parts, u1 = (q + 1) / parts, A = [a[0] + (b[0] - a[0]) * u0, a[1] + (b[1] - a[1]) * u0], B = [a[0] + (b[0] - a[0]) * u1, a[1] + (b[1] - a[1]) * u1], m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], ya = g0(A[0], A[1]), yb = g0(B[0], B[1]), lo = Math.min(ya, yb), hi = Math.max(ya, yb);
      const k = hsh(sd, q, 1), c = COL[Math.floor(k * 4) % 4], top = hi + Math.max(.35, h + (rich ? .22 * (hsh(sd, q, 2) - .5) : 0) + rag * (hsh(sd, q, 10) - .5)), w = rich ? .31 + .07 * hsh(sd, q, 3) : .34, lean = !rich && hsh(sd, 4) < .12 ? (k < .5 ? .035 : -.035) : rich ? .02 * (hsh(sd, q, 5) - .5) : 0;
      KO.obox(m[0], m[1], l / parts / 2 + .03, w, lo - 1.5, top, an + lean, c, STONE, 'y'); KO.obox(m[0], m[1], l / parts / 2 + (rich ? -.04 : .04), w + (rich ? .13 : .08), top, top + (rich ? .13 + .1 * hsh(sd, q, 6) : .16), an + lean + (rich ? .05 * (hsh(sd, q, 7) - .5) : 0), c.map(v => v * (rich ? .68 : .8)), rich ? ROUGH : STONE); n += 2;
      if (rich && q !== 1) { KO.obox(m[0], m[1], l / parts / 2, w + .07, lo - .5, (ya + yb) / 2 + .18 + .3 * hsh(sd, q, 8), an, MOSS.map(v => v * (.8 + .4 * hsh(sd, q, 9))), PLAIN, 'y'); n++; } }
  };
  const run = (pts, sd, withGate) => {
    const P = walk(round(pts), 7); let from = P[0], since = 0, far0 = 0; const wetAt = P.findIndex((p, i) => i < P.length - 1 && Math.min(g0(p[0], p[1]), g0(P[i + 1][0], P[i + 1][1])) < L + .25);
    const stop = (p) => { if (len(from, p) > .5) G.lines.push([from[0], from[1], p[0], p[1], .45]); from = p; since = 0; };
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1], l = len(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], lo = Math.min(g0(a[0], a[1]), g0(b[0], b[1]));
      far0 += l; const h = 2.1 + .9 * Math.max(0, 1 - far0 / 60) + .16 * (hsh(i, sd + 1) - .5);
      // the field gate: this length is walled in from both ends to leave a gap one leaf wide
      if (withGate && !gate && a[1] > WALL.gateAt && b[1] <= WALL.gateAt) { const g = (l - 3.6) / 2, pa = [a[0] + t[0] * g, a[1] + t[1] * g], pb = [b[0] - t[0] * g, b[1] - t[1] * g]; piece(a, pa, i * 7 + sd, h, true); piece(pb, b, i * 7 + sd + 1, h, true); /* the wall's walk-lines stop short of the posts, which stand alone and round, so a slanting walk slides off them into the gap */ stop([pa[0] - t[0] * .6, pa[1] - t[1] * .6]); from = [pb[0] + t[0] * .6, pb[1] + t[1] * .6]; gate = { a: pa, b: pb, t, h, y: (g0(pa[0], pa[1]) + g0(pb[0], pb[1])) / 2 }; continue; }
      // into the lake: the wall gives out and its stones lie where they fell, the last of them half under
      if (lo < L + .25) { stop(a); for (let q = 0; q < 8; q++) { const u = .6 + q * 1.5 + hsh(q, sd, 11), v = (hsh(q, sd, 12) - .5) * (2.4 + q * .7), x = a[0] + t[0] * u - t[1] * v, z = a[1] + t[1] * u + t[0] * v, s = .45 + .4 * hsh(q, sd, 13), gy = Math.max(g0(x, z), L - 1.2), up = q < 5 ? .35 + 1.0 * hsh(q, sd, 14) : .1 + .4 * hsh(q, sd, 14); KO.obox(x, z, s * (.8 + .5 * hsh(q, sd, 15)), s * (.6 + .5 * hsh(q, sd, 17)), gy - .8, Math.max(gy, L - .25) + up, hsh(q, sd, 16) * 3.1, COL[q % 4].map(e => e * (gy < L + .1 ? .75 : 1)), q % 3 ? STONE : ROUGH, 'y'); n++; } return; }
      // the last lengths before the water are already coming down: lower, and ragged along the top
      const ruin = wetAt > 0 ? wetAt - i : 99; if (ruin <= 3) piece(a, b, i * 7 + sd, h * [0, .32, .55, .8][ruin], true, .9); else
      piece(a, b, i * 7 + sd, h, close(m, far0));
      if ((since += l) > 34) stop(b);
    }
    stop(P.at(-1));
  };
  run(WALL.south, 71, true); run(WALL.north, 91, false);
  if (gate) { const { a, b, t, h, y } = gate, mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n0 = [t[1], -t[0]], inn = n0[0] * -mid[0] + n0[1] * -mid[1] > 0 ? n0 : [-n0[0], -n0[1]] /* toward the doors */, an = Math.atan2(-t[1], t[0]);
    // two rough posts, taller than the wall: three stones each, none quite square on the one below
    [a, b].forEach((p, j) => { let y0 = y - 1.5; [1.5 + 1.25, 1.1, .95].forEach((hh, q) => { const s = .5 - q * .04; KO.obox(p[0] + (hsh(j, q, 21) - .5) * .08, p[1] + (hsh(j, q, 22) - .5) * .08, s, s, y0, y0 + hh, an + (hsh(j, q, 23) - .5) * .16, COL[(j + q) % 4], q === 1 ? ROUGH : STONE, 'y'); y0 += hh; }); KO.obox(p[0], p[1], .58, .58, y0, y0 + .16, an + .1, COL[3].map(v => v * .7), ROUGH); n += 4; G.posts.push([p[0], p[1], .3]); });
    // the leaf: five bars, two stiles and a brace of weathered wood, hinged on the first post and swung back toward the lawn, standing a little off the wall so it is seen against the grass
    const sw = .5, g = [-t[0] * Math.cos(sw) + inn[0] * Math.sin(sw), -t[1] * Math.cos(sw) + inn[1] * Math.sin(sw)], ga = Math.atan2(-g[1], g[0]), W = 3.3, at = (u) => [a[0] + inn[0] * .55 + g[0] * (.15 + u), a[1] + inn[1] * .55 + g[1] * (.15 + u)], c = at(W / 2);
    for (let r = 0; r < 5; r++) { KO.obox(c[0], c[1], W / 2, .035, y + .22 + r * .27, y + .33 + r * .27, ga, WOODC.map(v => v * (.85 + .3 * hsh(r, 31))), WOOD); n++; }
    for (const u of [0, W]) { const s = at(u); KO.obox(s[0], s[1], .06, .06, y + .08, y + 1.55, ga, WOODC, WOOD); n++; }
    { const s0 = at(.1), s1 = at(W - .1); KO.limb([s0[0], y + .27, s0[1]], [s1[0], y + 1.35, s1[1]], .04, .04, WOODC.map(v => v * .85), WOOD, 4); }
    G.posts.push([c[0], c[1], .5], [at(W)[0], at(W)[1], .4], [at(W * .25)[0], at(W * .25)[1], .4]);
    PLAN.names.push(['The boundary wall', 'It runs from the lake round to the gates. This field gate stands open; the hills are beyond.', mid[0] + inn[0] * 14, mid[1] + inn[1] * 14, 45]);
  }
  G.wallLengths = n; G.wallGate = gate && [(gate.a[0] + gate.b[0]) / 2, (gate.a[1] + gate.b[1]) / 2];
}
