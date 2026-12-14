// Three outsides for one inside. All footprints are measured from map.json; only roofs, filler rooms, extra turrets and character differ.
import { Kit, LV, hash } from './kit.js';
import { makeGround } from './land.js';
const TOP = 54.6; // just over the seventh-floor ceiling (53.64)

export function prints(k) { const N = k.N, h = (ids, p) => k.hull(ids, p), F = {};
  const set = (f, o) => ({ ...f, ...o });
  F.hall = h(['great_hall']); F.chamber = h(['hall_chamber'], 1.2); F.entry = set(h(['entrance_hall']), { z0: N.front_gallery1.z1 - .5, x1: F.hall.x0 + .2 });
  F.ast = h(['astronomy_stair']);
  F.porch = { x0: F.ast.x1 - .2, x1: F.hall.x0 + .2, z0: F.ast.z0, z1: .6 };
  // Front range: only as deep as the rooms that need it; the corridors behind it stay low so their end windows see sky
  F.front = { x0: N.astro1.x0 - 1.6, x1: F.ast.x0 + .2, z0: N.mcgonagall.z0 - .3, z1: N.astro1.z1 + 1 };
  F.west3 = { x0: N.west_row0.x0 - 1.6, x1: N.west3.x1 + 1.6, z0: N.west3.z0 - 1.6, z1: F.front.z0 + .2 };
  F.inner = { x0: N.cabinet_room.x0 - .8, x1: F.entry.x0 + .2, z0: N.north1.z1 - .2, z1: F.front.z0 + .2 };
  F.link = { x0: N.link3.x0 - 1.6, x1: N.swivel.x1 + .8, z0: N.north7.z1 - .2, z1: F.west3.z0 + .2 };
  F.astro2 = { x0: N.astro2.x0 - 1.4, x1: N.astro2.x1 + 1.6, z0: N.north7.z1 - .2, z1: F.front.z0 + .2 };
  F.flit = { x0: N.flitwick.x0 - 1.6, x1: N.flitwick.x1 + 1.4, z0: N.north7.z1 - .2, z1: N.flitwick.z1 + 1.6 };
  F.lobby = { x0: N.raven_lobby.x0 - 1.6, x1: N.raven_lobby.x1 + 1.6, z0: F.flit.z1 - .2, z1: N.raven_lobby.z1 + 2 };
  F.defc = { x0: N.defence_class.x0 - 1.6, x1: F.link.x0 + .2, z0: N.defence_class.z0 - 1.6, z1: N.west3.z0 + .2 };
  F.defr = { x0: N.west3.x0 - 1.6, x1: N.wilfred1.x1 + 1.6, z0: N.west3.z0 - 1.6, z1: N.defence_stair.z1 + 1.2 };
  F.defl = { x0: F.defr.x1 - .2, x1: F.west3.x0 + .2, z0: N.west3.z0 - 1.6, z1: N.west3.z1 + 1.6 };
  F.bathf = { x0: N.bathroom_fl.x0 - 1.6, x1: N.wilfred1.x0, z0: N.north7.z1 - .2, z1: N.bathroom_fl.z1 + 1.6 };
  F.wil1 = { x0: N.wilfred1.x0 - 1.6, x1: N.wilfred1.x1 + 1.6, z0: N.north7.z1 - .2, z1: N.wilfred2.z0 - 1.4 };
  F.walk = { x0: N.wilfred3.x0 - 1.6, x1: N.wilfred2.x1 + 1.6, z0: N.wilfred2.z0 - 1.6, z1: N.wilfred2.z1 + 1.6 };
  F.walkW = { x0: N.wilfred3.x0 - 1.6, x1: N.wilfred3.x1 + 1.6, z0: N.owlery.z1 - 2, z1: F.walk.z0 + .2 };
  F.north = { x0: N.link3.x0 - 1.6, x1: N.front_gallery7.x0 + .2, z0: N.middle_left6.z0 - .5, z1: N.north7.z1 + 1.6 };
  F.arm = { x0: N.north4.x0 - 1, x1: F.north.x0 + .2, z0: N.north7.z0 - 1.6, z1: N.north7.z1 + 1.6 }; F.toilet = h(['toilet4']);
  F.fat = { x0: N.fat_lady_corridor.x0 - 1.6, x1: N.fat_lady_corridor.x1 + 1.6, z0: N.gryffindor.z1 - 2, z1: F.arm.z0 + .2 };
  F.nwall = { x0: N.north_wall.x0 - 1.6, x1: N.north_wall.x1 + .5, z0: N.north_wall.z0 - 1, z1: F.north.z0 + .2 };
  F.back = { x0: N.back_range.x0 - 5, x1: N.back_range.x1 + .2, z0: N.back_range.z0 - 1.6, z1: N.back_range.z1 + .5 };
  F.bstair = { x0: N.east_landing0.x0 - .5, x1: N.gallery3.x1 + 1.6, z0: N.east_landing3.z0 - 1.6, z1: N.east_landing0.z1 + 1.6 };
  F.spine = { x0: N.gallery3.x0 - 1.6, x1: N.gallery3.x1 + 1.6, z0: F.bstair.z1 - .2, z1: N.back_gallery2.z0 + 1 };
  F.stair = { x0: F.north.x1 - .2, x1: N.gallery7.x1 + 1.6, z0: N.back_gallery2.z0 - .5, z1: N.front_gallery7.z1 + 1.6 };
  F.south = { x0: F.stair.x1 - .2, x1: N.south5.x1 + 1.6, z0: N.barnabas.z0 - .5, z1: N.south7.z1 + 1.6 }; F.aisle = { x0: F.south.x0, x1: N.middle3.x1 + 1.6, z0: N.middle3.z0 - 1.6, z1: F.south.z0 + .2 };
  F.sbay = { x0: N.boys_bathroom7.x0 - 1.6, x1: N.boys_bathroom7.x1 + 1.6, z0: F.south.z1 - .2, z1: N.boys_bathroom7.z1 + 1 };
  F.charms = h(['charms'], 1); F.charms.z0 = F.south.z1 - .2; F.charms.z1 = N.charms.z1 + .4;
  F.srooms = { x0: F.spine.x1 - .2, x1: N.erised_room.x1 + 1.6, z0: Math.min(N.classroom2.z0, N.girls_bath4.z0, N.witch_class.z0) - 1.6, z1: F.aisle.z0 + .2 };
  F.charmsway = { x0: F.south.x1 - .2, x1: N.forbidden.x1 + 1.6, z0: N.south3.z0 - 1.6, z1: N.south3.z1 + 1.6 };
  F.east = { x0: N.runes.x0 - 1.6, x1: N.runes.x1 + 1.6, z0: N.long_corridor.z1 - .2, z1: F.charmsway.z1 };
  F.long = { x0: F.south.x1 - .2, x1: N.gargoyle_corridor.x1 + 1.6, z0: N.long_corridor.z0 - .5, z1: N.long_corridor.z1 + 1.6 };
  F.garg = { x0: N.gargoyle_corridor.x0 - .5, x1: N.gargoyle_corridor.x1 + 1.6, z0: N.backrow7.z1 - .2, z1: F.long.z0 + .2 };
  F.backR = { x0: F.bstair.x1 - .2, x1: N.backrow7.x1 + 1.6, z0: N.backrow7.z0 - 1.6, z1: N.backrow7.z1 + .5 };
  F.hosp = set(h(['hospital']), { z1: F.backR.z0 + .2 }); F.class5 = set(h([k.nodes.find(n => n.level === 5 && n.kind === 'room' && Math.abs(n.bounds.z1 - N.backrow5.z0) < 1).id]), { z1: F.backR.z0 + .2 }); F.slug = set(h(['slughorn']), { z1: F.backR.z0 + .2 }); F.slugc = h(['slughorn_class']);
  F.trophy = { x0: F.spine.x1 - .2, x1: N.armour_gallery.x1 + 1.6, z0: F.backR.z1 - .2, z1: N.trophy.z1 + 1.6 };
  F.mstair = set(h(['moving_stair']), { x0: N.moving_stair.x0 - .4, x1: N.headmaster.x0 + 3 });
  const mid = i => [(N[i].x0 + N[i].x1) / 2, (N[i].z0 + N[i].z1) / 2, (N[i].x1 - N[i].x0) / 2];
  F.T = { gry: mid('gryffindor'), north: mid('divination'), rav: mid('ravenclaw'), owl: mid('owlery'), head: mid('headmaster'), ast: mid('astronomy_stair') };
  return F; }
const slits = (a, b, step = 7.2, ev = 4) => { const r = []; for (let y = a; y < b; y += step) r.push([y, .9, 2.4, ev, 1]); return r; };
// What each tower holds, as window rows: [height, width, height of window, every nth side, shape]
const rows = k => { const N = k.N; return {
  gry: [...slits(6, 46, 7.2, 4), [49.6, 1.8, 3.6, 2, 0], [N.girls_dorm.y0 + 1.4, 1.1, 4.2, 2, 0]],
  north: [...slits(5, 62, 7.2, 3), [N.divination.y0 + 1.1, 1.5, 3.2, 2, 0]],
  rav: [...slits(6, 49, 7.2, 4), [N.ravenclaw.y0 + 2, 2.2, 7, 2, 0]],
  owl: [...slits(8, 55, 7.2, 3), [N.owlery.y0 + 1.8, 1.7, 4.4, 2, 5]],
  head: [...slits(6, 46, 7.2, 3), [N.headmaster.y0 + 1.8, 1.8, 4.6, 2, 0]] }; };
const door = k => { const F = k.F; k.win.push(k.mk([0, .02, F.ast.z1 + (k.astOut || 0)], [0, 1], 6.4, 8.4, 4, { node: 'entrance_hall', name: 'front doors', named: true, lit: 1.2 })); };
const boysDorm = (k, r, n = 8, y) => { const [cx, cz] = k.F.T.gry, N = k.N.boys_dorm; for (let i = 0; i < n; i++) { const a = (i + .5) / n * Math.PI * 2; if (k.solidAt(cx + Math.sin(a) * (r + 1.2), (y ?? N.y0 + .9) + 1.6, cz + Math.cos(a) * (r + 1.2))) continue; k.dormOut(cx, cz, a, r, y ?? N.y0 + .9); } };
Kit.prototype.dormOut = function (cx, cz, a, r, y) { // a gabled window standing out of a cone roof
  const g = this.g, n = [Math.sin(a), Math.cos(a)], t = [n[1], -n[0]], w = 1.15, h = 3.2, P = (u, yy, d) => [cx + n[0] * d + t[0] * u, yy, cz + n[1] * d + t[1] * u], s = this.s, b = r - 4.5;
  g.quad(P(-w, y, r), P(w, y, r), P(w, y + h, r), P(-w, y + h, r), s.stone); g.tri(P(-w, y + h, r), P(w, y + h, r), P(0, y + h + 2, r), s.stone, 0); g.quad(P(w, y, r), P(w, y, b), P(w, y + h, b), P(w, y + h, r), s.stone); g.quad(P(-w, y, b), P(-w, y, r), P(-w, y + h, r), P(-w, y + h, b), s.stone); g.quad(P(w, y + h, r), P(w, y + h, b), P(0, y + h + 2, b), P(0, y + h + 2, r), s.slate, 1); g.quad(P(-w, y + h, b), P(-w, y + h, r), P(0, y + h + 2, r), P(0, y + h + 2, b), s.slate, 1);
  this.win.push(this.mk(P(0, y + .3, r), n, 1.1, 2.8, 0, { node: 'boys_dorm', name: 'Harry’s dormitory', tower: 1, lit: hash(a, 2) < .6 ? 1 : 0 })); };

// ---------------------------------------------------------------- A. One great church on a rock
function A(k) { const F = k.F, R = rows(k), but = { step: 8.5, w: 1.5, d: 2.4, pin: 6.5 }, N = k.N; const G = (h, o = {}) => ({ t: 'gable', h, cope: 1, ...o });
  // Great Hall: buttressed, steep, the long front of the composition
  k.range('Great Hall', F.hall, 19.6, { bay: 8.6, but: { ...but, step: 8.6, w: 1.7, d: 3, pin: 8 }, butSides: 'fr', roof: G(19, { rose: 1, crest: 1, ax: 'x' }), bands: [2.2] });
  k.drum('flèche on the hall roof', (F.hall.x0 + F.hall.x1) / 2, (F.hall.z0 + F.hall.z1) / 2, [[34, 1.5], [44, 1.5]], { y0: 33, n: 8, top: { t: 'cone', h: 13, over: .4 }, fill: true, rows: [[39.5, .9, 3.4, 1, 5]] });
  k.range('Champions’ chamber', F.chamber, 8, { roof: G(7), but: 0 });
  k.range('Entrance Hall', { ...F.entry, z1: F.ast.z0 + 1 }, 17.5, { roof: G(9, { ax: 'z' }), but: 0 });
  k.range('Porch rooms', F.porch, 8.6, { roof: { t: 'flat', mh: .01 }, but: 0 });
  // West front left of the doors: gables to the lawn
  k.range('Front range', F.front, TOP, { roof: G(12, { dorm: 9, crest: 1 }), but: { ...but, step: 9.4 }, butSides: 'fl', bands: [11.2, 40] });
  for (const x of [F.front.x0 + 9, F.front.x0 + 35]) k.range('Front gable', { x0: x - 6.6, x1: x + 6.6, z0: F.front.z0 + 1, z1: F.front.z1 + 1.4 }, TOP + 1, { fill: true, bay: 4.4, ww: 1.9, wh: 4, roof: G(18, { ax: 'z', rose: 1, over: .3 }), but: { ...but, step: 13, pin: 9 }, butSides: 'f', bands: [11.2, 40] });
  k.range('Offices behind the front', F.inner, 11.6, { roof: { t: 'flat', mh: .01 }, but: 0 }); k.range('Defence corridor', F.west3, 26, { roof: G(6, { ax: 'x' }), but: 0 }); k.range('Turning stair', F.link, 26, { roof: G(6, { ax: 'z' }), but: 0 }); k.range('Astronomy passage', F.astro2, TOP, { roof: G(8, { ax: 'z', crest: 1 }), but: 0 });
  k.range('Flitwick’s range', F.flit, TOP, { roof: G(10, { ax: 'x' }), but: 0 }); k.range('Way to Ravenclaw', F.lobby, 40.4, { y0: 27, roof: G(7, { ax: 'z' }), but: 0 });
  // Window Walk: carried on tall open arches, so the seventh floor can see Hagrid's hut beneath it and the Defence windows look out between the piers
  const w0 = F.walk, wm = (N.wilfred2.z0 + N.wilfred2.z1) / 2; k.range('Window Walk', w0, TOP, { y0: 45.6, roof: G(8, { crest: 1, rose: 0, dorm: 11 }), but: 0 }); k.range('Window Walk, last turn', F.walkW, TOP, { y0: 45.6, roof: G(8, { ax: 'z' }), but: 0 });
  k.arcade('Walk arches', [w0.x0, w0.z1 - 1], [w0.x1, w0.z1 - 1], 1, -6, 30, 46, 7, 2.2); k.arcade('Walk arches, inner', [F.walkW.x1 + .8, w0.z0 + 1.5], [F.defr.x0 - .5, w0.z0 + 1.5], 1.4, -6, 33, 46, 2, 2.2); k.arcade('Walk arches, side', [F.walkW.x0 + 1.5, F.walkW.z0 + 4], [F.walkW.x0 + 1.55, w0.z1 - .05], 1.5, -6, 33, 46, 2, 1.9); k.arcade('Walk arches, court', [F.walkW.x1 - 1.5, F.walkW.z0 + 4], [F.walkW.x1 - 1.5, w0.z0 - 5], 1.4, -6, 33, 46, 1, 2);
  for (let i = 0; i <= 7; i++) k.buttress(w0.x0 + 1.1 + (w0.x1 - w0.x0 - 2.2) * i / 7, w0.z1 - .1, [0, 1], [1, 0], -6, 50, { ...but, w: 1.6, pin: 8 }, k.s);
  const under = (n, f, y1, o, n2) => { k.range(n, f, y1, { y0: 10.8, ...o }); k.arcade(n + ', undercroft', [f.x0, f.z1 - 1], [f.x1, f.z1 - 1], 1, -6, 5.5, 11, n2, 1.4); k.arcade(n + ', undercroft', [f.x0, f.z0 + 1], [f.x1, f.z0 + 1], 1, -6, 5.5, 11, n2, 1.4); };
  under('Defence range', F.defr, 46, { roof: { t: 'flat', para: 0 }, but: 0, bands: [25.6] }, 4); under('Messages corridor', F.defl, 26, { roof: G(6, { ax: 'x' }), but: 0 }, 2); k.range('Defence classroom', F.defc, 26, { y0: 10.8, roof: G(7, { ax: 'x' }), but: 0 });
  k.range('Wilfred’s passage', F.wil1, TOP, { roof: G(8, { ax: 'z', dorm: 8 }), but: 0 }); k.range('Bathroom range', F.bathf, TOP, { roof: G(9, { ax: 'z' }), but: 0 });
  // North side and the Fat Lady's arm
  k.range('North range', F.north, TOP, { roof: G(15, { dorm: 9, crest: 1 }), but, butSides: 'bf', bands: [25.6] });
  k.range('Owlery arm', F.arm, TOP, { y0: 25.4, roof: G(9, { dorm: 10, crest: 1 }), but: 0, bands: [40] }); armArches(k, {}); k.range('Washroom annexe', F.toilet, 33, { y0: 24, roof: G(6), but: 0 });
  k.range('Fat Lady’s range', { ...F.fat, x0: F.fat.x0 - 5 }, TOP, { roof: G(13, { ax: 'z', dorm: 9, crest: 1 }), but, butSides: 'l', bands: [12, 25.6, 40] });
  k.range('North battlements', F.nwall, N.battlements.y0, { roof: { t: 'flat', ph: 1.2, mh: 1.5 }, but: { ...but, pin: 0 }, butSides: 'l' });
  k.range('Back range', F.back, TOP, { roof: G(11, { ax: 'x', dorm: 10, crest: 1 }), but, butSides: 'b', bands: [25.6, 40] });
  // The middle climbs: stair hall with its lantern
  k.range('Spine', F.spine, TOP, { roof: G(10, { ax: 'z', dorm: 9, crest: 1 }), but: 0 }); k.range('Back stair tower', F.bstair, 62, { roof: { t: 'hip', h: 20, hipK: 1.5, dorm: 0 }, but: { ...but, pin: 9 }, butSides: 'bfl', bands: [40, 55] });
  k.range('Stair hall', F.stair, 64, { roof: { t: 'flat' }, but: { ...but, step: 12, pin: 9 }, bands: [40, 55.4], bay: 5 });
  { const cx = (F.stair.x0 + F.stair.x1) / 2, cz = (F.stair.z0 + F.stair.z1) / 2; k.drum('Lantern over the stairs', cx, cz, [[64, 8.4], [75, 8.4]], { y0: 62, n: 8, fill: true, top: { t: 'cone', h: 16, over: .3 }, rows: [[65.5, 3.2, 8.2, 1, 0]], rings: [[74.4, .6]] }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.pinnacle(cx + sx * 8.6, cz + sz * 8.6, 64, 2.4, 15, k.s); }
  // South side
  k.range('South range', F.south, TOP, { roof: G(14, { dorm: 9, crest: 1 }), but, butSides: 'f', bands: [25.6, 40] }); k.range('Aisle of the south court', F.aisle, 47, { roof: { t: 'flat', mh: .01, ph: .9 }, but, butSides: 'b' }); k.range('South rooms', F.srooms, 33.4, { roof: G(9), but, butSides: 'b' });
  k.range('South steeple', F.sbay, 67, { roof: { t: 'flat', mh: .01, ph: 1.4 }, but: 0, bands: [40, 56], ww: 2, wh: 4.4 });
  { const cx = (F.sbay.x0 + F.sbay.x1) / 2, cz = (F.sbay.z0 + F.sbay.z1) / 2; k.drum('South steeple, top', cx, cz, [[66, 5], [75, 5]], { y0: 65, n: 8, fill: true, rows: [[68.2, 1.6, 5, 1, 5]], rings: [[74.5, .5]], top: { t: 'cone', h: 18, over: .3 } }); for (const x of [F.sbay.x0 + .9, F.sbay.x1 - .9]) for (const z of [F.sbay.z0 + .9, F.sbay.z1 - .9]) k.pinnacle(x, z, 67, 2.1, 12, k.s); } k.range('Charms', F.charms, 26, { roof: { t: 'flat', mh: .01 }, but: 0 });
  k.range('Charms way', F.charmsway, 26, { roof: G(7), but, butSides: 'f', bands: [12] }); k.range('Runes range', F.east, TOP, { roof: G(13, { ax: 'z', rose: 1 }), but: { ...but, step: 8 }, butSides: 'f', bands: [12, 25.6, 40] }); longArches(k, {}); k.range('Long corridor', F.long, TOP, { y0: 45.4, roof: G(9, { crest: 1, dorm: 9 }), but: 0 });
  // Lake front: the east end of a great church. Low leads, flyers, and terraces stepping down the rock
  const lk = { ...F.garg, x1: F.garg.x1 + 4 }, spire = (x, z, y = 60, h = 19, r = 2.5) => k.stair(x, z, r, y, { t: 'cone', h, over: .35 }); k.spire = spire;
  k.range('Lake range', lk, TOP + .6, { roof: { t: 'flat', ph: 1.2, mh: .01 }, but: 0, bands: [12, 25.6, 40], blank: .05, ww: 2.2, wh: 4.4, bay: 4 });
  k.range('South-east corner', { ...F.backR, x0: 95 }, TOP + .6, { roof: G(13, { ax: 'x', rose: 1 }), but: 0, bands: [12, 25.6, 40] });
  k.range('Upper terrace', { x0: lk.x1 - 1, x1: lk.x1 + 11, z0: -122, z1: F.long.z1 }, 9, { fill: true, roof: { t: 'flat', mh: .01, ph: 1 }, but: 0, wh: 5, ww: 2.2, bay: 5 });
  k.range('Lower terrace', { x0: lk.x1 + 10.8, x1: lk.x1 + 21, z0: -116, z1: -50 }, -9, { fill: true, roof: { t: 'flat', mh: .01, ph: 1 }, but: { step: 7.4, w: 1.8, d: 3 }, butSides: 'rfb', wh: 4.6, ww: 2, bay: 7.4 });
  for (let i = 0; i < 9; i++) { const z = -118 + i * 8; if (Math.abs(z - F.T.head[1]) < 8.4) continue; k.buttress(lk.x1 + 8.4, z, [1, 0], [0, 1], -14, 35, { w: 1.9, d: 3.4, pin: 12 }, k.s); k.g.box(lk.x1 + 6.4, lk.x1 + 8.6, 8, 34, z - .95, z + .95, k.s.stone); k.flyer(lk.x1 - .2, z, [1, 0], 7, 31, 42, k.s); k.flyer(lk.x1 - .2, z, [1, 0], 7, 20, 28, k.s); k.pinnacle(lk.x1 - .4, z, 54, 1.5, 8, k.s); }
  for (const [x, z, y, h] of [[lk.x1, F.garg.z1 - 1, 57, 13], [lk.x1, F.backR.z0 + .6, 65, 25], [95, F.backR.z0, 56, 11], [F.front.x0 + .6, F.front.z1, 60, 19], [F.east.x0, F.east.z1, 54, 9], [F.east.x1, F.east.z1, 60, 20], [F.south.x1, F.south.z1, 55, 11], [F.stair.x0 + .5, F.stair.z1, 66, 11], [F.stair.x1, F.stair.z1, 70, 16], [F.arm.x0 + 6, F.arm.z0, 60, 16], [F.fat.x0 - 4, F.fat.z1, 60, 18], [F.hosp.x0, F.hosp.z0, 34, 13], [F.hosp.x1, F.hosp.z0, 34, 13]]) spire(x, z, y, h);
  k.range('South passage range', { ...F.backR, x1: 95.4 }, TOP, { roof: G(12, { dorm: 9, crest: 1 }), but, butSides: 'b', bands: [12, 25.6, 40] });
  k.range('Hospital wing', F.hosp, 26, { roof: G(11, { ax: 'x', dorm: 7 }), but, butSides: 'b' }); k.range('Fifth-floor room', F.class5, 40.4, { roof: G(8, { ax: 'z' }), but: 0 }); k.range('Slughorn’s rooms', { ...F.slug, x1: F.class5.x0 + .2 }, 47.6, { roof: { t: 'hip', h: 9 }, but: 0 }); k.range('Slughorn’s bay', { ...F.slug, x0: F.class5.x0 - .1, z0: F.slug.z0 }, 47.6, { roof: G(9, { ax: 'z', gableWin: 1 }), but: 0 }); k.range('Last classroom', F.slugc, 47.6, { roof: G(8, { ax: 'z' }), but: 0 });
  trophyArches(k, {}); k.range('Trophy room', F.trophy, 26, { y0: 18.2, roof: G(8, { ax: 'x' }), but: 0 }); k.range('Moving stair', F.mstair, 58.4, { roof: G(5), but: 0 });
  // Towers: pointed, many-sided, tied to the same stone
  const oct = (id, r, prof, o) => k.drum(id, F.T[r][0], F.T[r][1], prof, o); const ri = (...y) => y.map(v => [v, .5]);
  oct('Gryffindor Tower', 'gry', [[0, 11.4], [47, 11.1], [73.4, 11.1]], { n: 16, rows: R.gry, rings: ri(12, 26, 47, 60, 72.8), top: { t: 'cone', h: 27, over: .9 } }); boysDorm(k, 10.5, 8, 75); for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283 + .39; k.pinnacle(F.T.gry[0] + Math.sin(a) * 11, F.T.gry[1] + Math.cos(a) * 11, 73, 1.5, 7, k.s); }
  oct('North Tower', 'north', [[0, 8.3], [66, 8], [74.6, 8]], { n: 8, rows: R.north, rings: ri(26, 47, 66.5, 74), top: { t: 'cone', h: 15 } });
  oct('Ravenclaw Tower', 'rav', [[0, 8.6], [50, 8.3], [68, 8.3]], { n: 12, rows: R.rav, rings: ri(12, 26, 50.6, 67.4), top: { t: 'cone', h: 30, over: .5 } }); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; k.pinnacle(F.T.rav[0] + Math.sin(a) * 8.2, F.T.rav[1] + Math.cos(a) * 8.2, 67, 1.4, 9, k.s); }
  oct('West Tower', 'owl', [[0, 8], [56, 7.7], [68.2, 7.7]], { n: 12, rows: R.owl, rings: ri(26, 56.8, 67.6), top: { t: 'battle' } }); k.drum('West Tower cap', F.T.owl[0], F.T.owl[1], [[68, 4.9], [70, 4.9]], { y0: 67.5, n: 12, fill: true, top: { t: 'cone', h: 9 } });
  oct('Dumbledore’s tower', 'head', [[-6, 8.2], [14, 7], [56, 6.8], [67, 6.8]], { n: 12, rows: R.head, rings: ri(14, 26, 47, 56, 66.4), top: { t: 'cone', h: 22 } });
  astronomy(k, { pin: 11, cap: 19, bands: [17, 33, 48, 66] });
}
// Upper corridors with nothing below them stand on arches inside the courts, so the windows under them still see out.
const armArches = (k, s) => { const f = k.F.arm, x1 = k.F.flit.x0; for (const z of [f.z0 + 1.1, f.z1 - 1.1]) k.arcade('Owlery arm arches', [f.x0 + 2, z], [z > -41 ? x1 : f.x1 - 6, z], 1.1, -6, 14, 25.8, z > -41 ? 4 : 5, 2.4, s); };
const longArches = (k, s) => { const f = k.F.long; for (const z of [f.z0 + 1]) k.arcade('Long corridor arches', [f.x0 + 5, z], [k.F.garg.x0 + 1, z], 1, -6, 33, 45.8, 4, 2.2, s); k.arcade('Long corridor arches, front', [f.x0 + 5, f.z1 - 1], [k.F.east.x0 + .5, f.z1 - 1], 1, -6, 33, 45.8, 1, 2.2, s); };
const trophyArches = (k, s) => { const f = k.F.trophy; k.arcade('Trophy arches', [f.x0 + .5, f.z1 - 1.2], [f.x1, f.z1 - 1.2], 1.2, -6, 9, 18.6, 2, 2, s); k.arcade('Trophy arches, side', [f.x1 - 1.2, f.z1], [f.x1 - 1.2, f.z0], 1.2, -6, 9, 18.6, 3, 2, s); };
function astronomy(k, o) { const F = k.F, T = k.N.astronomy_top.y0, f = F.ast; k.astOut = 0; // square to the seventh floor, eight-sided above, flat toothed top, stair head with its own cap
  k.range('Astronomy Tower, foot', f, 56, { roof: { t: 'flat', para: 0 }, but: o.but ?? { step: 13, w: 2, d: 2.6, pin: o.pin }, butSides: 'fb', bands: o.bands, bay: 5, batter: o.batter || 0 });
  const [cx, cz, r] = F.T.ast; k.drum('Astronomy Tower', cx, cz, [[55, r + 1.5], [T - 2, r + 1.2], [T - .2, r + 1.2 + (o.flare || .6)], [T, r + 1.2 + (o.flare || .6)]], { y0: 54, n: o.n || 8, rows: [[58, 1.4, 5, 2, 0], [70, 1.4, 6, 1, 0]], rings: [[67, .5], [78.5, .5]], top: { t: 'battle', ph: 1.3, mh: 1.7 } });
  k.drum('Head of the astronomy stair', cx + 2.6, cz - 2.6, [[T, 2.1], [T + 5, 2.1]], { y0: T - 1, n: 8, fill: true, top: { t: 'cone', h: o.cap || 12, over: .35 }, rows: [[T + 1, .8, 2.4, 2, 0]] }); door(k); }

// ---------------------------------------------------------------- B. One wall against the world
function B(k) { const F = k.F, R = rows(k), N = k.N, P = { t: 'flat', ov: 1, ph: 1.4, mh: 1.9, step: 3.8 }, L = { t: 'flat', ph: 1, mh: 1.3 }; const W = (n, f, y, o = {}) => k.range(n, f, y, { batter: 2.6, batterH: 20, roof: P, bands: [], ...o }), I = (n, f, y, o = {}) => k.range(n, f, y, { roof: L, ...o });
  // Giant blind arches carry the wall-walk along the two sides that matter, lake and forest
  const ribs = (x, z0, z1, n, y0, side) => { const L2 = z1 - z0, w = L2 / n; for (let i = 0; i <= n; i++) { const z = z0 + w * i; k.g.box(side > 0 ? x - .5 : x - 2, side > 0 ? x + 2 : x + .5, y0, 44, z - 1.1, z + 1.1, k.s.stone); } k.arcade('Wall arches', [x + side * 1.2, z0 - 1.1], [x + side * 1.2, z1 + 1.1], .9, 30, 42, 57, n, 2.2, { pointed: true }).thin = false; };
  I('Great Hall', F.hall, 20, { bay: 9, but: { step: 9, w: 2.4, d: 2.6 }, butSides: 'fr', roof: { t: 'hip', h: 13, hipK: 1.1 } }); for (const x of [F.hall.x1 - 1]) k.drum('Hall corner turret', x, F.hall.z1 - 1, [[0, 4], [24, 3.6], [27, 3.6]], { n: 12, fill: true, rows: slits(5, 24, 7, 3), top: { t: 'battle' } });
  k.range('Champions’ chamber', F.chamber, 8, { roof: L }); k.range('Entrance Hall', { ...F.entry, z1: F.ast.z0 + 1 }, 18, { roof: L });
  W('Front wall', F.front, TOP + 1.2); k.range('Porch rooms', F.porch, 8.6, { roof: L }); I('Offices behind the front', F.inner, 11.6); I('Defence corridor', F.west3, 26); I('Turning stair', F.link, 26); I('Astronomy passage', F.astro2, TOP); I('Flitwick’s block', F.flit, TOP); I('Way to Ravenclaw', F.lobby, 40.4, { y0: 25 });
  W('Window Walk', F.walk, TOP + 1.2, { y0: 46.4, batter: 0 }); W('Window Walk, last turn', F.walkW, TOP + 1.2, { y0: 46.4, batter: 0 });
  // Giant wall-arches carry the walk, two of them open at the corner
  k.arcade('Giant arches', [F.walk.x0, F.walk.z1 - 1.1], [F.walk.x1, F.walk.z1 - 1.1], 1.1, -6, 33, 46.6, 5, 3.4, { stone: k.s.stone }); k.arcade('Giant arch, side', [F.walkW.x0 + 2, F.walkW.z0 + 5], [F.walkW.x0 + 2.05, F.walk.z1 - .05], 2, -6, 33, 46.6, 1, 2.6); 
  I('Defence wall', F.defr, 46.6, { roof: { t: 'flat', para: 0 } }); W('Messages corridor', F.defl, 27, { batter: 0 }); I('Defence classroom', F.defc, 26); I('Wilfred’s passage', F.wil1, TOP); I('Bathroom block', F.bathf, TOP);
  I('North range', F.north, TOP + 1); W('Owlery arm', F.arm, TOP + 1.2, { batter: 0 }); I('Washroom annexe', F.toilet, 33);
  W('Fat Lady’s wall', { ...F.fat, x0: F.fat.x0 - 6 }, TOP + 1.2); ribs(F.fat.x0 - 6, F.fat.z0 + 4, F.fat.z1 - 6, 4, -8, -1);
  W('North battlements', F.nwall, N.battlements.y0, { batter: 0 }); W('Back wall', F.back, TOP + 1.2);
  I('Spine', F.spine, TOP); I('Back stair tower', F.bstair, 64, { roof: P });
  // The keep over the marble stair
  { const f = { x0: F.stair.x0, x1: F.stair.x1, z0: F.stair.z0, z1: F.stair.z1 }; k.range('The keep', f, 81, { roof: { ...P, ov: 1.2 }, but: { step: 11.6, w: 2.6, d: 1.1 }, bands: [], blank: .3 }); for (const x of [f.x0, f.x1]) for (const z of [f.z0, f.z1]) if (!(x === f.x0 && z === f.z0)) k.drum('Keep turret', x + (x > 0 ? -1 : 1), z + (z === f.z0 ? 1 : -1), [[40, 3.3], [89, 3.3]], { y0: 40, n: 10, fill: true, rows: [[58, .7, 2, 3, 1], [70, .7, 2, 3, 1], [85, .7, 2, 2, 1]], top: { t: 'battle', ph: 1, mh: 1.2, ov: .5 } }); }
  I('South range', F.south, TOP + 1); k.range('Aisle of the south court', F.aisle, 47, { roof: L }); I('South rooms', F.srooms, 33.4); I('South bay', F.sbay, 60, { roof: P }); k.range('Charms', F.charms, 26, { roof: { ...L, mh: .01 } });
  W('Charms wall', F.charmsway, 27, { batter: 0 }); I('Runes tower', F.east, 60, { roof: P }); longArches(k, {}); W('Long corridor', F.long, TOP + 1.2, { y0: 45.4, batter: 0 }); const lx = F.garg.x1 + 6; W('Lake wall', { ...F.garg, x1: lx }, TOP + 1.2, { batter: 4, batterH: 30 }); ribs(lx, -111, -56, 5, -20, 1);
  W('South passage wall', F.backR, TOP + 1.2); I('Hospital wing', F.hosp, 26); I('Fifth-floor room', F.class5, 41); I('Slughorn’s rooms', F.slug, 48); W('Last classroom', F.slugc, 48, { batter: 0 }); trophyArches(k, {}); I('Trophy room', F.trophy, 26, { y0: 18.2 }); I('Moving stair', F.mstair, 60);
  // Drums: thick, round, spreading at the foot
  const D = (id, t, r, y, o = {}) => { const [cx, cz] = typeof t === 'string' ? F.T[t] : t; const b = o.b || 3.5; return k.drum(id, cx, cz, [[0, r + b], [16, r + .6], [y - 4, r], [y - 2.6, r + 1.1], [y, r + 1.1]], { n: 20, top: { t: 'battle', ov: .1, ph: 1.5, mh: 2 }, rings: [[26, .5], [47, .5]], ...o }); };
  const cap = (t, y, r, h) => k.drum('cap', F.T[t][0], F.T[t][1], [[y, r], [y + 3, r]], { y0: y - .5, n: 16, fill: true, top: { t: 'cone', h, over: .6 }, rows: [[y + .6, .8, 1.7, 4, 1]] });
  D('Gryffindor Tower', 'gry', 12.4, 88, { rows: [...R.gry, [N.boys_dorm.y0 + .6, 1, 2.8, 2, 0]], b: 5 }); k.drum('Gryffindor stair turret', F.T.gry[0] - 9, F.T.gry[1] + 8.4, [[40, 3.2], [98, 3.2]], { y0: -6, n: 12, fill: true, rows: slits(8, 88, 8, 4), top: { t: 'battle', ov: .5 } });
  D('North Tower', 'north', 8.8, 76, { rows: R.north });
  D('Ravenclaw Tower', 'rav', 9.4, 84, { rows: R.rav, b: 4 }); k.drum('Ravenclaw stair turret', F.T.rav[0] + 7.4, F.T.rav[1] + 5.6, [[40, 2.6], [94, 2.6]], { y0: -6, n: 12, fill: true, rows: slits(8, 84, 8, 4), top: { t: 'battle', ov: .5 } });
  D('West Tower', 'owl', 8.6, 70, { rows: R.owl }); cap('owl', 70, 5, 8); D('Dumbledore’s tower', 'head', 8, 69.4, { rows: R.head, b: 6 }); cap('head', 69.4, 5, 11);
  D('South-east drum', [F.garg.x1 + 4, F.backR.z0 + 5], 10, 63, { fill: true, b: 6, rows: [[6, 1, 2.6, 3, 1], [20.6, 1.2, 2.6, 3, 1], [35, 1.2, 2.6, 3, 1], [49.4, 1.5, 3.2, 2, 0]] }); D('South-west drum', [F.garg.x1 + 1, F.long.z1 - 3], 9, 63, { fill: true, b: 5, rows: [[6, 1, 2.6, 3, 1], [20.6, 1.2, 2.6, 3, 1], [35, 1.2, 2.6, 3, 1], [49.4, 1.5, 3.2, 2, 0]] });
  D('Middle drum', [(F.back.x0 + F.backR.x1) / 2 + 8, F.backR.z0 + 1], 7, 62, { fill: true, b: 4, rows: slits(6, 58, 7.2, 3) });
  for (const x of [F.front.x0 + 2, F.front.x0 + 29]) D('Wall tower', [x, F.front.z1 - 1.5], 5.6, 63, { fill: true, b: 2.6, rows: slits(6, 60, 7.2, 3) });
  // A lower wall outside the great one, on the rock above the lake and round the back. None in front: the lawn comes to the steps
  const ow = [[128, -34, 3], [143, -50, 4.4], [148, -78, 4.4], [146, -106, 4.4], [138, -134, 5], [100, -150, 4.2], [60, -153, 4.2], [20, -149, 4.2], [-20, -146, 4.2]]; ow.forEach(([x, z, r], i) => { const g = k.ground(x, z), y = Math.max(g + 9, 9 - Math.max(0, x - 120) * .25); k.drum('Outer wall tower', x, z, [[g - 6, r + 2], [g + 4, r], [y + 4, r]], { n: 12, fill: true, rows: [[y - 2, .8, 1.8, 3, 1]], top: { t: 'battle', ov: .6, ph: 1, mh: 1.4 } }); if (i) { const p = ow[i - 1], y0 = Math.min(g, k.ground(p[0], p[1])) - 8, L = Math.hypot(x - p[0], z - p[1]), tx = (x - p[0]) / L, tz = (z - p[1]) / L, n = [tz * 1.1, -tx * 1.1], q = (c, s) => [c[0] + n[0] * s, c[1] + n[1] * s], a = [x, z], yt = y - .5; const loop = [q(p, -1), q(p, 1), q(a, 1), q(a, -1)]; for (let j = 0; j < 4; j++) { const A = loop[j], B = loop[(j + 1) % 4]; k.g.quad([A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], yt, B[1]], [A[0], yt, A[1]], k.s.stone); k.g.quad([B[0], y0, B[1]], [A[0], y0, A[1]], [A[0], yt, A[1]], [B[0], yt, B[1]], k.s.stone); } k.parapet([loop[0], loop[1], loop[2], loop[3]], yt, k.s, { step: 3.4, ph: 1, mh: 1.4 }); } });
  astronomy(k, { but: { step: 13, w: 3, d: 1.6 }, cap: 14, bands: [17, 48], flare: 1.4, n: 12 });
}

// ---------------------------------------------------------------- C. A town that climbed on its own shoulders
function C(k) { const F = k.F, R = rows(k), N = k.N, pal = [[.53, .46, .36], [.48, .42, .35], [.6, .5, .36], [.43, .4, .36], [.55, .41, .31], [.64, .58, .48]], roofs = [[.27, .12, .075], [.22, .135, .1], [.14, .155, .19], [.3, .16, .09], [.13, .17, .16]]; const pick = a => a[Math.floor(k.rnd() * a.length) % a.length];
  // Break a long range into separate houses, each with its own width, height, gable and chimney.
  const street = (name, f, o = {}) => { const ax = f.x1 - f.x0 > f.z1 - f.z0 ? 'x' : 'z', L = ax === 'x' ? f.x1 - f.x0 : f.z1 - f.z0, D = ax === 'x' ? f.z1 - f.z0 : f.x1 - f.x0, n = Math.max(1, Math.round(L / (o.w || 12))); let cuts = [0]; for (let i = 1; i < n; i++) cuts.push((i + (k.rnd() - .5) * .42) / n); cuts.push(1); let last = -1;
    for (let i = 0; i < n; i++) { const a = cuts[i] * L, b = cuts[i + 1] * L, w = b - a, out = k.rnd() < (o.gables ?? .6) && D > 6; let up = [0, 3, 6.5, 11][Math.floor(k.rnd() * 4)]; if (Math.abs(up - last) < 1) up = (up + 6.5) % 14; last = up; const y = (o.y || TOP) + up * (o.vary ?? 1), j = (k.rnd() - .4) * (o.jog ?? 1.6); const g = ax === 'x' ? { x0: f.x0 + a - .05, x1: f.x0 + b + .05, z0: f.z0 - ((o.side || 'fb').includes('b') ? Math.max(0, j) : 0), z1: f.z1 + ((o.side || 'fb').includes('f') ? Math.max(0, j) : 0) } : { z0: f.z0 + a - .05, z1: f.z0 + b + .05, x0: f.x0 - ((o.side || 'lr').includes('l') ? Math.max(0, j) : 0), x1: f.x1 + ((o.side || 'lr').includes('r') ? Math.max(0, j) : 0) };
      const rax = out ? (ax === 'x' ? 'z' : 'x') : ax, half = (rax === 'x' ? g.z1 - g.z0 : g.x1 - g.x0) / 2, h = half * (1.35 + k.rnd() * .35); const st = pick(pal); k.range(name, g, y, { stone: st, y0: o.y0, slate: pick(roofs), trim: st.map(v => v * 1.13), bands: o.bands || [], roof: { t: 'gable', ax: rax, h, crow: k.rnd() < .7 ? Math.max(4, Math.round(half)) : 0, cope: 1, gableWin: 1, dorm: !out && w > 8 ? 6 : 0, dormW: 2 }, blank: .3, bay: 3.9 + k.rnd(), ww: 1.4, wh: 2.9, wt: k.rnd() < .35 ? 6 : 0 });
      const cx = ax === 'x' ? g.x1 - 1 : (g.x0 + g.x1) / 2 + half * .35, cz = ax === 'x' ? (g.z0 + g.z1) / 2 + (k.rnd() - .5) * D * .5 : g.z1 - 1; if (k.rnd() < .42) k.chimney(cx, cz, y - 1, y + h + 1 + k.rnd() * 2.4, 1.5 + k.rnd() * 1.6, 1.3); } };
  const pep = (x, z, y, r = 1.9, h = 5.5, t = 7) => k.turret('Corner turret', x, z, r, y, h, { t: k.rnd() < .3 ? 'bell' : 'cone', h: t, over: .45, col: pick(roofs) }, { stone: pick(pal) });
  k.range('Great Hall', F.hall, 19.6, { bay: 8.2, but: { step: 8.2, w: 1.5, d: 2 }, butSides: 'fr', roof: { t: 'gable', ax: 'x', h: 17, crow: 12, cope: 1, rose: 1, dorm: 14, col: roofs[2] } }); k.drum('Louvre on the hall', 60, (F.hall.z0 + F.hall.z1) / 2, [[34, 2], [40, 2]], { y0: 33, n: 8, fill: true, top: { t: 'bell', h: 9 }, rows: [[37, .9, 2.2, 1, 5]] }); pep(F.hall.x1, F.hall.z1, 15, 2.2, 8, 9); 
  k.range('Champions’ chamber', F.chamber, 8, { stone: pal[4], roof: { t: 'gable', h: 7, crow: 5, gableWin: 1 } }); k.range('Entrance Hall', { ...F.entry, z1: F.ast.z0 + 1 }, 17.5, { roof: { t: 'gable', ax: 'z', h: 9 } });
  street('Front houses', F.front, { w: 10, side: 'f', jog: 4.2, gables: .85, vary: 1 });
  for (const [x, w, d, y] of [[F.front.x0 + .5, 5.4, 7, 15], [F.front.x0 + 37.5, 6.5, 6.5, 16], [F.front.x0 + 45, 5.5, 9, 9]]) street('House at the foot', { x0: x, x1: x + w, z0: F.front.z1 - 1, z1: F.front.z1 + d }, { y, w: 30, side: '', gables: 1, vary: .2 });
  for (const [z, w, d, y] of [[-97, 8, 9, 13], [-84, 7, 7, 18], [-70, 9, 10, 11]]) street('House at the foot', { z0: z, z1: z + w, x0: F.fat.x0 - d, x1: F.fat.x0 + 1 }, { y, w: 30, side: '', gables: 1, vary: .2 }); pep(F.front.x0 + 19, F.front.z1 + 1, 43, 2.1, 9, 9); pep(F.front.x1 - 9, F.front.z1 + .5, 36, 1.8, 8, 8);
  k.range('Porch rooms', F.porch, 8.6, { roof: { t: 'gable', h: 4 } }); k.range('Offices behind the front', F.inner, 11.6, { roof: { t: 'flat', mh: .01 } }); k.range('Defence corridor', F.west3, 26, { stone: pal[1], roof: { t: 'gable', ax: 'x', h: 6 } }); k.range('Turning stair', F.link, 26, { roof: { t: 'gable', ax: 'z', h: 7 } });
  street('Astronomy passage', F.astro2, { w: 10, side: '', gables: .3, vary: .5 }); k.range('Flitwick’s house', F.flit, TOP, { stone: pal[2], roof: { t: 'gable', ax: 'z', h: 13, crow: 8, gableWin: 1, col: roofs[0] } }); k.range('Way to Ravenclaw', F.lobby, 40.4, { y0: 27, stone: pal[3], roof: { t: 'gable', ax: 'z', h: 7 } });
  street('Window Walk', F.walk, { y0: 45.4, w: 9.5, side: 'f', jog: 1.2, gables: .55, vary: .55 }); street('Window Walk, last turn', F.walkW, { y0: 45.4, w: 11, side: 'l', jog: .8, gables: .5, vary: .4 });
  const rn = { pointed: false, stone: pal[3] }; k.arcade('Walk arches', [F.walk.x0, F.walk.z1 - 1], [F.walk.x1, F.walk.z1 - 1], 1, -6, 35, 45.8, 6, 2.8, rn); k.arcade('Walk arches, inner', [F.walkW.x1 + .8, F.walk.z0 + 1.5], [F.defr.x0 - .5, F.walk.z0 + 1.5], 1.4, -6, 35, 45.8, 2, 2.4, rn); k.arcade('Walk arches, side', [F.walkW.x0 + 1.7, F.walkW.z0 + 4], [F.walkW.x0 + 1.75, F.walk.z1 - .05], 1.7, -6, 35, 45.8, 2, 2, rn);
  // The town has crept in under the arches, but stays low: the sight line to Hagrid's hut passes above
  for (const [x0, x1, z0, z1, y] of [[-137, -129, -4.5, 5, 20], [-129, -122, -8, 3, 27], [-122, -113.5, -3.6, 7, 14], [-113.6, -106, -9, 1.6, 23], [-146, -136, -14, -6, 13], [-143, -134, -23, -14, 25], [-147, -137, -32, -23, 16]]) street('House under the arches', { x0, x1, z0, z1 }, { y, w: 30, side: '', gables: x1 - x0 < z1 - z0 ? 0 : 1, vary: .15 });
  for (const z of [F.defr.z0 + 1, F.defr.z1 - 1]) k.arcade('Defence undercroft', [F.defr.x0, z], [F.defl.x1, z - (z > -12 ? .6 : 0)], 1, -6, 6, 11, 6, 1.5, rn); street('Defence houses', F.defr, { y0: 10.8, y: 44, w: 9, side: '', gables: 0, vary: 0 }); k.range('Messages corridor', F.defl, 26, { y0: 10.8, stone: pal[4], roof: { t: 'gable', ax: 'x', h: 6, dorm: 6 } }); k.range('Defence classroom', F.defc, 26, { y0: 10.8, stone: pal[2], roof: { t: 'gable', ax: 'x', h: 9, crow: 6 } });
  street('Wilfred’s passage', F.wil1, { w: 11, side: '', gables: .5, vary: .6 }); street('Bathroom houses', F.bathf, { w: 14, side: '', gables: 1, vary: .6 });
  street('North houses', F.north, { w: 12, gables: .6, side: 'f' }); street('Owlery arm', F.arm, { y0: 25.2, w: 10, gables: .5, jog: 1 }); armArches(k, rn); k.range('Washroom annexe', F.toilet, 33, { y0: 24, stone: pal[2], roof: { t: 'gable', h: 7, crow: 6 } });
  // The Fat Lady's corridor crosses the garth as a street of houses on a bridge
  street('Fat Lady’s bridge houses', { ...F.fat, x0: F.fat.x0 - 1 }, { y0: 40, w: 9.5, side: 'l', jog: 1.6, gables: .6, vary: .8 }); k.arcade('Garth arches', [(F.fat.x0 + F.fat.x1) / 2 - .5, F.fat.z0], [(F.fat.x0 + F.fat.x1) / 2 - .5, F.fat.z1 + 1], 4, -8, 24, 41, 4, 3.4, { pointed: false });
  k.range('North battlements', F.nwall, N.battlements.y0, { stone: pal[3], roof: { t: 'flat' } }); street('Back houses', F.back, { w: 11.5, side: 'b', jog: 2.4, gables: .6 });
  street('Spine', F.spine, { w: 10, side: '', gables: .5 }); k.range('Back stair tower', F.bstair, 66, { stone: pal[0], roof: { t: 'hip', h: 13, hipK: 1.3, col: roofs[0] } }); pep(F.bstair.x0, F.bstair.z1, 58, 2, 7, 8); pep(F.bstair.x1, F.bstair.z0, 56, 2, 9, 8);
  k.range('The old tower', { ...F.stair }, 75, { stone: pal[3], roof: { t: 'gable', ax: 'x', h: 15, crow: 11, cope: 1, gableWin: 1, dorm: 8, col: roofs[4] }, bands: [55] }); pep(F.stair.x0, F.stair.z1, 67, 2.8, 11, 11); pep(F.stair.x1, F.stair.z1, 65, 2.8, 12, 12); pep(F.stair.x1, F.stair.z0, 69, 2.2, 9, 8); k.chimney(F.stair.x0 + 9, F.stair.z0 + 7, 73, 91.5, 3.4, 1.8);
  street('South houses', F.south, { w: 12, side: 'f', gables: .7 }); k.range('Aisle of the south court', F.aisle, 47, { roof: { t: 'flat', mh: .01 } }); street('South rooms', F.srooms, { y: 33, w: 13, side: '', gables: 1, vary: .12 }); k.range('South tower house', F.sbay, 66, { stone: pal[2], roof: { t: 'gable', ax: 'x', h: 11, crow: 8, cope: 1, gableWin: 1, dorm: 8, col: roofs[0] } });
  for (const [x, z, y, r, h, tp] of [[F.sbay.x0, F.sbay.z1, 56, 2.7, 13, 11], [F.sbay.x1, F.sbay.z1, 59, 2.4, 10, 9], [F.sbay.x1, F.sbay.z0, 61, 2.1, 9, 8]]) pep(x, z, y, r, h, tp); k.chimney(F.sbay.x0 + 4, F.sbay.z0 + 3, 64, 84, 2.6, 1.6); k.range('Charms', F.charms, 26, { roof: { t: 'flat', mh: .01 } });
  k.range('Charms way', F.charmsway, 26, { stone: pal[1], roof: { t: 'gable', h: 7, dorm: 7 } }); street('Runes houses', F.east, { w: 10, side: 'f', gables: 1, vary: .7 }); longArches(k, rn); street('Long corridor', F.long, { y0: 45.2, w: 10, side: '', gables: .5, vary: .6 });
  // Lake side: the gargoyle's corridor rides over big arches, with houses stepping down the rock below it
  street('Lake houses', { ...F.garg, x1: F.garg.x1 + 1.5 }, { y0: 39, w: 9.5, side: 'r', jog: 2.2, gables: .75 }); k.arcade('Lake arches', [(F.garg.x0 + F.garg.x1) / 2 + .7, F.garg.z1], [(F.garg.x0 + F.garg.x1) / 2 + .7, F.garg.z0], 4.4, -8, 22, 40, 4, 4, { pointed: false });
  // Houses tumbling down the rock to the water, each standing on the last one's shoulders
  for (let i = 0; i < 34; i++) { const tier = i % 3, z = -138 + (i / 34) * 104 + k.rnd() * 3, x = [121, 132, 144][tier] + k.rnd() * 4, gy = k.ground(x + 6, z), gi = k.ground(x, z); if (Math.abs(z - F.T.head[1]) < 11 && tier < 1) continue; if (k.ground.water(x + 8, z) < 5) continue; const y = [13 + k.rnd() * 13, 2 + k.rnd() * 11, -11 + k.rnd() * 9][tier]; if (y < gi + 4 || (z > -54 && x < 122) || Math.max(gi, k.ground(x, z + 3)) - Math.min(k.ground(x + 10, z - 3.6), k.ground(x + 10, z + 3.6)) > 10 || gy < k.ground.level + 3) continue; street('House on the rock', { x0: x, x1: x + 7 + k.rnd() * 3, z0: z - 3.6, z1: z + 3.6 }, { y, w: 20, side: 'r', gables: tier === 1 ? .4 : 1, vary: .25 }); }
  street('South passage houses', { ...F.backR, x1: 96 }, { w: 11.5, side: 'b', jog: 2.4, gables: .6 }); k.range('South-east tower', { ...F.backR, x0: 95.8 }, 62, { stone: pal[2], roof: { t: 'hip', h: 14, hipK: 1.4, col: roofs[3] } }); pep(F.backR.x1, F.backR.z0, 54, 2.4, 9, 10); pep(F.backR.x1, F.backR.z1, 52, 1.9, 8, 8);
  k.range('Hospital wing', F.hosp, 26, { stone: pal[5], roof: { t: 'gable', ax: 'x', h: 10, crow: 7, dorm: 6, col: roofs[0] } }); k.range('Fifth-floor room', F.class5, 40.4, { stone: pal[1], roof: { t: 'gable', ax: 'z', h: 10, crow: 7 } }); k.range('Slughorn’s rooms', F.slug, 47.6, { stone: pal[4], roof: { t: 'gable', ax: 'z', h: 12, crow: 8, gableWin: 1 } }); k.range('Last classroom', F.slugc, 47.6, { stone: pal[0], roof: { t: 'gable', ax: 'z', h: 9, crow: 6 } }); trophyArches(k, rn); k.range('Trophy room', F.trophy, 26, { y0: 18.2, roof: { t: 'gable', ax: 'x', h: 9, crow: 6 } }); k.range('Moving stair', F.mstair, 59, { roof: { t: 'gable', h: 5 } });
  const T = (id, t, prof, o) => k.drum(id, F.T[t][0], F.T[t][1], prof, { n: 16, ...o }); const ri = (...y) => y.map(v => [v, .45]);
  // Towers with heads wider than their shafts
  T('Gryffindor Tower', 'gry', [[0, 10.8], [46, 10.6], [48, 11.9], [73.6, 11.9]], { stone: pal[0], rows: R.gry, rings: ri(26, 60), top: { t: 'cone', h: 23, over: 1.1, col: roofs[0] } }); boysDorm(k, 11, 8, 75); pep(F.T.gry[0] - 11, F.T.gry[1] + 5, 64, 2.4, 14, 10); pep(F.T.gry[0] + 9, F.T.gry[1] + 8.5, 58, 2, 12, 8); k.chimney(F.T.gry[0] + 6, F.T.gry[1] - 4, 72, 92, 2.6, 1.5);
  T('North Tower', 'north', [[0, 8], [61, 7.8], [64, 9], [74.4, 9]], { stone: pal[3], rows: R.north, rings: ri(26, 47), top: { t: 'bell', h: 13, col: roofs[4] } });
  T('Ravenclaw Tower', 'rav', [[0, 8], [49, 7.9], [52, 9.2], [67.4, 9.2]], { stone: pal[5], rows: R.rav, rings: ri(12, 26), top: { t: 'cone', h: 26, col: [.16, .2, .27] } }); pep(F.T.rav[0] + 8.4, F.T.rav[1] + 4, 56, 1.9, 14, 10);
  T('West Tower', 'owl', [[0, 7.8], [55, 7.6], [57.5, 8.8], [68, 8.8]], { stone: pal[1], rows: R.owl, rings: ri(26), top: { t: 'battle' } }); k.drum('West Tower cap', F.T.owl[0], F.T.owl[1], [[68, 5.2], [70, 5.2]], { y0: 67.5, n: 12, fill: true, top: { t: 'cone', h: 9, col: roofs[3] } });
  T('Dumbledore’s tower', 'head', [[-8, 7.4], [10, 6.7], [53, 6.6], [56, 7.8], [67, 7.8]], { stone: pal[2], rows: R.head, rings: ri(14, 30), top: { t: 'bell', h: 17, col: roofs[2] } }); pep(F.T.head[0] + 7, F.T.head[1] + 3, 60, 1.7, 9, 8);
  // Turrets hung wherever a stair was once needed
  for (const [x, z, y, r, h, tp] of [[F.walk.x0, F.walk.z1, 50, 2.6, 13, 10], [F.arm.x0 + 8, F.arm.z0, 50, 2.1, 11, 8], [F.fat.x0 - 1, F.fat.z1 - 8, 49, 2.3, 14, 9], [F.fat.x0 - 1, F.fat.z0 + 20, 46, 2.1, 12, 8], [F.garg.x1 + 2, F.garg.z1 - 2, 47, 2.9, 17, 12], [F.garg.x1 + 2.4, -106, 46, 2.4, 14, 10], [F.east.x1, F.east.z1, 47, 2.3, 13, 9], [F.south.x1, F.south.z1, 49, 2.6, 18, 11], [F.backR.x0 + 30, F.backR.z0 - 1, 47, 2.3, 14, 9], [F.backR.x0 + 71, F.backR.z0 - 1, 48, 2.3, 16, 10], [F.back.x0 + 22, F.back.z0 - 1, 47, 2.3, 14, 9]]) pep(x, z, y, r, h, tp);
  astronomy(k, { but: 0, cap: 15, bands: [17, 48], flare: 1.5, n: 10 }); pep(F.ast.x0 - .4, F.ast.z1, 44, 2, 14, 9);
}

const STYLE = {
  A: { stone: [.5, .475, .425], trim: [.6, .57, .51], slate: [.13, .155, .2], lead: [.3, .32, .34], bay: 4.6, blank: .22, ww: 1.7, wh: 3.4 },
  B: { stone: [.34, .285, .245], trim: [.44, .37, .31], slate: [.2, .2, .22], lead: [.24, .24, .24], bay: 5.4, blank: .5, ww: 1.2, wh: 2.6 },
  C: { stone: [.54, .47, .38], trim: [.66, .6, .5], slate: [.28, .16, .12], lead: [.3, .3, .29], chim: [.46, .3, .23], bay: 4.4, blank: .3, ww: 1.4, wh: 2.9 } };
export function build(map, which) { const ground = makeGround(map), k = new Kit(map, STYLE[which], ground); k.which = which; k.F = prints(k); ({ A, B, C })[which](k); k.finish(); return k; }
