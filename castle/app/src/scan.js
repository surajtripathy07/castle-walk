// The scanned stone, unpacked once: slope across, slope up, height, brightness; walls' stone in the first sheet, floors' in the second. See tools/stone_scan.py.
export async function scanned() {
  const S = 512, bm = await createImageBitmap(new Blob([Uint8Array.from(atob(SCAN), c => c.charCodeAt(0))], { type: 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas'); c.width = c.height = S * 2; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bm, 0, 0); bm.close(); const d = x.getImageData(0, 0, S * 2, S * 2).data; c.width = 0;
  const at = (l, i, j, low) => d[((j & 511) + low * S) * S * 8 + ((i & 511) + l * S) * 4], o = new Uint8Array(S * S * 8), q = (v) => Math.max(0, Math.min(255, Math.round(v)));
  for (let l = 0, k = 0; l < 2; l++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++, k += 4) { /* the brightness carries the finest grain, which the height map has lost */ const f = (a, b) => at(l, a, b, 0) * 2.2 + at(l, a, b, 1) * .55; o[k] = q(127.5 - (f(i + 1, j) - f(i - 1, j)) * .9); o[k + 1] = q(127.5 - (f(i, j + 1) - f(i, j - 1)) * .9); o[k + 2] = at(l, i, j, 0); o[k + 3] = at(l, i, j, 1); }
  return o;
}
