import { TARGET, now, thai, thaiParts, pad, syncClock, rehearsal } from './clock.js?v=8';
import { Net } from './net.js?v=8';
import { sfx, unlock, toggle, soundOn } from './sfx.js?v=8';
import { World, STATIONS, NAME, W, YMIN, YMAX, load, loadGames } from './world.js?v=8';
import { Fireworks } from './fireworks.js?v=8';
import { Games } from './games.js?v=8';
import { h, doll } from './ui.js?v=8';
import { Finale } from './finale.js?v=8';
import { memoryKey, setMemoryKey } from './memory.js?v=8';

const $ = id => document.getElementById(id), rid = (n = 6) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('lm70.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('lm70.' + k, JSON.stringify(v)); } catch {} } };
const hash = new URLSearchParams(location.hash.slice(1)), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const room = hash.get('r') || store.get('room') || rid(18); store.set('room', room);
const saved = store.get('save.' + room, {}); setMemoryKey(hash.get('m')); // the key that opens the couple's photos
addEventListener('hashchange', () => { const q = new URLSearchParams(location.hash.slice(1)), r = q.get('r'); if (setMemoryKey(q.get('m'))) { toast('ปลดล็อกรูปของเราแล้ว'); app.push(); } if (r && r !== room) location.reload(); else if (app.joined) history.replaceState(null, '', location.pathname + location.search); });

const app = {
  role: null, joined: false, slice: { g: null, lan: saved.lan || [], done: saved.done || {}, em: null, hold: 0, say: null, fw: [] }, peer: { on: false, away: false, last: 0, s: { lan: saved.plan || [] } },
  get other() { return this.role === 'monkey' ? 'bear' : 'monkey'; },
  push() { if (!pushT) pushT = setTimeout(() => { pushT = 0; sendFull(); }, 45); },
  addWish(w) { this.slice.lan = [...this.slice.lan, { k: rid(), w }].slice(-6); keep(); this.push(); },
  stamp(id) { this.slice.done[id] = 1; keep(); },
};
let pushT = 0, last = '', lastFull = 0;
const keep = () => store.set('save.' + room, { lan: app.slice.lan, done: app.slice.done, plan: app.peer.s.lan || [] });
const mk = (role, x) => ({ role, x, y: 800, z: 0, vz: 0, dir: role === 'monkey' ? 1 : -1, flip: role === 'monkey' ? 1 : -1, walking: false, pose: null, until: 0, jumps: 0 });
let me, you, goal = null, near = null, celebrated = false, seenFw = new Set(), hearts = 0, lastShow = -1, warned = new Set();
const world = new World($('c')), fire = new Fireworks(), games = new Games(app), finale = new Finale($('finale'), $('finaleBack'), calm), lamps = new Map(), keys = new Set(), stick = { x: 0, y: 0 };

/* ---------- online ---------- */
const pos = () => [Math.round(me.x), Math.round(me.y), me.dir, me.walking ? 1 : 0, me.jumps];
let leaving = false, goneSid = '', goneAt = -1e9;
function sendFull() { if (!app.joined || leaving) return; lastFull = performance.now(); net.send('f', app.role, { ...app.slice, mk: memoryKey() || undefined, pos: pos(), away: document.hidden ? 1 : 0 }); }
const present = {};
function onMessage(m) {
  present[m.o] = { t: performance.now(), sid: m.i };
  if (!app.joined) return paintRoles();
  if (m.o === app.role) { // two people picked the same animal: the later arrival gives way
    if (net.born <= m.b) return;
    if (!app.peer.on) { setRole(app.other); toast(`มี${NAME[m.o]}อยู่ในห้องแล้ว คุณเลยเป็น${NAME[app.role]}`); } else if (!warned.has('full')) { warned.add('full'); toast(`ห้องนี้มีครบคู่แล้ว ถ้าเปิดไว้หลายแท็บ ปิดแท็บเก่าก่อนนะ`, null, 9000); }
    return;
  }
  if (m.k !== 'x' && m.i === goneSid && performance.now() - goneAt < 3000) return; // stragglers sent just before a goodbye
  const p = app.peer, was = p.on; p.last = performance.now();
  if (m.k === 'x') { goneSid = m.i; goneAt = performance.now(); if (!was) return; p.on = false; p.s = { ...p.s, g: null, hold: 0 }; toast(`${NAME[app.other]}ออกไปแล้ว`); return; }
  if (!was) { p.on = true; toast(`${NAME[app.other]}มาแล้ว!`); sfx.chime(); app.push(); }
  if (m.k === 'p') return place(m.d);
  if (m.k === 'o') return games.onOps(m.d);
  const old = p.s, s = p.s = m.d; p.away = !!s.away; if (s.mk && !memoryKey() && setMemoryKey(s.mk)) toast('ได้กุญแจรูปความทรงจำแล้ว'); place(s.pos); if (!was) Object.assign(you, { x: you.tx, y: you.ty });
  if (s.em && s.em.k !== old.em?.k && (was || now() - s.em.t < 4000)) emote(you, s.em.a);
  if (s.say && s.say.k !== old.say?.k && was) speak('bubPeer', s.say.t);
  if (s.hold && !old.hold && !app.slice.hold) toast(`${NAME[app.other]}ขอจับมือ`, ['จับมือ', () => act('hold')]);
  if (s.g && s.g.id !== old.g?.id && !app.slice.g) { const st = STATIONS.find(x => x.id === s.g.id); if (st) toast(`${NAME[app.other]}ชวน${st.go || st.name}`, ['ไปเลย', () => walkTo(st, true)], 20000); }
  if (JSON.stringify(s.lan) !== JSON.stringify(old.lan)) keep();
  for (const f of s.fw || []) if (!seenFw.has(f.k)) { seenFw.add(f.k); if (was) setTimeout(() => boom(f), f.d || 0); }
  if (s.fin && s.fin.k !== old.fin?.k && was) { const t0 = net.toLocal(s.fin.t0); if (finale.open) later = t0; else askFire(t0); }
}
function place(a) { if (!a) return; you.tx = a[0]; you.ty = a[1]; you.tdir = a[2]; you.tw = a[3]; if (a[4] > you.jumps && you.jumps >= 0 && you.z === 0 && you.ready) { you.vz = 560; } you.jumps = a[4]; you.ready = true; }
const net = app.net = new Net(room, onMessage, () => {});
setInterval(() => { if (!app.joined) return; const s = pos().join(); if (s !== last) { last = s; net.send('p', app.role, pos()); } if (performance.now() - lastFull > 1000) sendFull(); }, 90);
addEventListener('pagehide', () => { if (app.joined) { leaving = true; net.leave(); } }); addEventListener('pageshow', () => { leaving = false; });
document.addEventListener('visibilitychange', () => sendFull());

const link = () => `${location.origin}${location.pathname}${rehearsal ? location.search : ''}#r=${room}&as=${app.other}${memoryKey() ? `&m=${memoryKey()}` : ''}`;
async function share() {
  const url = link(); if (matchMedia('(pointer:coarse)').matches && navigator.share) { try { await navigator.share({ title: 'ลิงกับหมี เคาน์ดาวน์ 2570', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(`คัดลอกลิงก์แล้ว ส่งให้${NAME[app.other]}ได้เลย`); } catch { prompt('คัดลอกลิงก์นี้ส่งให้แฟน', url); }
}

/* ---------- small things on screen ---------- */
function toast(text, action, ms = 5000) { const t = h('div', { class: 'toast' }, h('span', {}, text), action ? h('button', { class: 'btn hot small', onclick: () => { t.remove(); action[1](); } }, action[0]) : null); const box = $('toasts'); while (box.children.length > 2) box.firstChild.remove(); box.append(t); setTimeout(() => t.remove(), action ? Math.max(ms, 12000) : ms); }
function speak(id, text) { const b = $(id); b.textContent = text; b.hidden = false; clearTimeout(b.t); b.t = setTimeout(() => b.hidden = true, 7500); sfx.pop(); if (id === 'bubPeer' && (app.slice.g || finale.open)) toast(`${NAME[app.other]}: ${text}`); }
function emote(ch, a) { if (a === 'heart') { ch.pose = 'shy'; world.burst('heart', ch.x, ch.y - 240, 9); sfx.heart(); } else if (a === 'wave') { ch.pose = 'wave'; sfx.pop(); } else if (a === 'joy') ch.pose = 'joy'; ch.until = performance.now() + (a === 'joy' ? 6000 : 1900); }
function act(a) {
  if (a === 'chat') { const f = $('chat'); f.hidden = !f.hidden; if (!f.hidden) f.firstChild.focus(); return; }
  if (a === 'jump') { if (me.z === 0) { me.vz = 560; me.jumps++; sfx.jump(); } return; }
  if (a === 'hold') { app.slice.hold = app.slice.hold ? 0 : 1; goal = null; if (app.slice.hold && !app.peer.s.hold) toast(app.peer.on ? `ยื่นมือรอ${NAME[app.other]}แล้ว` : `${NAME[app.other]}ยังไม่มา แต่ยื่นมือรอได้`); app.push(); return; }
  app.slice.em = { k: rid(), a, t: now() }; emote(me, a); app.push();
}
function walkTo(st, open) { $('cards').classList.remove('open'); if (app.slice.g) return; app.slice.hold = 0; goal = { x: st.x, y: 800, fast: true, then: open ? () => enter(st) : null }; }
function enter(st) {
  if (st.id === 'fire') { if (thai() < TARGET) return toast('ตรงนี้เก็บไว้นั่งดูพลุตอน 00:00 ด้วยกันนะ'); const t0 = now() + 7000; app.slice.fin = { k: rid(), t0 }; app.push(); return replay(t0); }
  if (TARGET - thai() > 0 && TARGET - thai() < 30000) return toast('ใกล้เที่ยงคืนแล้ว อยู่ด้วยกันตรงนี้ก่อน');
  document.querySelectorAll('.toast .btn').forEach(b => b.parentNode.remove()); app.slice.hold = 0; games.open(st.id);
}
function launch(u, v, c, r = 1, d = 0) { const f = { k: rid(), u: +u.toFixed(3), v: +v.toFixed(3), c, r, d }; seenFw.add(f.k); app.slice.fw = [...app.slice.fw, f].slice(-10); setTimeout(() => boom(f), d); app.push(); }
const boom = f => finale.open ? finale.tap(f) : fire.launch(f.u, f.v, f.c, f.r);

/* ---------- 00:00 under the tree ---------- */
let seen = !rehearsal && store.get('fin', false), want = null, later = 0; // later: an invitation that came while this side was still watching
const live = () => (thai() - TARGET) / 1000;
function replay(t0) { if (finale.failed || finale.open) return; if (app.slice.g) games.close(); goal = null; keys.clear(); want = () => (now() - t0) / 1000; finale.warm(); }
function showFinale(start) { want = null; $('big').hidden = true; $('chat').hidden = true; $('hud').hidden = true; document.querySelectorAll('.toast').forEach(b => b.remove()); goal = null; keys.clear(); stick.x = stick.y = 0; finale.show(start); }
const askFire = t0 => toast(`${NAME[app.other]}ชวนดูพลุใต้ต้นไม้`, ['ไปนั่งด้วย', () => replay(t0)], 20000);
function leaveFinale() { finale.hide(); seen = true; if (!rehearsal) store.set('fin', true); $('hud').hidden = false; hud(); if (later && now() - later < 70000) askFire(later); later = 0; }
$('finaleBack').onclick = () => { leaveFinale(); toast('แตะท้องฟ้าจุดพลุต่อได้เลย'); };
$('finale').addEventListener('pointerdown', e => { unlock(); if (e.target.closest('button') || finale.start() < 0) return; launch(e.clientX / innerWidth, e.clientY / innerHeight, Math.floor(Math.random() * 7), .7 + Math.random() * .8); });

/* ---------- controls ---------- */
const MOVE = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
addEventListener('keydown', e => {
  unlock(); if (finale.open) { if (e.code === 'Escape' && !$('finaleBack').hidden) leaveFinale(); return; } if (!app.joined || e.metaKey || e.ctrlKey || e.altKey) return; if (/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.code === 'Escape') { e.target.blur(); $('chat').hidden = true; } return; }
  if (app.slice.g) { if (e.code === 'Escape') games.close(); else if (games.key(e.code)) e.preventDefault(); return; }
  if (MOVE[e.code]) { keys.add(e.code); e.preventDefault(); } else if (e.repeat) return; else if (e.code === 'Space') { if (e.target.tagName === 'BUTTON') return; e.preventDefault(); act('jump'); } else if ((e.code === 'KeyE' || e.code === 'Enter' && e.target === document.body) && near) enter(near); else if (e.code === 'KeyT') { e.preventDefault(); act('chat'); }
});
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
$('c').addEventListener('pointerdown', e => {
  unlock(); $('note').hidden = true; $('cards').classList.remove('open'); if (!app.joined) return; document.activeElement?.blur?.(); const [x, y] = world.toWorld(e.clientX, e.clientY);
  for (const l of lamps.values()) if (Math.hypot(l.px - x, l.py - y) < 66) { $('note').replaceChildren(l.w, h('small', {}, `จาก${NAME[l.by]}`)); $('note').hidden = false; sfx.pop(); return; }
  if (thai() >= TARGET && y < 640) return launch((x - world.cam) / world.vw, (y - world.top) / Math.min(world.vh, 560), Math.floor(Math.random() * 5), .7 + Math.random() * .8);
  goal = { x: Math.max(70, Math.min(W - 70, x)), y: Math.max(YMIN, Math.min(YMAX, y)) };
});
$('note').onclick = () => $('note').hidden = true;
{ const s = $('stick'), k = s.firstElementChild; let id = null; const mv = e => { if (e.pointerId !== id) return; const r = s.getBoundingClientRect(); let x = (e.clientX - r.left - 62) / 46, y = (e.clientY - r.top - 62) / 46; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } stick.x = Math.abs(x) < .2 ? 0 : x; stick.y = Math.abs(y) < .3 ? 0 : y; k.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; const up = e => { if (e.pointerId !== id) return; id = null; stick.x = stick.y = 0; k.style.transform = ''; }; s.addEventListener('pointerdown', e => { unlock(); id = e.pointerId; s.setPointerCapture(id); goal = null; mv(e); }); s.addEventListener('pointermove', mv); s.addEventListener('pointerup', up); s.addEventListener('pointercancel', up); }
$('acts').addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b) { unlock(); act(b.dataset.a); if (b.dataset.a !== 'chat') b.blur(); } });
$('chat').addEventListener('submit', e => { e.preventDefault(); const i = e.target.firstElementChild, t = i.value.trim(); if (t) { app.slice.say = { k: rid(), t }; speak('bubMe', t); app.push(); } i.value = ''; i.blur(); e.target.hidden = true; });
$('mute').onclick = () => { toggle(); paintMute(); }; const paintMute = () => { $('mute').textContent = soundOn() ? 'เสียง: เปิด' : 'เสียง: ปิด'; $('mute').setAttribute('aria-pressed', String(!soundOn())); }; paintMute();
$('share').onclick = share; $('prompt').onclick = () => { unlock(); if (near) enter(near); $('prompt').blur(); }; $('cardsToggle').onclick = () => $('cards').classList.toggle('open');
const cards = STATIONS.map(s => { const b = h('button', { class: 'card', title: s.line, onclick: () => { unlock(); walkTo(s, false); b.blur(); } }, h('img', { src: `assets/${s.icon}.webp`, alt: '' }), h('b', { class: 'num' }, s.time), h('span', {}, s.short || s.name)); $('cards').append(b); return b; });

/* ---------- time ---------- */
const mins = s => { const [a, b] = s.split(':').map(Number); return a * 60 + b || 1440; };
let hot = STATIONS[0].id, hudT = 0, bigN = -1;
function hud() {
  const rem = TARGET - thai(), p = thaiParts(), post = rem <= 0, o = NAME[app.other], pr = app.peer;
  if (!post) { const s = Math.ceil(rem / 1000); $('fh').textContent = pad(Math.floor(s / 3600)); $('fm').textContent = pad(Math.floor(s / 60) % 60); $('fs').textContent = pad(s % 60); } else { $('signTitle').textContent = 'สวัสดีปีใหม่ 2570'; $('sign').classList.add('ny'); }
  $('clock').textContent = `${rehearsal ? 'ซ้อม ' : ''}กรุงเทพฯ ${pad(p.h)}:${pad(p.m)} น.`;
  const cur = post ? 'fire' : STATIONS.filter(s => mins(s.time) <= p.min).at(-1)?.id || STATIONS[0].id;
  if (cur !== hot && !post) { const s = STATIONS.find(x => x.id === cur); toast(`${s.time} น. ถึงเวลา${s.go || s.name}`, ['ไปเลย', () => walkTo(s, true)], 15000); sfx.chime(); } hot = cur;
  STATIONS.forEach((s, i) => { cards[i].classList.toggle('now', s.id === hot); cards[i].classList.toggle('done', !!app.slice.done[s.id]); });
  const silent = performance.now() - pr.last; if (pr.on && silent > (pr.away ? 30000 : 7000)) { pr.on = false; pr.s = { ...pr.s, g: null, hold: 0 }; toast(`สัญญาณ${o}หายไป กำลังรอต่อใหม่`); }
  $('dot').className = pr.on ? pr.away ? 'away' : 'on' : ''; $('whoText').textContent = !net.up ? 'กำลังเชื่อมต่อ' : pr.on ? pr.away ? `${o}สลับแอปอยู่` : `${o}ออนไลน์` : `${o}ยังไม่มา`; $('share').hidden = pr.on;
  $('acts').querySelector('[data-a=hold]').setAttribute('aria-pressed', String(!!app.slice.hold));
  if (!post && rem < 60000 && rem > 55000 && !warned.has('min')) { warned.add('min'); toast('อีกหนึ่งนาที เปิดเสียงไว้ แล้วเตรียมนั่งดูพลุด้วยกัน'); }
  if (!post && rem < 30000 && app.slice.g) { games.close(); toast('อีก 30 วินาที ไปนั่งใต้ต้นไม้กัน'); }
}
function midnight(dt) {
  const rem = TARGET - thai(), big = $('big');
  if (rem < 300000) finale.fetch();
  if (!seen && !finale.failed) { // the tree: ready a minute early, shown for the last twenty seconds; anyone who arrives late today gets it from the start
    if (rem < 70000 && rem > -864e5 && !finale.ready && !want && app.slice.g?.id !== 'boat') { if (rem < -60000) replay(now() + 7000); else finale.warm(); }
    if (rem < 20000 && rem > -60000 && finale.ready && !finale.open && !want) showFinale(live);
  }
  if (want && finale.ready && !finale.open) showFinale(want);
  if (finale.open) { if (rem <= 0 && !celebrated) { celebrated = true; if (!app.peer.on) app.push(); } if (finale.start() > 12) seen = true; return; }
  if (rem > 0 && rem <= 10000) { const n = Math.ceil(rem / 1000); if (n !== bigN) { bigN = n; big.hidden = false; big.textContent = n; big.classList.remove('hit'); void big.offsetWidth; big.classList.add('hit'); sfx.tick(); } return; }
  if (rem > 0) return; big.hidden = true; const past = -rem;
  if (!celebrated) { celebrated = true; if (finale.failed) setTimeout(() => { $('note').replaceChildren('ขอให้ปีนี้ เรารักกันมากๆเหมือนปีที่แล้วเลยนะ รักมากนะนิวนิว', h('small', {}, 'Happy New Year 2570')); $('note').hidden = false; }, 6000); if (past < 5000) { sfx.bell(); emote(me, 'joy'); emote(you, 'joy'); me.until = you.until = performance.now() + 14000; if (!calm) world.confetti(180); hud(); } }
  const step = past < 100000 ? 460 : past < 3600e3 ? 3400 : 9000, i = Math.floor(past / step); // same clock, same numbers, same show on both screens
  if (i !== lastShow) { lastShow = i; const r = n => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; fire.launch(.06 + r(1) * .88, .08 + r(2) * .5, Math.floor(r(3) * 5), .5 + r(4), past < 100000 ? i % 2 === 0 : false); if (past < 60000 && i % 12 === 0 && !calm) world.confetti(26); }
}

/* ---------- frame ---------- */
function lampsSync() {
  const all = [...app.slice.lan.map(l => ({ ...l, by: app.role })), ...(app.peer.s.lan || []).map(l => ({ ...l, by: app.other }))], ids = new Set(all.map(l => l.k));
  for (const l of all) if (!lamps.has(l.k)) { let n = 7; for (const ch of l.k) n = (n * 31 + ch.charCodeAt(0)) >>> 0; lamps.set(l.k, { ...l, x: 240 + n % 2700, y: 270 + (n >> 5) % 190, p: n % 7, born: performance.now() / 1000 - (lampsReady ? 0 : 99) }); if (lampsReady) { const L = lamps.get(l.k); L.x = Math.max(200, Math.min(W - 200, me.x + (n % 640) - 320)); } }
  for (const k of lamps.keys()) if (!ids.has(k)) lamps.delete(k); lampsReady = true;
}
let lampsReady = false, prev = 0;
function moveMe(dt) {
  let x = stick.x, y = stick.y, sp = 330; for (const k of keys) { x += MOVE[k][0]; y += MOVE[k][1]; } if (app.slice.g) x = y = 0;
  if (x || y) goal = null; else if (goal) { const dx = goal.x - me.x, dy = goal.y - me.y; if (Math.abs(dx) < 7 && Math.abs(dy) < 5) { const f = goal.then; if (goal.face) me.dir = goal.face; goal = null; f?.(); } else { if (goal.fast) sp = Math.max(330, Math.min(900, Math.abs(dx) * 2.4)); x = Math.abs(dx) < 7 ? 0 : Math.sign(dx) * Math.min(1, Math.abs(dx) / 24 + .25); y = Math.abs(dy) < 5 ? 0 : Math.sign(dy) * .9; } }
  x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y)); me.walking = !!(x || y); if (me.walking && !goal && app.slice.hold) { app.slice.hold = 0; app.push(); }
  me.x = Math.max(70, Math.min(W - 70, me.x + x * sp * dt)); me.y = Math.max(YMIN, Math.min(YMAX, me.y + y * 130 * dt)); if (x) me.dir = Math.sign(x);
  if (me.walking && me.z === 0) { me.st = (me.st || 0) + dt; if (me.st > .3) { me.st = 0; sfx.step(); } }
}
function physics(ch, dt) { if (ch.vz || ch.z) { ch.z += ch.vz * dt; ch.vz -= 1700 * dt; if (ch.z <= 0) ch.z = ch.vz = 0; } ch.flip += (ch.dir - ch.flip) * (1 - Math.exp(-dt * 13)); if (ch.pose && performance.now() > ch.until) ch.pose = null; }
function frame(ms) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (ms - prev) / 1000 || .016), t = ms / 1000; prev = ms;
  if (!app.joined) { world.follow(1000 + Math.sin(t * .12) * 420, dt); world.draw(t, dt, { chars: demo, fire, lanterns: [], hot: null, near: null }); return; }
  moveMe(dt); physics(me, dt);
  if (you.tx != null) { const k = 1 - Math.exp(-dt * 9), dx = you.tx - you.x; you.x += dx * k; you.y += (you.ty - you.y) * k; you.walking = !!you.tw || Math.abs(dx) > 14; if (!you.walking || Math.abs(dx) > 14) you.dir = Math.abs(dx) > 14 ? Math.sign(dx) : you.tdir; else you.dir = you.tdir; } physics(you, dt); you.faded = app.peer.away;
  const both = app.slice.hold && app.peer.s.hold && app.peer.on; // hand in hand: the bear walks over, then both face each other
  if (both) { const side = you.x >= me.x ? 1 : -1; if (app.role === 'bear' && !goal && Math.abs(Math.abs(me.x - you.x) - 190) > 12) goal = { x: Math.max(80, Math.min(W - 80, you.x - side * 190)), y: you.y, face: side }; if (!me.walking) me.dir = side; if (!you.walking) you.dir = -side; if (!me.walking && Math.abs(me.x - you.x) < 230 && t - hearts > 1.1) { hearts = t; world.burst('heart', (me.x + you.x) / 2, me.y - 150, 2); } }
  for (const [ch, on] of [[me, app.slice.hold], [you, app.peer.s.hold]]) if (on && !ch.walking && (!ch.pose || ch.pose === 'hold')) { ch.pose = 'hold'; ch.until = performance.now() + 120; }
  near = app.slice.g ? null : STATIONS.map(s => [Math.abs(s.x - me.x), s]).filter(a => a[0] < 165).sort((a, b) => a[0] - b[0])[0]?.[1] || null;
  const pb = $('prompt'), on = near && !goal && $('chat').hidden && Math.abs(TARGET - thai()) > 30000; pb.hidden = !on; if (on) { const s = near.id === 'fire' && thai() < TARGET ? 'เจอกันตรงนี้ตอน 00:00' : near.go || near.name; if (pb.textContent !== s) pb.textContent = s; }
  lampsSync(); midnight(dt);
  // keep both in frame when they are close
  world.follow(app.peer.on && Math.abs(me.x - you.x) < world.vw * .72 ? (me.x + you.x) / 2 : me.x, dt); if (ms - hudT > 200) { hudT = ms; hud(); } games.tick(); if (finale.open) { finale.tick(); if (finale.open) return; $('hud').hidden = false; } if (app.slice.g?.id === 'boat' && app.slice.g.st === 'play') return; // the big scenes cover this one, so it rests
  world.draw(t, dt, { chars: app.peer.on ? [me, you] : [me], fire, lanterns: [...lamps.values()], hot, near: near?.id });
  for (const [id, ch] of [['bubMe', me], ['bubPeer', you]]) { const b = $(id); if (!b.hidden) { const [x, y] = world.toScreen(ch.x, ch.headY); b.style.transform = `translate(${Math.max(8, Math.min(innerWidth - b.offsetWidth - 8, x - b.offsetWidth / 2))}px,${Math.max(8, y - b.offsetHeight - 6)}px)`; } }
}

/* ---------- way in ---------- */
let choice = hash.get('as') || store.get('role.' + room) || 'monkey'; if (!NAME[choice]) choice = 'monkey';
const invited = !!hash.get('as'); let touched = false;
const demo = [Object.assign(mk('monkey', 900), {}), Object.assign(mk('bear', 1100), {})];
const roleB = ['monkey', 'bear'].map(r => { const b = h('button', { class: 'role', role: 'radio', onclick: () => { choice = r; touched = true; unlock(); sfx.pop(); paintRoles(); } }, doll(r, r === 'monkey' ? 'wave' : 'joy', r === 'bear' ? 'flip' : ''), NAME[r], h('small')); $('roles').append(b); return b; });
function paintRoles() { const busy = r => present[r] && performance.now() - present[r].t < 4000; if (!touched && busy(choice) && !busy(choice === 'monkey' ? 'bear' : 'monkey')) choice = choice === 'monkey' ? 'bear' : 'monkey'; ['monkey', 'bear'].forEach((r, i) => { roleB[i].setAttribute('aria-checked', String(r === choice)); roleB[i].lastChild.textContent = busy(r) ? 'รออยู่ในฉากแล้ว' : ''; }); }
if (invited) $('landText').textContent = `${NAME[choice === 'monkey' ? 'bear' : 'monkey']}ชวนคุณมาเคาน์ดาวน์ริมเจ้าพระยา`; paintRoles(); const watch = setInterval(paintRoles, 1500);
function setRole(r) { app.role = r; net.prepareBye(r); store.set('role.' + room, r); const x = r === 'monkey' ? 860 : 1080; me = mk(r, x); you = mk(app.other, r === 'monkey' ? 1080 : 860); if (location.hash) history.replaceState(null, '', location.pathname + location.search); }
$('go').onclick = () => { unlock(); clearInterval(watch); setRole(choice); app.joined = true; $('landing').hidden = true; $('hud').hidden = false; world.follow(me.x, 1, true); const m = thaiParts().min; hot = STATIONS.filter(s => mins(s.time) <= m).at(-1)?.id || STATIONS[0].id; if (thai() >= TARGET) hot = 'fire'; hud(); sendFull(); sfx.good(); document.activeElement?.blur?.(); };
net.start().catch(() => toast('เบราว์เซอร์นี้เชื่อมต่อออนไลน์ไม่ได้ ลองเปิดด้วย Chrome หรือ Safari', null, 20000)); syncClock();
Promise.all([load(p => { $('go').textContent = `กำลังพับกระดาษ ${Math.round(p * 100)}%`; }), Promise.race([Promise.all(['500 17px Pridi', '600 26px Pridi', '700 17px Pridi', '400 40px Chonburi', '400 40px Sriracha'].map(f => document.fonts?.load(f, 'ลิง Ay 0123456789'))).catch(() => {}), new Promise(r => setTimeout(r, 6000))])]).then(() => { $('go').disabled = false; $('go').textContent = 'เข้าไปข้างใน'; requestAnimationFrame(frame); loadGames(); }).catch(e => { $('go').textContent = 'โหลดไม่สำเร็จ ลองรีเฟรช'; console.error(e); });
if (rehearsal) window.__app = { finale, app, world, games, fire, net, get me() { return me; }, get you() { return you; }, walkTo, act, enter };
