// Two people painting one plaster figure. Every brush movement is a small numbered "op"; each side keeps
// both people's ops, tells the other how many it has, and re-sends whatever is missing. The picture is
// always drawn in timestamp order, so both screens end up with the same figure whatever the network did.
import { now, thaiParts } from './clock.js?v=4';
import { sfx } from './sfx.js?v=4';
import { img, NAME, COLOR } from './world.js?v=4';
import { h, MON } from './ui.js?v=4';

const U = 720, K = 1.25, S = U * K, ROLES = ['monkey', 'bear'], BRUSH = 0, FILL = 1, UNDO = 2, GLIT = 3;
const FIG = ['ลิงกับหมี', 'ช้างน้อย', 'แมวกวัก'], SIZE = [13, 28, 54];
const INKS = ['#e8483f', '#ff8a3c', '#ffc12e', '#fff07a', '#8ccb4e', '#1f9d6b', '#6fd8cb', '#4aa3e0', '#2b55a3', '#8a5cc0', '#ff7fb0', '#ffc6d8', '#ffdcb8', '#d09a62', '#7a4a28', '#40363a'];
const INK_NAME = ['แดง', 'ส้ม', 'เหลือง', 'เหลืองอ่อน', 'เขียวอ่อน', 'เขียว', 'มินต์', 'ฟ้า', 'น้ำเงิน', 'ม่วง', 'ชมพู', 'ชมพูอ่อน', 'เนื้อ', 'น้ำตาลอ่อน', 'น้ำตาล', 'เทาดำ'];
const canvas = (w, hh) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; return c; };

const cut = []; // per figure: which part each pixel belongs to, and a white cut-out of every part
function parts(f) {
  if (cut[f]) return cut[f]; const c = canvas(U, U), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img[`fig${f}m`], 0, 0, U, U); const d = x.getImageData(0, 0, U, U).data, id = new Uint8Array(U * U), box = [];
  for (let i = 0; i < id.length; i++) { const p = id[i] = Math.round(d[i * 4] / 8); if (!p) continue; const X = i % U, Y = i / U | 0, b = box[p] ||= [X, Y, X, Y]; if (X < b[0]) b[0] = X; if (X > b[2]) b[2] = X; if (Y > b[3]) b[3] = Y; }
  const list = []; box.forEach((b, p) => { const w = b[2] - b[0] + 3, hh = b[3] - b[1] + 3, m = canvas(w, hh), mx = m.getContext('2d'), im = mx.createImageData(w, hh); for (let y = b[1]; y <= b[3]; y++) for (let X = b[0]; X <= b[2]; X++) if (id[y * U + X] === p) { const o = ((y - b[1] + 1) * w + X - b[0] + 1) * 4; im.data[o] = im.data[o + 1] = im.data[o + 2] = im.data[o + 3] = 255; } mx.putImageData(im, 0, 0); list[p] = { x: b[0] - 1, y: b[1] - 1, w, h: hh, m }; });
  return cut[f] = { id, list };
}

class Board {
  constructor(k, fig, v, b) { Object.assign(this, { k, fig, v, b, ops: { monkey: [], bear: [] }, at: { monkey: [], bear: [] }, early: { monkey: new Map(), bear: new Map() }, gone: new Set(), top: 0, dirty: new Set(), layers: [], logs: [], fresh: true }); }
  get count() { return ROLES.map(r => this.ops[r].length); }
  open() { if (this.ready || !img[`fig${this.fig}m`]) return this.ready; this.P = parts(this.fig); this.P.list.forEach((p, i) => { const c = canvas(Math.ceil(p.w * K), Math.ceil(p.h * K)), x = c.getContext('2d'); x.drawImage(p.m, 0, 0, p.w * K, p.h * K); x.globalCompositeOperation = 'source-atop'; x.lineCap = x.lineJoin = 'round'; this.layers[i] = { c, x, p }; }); this.logs.forEach((_, i) => this.dirty.add(i)); return this.ready = true; }
  add(role, i, op) { const L = this.ops[role]; if (i < L.length) return; this.early[role].set(i, op); while (this.early[role].has(L.length)) { const o = this.early[role].get(L.length); this.early[role].delete(L.length); L.push(o); this.at[role].push(performance.now()); this.apply(role, L.length - 1, o); } }
  apply(role, i, op) {
    this.top = Math.max(this.top, op[0]); this.fresh = true; const part = op[5]; if (op[2] === UNDO) { this.gone.add(role + op[1]); this.dirty.add(part); return; }
    const log = this.logs[part] ||= [], e = { role, i, op }, after = (a, b) => a.op[0] - b.op[0] || (a.role < b.role ? -1 : a.role > b.role ? 1 : a.i - b.i); let n = log.length; while (n && after(log[n - 1], e) > 0) n--;
    if (n === log.length) { log.push(e); if (this.ready && !this.dirty.has(part)) this.ink(part, op); } else { log.splice(n, 0, e); this.dirty.add(part); }
  }
  ink(part, [, , tool, col, size, , pts]) {
    const l = this.layers[part]; if (!l) return; const { x, p } = l, c = col < 0 ? '#fff' : INKS[col]; x.setTransform(K, 0, 0, K, -p.x * K, -p.y * K); x.fillStyle = x.strokeStyle = c;
    if (tool === FILL) { x.fillRect(p.x, p.y, p.w, p.h); return; }
    if (pts.length === 2) { x.beginPath(); x.arc(pts[0], pts[1], size / 2, 0, 7); x.fill(); } else { x.lineWidth = size; x.beginPath(); x.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]); x.stroke(); }
    if (tool === GLIT) for (let i = 0; i < pts.length; i += 2) for (let j = 0; j < 5; j++) { const s = Math.sin(pts[i] * 12.9 + pts[i + 1] * 78.2 + j * 37.7) * 43758.5, a = (s - Math.floor(s)) * 6.283, q = Math.sin(s) * 9301.7, r = Math.sqrt(q - Math.floor(q)) * size * .46, X = pts[i] + Math.cos(a) * r, Y = pts[i + 1] + Math.sin(a) * r, z = 1.6 + (j % 3) * 1.1; x.fillStyle = j % 4 === 3 ? 'rgba(60,40,60,.35)' : 'rgba(255,255,255,.95)'; x.beginPath(); x.moveTo(X, Y - z * 1.7); x.lineTo(X + z * .6, Y); x.lineTo(X, Y + z * 1.7); x.lineTo(X - z * .6, Y); x.fill(); }
  }
  settle() { if (!this.dirty.size || !this.ready) return; for (const i of this.dirty) { const l = this.layers[i]; if (!l) continue; l.x.setTransform(1, 0, 0, 1, 0, 0); l.x.fillStyle = '#fff'; l.x.fillRect(0, 0, l.c.width, l.c.height); const log = (this.logs[i] || []).filter(e => !this.gone.has(e.role + e.op[1])); let from = log.length; while (from > 0 && log[from - 1].op[2] !== FILL) from--; log.slice(Math.max(0, from - 1)).forEach(e => this.ink(i, e.op)); } this.dirty.clear(); this.fresh = true; }
  part(x, y) { const { id } = this.P, at = (X, Y) => X >= 0 && Y >= 0 && X < U && Y < U ? id[(Y | 0) * U + (X | 0)] : 0; let p = at(x, y); for (let r = 4; !p && r <= 16; r += 4) for (let a = 0; a < 8 && !p; a++) p = at(x + Math.cos(a * .785) * r, y + Math.sin(a * .785) * r); return p; }
  draw(x) { x.drawImage(img['fig' + this.fig], 0, 0, S, S); x.globalCompositeOperation = 'multiply'; for (const l of this.layers) if (l) x.drawImage(l.c, l.p.x * K, l.p.y * K); x.globalCompositeOperation = 'source-over'; x.drawImage(img[`fig${this.fig}l`], 0, 0, S, S); }
}

export const paint = {
  live: true, how: '', again: 'กลับไประบายต่อ',
  init: () => ({}),
  board(fig, v) { this.use(new Board(Math.random().toString(36).slice(2, 10), fig, v, Math.round(now()))); },
  use(b) { this.bd = b; this.cur = null; this.st = null; this.sent = {}; },
  mount(c) {
    this.col ??= 0; this.tool ??= BRUSH; this.size ??= 1; if (!this.bd) this.board(0, 1); this.meet(c); this.ackT = 0; this.sure = 0;
    this.cv = h('canvas', { width: S, height: S, class: 'clay', 'aria-label': 'ตุ๊กตาปูนปั้น ลากนิ้วหรือเมาส์เพื่อระบายสี' }); this.x = this.cv.getContext('2d'); this.note = h('p', { class: 'say' });
    this.cs = INKS.map((s, i) => h('button', { class: 'ink', style: `background:${s}`, 'aria-label': 'สี' + INK_NAME[i], onclick: () => { this.col = i; if (this.tool < 0) this.tool = BRUSH; sfx.tick(); this.look(); } }));
    this.ts = [[BRUSH, 'พู่กัน'], [GLIT, 'กากเพชร'], [FILL, 'เททั้งชิ้น'], [-1, 'ยางลบ']].map(([t, n]) => { const b = h('button', { class: 'btn pick', onclick: () => { this.tool = t; sfx.tick(); this.look(); } }, n); b.t = t; return b; });
    this.ss = SIZE.map((s, i) => h('button', { class: 'dot', 'aria-label': ['หัวเล็ก', 'หัวกลาง', 'หัวใหญ่'][i], onclick: () => { this.size = i; sfx.tick(); this.look(); } }, h('i', { style: `width:${8 + i * 9}px;height:${8 + i * 9}px` })));
    this.fs = FIG.map((n, i) => h('button', { class: 'fig', 'aria-label': 'ตัวใหม่: ' + n, onclick: () => this.swap(c, i) }, h('img', { src: `assets/fig${i}.webp`, alt: '' })));
    c.el.append(h('div', { class: 'atelier' }, this.cv, h('div', { class: 'kit' }, h('div', { class: 'inks' }, this.cs), h('div', { class: 'picks tools' }, this.ts), h('div', { class: 'picks tools' }, this.ss, h('button', { class: 'btn pick', onclick: () => this.undo(c) }, 'ย้อน')), h('div', { class: 'picks figs' }, h('span', {}, 'ขึ้นตัวใหม่'), this.fs), h('button', { class: 'btn hot', onclick: () => { this.lift(c); c.finish(); } }, 'เสร็จแล้ว ถ่ายรูปผลงาน'))), this.note);
    this.cv.addEventListener('pointerdown', e => this.press(c, e)); this.cv.addEventListener('pointermove', e => this.drag(c, e)); for (const n of ['pointerup', 'pointercancel']) this.cv.addEventListener(n, e => { if (this.st?.id === e.pointerId) this.lift(c); });
    this.look(); this.bd.fresh = true; this.tell(c);
  },
  look() { this.cs.forEach((e, i) => e.setAttribute('aria-pressed', String(i === this.col && this.tool >= 0))); this.ts.forEach(e => e.classList.toggle('mine', e.t === this.tool)); this.ss.forEach((e, i) => e.setAttribute('aria-pressed', String(i === this.size))); this.fs.forEach((e, i) => e.setAttribute('aria-pressed', String(i === this.bd.fig))); },
  tell(c) { const b = this.bd; this.ackT = performance.now(); c.set({ k: b.k, fig: b.fig, v: b.v, b: b.b, h: b.count }); },
  meet(c) { // same figure on both tables: the newer choice wins, and on a tie the one that was opened first
    const p = c.p, b = this.bd; if (!p.k || p.k === b.k) return false; if (p.v > b.v || p.v === b.v && (p.b < b.b || p.b === b.b && p.k < b.k)) { this.use(new Board(p.k, p.fig, p.v, p.b)); return true; } return false;
  },
  behind(c) { return c.p.k === this.bd.k && c.p.h[ROLES.indexOf(c.role)] > this.bd.ops[c.role].length; }, // after a reload my own strokes come back from the other side first
  swap(c, i) { const b = this.bd, used = b.count.some(Boolean); if (used && !(this.sure === i + 1 && performance.now() - this.sureT < 4000)) { this.sure = i + 1; this.sureT = performance.now(); this.note.textContent = 'ตัวนี้จะหายไปทั้งสองจอ แตะอีกทีเพื่อขึ้นตัวใหม่'; sfx.tick(); return; } this.sure = 0; this.board(i, b.v + 1); sfx.good(); this.look(); this.tell(c); },
  put(c, op) { const b = this.bd, i = b.ops[c.role].length; op[0] = b.top = Math.max(Math.round(now()), b.top + 1); b.add(c.role, i, op); c.send({ k: b.k, r: c.role, i, o: [op] }); },
  stroke(c) { return this.bd.ops[c.role].reduce((m, o) => Math.max(m, o[1]), 0) + 1; },
  at(e) { const r = this.cv.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * U), Math.round((e.clientY - r.top) / r.height * U)]; },
  press(c, e) {
    e.preventDefault(); if (this.st || !this.bd.ready || this.behind(c)) return; const [x, y] = this.at(e), part = this.bd.part(x, y); if (!part) return; const n = this.stroke(c);
    if (this.tool === FILL) { this.put(c, [0, n, FILL, this.col, 0, part, []]); sfx.pop(); return; }
    try { this.cv.setPointerCapture(e.pointerId); } catch {} this.st = { id: e.pointerId, n, part, tool: this.tool === GLIT ? GLIT : BRUSH, col: this.tool < 0 ? -1 : this.col, size: SIZE[this.size], pts: [x, y], t: performance.now() }; this.flush(c); sfx.brush();
  },
  drag(c, e) {
    const s = this.st; if (!s || s.id !== e.pointerId) return; const list = e.getCoalescedEvents?.() || []; const L = s.pts;
    for (const q of list.length ? list : [e]) { const [x, y] = this.at(q), n = L.length; if (Math.hypot(x - L[n - 2], y - L[n - 1]) < 3) continue; L.push(x, y); this.bd.ink(s.part, [0, 0, BRUSH, s.col, s.size, 0, [L[n - 2], L[n - 1], x, y]]); this.bd.fresh = true; }
    if (performance.now() - s.t > 60) this.flush(c);
  },
  flush(c) { const s = this.st; if (!s || s.done && s.pts.length < 4) return; s.t = performance.now(); s.done = true; this.put(c, [0, s.n, s.tool, s.col, s.size, s.part, s.pts]); s.pts = s.pts.slice(-2); },
  lift(c) { if (!this.st) return; this.flush(c); this.bd.dirty.add(this.st.part); this.st = null; }, // redraw once from the ops: the live preview inks edges twice
  undo(c) { if (this.behind(c)) return; this.lift(c); const b = this.bd, L = b.ops[c.role]; for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; if (o[2] !== UNDO && !b.gone.has(c.role + o[1])) { this.put(c, [0, o[1], UNDO, 0, 0, o[5], []]); sfx.tick(); return; } } },
  recv(m) { const b = this.bd; if (!b || m.k !== b.k || !ROLES.includes(m.r)) return; m.o.forEach((o, j) => b.add(m.r, m.i + j, o)); const o = m.o.at(-1), n = o[6].length; if (m.r === this.peer && n) this.cur = { x: o[6][n - 2], y: o[6][n - 1], t: performance.now() }; },
  resend(c) { // whatever the other side has not confirmed for a while goes out again
    const p = c.p, b = this.bd, t = performance.now(); if (p.k !== b.k) return;
    ROLES.forEach((r, j) => { const f = p.h[j], L = b.ops[r]; if (f >= L.length || t - b.at[r][f] < 1500) return; const s = this.sent[r] || { t: -1e9, f: -1 }; if (t - s.t < (f === s.f ? 1500 : 120)) return; let e = f, z = 0; while (e < L.length && z < 9000) z += 40 + L[e++][6].length * 4; this.sent[r] = { t, f }; c.send({ k: b.k, r, i: f, o: L.slice(f, e) }); });
  },
  tick(c) {
    this.peer = c.other; if (this.meet(c)) { this.look(); this.tell(c); sfx.pop(); } const b = this.bd, t = performance.now(); if (!b.open()) { this.note.textContent = 'กำลังยกตุ๊กตามาวาง'; return; }
    if (this.st && t - this.st.t > 60) this.flush(c); if (c.d.h?.join() !== b.count.join() && t - this.ackT > 350) this.tell(c); this.resend(c);
    if (b.dirty.size && t - (this.fixT || 0) > 160) { this.fixT = t; b.settle(); }
    if (!(this.sure && t - this.sureT < 4000)) this.note.textContent = this.behind(c) ? 'กำลังตามภาพที่ระบายไว้' : c.here ? `${NAME[c.other]}ระบายอยู่ด้วยกัน` : c.peerOn ? `ชวน${NAME[c.other]}แล้ว ระบายรอไปก่อนได้` : `${NAME[c.other]}ยังไม่มา ระบายรอไปก่อนได้`;
    const live = this.cur && t - this.cur.t < 1400; if (!b.fresh && !live && !this.had) return; b.fresh = false; this.had = live; const x = this.x; x.clearRect(0, 0, S, S); b.draw(x);
    if (live) { const X = this.cur.x * K, Y = this.cur.y * K; x.globalAlpha = Math.min(1, (1400 - (t - this.cur.t)) / 300); x.fillStyle = COLOR[c.other]; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 16, Y - 22); x.lineTo(X + 92, Y - 22); x.lineTo(X + 92, Y - 66); x.lineTo(X + 6, Y - 66); x.lineTo(X + 6, Y - 18); x.fill(); x.fillStyle = '#fff'; x.font = "700 30px Mali, 'Sukhumvit Set', sans-serif"; x.textAlign = 'center'; x.fillText(NAME[c.other], X + 49, Y - 34); x.globalAlpha = 1; }
  },
  idle(c) { const b = this.bd; this.peer = c.other; if (this.meet(c)) this.tell(c); if (c.d.h?.join() !== b.count.join() && performance.now() - this.ackT > 350) this.tell(c); this.resend(c); }, // finished here, but the other side may still be painting
  result(c, el) {
    const b = this.bd; if (!b.open()) return ['ยังไม่ได้ระบาย', 'ตุ๊กตายังมาไม่ถึงโต๊ะ', '']; b.settle(); const cv = canvas(1080, 1200), x = cv.getContext('2d'); x.fillStyle = '#fff7e4'; x.fillRect(0, 0, 1080, 1200); const g = x.createRadialGradient(540, 430, 60, 540, 480, 640); g.addColorStop(0, '#cfe9e4'); g.addColorStop(1, '#86bfb6'); x.fillStyle = g; x.fillRect(45, 45, 990, 960); x.save(); x.translate(90, 70); b.draw(x); x.restore();
    x.textAlign = 'center'; x.fillStyle = '#c9372f'; x.font = "700 62px Mali, 'Sukhumvit Set', sans-serif"; x.fillText('ผลงานของลิงกับหมี', 540, 1090); const d = thaiParts(); x.fillStyle = '#5a3a22'; x.font = "700 34px Mali, 'Sukhumvit Set', sans-serif"; x.fillText(`กรุงเทพฯ ${d.day} ${MON[d.mon]} ${d.year}`, 540, 1150);
    const url = cv.toDataURL('image/png'); el.append(h('img', { src: url, class: 'strip', alt: 'ตุ๊กตาที่ระบายสีด้วยกัน' }), h('a', { class: 'btn', href: url, download: 'ling-mee-paint.png' }, 'เซฟรูป')); return null;
  },
};
