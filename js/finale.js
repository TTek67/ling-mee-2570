// Midnight. The two of them sit under the tree, the numbers fall away, and the sky opens.
// draw(stage, t): t is seconds from 00:00 (negative before it), so the same show runs on both screens.
import { sfx } from './sfx.js?v=3';
import { play, warm as warmMusic } from './music.js?v=3';
import { Stage, sm, mix, mix3, rgb, spring, hash, clamp } from './stage.js?v=3';
import { put, pair, words, digit, letter } from './cards.js?v=3';
import { print, prints } from './memory.js?v=3';

export const SPRITES = ['tBridge', 'tHall', 'tMondop', 'tChedi', 'tWall', 'tSpire', 'tIcon', 'tTowA', 'tTowB', 'tTowC', 'tMaha', 'tWheel', 'tLegs', 'tShed', 'tFern1', 'tFern2', 'tKraB', 'tKraF', 'mBody', 'bBody', 'mTail', 'mArm', 'mHead', 'mLook', 'bHead', 'bLook', 'tTrunk', 'tLeaf1', 'tLeaf2', 'tHill', 'tGift', 'gHill', 'lantern', 'heart', 'cloudA-day'];
const LINES = ['ขอให้ปีนี้ เรารักกันมากๆ', 'เหมือนปีที่แล้วเลยนะ', 'รักมากนะนิวนิว'], TITLE = 'Happy New Year', HANG = [0, 13, 15, 14, 3], WY = -3.2;
const RED = ['#ff6a5c', '#d8302f', '#ff8f7a'], INKS = [['#ffe27a', '#e08a12', '#ffc23a'], ['#ff8fa8', '#d02f5e', '#f2567f'], ['#8ff0dc', '#138a7a', '#35b8a2'], ['#c9b0ff', '#6a3fc0', '#9468e8']];
const C = [['#ff5a4d', '#ffd166'], ['#ffc83a', '#fff3c4'], ['#4fe0cb', '#d9fff4'], ['#b58cff', '#ffd0f0'], ['#ff7fb0', '#ffe28a'], ['#6fa8ff', '#ffffff'], ['#ffb347', '#ff5f6d']].map(p => p.map(rgb));

export async function prepare(S, step = () => {}) {
  await S.load(SPRITES, p => step(p * .7)); await Promise.all([['700 60px Mali', 'กขA'], ['700 61px Mali', '0123456789'], ['400 60px Chonburi', TITLE]].map(([f, s]) => document.fonts.load(f, s).catch(() => {}))); if (S.lost) return {};
  for (let i = 0; i < 10; i++) { S.add('n' + i, digit(String(i), RED)); S.add('y' + i, digit(String(i), ['#ffd957', '#f2a71e'])); } [...new Set(TITLE.replace(/ /g, ''))].forEach((ch, i) => S.add('L' + ch, letter(ch, INKS[i % 4])));
  S.add('note', note()); S.add('year', words(['สวัสดีปีใหม่ 2570'], { size: 84, fill: '#ffe9a8', edge: '#3a1c5c' })); step(.8);
  await Promise.all(HANG.map(async (n, i) => { try { const c = await print(n, 460); if (c && !S.lost) S.add('h' + i, c); } catch {} })); step(1); return {};
}
function note() { // the letter, on a long strip of paper with a ribbon at the corner
  const c = document.createElement('canvas'), w = 1180, hh = 520; c.width = w; c.height = hh; const x = c.getContext('2d'); x.shadowColor = 'rgba(8,6,30,.6)'; x.shadowBlur = 20; x.shadowOffsetY = 10; x.fillStyle = '#fff7e4'; x.beginPath(); x.moveTo(26, 34); for (let i = 0; i <= 28; i++) x.lineTo(26 + i * 40, 26 + (i % 2) * 7); for (let i = 28; i >= 0; i--) x.lineTo(26 + i * 40, 474 + (i % 2) * 7); x.fill(); x.shadowColor = 'transparent';
  x.strokeStyle = '#e9b9a0'; x.lineWidth = 3; x.setLineDash([14, 10]); x.strokeRect(52, 56, 1068, 396); x.setLineDash([]); x.textAlign = 'center'; x.fillStyle = '#6b2f2a'; x.font = "700 82px Mali, 'Sukhumvit Set', 'Noto Sans Thai', sans-serif"; x.fillText(LINES[0], w / 2 - 4, 168); x.fillText(LINES[1], w / 2 - 4, 282); x.fillStyle = '#d8302f'; x.font = "700 96px Mali, 'Sukhumvit Set', 'Noto Sans Thai', sans-serif"; x.fillText(LINES[2], w / 2 - 4, 408); return c;
}

/* ---------- the show. Shell n always leaves at the same moment, from the same place ---------- */
const HEARTS = [.9, 13, 24, 36, 50, 66, 84], BIG = [0, 0, .12, .3, .5, 1.6, 1.8, 2.3];
function shells(S, t, extra = []) {
  const out = [], tall = clamp((1.25 - S.asp) / .8), span = mix(30, 13, tall), z = -58, hi = mix(27, 40, tall), add = (at, x, y, o) => { const q = t - at; if (q < -1.05 || q > (o.life || 3.4)) return; out.push({ x, y, z: o.z ?? z, t: q, r: 8, kind: 0, seed: at * 7.3 + x, life: 3.4, bx: x * .92, by: WY + 2, c1: C[0][0], c2: C[0][1], ...o }); };
  BIG.forEach((at, i) => { const c = C[i % C.length]; add(at + .02, [-.8, .75, -.35, .4, -.95, .95, -.6, .6][i] * span, 15 + hash(i + 70) * (hi - 14), { r: 11 + hash(i) * 6, c1: c[0], c2: c[1], kind: i % 3 === 2 ? 3 : 0, n: 420, life: i % 3 === 2 ? 5.6 : 4.4 }); });
  HEARTS.forEach((at, i) => add(at, i % 2 ? -span * .3 : -span * .12, mix(23, 31, tall), { r: mix(12.5, 9.5, tall), kind: 2, n: 420, life: 5.2, c1: C[4][0], c2: C[0][0] }));
  const gap = t < 75 ? .5 : 1.9, from = Math.max(0, Math.floor((t - 6) / gap)); for (let i = from; i * gap < t + 1.1; i++) { const at = 2 + i * gap; if (gap > 1 && at < 77 || gap < 1 && at > 77) continue; const r = n => hash(i * 3.17 + n * 11.3 + (gap > 1 ? 500 : 0)), c = C[Math.floor(r(1) * C.length)], k = r(2) < .2 ? 1 : r(2) < .42 ? 3 : 0; add(at + r(3) * .3, (r(4) - .5) * 2.1 * span, mix(13, 14, tall) + r(5) * hi * .8, { r: 8 + r(6) * 8, c1: c[0], c2: c[1], kind: k, n: k === 1 ? 190 : 320, life: k === 3 ? 5.4 : 4, z: z - r(7) * 24 }); }
  for (const f of extra) { const c = C[f.c % C.length], p = S.at((f.u - .5) * 2, 1 - 2 * f.v, 60); add(f.at, p[0], Math.max(8, p[1]), { z: p[2], r: 7 + f.r * 5, c1: c[0], c2: c[1], n: 320, kind: f.c === 4 ? 2 : 0, life: 3.8 }); }
  return out.slice(-26);
}
const flashOf = list => { const f = [0, 0, 0]; for (const s of list) if (s.t > 0) { const k = Math.exp(-s.t * 2.6) * s.r * .052; for (let i = 0; i < 3; i++) f[i] += (s.c1[i] * .7 + .3) * k; } return f.map(v => Math.min(.95, v)); };

export function draw(S, t, o = {}) {
  const tall = clamp((1.25 - S.asp) / .8), wide = 1 - tall, k0 = sm(-20, -2, t), k1 = sm(-1, 9, t), settle = sm(26, 44, t) * .35, dist = mix(mix(6.4, 8, tall), mix(11.4, 14.2, tall), clamp(k0 * .45 + k1 * .55 - settle * .3)), px = mix(mix(-.5, -1.45, sm(7.5, 11, t)), 0, tall);
  S.cam({ x: px + Math.sin(t * .13) * .32, y: mix(1.5, 2.7, k1) + Math.sin(t * .21) * .07, z: dist, yaw: Math.sin(t * .13) * -.022, pitch: mix(.05, mix(.115, .24, tall), clamp(k0 * .6 + k1 * .4)), roll: Math.sin(t * .19) * .005, focus: dist, dof: .5 });
  const show = shells(S, t, o.extra), fl = flashOf(show), light = [.56, .55, .86].map((v, i) => v + fl[i] * .75), hor = mix3(rgb('#b0598f'), fl.map(v => .6 + v * .4), Math.min(.4, (fl[0] + fl[1] + fl[2]) * .16)), env = { wy: WY, time: t, light, fog: hor, dens: .0062, deep: rgb('#101840'), sunC: [1, .86, .6], sunX: .34, flakes: .8, path: .75, shore: -5 };
  S.sky({ a: mix3(rgb('#0b0f3a'), fl, .1), b: mix3(rgb('#2f2a7a'), fl, .16), c: hor, sun: [mix(.6, .58, tall), mix(.62, .8, tall) - k1 * .1 - (S.c.pitch - .05) * 1.2], sunC: [1, .9, .66], glow: .42, disc: 1, stars: 1 - Math.min(.6, fl[0]), time: t });
  const sky = light.map((v, i) => v * .8 + hor[i] * .2), far = o2 => ({ lit: 1, refl: 1, nofog: 0, bias: .25, tint: sky, ...o2 });
  for (let i = 0; i < 5; i++) put(S, 'cloudA-day', ((i * 31 + t * .4) % 130) - 65, 5 + hash(i) * 9, -92, .05 + hash(i + 3) * .03, { tint: [.36, .3, .62].map((v, j) => v + fl[j] * .4), a: .6, nofog: 1, bias: 1 });
  for (let i = -3; i <= 3; i++) put(S, 'gHill', i * 44, WY - .3, -88, .028, { tint: [.42, .34, .56], refl: 1 });
  /* everywhere we sailed past, lined up across the water */
  const L = [['tTowB', -46, .026, 6], ['tBridge', -40, .017, 0], ['tTowC', -30, .024, 7], ['tMaha', -24.5, .02, 5], ['tTowA', -20, .022, 8], ['tIcon', -13, .0125, 2], ['tSpire', .5, .028, 0], ['tSpire', -5.4, .012, 1], ['tSpire', 6.4, .012, 1], ['tHall', 15.5, .0145, 2], ['tMondop', 11.6, .0135, 1], ['tChedi', 20.5, .017, 1], ['tTowB', 27, .025, 7], ['tTowA', 40, .024, 6], ['tTowC', 47, .026, 7]];
  for (const [n, x, k, d] of L) put(S, n, x, WY, -58 - d, k, far()); for (let i = -4; i <= 4; i++) put(S, 'tWall', i * 13, WY, -57.4, .0146, far());
  put(S, 'tLegs', 32, WY, -58, .0165, far()); put(S, 'tWheel', 32, WY + 5.8, -57.9, .0165, far({ rz: t * .12 })); for (let i = 0; i < 4; i++) put(S, 'tShed', 24 + i * 4.6, WY, -56.8, .015, far());
  for (let i = 0; i < 16; i++) { const x = (hash(i * 2.3) - .5) * 60, z = -14 - hash(i + 8) * 34, b = Math.sin(t + i) * .04; put(S, 'tKraB', x, WY + b, z, .005, { refl: 1 }); S.card({ t: 'glow', x, y: WY + .7, z, w: 3 + Math.sin(t * 7 + i) * .2, h: 3, ay: .5, tint: [1, .66, .28], a: .8, glow: 1, refl: 1, near: .05, bias: 0 }); put(S, 'tKraF', x, WY + b, z, .005, { refl: 1, near: .1 }); }
  for (let i = 0; i < 46; i++) { const r = hash(i + .7), q = hash(i * 3.3 + 1), life = ((t + 30) * (.18 + q * .22) + r * 34) % 34, d = 18 + q * 36, x = (hash(i * 7.1) - .5) * 1.9 * S.th * (d + 8), y = WY + 1 + life; const a = sm(0, 3, life) * (1 - sm(28, 34, life)); S.card({ t: 'glow', x, y, z: -d, w: 2.6, h: 2.6, ay: .5, tint: [1, .6, .26], a: a * .7, glow: 1, refl: 1, bias: 0 }); put(S, 'lantern', x, y, -d, .0075, { a, rz: Math.sin(t * .6 + i) * .07, refl: 1, nofog: 1, near: .02, tint: [1.12, 1.02, .95] }); }

  /* the hill, the tree and the lamps in it */
  const lit3 = light.map(v => Math.min(1.5, v * 1.12)); put(S, 'tHill', 2.5, -1.75, -3.6, .0135, { tint: light.map(v => v * .62), bias: .5 }); put(S, 'tHill', 0, -1.62, 0, mix(.0132, .0118, tall), { tint: lit3 }); for (const [x, z, k] of [[-5.2, 2.1, .0062], [5.6, 2.4, .0066], [-8.4, 1, .008], [9, 1.4, .008]]) put(S, x < 0 ? 'tFern1' : 'tFern2', x * mix(1, .52, tall), -1.55, z, k, { sway: Math.sin(t * .8 + x) * .02, tint: lit3, bias: 1.1 });
  const tx = mix(4.9, 3, tall), tk = mix(.0105, .0092, tall), H = 850 * tk; put(S, 'tTrunk', tx, -.42, -.7, tk, { tint: lit3 });
  const leaves = [[-1.02, .84, -1.6, 1], [-.78, .98, -1.2, 1.1], [-.5, .9, -1.9, 1.15], [-.2, 1.12, -1.4, 1.3], [.12, 1.16, -1.8, 1.25], [.38, 1.02, -1.1, 1.1], [.62, .86, -.4, 1.1], [-.66, 1.12, .3, 1.15], [-.32, 1.02, .5, 1], [.02, .98, .3, 1.15], [.3, .9, .6, 1], [-.95, 1.02, .7, .95], [.55, 1.14, .2, 1.3], [-.1, 1.3, .1, 1.35], [-.48, 1.28, -.3, 1.3], [.28, 1.32, -.2, 1.3]];
  leaves.forEach(([x, y, z, k], i) => put(S, i % 2 ? 'tLeaf1' : 'tLeaf2', tx + x * 7.4 * mix(1, .74, tall), -.42 + y * H * .93 + Math.sin(t * .5 + i) * .03, z, .0072 * k * mix(1, .86, tall), { sway: Math.sin(t * .7 + i * 1.3) * .02, fx: i % 3 ? 1 : -1, tint: mix3(lit3, [1, .8, .92].map((v, j) => v * (light[j] + .16)), i % 3 * .4).map(v => v * (z < -.5 ? .82 : 1.06)), bias: z > .55 ? .7 : .2 }));
  [[-.92, .66, .8], [-.62, .58, 1.1], [-.3, .7, .95], [.36, .6, 1]].forEach(([x, y, k], i) => { const lx = tx + x * 7 * mix(1, .72, tall), ly = -.4 + y * H, sw = Math.sin(t * .8 + i * 2) * .05; S.card({ t: 'dot', x: lx, y: ly, z: .1, w: .02, h: H * .92 - y * H * .72, tint: [.75, .6, .4], bias: 0, rz: sw * .4 }); S.card({ t: 'glow', x: lx, y: ly, z: .12, w: 3.8 * k, h: 3.8 * k, ay: .5, tint: [1, .64, .28], a: .7 + Math.sin(t * 5 + i) * .04, glow: 1, bias: 0, near: .02 }); put(S, 'lantern', lx, ly, .14, .0066 * k, { rz: sw, nofog: 1, tint: [1.15, 1.06, 1], near: .04 }); });
  HANG.forEach((_, i) => { const T = S.T['h' + i]; if (!T) return; const x = tx + [-.77, -.46, -.16, .2, .52][i] * 7 * mix(1, .72, tall), y = -.4 + [.62, .7, .57, .66, .54][i] * H, hh = mix(1.35, 1.2, tall), w = hh * T.w / T.h, sw = Math.sin(t * .9 + i * 1.7) * .06; S.card({ t: 'dot', x, y: y + hh * .5, z: .2, w: .016, h: H * .3, tint: [.9, .8, .6], bias: 0, rz: sw * .3 }); S.card({ t: 'h' + i, x, y: y + hh * .5, z: .22, w, h: hh, ay: 1, rz: sw, ry: Math.sin(t * .5 + i) * .25, tint: light.map(v => Math.min(1.08, v * .5 + .56)), nofog: 1, bias: 0 }); });

  /* the two of them */
  const look = Math.max(sm(3.4, 3.8, t) * (1 - sm(8.8, 9.2, t)), sm(17.5, 17.9, t) * (1 - sm(23, 23.4, t)), sm(40, 40.4, t) * (1 - sm(47, 47.4, t)), t > 60 ? sm(.55, .6, Math.sin(t * .16)) : 0), kb = mix(.0092, .0088, tall), hop = t > 0 && t < 2.4 ? Math.abs(Math.sin(t * 6)) * .12 * (1 - t / 2.4) : 0, cx = mix(-.55, -.35, tall);
  S.card({ t: 'glow', x: cx, y: .1, z: -.1, w: 8, h: 2.2, ay: .5, tint: [1, .62, .3], a: .28, glow: 1, bias: 0 }); pair(S, cx, .1 + hop, .5, kb, t, { look, lean: .35 + sm(2.6, 6, t) * .75, turn: 0, ry: 0, tint: light.map((v, i) => Math.min(1.25, v * .55 + [.56, .47, .38][i])) }); put(S, 'tGift', cx + 2.15, -.02, .55, .0062, { bias: 0, rz: -.03 }); put(S, 'tGift', cx - 2.05, -.05, .4, .0044, { bias: 0, rz: .05, tint: [.8, .95, 1.25] });
  if (look > .5 || t > 1 && t < 5) for (let i = 0; i < 7; i++) { const q = (t * .34 + i / 7) % 1; put(S, 'heart', cx + Math.sin(q * 6 + i * 2) * .35 + (i - 3) * .09, 2.5 + q * 2.1, .7, .0035 + i % 3 * .0013, { a: sm(0, .12, q) * (1 - sm(.6, 1, q)), nofog: 1, bias: 0, tint: [1.2, 1, 1] }); }
  for (let i = 0; i < 40; i++) { const r = hash(i * 9.1), life = (t * (.06 + r * .05) + r + 9) % 1, p = S.at((hash(i * 4.3) - .5) * 2.5 + life * .4 - .2, 1.2 - life * 2.4, 4 + hash(i + 40) * 11); put(S, 'tLeaf' + (1 + i % 2), p[0], p[1], p[2], .0004 + r * .0003, { rz: t * (.5 + r) + i, rx: Math.sin(t * 1.3 + i), tint: lit3, a: .8, bias: 1.5 }); }

  /* numbers, title, letter: pinned to the glass in front of everything */
  const D = 1.4, pin = (n, x, y, w, z = {}) => { const T = S.T[n]; if (!T || z.a <= 0) return; const p = S.at(x, y, D), ww = w * S.th * 2 * D; S.card({ t: n, x: p[0], y: p[1], z: p[2], w: ww, h: ww * T.h / T.w, ay: .5, tint: [1, 1, 1], bias: 0, nofog: 1, near: 1, ...z, rx: S.c.pitch + (z.rx || 0) }); };
  if (t < 0 && t > -20) { const n = Math.ceil(-t), q = n + t, big = n <= 10 ? 1 : .55, s = big * (1 + .55 * Math.exp(-(1 - q) * 9)), a = sm(0, .12, 1 - q) * (n <= 10 ? 1 : .85) * sm(-20, -19, t), str = String(n), w = mix(.2, .44, tall) * s; [...str].forEach((d, i) => pin((n <= 10 ? 'n' : 'y') + d, (i - (str.length - 1) / 2) * w * 1.36 - mix(.18, 0, tall) * 1, mix(.42, .38, tall), w, { a, rz: Math.sin(n * 2.1) * .05 })); }
  if (t > 0) {
    const rows = tall > .5 ? ['Happy', 'New Year'] : [TITLE], lw = mix(.076, .165, tall), adv = { H: .92, a: .7, p: .74, y: .7, N: .96, e: .66, w: .94, Y: .84, r: .58, ' ': .42 }; let n = 0;
    rows.forEach((row, ri) => { const sum = [...row].reduce((a, ch) => a + adv[ch], 0) * lw * 2 * .86; let x = -sum / 2; for (const ch of row) { const wd = adv[ch] * lw * 2 * .86; if (ch !== ' ') { const q = (t - .75 - n * .11) / 1.25, e = spring(q); pin('L' + ch, x + wd / 2, mix(.7, .76 - ri * .235, tall) + (1 - e) * 1.1 + Math.sin(t * 1.4 + n) * .008, lw * 1.06, { a: sm(0, .12, q), rz: (1 - e) * .5 + Math.sin(t * 1.1 + n * .8) * .025 }); } x += wd; n++; } });
    pin('year', 0, mix(.45, .33, tall), mix(.27, .58, tall) * mix(.7, 1, spring((t - 3.4) / 1.2)), { a: sm(3.4, 3.9, t) });
    const q = (t - 9.5) / 1.5; if (q > 0) pin('note', mix(-.42, 0, tall), mix(.0, .02, tall), mix(.47, .9, tall), { a: sm(0, .12, q), rx: (spring(q) - 1) * 1.45, rz: -.018 + Math.sin(t * .7) * .006 });
  }
  if (t > 0 && t < 40) for (let i = 0; i < 110; i++) { const r = hash(i * 1.9), s = t - hash(i + 5) * (i < 60 ? .8 : 16); if (s < 0) continue; const y = 1.25 - s * (.13 + r * .11); if (y < -1.2) continue; const p = S.at((hash(i * 3.7) - .5) * 2.2 + Math.sin(s * 1.5 + i) * .05, y, 2.4 + r * 6), c = C[i % 7][i % 2]; S.card({ t: 'dot', x: p[0], y: p[1], z: p[2], w: .09, h: .05, ay: .5, rx: Math.sin(s * (2 + r * 3)) * 1.3, rz: s * (1 + r * 2) + i, tint: c, nofog: 1, bias: 0 }); }
  for (const s of show) if (s.t > 0) S.card({ t: 'glow', x: s.x, y: s.y, z: s.z, w: s.r * 5.4, h: s.r * 5.4, ay: .5, tint: s.c1, a: Math.min(.7, .72 * Math.exp(-s.t * 2.3) + .09 * (1 - sm(1, 4, s.t))), glow: 1, bias: 0, refl: 1 });
  S.render(env, show); const white = t >= 0 ? Math.exp(-t * 3.2) * (o.calm ? .2 : .85) : 0; if (white > .01) S.veil([1, .95, .82], white, 0); S.veil([.03, .03, .12], 1 - sm(-20, -18.6, t), .3);
}

/* ---------- on the site ---------- */
export class Finale {
  constructor(root, back, calm) { this.root = root; this.back = back; this.calm = calm; this.S = null; this.extra = []; this.beat = 0; this.tries = 0; }
  get open() { return !this.root.hidden; }
  get failed() { return this.tries > 2; }
  fetch() { if (this.got) return; this.got = true; warmMusic('midnight'); for (const n of SPRITES) new Image().src = `assets/${n}.webp`; HANG.forEach(n => print(n, 300).catch(() => {})); } // into the browser cache, well before it is needed
  warm() {
    this.job ??= (async () => { const cv = this.cv = document.createElement('canvas'); cv.className = 'film'; this.root.prepend(cv); const S = this.S = new Stage(cv, matchMedia('(pointer:coarse)').matches ? 1.5e6 : 2.6e6); S.resize(innerWidth, innerHeight); await prepare(S); if (S.lost || S !== this.S) throw new Error('lost'); S.cam({ x: 0, y: 2, z: 11 }); draw(S, -19, {}); this.ready = true; })().catch(e => { console.warn('finale', e); this.tries++; this.drop(); });
    return this.job;
  }
  drop() { this.ready = false; this.S?.free(); this.S = null; this.cv?.remove(); this.job = null; }
  show(start) { this.start = start; this.root.hidden = false; this.back.hidden = true; this.beat = Math.floor(start() / .62); this.extra = []; this.stop?.(); this.stop = play('midnight', () => start() + 20); }
  hide() { this.root.hidden = true; this.stop?.(); this.stop = null; this.drop(); }
  tap(f) { if (this.start() > 0) this.extra = [...this.extra, { ...f, at: this.start() + 1.02 }].slice(-10); }
  tick() {
    if (!this.open) return; if (this.S?.lost) this.drop(); if (!this.ready) { if (!this.failed) this.warm(); else this.hide(); return; }
    const t = this.start(); this.S.pace(); this.S.resize(innerWidth, innerHeight); draw(this.S, t, { extra: this.extra, calm: this.calm }); this.back.hidden = t < 24;
    const b = Math.floor(t / .62); if (t > 0 && t < 900 && b !== this.beat) { this.beat = b; if (t < 78 ? b % 2 === 0 : b % 5 === 0) sfx.boom(t < 78 ? .34 : .5); }
  }
}
