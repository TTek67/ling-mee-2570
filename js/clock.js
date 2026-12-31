// One clock for both players: device clocks drift, so we line up with the web server's time.
export const TARGET = Date.UTC(2026, 11, 31, 17, 0, 0); // 1 Jan 2027 00:00 in Bangkok (UTC+7)
const TH = 7 * 3600e3;
let offset = 0;
export const now = () => Date.now() + offset;

// ?at=23:59:30 rehearses a moment tonight without touching the real clock
let shift = 0;
const at = new URLSearchParams(location.search).get('at');
export const rehearsal = /^\d{1,2}:\d{2}(:\d{2})?$/.test(at || '');
if (rehearsal) { const [h, m, s = 0] = at.split(':').map(Number); shift = Date.UTC(2026, 11, 31, h, m, s) - TH - Date.now(); }
export const thai = () => now() + shift;

export function thaiParts() {
  const d = new Date(thai() + TH);
  return { h: d.getUTCHours(), m: d.getUTCMinutes(), s: d.getUTCSeconds(), day: d.getUTCDate(), mon: d.getUTCMonth(), year: d.getUTCFullYear() + 543, min: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 };
}
export const pad = n => String(n).padStart(2, '0');

export async function syncClock() {
  let lo = -Infinity, hi = Infinity;
  for (let i = 0; i < 6; i++) {
    try {
      const a = Date.now(), r = await fetch(`./?t=${a}-${i}`, { method: 'HEAD', cache: 'no-store' }), b = Date.now(), d = Date.parse(r.headers.get('date'));
      if (!d) return;
      lo = Math.max(lo, d - b); hi = Math.min(hi, d + 1000 - a); // the header only carries whole seconds
    } catch { return; }
    await new Promise(r => setTimeout(r, 170));
  }
  if (lo < hi && (lo > 0 || hi < 0)) offset = Math.round((lo + hi) / 2);
}
