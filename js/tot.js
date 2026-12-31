// This or That: six rounds of choosing at the same time, then six of guessing each other's pick.
import { sfx } from './sfx.js?v=2';
import { NAME } from './world.js?v=2';
import { h, doll, rng, shuffle, other } from './ui.js?v=2';

// [picture, label, picture, label]; pictures are cells of assets/icons.webp (8 x 4)
const PAIR = [[0, 'ทะเล', 1, 'ภูเขา'], [2, 'แมว', 3, 'หมา'], [4, 'ชาเย็น', 5, 'กาแฟร้อน'], [6, 'วันฝนตก', 7, 'วันแดดออก'], [8, 'เค้ก', 9, 'ไอติม'], [10, 'วิดีโอคอล', 11, 'แชตทั้งวัน'], [12, 'นอนดึก', 13, 'ตื่นเช้า'], [14, 'ดูหนัง', 15, 'เล่นเกม'], [16, 'ทำกินเอง', 17, 'ออกไปกินร้าน'], [18, 'จดหมายเขียนมือ', 19, 'ของขวัญเซอร์ไพรส์'], [20, 'นั่งเครื่องบิน', 21, 'นั่งรถไฟ'], [22, 'ดอกไม้', 23, 'ช็อกโกแลต'], [24, 'ส้มตำ', 25, 'พิซซ่า'], [26, 'อยู่บ้านด้วยกัน', 27, 'ออกเที่ยว'], [28, 'หนังผี', 29, 'หนังรัก'], [30, 'ฟังเพลงด้วยกัน', 31, 'ดูรูปเก่าด้วยกัน'],
  [12, 'นอนดูดาว', 13, 'ดูพระอาทิตย์ขึ้น'], [8, 'ของหวาน', 24, 'ของเผ็ด'], [6, 'นอนฟังเสียงฝน', 0, 'นอนฟังเสียงคลื่น'], [27, 'เที่ยวแบบลุย', 17, 'เที่ยวแบบตระเวนกิน'], [2, 'ให้แมวทับแขน', 3, 'ให้หมาเลียหน้า'], [18, 'บอกรักในจดหมาย', 10, 'บอกรักในวิดีโอคอล'], [5, 'เดตร้านกาแฟ', 14, 'เดตโรงหนัง'], [31, 'ถูกถ่ายรูปทีเผลอ', 30, 'ถูกขอให้ร้องเพลง']];
const WHO = ['ใครหลับก่อนตอนวิดีโอคอล', 'ใครงอนเก่งกว่า', 'ใครตอบแชตช้ากว่า', 'ใครหิวบ่อยกว่า', 'ใครเริ่มง้อก่อน', 'ใครกินเผ็ดเก่งกว่า', 'ใครถ่ายรูปเก่งกว่า', 'ใครขี้หนาวกว่า', 'ใครร้องเพลงดังกว่า', 'ใครขี้ลืมกว่า', 'ใครบอกคิดถึงบ่อยกว่า', 'ใครเลือกร้านนานกว่า'];
const N = 12, HALF = 6;
const cell = n => { const e = h('i', { class: 'pic' }); e.style.backgroundPosition = `${n % 8 / 7 * 100}% ${Math.floor(n / 8) / 3 * 100}%`; return e; };

export const tot = {
  two: true, how: '6 ข้อแรกเลือกพร้อมกัน ดูว่าใจตรงกันไหม 6 ข้อหลังสลับกันทายใจว่าอีกฝ่ายจะเลือกอะไร',
  init: () => ({ a: [] }),
  mount(c) {
    const r = rng(c.seed), p = shuffle(PAIR, r), w = shuffle(WHO, r);
    this.q = Array.from({ length: N }, (_, i) => i === 2 || i === 5 ? { ask: w.pop(), o: ['ลิง', 'หมี'], who: true } : (([a, x, b, y]) => ({ o: [x, y], pic: [a, b] }))(p.pop()));
    this.q.forEach((q, i) => { q.about = i < HALF ? null : i % 2 ? 'bear' : 'monkey'; });
    this.dots = this.q.map(() => h('i')); this.box = h('div', { class: 'tot' }); c.el.append(h('div', { class: 'dots' }, this.dots), this.box); this.i = -1; this.next(c);
  },
  next(c) {
    this.i++; this.show = 0; if (this.i >= N) return c.finish(); const q = this.q[this.i], mine = q.about === c.role;
    const ask = q.ask || (!q.about ? 'อันไหนใช่คุณ' : mine ? 'คุณเลือกอันไหน' : `ทายสิ ${NAME[q.about]}เลือกอันไหน`);
    this.note = h('p', { class: 'say' }, !q.about ? 'เลือกเลย อีกฝ่ายยังไม่เห็น' : mine ? `ตอบตามจริงนะ ${NAME[c.other]}กำลังทายใจคุณ` : 'คิดดีๆ รู้จักกันแค่ไหน');
    this.bs = q.o.map((s, k) => h('button', { class: `tcard t${k}`, onclick: () => this.pick(c, k) }, h('b', { class: 'num' }, 'AB'[k]), q.who ? doll(['monkey', 'bear'][k], 'idle', k ? 'flip' : '') : cell(q.pic[k]), h('span', {}, s), h('div', { class: 'stand' })));
    this.box.className = 'tot'; this.box.replaceChildren(h('h3', {}, ask), h('div', { class: 'tcards' }, this.bs[0], h('em', {}, 'หรือ'), this.bs[1]), this.note); this.dots.forEach((d, k) => d.classList.toggle('at', k === this.i));
  },
  pick(c, k) { if (this.i >= N || c.d.a[this.i] != null) return; const a = [...c.d.a]; a[this.i] = k; c.set({ a }); sfx.pop(); this.bs[k].classList.add('mine'); this.stand(k, c.role); },
  stand(k, role) { this.bs[k].lastChild.append(doll(role, 'joy', role === 'bear' ? 'flip' : '')); },
  key(c, code) { const k = ['ArrowLeft', 'KeyA', 'Digit1'].includes(code) ? 0 : ['ArrowRight', 'KeyD', 'KeyB', 'Digit2'].includes(code) ? 1 : -1; if (k < 0) return false; this.pick(c, k); return true; },
  tick(c) {
    if (this.i >= N) return; const q = this.q[this.i], a = c.d.a[this.i], b = (c.p.a || [])[this.i], o = NAME[c.other];
    if (b == null && a != null) this.note.textContent = c.peerOn ? `รอ${o}เลือกอยู่` : `${o}หลุดไป รอกลับมาแป๊บนึง`; else if (a == null && b != null) this.note.textContent = `${o}เลือกแล้ว รอคุณอยู่`;
    if (a != null && b != null && !this.show) {
      this.show = performance.now(); const ok = a === b; this.stand(b, c.other); this.bs[b].classList.add('yours'); this.box.classList.add('open', ok ? 'match' : 'miss'); this.dots[this.i].className = ok ? 'ok' : 'no';
      const g = q.about && other(q.about), truth = q.about && q.o[q.about === c.role ? a : b]; this.note.textContent = !q.about ? (ok ? 'ใจตรงกัน!' : 'คนละใจ ไว้ผลัดกันเลือก') : ok ? `${NAME[g]}ทายถูก!` : `${NAME[g]}ทายผิด ${NAME[q.about]}เลือก "${truth}"`; ok ? sfx.good() : sfx.tick();
    }
    if (this.show && performance.now() - this.show > 2500) this.next(c);
  },
  result(c) {
    const p = c.p.a || [], hit = f => this.q.filter((q, i) => f(q) && c.d.a[i] != null && c.d.a[i] === p[i]).length, m = hit(q => !q.about), mk = hit(q => q.about === 'bear'), br = hit(q => q.about === 'monkey'), n = m + mk + br;
    return [`${n} / ${N}`, n === N ? 'ตรงทุกข้อ แอบดูคำตอบกันหรือเปล่า' : n >= 9 ? 'รู้ใจกันมาก' : n >= 6 ? 'ตรงบ้างต่างบ้าง กำลังดี' : 'ต่างกันสุดขั้ว ยังมีเรื่องให้คุยอีกเยอะ', `ใจตรงกัน ${m} จาก ${HALF}\nลิงทายใจหมีถูก ${mk} จาก 3\nหมีทายใจลิงถูก ${br} จาก 3`];
  },
};
