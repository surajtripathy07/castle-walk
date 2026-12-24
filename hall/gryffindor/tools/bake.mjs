// node tools/bake.mjs <outdir>: traces the fire, the lamp and candles, and the night sky (two bounces) into three probe volumes, and the same into a floor map.
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import os from 'node:os'; import fs from 'node:fs'; import zlib from 'node:zlib';
import * as THREE from 'three'; import { MeshBVH } from 'three-mesh-bvh';
import * as L from '../src/layout.js'; import { bakeGeometry } from '../src/scene.js';
const [nx, ny, nz] = L.VOL.n, NP = nx * ny * nz, [ox, oy, oz] = L.VOL.min, [sx, sy, sz] = L.VOL.size, FM = L.FLOORMAP, G3 = 4, MOONE = 2.2;
const png = (px, w, h, ch) => { const chunk = (type, d) => { const b = Buffer.alloc(d.length + 12); b.writeUInt32BE(d.length, 0); b.write(type, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(zlib.crc32(b.subarray(4, d.length + 8)), d.length + 8); return b; }, head = Buffer.alloc(13), rows = Buffer.alloc((w * ch + 1) * h); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = ch === 4 ? 6 : ch === 3 ? 2 : 0; for (let y = 0; y < h; y++) px.copy(rows, y * (w * ch + 1) + 1, y * w * ch, (y + 1) * w * ch); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]); };
const sab = (n) => new Float32Array(new SharedArrayBuffer(n * 4));
if (isMainThread) {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const t0 = Date.now();
  const buf = { d: sab(NP * 4 * G3), b: sab(NP * 4 * G3), bad: sab(NP), f: sab(FM.w * FM.h * G3) }, T = Math.max(2, os.cpus().length - 1);
  const ws = Array.from({ length: T }, (_, i) => new Worker(new URL(import.meta.url), { workerData: { buf, i, T } }));
  const run = (stage) => Promise.all(ws.map(w => new Promise((res, rej) => { w.once('message', res); w.once('error', rej); w.postMessage(stage); })));
  const dilate = (a) => { for (let it = 0; it < 4; it++) { const bad = buf.bad.slice(); for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = i + nx * (j + ny * k); if (!bad[p]) continue; let n = 0; const s = new Float64Array(4 * G3);
    for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const x = i + dx, y = j + dy, z = k + dz; if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue; const q = x + nx * (y + ny * z); if (bad[q]) continue; n++; for (let c = 0; c < 4 * G3; c++) s[c] += a[q * 4 * G3 + c]; }
    if (n) { for (let c = 0; c < 4 * G3; c++) a[p * 4 * G3 + c] = s[c] / n; buf.bad[p] = 0; } } } };
  await run('direct'); const bad0 = buf.bad.slice(); dilate(buf.d); const d0 = buf.d.slice(); console.log('direct', (Date.now() - t0) / 1000);
  for (let b = 0; b < 2; b++) { buf.bad.set(bad0); await run('bounce'); dilate(buf.b); for (let i = 0; i < NP * 4 * G3; i++) buf.d[i] = d0[i] + buf.b[i]; console.log('bounce', b, (Date.now() - t0) / 1000); }
  await run('floor');
  // The sky reaches a dormitory's floor through three slits, so few rays find it and the map speckles; its light has no sharp edges to lose, so it is blurred (soften = texels).
  if (FM.soften) { const s = FM.soften, n = s * 3, w = Array.from({ length: 2 * n + 1 }, (_, i) => Math.exp(-((i - n) ** 2) / (2 * s * s))), on = (x, y) => x >= 0 && y >= 0 && x < FM.w && y < FM.h && Math.hypot((x + .5) / FM.w - .5, (y + .5) / FM.h - .5) * 2 * FM.r < L.R; let a = Float32Array.from({ length: FM.w * FM.h }, (_, p) => buf.f[p * G3 + 2]);
    for (const [dx, dy] of [[1, 0], [0, 1]]) { const b = new Float32Array(a.length); for (let y = 0; y < FM.h; y++) for (let x = 0; x < FM.w; x++) { let t = 0, k = 0; if (on(x, y)) for (let i = -n; i <= n; i++) { const u = x + dx * i, v = y + dy * i; if (on(u, v)) { t += a[v * FM.w + u] * w[i + n]; k += w[i + n]; } } b[y * FM.w + x] = k ? t / k : 0; } a = b; } a.forEach((v, p) => { buf.f[p * G3 + 2] = v; }); }
  // Three volumes one after the other, each RGBA half floats: direction in rgb, level in a.
  const half = new Uint16Array(NP * 4 * G3); for (let g = 0; g < G3; g++) for (let p = 0; p < NP; p++) for (let c = 0; c < 4; c++) half[g * NP * 4 + p * 4 + c] = THREE.DataUtils.toHalfFloat(buf.d[p * 4 * G3 + g * 4 + c]); fs.writeFileSync(out + '/vol.bin', Buffer.from(half.buffer));
  const m = [0, 0, 0, 0]; for (let i = 0; i < FM.w * FM.h * G3; i++) m[i % G3] = Math.max(m[i % G3], buf.f[i]);
  const px = Buffer.alloc(FM.w * FM.h * 4); for (let i = 0; i < FM.w * FM.h * 4; i++) px[i] = Math.round(255 * Math.sqrt(buf.f[i] / (m[i % 4] || 1)));
  fs.writeFileSync(out + '/floor.png', png(px, FM.w, FM.h, 4)); fs.writeFileSync(out + '/bake.json', JSON.stringify({ floorMax: m }));
  const cl = (v, n) => Math.min(n - 1, Math.max(0, Math.floor(v * n))), at = (x, y, z) => { const p = (cl((x - ox) / sx, nx) + nx * (cl((y - oy) / sy, ny) + ny * cl((z - oz) / sz, nz))) * 4 * G3; return [3, 7, 11].map(o => +buf.d[p + o].toFixed(3)); };
  console.log('floorMax', m, 'mid', at(0, 1.6, 0), 'chair', at(4.4, 1, 0), 'hole', at(0, 1.5, 7.5), 'window', at(0, 1.5, -7.6), 'secs', (Date.now() - t0) / 1000); ws.forEach(w => w.terminate());
} else {
  const { buf, i: wi, T } = workerData, r = L.rng(1000 + wi), parts = bakeGeometry(), pos = [], alb = [];
  for (const [g, a] of parts) { const p = g.attributes.position.array; for (let k = 0; k < p.length; k++) pos.push(p[k]); for (let k = 0; k < p.length / 9; k++) alb.push(a); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); geo.setIndex([...Array(pos.length / 3).keys()]);
  const bvh = new MeshBVH(geo, { indirect: true }), ray = new THREE.Ray(), moon = new THREE.Vector3(...L.MOON), hit = (far = 60) => bvh.raycastFirst(ray, THREE.DoubleSide, .004, far);
  const fid = (h) => h.faceIndex;
  const moonE = (p) => { ray.origin.copy(p); ray.direction.copy(moon); const h = hit(); return h && alb[fid(h)] < 0 ? MOONE : 0; };
  const sample = (a, p, n, g) => { const f = [(p.x - ox) / sx * nx - .5, (p.y - oy) / sy * ny - .5, (p.z - oz) / sz * nz - .5].map((v, k) => Math.round(Math.min(Math.max(v, 0), [nx, ny, nz][k] - 1))), q = (f[0] + nx * (f[1] + ny * f[2])) * 4 * G3 + g * 4; return Math.max(0, a[q + 3] + 2 * (a[q] * n.x + a[q + 1] * n.y + a[q + 2] * n.z)); };
  const dirU = (v, k, n) => { const z = 1 - 2 * (k + r()) / n, a = k * 2.39996 + r() * 6.283, s = Math.sqrt(1 - z * z); return v.set(Math.cos(a) * s, z, Math.sin(a) * s); };
  const P = new THREE.Vector3(), D = new THREE.Vector3(), Q = new THREE.Vector3(), N = new THREE.Vector3(), probe = (p) => P.set(ox + (p % nx + .5) * sx / nx, oy + (Math.floor(p / nx) % ny + .5) * sy / ny, oz + (Math.floor(p / nx / ny) + .5) * sz / nz);
  // Outside the drum of the room and its stair wells nothing is ever seen; those probes are filled from their neighbours.
  const inside = (x) => { const rr = Math.hypot(x.x, x.z); return rr > L.R + .02 && !(x.y < 2.6 && rr < L.R + L.WT + 2.8 && Object.values(L.DOORS).some(d => Math.abs(Math.atan2(Math.sin(Math.atan2(x.z, x.x) - d.a), Math.cos(Math.atan2(x.z, x.x) - d.a))) < .22)) && !(Math.abs(Math.atan2(Math.sin(Math.atan2(x.z, x.x) - L.HOLE.a), Math.cos(Math.atan2(x.z, x.x) - L.HOLE.a))) < .12 && rr < L.R + L.HOLE.len) || !!L.bakeOutside?.(x); };
  // Lamps: [x, y, z, group, strength, size]. Groups: 0 fire, 1 the lamp, 2 the sky (traced, not listed), 3 candles.
  const lamps = L.BAKE_LAMPS ?? [...L.FIREPTS.map(p => [...p, 0, 1.1, .35]), [L.LAMP[0], .745 + .36, L.LAMP[1], 1, .5, .05], [Math.cos(L.HOLE.a) * (L.R + L.HOLE.len - .1), L.HOLE.cy, Math.sin(L.HOLE.a) * (L.R + L.HOLE.len - .1), 1, .03, .4], ...L.CANDLES.map((c, i) => [c[0], c[1] + .14, c[2], i < 2 ? 1 : 3, .09, .03])], JN = 8;
  const direct = (fn) => { for (const t of lamps) for (let j = 0; j < JN; j++) { D.set(t[0] + (r() - .5) * t[5] - P.x, t[1] + (r() - .3) * t[5] - P.y, t[2] + (r() - .5) * t[5] * 2 - P.z); const d = D.length(); if (d > 22) continue; D.divideScalar(d); ray.origin.copy(P); ray.direction.copy(D); if (d > .15 && hit(d - .08)) continue; fn(D, t[4] / JN / (d * d + .06), t[3]); } };
  parentPort.on('message', (stage) => {
    if (stage === 'direct') for (let p = wi; p < NP; p += T) { probe(p); if (inside(P)) { buf.bad[p] = 1; continue; } const a = new Float64Array(4 * G3);
      direct((d, e, g) => { a[g * 4] += d.x * e / 4; a[g * 4 + 1] += d.y * e / 4; a[g * 4 + 2] += d.z * e / 4; a[g * 4 + 3] += e / 4; });
      const K = 160; for (let k = 0; k < K; k++) { dirU(D, k, K); ray.origin.copy(P); ray.direction.copy(D); const h = hit(); if (!h || alb[fid(h)] >= 0) continue; const l = 1.0 / K; a[8] += D.x * l; a[9] += D.y * l; a[10] += D.z * l; a[11] += l; }
      for (let c = 0; c < 4 * G3; c++) buf.d[p * 4 * G3 + c] = a[c]; }
    if (stage === 'bounce') for (let p = wi; p < NP; p += T) { probe(p); if (buf.bad[p]) continue; const a = new Float64Array(4 * G3), K = 96;
      for (let k = 0; k < K; k++) { dirU(D, k, K); const d = D.clone(); ray.origin.copy(P); ray.direction.copy(D); const h = hit(); if (!h) continue; const al = alb[fid(h)]; if (al <= 0) continue; N.copy(h.face.normal); if (N.dot(d) > 0) N.negate(); Q.copy(h.point).addScaledVector(N, .15);
        for (let g = 0; g < G3; g++) { let e = sample(buf.d, Q, N, g); if (g === 2) e += moonE(Q) * Math.max(0, N.dot(moon)) / 3.14159; e *= al; a[g * 4] += d.x * e / K; a[g * 4 + 1] += d.y * e / K; a[g * 4 + 2] += d.z * e / K; a[g * 4 + 3] += e / K; } }
      for (let c = 0; c < 4 * G3; c++) buf.b[p * 4 * G3 + c] = a[c]; }
    if (stage === 'floor') for (let p = wi; p < FM.w * FM.h; p += T) { P.set(-FM.r + (p % FM.w + .5) * 2 * FM.r / FM.w, .012, -FM.r + (Math.floor(p / FM.w) + .5) * 2 * FM.r / FM.h); if (Math.hypot(P.x, P.z) > L.R) continue; const e = [0, 0, 0, 0]; direct((d, v, g) => { e[g] += Math.max(0, d.y) * v; }); const K = 48; N.set(0, 1, 0);
      for (let k = 0; k < K; k++) { const u = (k + r()) / K, a = k * 2.39996 + r(), s = Math.sqrt(u); D.set(Math.cos(a) * s, Math.sqrt(1 - u), Math.sin(a) * s); const d = D.clone(); ray.origin.copy(P); ray.direction.copy(D); const g = hit(); if (!g) continue; const al = alb[fid(g)]; if (al < 0) { e[2] += 1 / K; continue; } N.copy(g.face.normal); if (N.dot(d) > 0) N.negate(); Q.copy(g.point).addScaledVector(N, Math.min(.15, g.distance * .5)); for (let c = 0; c < G3; c++) e[c] += sample(buf.d, Q, N, c) * al / K; }
      for (let c = 0; c < G3; c++) buf.f[p * G3 + c] = e[c]; }
    parentPort.postMessage('ok');
  });
}
