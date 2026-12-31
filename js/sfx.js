let ac, master, on = localStorage.getItem('lm70.mute') !== '1';
export const soundOn = () => on;
export function unlock() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); master = ac.createGain(); master.gain.value = on ? .5 : 0; master.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); }
export function toggle() { on = !on; localStorage.setItem('lm70.mute', on ? '0' : '1'); unlock(); if (master) master.gain.value = on ? .5 : 0; return on; }
function tone(f, t = 0, d = .15, type = 'triangle', v = .3, f2) { if (!ac || !on) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t; o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .012); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(master); o.start(s); o.stop(s + d + .02); }
function noise(t, d, freq, v, q = .7) { if (!ac || !on) return; const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), c = b.getChannelData(0); for (let i = 0; i < n; i++) c[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = v; s.connect(f).connect(g).connect(master); s.start(ac.currentTime + t); }
export const sfx = {
  pop: () => tone(520, 0, .1, 'triangle', .25, 780), step: () => noise(0, .05, 900, .12), jump: () => tone(300, 0, .18, 'triangle', .22, 620), tick: () => tone(880, 0, .07, 'square', .08),
  good: () => [660, 880, 1175].forEach((f, i) => tone(f, i * .07, .16, 'triangle', .22)), bad: () => tone(220, 0, .22, 'sawtooth', .12, 120), sizzle: () => noise(0, .45, 5200, .16, .4), munch: () => [0, .09].forEach(t => noise(t, .06, 1400, .3)),
  honk: () => { tone(392, 0, .22, 'square', .11); tone(494, 0, .22, 'square', .1); }, chime: () => [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .11, .4, 'sine', .2)), shutter: () => { noise(0, .05, 3000, .4); noise(.09, .06, 2000, .3); },
  heart: () => [659, 831].forEach((f, i) => tone(f, i * .1, .22, 'sine', .22)), whoosh: () => tone(300, 0, .8, 'sine', .07, 1300), boom: () => { noise(0, .9, 160, .9, .5); noise(.05, .8, 2600, .14, .5); },
  bell: () => [523, 659, 784, 1047].forEach(f => tone(f, 0, 1.8, 'sine', .16)),
};
