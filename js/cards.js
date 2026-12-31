// Where each sprite touches the ground, so scenes can talk in "stand this here, this big".
import { paint } from './stage.js?v=8';
const A = { // width, height, foot x, foot y in art pixels (same numbers as tools/art-trip.js)
  tBridge: [1700, 830, 590, 800], tHall: [560, 640, 280, 625], tMondop: [230, 430, 115, 415], tChedi: [260, 410, 130, 395], tWall: [900, 125, 450, 115], tSpire: [360, 505, 180, 490], tIcon: [850, 280, 425, 265], tTowA: [150, 620, 75, 605], tTowB: [130, 470, 65, 455], tTowC: [170, 380, 85, 365], tMaha: [170, 710, 85, 695],
  tWheel: [660, 660, 330, 330], tLegs: [330, 380, 165, 365], tCab: [60, 70, 30, 26], tShed: [260, 190, 130, 178], tFern1: [640, 250, 320, 214], tFern2: [640, 250, 320, 214], tLotus: [240, 130, 118, 114], tKraB: [420, 220, 210, 205], tKraF: [440, 140, 220, 122], tBulbs: [940, 180, 470, 14], tBird: [110, 60, 55, 32],
  tBoatB: [350, 260, 175, 235], tBoatF: [370, 150, 185, 95], mBody: [190, 150, 95, 125], bBody: [190, 150, 95, 125], mTail: [130, 120, 100, 86], mArm: [150, 100, 28, 50], mHead: [200, 230, 100, 210], mLook: [200, 230, 100, 210], bHead: [200, 230, 100, 210], bLook: [200, 230, 100, 210],
  tTrunk: [1100, 1000, 780, 970], tLeaf1: [500, 420, 250, 160], tLeaf2: [500, 420, 250, 160], tHill: [2080, 460, 1040, 220], tGift: [150, 180, 75, 168], tFrame: [920, 860, 460, 820], gTree1: [620, 700, 310, 696], gTree2: [620, 700, 310, 696], gHill: [1600, 300, 800, 292], tRainbow: [1560, 800, 780, 780], tArch: [860, 480, 430, 440], tNaga: [480, 640, 200, 600], tEle: [340, 310, 160, 292], tBal1: [400, 450, 200, 440], tBal2: [400, 450, 200, 440], tBal3: [400, 450, 200, 440], tPetal: [290, 450, 145, 435], tMoon: [640, 640, 320, 320], lantern: [120, 150, 60, 75], heart: [80, 70, 40, 35], 'cloudA-day': [760, 380, 380, 190], 'cloudB-day': [500, 290, 250, 145],
};
export const spritesFor = list => list;
export function put(S, t, x, y, z, k, o = {}) { const a = A[t]; S.card({ t, x, y, z, w: a[0] * k, h: a[1] * k, ax: a[2] / a[0], ay: 1 - a[3] / a[1], ...o }); }

/* ---------- the two of them, seen from behind. k: units per art pixel; look 0..1 turns their faces to each other ---------- */
export function pair(S, x, y, z, k, t, { look = 0, lean = 0, turn = 0, gap = 62, ry, refl, tint, near = 0 } = {}) {
  const breathe = Math.sin(t * 1.9) * .012, c = Math.cos(ry ?? -S.c.yaw), s = -Math.sin(ry ?? -S.c.yaw), P = (dx, dy, dz) => [x + (dx * c) * k, y + dy * k, z + dx * s * k + dz], base = { ry, refl, tint, bias: 0 }, tilt = .1 * lean;
  put(S, 'mTail', ...P(-gap - 20, 6, .03), k, { ...base, rz: Math.sin(t * 1.4) * .13, near: near + .02 });
  put(S, 'bBody', ...P(gap, 0, 0), k, { ...base, rz: tilt * .5, near }); put(S, 'mBody', ...P(-gap, 0, 0), k, { ...base, rz: -tilt * .5, near: near + .01 });
  put(S, 'mArm', ...P(-gap + 26, 84, 0), k, { ...base, rz: -.05 + breathe, near: near + .03 });
  const hy = 95 + breathe * 60, m = look > .5, squash = Math.max(.12, Math.abs(1 - 2 * look)); // the head turns like a sheet of paper: thin at the halfway point
  put(S, m ? 'bLook' : 'bHead', ...P(gap - lean * 10, hy - 2, 0), k, { ...base, rz: tilt * 1.5 - turn * .1 + breathe, fx: (m ? -1 : 1) * squash, near: near + .04 });
  put(S, m ? 'mLook' : 'mHead', ...P(-gap + lean * 12, hy, 0), k, { ...base, rz: -tilt * 1.7 - turn * .1 - breathe, fx: squash, near: near + .05 });
}

/* ---------- words cut out of paper ---------- */
const F = "Chonburi, 'Sukhumvit Set', 'Noto Serif Thai', serif";
export const HAND = "Sriracha, 'Sukhumvit Set', 'Noto Sans Thai', cursive"; // a poster face for titles, handwriting for the sweet words

export function words(lines, { size = 90, font = F, fill = '#fff7e4', edge = '#2a1630', weight = 400, pad = 40, gap = 1.35, lw = .2 } = {}) { const m = paint(4, 4, () => {}).getContext('2d'); m.font = `${weight} ${size}px ${font}`; const w = Math.ceil(Math.max(...lines.map(l => m.measureText(l).width))) + pad * 2, hh = Math.ceil(size * gap * lines.length + pad * 1.6); return paint(w, hh, x => { x.font = m.font; x.textAlign = 'center'; x.lineJoin = 'round'; lines.forEach((l, i) => { const y = pad * .8 + size * (gap * i + 1.02); x.shadowColor = 'rgba(14,10,34,.6)'; x.shadowBlur = size * .14; x.shadowOffsetY = size * .07; x.lineWidth = size * lw; x.strokeStyle = edge; x.strokeText(l, w / 2, y); x.shadowColor = 'transparent'; x.fillStyle = fill; x.fillText(l, w / 2, y); }); }); }
export function digit(n, col) { return paint(300, 380, x => { x.font = "400 300px Chonburi, 'Sukhumvit Set', 'Noto Serif Thai', serif"; x.textAlign = 'center'; x.lineJoin = 'round'; x.shadowColor = 'rgba(10,8,34,.6)'; x.shadowBlur = 20; x.shadowOffsetY = 12; x.lineWidth = 46; x.strokeStyle = '#fff7e4'; x.strokeText(n, 150, 306); x.shadowColor = 'transparent'; const g = x.createLinearGradient(0, 60, 0, 320); g.addColorStop(0, col[0]); g.addColorStop(.5, col[0]); g.addColorStop(.5, col[1]); g.addColorStop(1, col[1]); x.fillStyle = g; x.fillText(n, 150, 306); }); }
export function letter(ch, col) { return paint(260, 330, x => { x.font = "400 250px Chonburi, 'Times New Roman', serif"; x.textAlign = 'center'; x.lineJoin = 'round'; x.shadowColor = 'rgba(10,8,34,.6)'; x.shadowBlur = 16; x.shadowOffsetY = 10; x.lineWidth = 40; x.strokeStyle = '#fffaf0'; x.strokeText(ch, 130, 236); x.shadowColor = 'transparent'; x.lineWidth = 9; x.strokeStyle = col[1]; x.strokeText(ch, 130, 236); const g = x.createLinearGradient(0, 40, 0, 250); g.addColorStop(0, col[0]); g.addColorStop(.48, col[0]); g.addColorStop(.52, col[2]); g.addColorStop(1, col[1]); x.fillStyle = g; x.fillText(ch, 130, 236); }); }
