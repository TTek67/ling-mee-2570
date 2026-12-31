// The couple's own photos. They sit in a public repo, so they are locked files (see tools/seal.mjs); the key arrives in the
// link (#m=...) and is handed to the partner over the encrypted room, never to a server.
import { paint } from './stage.js?v=3';
const COUNT = 16, CLIP = 16, POSTER = 17, SLOT = 'lm70.m';
let raw = null, key = null, cache = new Map();
try { raw = localStorage.getItem(SLOT); } catch {}
export const memoryKey = () => raw;
export function setMemoryKey(k) { if (!k || k === raw || !/^[\w-]{22}$/.test(k)) return false; raw = k; key = null; cache = new Map(); try { localStorage.setItem(SLOT, k); } catch {} return true; }
async function open(i, type) {
  if (!raw) return null; if (cache.has(i)) return cache.get(i);
  const job = (async () => {
    key ??= crypto.subtle.importKey('raw', Uint8Array.from(atob(raw.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
    const r = await fetch(`assets/m/${String(i).padStart(2, '0')}.bin`); if (!r.ok) throw new Error('photo ' + i); const b = await r.arrayBuffer();
    return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await key, b.slice(12))], { type });
  })(); cache.set(i, job); job.catch(() => cache.delete(i)); return job;
}
async function image(i) { const b = await open(i, 'image/webp'); if (!b) return null; const u = URL.createObjectURL(b), g = new Image(); g.src = u; try { await g.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); } return g; }
const CROP = { 10: [22, 29, 472, 724] }; // this one already has its own instant-film border
export async function print(i, max = 1000) { // a photo print: paper border, a soft edge, two bits of tape
  const g = await image(i); if (!g) return null; const [sx, sy, sw, sh] = CROP[i] || [0, 0, g.naturalWidth, g.naturalHeight], k = Math.min(1, max / Math.max(sw, sh)), w = Math.round(sw * k), hh = Math.round(sh * k), b = Math.round(Math.min(w, hh) * .055), f = CROP[i] ? b : Math.round(b * 1.9);
  return paint(w + b * 2 + 8, hh + b + f + 8, x => { x.shadowColor = 'rgba(20,16,40,.5)'; x.shadowBlur = 5; x.shadowOffsetY = 2; x.fillStyle = '#fffaf0'; x.fillRect(4, 3, w + b * 2, hh + b + f); x.shadowColor = 'transparent'; x.drawImage(g, sx, sy, sw, sh, 4 + b, 3 + b, w, hh); x.strokeStyle = 'rgba(70,45,30,.22)'; x.lineWidth = 2; x.strokeRect(4 + b, 3 + b, w, hh); });
}
export const prints = COUNT;
export async function clip() { const b = await open(CLIP, 'video/mp4'); if (!b) return null; const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.src = URL.createObjectURL(b); return v; }
export const poster = () => image(POSTER);
