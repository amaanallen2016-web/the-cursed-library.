// All sound is generated in the browser, so there are no audio files. It starts on the first click,
// because browsers do not allow sound before that.
(() => {
'use strict';
let ac = null, master, noise, zPan, zGain, danger, on = true, beatAt = 0, breathAt = 0, whisperAt = 0, stepLeft = false;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function start() {
  if (ac) { ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  ac = new AC(); master = ac.createGain(); master.gain.value = on ? .8 : 0; const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
  noise = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  bed('lowpass', 900, .4, .07); bed('highpass', 4200, .3, .012);                       // rain: on the roof, on the glass
  const wind = bed('bandpass', 320, 3, .09), lfo = ac.createOscillator(), amt = ac.createGain(); lfo.frequency.value = .07; amt.gain.value = 140; lfo.connect(amt).connect(wind.f.frequency); lfo.start();
  danger = ac.createGain(); danger.gain.value = 0; danger.connect(master); [46, 48.7, 69.5].forEach(f => { const o = ac.createOscillator(), l = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = 170; o.connect(l).connect(danger); o.start(); });
  zPan = ac.createPanner(); zPan.panningModel = 'HRTF'; zPan.refDistance = 1.5; zPan.rolloffFactor = 1.3; zGain = ac.createGain(); zGain.gain.value = 1; zGain.connect(zPan).connect(master);
}
function bed(type, freq, q, vol) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(master); s.start(0, Math.random() * 3); return { f, g }; }
// one burst of filtered noise: footsteps, thunder, breath, whispers
function puff({ type = 'lowpass', f0, f1 = f0, q = .7, vol, attack = .005, len, delay = 0, pan = 0, to = master }) {
  const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(f).connect(g);
  if (pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(to); } else g.connect(to); s.start(t, Math.random() * 2, len + .05);
}
function tone({ type = 'sine', f0, f1 = f0, vol, attack = .005, len, delay = 0, to = master }) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(to); o.start(t); o.stop(t + len + .05);
}
const fx = {
  step(run) { stepLeft = !stepLeft; puff({ f0: run ? 420 : 300, f1: 90, vol: run ? .3 : .17, len: .13, pan: stepLeft ? -.12 : .12 }); if (Math.random() < .07) tone({ type: 'sawtooth', f0: 170, f1: 120 + Math.random() * 120, vol: .012, attack: .1, len: .4 }); },
  thunder(far) { puff({ f0: 900 - far * 600, f1: 45, vol: .75 - far * .4, attack: .03 + far * .3, len: 3.6, delay: .25 + far * 1.8, pan: .5 }); puff({ f0: 160, f1: 38, vol: .5, attack: .5, len: 5, delay: .6 + far * 2 }); },
  book() { tone({ f0: 74, f1: 27, vol: .75, len: 3.2 }); puff({ f0: 2400, f1: 80, vol: .4, attack: .5, len: 2.8 }); [233, 247, 311].forEach((f, i) => tone({ type: 'triangle', f0: f, f1: f * .94, vol: .05, attack: 1, len: 4, delay: i * .2 })); },
  key() { [1320, 1760, 2210].forEach((f, i) => tone({ f0: f, vol: .07, len: .7, delay: i * .07 })); },
  locked() { [0, .13].forEach(d => puff({ f0: 700, f1: 160, vol: .3, len: .1, delay: d })); },
  click() { puff({ type: 'highpass', f0: 2600, vol: .12, len: .03 }); },
  escape() { puff({ f0: 300, f1: 1400, vol: .3, attack: .8, len: 2 }); [196, 247, 294, 392].forEach((f, i) => tone({ type: 'triangle', f0: f, vol: .07, attack: .5, len: 5, delay: i * .35 })); },
  caught() { [311, 330, 622, 659].forEach(f => tone({ type: 'sawtooth', f0: f * 1.5, f1: f * .7, vol: .1, len: 1.1 })); tone({ f0: 95, f1: 28, vol: .8, len: 1.6 }); puff({ type: 'bandpass', f0: 1800, f1: 500, q: 1.5, vol: .5, len: 1 }); },
};
function frame({ x, z, yaw, zx, zz, awake, fear, playing }) {
  if (!ac || ac.state !== 'running') return; const t = ac.currentTime, l = ac.listener, fx_ = -Math.sin(yaw), fz = -Math.cos(yaw);
  if (l.positionX) { l.positionX.value = x; l.positionY.value = 1.6; l.positionZ.value = z; l.forwardX.value = fx_; l.forwardY.value = 0; l.forwardZ.value = fz; } else { l.setPosition(x, 1.6, z); l.setOrientation(fx_, 0, fz, 0, 1, 0); }
  if (zPan.positionX) { zPan.positionX.value = zx; zPan.positionY.value = 1.9; zPan.positionZ.value = zz; } else zPan.setPosition(zx, 1.9, zz);
  danger.gain.setTargetAtTime(awake && playing ? .035 + fear * .2 : 0, t, .4);
  if (!playing) return;
  if (awake && t > breathAt) { breathAt = t + 2.7 - fear * 1.2; puff({ type: 'bandpass', f0: 520, f1: 260, q: 2.2, vol: .8, attack: .55, len: 1.3, to: zGain }); tone({ type: 'sawtooth', f0: 58, f1: 41, vol: .35, attack: .3, len: 1.2, to: zGain }); puff({ f0: 200, f1: 60, vol: .9, len: .2, delay: 1.3, to: zGain }); }
  if (awake && fear > .12 && t > beatAt) { beatAt = t + 1.05 - fear * .55; [0, .17].forEach((d, i) => tone({ f0: 64, f1: 38, vol: clamp(fear * .9, .1, .65) * (i ? .7 : 1), len: .16, delay: d })); }
  if (t > whisperAt) { if (whisperAt) { const p = Math.random() * 2 - 1; for (let i = 0; i < 5; i++) puff({ type: 'bandpass', f0: 1500 + Math.random() * 2200, q: 5, vol: awake ? .06 : .025, attack: .05, len: .16 + Math.random() * .14, delay: i * .19, pan: p }); } whisperAt = t + 11 + Math.random() * 16; }
}
const api = { start, frame, toggle() { on = !on; if (ac) master.gain.setTargetAtTime(on ? .8 : 0, ac.currentTime, .05); return on; } };
for (const k in fx) api[k] = (...a) => { if (ac && ac.state === 'running' && on) fx[k](...a); };
window.SOUND = api;
})();
