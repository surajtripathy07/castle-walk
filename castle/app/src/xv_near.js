// The carved shapes come as a file of their own, asked for only while the Christmas grounds are being made; and what stands far off is drawn from simpler shapes.
import * as THREE from 'three';
let set = null; const wait = (ms) => new Promise(r => setTimeout(r, ms));
const ask = () => new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'xmas/shapes.js'; s.onload = () => { s.remove(); window.XSHAPES ? res() : rej(); }; s.onerror = () => { s.remove(); rej(); }; document.head.append(s); });
const unpack = async (s) => new Uint8Array(await new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
// true once the shapes are in; false after six refusals, and then false at once for whoever asks next: the front doors wait for the grounds
export const shapes = () => set ||= (async () => { for (let i = 0; i < 6; i++) { try { await ask(); const got = {}; for (const [k, [n, nt, kind, s]] of Object.entries(window.XSHAPES)) got[k] = { n, nt, kind, b: await unpack(s) }; window.XSHAPES = null; SET = got; return true; } catch (e) { await wait(300 * 2 ** i); } } return false; })();
let SET = {};
const unstep = (b, o, n, w, T) => { const a = new T(n * w); for (let m = 0; m < w; m++) { let q = 0; for (let i = 0; i < n; i++) { const e = b[o + m * n + i] + b[o + (w + m) * n + i] * 256; q += e & 1 ? -(e + 1) / 2 : e / 2; a[i * w + m] = q; } } return a; };
// positions in 1/500 m, normals with the shade as a fourth, corners, and what each corner is made of where that is known
export function shape(k) { const S = SET[k]; if (!S) return null; const { n, nt, b, kind } = S, g = new THREE.BufferGeometry(), N = unstep(b, n * 6, n, 4, Int8Array); for (let i = 0; i < N.length; i++) N[i] *= 2; g.setAttribute('position', new THREE.BufferAttribute(unstep(b, 0, n, 3, Int16Array), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setIndex(new THREE.BufferAttribute(unstep(b, n * 14, nt, 3, Uint16Array), 1)); if (kind) g.userData.kind = b.slice(n * 14 + nt * 6); return g; }

// Many copies of one thing, each drawn from the shape its distance asks for, none of them behind the visitor. levels: [[shape, up to how many metres], ...]
export function crowd({ G, add, mat, list, levels, reach = 400, wide = 1.6 }) {
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), mats = list.map(v => new THREE.Matrix4().compose(new THREE.Vector3(v[0], v[1], v[2]), Q.setFromAxisAngle(UP, v[3]), new THREE.Vector3(v[4], v[5] ?? v[4], v[6] ?? v[4])));
  const sets = levels.map(([g]) => { const e = new THREE.InstancedMesh(g, mat, list.length); mats.forEach((m, i) => e.setMatrixAt(i, m)); e.instanceMatrix.setUsage(THREE.DynamicDrawUsage); add(e); e.frustumCulled = false; return e; }), last = levels.map(() => '');
  const fr = new THREE.Frustum(), ball = new THREE.Sphere(), rows = levels.map(() => []);
  G.live.push(() => { const c = G.cam; c.updateMatrixWorld(); fr.setFromProjectionMatrix(M.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); for (const r of rows) r.length = 0;
    list.forEach((v, i) => { const d = Math.hypot(c.position.x - v[0], c.position.z - v[2]), up = Math.abs(c.position.y - v[1]); if (d + up > reach) return; ball.center.set(v[0], v[1] + 1, v[2]); ball.radius = wide + d * .16; /* a quick turn of the head stays inside this margin until the next picture */ if (!fr.intersectsSphere(ball)) return; let k = 0; while (k < levels.length - 1 && d > levels[k][1]) k++; rows[k].push(i); });
    rows.forEach((r, k) => { const s = sets[k], key = r.join(); s.count = r.length; s.visible = r.length > 0; if (key === last[k]) return; last[k] = key; r.forEach((i, j) => s.setMatrixAt(j, mats[i])); s.instanceMatrix.needsUpdate = true; }); });
  return sets;
}
