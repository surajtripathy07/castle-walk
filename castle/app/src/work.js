import * as THREE from 'three';
// Work that would freeze a frame is cut into turns. Each turn runs after a frame has been drawn, and no new turn starts once the frame's allowance is spent.
export const work = { queue: [], budget: 5, scope: null, spent: [], log: [] };
export const turn = (scope, label = '') => new Promise((res, rej) => work.queue.push({ scope, label, res, rej }));
const hop = () => new Promise(r => { ch.port1.onmessage = r; ch.port2.postMessage(0); }), ch = new MessageChannel(); let pumping = false;
export async function pump() {
  if (pumping) return; pumping = true; const t0 = performance.now(); let used = 0;
  while (work.queue.length && (used = performance.now() - t0) < work.budget) { const q = work.queue.shift(); if (q.scope.dead) { q.rej(new Error('cancelled')); continue; } const a = performance.now(); work.scope = q.scope; q.res(); for (let i = 0; i < 6; i++) await null; work.scope = null; if (work.sync) work.sync(); const ms = performance.now() - a; if (ms > 4) work.log.push([q.scope.id, q.label, +ms.toFixed(1)]); if (ms > work.budget) break; }
  pumping = false; return performance.now() - t0;
}
// three.js adds a 'dispose' listener to everything it puts on the GPU. Watching that one call gives each place a complete list of what it owns, with no list to keep by hand.
const add = THREE.EventDispatcher.prototype.addEventListener; THREE.EventDispatcher.prototype.addEventListener = function (type, f) { if (type === 'dispose' && work.scope && typeof this.dispose === 'function') work.scope.owned.add(this); return add.call(this, type, f); };
export class Scope {
  constructor(id) { this.id = id; this.owned = new Set(); this.dead = false; this.abort = new AbortController(); this.undo = []; }
  in(f) { const was = work.scope; work.scope = this; try { return f(); } finally { work.scope = was; } }
  end() { this.dead = true; this.abort.abort(); for (const f of this.undo) f(); for (const o of this.owned) o.dispose(); const n = this.owned.size; this.owned.clear(); this.undo = []; for (const q of work.queue.filter(q => q.scope === this)) q.rej(new Error('cancelled')); work.queue = work.queue.filter(q => q.scope !== this); return n; }
}
