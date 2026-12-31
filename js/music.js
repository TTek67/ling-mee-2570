// Plays a scene's music in step with a shared clock (seconds), so both screens hear the same bar.
import { audio, unlock } from './sfx.js?v=5';
const store = new Map();
const get = name => { if (!store.has(name)) { const p = fetch(`assets/${name}.mp3`).then(r => { if (!r.ok) throw new Error('music'); return r.arrayBuffer(); }); store.set(name, p); p.catch(() => store.delete(name)); } return store.get(name); };
export const warm = name => { get(name).catch(() => {}); };
export function play(name, clock, vol = .95) {
  let src = null, gain = null, dead = false; unlock();
  get(name).then(b => { const { ac } = audio(); if (!ac || dead) return; return ac.decodeAudioData(b.slice(0)); }).then(buf => {
    const { ac, master } = audio(); if (!buf || dead) return; gain = ac.createGain(); gain.gain.value = 0; gain.connect(master); const start = () => { if (dead) return; const t = clock(); if (t >= buf.duration) return; src = ac.createBufferSource(); src.buffer = buf; src.connect(gain); src.start(ac.currentTime + Math.max(0, -t), Math.max(0, t)); gain.gain.setValueAtTime(0, ac.currentTime); gain.gain.linearRampToValueAtTime(vol, ac.currentTime + .6); };
    if (ac.state === 'running') start(); else { const go = () => { if (ac.state === 'running') { ac.removeEventListener('statechange', go); start(); } }; ac.addEventListener('statechange', go); }
  }).catch(() => {});
  return () => { dead = true; const { ac } = audio(); if (src && ac) { gain.gain.cancelScheduledValues(ac.currentTime); gain.gain.setValueAtTime(gain.gain.value, ac.currentTime); gain.gain.linearRampToValueAtTime(0, ac.currentTime + .7); src.stop(ac.currentTime + .8); } };
}
