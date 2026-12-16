// The stair between the common room and a dormitory: one spiral, half drawn by each page. Everything here is in the stair's own terms, so both
// pages agree: turn = radians climbed from the foot, yaw = heading measured in the frame of the door at the foot.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// place = { a: the door's angle in this room, cx: distance of the newel from this room's centre, door: turn at which this room's door stands, y: height of this room's floor above the foot }.
export function makeSpiral(SP, ST, place, md) {
  const c = Math.cos(place.a), s = Math.sin(place.a), th0 = Math.PI + place.door;
  const local = (x, z) => [c * x + s * z, -s * x + c * z], world = (lx, lz) => [c * lx - s * lz, s * lx + c * lz];
  const height = (k) => Math.min(ST.top + 1, Math.max(0, Math.floor(k / SP.per + 1.15))) * SP.rise - place.y;
  return { local, world, height, cx: place.cx,
    // The stair winds more than one turn, so a spot on the plan is several heights; md.ku (the turn the visitor is on) says which one is meant.
    at(x, z) { const [lx, lz] = local(x, z); if (lx < place.cx - 2.8 || Math.abs(lz) > 1.6) return null; const dx = lx - place.cx, rr = Math.hypot(dx, lz), th = Math.atan2(lz, dx), d = th0 - th - md.ku, k = md.ku + Math.atan2(Math.sin(d), Math.cos(d)); return { lx, lz, rr, th, k, y: lx < place.cx - SP.r + .05 && Math.abs(k - place.door) < Math.PI ? 0 : height(k) }; },
    point: (k, rr) => world(place.cx + Math.cos(th0 - k) * rr, Math.sin(th0 - k) * rr),
    yawIn: (yaw) => wrap(yaw - place.door - place.a), yawOut: (yaw) => wrap(yaw + place.door + place.a) };
}
