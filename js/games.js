// Mini-games. Each player only ever writes their own data (slice.g.d) and reads the partner's,
// so a dropped message or a slow connection can never leave the two screens disagreeing for long.
import { now, thaiParts } from './clock.js';
import { sfx } from './sfx.js';
import { img, drawChar, drawSprite, POSE, NAME, STATIONS } from './world.js';

export const h = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (v === true) e.setAttribute(k, ''); else if (v !== false && v != null) e.setAttribute(k, v); } e.append(...kids.flat().filter(x => x != null && x !== false)); return e; };
export function doll(role, pose = 'idle', cls = '') { const e = h('div', { class: `doll ${cls}`, role: 'img', 'aria-label': NAME[role] }); e.style.backgroundImage = `url(assets/${role}.webp)`; e.pose = p => { const n = POSE[p] ?? 0; e.style.backgroundPosition = `${(n % 5) * 25}% ${Math.floor(n / 5) * 100}%`; }; e.pose(pose); return e; }
const rng = s => () => (s = Math.imul(s ^ s >>> 15, 1 | s), s ^= s + Math.imul(s ^ s >>> 7, 61 | s), ((s ^ s >>> 14) >>> 0) / 4294967296);
const other = r => r === 'monkey' ? 'bear' : 'monkey';

/* ---------- หมูกระทะ ---------- */
const SLOT = { monkey: [[27, 44], [40.5, 38], [28.5, 65], [42, 69]], bear: [[73, 44], [59.5, 38], [71.5, 65], [58, 69]] };
const heat = a => 1 - Math.min(a, 60000) / 60000 * .42, GOLD = a => 2800 * heat(a), BURN = a => 5900 * heat(a);
const grill = {
  dur: 60000, goal: 36, how: 'แตะช่องว่างเพื่อวางหมู พอขึ้นลายไหม้สวยให้แตะพลิก แล้วแตะอีกทีเพื่อป้อนอีกฝ่าย ช้าไปหมูไหม้นะ',
  init: () => ({ sl: [0, 0, 0, 0], fed: 0, bn: 0 }),
  mount(c) {
    this.time = h('b', { class: 'num' }); this.meter = h('i'); this.count = h('span', { class: 'num' }); this.me = doll(c.role, 'idle'); this.you = doll(c.other, 'idle'); this.fed = {}; this.btn = {};
    const pan = h('div', { class: 'pan' }, h('img', { src: 'assets/pan.webp', alt: '' }));
    for (const r of ['monkey', 'bear']) this.btn[r] = SLOT[r].map(([x, y], i) => { const b = h('button', { class: 'slot', style: `left:${x}%;top:${y}%`, disabled: r !== c.role, 'aria-label': `ช่องที่ ${i + 1} ของ${NAME[r]}`, onpointerdown: e => { e.preventDefault(); this.tap(c, i); }, onkeydown: e => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.tap(c, i); } } }, h('img', { alt: '' }), h('em')); pan.append(b); return b; });
    const L = c.role === 'monkey' ? this.me : this.you, R = c.role === 'monkey' ? this.you : this.me; R.classList.add('flip');
    c.el.append(h('div', { class: 'bar' }, h('span', {}, 'เวลา ', this.time), h('div', { class: 'meter' }, this.meter), h('span', {}, 'ป้อนแล้ว ', this.count)), h('div', { class: 'grill' }, L, pan, R));
    this.seen = 0; this.pan = pan;
  },
  tap(c, i) {
    const t = c.t(), d = c.d; if (t < 0 || t > this.dur) return; const s = d.sl[i], sl = [...d.sl];
    if (!s) { sl[i] = [t, 0, t]; sfx.sizzle(); return c.set({ sl }); }
    const age = t - s[2];
    if (age > BURN(s[0])) { sl[i] = 0; sfx.bad(); return c.set({ sl, bn: d.bn + 1 }); }
    if (age < GOLD(s[0])) { sfx.tick(); this.btn[c.role][i].animate([{ marginLeft: '-5px' }, { marginLeft: '5px' }, { marginLeft: 0 }], 130); return; }
    if (!s[1]) { sl[i] = [s[0], 1, t]; sfx.sizzle(); return c.set({ sl }); }
    sl[i] = 0; c.set({ sl, fed: d.fed + 1 }); this.fly(this.btn[c.role][i], this.you);
  },
  fly(from, to) { const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), p = h('img', { src: 'assets/done.webp', class: 'fly', style: `left:${a.left}px;top:${a.top}px;width:${a.width}px` }); document.body.append(p); p.animate([{ transform: 'none' }, { transform: `translate(${(b.left + b.width / 2 - a.left - a.width / 2) * .5}px,${Math.min(b.top, a.top) - a.top - 70}px) rotate(160deg)`, offset: .5 }, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height * .5 - a.top}px) rotate(330deg) scale(.5)` }], { duration: 480, easing: 'ease-in-out' }).onfinish = () => { p.remove(); to.pose('eat'); sfx.munch(); setTimeout(() => to.pose('idle'), 520); }; },
  tick(c) {
    const t = Math.max(0, c.t()), p = c.p; this.time.textContent = Math.max(0, Math.ceil((this.dur - t) / 1000)); const total = c.d.fed + (p.fed || 0); this.count.textContent = `${total}/${this.goal}`; this.meter.style.width = Math.min(100, total / this.goal * 100) + '%';
    for (const r of ['monkey', 'bear']) { const sl = r === c.role ? c.d.sl : p.sl || [0, 0, 0, 0]; this.btn[r].forEach((b, i) => { const s = sl[i], im = b.firstChild; if (!s) { b.dataset.s = r === c.role ? 'empty' : 'none'; return; } const age = t - s[2], st = age > BURN(s[0]) ? 'burnt' : age > GOLD(s[0]) || s[1] ? 'done' : 'raw'; if (im.dataset.n !== st) { im.src = `assets/${st}.webp`; im.dataset.n = st; } b.dataset.s = age > BURN(s[0]) ? 'burnt' : age > GOLD(s[0]) ? 'ready' : 'cook'; b.lastChild.textContent = age > BURN(s[0]) ? 'ไหม้' : age > GOLD(s[0]) ? (s[1] ? 'ป้อน' : 'พลิก') : ''; }); }
    if ((p.fed || 0) > this.seen) { this.seen = p.fed; this.fly(this.btn[c.other][0], this.me); }
    if (t >= this.dur) c.finish();
  },
  result(c) { const a = c.d.fed, b = c.p.fed || 0, n = a + b, x = c.d.bn + (c.p.bn || 0); return [`${n} ชิ้น`, n >= 54 ? 'อิ่มจนเดินไม่ไหวทั้งคู่' : n >= this.goal ? 'อิ่มพอดี ไปเดินย่อยกัน' : n >= 18 ? 'รองท้องไว้ก่อน เดี๋ยวมาเตาสอง' : 'ยังหิวอยู่เลย ขออีกเตา', `คุณป้อน${NAME[c.other]} ${a} ชิ้น  ${NAME[c.other]}ป้อนคุณ ${b} ชิ้น  ไหม้ ${x} ชิ้น`]; },
};

/* ---------- ซิ่งตุ๊กตุ๊ก ---------- */
const TW = 960, TH = 540, LANES = [372, 432, 492], TX = 230, SPEED = .36;
const tuk = {
  dur: 50000, how: 'ครึ่งแรกลิงขับ หมีบีบแตรไล่นก ครึ่งหลังสลับกัน เก็บของฝากให้เยอะ อย่าชนกรวยกับหมาที่นอนอยู่',
  init: () => ({ ln: 1, hk: [], got: [], hit: [], ok: [] }),
  mount(c) {
    const r = rng(c.seed), L = []; let t = 3200, id = 0;
    while (t < this.dur - 1500) { const x = r(), type = x < .56 ? ['mango', 'garland', 'coconut'][Math.floor(r() * 3)] : x < .72 ? 'cone' : x < .83 ? 'dog' : 'pigeon'; if (!(t > 23800 && t < 27200)) L.push({ id: id++, t, type, lane: Math.floor(r() * 3) }); t += type === 'pigeon' ? 1700 : 620 + r() * 520; }
    this.L = L; this.y = LANES[1]; this.fx = []; this.done = new Set(); this.hk = 0; this.heard = undefined; this.gone = new Set();
    this.cv = h('canvas', { width: TW * 1.5, height: TH * 1.5, class: 'race' }); this.x = this.cv.getContext('2d');
    this.bUp = h('button', { class: 'btn', onpointerdown: e => { e.preventDefault(); this.move(c, -1); } }, 'ขึ้น'); this.bDn = h('button', { class: 'btn', onpointerdown: e => { e.preventDefault(); this.move(c, 1); } }, 'ลง'); this.bHk = h('button', { class: 'btn hot', onpointerdown: e => { e.preventDefault(); this.honk(c); } }, 'บีบแตร');
    this.say = h('p', { class: 'say' }); c.el.append(this.cv, h('div', { class: 'pads' }, this.bUp, this.bDn, this.bHk), this.say);
  },
  driver: t => t < 25500 ? 'monkey' : 'bear',
  key(c, code) { if (code === 'ArrowUp' || code === 'KeyW') this.move(c, -1); else if (code === 'ArrowDown' || code === 'KeyS') this.move(c, 1); else if (code === 'Space' || code === 'KeyE' || code === 'Enter') this.honk(c); else return false; return true; },
  move(c, v) { if (!c.solo && this.driver(c.t()) !== c.role) return; const ln = Math.max(0, Math.min(2, c.d.ln + v)); if (ln !== c.d.ln) { c.set({ ln }); sfx.tick(); } },
  honk(c) { const t = c.t(); if (!c.solo && this.driver(t) === c.role || t < 0 || t - (c.d.hk.at(-1) ?? -999) < 350) return; c.set({ hk: [...c.d.hk, Math.round(t)].slice(-6) }); sfx.honk(); this.hk = performance.now(); },
  tick(c) {
    const t = c.t(), drv = this.driver(t), mine = c.solo || drv === c.role, d = c.d, p = c.p, x = this.x, n = performance.now();
    this.bUp.hidden = this.bDn.hidden = !mine; this.bHk.hidden = mine && !c.solo; this.say.textContent = c.solo ? 'เล่นคนเดียว: ขับเองบีบแตรเอง' : mine ? `คุณขับ ${NAME[c.other]}คอยบีบแตรไล่นก` : `${NAME[c.other]}ขับ คุณบีบแตรเมื่อเห็นฝูงนก`;
    const lane = mine ? d.ln : p.ln ?? 1, honks = c.solo ? d.hk : [...d.hk, ...(p.hk || [])]; this.y += (LANES[lane] - this.y) * .22;
    const lastHonk = Math.max(-9999, ...honks); if (lastHonk > (this.heard ?? -9999)) { if (this.heard !== undefined && !d.hk.includes(lastHonk)) { sfx.honk(); this.hk = n; } this.heard = lastHonk; }
    if (mine) for (const o of this.L) { // whoever is driving is the referee for this half
      if (this.done.has(o.id) || this.driver(o.t) !== drv && !c.solo) continue;
      if (o.type === 'pigeon') { if (t < o.t + 260) continue; this.done.add(o.id); if (honks.some(k => k > o.t - 2300 && k < o.t + 120)) { c.set({ ok: [...d.ok, o.id] }); } else { c.set({ hit: [...c.d.hit, o.id] }); } }
      else if (t >= o.t) { if (t > o.t + 160) { this.done.add(o.id); continue; } if (o.lane !== lane) continue; this.done.add(o.id); const bad = o.type === 'cone' || o.type === 'dog'; c.set(bad ? { hit: [...c.d.hit, o.id] } : { got: [...c.d.got, o.id] }); }
    }
    const got = new Set([...c.d.got, ...(p.got || [])]), hit = new Set([...c.d.hit, ...(p.hit || [])]);
    for (const id of [...got, ...hit]) if (!this.gone.has(id)) { this.gone.add(id); const g = got.has(id); this.fx.push({ t: n, s: g ? '+1' : 'โอ๊ย', c: g ? '#ffd957' : '#ff6a5c' }); g ? sfx.pop() : sfx.bad(); }
    /* draw */
    x.setTransform(1.5, 0, 0, 1.5, 0, 0); const night = thaiParts().min > 1100 || thaiParts().min < 370, m = night ? '-night' : '-day', k = Math.max(0, t) * SPEED;
    const g = x.createLinearGradient(0, 0, 0, 330); g.addColorStop(0, night ? '#10174a' : '#3b82bf'); g.addColorStop(1, night ? '#a45a92' : '#ffe0b0'); x.fillStyle = g; x.fillRect(0, 0, TW, TH);
    const bw = 1430; for (let i = -1; i < 2; i++) x.drawImage(img['back' + m], i * bw - (k * .25) % bw + bw * .0, -66, bw + 1, 385);
    for (let i = -1; i < 2; i++) x.drawImage(img['wave2' + m], i * 1600 - (k * .6) % 1600, 262, 1604, 62);
    x.fillStyle = night ? '#1f7448' : '#48b454'; x.fillRect(0, 306, TW, 30); x.fillStyle = night ? '#565a78' : '#8b8fa3'; x.fillRect(0, 330, TW, 184); x.fillStyle = night ? '#cfcde4' : '#f7f1e0'; x.fillRect(0, 326, TW, 7); x.fillRect(0, 511, TW, 7); x.fillStyle = night ? '#1f7448' : '#2f9446'; x.fillRect(0, 518, TW, 30);
    x.fillStyle = '#ffe27a'; for (let i = -1; i < 10; i++) for (const y of [398, 458]) x.fillRect(i * 120 - k % 120, y, 62, 6);
    const shake = this.fx.some(f => f.s !== '+1' && n - f.t < 320) ? Math.sin(n * .09) * 6 : 0;
    const things = this.L.filter(o => !this.gone.has(o.id)).map(o => ({ ...o, x: TX + 90 + (o.t - t) * SPEED })).filter(o => o.x > -160 && o.x < TW + 160);
    const S = { mango: [96, 70], garland: [84, 92], coconut: [84, 84], cone: [74, 82], dog: [168, 92] };
    const paint = o => { if (o.type === 'pigeon') { const hk = honks.find(q => q > o.t - 2300 && q < o.t + 120), up = hk !== undefined ? (t - hk) / 1000 : 0; for (let i = 0; i < 6; i++) { const px = o.x + (i % 2) * 54 + up * (120 + i * 60), py = 352 + i * 29 - up * up * 560 - up * 170; drawSprite(x, up > 0 && Math.floor(n / 90 + i) % 2 ? 'pigeon2' : up > 0 ? 'pigeon1' : 'pigeon1', px, py + (up ? 0 : Math.abs(Math.sin(n / 160 + i)) * -5), 72, 66, .5, .85); } } else { const [w, hh] = S[o.type]; const item = !(o.type === 'cone' || o.type === 'dog'); drawSprite(x, o.type, o.x, LANES[o.lane] + 14 + (item ? Math.sin(n / 200 + o.id) * 4 - 6 : 0), w, hh, .5, .85); } };
    things.filter(o => o.type !== 'pigeon' && LANES[o.lane] <= this.y).forEach(paint);
    x.save(); x.translate(TX + shake, this.y + 22 + Math.sin(n / 70) * 1.6); x.fillStyle = 'rgba(20,28,50,.3)'; x.beginPath(); x.ellipse(0, 0, 118, 10, 0, 0, 7); x.fill(); x.scale(.82, .82); x.drawImage(img.tuk, -165, -246, 330, 270);
    x.save(); x.beginPath(); x.rect(-116, -172, 200, 81); x.clip(); drawChar(x, other(drv), t > 0 && t < 1500 ? 'joy' : 'idle', -62, -30, .56, 1); drawChar(x, drv, 'idle', 30, -30, .56, 1); x.restore();
    if (n - this.hk < 380) { x.strokeStyle = '#ffe27a'; x.lineWidth = 7; x.lineCap = 'round'; for (let i = 1; i < 4; i++) { x.beginPath(); x.arc(150, -70, 18 * i + (n - this.hk) / 16, -.6, .6); x.stroke(); } } x.restore();
    things.filter(o => o.type === 'pigeon' || LANES[o.lane] > this.y).forEach(paint);
    x.textAlign = 'center'; this.fx = this.fx.filter(f => n - f.t < 900); for (const f of this.fx) { const a = (n - f.t) / 900; x.globalAlpha = 1 - a * a; x.font = "600 40px Mitr, sans-serif"; x.lineWidth = 8; x.strokeStyle = '#3b2116'; x.lineJoin = 'round'; x.strokeText(f.s, TX + 60, this.y - 160 - a * 60); x.fillStyle = f.c; x.fillText(f.s, TX + 60, this.y - 160 - a * 60); x.globalAlpha = 1; }
    const lab = (s, y, z) => { x.font = `600 ${z}px Mitr, sans-serif`; x.lineWidth = z / 4; x.strokeStyle = '#3b2116'; x.strokeText(s, TW / 2, y); x.fillStyle = '#fff7e4'; x.fillText(s, TW / 2, y); };
    lab(`ของฝาก ${got.size}   ชน ${hit.size}   เหลือ ${Math.max(0, Math.ceil((this.dur - Math.max(0, t)) / 1000))}`, 42, 28);
    if (t > 23300 && t < 26600) lab(c.solo ? 'ครึ่งทางแล้ว' : 'สลับคนขับ!', 200, 74); const bird = this.L.find(o => o.type === 'pigeon' && o.t - t > 200 && o.t - t < 2100); if (bird && !honks.some(q => q > bird.t - 2300)) lab('นก! บีบแตร', 200, 62);
    if (t >= this.dur) c.finish();
  },
  result(c) { const g = new Set([...c.d.got, ...(c.p.got || [])]).size, b = new Set([...c.d.hit, ...(c.p.hit || [])]).size; return [`${g} ชิ้น`, b === 0 ? 'ไม่ชนอะไรเลย มือโปรทั้งคู่' : g >= 15 ? 'ของฝากเต็มคันรถ' : b > 6 ? 'ถึงปลายทางแบบกันชนหลุด' : 'ถึงที่หมายปลอดภัย', `ของฝาก ${g} ชิ้น  ชน ${b} ครั้ง  ไล่นกสำเร็จ ${c.d.ok.length + (c.p.ok || []).length} ฝูง`]; },
};

/* ---------- ใจตรงกัน ---------- */
const WHO = ['ลิง', 'หมี'];
const Q = [['คืนนี้อยากกินอะไรที่สุด', 'หมูกระทะ', 'ส้มตำไก่ย่าง', 'ชาบู', 'พิซซ่า'], ['ทริปแรกของปี 2570 ไปไหนดี', 'ทะเล', 'ภูเขา', 'ญี่ปุ่น', 'นอนอยู่บ้านด้วยกัน'], ['ใครหลับก่อนตอนวิดีโอคอล', ...WHO], ['ใครงอนเก่งกว่า', ...WHO], ['ใครตอบแชตช้ากว่า', ...WHO], ['ใครหิวบ่อยกว่า', ...WHO], ['ใครเริ่มง้อก่อน', ...WHO], ['ใครกินเผ็ดเก่งกว่า', ...WHO],
  ['เจอกันครั้งหน้าทำอะไรก่อน', 'กอด', 'ไปกินข้าว', 'ถ่ายรูป', 'นั่งมองหน้ากัน'], ['หนังคืนนี้เอาแนวไหน', 'ผี', 'รัก', 'ตลก', 'แอ็กชัน'], ['มีเวลาว่างด้วยกันหนึ่งชั่วโมง', 'วิดีโอคอล', 'เล่นเกม', 'ดูซีรีส์', 'อยู่เงียบๆ ด้วยกัน'], ['ปีหน้าอยากทำอะไรด้วยกันมากขึ้น', 'เที่ยว', 'ทำอาหาร', 'ออกกำลังกาย', 'เก็บเงิน'], ['ของกินตอนดึก', 'มาม่า', 'ขนมปังปิ้ง', 'ไอติม', 'ผลไม้'], ['เลี้ยงตัวอะไรด้วยกันดี', 'แมว', 'หมา', 'กระต่าย', 'ต้นไม้ก็พอ'],
  ['เครื่องดื่มเคาน์ดาวน์', 'ชาไทย', 'โกโก้ร้อน', 'น้ำส้ม', 'น้ำเปล่าก็พอ'], ['ใครถ่ายรูปเก่งกว่า', ...WHO], ['เช้าวันหยุดที่ดีที่สุด', 'ตื่นสาย', 'กาแฟกับขนมปัง', 'ไปตลาดเช้า', 'ออกไปวิ่ง'], ['ใครขี้หนาวกว่า', ...WHO], ['เที่ยวกรุงเทพด้วยกัน ไปไหนก่อน', 'วัดอรุณ', 'เยาวราช', 'จตุจักร', 'นั่งเรือเล่น'], ['ใครร้องเพลงดังกว่า', ...WHO]];
const quiz = {
  two: true, n: 7, how: 'คำถาม 7 ข้อ ต่างคนต่างตอบโดยไม่เห็นคำตอบอีกฝ่าย แล้วดูว่าใจตรงกันกี่ข้อ',
  init: () => ({ a: [] }),
  mount(c) { const r = rng(c.seed); this.q = Q.map(q => [r(), q]).sort((a, b) => a[0] - b[0]).slice(0, this.n).map(x => x[1]); this.i = -1; this.box = h('div', { class: 'quiz' }); c.el.append(this.box); this.next(c); },
  next(c) { this.i++; this.show = 0; if (this.i >= this.n) return c.finish(); const q = this.q[this.i]; this.note = h('p', { class: 'say' }, 'เลือกคำตอบของคุณ'); this.bs = q.slice(1).map((s, k) => h('button', { class: 'btn pick', onclick: () => { if (c.d.a[this.i] != null) return; const a = [...c.d.a]; a[this.i] = k; c.set({ a }); sfx.pop(); this.bs[k].classList.add('mine'); this.note.textContent = `รอ${NAME[c.other]}ตอบอยู่`; } }, s)); this.box.replaceChildren(h('p', { class: 'num no' }, `ข้อ ${this.i + 1} จาก ${this.n}`), h('h3', {}, q[0]), h('div', { class: 'picks' }, this.bs), this.note); },
  tick(c) { const a = c.d.a[this.i], b = (c.p.a || [])[this.i]; if (a == null && b != null) this.note.textContent = `${NAME[c.other]}ตอบแล้ว รอคุณอยู่`; if (a != null && b != null && !this.show) { this.show = performance.now(); this.bs[b].classList.add('yours'); const ok = a === b; this.note.textContent = ok ? 'ใจตรงกัน!' : `${NAME[c.other]}ตอบ "${this.q[this.i][b + 1]}"`; this.box.classList.toggle('match', ok); ok ? sfx.good() : sfx.tick(); } if (this.show && performance.now() - this.show > 2300) { this.box.classList.remove('match'); this.next(c); } },
  result(c) { const n = this.q.filter((_, i) => c.d.a[i] != null && c.d.a[i] === (c.p.a || [])[i]).length; return [`${n} / ${this.n}`, n === 7 ? 'ตรงทุกข้อ แอบดูคำตอบกันหรือเปล่า' : n >= 5 ? 'รู้ใจกันมาก' : n >= 3 ? 'ตรงบ้างต่างบ้าง กำลังดี' : 'ต่างกันสุดขั้ว ยังมีเรื่องให้คุยอีกเยอะ', 'เล่นอีกรอบได้คำถามชุดใหม่']; },
};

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
    x.textAlign = 'center'; x.fillStyle = '#c9372f'; x.font = "700 64px Mali, 'Sukhumvit Set', sans-serif"; x.fillText('ลิงกับหมี เคาน์ดาวน์ 2570', 540, 890); x.fillStyle = '#5a3a22'; x.font = "700 34px Mali, 'Sukhumvit Set', sans-serif"; const d = thaiParts(); x.fillText(`กรุงเทพฯ ${d.day} ${['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'][d.mon]} ${d.year}`, 540, 952);
    const url = cv.toDataURL('image/png'); el.append(h('img', { src: url, class: 'strip', alt: 'รูปคู่ลิงกับหมีสี่ช็อต' }), h('a', { class: 'btn', href: url, download: 'ling-mee-2570.png' }, 'เซฟรูป')); return null;
  },
};
export const DEF = { grill, tuk, quiz, lantern, photo };

/* ---------- lobby, rounds, results ---------- */
export class Games {
  constructor(app) { this.a = app; this.root = document.getElementById('panel'); }
  get me() { return this.a.slice.g; }
  get peer() { const p = this.a.peer; return p.on && p.s.g && this.me && p.s.g.id === this.me.id ? p.s.g : null; }
  open(id) { if (!DEF[id] || this.me) return; const d = DEF[id]; this.def = d; this.a.slice.g = { id, st: 'lobby', r: 0, d: d.init() }; this.root.hidden = false; this.root.dataset.g = id; sfx.good(); if (d.live) this.start({ r: 1, t0: now(), seed: 1, solo: false }); else this.lobby(); this.a.push(); }
  close() { if (!this.me) return; this.a.slice.g = null; this.root.hidden = true; this.body = null; this.a.push(); }
  shell(title) { this.body = h('div', { class: 'body' }); this.root.replaceChildren(h('div', { class: 'sheet', role: 'dialog', 'aria-label': title }, h('header', {}, h('h2', {}, title), h('button', { class: 'x', onclick: () => this.close() }, 'ปิด')), this.body)); return this.body; }
  lobby() {
    const s = STATIONS.find(s => s.id === this.me.id), b = this.shell(s.name), o = this.a.other; this.view = 'lobby'; this.wait = h('p', { class: 'say' }); this.pd = doll(o, 'idle', o === 'bear' ? 'flip' : ''); const m = doll(this.a.role, 'joy', this.a.role === 'bear' ? 'flip' : '');
    this.soloB = this.def.two ? null : h('button', { class: 'btn', onclick: () => this.start({ r: this.me.r + 1, t0: now() + 3300, seed: Math.random() * 1e9 | 0, solo: true }) }, 'เล่นคนเดียวไปก่อน'); b.append(h('p', { class: 'how' }, this.def.how), h('div', { class: 'pair' }, this.a.role === 'monkey' ? [m, this.pd] : [this.pd, m]), this.wait, this.soloB || '');
  }
  start({ r, t0, seed, solo }) {
    const g = this.me; Object.assign(g, { st: 'play', r, t0, seed, solo, d: this.def.init() }); this.view = 'play'; const self = this, a = this.a;
    this.c = { role: a.role, other: a.other, seed, solo, el: this.shell(STATIONS.find(s => s.id === g.id).name), t: () => now() - t0, get d() { return g.d; }, get p() { const p = self.peer; if (self.def.live) return p ? p.d : {}; return p && p.r === g.r && p.st !== 'lobby' ? p.d : self.keep || {}; }, get here() { return !!self.peer; }, get peerOn() { return a.peer.on; }, set(x) { Object.assign(g.d, x); a.push(); }, wish: w => a.addWish(w), finish: () => self.end() };
    this.keep = null; this.def.mount(this.c); this.count = !this.def.live && t0 > now() ? this.root.firstChild.appendChild(h('div', { class: 'num three' })) : null; a.push();
  }
  end() { if (this.view !== 'play') return; this.me.st = 'end'; this.view = 'end'; const together = this.peer || this.keep; if (together && !this.me.solo) this.a.stamp(this.me.id); this.a.push(); this.endAt = performance.now(); this.paint(); sfx.good(); }
  paint() { const b = this.shell(STATIONS.find(s => s.id === this.me.id).name); this.view = 'end'; const r = this.def.result(this.c, b); if (r) b.append(h('p', { class: 'num score' }, r[0]), h('h3', {}, r[1]), h('p', { class: 'say' }, r[2])); b.append(h('div', { class: 'pads' }, h('button', { class: 'btn hot', onclick: () => { if (this.def.live) this.start({ r: 1, t0: now(), seed: 1, solo: false }); else { this.me.st = 'lobby'; this.lobby(); this.a.push(); } } }, this.def.again || 'เล่นอีกรอบ'), h('button', { class: 'btn', onclick: () => this.close() }, 'กลับไปเดินเล่น'))); this.sig = JSON.stringify(this.c.p); }
  key(code) { return this.view === 'play' && this.def.key ? this.def.key(this.c, code) : false; }
  tick() {
    const g = this.me; if (!g) return; const p = this.peer, o = NAME[this.a.other];
    if (g.st === 'lobby') {
      const on = this.a.peer.on; this.pd.classList.toggle('away', !p); this.pd.pose(p ? 'joy' : 'idle'); this.wait.textContent = !on ? `${o}ยังไม่ออนไลน์` : !p ? `ชวน${o}แล้ว รอเดินมา` : p.solo && p.st === 'play' ? `${o}เล่นอยู่ รอจบรอบนี้แป๊บนึง` : p.st === 'end' ? `รอ${o}กดเล่นอีกรอบ` : 'พร้อมแล้ว กำลังเริ่ม';
      if (p && p.st === 'play' && !p.solo && p.r > g.r) this.start({ r: p.r, t0: this.a.net.toLocal(p.t0), seed: p.seed, solo: false });
      else if (p && p.st === 'lobby' && this.a.role === 'monkey') this.start({ r: Math.max(g.r, p.r) + 1, t0: now() + 3800, seed: Math.random() * 1e9 | 0, solo: false });
      return;
    }
    if (g.st === 'play') { const q = this.c.p; if (this.peer && q !== this.keep && q.constructor === Object && Object.keys(q).length) this.keep = q; if (this.count) { const n = Math.ceil((g.t0 - now()) / 1000); if (n > 0) { const s = String(Math.min(3, n)); if (this.count.textContent !== s) { this.count.textContent = s; sfx.tick(); } } else { this.count.remove(); this.count = null; sfx.good(); } } this.def.tick(this.c); return; }
    if (g.st === 'end' && performance.now() - this.endAt < 5000 && !this.def.live && this.sig !== JSON.stringify(this.c.p)) this.paint();
  }
}
