// Christmas: the lake is frozen, so the visitor may walk out on it. It is a floor at the water's own level; the wading rules of d_grounds see a floor and stand aside.
// The bed is nowhere deeper than 7 m and the ice runs on under the mountains, so depth cannot stop the visitor: the visitor is slowed and held OUT metres from the nearest bank the visitor could reach in the ordinary castle.
export const ICE_DEEP = 9; /* d_grounds asks for it; deeper than any bed, so its depth rule stays quiet */
const OUT = 240, SOFT = 30, NEAR = 14, SOFT_NEAR = 9;
/* Points about 90 m apart along every bank the ordinary castle lets the visitor walk to (flood fill of G.free without ice, 24 Dec; tools/xm_ice.mjs repeats it). */
const BANK = [-955, -90, -940, -185, -905, -295, -830, -360, -735, -345, -650, -295, -575, -230, -515, -155, -465, -70, -430, 20, -370, 100, -275, 90, -235, -50, 200, -5, 295, -10, 380, -55, 465, -105, 550, -150, 635, -195, 725, -235, -685, 650, -610, 715, 150, 935, 245, 930, 330, 885, 425, 860, 510, 815, 590, 760, 655, 690, 735, 635, 775, 535];
/* Banks the ordinary castle keeps shut, which the ice would open: the foot of the castle's cliff, and four edges of the Forest. */
const SHUT = [[-237, -66, -238, -78, -231, -95, -214, -145, -197, -176, -150, -200, -100, -207, -20, -196, 30, -196, 110, -184, 176, -165, 181, -140, 187, -90, 191, -60, 193, -14], [-957, -50, -957, -74], [-917, -244, -920, -232], [-860, 465, -828, 478, -812, 500, -802, 530, -782, 560, -745, 605, -700, 600, -694, 648], [-567, 748, -567, 749]];
/* how far the visitor still may go, and the way that shortens it: [metres, x, z] */
const farther = (x, z) => { let d = 1e9, n; for (let i = 0; i < BANK.length; i += 2) { const q = Math.hypot(x - BANK[i], z - BANK[i + 1]); if (q < d) { d = q; n = i; } } return [OUT - d, (x - BANK[n]) / (d || 1), (z - BANK[n + 1]) / (d || 1)]; };
const nearer = (x, z) => { let d = 1e9, X = 0, Z = 0; for (const l of SHUT) for (let i = 0; i < l.length - 2; i += 2) { const a = l[i + 2] - l[i], b = l[i + 3] - l[i + 1], u = Math.max(0, Math.min(1, ((x - l[i]) * a + (z - l[i + 1]) * b) / (a * a + b * b))), p = l[i] + a * u - x, q = l[i + 1] + b * u - z, m = Math.hypot(p, q); if (m < d) { d = m; X = p; Z = q; } } return [d - NEAR, X / (d || 1), Z / (d || 1)]; };
export function ice({ G }) {
  const L = G.level, bed = (x, z) => G.groundAt0(x, z), onIce = (x, z) => bed(x, z) < L - .05; let said = false, held = 0, quiet = 0;
  G.floors.push([-1400, 860, -1400, 1300, (x, z) => bed(x, z) < L ? L + .01 : -1e9, false]);
  // The stop itself is G.step's: only the part of the visitor's pace that leads outward is taken away, so the visitor is never pushed or carried. G.free is the backstop, and it always lets the visitor come back.
  // Hung on at the first step on foot: d_grounds makes its places before it defines G.free and G.step.
  let on = false; G.live.push(() => { if (on) return; on = true; const free = G.free, step = G.step;
  G.free = (x, z, ox, oz) => { if (!G.inside && onIce(x, z)) for (const f of [farther, nearer]) { const s = f(x, z)[0]; if (s < 0 && !(s > f(ox, oz)[0])) return false; } return free(x, z, ox, oz); };
  G.step = (dt, inp = {}) => { const me = G.me; quiet -= dt; if (G.fly?.on || G.inside || !onIce(me.x, me.z)) { held = 0; return step(dt, inp); } G.firm = [me.x, me.z]; /* the ice bears the visitor: from a bank too steep to stand on the visitor slides back to it, not to the shore the visitor set out from */
    let { wx, wz } = inp; if (wx === undefined) { const f = inp.f || 0, s = inp.s || 0, a = Math.sin(me.yaw), c = Math.cos(me.yaw); wx = -a * f + c * s; wz = -c * f - a * s; }
    let stop = null; for (const [f, soft, line] of [[farther, SOFT, 'It groans, far out, where the water is deepest. This is as far as anybody should go.'], [nearer, SOFT_NEAR, 'The ice is broken and heaped here, under the bank. There is no way up.']]) { const [s, nx, nz] = f(me.x, me.z), out = wx * nx + wz * nz; if (s > soft || out <= 0) continue; const k = Math.max(0, s / soft); wx -= nx * out * (1 - k); wz -= nz * out * (1 - k); if (k < .25 && out > .5) stop = line; }
    held = stop ? held + dt : 0; if (held > .8 && quiet <= 0) { quiet = 20; G.tell = ['The frozen lake', stop]; }
    else if (!said) { said = true; G.tell = ['The frozen lake', 'Hard as a road under the snow. Keep where you can see the bank.']; }
    return step(dt, { ...inp, wx, wz }); };
  });
}
