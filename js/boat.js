// A slow row down the Chao Phraya. Each player writes one digit per beat of a shared clock, and the boat's
// position is worked out from both strings, so the two screens show the same river.
import { sfx } from './sfx.js?v=2';
import { thaiParts } from './clock.js?v=2';
import { img, drawChar, NAME } from './world.js?v=2';
import { h, tap } from './ui.js?v=2';

const H = 540, BEAT = 1100, LEN = 4150, PAR = .8, BANK = 318, PUSH = [0, 6, 11, 14], WATERLINE = 448;
const VIEW = [['g1', 500, 'สะพานพระราม 8', 'สายเคเบิลสีทองกางเหมือนพัด'], ['g2', 1180, 'พระบรมมหาราชวัง', 'ยอดแหลมเรียงกันริมน้ำ'], ['g3', 1860, 'วัดอรุณ', 'พระปรางค์องค์นี้ต้องมีรูปคู่'], ['g4', 2540, 'ไอคอนสยาม', 'ไฟเต็มตึกจนน้ำเป็นสีทอง'], ['g5', 3220, 'ตึกมหานคร สาทร', 'เหมือนมีใครแอบหยิบตัวต่อออกไป'], ['g6', 3900, 'เอเชียทีค', 'ชิงช้าสวรรค์ปลายทางของเรา']];
const TREES = [[-120, 1], [160, 2], [840, 1], [1520, 2], [2200, 1], [2880, 2], [3560, 1], [4260, 2], [4560, 1]];
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), ramp = (list, k) => { k = Math.max(0, Math.min(.9999, k)) * (list.length - 1); const i = Math.floor(k), a = hex(list[i]), b = hex(list[i + 1]); return `rgb(${a.map((v, j) => Math.round(v + (b[j] - v) * (k - i)))})`; };
const beats = s => s || '', q = (s, k) => +s[k] || 0;

function distance(t, a, b, solo) {
  let d = Math.max(0, t) * .018; for (let k = 0, n = Math.max(a.length, b.length); k < n; k++) { const x = q(a, k), y = q(b, k), e = t - k * BEAT; if (e > 0 && (x || y)) d += (PUSH[x] + PUSH[y] + (x && y ? 8 : 0)) * (solo ? 2 : 1) * (1 - Math.exp(-e / 700)); } return Math.min(LEN, d);
}
const tile = (x, W, name, w, y, hh, off) => { off = (off % w + w) % w; for (let X = -off; X < W; X += w) x.drawImage(img[name], X, y, w + .7, hh); };

function scene(x, W, D, t, crew) { // crew: { monkey: ms since that stroke | null, bear: ... }
  const p = D / LEN, cx = W / 2; let g = x.createLinearGradient(0, 0, 0, BANK); g.addColorStop(0, ramp(['#e09024', '#d8782f', '#7b4a86', '#2c2058'], p)); g.addColorStop(1, ramp(['#ffd97a', '#ffc27c', '#f79a86', '#b0608f'], p)); x.fillStyle = g; x.fillRect(0, 0, W, BANK + 10);
  const sx = W * .68 - p * 60, sy = 120 + p * 230; g = x.createRadialGradient(sx, sy, 10, sx, sy, 230); g.addColorStop(0, 'rgba(255,246,206,.95)'); g.addColorStop(.18, 'rgba(255,236,170,.6)'); g.addColorStop(1, 'rgba(255,220,140,0)'); x.fillStyle = g; x.fillRect(0, 0, W, BANK);
  if (p > .55) { x.fillStyle = '#fff6cf'; for (let i = 0; i < 46; i++) { x.globalAlpha = (p - .55) * 2 * (.6 + .4 * Math.sin(t / 700 + i)); x.fillRect((i * 197.3) % W, (i * 61.7) % 170, 2.6, 2.6); } x.globalAlpha = 1; }
  tile(x, W, 'gHill', 992, BANK - 182, 186, D * .25);
  const marks = VIEW.map(v => [v[0], cx + (v[1] - D) * PAR]).filter(m => m[1] > -260 && m[1] < W + 260), mw = 473, mh = 308;
  for (const [n, X] of marks) x.drawImage(img[n], X - mw / 2, BANK - 297, mw, mh); tile(x, W, 'gBank', 600, BANK - 46, 50, D * PAR);
  tile(x, W, 'gWater', 1000, BANK, H - BANK, D);
  x.save(); x.beginPath(); x.rect(0, BANK, W, H); x.clip(); x.globalAlpha = .34; for (const [n, X] of marks) { x.save(); x.translate(X + Math.sin(t / 600) * 2, BANK); x.scale(1, -.5); x.drawImage(img[n], -mw / 2, -297, mw, mh); x.restore(); } x.restore();
  x.globalAlpha = .55 + Math.sin(t / 800) * .25; tile(x, W, 'gShine', 1000, BANK, H - BANK, D * 1.06 + Math.sin(t / 1300) * 14); x.globalAlpha = 1;
  for (const [X0, k] of TREES) { const X = cx + (X0 - D) * 1.15; if (X < -190 || X > W + 190) continue; x.strokeStyle = 'rgba(255,240,200,.5)'; x.lineWidth = 2; for (let i = 0; i < 2; i++) { x.beginPath(); x.ellipse(X, 376, 46 + i * 20 + Math.sin(t / 500 + i) * 3, 7 + i * 3, 0, 0, 7); x.stroke(); } x.drawImage(img['gTree' + k], X - 161, 376 - 364, 322, 364); }
  /* the boat */
  const bob = Math.sin(t / 850) * 3; x.save(); x.translate(cx, WATERLINE + bob); x.rotate(Math.sin(t / 1100) * .012); x.strokeStyle = 'rgba(255,244,210,.45)'; x.lineWidth = 2.4; for (let i = 0; i < 3; i++) { x.beginPath(); x.ellipse(-20 - i * 34, 17 + i * 3, 220 + i * 22, 9 + i * 3, 0, Math.PI * .1, Math.PI * .95); x.stroke(); }
  const k = .68; x.save(); x.scale(-k, k); x.drawImage(img.sampanB, -330, -220, 660, 210); g = x.createRadialGradient(214, -196, 4, 214, -196, 90); g.addColorStop(0, 'rgba(255,226,140,.85)'); g.addColorStop(1, 'rgba(255,190,80,0)'); x.fillStyle = g; x.fillRect(124, -286, 180, 180); x.drawImage(img.lantern, 214 - 24, -204, 48, 60); x.restore();
  const seats = Object.entries(crew).map(([r, s]) => [r, s, r === 'monkey' ? 78 : -70]), arc = s => s == null || s > 760 ? 0 : s < 420 ? s / 420 : 1 - (s - 420) / 340;
  x.save(); x.beginPath(); x.rect(-300, -300, 600, 298); x.clip(); for (const [r, s, X] of seats) drawChar(x, r, s != null && s < 760 ? 'hold' : 'idle', X + arc(s) * 5, 38, .58, 1, arc(s) * .06 - .02); x.restore();
  x.save(); x.scale(-k, k); x.drawImage(img.sampanF, -330, -120, 660, 160); x.restore();
  for (const [, s, X] of seats) { const a = arc(s); x.save(); x.translate(X + 38 - a * 10, -36); x.rotate(-.5 + a * 1.05); x.drawImage(img.paddle, -12.5, -80, 25, 150); x.restore(); if (s != null && s > 120 && s < 620) { const z = (s - 120) / 500; x.fillStyle = `rgba(255,248,224,${.8 * (1 - z)})`; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(X + 30 - z * 40 + (i - 2) * 9 * (1 + z), 26 - Math.sin(z * 3.1) * (12 + i % 3 * 7), 3.6 - z * 2, 0, 7); x.fill(); } } } x.restore();
  tile(x, W, 'gFern', 600, H - 92, 128, D * 1.9);
}
const card = (x, s, X, y, z, col = '#fff7e4', edge = '#2b1c12') => { x.font = `700 ${z}px Mali, 'Sukhumvit Set', sans-serif`; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = z / 4; x.strokeStyle = edge; x.strokeText(s, X, y); x.fillStyle = col; x.fillText(s, X, y); };

export const boat = {
  how: 'กดพายตอนวงแหวนหดลงมาทับกัน พายพร้อมกันเรือจะไปไวขึ้น ระหว่างทางเก็บโปสการ์ดให้ครบ 6 ที่',
  init: () => ({ b: '', ph: [], hr: 0 }),
  mount(c) {
    this.W = innerWidth < 700 && innerHeight > innerWidth ? 600 : 960; this.D = 0; this.fx = []; this.had = new Set(); this.seen = new Set(); this.pics = 0; this.run = 0; this.lastK = -9; this.hr = 0; this.msg = 0; this.own = null; this.theirs = null; this.pb = ''; this.last = performance.now();
    this.cv = h('canvas', { width: this.W * 1.5, height: H * 1.5, class: 'river', 'aria-label': 'ลิงกับหมีพายเรือในแม่น้ำเจ้าพระยา' }); this.x = this.cv.getContext('2d'); this.fl = h('div', { class: 'flash' }); this.meter = h('i'); this.n = h('span', { class: 'num' }); this.say = h('p', { class: 'say' });
    c.el.append(h('div', { class: 'bar' }, h('span', {}, 'ระยะทาง'), h('div', { class: 'meter' }, this.meter), h('span', {}, 'โปสการ์ด ', this.n)), h('div', { class: 'cam', style: `width:min(100%,calc(56dvh*${(this.W / H).toFixed(3)}))` }, this.cv, this.fl), h('div', { class: 'pads' }, h('button', { class: 'btn', ...tap(() => this.snap(c)) }, 'ถ่ายรูป'), h('button', { class: 'btn hot row', ...tap(() => this.row(c)) }, 'พาย'), h('button', { class: 'btn', ...tap(() => this.love(c)) }, 'ส่งหัวใจ')), this.say);
  },
  key(c, code) { if (code === 'Space' || code === 'Enter') this.row(c); else if (code === 'KeyC' || code === 'KeyP') this.snap(c); else if (code === 'KeyH') this.love(c); else return false; return true; },
  row(c) {
    const t = c.t(); if (t < -200) return; const k = Math.max(0, Math.round(t / BEAT)), b = c.d.b; if (q(b, k)) return; const e = Math.abs(t - k * BEAT), s = e < 130 ? 3 : e < 260 ? 2 : 1; c.set({ b: b.padEnd(k, '0') + s }); this.own = performance.now(); sfx.splash();
    this.pop(c.role, s === 3 ? 'เป๊ะ!' : s === 2 ? 'ดี' : 'ช้าไปนิด', s === 3 ? '#ffd957' : '#fff7e4');
  },
  love(c) { c.set({ hr: c.d.hr + 1 }); this.hearts(c.role); sfx.heart(); },
  hearts(role) { for (let i = 0; i < 5; i++) this.fx.push({ t: performance.now() + i * 90, img: 'heart', x: (role === 'monkey' ? 78 : -70) + (i - 2) * 13, y: WATERLINE - 170, z: 20 + i % 3 * 9 }); },
  pop(role, s, col) { this.fx = this.fx.filter(f => f.img || f.role !== role); this.fx.push({ t: performance.now(), s, col, role, x: role === 'monkey' ? 92 : -84, y: WATERLINE - 182, z: 25 }); },
  album(c) { const m = new Map(); for (const [r, l] of [[c.role, c.d.ph], [c.other, c.p.ph || []]]) for (const [i, D, t] of l) { const o = m.get(i); if (!o || t < o.t || t === o.t && r === 'monkey') m.set(i, { i, D, t }); } return [...m.values()].sort((a, b) => a.i - b.i); },
  view(D, w = 235) { return VIEW.findIndex(v => Math.abs(v[1] - D) * PAR < w); },
  tellMe(s) { this.say.textContent = s; this.msg = performance.now(); },
  snap(c) { const i = this.view(this.D); if (i < 0) { sfx.tick(); return this.tellMe('รอให้วิวเข้ามากลางภาพก่อน'); } if (this.album(c).some(a => a.i === i)) { sfx.tick(); return this.tellMe('ที่นี่มีโปสการ์ดแล้ว ไปต่อกัน'); } c.set({ ph: [...c.d.ph, [i, Math.round(this.D), Math.round(c.t())]] }); },
  tick(c) {
    if (!img.gFern || !img.sampanF) { this.say.textContent = 'กำลังเตรียมเรือ'; return; }
    const n = performance.now(), t = c.t(), a = beats(c.d.b), b = beats(c.p.b), dt = Math.min(100, n - this.last), W = this.W, x = this.x; this.last = n;
    const goal = distance(t, a, b, c.solo); this.D += (goal - this.D) * (1 - Math.exp(-dt / 170)); if (Math.abs(goal - this.D) > 400) this.D = goal;
    if (b.length > this.pb.length && q(b, b.length - 1)) { this.theirs = n; this.pop(c.other, q(b, b.length - 1) === 3 ? 'เป๊ะ!' : 'พาย', '#fff7e4'); sfx.splash(); } this.pb = b;
    for (let k = Math.max(0, a.length - 4); k < a.length; k++) if (q(a, k) && q(b, k) && !this.seen.has(k)) { this.seen.add(k); this.run = this.lastK === k - 1 ? this.run + 1 : 1; this.lastK = k; if (this.run === 1 || this.run % 6 === 0) this.fx.push({ t: n, s: this.run === 1 ? 'พร้อมกัน!' : `พร้อมกัน ${this.run} จังหวะ`, col: '#ff9ec4', x: 0, y: WATERLINE - 226, z: 38 }); sfx.pop(); }
    const album = this.album(c); if (album.length > this.pics) { this.pics = album.length; sfx.shutter(); this.fl.animate([{ opacity: 1 }, { opacity: 0 }], 460); this.tellMe(`ได้โปสการ์ด ${VIEW[album.find(p => !this.had.has(p.i))?.i ?? album.at(-1).i][2]} แล้ว`); } this.had = new Set(album.map(p => p.i));
    if ((c.p.hr || 0) > this.hr) { this.hearts(c.other); sfx.heart(); } this.hr = c.p.hr || 0;
    this.meter.style.width = this.D / LEN * 100 + '%'; this.n.textContent = `${album.length}/6`; const i = this.view(this.D, 270);
    if (n - this.msg > 2600) this.say.textContent = i >= 0 ? VIEW[i][3] : c.solo ? 'พายคนเดียวชิลๆ' : `พายให้ตรงจังหวะกับ${NAME[c.other]}`;
    x.setTransform(1.5, 0, 0, 1.5, 0, 0); const crew = c.solo ? { [c.role]: this.own && n - this.own } : { bear: null, monkey: null, [c.role]: this.own && n - this.own, [c.other]: this.theirs && n - this.theirs }; scene(x, W, this.D, t, crew);
    if (i >= 0) { x.font = "700 27px Mali, 'Sukhumvit Set', sans-serif"; const w = x.measureText(VIEW[i][2]).width + 46; x.save(); x.translate(20, 20); x.rotate(-.012); x.fillStyle = 'rgba(20,16,34,.35)'; x.fillRect(4, 6, w, 48); x.fillStyle = '#fff7e4'; x.fillRect(0, 0, w, 48); x.fillStyle = '#c9372f'; x.textAlign = 'left'; x.fillText(VIEW[i][2], 23, 34); x.restore(); }
    this.fx = this.fx.filter(f => n - f.t < 1000); for (const f of this.fx) { const z = (n - f.t) / 1000; if (z < 0) continue; x.globalAlpha = 1 - z * z; if (f.img) x.drawImage(img[f.img], W / 2 + f.x - f.z / 2 + Math.sin(z * 6 + f.x) * 8, f.y - z * 90, f.z, f.z * .88); else card(x, f.s, W / 2 + f.x, f.y - z * 34, f.z, f.col); x.globalAlpha = 1; }
    if (t > -1200) { const X = W / 2, Y = H - 42, ph = ((t % BEAT) + BEAT) % BEAT / BEAT, near = Math.min(ph, 1 - ph) * BEAT, hot = near < 130; x.fillStyle = 'rgba(20,16,34,.6)'; x.beginPath(); x.arc(X, Y, 38, 0, 7); x.fill(); x.lineWidth = 6; x.strokeStyle = hot ? '#ffd957' : '#fff7e4'; x.beginPath(); x.arc(X, Y, 23, 0, 7); x.stroke(); x.lineWidth = 4; x.globalAlpha = .35 + ph * .65; x.strokeStyle = '#ff9ec4'; x.beginPath(); x.arc(X, Y, 23 + (1 - ph) * 42, 0, 7); x.stroke(); x.globalAlpha = 1; card(x, 'พาย', X, Y + 7, 18, hot ? '#ffd957' : '#fff7e4', 'rgba(20,16,34,.6)'); }
    if (goal >= LEN) c.finish();
  },
  result(c, el) {
    const al = this.album(c), a = beats(c.d.b), b = beats(c.p.b); let both = 0; for (let k = 0; k < a.length; k++) if (q(a, k) && q(b, k)) both++;
    if (al.length && img.gFern) {
      const one = al.length === 1, rows = Math.ceil(al.length / 2), w = one ? 1008 : 492, hh = Math.round(w * 9 / 16), cv = h('canvas', { width: 1080, height: 36 + rows * (hh + 24) + 170 }), x = cv.getContext('2d'); x.fillStyle = '#fff7e4'; x.fillRect(0, 0, cv.width, cv.height);
      al.forEach((p, j) => { const wide = j === al.length - 1 && al.length % 2 === 1 && !one; x.save(); x.translate(wide ? 294 : 36 + (j % 2) * 516, 36 + Math.floor(j / 2) * (hh + 24)); x.beginPath(); x.rect(0, 0, w, hh); x.clip(); x.scale(w / 960, w / 960); scene(x, 960, p.D, p.t, c.solo ? { [c.role]: null } : { bear: null, monkey: null }); card(x, VIEW[p.i][2], 480, 516, 40); x.restore(); });
      x.textAlign = 'center'; x.fillStyle = '#c9372f'; x.font = "700 58px Mali, 'Sukhumvit Set', sans-serif"; x.fillText(`${c.solo ? NAME[c.role] : 'ลิงกับหมี '}ล่องเจ้าพระยา ${thaiParts().year}`, 540, cv.height - 66);
      const url = cv.toDataURL('image/png'); el.append(h('img', { src: url, class: 'strip', alt: `โปสการ์ด ${al.length} ใบจากการพายเรือ` }), h('a', { class: 'btn', href: url, download: 'ling-mee-boat.png' }, 'เซฟโปสการ์ด'));
    }
    return [`โปสการ์ด ${al.length} / 6`, al.length === 6 ? 'ครบทุกที่ เก็บไว้ดูปีหน้า' : al.length ? 'ถึงเอเชียทีคแล้ว รอบหน้าเก็บให้ครบ' : 'ถึงแล้ว รอบหน้าอย่าลืมถ่ายรูป', c.solo ? 'ชวนอีกคนมาพายด้วยกันรอบหน้า' : `พายพร้อมกัน ${both} จังหวะ`];
  },
};
