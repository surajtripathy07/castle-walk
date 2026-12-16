// What the castle's outside model is, read once from its own triangles when the grounds are built: how high its roofs stand, for the broom, and where its stone stands at a walker's height, for the visitor's feet.
// Before this a walker was stopped only by 25 plain boxes, and the model is larger than they are: the visitor could walk through much of it.
// One switch: false, and walking is as it was; the broom still has its roof heights.
export const WALLS_ON = true;

export function makeRoofs(far, walkAt) {
  const body = far.solids.children[0].geometry, P = body.attributes.position, IX = body.index; body.computeBoundingBox(); const bb = body.boundingBox;
  const CELL = 2, gx0 = bb.min.x - CELL, gz0 = bb.min.z - CELL, gw = Math.ceil((bb.max.x - bb.min.x) / CELL) + 3, gh = Math.ceil((bb.max.z - bb.min.z) / CELL) + 3, roof = new Float32Array(gw * gh).fill(-1e9);
  // A metre grid for the visitor's feet: 1 where stone stands between knee and head height over the ground the visitor walks on. An arch or a bridge has none there, so the way under it stays open by itself.
  const FINE = 1, fw = gw * 2, fh = gh * 2, stone = new Uint8Array(fw * fh), LOW = .55, HIGH = 2.3;
  let ti = 0; const nt = (IX ? IX.count : P.count) / 3, R = { box: [bb.min.x, bb.max.x, bb.min.z, bb.max.z, bb.max.y], done: false };
  const put = (x, y, z) => { const i = Math.floor((x - gx0) / CELL), j = Math.floor((z - gz0) / CELL); if (i < 0 || j < 0 || i >= gw || j >= gh) return; if (y > roof[j * gw + i]) roof[j * gw + i] = y; if (y > 3.5) return; /* no walking surface round the castle stands higher than a metre: most points are far above and need no look at the ground, which is the dear part */ const w = walkAt(x, z); if (y > w + LOW && y < w + HIGH) stone[Math.floor((z - gz0) / FINE) * fw + Math.floor((x - gx0) / FINE)] = 1; };
  // A triangle is marked by points across it no further apart than half a metre, so no wall is missed between its corners.
  R.read = (ms) => { const t0 = performance.now(), v = [0, 0, 0, 0, 0, 0, 0, 0, 0]; while (ti < nt) { for (let c = 0; c < 3; c++) { const i = IX ? IX.getX(ti * 3 + c) : ti * 3 + c; v[c * 3] = P.getX(i); v[c * 3 + 1] = P.getY(i); v[c * 3 + 2] = P.getZ(i); }
      const e = Math.max(Math.hypot(v[3] - v[0], v[4] - v[1], v[5] - v[2]), Math.hypot(v[6] - v[0], v[7] - v[1], v[8] - v[2]), Math.hypot(v[6] - v[3], v[7] - v[4], v[8] - v[5])), n = Math.min(160, Math.max(1, Math.ceil(e / .5)));
      for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const u = a / n, w = b / n, q = 1 - u - w; put(v[0] * q + v[3] * u + v[6] * w, v[1] * q + v[4] * u + v[7] * w, v[2] * q + v[5] * u + v[8] * w); }
      ti++; if ((ti & 3) === 0 && performance.now() - t0 > ms /* checked every four triangles: a big one is marked by thousands of points */) return false; } R.done = true; return true; };
  R.roofAt = (x, z) => { const i = Math.floor((x - gx0) / CELL), j = Math.floor((z - gz0) / CELL); return i >= 0 && j >= 0 && i < gw && j < gh ? roof[j * gw + i] : -1e9; };
  R.stoneAt = (x, z) => { const i = Math.floor((x - gx0) / FINE), j = Math.floor((z - gz0) / FINE); return i >= 0 && j >= 0 && i < fw && j < fh && stone[j * fw + i] === 1; };
  // The nearest spot clear of stone, ring by ring: for a walker found standing in a wall.
  R.clearNear = (x, z, ok) => { for (let r = 1; r < 60; r++) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a * .3927) * r, pz = z + Math.sin(a * .3927) * r; if (ok(px, pz)) return [px, pz]; } return null; };
  return R;
}
