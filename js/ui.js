import { NAME, POSE } from './world.js?v=3';
export const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); } e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
export function doll(role, pose = 'idle', cls = '') { const e = h('div', { class: `doll ${cls}`, role: 'img', 'aria-label': NAME[role] }); e.style.backgroundImage = `url(assets/${role}.webp)`; e.pose = p => { const n = POSE[p] ?? 0; e.style.backgroundPosition = `${(n % 5) * 25}% ${Math.floor(n / 5) * 100}%`; }; e.pose(pose); return e; }
export const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
export const shuffle = (list, r) => list.map(q => [r(), q]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
export const other = r => r === 'monkey' ? 'bear' : 'monkey';
export const MON = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
export const tap = f => ({ onpointerdown: e => { e.preventDefault(); f(); }, onkeydown: e => { if ((e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); e.stopPropagation(); f(); } } });
