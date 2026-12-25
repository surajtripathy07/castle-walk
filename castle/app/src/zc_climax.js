// What happens at the founder's feet (B2 c17): the stone mouth opens, something comes down out of it, and the visitor has the visitor's eyes on the floor, as Harry did. No head and no eyes are ever made.
import { M } from './build.js'; import { EYE } from './world.js'; import { TAU, mix, cl, ease, puff, carried, curtain } from './c_kit.js'; import { snake, DEEPFLOOR } from './zc_carve.js'; import { LIPS } from './zc_chamber.js'; import { headedIn, hiss, rumble } from './c_pipe.js';
const C = (x, y, z) => [x - 90, y - 95, z - 6];
// One circle carries both the body and its wet track, so the track lies exactly where the body went: from between the statue's feet, past the visitor, and out through the gap between two pillars. The body only ever turns about the middle of it.
const HUB = [52.4, -172.3], R = 12, on = (a, r = R) => [-Math.cos(a) * r, Math.sin(a) * r], BODY = .74, LONG = 2.35, HIDDEN = -.95, GONE = 1.72;
const GREEN = [.40, .62, .33];
export function mouthPiece(W, Mesh) { const maw = new Mesh(), coil = new Mesh(), beast = new Mesh(), trail = new Mesh(), mist = new Mesh();
  puff(maw, [0, 0, -.06], [.62, .40, .34], 0, 1, M.PLAIN, [.004, .006, .005], [24, 14]);
  /* a ring, so that turning it slides the scales by and never shows an end */ snake(coil, Array.from({ length: 29 }, (_, i) => { const a = i / 28 * TAU; return [-Math.sin(a) * .38, Math.sin(a) * .07, -Math.cos(a) * .38]; }), () => .29, { round: 26, scales: 26, col: GREEN });
  snake(beast, Array.from({ length: 72 }, (_, i) => { const a = i / 71 * LONG, r = girth(i / 71), [x, z] = on(a); return [x, r * .93, z]; }), girth, { round: 18, scales: 44, col: GREEN, hug: (p, n) => cl(.70 + n[1] * .5, .14, 1) });
  const n = 44, w = 1.35, from = -.46, to = 1.50, row = (i) => { const a = mix(from, to, i / n), v = i / n * (to - from) * R; return [-1, 1].map(e => { const [x, z] = on(a, R + e * w); return [[x, 0, z], [e, 2 + v]]; }); };
  for (let i = 0; i < n; i++) { const [a, b] = row(i), [c, d] = row(i + 1); trail.quad(b[0], a[0], c[0], d[0], DEEPFLOOR, [.50, .56, .51], [0, 1, 0], 1, [b[1], a[1], c[1], d[1]]); }
  /* what is seen through the arch when the wall room behind it is not drawn: green dark, thicker over the floor */ const X = 10, Y = 12, V = (i, j) => { const x = i / X * 2 - 1, y = j / Y; return mist.v([x * 2.6, y * 6.2, 0], [0, 0, -1], [0, 0], M.GLOW, [.020, .060, .038].map(c => c * (.25 + 1.6 * Math.exp(-y * 4.2) + .22 * Math.exp(-(((y - .42) / .30) ** 2) - x * x * .8)) * (1 - .55 * x * x)), 1); }, id = []; for (let j = 0; j <= Y; j++) for (let i = 0; i <= X; i++) id.push(V(i, j)); for (let j = 0; j < Y; j++) for (let i = 0; i < X; i++) { const a = j * (X + 1) + i, b = a + 1, c = a + X + 1; mist.tri(a, c, b); mist.tri(b, c, c + 1); }
  return { maw: maw.done(), coil: coil.done(), beast: beast.done(), trail: trail.done(), mist: mist.done() }; }
const girth = (t) => .03 + (BODY - .03) * Math.min(1, t / .34) ** .72;

export function chamberGates({ X, G, S, W, tap, say, parts, put, calm }) {
  const s = G.mouth = { open: 0, want: 0, t: 99, slide: 0, sliding: 0, trail: 0 }, V = () => curtain(), feet = C(41, 0, -178.5), floor = feet[1], arch = W.links.get('u_wall').o.at; let lean = 0, told = false, wide = 0, near = 0;
  const facing = (to, p) => { const x = to[0] - p[0], z = to[2] - p[2]; return [Math.atan2(-x, -z), Math.atan2(to[1] - p[1] - EYE, Math.hypot(x, z))]; };
  const lips = [LIPS[0], LIPS[1] - 1.6, LIPS[2]], up = (u, p) => facing(lips, p), down = () => [-.34, -.20];
  // Backwards up the nave until the mouth is in the picture; from an aisle, first out through the gap between two pillars.
  const back = () => { const p = [S.p.x, floor, S.p.z], x = S.p.x + 90, z = S.p.z + 6, to = C(cl(x, 40, 42), 0, cl(z, -160.6, -150)), gap = -99.1 - 10.2 * Math.round((z + 99.1) / -10.2); return Math.abs(x - 41) > 5.4 ? [p, C(x, 0, gap), C(41, 0, gap), to] : [p, to]; };
  const speak = () => { if (s.want || S.ride) return; const a = X.audio(), way = back(), stay = [way.at(-1), way.at(-1)], thud = () => { const b = X.audio(); if (b) { rumble(b, 0, 1.1, .6); hiss(b, 0, .5, .45, 90, .7, 45); } }, scrape = () => { const b = X.audio(); if (b) { hiss(b, 0, 3.9, .34, 420, .6, 150); rumble(b, .1, 3.4, .20); for (let i = 0; i < 7; i++) hiss(b, .2 + i * .5, .4, .10, 1500, .9, 500); } };
    s.want = 1; s.t = 0; s.down = 0; s.trail = 0; if (a) { for (let i = 0; i < 6; i++) hiss(a, i * .24, .22, .16, 5400 - 520 * i); rumble(a, 2.0, 3.6, .34); for (let i = 0; i < 4; i++) hiss(a, 4.2 + i * .55, .5, .10, 900, .8, 300); }
    say('The stone mouth', 'It is opening, wider and wider. Something is stirring inside it.');
    carried({ S, W, X }, [...calm ? [{ veil: 1, s: .3 }, { place: 'cos_long', at: way.at(-1), yaw: up(0, way.at(-1))[0], pitch: up(0, way.at(-1))[1], quick: .05 }, { veil: 0, s: .3 }] : [{ path: way, time: 1.6 + Math.min(2.2, .11 * Math.hypot(way[0][0] - way.at(-1)[0], way[0][2] - way.at(-1)[2])), pace: ease, turn: 2.6, look: up }], { path: stay, time: 3.9, turn: 3, look: up },
      { go: () => { s.down = 1; say('Shut your eyes', 'Do not look up. Keep your eyes on the floor.'); }, path: stay, time: .55, turn: 6, look: down }, { veil: 1, s: .12 }, { go: thud, path: stay, time: .75, turn: 30, look: down },
      ...calm ? [] : [{ go: () => { s.sliding = 1; s.slide = 0; scrape(); }, veil: 0, s: .35 }, { path: stay, time: 3.7, turn: 1, look: () => [-.44, -.20] }, { veil: 1, s: .35 }],
      { go: () => { s.sliding = 0; s.trail = 1; }, path: stay, time: .9, turn: 1, look: () => [-.34, -.16] }, { go: () => X.say('You look', 'miles down', 'Nothing. But the floor is wet now, in a track as wide as a door, going from the foot of the statue off between the pillars.'), veil: 0, s: 1.2 }]); };
  // The visitor's sight narrows to the mouth as it opens; on a tall screen the face is else no bigger than a coin. The engine sets the angle itself only when the window changes, so a new angle that is not ours is the new wide one.
  const narrow = (dt) => { const cam = globalThis.cam, to = S.ride && s.want && s.t > 1.6 && !s.down ? 1 : 0; if (!cam || !near && !to) return; near = to || near > .004 ? near + (to - near) * (1 - Math.exp(-dt * (to ? 1.5 : 9))) : 0; if (cam.fov !== s.fov) wide = cam.fov; s.fov = near ? wide * (1 - .50 * near) : wide; cam.fov = s.fov; cam.updateProjectionMatrix(); };
  tap(C(41, 0, -177), 4.6, [0, 23], speak, { reach: 26, on: () => !s.want });
  tap(C(40.2, 0, -175.3), .5, [-.1, .5], () => { const a = X.audio(); a && hiss(a, 0, .5, .06, 2400, .7); say('A small black diary', 'You think of a word and it is there on the page, in your own hand. It sinks in. After a moment the ink comes back up, and it is an answer.'); }, { reach: 3 });
  for (const [i, [x, z]] of W.rooms.cos_long.pillars.entries()) tap([x, 0, z], 1.5, [0, 6.5], () => { const a = X.audio(); a && hiss(a, 0, .7, .07, 4200, 1.2); say('A carved serpent', i % 3 ? 'Its eyes are holes. You walk past, and they are still on you.' : 'Every pillar has one. You would swear that head was turned the other way.'); }, { reach: 6 });
  return (dt) => { s.t += dt; narrow(dt); const m = parts(); if (m?.mist) { m.mist.visible = !!G.serpents?.far; if (m.mist.visible) put(m.mist, [arch[0], arch[1], arch[2] + .55], 0); }
    if (S.cell !== 'cos_long') { if (!S.ride) { s.want = s.open = s.trail = s.sliding = 0; told = false; } return; }
    if (!s.want && !S.ride && S.owner === 'castle') { const z = S.p.z + 6; if (!told && z < -157) { told = true; say('Salazar Slytherin', 'An old stone face, right up under the roof, and a mouth shut tight. Walk up to his feet, or touch him, and hiss.'); }
      lean = headedIn(S, [cl(S.p.x, feet[0] - 4.5, feet[0] + 4.5), 0, feet[2]], [0, -1], 5) ? lean + dt : 0; if (lean > .45) speak(); } else lean = 0;
    if (s.want && s.t > 2.3) s.open = cl(s.open + dt / 3, 0, 1); if (s.sliding) s.slide += dt;
    if (!m?.maw) return; const k = ease(s.open);
    m.maw.visible = s.open > .02; m.maw.scale.set(1 + .35 * k, Math.max(.05, k * 2.5), 1); put(m.maw, [LIPS[0], LIPS[1] - .78 * k, LIPS[2]], 0);
    /* a body too thick to see the sides of, turning over in the dark: only its scales go by */ const seen = s.want && !s.trail && !s.sliding ? ease((s.open - .45) / .45) : 0; m.coil.visible = seen > 0; if (seen) { m.coil.scale.set(1.28, 1.25, 1.28); put(m.coil, [LIPS[0], LIPS[1] - 1.05 + .42 * seen, LIPS[2] - .88 + .46 * seen], s.t * .75 - 3.2); }
    m.beast.visible = !!s.sliding; if (s.sliding) put(m.beast, C(HUB[0], 0, HUB[1]), mix(HIDDEN, GONE, cl(s.slide / 4.0, 0, 1)));
    m.trail.visible = !!s.trail || !!s.sliding; put(m.trail, C(HUB[0], .006, HUB[1]), 0); }; }
