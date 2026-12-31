import { thaiParts } from './clock.js?v=2';
export const W = 3200, WB = 2600, H = 1080, YMIN = 768, YMAX = 836;
export const STATIONS = [
  { id: 'paint', x: 2020, time: '18:00', name: 'ระบายสีตุ๊กตา', icon: 'icoPaint', line: 'ลงสีตุ๊กตาปูนปั้นตัวเดียวกันสดๆ' },
  { id: 'boat', x: 1500, time: '19:30', name: 'พายเรือชมวิว', icon: 'icoBoat', line: 'พายให้ตรงจังหวะ เก็บโปสการ์ดหกที่' },
  { id: 'tot', x: 1000, time: '20:15', name: 'This or That', go: 'เล่น This or That', icon: 'icoTot', line: 'เลือกพร้อมกัน แล้วสลับกันทายใจ' },
  { id: 'lantern', x: 600, time: '21:00', name: 'ลอยโคม', icon: 'lantern', line: 'เขียนคำอธิษฐานให้กันแล้วปล่อยพร้อมกัน' },
  { id: 'photo', x: 2520, time: '22:30', name: 'ถ่ายรูปคู่', icon: 'bg1', line: 'สี่ท่า สี่ช็อต เก็บไว้ดูปีหน้า' },
  { id: 'fire', x: 2940, time: '00:00', name: 'จุดพลุ', icon: 'rocket', line: 'แตะท้องฟ้าแล้วพลุจะขึ้นทั้งสองจอ' },
];
export const POSE = { idle: 0, blink: 1, walk1: 2, walk2: 3, wave: 4, joy: 5, hold: 6, peace: 7, shy: 8, eat: 9 };
export const NAME = { monkey: 'ลิง', bear: 'หมี' }, COLOR = { monkey: '#e8483f', bear: '#1b8f7f' };
export const img = {};
const LAYERS = ['back', 'ground', 'front', 'wave1', 'wave2', 'wave3', 'cloudA', 'cloudB', 'boat'];
const SPRITES = ['monkey', 'bear', 'sun', 'moon', 'lantern', 'rocket', 'heart', 'bg0', 'bg1', 'bg2'];
const LATER = ['fig0', 'fig1', 'fig2'].flatMap(n => [n, n + 'l', n + 'm']).concat(['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'gHill', 'gBank', 'gWater', 'gShine', 'gTree1', 'gTree2', 'gFern', 'sampanB', 'sampanF', 'paddle', 'icons']); // fetched after the scene is up
export const loadGames = () => load(() => {}, LATER).catch(() => setTimeout(loadGames, 3000));
export function load(onProgress, names = [...LAYERS.flatMap(n => [`${n}-day`, `${n}-night`]), ...SPRITES]) {
  let k = 0;
  return Promise.all(names.map(n => new Promise((ok, no) => { const i = new Image(); i.onload = () => { img[n] = i; onProgress(++k / names.length); ok(); }; i.onerror = () => no(new Error('โหลดภาพไม่สำเร็จ: ' + n)); i.src = `assets/${n}.webp${n.startsWith('ground') ? '?v=2' : ''}`; })));
}
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function nightness() { const m = thaiParts().min; return m > 720 ? smooth(1070, 1130, m) : 1 - smooth(350, 400, m); } // dusk 17:50-18:50, dawn 05:50-06:40
const SKY = { day: ['#3b82bf', '#79bfe0', '#d9eef0', '#ffe9c4'], dusk: ['#3a5fa8', '#a07fc0', '#ffb08a', '#ffd08a'], night: ['#10174a', '#2b2a7c', '#6b4497', '#c9708f'] };
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), mix = (a, b, k) => { a = hex(a); b = hex(b); return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`; };

export function drawSprite(c, name, x, y, w, h, ax = .5, ay = .5, rot = 0, flip = 1) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); if (flip !== 1) c.scale(flip, 1); c.drawImage(img[name], -w * ax, -h * ay, w, h); c.restore(); }
// character sheet: 5 columns x 2 rows, each cell 300x380 units with the feet at (150,352)
export function drawChar(c, role, pose, x, y, k = 1, flip = 1, rot = 0) {
  const p = POSE[pose] ?? 0; c.save(); c.translate(x, y); c.rotate(rot); c.scale(k * flip, k); c.drawImage(img[role], (p % 5) * 600, Math.floor(p / 5) * 760, 600, 760, -150, -352, 300, 380); c.restore();
}

export class World {
  constructor(canvas) { this.cv = canvas; this.c = canvas.getContext('2d'); this.cam = 0; this.parts = []; this.stars = Array.from({ length: 90 }, () => [Math.random(), Math.random() * .42, .8 + Math.random() * 2, Math.random() * 6]); this.resize(); addEventListener('resize', () => this.resize()); }
  resize() {
    const cw = innerWidth, ch = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2); this.cw = cw; this.ch = ch; this.cv.width = Math.round(cw * dpr); this.cv.height = Math.round(ch * dpr);
    let s = Math.max(ch / H, .5, cw / 2560); this.s = s; this.dpr = dpr; this.vw = cw / s; this.vh = ch / s; this.top = Math.max(0, H - this.vh - (this.vh < 900 ? 70 : 0));
  }
  toWorld(px, py) { return [px / this.s + this.cam, py / this.s + this.top]; }
  toScreen(x, y) { return [(x - this.cam) * this.s, (y - this.top) * this.s]; }
  follow(x, dt, snap) { const g = Math.max(0, Math.min(W - this.vw, x - this.vw / 2)); this.cam = snap ? g : this.cam + (g - this.cam) * (1 - Math.exp(-dt * 5)); }
  layer(c, n, name, ...a) { if (n < 1) c.drawImage(img[name + '-day'], ...a); if (n > 0) { c.globalAlpha = n; c.drawImage(img[name + '-night'], ...a); c.globalAlpha = 1; } }
  burst(kind, x, y, n = 8) { for (let i = 0; i < n; i++) this.parts.push({ kind, x: x + (Math.random() - .5) * 70, y: y + (Math.random() - .5) * 40, vx: (Math.random() - .5) * 90, vy: -70 - Math.random() * 90, r: Math.random() * 6, vr: (Math.random() - .5) * 4, t: 0, life: 1.5 + Math.random(), k: .5 + Math.random() * .6, c: ['#ff6a5c', '#ffd34d', '#5fd3c4', '#ff9ec4', '#fff'][i % 5] }); }
  confetti(n) { for (let i = 0; i < n; i++) this.parts.push({ kind: 'paper', x: this.cam + Math.random() * this.vw, y: this.top - 20 - Math.random() * 300, vx: (Math.random() - .5) * 60, vy: 110 + Math.random() * 110, r: Math.random() * 6, vr: (Math.random() - .5) * 8, t: 0, life: 9, k: 1, c: ['#ff6a5c', '#ffd34d', '#5fd3c4', '#ff9ec4', '#fff'][i % 5] }); }

  draw(t, dt, { chars, fire, lanterns, hot, near }) {
    const c = this.c, k = this.dpr * this.s, { cam, vw, top, vh } = this, n = nightness(), dusk = Math.sin(Math.PI * n), P = thaiParts().min;
    c.setTransform(k, 0, 0, k, 0, -top * k); // screen-fixed space, world units
    const g = c.createLinearGradient(0, 0, 0, 660); [0, .42, .78, 1].forEach((s, i) => g.addColorStop(s, dusk > 0 ? mix(n < .5 ? SKY.day[i] : SKY.night[i], SKY.dusk[i], dusk) : (n ? SKY.night : SKY.day)[i])); c.fillStyle = g; c.fillRect(0, top, vw, vh);
    if (n > .3) { c.fillStyle = '#fff6cf'; for (const [x, y, r, p] of this.stars) { c.globalAlpha = (n - .3) * (.55 + .45 * Math.sin(t * 1.6 + p)); c.beginPath(); c.arc(x * vw, y * H, r, 0, 7); c.fill(); } c.globalAlpha = 1; }
    if (n < 1) drawSprite(c, 'sun', vw * .72, 220 + Math.max(0, Math.min(1, (P - 780) / 320)) * 330 - cam * .03, 190, 190);
    if (n > .4) { c.globalAlpha = Math.min(1, (n - .4) * 2); drawSprite(c, 'moon', vw * .84 - cam * .03, 190, 170, 170); c.globalAlpha = 1; }
    for (const [name, x0, y, w, h, v, f] of [['cloudA', 300, 50, 760, 380, 7, .1], ['cloudB', 1500, 28, 500, 290, 11, .14], ['cloudB', 2300, 190, 390, 226, 9, .12]]) { const span = Math.max(vw, 1900) + 820; c.globalAlpha = 1; this.layer(c, n, name, ((x0 + t * v - cam * f) % span + span) % span - 780, y, w, h); }
    fire.draw(c, vw, top, vh);
    const bx = cam * (WB - vw) / (W - vw || 1);
    this.layer(c, n, 'back', -bx, 0, WB, 700);
    const wv = (name, y, f, p) => this.layer(c, n, name, -cam * f - 34 + Math.sin(t * .8 + p) * 16, y + Math.sin(t * 1.1 + p) * 2.5, 3240, 120);
    wv('wave1', 584, .9, 0); this.layer(c, n, 'boat', (t * 26) % 4200 - 500 - cam * .92, 552 + Math.sin(t * 1.4) * 3, 296, 107); wv('wave2', 610, .94, 2); wv('wave3', 634, .97, 4);
    c.setTransform(k, 0, 0, k, -cam * k, -top * k); // world space
    for (const l of lanterns) this.lantern(c, l, t);
    this.layer(c, n, 'ground', 0, 0, W, H);
    for (const s of STATIONS) if (s.id === hot && s.id !== near) this.mark(c, s, t);
    for (const ch of [...chars].sort((a, b) => a.y - b.y)) this.char(c, ch, t);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; c.save(); c.translate(p.x, p.y); c.globalAlpha = Math.min(1, (p.life - p.t) * 2.5) || 0; if (p.kind === 'heart') { c.rotate(Math.sin(p.r) * .3); c.scale(p.k, p.k); c.drawImage(img.heart, -40, -34, 80, 70); } else { c.rotate(p.r); c.scale(1, Math.cos(p.r * 1.7)); c.fillStyle = p.c; c.fillRect(-7, -4, 14, 8); } c.restore(); }
    this.parts = this.parts.filter(p => p.t < p.life && p.y < H + 40);
    this.layer(c, n, 'front', 0, 780, W, 300);
  }
  mark(c, s, t) {
    const [dx, y] = { paint: [0, 366], boat: [0, 396], tot: [168, 452], lantern: [0, 560], photo: [0, 330], fire: [0, 420] }[s.id]; c.save(); c.translate(s.x + dx, y + Math.sin(t * 3) * 7); c.shadowColor = 'rgba(16,26,52,.45)'; c.shadowBlur = 8 * this.s; c.shadowOffsetY = 5 * this.s;
    c.fillStyle = '#fffdf6'; c.beginPath(); c.ellipse(0, 0, 40, 38, 0, 0, 7); c.moveTo(-16, 32); c.lineTo(-2, 58); c.lineTo(12, 34); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#e8372f'; c.beginPath(); c.moveTo(-8, -24); c.lineTo(9, -25); c.lineTo(4, 7); c.lineTo(-4, 7); c.fill(); c.beginPath(); c.arc(0, 18, 6.5, 0, 7); c.fill(); c.restore();
  }
  char(c, ch, t) {
    const d = .93 + (ch.y - YMIN) / (YMAX - YMIN) * .12, walk = ch.walking, z = ch.z || 0; let pose = ch.pose;
    if (!pose) pose = walk ? (Math.floor(t * 7) % 2 ? 'walk1' : 'walk2') : (t + (ch.role === 'bear' ? 1.7 : 0)) % 3.6 < .14 ? 'blink' : 'idle';
    c.fillStyle = 'rgba(27,43,32,.32)'; c.beginPath(); c.ellipse(ch.x, ch.y - 3, 64 * d * (1 - z / 500), 11 * d, 0, 0, 7); c.fill();
    const bob = walk ? Math.abs(Math.sin(t * 22 / Math.PI * 2)) * 7 : 0, breathe = walk ? 1 : 1 + Math.sin(t * 2.4 + (ch.role === 'bear' ? 1 : 0)) * .008; let f = ch.flip; if (Math.abs(f) < .07) f = f < 0 ? -.07 : .07; // the paper turn
    c.save(); if (ch.faded) c.globalAlpha = .45; c.translate(ch.x, ch.y - z - bob); c.scale(1, breathe); drawChar(c, ch.role, pose, 0, 0, d, f, walk ? Math.sin(t * 14) * .035 : 0); c.restore();
    const ty = ch.y - z - 318 * d; c.save(); c.translate(ch.x + 6 * f, ty); c.shadowColor = 'rgba(16,26,52,.45)'; c.shadowBlur = 5 * this.s; c.shadowOffsetY = 3 * this.s; c.fillStyle = COLOR[ch.role]; c.beginPath(); c.moveTo(-38, -38); c.lineTo(38, -40); c.lineTo(38, -5); c.lineTo(11, -5); c.lineTo(0, 9); c.lineTo(-11, -5); c.lineTo(-38, -4); c.fill(); c.shadowColor = 'transparent'; c.fillStyle = '#fff'; c.font = "700 25px Mali, 'Sukhumvit Set', sans-serif"; c.textAlign = 'center'; c.fillText(NAME[ch.role], 0, -13); c.restore();
    ch.headY = ty - 46;
  }
  lantern(c, l, t) {
    const age = Math.max(0, t - (l.born ?? -99)), rise = 1 - Math.exp(-age / 6); l.px = l.x + Math.sin(t * .3 + l.p) * 26; l.py = 700 + (l.y - 700) * rise + Math.sin(t * .7 + l.p) * 8;
    const g = c.createRadialGradient(l.px, l.py, 0, l.px, l.py, 105); g.addColorStop(0, 'rgba(255,226,140,.75)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(l.px - 105, l.py - 105, 210, 210); drawSprite(c, 'lantern', l.px, l.py, 92, 115, .5, .5, Math.sin(t * .5 + l.p) * .06);
  }
}
