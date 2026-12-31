// The couple's own photos. They sit in a public repo, so they are locked files (see tools/seal.mjs); the key arrives in the
// link (#m=...) and is handed to the partner over the encrypted room, never to a server.
import { paint } from './stage.js?v=8';
const COUNT = 16, CLIP = 16, POSTER = 17, SLOT = 'lm70.m';
let raw = null, key = null, cache = new Map();
try { raw = localStorage.getItem(SLOT); } catch {}
export const memoryKey = () => raw;
export function setMemoryKey(k) { if (!k || k === raw || !/^[\w-]{22}$/.test(k)) return false; raw = k; key = null; cache = new Map(); try { localStorage.setItem(SLOT, k); } catch {} return true; }
export async function tryKey(text) { // the unlock link, or the key alone; kept only if it really opens a photo
  const k = /[#&]m=([\w-]{22})(?![\w-])/.exec(text)?.[1] || /^\s*([\w-]{22})\s*$/.exec(text)?.[1]; if (!k) return 'bad'; const r = await fetch('assets/m/00.bin').catch(() => null); if (!r?.ok) return 'net'; const b = await r.arrayBuffer();
  try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await crypto.subtle.importKey('raw', Uint8Array.from(atob(k.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']), b.slice(12)); } catch { return 'bad'; }
  setMemoryKey(k); return 'ok';
}
async function open(i, type) {
  if (!raw) return null; if (cache.has(i)) return cache.get(i);
  const job = (async () => {
    key ??= crypto.subtle.importKey('raw', Uint8Array.from(atob(raw.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
    const r = await fetch(`assets/m/${String(i).padStart(2, '0')}.bin`); if (!r.ok) throw new Error('photo ' + i); const b = await r.arrayBuffer();
    return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await key, b.slice(12))], { type });
  })(); cache.set(i, job); job.catch(() => cache.delete(i)); return job;
}
async function image(i) { const b = await open(i, 'image/webp'); if (!b) return null; const u = URL.createObjectURL(b), g = new Image(); g.src = u; try { await g.decode(); } finally { setTimeout(() => URL.revokeObjectURL(u), 4000); } return g; }
const CROP = { 10: [64, 95, 382, 516] }; // only the picture, without the instant-film border it came with
/* ---------- a frame of cut paper: a scalloped sheet, a second sheet on top, a gold line, and flowers in two corners ---------- */
const PAL = [['#b22f3e', '#e2604f', '#f9cf7c', '#2f8a72', '#ffb9a6', '#fff0c8'], ['#17695f', '#3da18f', '#f9d88c', '#9fd3a4', '#ff9187', '#ffe7a8'], ['#35367f', '#6b69c0', '#ffcf9c', '#46a79c', '#ffb3d1', '#ffe9a6'], ['#bf5b1c', '#eda040', '#ffe9a4', '#2f8a72', '#e8546b', '#fff0c8'], ['#8d2f6c', '#d168a3', '#ffdc92', '#46a79c', '#ffcfe1', '#ffd35e'], ['#235891', '#5a9dd0', '#ffe39e', '#3da18f', '#ffa08c', '#fff0c8']];
let grainP; const grain = () => grainP ??= (async () => { const g = new Image(); g.src = 'assets/paper.webp'; await g.decode(); return g; })().catch(() => null);
function scallop(x, l, t, r, b, s, dip) { // a rectangle whose edge is a row of small round bumps
  const nx = Math.max(3, Math.round((r - l) / s)), ny = Math.max(3, Math.round((b - t) / s)), sx = (r - l) / nx, sy = (b - t) / ny; x.beginPath(); x.moveTo(l, t);
  for (let i = 0; i < nx; i++) x.quadraticCurveTo(l + sx * (i + .5), t - dip * 2, l + sx * (i + 1), t); for (let i = 0; i < ny; i++) x.quadraticCurveTo(r + dip * 2, t + sy * (i + .5), r, t + sy * (i + 1));
  for (let i = 0; i < nx; i++) x.quadraticCurveTo(r - sx * (i + .5), b + dip * 2, r - sx * (i + 1), b); for (let i = 0; i < ny; i++) x.quadraticCurveTo(l - dip * 2, b - sy * (i + .5), l, b - sy * (i + 1)); x.closePath(); return [nx, ny, sx, sy];
}
const lift = (x, k, a = .5) => { x.shadowColor = `rgba(18,10,34,${a})`; x.shadowBlur = k; x.shadowOffsetY = k * .55; }, flat = x => { x.shadowColor = 'transparent'; x.shadowBlur = 0; x.shadowOffsetY = 0; };
function leaf(x, len, w, col, a) { x.save(); x.rotate(a); lift(x, w * .5); x.fillStyle = col; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .45, -w, len, 0); x.quadraticCurveTo(len * .45, w, 0, 0); x.fill(); flat(x); x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .45, -w, len, 0); x.closePath(); x.fill(); x.restore(); }
function bloom(x, r, col, heart, a, n = 6) { x.save(); x.rotate(a); for (const [k, tint, turn] of [[1, 'rgba(120,20,60,.2)', 0], [.66, 'rgba(255,255,255,.3)', Math.PI / n]]) for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * Math.PI * 2 + turn); lift(x, r * .2, .38); const p = () => { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(r * .3 * k, -r * .55 * k, r * .85 * k, -r * .5 * k, r * k, -r * .06 * k); x.lineTo(r * .92 * k, 0); x.lineTo(r * k, r * .06 * k); x.bezierCurveTo(r * .85 * k, r * .5 * k, r * .3 * k, r * .55 * k, 0, 0); }; x.fillStyle = col; p(); x.fill(); flat(x); x.fillStyle = tint; p(); x.fill(); x.restore(); } lift(x, r * .14); x.fillStyle = heart; x.beginPath(); x.arc(0, 0, r * .2, 0, 7); x.fill(); flat(x); x.restore(); }
function corner(x, k, c, sx, sy, s) { x.save(); x.scale(sx, sy); leaf(x, k * 2.9, k * .68, c[3], .08); leaf(x, k * 2.6, k * .62, c[3], 1.48); leaf(x, k * 1.5, k * .5, c[2], .44); leaf(x, k * 1.4, k * .46, c[2], 1.1); x.translate(k * .16, k * .16); bloom(x, k, c[4], c[5], s); x.save(); x.translate(k * 1.42, -k * .06); bloom(x, k * .5, c[2], c[0], s + 1, 5); x.restore(); x.translate(-k * .06, k * 1.36); bloom(x, k * .42, c[2], c[0], s + 2, 5); x.restore(); }
export async function print(i, max = 1000) { // a photo in its paper frame
  const [g, tex] = await Promise.all([image(i), grain()]); if (!g) return null; const [sx, sy, sw, sh] = CROP[i] || [0, 0, g.naturalWidth, g.naturalHeight], k = Math.min(1, max / Math.max(sw, sh)), w = Math.round(sw * k), hh = Math.round(sh * k), u = Math.min(w, hh), b = Math.round(u * .095), m = Math.round(u * .055), o = b + m, c = PAL[i % PAL.length], W = w + o * 2, H = hh + o * 2;
  return paint(W, H, x => {
    lift(x, m * .5, .55); x.fillStyle = c[0]; const [nx, ny, ax, ay] = scallop(x, m, m, W - m, H - m, b * .62, b * .15); x.fill(); flat(x);
    x.fillStyle = c[2]; const r = b * .075, e = m + b * .16; for (let j = 0; j < nx; j++) for (const y of [e, H - e]) { x.beginPath(); x.arc(m + ax * (j + .5), y, r, 0, 7); x.fill(); } for (let j = 0; j < ny; j++) for (const X of [e, W - e]) { x.beginPath(); x.arc(X, m + ay * (j + .5), r, 0, 7); x.fill(); }
    lift(x, b * .22, .5); x.fillStyle = c[1]; const q = m + b * .42; scallop(x, q, q, W - q, H - q, b * .34, b * .045); x.fill();
    lift(x, b * .14, .45); x.fillStyle = c[2]; const v = o - b * .13; x.fillRect(v, v, W - v * 2, H - v * 2); flat(x);
    if (tex) { x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .55; x.globalCompositeOperation = 'multiply'; const z = 512; const only = paint(W, H, y => { for (let a = 0; a < W; a += z) for (let d = 0; d < H; d += z) y.drawImage(tex, a, d, z, z); y.globalCompositeOperation = 'destination-in'; y.drawImage(x.canvas, 0, 0); }); x.drawImage(only, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; }
    x.drawImage(g, sx, sy, sw, sh, o, o, w, hh);
    x.save(); x.beginPath(); x.rect(o, o, w, hh); x.clip(); x.shadowColor = 'rgba(14,8,30,.62)'; x.shadowBlur = b * .34; x.shadowOffsetY = b * .1; x.fillStyle = c[2]; x.beginPath(); x.rect(o - b, o - b, w + b * 2, hh + b * 2); x.rect(o, o, w, hh); x.fill('evenodd'); x.restore(); // the photo sits a little behind the paper
    const f = b * .95; x.save(); x.translate(o - b * .3, o - b * .3); corner(x, f, c, 1, 1, i); x.restore(); x.save(); x.translate(W - o + b * .3, H - o + b * .3); corner(x, f, c, -1, -1, i + 2); x.restore();
  });
}
export const prints = COUNT;
export async function clip() { const b = await open(CLIP, 'video/mp4'); if (!b) return null; const v = document.createElement('video'); Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'auto' }); v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.src = URL.createObjectURL(b); return v; }
export const poster = () => image(POSTER);
