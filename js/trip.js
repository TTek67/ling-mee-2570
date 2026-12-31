// The river film: a boat ride through Bangkok with the couple's photos rising from the water. Nothing to play, only to watch.
// film.draw(stage, t) depends on t alone, so both screens show the same frame, and the same code records the video.
import { sfx } from './sfx.js?v=3';
import { play } from './music.js?v=3';
import { NAME } from './world.js?v=3';
import { h } from './ui.js?v=3';
import { Stage, sm, mix, mix3, rgb, spring, hash, clamp } from './stage.js?v=3';
import { put, pair, sign, words } from './cards.js?v=3';
import { print, prints, clip, poster, memoryKey } from './memory.js?v=3';

export const LEN = 163, SPRITES = ['tBridge', 'tHall', 'tMondop', 'tChedi', 'tWall', 'tSpire', 'tIcon', 'tTowA', 'tTowB', 'tTowC', 'tMaha', 'tWheel', 'tLegs', 'tCab', 'tShed', 'tFern1', 'tFern2', 'tLotus', 'tKraB', 'tKraF', 'tBulbs', 'tBird', 'tBoatB', 'tBoatF', 'mBody', 'bBody', 'mTail', 'mArm', 'mHead', 'mLook', 'bHead', 'bLook', 'tFrame', 'gTree1', 'gTree2', 'gHill', 'lantern', 'heart', 'cloudA-day', 'cloudB-day'];
const V = 1.5, T0 = 13, GAP = 6.6, END = T0 + GAP * (prints - 1), STAGE_U = 201, CLIP_AT = 125;
const SIGNS = [[9.6, 'สะพานพระราม 8', 'ออกเรือกันเลย'], [29.6, 'พระบรมมหาราชวัง', 'วันที่ใส่ชุดไทย'], [42.8, 'วัดอรุณ', 'เดินเล่น กินของอร่อย'], [62.6, 'ไอคอนสยาม', 'คาเฟ่กับช่อดอกไม้'], [75.8, 'ตึกมหานคร', 'ดอกไม้ที่ไม่มีวันเหี่ยว'], [95.6, 'เอเชียทีค', 'การ์ดหัวใจ 1 + 1 เดือน']];
const MOOD = [ // time of day along the river: top, middle and horizon of the sky, light on the paper, deep water, sun
  [0, '#d98a2b', '#f4b65a', '#ffe3a6', '#fff0d4', '#2c5a5a', '#fff1c0'], [40, '#cf6a3a', '#f59a5c', '#ffd59a', '#ffe2c4', '#274a58', '#ffe3a0'], [64, '#8a4a86', '#e8787c', '#ffb98c', '#ffd0bc', '#2a3560', '#ffc48a'],
  [86, '#3c2f7c', '#9a559c', '#f59aa0', '#e2b6d0', '#1c2450', '#ff9f96'], [106, '#161648', '#46348a', '#b0639c', '#a9a2de', '#121a40', '#ffd9a0'], [170, '#0e1140', '#2f2c7c', '#8a5096', '#9c9ade', '#0f1638', '#ffe6b4']].map(m => [m[0], ...m.slice(1).map(rgb)]);
const mood = t => { let i = 0; while (i < MOOD.length - 2 && t > MOOD[i + 1][0]) i++; const a = MOOD[i], b = MOOD[i + 1], k = sm(a[0], b[0], t); return a.slice(1).map((v, j) => mix3(v, b[j + 1], k)); };
const bend = u => 3.6 * Math.sin(u * .062) + 1.1 * Math.sin(u * .021 + 1), slope = u => (bend(u + .5) - bend(u - .5));
const along = t => { const stop = 191.5, v = V, tb = 119; if (t < tb) return v * t; const d = stop - v * tb, tau = d / v; return stop - d * Math.exp(-(t - tb) / tau); }; // glides to a stop in front of the paper theatre
const SIDE = [-1, 1, -1, 1, 1, -1, -1, -1, 1, 1, -1, -1, -1, 1, 1, 1]; // photos stand on the other side from the landmark of the moment
const OPEN = [[48, 84, -1], [78, 111, 1], [100, 132, -1], [126, 161, 1], [158, 230, -1], [182, 230, 1]], clear = (u, sd) => OPEN.some(o => o[2] === sd && u > o[0] && u < o[1]); // no trees in front of a landmark
const soft = x => .35 * Math.log(1 + Math.exp(x / .35)); // the lanterns carry a print along with the boat for a while before letting go
const LAN = [[1, .86, .52], [1, .72, .5], [1, .8, .72]];

export async function prepare(S, step = () => {}) {
  await S.load(SPRITES, p => step(p * .6)); await Promise.all(['700 60px Mali', '600 60px Mitr'].map(f => document.fonts.load(f, 'กขA1').catch(() => {})));
  SIGNS.forEach((s, i) => S.add('sign' + i, sign(s[1], s[2]))); S.add('ttl', words(['ล่องเรือความทรงจำ'], { size: 118, fill: '#fff7e4', edge: '#b8342c' })); S.add('ttl2', words(['ของลิงกับหมี'], { size: 74, fill: '#ffe08a', edge: '#5a2a1c' })); S.add('bye', words(['ไปต่อกันปีหน้านะ'], { size: 104, fill: '#fff7e4', edge: '#4a2470' }));
  let k = 0; const got = await Promise.all(Array.from({ length: prints }, async (_, i) => { try { const c = await print(i, S.maxPx < 2e6 ? 900 : 1100); if (c && !S.lost) S.add('p' + i, c); step(.6 + ++k / prints * .4); return !!c; } catch { step(.6 + ++k / prints * .4); return false; } }));
  if (!got.some(Boolean)) return { photos: false, video: null }; const po = await poster().catch(() => null); if (po && !S.lost) S.add('film', po); return { photos: true, video: await clip().catch(() => null) };
}

export function draw(S, t, o = {}) {
  const tall = clamp((1.25 - S.asp) / .8), wide = 1 - tall, sx = mix(1, .56, tall), U = along(t), night = sm(80, 108, t), dusk = sm(48, 84, t), intro = 1 - sm(0, 8.6, t), last = sm(118, 130, t);
  const [top, midc, hor, light, deep, sunC] = mood(t), pathX = u => bend(u) - bend(U), yawP = Math.atan(slope(U + 5)) * .85;
  /* camera: starts high above the river, swoops down behind the boat, then breathes with the water */
  const back = intro * 7, cy = 2.25 + intro * 7.6 + Math.sin(t * .31) * .1 + last * .5 + tall * .5, cx = bend(U - back) + Math.sin(t * .17) * .28 * wide, pitch = -.02 - intro * .36 + Math.sin(t * .23) * .008 + tall * -.05 + last * .05 + sm(20, 29, t) * (1 - sm(31, 36, t)) * .13 + sm(44, 50, t) * (1 - sm(58, 63, t)) * .05 + last * .045, yaw = yawP * (1 - last * .9) + Math.sin(t * .13) * .02;
  S.cam({ x: cx, y: cy, z: -(U - back), yaw, pitch, roll: Math.sin(t * .4) * .006 - slope(U) * .05, focus: 6.8, dof: .8 });
  const env = { wy: 0, time: t, light: light.map(v => v * 1.13), fog: hor, dens: mix(.0135, .0105, night), deep, sunC, sunX: Math.tan(.12 - yaw * .35) * .5, flakes: 1, path: mix(1, .7, night) };
  const sunY = mix(.62, -.02, sm(0, 78, t)), sunB = .16 + .36 * sm(40, 50, t); S.sky({ a: top, b: midc, c: hor, sun: night > .5 ? [.5 - yaw * 1.6, mix(.05, .66, sm(92, 120, t))] : [sunB - yaw * 1.9, sunY], sunC, glow: mix(1, .5, night) * (1 - sm(76, 86, t) * (1 - sm(94, 104, t))), disc: night > .5 ? sm(94, 104, t) : 1 - sm(72, 80, t), stars: night, time: t });
  const W = (u, x) => [bend(u) + x, -u], Y = u => -Math.atan(slope(u)) * .8, lit = .25 + night * .75;

  /* far away: clouds and layers of hills that always stay ahead */
  for (let i = 0; i < 7; i++) { const a = i / 7, x = ((a * 190 + t * .5 + i * 7) % 190) - 95; put(S, i % 2 ? 'cloudA-day' : 'cloudB-day', cx + x, 17 + hash(i) * 22, -U - 105 - hash(i + 9) * 25, .05 + hash(i + 4) * .035, { tint: mix3(hor, light, .55), a: .8, nofog: 1, bias: .6 }); }
  for (let i = -3; i <= 3; i++) put(S, 'gHill', cx + i * 43 + 9 - yaw * 20, -.4, -U - 92, .028, { tint: mix3([.75, .6, .6], light, .4) }); for (let i = -3; i <= 3; i++) put(S, 'gHill', cx + i * 37 - 14 - yaw * 14, -.3, -U - 70, .021, { tint: mix3([.85, .72, .7], light, .4) });
  /* the city grows as evening comes */
  for (let i = Math.floor((U - 4) / 9); i < (U + 92) / 9; i++) for (const sd of [-1, 1]) { const r = hash(i * 3.7 + sd), u = i * 9 + r * 5, x = sd * (17 + r * 15) * mix(1, .7, tall), g = sm(40, 120, u); if (r < .3 + g * .6) put(S, ['tTowA', 'tTowB', 'tTowC'][Math.floor(hash(i + sd * 5) * 3)], ...(p => [p[0], -.2, p[1]])(W(u, x)), .019 + r * .012, { lit, refl: 1, ry: Y(u) }); }

  landmarks(S, t, U, { W, Y, lit, sx, tall, night });
  /* both banks: layered paper ground, white curls, lace trees */
  for (let i = Math.floor((U - 1) / 2.6); i < (U + 60) / 2.6; i++) for (const sd of [-1, 1]) {
    const r = hash(i * 1.7 + sd * 3), u = i * 2.6 + r * 1.2, [x, z] = W(u, sd * (5.3 + r * 1.5) * sx), sway = Math.sin(t * .8 + i) * .02; put(S, r > .5 ? 'tFern1' : 'tFern2', x + sd * 1.4, -.04, z, .0088, { refl: 1, sway, fx: r > .3 ? 1 : -1 });
    if (i % 2 === 0) put(S, r > .5 ? 'tFern2' : 'tFern1', bend(u + 1.1) + sd * (9.4 + r) * sx + sd, .1, -(u + 1.1), .0125, { sway }); }
  for (let i = Math.floor((U - 1) / 6.2); i < (U + 78) / 6.2; i++) for (const sd of [-1, 1]) {
    const r = hash(i * 2.3 + sd * 7), u = i * 6.2 + r * 3 + (sd > 0 ? 3 : 0), [x, z] = W(u, sd * (6.6 + r * 2.2) * sx), near = 1; if (Math.abs(u - 45) < 5 || clear(u, sd)) continue;
    put(S, r > .5 ? 'gTree1' : 'gTree2', x, -.1, z, .0098 + r * .003, { refl: 1, ry: Y(u), sway: Math.sin(t * .6 + i * 2) * .018, fold: .12, fx: r > .35 ? 1 : -1, tint: mix3(light, [[1, .86, .9], [.93, .9, 1], [1, .95, .86]][i % 3 < 0 ? 0 : i % 3].map((v, j) => v * light[j]), .8) });
    if (r > .45) put(S, r > .7 ? 'gTree2' : 'gTree1', ...(p => [p[0], 0, p[1]])(W(u + 2.4, sd * (12.5 + r * 3) * mix(1, .7, tall))), .0145, { ry: Y(u), sway: Math.sin(t * .5 + i) * .014, tint: mix3(light, hor, .3) }); }
  /* strings of lights over the water, lotus, small krathongs with candles, birds */
  for (let i = Math.floor((U - 1) / 15); i < (U + 66) / 15; i++) { const u = i * 15 + 6; if (u < 58 || u > 178 || Math.abs(u - 45) < 6) continue; const [x, z] = W(u, 0); put(S, 'tBulbs', x, 6.1 + Math.sin(i) * .4, z, mix(.0165, .0115, tall), { lit: .5 + night * .5, ry: Y(u), sway: 0, rz: Math.sin(t * .7 + i) * .01 }); if (night > .1) S.card({ t: 'glow', x, y: 5, z, w: 13, h: 5, ay: .5, tint: [.5, .32, .18], a: night, glow: 1, bias: 0 }); }
  for (let i = Math.floor((U + 1.5) / 2.3); i < (U + 46) / 2.3; i++) { const r = hash(i * 5.1), sd = r > .5 ? 1 : -1, u = i * 2.3 + hash(i) * 1.6, [x, z] = W(u, sd * (2.4 + hash(i + 3) * 2.2) * mix(1, .74, tall)), b = Math.sin(t * 1.1 + i) * .03; if (i % 3 && !(night > .4 && i % 2)) put(S, 'tLotus', x, b, z, .0042 + r * .0025, { refl: 1, rz: b * .5, fx: r > .3 ? 1 : -1, near: .1 }); else { put(S, 'tKraB', x, b, z, .0034, { refl: 1 }); S.card({ t: 'glow', x, y: .5 + b, z, w: 2.1 + Math.sin(t * 7 + i) * .15, h: 2.1, ay: .5, tint: [1, .66, .28], a: .35 + night * .55, glow: 1, refl: 1, near: .05, bias: 0 }); put(S, 'tKraF', x, b, z, .0034, { refl: 1, near: .06 }); } }
  for (let i = 0; i < 9; i++) { const a = t * .5 + i * 1.3, fade = 1 - sm(52, 66, t); if (fade <= 0) break; put(S, 'tBird', cx + ((i * 9 + t * 1.7) % 60) - 30, 9 + Math.sin(a) * .8 + i % 3 * 1.7, -U - 30 - i * 3, .013, { h: 60 * .013 * (.25 + .75 * Math.abs(Math.sin(t * 6 + i * 2))), a: fade, nofog: 1 }); }
  /* sky lanterns: a few at dusk, hundreds at the end */
  const nl = Math.round(dusk * 14 + night * 26 + sm(116, 128, t) * 110); for (let i = 0; i < nl; i++) { const r = hash(i + .5), q = hash(i * 3.1 + 2), late = i >= 40, life = late ? Math.max(0, t - 114 - r * 12) * (.5 + q * .5) : (t * (.25 + q * .2) + r * 30) % 30, d = late ? 6 + q * 46 : 14 + q * 50, x = cx + (hash(i * 7.7) - .5) * (late ? 1.5 : 1.7) * (S.th * d + 4) * 1.4 + Math.sin(t * .4 + i) * .5; if (late && life <= 0) continue; const y = late ? .4 + life : 1.5 + life * .9, a = late ? sm(0, 1.4, life) : sm(0, 4, life) * (1 - sm(25, 30, life)), k = .0062 + q * .003, z = -U - d; if (late && Math.abs(x - cx) < 4.2 * sx && d < 11) continue; S.card({ t: 'glow', x, y, z, w: 2.4, h: 2.4, ay: .5, tint: [1, .62, .26], a: a * .75, glow: 1, refl: y < 7 ? 1 : 0, bias: 0 }); put(S, 'lantern', x, y, z, k, { tint: LAN[i % 3].map(v => v * 1.12), a, rz: Math.sin(t * .7 + i) * .06, refl: y < 7 ? 1 : 0, near: .01, nofog: 1 }); }

  if (o.photos !== false) for (let i = 0; i < prints; i++) memory(S, t, i, { U, tall, night, light });
  if (last > 0) theatre(S, t, { U, tall, light, night, film: o.photos !== false });

  /* the boat, always a few metres ahead of us */
  const bu = U + 6, bx = mix(W(bu, 0)[0], cx + Math.sin(yaw) * 6, last), bz = -bu, kb = mix(.0068, .0064, tall), bob = Math.sin(t * 1.15) * .035, rz = Math.sin(t * .85) * .022, look = Math.max(...SIGNS.map(s => sm(s[0] + 1.6, s[0] + 2, t) * (1 - sm(s[0] + 4.6, s[0] + 5, t))), sm(118.5, 119, t) * (1 - sm(123.6, 124, t)), sm(155, 155.5, t)), i0 = Math.round((t - T0) / GAP), turn = i0 >= 0 && i0 < prints && look < .5 ? SIDE[i0] * .8 * Math.sin(clamp((t - T0 - i0 * GAP + 3.3) / 6.6) * 3.1416) : 0, ry = -yaw, bs = { refl: 1, ry, rz, bias: 0 };
  put(S, 'tBoatB', bx, .1 + bob, bz - .3, kb, bs); for (let i = 0; i < 4; i++) S.card({ t: 'glow', x: bx + (i % 2 ? 1 : -1) * (1.5 + i * .25), y: .02, z: bz + .4 + i * .25, w: 2.4, h: .16, ay: .5, tint: [.75, .66, .5], a: .5 - i * .1, glow: 1, bias: 0 });
  pair(S, bx, .52 + bob, bz, kb, t, { look, turn, lean: .35 + sm(118, 122, t) * .7, ry, refl: 1 }); put(S, 'tBoatF', bx, .12 + bob, bz + .25, kb, bs);
  const lx = bx + Math.cos(yaw) * .98, ly = 1.78 + bob; S.card({ t: 'dot', x: lx, y: .4 + bob, z: bz - .1, w: .035, h: 1.5, tint: [.36, .2, .1], bias: 0, ry }); S.card({ t: 'glow', x: lx, y: ly, z: bz - .08, w: 2.2, h: 2.2, ay: .5, tint: [1, .7, .32], a: .4 + night * .5, glow: 1, refl: 1, bias: 0 }); put(S, 'lantern', lx, ly, bz - .06, .0042, { bias: 0, nofog: 1, ry, rz: rz * 2, tint: [1.1, 1.05, 1], refl: 1 });
  for (let i = 0; i < 26; i++) { const r = hash(i * 9.1), life = (t * (.09 + r * .06) + r) % 1, d = 2.6 + hash(i + 40) * 11, p = S.at((hash(i * 4.3) - .5) * 2.6 + life * .5 - .2, 1.25 - life * 2.5, d); put(S, 'heart', p[0], p[1], p[2], .0011 + r * .0009, { rz: t * (.5 + r) + i, rx: Math.sin(t * 1.3 + i) * .9, tint: i % 3 ? [1.3, .95, 1.05] : [1.25, 1.2, 1], a: .75 * sm(0, .1, life) * (1 - sm(.85, 1, life)), nofog: 1 }); }
  for (const x of o.hearts || []) { const z = (t - x.t) / 2.4; if (z < 0 || z > 1) continue; for (let i = 0; i < 6; i++) { const q = clamp(z * 1.3 - i * .05); put(S, 'heart', bx + (x.r === 'monkey' ? -.45 : .45) + (i - 2.5) * .16 + Math.sin(q * 7 + i) * .12, 2.5 + q * 2.4, bz + .3, .0035 + i % 3 * .0012, { a: sm(0, .08, q) * (1 - q * q), nofog: 1, bias: 0, tint: [1.2, 1, 1] }); } }

  /* words, pinned to the glass */
  const D = 1.3, stick = (n, x, y, w, a, z = {}) => { const p = S.at(x, y, D), T = S.T[n]; if (!T || a <= 0) return; const ww = w * S.th * 2 * D; S.card({ t: n, x: p[0], y: p[1], z: p[2], w: ww, h: ww * T.h / T.w, ay: .5, rx: pitch, a, tint: [1, 1, 1], bias: 0, nofog: 1, near: 1, ...z }); };
  const ta = sm(1, 2.2, t) * (1 - sm(6.6, 7.6, t)); stick('ttl', 0, .3 + (1 - sm(1, 2.6, t)) * .14, mix(.56, .92, tall), ta); stick('ttl2', 0, mix(.0, .13, tall) + (1 - sm(1.6, 3, t)) * .12, mix(.28, .54, tall), sm(1.7, 2.8, t) * (1 - sm(6.6, 7.6, t)));
  SIGNS.forEach((s, i) => { const q = t - s[0], a = sm(0, .5, q) * (1 - sm(4.9, 5.5, q)); if (a > 0) { const w = mix(.36, .72, tall), T = S.T['sign' + i]; stick('sign' + i, -1 + w + .05 - (1 - spring(q / 1.1)) * .4, mix(-.76, .82, tall), w, a, { rz: .012 }); } });
  stick('bye', 0, mix(.62, .66, tall), mix(.5, .84, tall), sm(156, 157.4, t));
  S.render(env); const dark = Math.max(1 - sm(0, 1.4, t), sm(LEN - 2, LEN - .3, t)); S.veil([.05, .04, .14], dark, .34);
}

function landmarks(S, t, U, { W, Y, lit, sx, tall, night }) {
  const w = mix(1, .72, tall), st = (n, u, x, k, o = {}) => { if (u < U - 2 || u > U + 120) return; const [a, z] = W(u, x * w); put(S, n, a, o.y ?? -.1, z, k, { lit, refl: 1, ry: Y(u), fold: .1, ...o }); };
  for (const [d, q] of [[.9, .5], [.45, .7], [0, 1]]) st('tBridge', 45 + d, -8.5, .037, { fold: 0, tint: [q, q, q * 1.05], ry: Y(45) }); // three sheets thick, so the deck has an underside as we pass below
  st('tHall', 82, -14.5, .023); st('tMondop', 79, -8.6, .0225); st('tChedi', 85, -22.5, .03); st('tChedi', 77.5, -13.2, .0185); st('tHall', 88, -30, .02); for (let i = 0; i < 3; i++) st('tWall', 76 + i * .2, -12 - i * 13, .0148, { y: 0 });
  st('tSpire', 108, 15.5, .0385); st('tSpire', 104, 8.9, .0165); st('tSpire', 112, 9.6, .0185); st('tSpire', 105, 21, .0185); st('tSpire', 113, 22.5, .02); st('tWall', 102.5, 14.6, .0165, { y: 0 });
  st('tTowA', 140, -24, .036); st('tTowB', 137, -14.5, .034); st('tIcon', 129.5, -14.8, .022, { lit: .5 + night * .5 }); st('tIcon', 131.5, -16.8, .026, { lit: .5 + night * .5, tint: [.7, .7, .8] });
  st('tMaha', 158, 13.6, .036); st('tTowC', 155, 8.6, .022); st('tTowB', 161, 20, .032); st('tTowA', 165, 9.4, .024); st('tTowC', 163, 26, .03);
  const wu = 212, wx = -12.8, r = 290 * .0225, wy = 7.9, a = t * .16; st('tLegs', wu + .3, wx, .0225); if (wu > U - 2) { const [x, z] = W(wu, wx * w), y = Y(wu); put(S, 'tWheel', x, wy, z, .0225, { rz: a, lit: 1, ry: y, refl: 1, near: .05 }); for (let i = 0; i < 20; i += 1) { const q = i / 20 * 6.2832 + a, gx = x + Math.cos(q) * r * Math.cos(y), gy = wy + Math.sin(q) * r, gz = z - Math.sin(y) * Math.cos(q) * r; S.card({ t: 'glow', x: gx, y: gy, z: gz, w: 1.8, h: 1.8, ay: .5, tint: [[1, .5, .35], [.4, .9, .75], [1, .55, .75], [1, .8, .35]][i % 4], a: .25 + night * .5, glow: 1, refl: 1, bias: 0, near: .1 }); put(S, 'tCab', gx, gy, gz, .019, { tint: [[1, .42, .32], [.24, .72, .62], [1, .55, .72], [1, .78, .32]][i % 4], refl: 1, near: .12, ry: y }); } }
  for (let i = 0; i < 6; i++) st('tShed', 203 + i * .4, -7.4 - i * 4.4, .017); }

/* one photo: the krathong opens, the print unfolds, two lanterns lift it, and we sail beneath it */
function memory(S, t, i, { U, tall, night, light }) {
  const q = t - T0 - GAP * i; if (q < -6.4 || q > 5.4) return; const T = S.T['p' + i], sd = SIDE[i], u = V * (T0 + GAP * i) + 5.2, x0 = bend(u) + sd * mix(2.9, 1.55, tall), zk = -u, z = -(u + .9 * (soft(q + 2.2) - soft(q - 1.8))), b = Math.sin(t * 1.2 + i) * .03, open = spring((q + 4.7) / 1.5), up = sm(-4, -1.5, q), out = sm(1.35, 4, q);
  const ka = sm(-6.4, -5.4, q); put(S, 'tKraB', x0, b, zk, .0062, { refl: 1, a: ka }); S.card({ t: 'glow', x: x0, y: .5, z: zk, w: 5.5, h: 5.5, ay: .5, tint: [1, .7, .35], a: ka * (.35 + .5 * Math.exp(-(((q + 4) / 1.1) ** 2))), glow: 1, refl: 1, near: .05, bias: 0 }); put(S, 'tKraF', x0, b, zk, .0062, { refl: 1, near: .3, a: ka }); if (!T || q < -4.7) return;
  const dh = 6.3, boxW = S.th * dh * 2 * mix(.44, .84, tall), boxH = S.tv * dh * 2 * mix(.7, .5, tall), as = T.w / T.h, w = Math.min(boxW, boxH * as), hh = w / as, grow = mix(.5, 1, sm(-4.4, -1.6, q));
  const cy = S.c.y + S.tv * dh * mix(.17, .38, tall) + out * out * 7.5, y = mix(.45 + hh * grow * .5, cy, up), x = mix(x0, bend(U + 6) + (S.c.x - bend(U)) * .5 + sd * mix(S.th * dh * .55, S.th * dh * .05, tall), up) + sd * out * 1.6 * (1 - tall * .6), sw = Math.sin(t * .9 + i) * .035, rx = (open - 1) * 1.5 - out * .3, ry = -S.c.yaw - sd * .1 * (1 - tall) + Math.sin(t * .6 + i * 2) * .05, yb = y - hh * grow / 2, g = grow;
  const P = (dx, dy, dz) => [x + (dx * Math.cos(ry)) - dy * Math.sin(sw), yb + dy * Math.cos(rx) + dx * sw, z + dz - dx * Math.sin(ry) * -1 * -1 + dy * Math.sin(rx)];
  for (const lx of [-.36, .36]) { const [px, py, pz] = P(lx * w * g, hh * g, 0), ly = py + .95 * up + .1, a = sm(-4.2, -3.2, q); S.card({ t: 'dot', x: px, y: py - .04, z: pz - .01, w: .022, h: ly - py, tint: [1, .9, .7], a, bias: 0, refl: 1 }); S.card({ t: 'glow', x: px, y: ly + .25, z: pz, w: 2.7, h: 2.7, ay: .5, tint: [1, .66, .28], a: a * .75, glow: 1, refl: 1, bias: 0 }); put(S, 'lantern', px, ly + .22, pz, .0058, { nofog: 1, a, rz: Math.sin(t * .8 + i + lx * 5) * .06, tint: [1.1, 1.05, 1], refl: 1, bias: 0, near: .02 }); }
  const c = { t: 'p' + i, x, y: yb, w: w * g, h: hh * g, ay: 0, rx, ry, rz: sw, bias: .15, nofog: 1, refl: 1, sway: Math.sin(t * 1.1 + i) * .008 }; S.card({ ...c, z: z - .07, tint: [.42, .3, .3] }); S.card({ ...c, z: z - .035, tint: [.75, .62, .55] }); S.card({ ...c, z, tint: [1, 1, 1] });
}
/* the paper theatre at the end of the ride, playing their clip */
function theatre(S, t, { U, tall, light, film }) {
  const x = S.c.x + Math.sin(S.c.yaw) * (STAGE_U - U), z = -STAGE_U, k = mix(.0077, .0056, tall) * mix(.9, 1, sm(118, 126, t)), rise = spring((t - 117.5) / 2.6), y = -.1 + Math.sin(t * .8) * .03 + mix(1.62, 2.1, tall), rx = (rise - 1) * 1.5, a = sm(116.5, 118, t), on = sm(CLIP_AT - 1.6, CLIP_AT, t);
  S.card({ t: 'glow', x, y: y + 330 * k, z: z - .3, w: 1500 * k, h: 1200 * k, ay: .5, tint: [1, .6, .35], a: a * .7, glow: 1, refl: 1, bias: 0 });
  if (S.T.film && film) S.card({ t: 'film', x, y: y + 90 * k, z: z - .06, w: 722 * k, h: 482 * k, rx, tint: [1, 1, 1].map(v => v * mix(.25, 1, on)), nofog: 1, bias: 0, refl: 1, a }); else S.card({ t: 'dot', x, y: y + 90 * k, z: z - .06, w: 722 * k, h: 482 * k, rx, tint: [.16, .12, .3], nofog: 1, refl: 1, a });
  put(S, 'tKraB', x, -.5, z, .019 * mix(1, .7, tall), { refl: 1, a, bias: 0 }); put(S, 'tKraF', x, mix(.25, .3, tall), z + .1, .019 * mix(1, .7, tall), { refl: 1, a, bias: 0, near: .3 });
  put(S, 'tFrame', x, y, z, k, { rx, refl: 1, bias: 0, nofog: 1, a, tint: [1.02, 1, 1], near: .1 });
  if (film) for (let i = 0; i < prints; i++) { const s = t - 122 - i * .55; if (s < 0) continue; const T = S.T['p' + i]; if (!T) continue; const sd = i % 2 ? 1 : -1, row = Math.floor(i / 2), e = sm(0, 6, s), px = x + sd * mix(5.2 + row % 4 * 2.05, 1.6 + row % 3 * 1.3, tall) + Math.sin(t * .4 + i) * .16, py = mix(-1.5, mix(2.2 + (row % 2) * 2.6 + Math.floor(row / 4) * 1.4, 6.4 + row * .85, tall), e) + Math.sin(t * .7 + i * 2) * .14, pz = z - 1.5 - row * .5, hh = mix(1.75, 1.25, tall), w = hh * T.w / T.h; S.card({ t: 'glow', x: px, y: py + hh + .3, z: pz, w: 1.8, h: 1.8, ay: .5, tint: [1, .62, .26], a: .7 * e, glow: 1, bias: 0 }); put(S, 'lantern', px, py + hh + .28, pz, .0045, { nofog: 1, a: e, bias: 0, near: .02 }); S.card({ t: 'p' + i, x: px, y: py, z: pz, w, h: hh, rz: Math.sin(t * .6 + i) * .05, tint: [1, 1, 1], nofog: 1, a: e, bias: 0, near: .03 }); }
}

/* ---------- the station: two people press go, and the film runs ---------- */
export const trip = {
  how: 'นั่งเรือไปด้วยกัน ไม่ต้องกดอะไรเลย แตะจอเพื่อส่งหัวใจได้ เปิดเสียงด้วยนะ', solo: 'ดูคนเดียวก่อน', lead: 6500, again: 'ดูอีกรอบ', init: () => ({ hr: [] }),
  mount(c) {
    this.cv = h('canvas', { class: 'film', 'aria-label': 'ลิงกับหมีนั่งเรือล่องแม่น้ำเจ้าพระยา มีรูปความทรงจำลอยขึ้นมาระหว่างทาง' }); this.wait = h('p', { class: 'filmwait' }, 'กำลังลงเรือ'); c.el.closest('.sheet').classList.add('cinema'); c.el.append(this.cv, this.wait);
    this.ready = null; this.S = null; this.video = null; this.stop = null; const my = this.run = {}; this.cv.addEventListener('pointerdown', () => { const t = c.t() / 1000; c.set({ hr: [...c.d.hr, { t: +t.toFixed(2), r: c.role }].slice(-8) }); sfx.heart(); if (t > CLIP_AT && this.video?.paused) this.video.play().catch(() => {}); });
    try { this.S = new Stage(this.cv, matchMedia('(pointer:coarse)').matches ? 1.5e6 : 2.6e6); } catch (e) { console.warn(e); this.wait.textContent = 'เครื่องนี้เล่นฉากสามมิติไม่ได้ ลองเปิดด้วย Safari หรือ Chrome รุ่นใหม่'; return; }
    prepare(this.S, p => { if (this.run === my) this.wait.textContent = `กำลังลงเรือ ${Math.round(p * 100)}%`; }).then(r => { if (this.run !== my) return; this.ready = r; this.video = r.video; this.wait.remove(); this.video?.play().then(() => this.video.pause()).catch(() => {}); }).catch(e => { console.warn(e); this.wait.textContent = 'โหลดฉากไม่ครบ ปิดแล้วเข้าใหม่อีกครั้งนะ'; });
  },
  unmount() { this.run = null; this.stop?.(); this.stop = null; this.video?.pause(); this.video = null; this.S?.free(); this.S = null; },
  tick(c) {
    const S = this.S, t = c.t() / 1000; if (!S || !this.ready || S.lost) { if (t > LEN) c.finish(); return; } S.pace(); S.resize(); if (t >= LEN) return c.finish();
    if (t >= 0 && !this.stop) this.stop = play('trip', () => c.t() / 1000);
    const v = this.video, vt = t - CLIP_AT; if (v) { if (vt > -.2 && t < LEN) { if (v.paused) v.play().catch(() => {}); const want = Math.max(0, vt) % (v.duration || 30); if (Math.abs(v.currentTime - want) > .6 && !v.seeking) v.currentTime = want; if (!v.watch) { v.watch = true; if (v.requestVideoFrameCallback) { const f = () => { v.fresh = true; v.requestVideoFrameCallback(f); }; v.requestVideoFrameCallback(f); } } if (!v.paused && (v.requestVideoFrameCallback ? v.fresh : v.readyState >= 2 && v.currentTime > .05)) { v.fresh = false; S.add('film', v, true); } } else if (!v.paused && t < CLIP_AT - 1) v.pause(); }
    draw(S, Math.max(0, t), { photos: this.ready.photos, hearts: [...c.d.hr, ...(c.p.hr || [])] });
  },
  result(c) { return ['ถึงฝั่งแล้ว', c.solo ? 'รอบหน้าชวนอีกคนมานั่งด้วยกันนะ' : 'ขอบคุณที่นั่งเรือมาด้วยกัน', memoryKey() ? 'ลงไปเดินเล่นต่อ แล้วเจอกันตอนเที่ยงคืน' : 'รูปยังไม่มา ให้อีกฝ่ายเปิดเว็บไว้ด้วย แล้วลองดูอีกรอบ']; },
};
