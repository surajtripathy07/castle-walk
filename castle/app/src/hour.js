// The hour outside, the visitor's to choose: a small round button at the top left opens Night, Morning, Dusk and Cycle. The choice is kept on this device; with none kept it is night. Only the grounds take the hour: the rooms stay lit as they are.
// The clock is worked out from the time alone, so the grounds can ask it each frame (hourNow) and a cycle goes on while the visitor is indoors.
import { INDOOR } from './sky.js';
const KEY = 'castle-hour', ORDER = ['night', 'morning', 'dusk'], PICK = 4, HOLD = 240, TURN = 60;
// The host's frame refuses localStorage, so the tab's name carries the choice too, on a line of its own after the remembered place.
const read = () => { let v = null; try { v = localStorage.getItem(KEY); } catch { } if (!v) v = (window.name.match(/\ncastle-hour=(\w+)$/) || [])[1]; return ORDER.includes(v) || v === 'cycle' ? v : 'night'; };
const keep = (v) => { try { localStorage.setItem(KEY, v); } catch { } try { window.name = window.name.replace(/\ncastle-hour=\w+$/, '') + '\ncastle-hour=' + v; } catch { } };
const now = () => performance.now() / 1000, ease = (t) => t * t * (3 - 2 * t);
const C = { mode: read(), a: null, b: null, t0: 0, dur: 0 }; { const h = C.mode === 'cycle' ? 'night' : C.mode; C.a = C.b = h; }
// [from, to, share]: the blend the grounds should show now. A cycle is read off the clock from where it began, so time spent indoors is caught up in one step.
export function hourNow() { const e = now() - C.t0; if (C.mode === 'cycle') { const n = Math.floor(e / (HOLD + TURN)), r = e - n * (HOLD + TURN), i = (ORDER.indexOf(C.a) + n) % 3; return r < HOLD ? [ORDER[i], ORDER[i], 1] : [ORDER[i], ORDER[(i + 1) % 3], ease((r - HOLD) / TURN)]; }
  if (C.dur && e < C.dur) return [C.a, C.b, ease(e / C.dur)]; C.a = C.b; C.dur = 0; return [C.b, C.b, 1]; }
// A pick fades from what shows now; a pick made in the middle of a fade starts from the nearer of the two. Cycle holds what shows now first.
function choose(mode) { const [a, b, t] = hourNow(), from = t < .5 ? a : b; C.mode = mode; keep(mode); C.a = from; C.b = mode === 'cycle' ? from : mode; C.t0 = now(); C.dur = mode === 'cycle' || from === mode ? 0 : PICK; }
const ICON = { night: '<path d="M15.5 4.5a7.5 7.5 0 1 0 4 13.6A8.5 8.5 0 0 1 15.5 4.5z"/>', morning: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>', dusk: '<path d="M7.5 16a4.5 4.5 0 0 1 9 0M3 16h18M5 20h14M12 6.5V9M5.6 9.6l1.6 1.6M18.4 9.6l-1.6 1.6"/>', cycle: '<path d="M19 12a7 7 0 0 1-12.3 4.6M5 12a7 7 0 0 1 12.3-4.6"/><path d="M17.5 3.5v4h-4M6.5 20.5v-4h4"/>' };
const NAME = { night: 'Night', morning: 'Morning', dusk: 'Dusk', cycle: 'Cycle' };
// The button and its little list, in the page's own layer over the view.
export function hourButton(face) { const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`, b = document.createElement('button'), list = document.createElement('div');
  b.id = 'hour'; b.className = 'round'; b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); list.id = 'hours'; list.setAttribute('role', 'menu'); list.hidden = true;
  for (const k of ['night', 'morning', 'dusk', 'cycle']) { const o = document.createElement('button'); o.dataset.h = k; o.setAttribute('role', 'menuitemradio'); o.innerHTML = svg(k) + `<span>${NAME[k]}</span>`; o.onclick = (e) => { e.stopPropagation(); choose(k); show(); shut(); }; list.append(o); }
  const show = () => { b.innerHTML = svg(C.mode); b.setAttribute('aria-label', 'The hour outside: ' + NAME[C.mode] + '. Choose another'); for (const o of list.children) o.setAttribute('aria-checked', String(o.dataset.h === C.mode)); };
  const shut = () => { list.hidden = true; b.setAttribute('aria-expanded', 'false'); };
  b.onclick = (e) => { e.stopPropagation(); list.hidden = !list.hidden; b.setAttribute('aria-expanded', String(!list.hidden)); };
  addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && e.target !== b && !b.contains(e.target)) shut(); }, true);
  addEventListener('keydown', (e) => { if (e.key === 'Escape') shut(); });
  show(); face.append(b, list); return { shut }; }
// The castle's own light follows the hour: the shared uniforms of shade.js, set only when the blend changes. farOf(h) gives that hour's window sheet, or null until it is unpacked.
let was = ''; const MIX = [['uMoonC', 'moonC'], ['uSkyC', 'skyC'], ['uZen', 'zenith'], ['uHor', 'horizon'], ['uHaze', 'haze'], ['uCloudC', 'cloud'], ['uSunC', 'sunC']];
export function daylight(U, farOf) { const [a, b, t] = hourNow(), k = a + b + t.toFixed(3); if (k === was) return; was = k; const A = INDOOR[a], B = INDOOR[b], m = (x, y) => x + (y - x) * t;
  for (const [u, n] of MIX) U[u].value.set(m(A[n][0], B[n][0]), m(A[n][1], B[n][1]), m(A[n][2], B[n][2]));
  const d = a === 'night' ? B.sunDir : b === 'night' ? A.sunDir : A.sunDir.map((v, i) => m(v, B.sunDir[i])); U.uSunDir.value.set(...d).normalize(); U.uNightK.value = m(A.nightK, B.nightK); U.uTorch.value = m(A.torch, B.torch);
  const fa = farOf(a) || farOf('night'), fb = farOf(b) || fa; U.uFar.value = fa; U.uFarB.value = fb; U.uFarK.value = fb === fa ? 0 : t; }
daylight.again = () => { was = ''; };
