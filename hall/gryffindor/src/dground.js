// Where a visitor may stand in a dormitory: the round floor less the furniture, the doorway, and the stair beyond it. Touches no page.
export const PAD = .24; // half a person's width, kept clear of furniture
export function makeGround(L, spiral) {
  const B = L.BED, SP = L.SPIRAL, ST = L.STAIR, CX = L.STAIR_CX, hw = L.DOORS.stair.hw, frames = L.BEDS.map(b => L.bedFrame(b.a));
  const blocks = (x, z) => frames.some(f => { const [lx, lz] = f.toLocal(x, z), ax = Math.abs(lx); return (ax < B.hw + .04 + PAD && lz < B.len + .04 + PAD) || (ax < .4 + PAD && lz < B.trunkZ + .27 + PAD) || (Math.abs(lx - B.cabX) < .25 + PAD && lz < B.cabZ + .22 + PAD); })
    || L.PIECES.some(p => Math.cos(p.a) * x + Math.sin(p.a) * z > L.R - .05 - p.d - PAD && Math.abs(Math.cos(p.a) * z - Math.sin(p.a) * x) < p.w / 2 + PAD)
    || L.ROUNDS.some(c => Math.hypot(x - c.x, z - c.z) < c.r + PAD);
  function ok(x, z) {
    const [lx, lz] = spiral.local(x, z), s = spiral.at(x, z), low = s && s.k < L.STAIR_DOOR - Math.PI;
    if (!low && lx > L.R - .5 && lx < CX - SP.r + .4) { if (Math.abs(lz) < hw - .2) return true; }
    else if (s && lx > L.R) return s.rr > SP.newel + .22 && s.rr < SP.r - .22 && s.k > (ST.change - 1) * SP.per && s.k < L.STAIR_DOOR + 1.1;
    return Math.hypot(x, z) <= L.R - .34 && !blocks(x, z);
  }
  const collide = (x, z, ox, oz) => ok(x, z) ? [x, z] : ok(x, oz) ? [x, oz] : ok(ox, z) ? [ox, z] : [ox, oz];
  return { blocks, ok, collide };
}
