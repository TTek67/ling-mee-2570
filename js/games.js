// Mini-games. Each player only ever writes their own data (slice.g.d) and reads the partner's,
// so a dropped message or a slow connection can never leave the two screens disagreeing for long.
import { now, thaiParts } from './clock.js?v=5';
import { sfx } from './sfx.js?v=5';
import { img, drawChar, NAME, STATIONS } from './world.js?v=5';
import { h, doll, MON } from './ui.js?v=5';
import { quiz } from './quiz.js?v=5';
import { paint } from './paint.js?v=5';
import { trip } from './trip.js?v=5';

/* ---------- ลอยโคม ---------- */
const lantern = {
  live: true, how: 'เขียนคำอธิษฐานให้อีกฝ่าย เสร็จแล้วกดปุ่มค้างไว้พร้อมกัน โคมจะลอยขึ้นฟ้าทั้งคู่',
  init: () => ({ k: Math.random().toString(36).slice(2, 8), w: '', hold: 0, rel: 0 }),
  mount(c) {
    this.used ??= new Set(); this.since = 0; this.out = false;
    this.ta = h('textarea', { maxlength: 60, rows: 4, placeholder: 'ขอให้ปีหน้า...', 'aria-label': 'คำอธิษฐานของคุณ', oninput: () => c.set({ w: this.ta.value.trim() }) }); this.pt = h('p', {}); this.mine = h('div', { class: 'lamp' }, h('img', { src: 'assets/lantern.webp', alt: '' }), this.ta); this.yours = h('div', { class: 'lamp' }, h('img', { src: 'assets/lantern.webp', alt: '' }), this.pt);
    const down = e => { e.preventDefault(); if (!c.d.w) { this.note.textContent = 'เขียนอะไรสักหน่อยก่อนนะ'; this.ta.focus(); return; } c.set({ hold: 1 }); this.b.classList.add('on'); }, up = () => { if (c.d.hold) c.set({ hold: 0 }); this.b.classList.remove('on'); };
    this.b = h('button', { class: 'btn hot hold', onpointerdown: e => { try { this.b.setPointerCapture(e.pointerId); } catch {} down(e); }, onpointerup: up, onpointercancel: up, oncontextmenu: e => e.preventDefault(), onkeydown: e => { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) down(e); }, onkeyup: up, onblur: up }, h('i'), h('span', {}, 'กดค้างเพื่อปล่อยโคม')); this.note = h('p', { class: 'say' });
    c.el.append(h('div', { class: 'lamps' }, h('figure', {}, this.mine, h('figcaption', {}, `ของคุณ ถึง${NAME[c.other]}`)), h('figure', {}, this.yours, h('figcaption', {}, `ของ${NAME[c.other]} ถึงคุณ`))), this.b, this.note);
  },
  tick(c) {
    if (this.out) return; const p = c.p, fresh = p.k && !this.used.has(p.k), alone = !c.peerOn;
    this.pt.textContent = alone ? `${NAME[c.other]}ยังไม่ออนไลน์` : !c.here ? `รอ${NAME[c.other]}มาที่โคม` : p.w ? 'เขียนเสร็จแล้ว เปิดอ่านตอนโคมลอย' : 'กำลังเขียนอยู่';
    const both = c.d.hold && (alone || fresh && p.hold); if (!both) this.since = 0; else if (!this.since) this.since = performance.now(); const k = both ? (performance.now() - this.since) / 1400 : 0; this.b.firstChild.style.width = Math.min(100, k * 100) + '%';
    if (!this.note.textContent.startsWith('เขียน') || c.d.w) this.note.textContent = both ? 'อีกนิดเดียว กดค้างไว้' : c.d.hold ? `รอ${NAME[c.other]}กดด้วยกัน` : fresh && p.hold ? `${NAME[c.other]}กดรออยู่ กดเลย` : alone ? 'ปล่อยคนเดียวก่อนได้ พออีกฝ่ายเข้ามาจะเห็นโคมนี้บนฟ้า' : '';
    if (k >= 1 || c.d.hold && fresh && p.rel) { this.out = true; this.got = !alone && p.w ? p.w : ''; if (p.k) this.used.add(p.k); c.set({ rel: 1, hold: 0 }); c.wish(c.d.w); sfx.chime(); if (this.got) this.pt.textContent = this.got; for (const l of [this.mine, this.yours]) l.animate([{ transform: 'none' }, { transform: 'translateY(-30px) rotate(-3deg)', offset: .3 }, { transform: 'translateY(-120vh) rotate(4deg)' }], { duration: 3400, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' }); setTimeout(() => c.finish(), 3300); }
  },
  result(c) { return [this.got ? `"${this.got}"` : 'โคมลอยแล้ว', this.got ? `จาก${NAME[c.other]}` : `รอ${NAME[c.other]}มาเปิดอ่าน`, 'โคมทั้งหมดลอยอยู่บนฟ้า แตะเพื่ออ่านอีกครั้งได้ตลอดคืน']; }, again: 'เขียนอีกใบ',
};

/* ---------- ถ่ายรูปคู่ ---------- */
const PO = [['idle', 'ยืนยิ้ม'], ['wave', 'โบกมือ'], ['joy', 'เย้'], ['hold', 'จับมือ'], ['peace', 'สองนิ้ว'], ['shy', 'เขิน']], SHOTS = [5000, 9500, 14000, 18500];
const photo = {
  dur: 19800, how: 'กล้องจะถ่ายเองสี่ครั้ง เปลี่ยนท่ากับฉากระหว่างช็อตได้ จบแล้วเซฟรูปเก็บไว้ได้เลย',
  init: () => ({ po: 'idle', ps: [], bg: [0, 0] }),
  frame(x, W0, H0, bg, a, b) { x.drawImage(img['bg' + bg], 0, 0, W0, H0); const k = H0 / 360, close = a === 'hold' && b === 'hold' ? 34 : 0; drawChar(x, 'monkey', a, (152 + close * .4) * k, 346 * k, .98 * k, 1); drawChar(x, 'bear', b, (332 - close * .4) * k, 346 * k, .98 * k, -1); },
  mount(c) { this.cv = h('canvas', { width: 960, height: 720, class: 'shot' }); this.n = h('div', { class: 'num snap' }); this.fl = h('div', { class: 'flash' }); this.bs = PO.map(([p, n]) => h('button', { class: 'btn pick', onclick: () => { c.set({ po: p }); sfx.pop(); } }, n)); this.bg = ['วัดอรุณ', 'หัวใจ', 'โคมลอย'].map((n, i) => h('button', { class: 'btn pick', onclick: () => { c.set({ bg: [i, Math.round(c.t())] }); sfx.tick(); } }, n)); this.last = -1; c.el.append(h('div', { class: 'cam' }, this.cv, this.n, this.fl), h('div', { class: 'picks' }, this.bs), h('div', { class: 'picks small' }, h('span', {}, 'ฉาก'), this.bg)); },
  bgOf(c) { const a = c.d.bg, b = c.p.bg || [0, -1]; return (b[1] > a[1] || b[1] === a[1] && c.role === 'bear') && b[1] >= 0 ? b[0] : a[0]; },
  tick(c) {
    const t = c.t(), i = c.d.ps.length, bg = this.bgOf(c), a = c.role === 'monkey' ? c.d.po : c.p.po || 'idle', b = c.role === 'bear' ? c.d.po : c.p.po || 'idle'; this.frame(this.cv.getContext('2d'), 960, 720, bg, a, b);
    this.bs.forEach((e, k) => e.classList.toggle('mine', PO[k][0] === c.d.po)); this.bg.forEach((e, k) => e.classList.toggle('mine', k === bg)); const left = i < 4 ? Math.ceil((SHOTS[i] - t) / 1000) : 0; this.n.textContent = left > 0 && left <= 3 ? left : ''; if (left !== this.last && left > 0 && left <= 3) sfx.tick(); this.last = left;
    if (i < 4 && t >= SHOTS[i]) { c.set({ ps: [...c.d.ps, [c.d.po, bg]] }); sfx.shutter(); this.fl.animate([{ opacity: 1 }, { opacity: 0 }], 420); } if (t >= this.dur) c.finish();
  },
  result(c, el) {
    const cv = h('canvas', { width: 1080, height: 1010 }), x = cv.getContext('2d'); x.fillStyle = '#fff7e4'; x.fillRect(0, 0, 1080, 1010); const M = c.role === 'monkey' ? c.d.ps : c.p.ps || [], B = c.role === 'bear' ? c.d.ps : c.p.ps || [];
    for (let i = 0; i < 4; i++) { x.save(); x.translate(36 + (i % 2) * 516, 36 + Math.floor(i / 2) * 393); x.beginPath(); x.rect(0, 0, 492, 369); x.clip(); this.frame(x, 492, 369, (M[i] || B[i] || [0, 0])[1], (M[i] || ['idle'])[0], (B[i] || ['idle'])[0]); x.restore(); }
    x.textAlign = 'center'; x.fillStyle = '#c9372f'; x.font = "400 58px Chonburi, 'Sukhumvit Set', serif"; x.fillText('ลิงกับหมี เคาน์ดาวน์ 2570', 540, 890); x.fillStyle = '#5a3a22'; x.font = "600 34px Pridi, 'Sukhumvit Set', serif"; const d = thaiParts(); x.fillText(`กรุงเทพฯ ${d.day} ${MON[d.mon]} ${d.year}`, 540, 952);
    const url = cv.toDataURL('image/png'); el.append(h('img', { src: url, class: 'strip', alt: 'รูปคู่ลิงกับหมีสี่ช็อต' }), h('a', { class: 'btn', href: url, download: 'ling-mee-2570.png' }, 'เซฟรูป')); return null;
  },
};
export const DEF = { paint, boat: trip, quiz, lantern, photo };

/* ---------- lobby, rounds, results ---------- */
export class Games {
  constructor(app) { this.a = app; this.root = document.getElementById('panel'); }
  get me() { return this.a.slice.g; }
  get peer() { const p = this.a.peer; return p.on && p.s.g && this.me && p.s.g.id === this.me.id ? p.s.g : null; }
  open(id) { if (!DEF[id] || this.me) return; const d = DEF[id]; this.def = d; this.a.slice.g = { id, st: 'lobby', r: 0, d: d.init() }; this.root.hidden = false; this.root.dataset.g = id; sfx.good(); if (d.live) this.start({ r: 1, t0: now(), seed: 1, solo: false }); else this.lobby(); this.a.push(); }
  close() { if (!this.me) return; this.def.unmount?.(); this.def.bye?.(); this.a.slice.g = null; this.root.hidden = true; this.body = null; this.a.push(); }
  shell(title) { this.body = h('div', { class: 'body' }); this.root.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-label': title }, h('header', {}, h('h2', {}, title), h('button', { class: 'x', onclick: () => this.close() }, 'ปิด')), this.body)); return this.body; }
  lobby() {
    const s = STATIONS.find(s => s.id === this.me.id), b = this.shell(s.name), o = this.a.other; this.view = 'lobby'; this.wait = h('p', { class: 'say' }); this.pd = doll(o, 'idle', o === 'bear' ? 'flip' : ''); const m = doll(this.a.role, 'joy', this.a.role === 'bear' ? 'flip' : '');
    this.soloB = this.def.two ? null : h('button', { class: 'ribbon', onclick: () => { this.alone = true; this.def.go?.(); this.tick(); } }, this.def.solo || 'เล่นคนเดียวไปก่อน'); this.alone = false; this.me.ok = 0; const pair = h('div', { class: 'pair' }, this.a.role === 'monkey' ? [m, this.pd] : [this.pd, m]); this.goB = null; b.append(h('p', { class: 'how' }, this.def.how));
    if (this.def.board) { const row = h('div', { class: 'quay' }, pair); b.append(row); this.def.board(row); this.asked = this.def.set; this.goB = h('button', { class: 'ribbon', onclick: () => { this.asked = true; this.def.go(); sfx.pop(); this.tick(); } }, 'ขึ้นเรือ'); b.append(this.wait, this.goB); this.soloB.className = 'btn small'; } else b.append(pair, this.wait); b.append(this.soloB || '');
  }
  start({ r, t0, seed, solo }) {
    const g = this.me; Object.assign(g, { st: 'play', r, t0, seed, solo, d: this.def.init() }); this.view = 'play'; const self = this, a = this.a;
    this.c = { role: a.role, other: a.other, seed, solo, el: this.shell(STATIONS.find(s => s.id === g.id).name), t: () => now() - t0, get d() { return g.d; }, get p() { const p = self.peer; if (self.def.live) return p ? p.d : {}; return p && p.r === g.r && p.st !== 'lobby' ? p.d : self.keep || {}; }, get here() { return !!self.peer; }, get peerOn() { return a.peer.on; }, set(x) { Object.assign(g.d, x); a.push(); }, wish: w => a.addWish(w), send: d => a.net.send('o', a.role, d), finish: () => self.end() };
    this.keep = null; this.def.mount(this.c); this.count = !this.def.live && t0 > now() ? this.root.firstChild.appendChild(h('div', { class: 'num three' })) : null; a.push();
  }
  end() { if (this.view !== 'play') return; this.def.unmount?.(); this.me.st = 'end'; this.view = 'end'; const together = this.peer || this.keep; if (together && !this.me.solo) this.a.stamp(this.me.id); this.a.push(); this.endAt = performance.now(); this.paint(); sfx.good(); }
  paint() { const b = this.shell(STATIONS.find(s => s.id === this.me.id).name); this.view = 'end'; const r = this.def.result(this.c, b); if (r) b.append(h('p', { class: 'num score' }, r[0]), h('h3', {}, r[1]), h('p', { class: 'say' }, r[2])); this.def.after?.(b); b.append(h('div', { class: 'pads' }, h('button', { class: 'btn hot', onclick: () => { if (this.def.live) this.start({ r: 1, t0: now(), seed: 1, solo: false }); else { this.me.st = 'lobby'; this.lobby(); this.a.push(); } } }, this.def.again || 'เล่นอีกรอบ'), h('button', { class: 'btn', onclick: () => this.close() }, 'กลับไปเดินเล่น'))); this.sig = JSON.stringify(this.c.p); }
  onOps(d) { if (this.me && this.def.recv) this.def.recv(d); }
  key(code) { return this.view === 'play' && this.def.key ? this.def.key(this.c, code) : false; }
  tick() {
    const g = this.me; if (!g) return; const p = this.peer, o = NAME[this.a.other]; this.def.always?.();
    if (g.st === 'lobby') {
      const bd = this.def.board, on = this.a.peer.on; if (this.alone && (!bd || this.def.set)) { this.alone = false; return this.start({ r: g.r + 1, t0: now() + (this.def.lead || 3300), seed: Math.random() * 1e9 | 0, solo: true }); }
      if (bd) { if (this.asked && this.def.set && !g.ok) { g.ok = 1; this.a.push(); } this.goB.hidden = !!this.asked; } this.pd.classList.toggle('away', !p); this.pd.pose(p ? 'joy' : 'idle'); this.wait.textContent = !on ? `${o}ยังไม่ออนไลน์` : !p ? `ชวน${o}แล้ว รอเดินมา` : p.solo && p.st === 'play' ? `${o}เล่นอยู่ รอจบรอบนี้แป๊บนึง` : p.st === 'end' ? `รอ${o}กดเล่นอีกรอบ` : bd && !g.ok ? (p.ok ? `${o}ขึ้นเรือแล้ว รอคุณอยู่` : this.asked ? 'กำลังเตรียมเพลง' : `${o}มาแล้ว กดขึ้นเรือได้เลย`) : bd && !p.ok ? `รอ${o}กดขึ้นเรือ` : 'พร้อมแล้ว กำลังเริ่ม';
      if (p && p.st === 'play' && !p.solo && p.r > g.r) this.start({ r: p.r, t0: this.a.net.toLocal(p.t0), seed: p.seed, solo: false });
      else if (p && p.st === 'lobby' && this.a.role === 'monkey' && (!bd || g.ok && p.ok)) this.start({ r: Math.max(g.r, p.r) + 1, t0: now() + (this.def.lead || 3800), seed: Math.random() * 1e9 | 0, solo: false });
      return;
    }
    if (g.st === 'play') { const q = this.c.p; if (this.peer && q !== this.keep && q.constructor === Object && Object.keys(q).length) this.keep = q; if (this.count) { const n = Math.ceil((g.t0 - now()) / 1000); if (n > 0) { const s = n > 3 ? '' : String(n); if (this.count.textContent !== s) { this.count.textContent = s; sfx.tick(); } } else { this.count.remove(); this.count = null; sfx.good(); } } this.def.tick(this.c); return; }
    if (g.st === 'end' && this.def.idle) this.def.idle(this.c);
    if (g.st === 'end' && performance.now() - this.endAt < 5000 && !this.def.live && this.sig !== JSON.stringify(this.c.p)) this.paint();
  }
}
