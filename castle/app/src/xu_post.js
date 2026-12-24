// Christmas post: a brown paper parcel on a loop of string, slung under an owl's feet. Hung off the perch when it sits, swinging a little when it flies.
import * as THREE from 'three';

const PAPER = [[.56, .40, .24], [.50, .36, .22], [.62, .46, .28]], TWINE = [.86, .80, .62], WAX = [.62, .07, .06];
export function parcel(i) {
  const out = [], [w, h, d] = [[.30, .17, .20], [.21, .22, .20], [.44, .12, .16]][(i >> 1) % 3], y = -.10 - h / 2, turn = ((i * 37) % 11 - 5) * .06, tag = (g, c) => { g.rotateY(turn); g.translate(0, y, .07); const n = g.attributes.position.count, C = new Float32Array(n * 3), I = new Float32Array(n * 2); for (let j = 0; j < n; j++) { C.set(c, j * 3); I[j * 2] = i; I[j * 2 + 1] = 5; } g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('aI', new THREE.BufferAttribute(I, 2)); g.deleteAttribute('uv'); out.push(g); };
  const box = (a, b, c, x, yy, z, col) => { const g = new THREE.BoxGeometry(a, b, c); g.translate(x, yy, z); tag(g, col); };
  box(w, h, d, 0, 0, 0, PAPER[i % 3]); for (const e of [-1, 1]) box(.004, h * .72, d * .8, e * (w / 2 + .001), 0, 0, PAPER[i % 3].map(v => v * .8));
  const rib = i % 4 ? WAX : TWINE; box(.022, h + .008, d + .008, w * .08, 0, 0, rib); box(w + .008, h + .008, .022, 0, 0, 0, rib);
  for (const e of [-1, 1]) { const g = new THREE.BoxGeometry(.006, .12, .006); g.rotateZ(e * .28); g.translate(w * .08 + e * .016, h / 2 + .05, 0); tag(g, TWINE); }
  { const g = new THREE.CylinderGeometry(.026, .029, .010, 11); g.rotateX(Math.PI / 2); g.translate(w * .08, 0, d / 2 + .006); tag(g, WAX); }
  return out;
}
