// The figures of the ghosts and of Peeves, one file each, asked for only when the visitor comes near where one keeps. A figure is unpacked a slice at a time, so no picture is late for it.
import * as THREE from 'three'; import { XMAS } from './season.js';
const wait = (ms) => new Promise(r => setTimeout(r, ms)), got = new Map(); let line = Promise.resolve();
const ask = (k) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = `spirits/${k}.js`; const end = () => { s.remove(); window.YG?.[k] ? res() : rej(new Error(k)); }; s.onload = end; s.onerror = end; document.head.append(s); });
const unzip = async (s) => new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
// true once the figure is in, null after six refusals; two never unpack side by side
export const figure = (k) => { if (!got.has(k)) got.set(k, line = line.then(async () => { for (let i = 0; i < 6; i++) { try { await ask(k); const S = window.YG[k]; delete window.YG[k]; return await build(S); } catch (e) { await wait(300 * 2 ** i); } } return null; })); return got.get(k); };
const SLICE = 3; let since = 0; const breathe = async () => { if (performance.now() - since > SLICE) { await wait(0); since = performance.now(); } };
const PACKED = [['place', Uint16Array, 4, true], ['facing', Uint8Array, 4, false], ['skinIndex', Uint8Array, 4, false], ['skinWeight', Uint8Array, 4, true], ['strand', Uint16Array, 2, true], ['blown', Int8Array, 4, true]];
// one triangle packed as the figures are: the chip finishes a shader for one packing of the corners only
export const speck = () => { const g = new THREE.BufferGeometry(); for (const [k, A, w, norm] of PACKED) g.setAttribute(k, new THREE.BufferAttribute(new A(3 * w), w, norm)); g.setIndex([0, 1, 2]); /* without a position or an index three.js draws nothing */ return g; };
async function build(S) { const b = await unzip(S.s), { n, m } = S; let o = 0; since = performance.now();
  const wide = async (w, n) => { const a = new Uint16Array(n * w); for (let c = 0; c < w; c++) { let q = 0; for (let i = 0; i < n; i++) { const e = b[o + i] + b[o + n + i] * 256; q += e & 1 ? -(e + 1) / 2 : e / 2; a[i * w + c] = q; if (!(i & 8191)) await breathe(); } o += n * 2; } return a; };
  const thin = async (w, n, T = Uint8Array) => { const a = new T(n * w); for (let c = 0; c < w; c++) { let q = 0; for (let i = 0; i < n; i++) a[i * w + c] = q = (q + b[o + i]) & 255; o += n; await breathe(); } return a; };
  const g = new THREE.BufferGeometry(), put = (k, a) => { const [, , w, norm] = PACKED.find(p => p[0] === k); g.setAttribute(k, new THREE.BufferAttribute(a, w, norm)); }, place = await wide(4, n);
  put('place', place); const nor = await thin(4, n); put('facing', nor); put('skinIndex', await thin(4, n)); put('skinWeight', await thin(4, n)); put('strand', await wide(2, n)); put('blown', await thin(4, n, Int8Array));
  const rows = S.shapes.length * m * 2, W = 256, H = Math.ceil(rows / W), mor = new Int8Array(W * H * 4), flat = await thin(3, rows, Int8Array); for (let i = 0; i < rows; i++) { mor[i * 4] = flat[i * 3]; mor[i * 4 + 1] = flat[i * 3 + 1]; mor[i * 4 + 2] = flat[i * 3 + 2]; if (!(i & 8191)) await breathe(); }
  const tex = new THREE.DataTexture(mor, W, H, THREE.RGBAFormat, THREE.ByteType); tex.internalFormat = 'RGBA8_SNORM'; tex.minFilter = tex.magFilter = THREE.NearestFilter; tex.generateMipmaps = false; tex.needsUpdate = true;
  const all = await wide(1, S.ni[0] + S.ni[1] + S.ni[2]), from = S.ni[0] + (XMAS ? S.ni[1] : 0), more = S.ni[XMAS ? 2 : 1], idx = new Uint16Array(S.ni[0] + more); idx.set(all.subarray(0, S.ni[0])); idx.set(all.subarray(from, from + more), S.ni[0]); await breathe();
  // the same corners joined up coarsely, for whoever stands across the hall
  const size = S.box.map(([a, z]) => z - a), step = .03, cell = new Map(), rep = new Uint16Array(n); for (let i = 0; i < n; i++) { const fine = nor[i * 4 + 3], q = (c) => Math.round(place[i * 4 + c] / 65535 * size[c] / (i < m ? step * .5 : step)), key = ((q(0) * 512 + q(1)) * 512 + q(2)) * 32 + fine; if (!cell.has(key)) cell.set(key, i); rep[i] = cell.get(key); if (!(i & 2047)) await breathe(); }
  const few = []; for (let i = 0; i < idx.length; i += 3) { const a = rep[idx[i]], c = rep[idx[i + 1]], d = rep[idx[i + 2]]; if (a !== c && c !== d && a !== d) few.push(a, c, d); if (!(i & 8191)) await breathe(); }
  const both = new Uint16Array(idx.length + few.length); both.set(idx); both.set(few, idx.length); g.setIndex(new THREE.BufferAttribute(both, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .9, 0), 1.6);
  return { ...S, s: null, g, tex, near: [0, idx.length], farther: [idx.length, few.length] }; }
