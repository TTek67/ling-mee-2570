import { sfx } from './sfx.js?v=7';
import { NAME } from './world.js?v=7';
import { h, rng } from './ui.js?v=7';

/* ---------- ใจตรงกัน ---------- */
const WHO = ['ลิง', 'หมี'];
const Q = [['คืนนี้อยากกินอะไรที่สุด', 'หมูกระทะ', 'ส้มตำไก่ย่าง', 'ชาบู', 'พิซซ่า'], ['ทริปแรกของปี 2570 ไปไหนดี', 'ทะเล', 'ภูเขา', 'ญี่ปุ่น', 'นอนอยู่บ้านด้วยกัน'], ['ใครหลับก่อนตอนวิดีโอคอล', ...WHO], ['ใครงอนเก่งกว่า', ...WHO], ['ใครตอบแชตช้ากว่า', ...WHO], ['ใครหิวบ่อยกว่า', ...WHO], ['ใครเริ่มง้อก่อน', ...WHO], ['ใครกินเผ็ดเก่งกว่า', ...WHO],
  ['เจอกันครั้งหน้าทำอะไรก่อน', 'กอด', 'ไปกินข้าว', 'ถ่ายรูป', 'นั่งมองหน้ากัน'], ['หนังคืนนี้เอาแนวไหน', 'ผี', 'รัก', 'ตลก', 'แอ็กชัน'], ['มีเวลาว่างด้วยกันหนึ่งชั่วโมง', 'วิดีโอคอล', 'เล่นเกม', 'ดูซีรีส์', 'อยู่เงียบๆ ด้วยกัน'], ['ปีหน้าอยากทำอะไรด้วยกันมากขึ้น', 'เที่ยว', 'ทำอาหาร', 'ออกกำลังกาย', 'เก็บเงิน'], ['ของกินตอนดึก', 'มาม่า', 'ขนมปังปิ้ง', 'ไอติม', 'ผลไม้'], ['เลี้ยงตัวอะไรด้วยกันดี', 'แมว', 'หมา', 'กระต่าย', 'ต้นไม้ก็พอ'],
  ['เครื่องดื่มเคาน์ดาวน์', 'ชาไทย', 'โกโก้ร้อน', 'น้ำส้ม', 'น้ำเปล่าก็พอ'], ['ใครถ่ายรูปเก่งกว่า', ...WHO], ['เช้าวันหยุดที่ดีที่สุด', 'ตื่นสาย', 'กาแฟกับขนมปัง', 'ไปตลาดเช้า', 'ออกไปวิ่ง'], ['ใครขี้หนาวกว่า', ...WHO], ['เที่ยวกรุงเทพด้วยกัน ไปไหนก่อน', 'วัดอรุณ', 'เยาวราช', 'จตุจักร', 'นั่งเรือเล่น'], ['ใครร้องเพลงดังกว่า', ...WHO]];
export const quiz = {
  two: true, n: 7, how: 'คำถาม 7 ข้อ ต่างคนต่างตอบโดยไม่เห็นคำตอบอีกฝ่าย แล้วดูว่าใจตรงกันกี่ข้อ',
  init: () => ({ a: [] }),
  mount(c) { const r = rng(c.seed); this.q = Q.map(q => [r(), q]).sort((a, b) => a[0] - b[0]).slice(0, this.n).map(x => x[1]); this.i = -1; this.box = h('div', { class: 'quiz' }); c.el.append(this.box); this.next(c); },
  next(c) { this.i++; this.show = 0; if (this.i >= this.n) return c.finish(); const q = this.q[this.i]; this.note = h('p', { class: 'say' }, 'เลือกคำตอบของคุณ'); this.bs = q.slice(1).map((s, k) => h('button', { class: 'btn pick', onclick: () => { if (c.d.a[this.i] != null) return; const a = [...c.d.a]; a[this.i] = k; c.set({ a }); sfx.pop(); this.bs[k].classList.add('mine'); this.note.textContent = `รอ${NAME[c.other]}ตอบอยู่`; } }, s)); this.box.replaceChildren(h('p', { class: 'num no' }, `ข้อ ${this.i + 1} จาก ${this.n}`), h('h3', {}, q[0]), h('div', { class: 'picks' }, this.bs), this.note); },
  tick(c) { const a = c.d.a[this.i], b = (c.p.a || [])[this.i]; if (a == null && b != null) this.note.textContent = `${NAME[c.other]}ตอบแล้ว รอคุณอยู่`; if (a != null && b != null && !this.show) { this.show = performance.now(); this.bs[b].classList.add('yours'); const ok = a === b; this.note.textContent = ok ? 'ใจตรงกัน!' : `${NAME[c.other]}ตอบ "${this.q[this.i][b + 1]}"`; this.box.classList.toggle('match', ok); ok ? sfx.good() : sfx.tick(); } if (this.show && performance.now() - this.show > 2300) { this.box.classList.remove('match'); this.next(c); } },
  result(c) { const n = this.q.filter((_, i) => c.d.a[i] != null && c.d.a[i] === (c.p.a || [])[i]).length; return [`${n} / ${this.n}`, n === 7 ? 'ตรงทุกข้อ แอบดูคำตอบกันหรือเปล่า' : n >= 5 ? 'รู้ใจกันมาก' : n >= 3 ? 'ตรงบ้างต่างบ้าง กำลังดี' : 'ต่างกันสุดขั้ว ยังมีเรื่องให้คุยอีกเยอะ', 'เล่นอีกรอบได้คำถามชุดใหม่']; },
};
