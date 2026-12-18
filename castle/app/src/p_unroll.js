// Brings the museum pictures to the graphics chip after the visitor is in: blocks a phone reads as they are, half a byte a dot. Until then, and if it never comes, the canvases are plain dark varnish.
import * as THREE from 'three'; import { LAYERS, SIDE } from './p_pictures.js';
export function blank() { const t = new THREE.DataArrayTexture(new Uint8Array([74, 56, 40, 255]), 1, 1, 1); t.needsUpdate = true; return t; }
const MOD = [[2, 8], [5, 17], [9, 29], [13, 42], [18, 60], [24, 80], [33, 106], [47, 183]];
// For chips without ETC (some desktop computers): each block taken apart into two bytes a dot. Four times the memory, but no phone comes here.
function plain(b, w, h, out, at) { for (let o = 0, y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4, o += 8) { const d = b[o + 3] & 2, flip = b[o + 3] & 1, hi = b[o + 4] << 8 | b[o + 5], lo = b[o + 6] << 8 | b[o + 7], A = [], B = []; for (let c = 0; c < 3; c++) { const v = b[o + c]; if (d) { const p = v >> 3, q = p + ((v & 7) ^ 4) - 4; A.push(p << 3 | p >> 2); B.push(q << 3 | q >> 2); } else { A.push((v >> 4) * 17); B.push((v & 15) * 17); } }
  const T = [MOD[b[o + 3] >> 5], MOD[b[o + 3] >> 2 & 7]]; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const s = flip ? j > 1 : i > 1, k = i * 4 + j, m = T[+s][lo >> k & 1] * (hi >> k & 1 ? -1 : 1), q = (v) => Math.min(31, Math.max(0, v + m) >> 3), C = s ? B : A; out[at + (y + j) * w + x + i] = q(C[0]) << 11 | q(C[1]) << 6 | q(C[2]) << 1 | 1; } } }
export const unpackable = typeof DecompressionStream === 'function';
export const inflate = async (bits) => new Uint8Array(await new Response(new Blob(bits).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
// The pieces, from wherever they are kept. ask(src) settles when a file has run or failed; the piece itself comes by window.GALLERY, so one that is later than its time limit still counts.
// A removed script tag does not stop its download: that is why giving up on a slow piece costs nothing but the wait.
export function pieces(n, ask, { limit = 45000, stale = 8000 } = {}) {
  let bits = [], asked = 0, cut = null, wake = null; const tries = new Array(n).fill(0), came = new Map();
  window.GALLERY = new Proxy({}, { set(_, i, text) { i = +i; if (bits && i < n && !bits[i]) { try { bits[i] = Uint8Array.from(atob(text), c => c.charCodeAt(0)); came.get(i)?.(); } catch { } } return true; } });
  const again = () => { if (wake) wake(true); else if (cut && performance.now() - asked > stale) cut(new Error('asked anew')); }, seen = () => { if (!document.hidden) again(); };
  addEventListener('online', again); document.addEventListener('visibilitychange', seen);
  const one = (i) => new Promise((res, rej) => { let over = false; const k = tries[i]++, undo = [], t = setTimeout(() => end(rej, new Error('no answer')), limit), end = (f, v) => { if (over) return; over = true; clearTimeout(t); cut = null; came.delete(i); for (const u of undo) u(); f(v); };
    asked = performance.now(); cut = (e) => end(rej, e); came.set(i, () => end(res)); /* every other try goes round whatever copy is kept on the way; the tries between serve a host that takes no query */ ask(`gallery/${i}.js${k % 2 ? '?' + k + '.' + Date.now().toString(36) : ''}`, { undo }).then(() => { if (!bits?.[i]) end(rej, new Error('came empty')); }, e => end(rej, e)); });
  return { missing: () => Array.from({ length: n }, (_, i) => i).filter(i => !bits[i]), one, take: () => { const b = bits; bits = []; return b; }, rest: (ms, deaf) => new Promise(r => { const t = setTimeout(() => done(false), ms), done = (early) => { clearTimeout(t); wake = null; r(early); }; if (!deaf) wake = done; }),
    end: () => { bits = null; removeEventListener('online', again); document.removeEventListener('visibilitychange', seen); } }; }
// all: the unpacked pictures; turn gives way to the next frame.
export async function unroll(renderer, all, turn) { const gl = renderer.getContext(); let t;
  if (gl.getExtension('WEBGL_compressed_texture_etc')) { const mips = []; let o = 0; for (let s = SIDE; s >= 1; s >>= 1) { const len = Math.ceil(s / 4) ** 2 * 8 * LAYERS; mips.push({ data: all.subarray(o, o + len), width: s, height: s }); o += len; } t = new THREE.CompressedArrayTexture(mips, SIDE, SIDE, LAYERS, THREE.RGB_ETC2_Format); t.minFilter = THREE.LinearMipmapLinearFilter; }
  else { const d = new Uint16Array(SIDE * SIDE * LAYERS), H = 64, len = SIDE * H / 2; for (let l = 0; l < LAYERS * SIDE / H; l++) { plain(all.subarray(l * len, (l + 1) * len), SIDE, H, d, l * SIDE * H); await turn(); } t = new THREE.DataArrayTexture(d, SIDE, SIDE, LAYERS); t.type = THREE.UnsignedShort5551Type; /* the constructor takes no type */ t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; }
  t.magFilter = THREE.LinearFilter; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
  for (let i = 0; i < 8 && gl.getError(); i++); renderer.initTexture(t); const wrong = gl.getError(); if (wrong || gl.isContextLost()) { t.dispose(); throw new Error('the graphics chip would not take them: ' + wrong); } /* three.js does not look, and a refused picture is plain black */
  t.mipmaps = []; if (t.image) t.image.data = null; return t; }
