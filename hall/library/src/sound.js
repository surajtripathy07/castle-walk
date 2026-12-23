// Everything heard is made here: the hush of a big room, steps on stone, a page, a board settling.
export function makeSound(cry) {
  let c = null, making = null, out = null, noise = null, on = false, voice = null, next = 3;
  const src = (g, f, type, q = .7) => { const s = c.createBufferSource(); s.buffer = noise; s.loop = true; s.loopStart = Math.random() * 4; s.loopEnd = 6; const b = c.createBiquadFilter(), v = c.createGain(); b.type = type; b.frequency.value = f; b.Q.value = q; v.gain.value = g; s.connect(b).connect(v).connect(out); s.start(0, Math.random() * 4); return { s, b, v }; };
  const puff = (d, len, peak, f, type = 'bandpass', at = .008, q = .8) => { const n = src(0, f, type, q), t = c.currentTime + d; n.v.gain.setValueAtTime(0, t); n.v.gain.linearRampToValueAtTime(peak, t + at); n.v.gain.exponentialRampToValueAtTime(.0001, t + len); n.s.stop(t + len + .05); };
  function* make() { c = window.CASTLE_AUDIO ? window.CASTLE_AUDIO() : new AudioContext(); yield; out = c.createGain(); out.gain.value = 0; const conv = c.createConvolver(), wet = c.createGain(); wet.gain.value = .32; { const n = c.sampleRate * 2.4 | 0, b = c.createBuffer(2, n, c.sampleRate); yield; for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { if (i % 6000 === 0) yield; const t = i / n; l += (Math.random() * 2 - 1 - l) * (.5 - .42 * t); d[i] = l * Math.pow(1 - t, 3.2); } } yield; conv.buffer = b; yield; } out.connect(c.destination); out.connect(conv).connect(wet).connect(c.destination);
    noise = c.createBuffer(1, c.sampleRate * 6, c.sampleRate); { const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { if (i % 6000 === 0) yield; const w = Math.random() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .35 + b * 2.2; } } src(.012, 180, 'lowpass'); src(.004, 900, 'bandpass', .4); }
  // Filling the buffers takes several pictures' time: they are filled a stretch at a time before they are needed, and what is left in one go if the visitor asks for sound first.
  const boot = () => { making ||= make(); while (!making.next().done); };
  const hush = () => { voice?.(0); voice = null; };
  return { async prepare(turn) { making ||= make(); while (!making.next().done) await turn('sound'); }, toggle() { boot(); on = !on; if (c.resume) c.resume(); out.gain.setTargetAtTime(on ? .8 : 0, c.currentTime, .08); if (!on) hush(); return on; }, get on() { return on; }, get voices() { return voice ? 1 : 0; },
    step(rug) { if (!on) return; const k = .8 + Math.random() * .4; puff(0, .09, .05 * k, 1500 * k); puff(.006, .13, .09 * k, 240 * k, 'lowpass'); },
    page() { if (on) { puff(0, .22, .03, 3800, 'bandpass', .06); puff(.09, .2, .02, 5200, 'bandpass', .05); } }, thud(k = 1) { if (on) { puff(0, .2, .5 * k, 150, 'lowpass', .004); puff(0, .06, .1 * k, 1200); } }, creak() { if (on) for (let i = 0; i < 5; i++) puff(i * .045 + Math.random() * .02, .05, .025, 420 + i * 40, 'bandpass', .006, 9); },
    // One voice at most, and shutting the book ends it in the same instant. The recording belongs to the castle; the room on its own page keeps silent.
    shriek() { if (on && !voice) voice = cry?.start(c) || null; }, hush,
    tick(dt) { if (on && (next -= dt) < 0) { next = 5 + Math.random() * 11; Math.random() < .6 ? this.page() : this.creak(); } } };
}
