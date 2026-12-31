// Paper-petal fireworks. Positions are fractions of the sky so both screens see the same show.
import { sfx } from './sfx.js?v=5';
const SETS = [['#ff6a5c', '#ffb52e', '#fff0a8'], ['#ffc83a', '#ff7fa5', '#fff6d2'], ['#5fd3c4', '#9be8ff', '#fff6d2'], ['#b98cff', '#ff9ec4', '#fff6d2'], ['#ff7fa5', '#ffd34d', '#fff6d2']];
export class Fireworks {
  constructor() { this.list = []; this.petal = new Path2D('M0,-.34Q.085,-.8 0,-1Q-.085,-.8 0,-.34Z'); this.inner = new Path2D('M0,-.2Q.08,-.48 0,-.66Q-.08,-.48 0,-.2Z'); }
  launch(u, v, c, r = 1, loud = true) { if (this.list.length > 26) this.list.shift(); this.list.push({ u, v, c: SETS[c % SETS.length], r, t0: performance.now(), hit: false, loud, a: Math.random() }); if (loud) sfx.whoosh(); }
  draw(c, vw, top, vh) {
    const t = performance.now();
    this.list = this.list.filter(f => t - f.t0 < 3300);
    for (const f of this.list) {
      const a = (t - f.t0) / 1000, x = f.u * vw, y = top + f.v * Math.min(vh, 560), R = (120 + 70 * f.r) * Math.min(1, .55 + vw / 2600);
      if (a < .8) { const k = 1 - (1 - a / .8) ** 2, py = 640 + (y - 640) * k; c.strokeStyle = f.c[1]; c.lineWidth = 6; c.lineCap = 'round'; c.globalAlpha = .9; c.beginPath(); c.moveTo(x, py + 46 * (1 - k) + 8); c.lineTo(x, py); c.stroke(); c.globalAlpha = 1; continue; }
      if (!f.hit) { f.hit = true; if (f.loud) sfx.boom(); }
      const b = a - .8, s = R * (1 - Math.exp(-b * 7)), al = Math.max(0, Math.min(1, (2.5 - b) / .9)), dy = b * b * 11;
      c.save(); c.translate(x, y + dy);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, R * 1.4); g.addColorStop(0, `rgba(255,232,160,${.5 * al})`); g.addColorStop(1, 'rgba(255,196,90,0)'); c.fillStyle = g; c.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
      c.globalAlpha = al; c.rotate(f.a + b * .05); c.scale(s, s); c.lineWidth = .012; c.strokeStyle = 'rgba(255,250,240,.75)';
      for (let i = 0; i < 16; i++) { c.fillStyle = f.c[0]; c.fill(this.petal); c.stroke(this.petal); c.rotate(Math.PI / 16); c.fillStyle = f.c[1]; c.fill(this.inner); c.fillStyle = f.c[2]; c.beginPath(); c.arc(0, -.86, .032, 0, 7); c.fill(); c.rotate(Math.PI / 16); }
      c.fillStyle = f.c[2]; c.beginPath(); for (let i = 0; i < 16; i++) { const q = i % 2 ? .1 : .19; c.lineTo(Math.cos(i * Math.PI / 8) * q, Math.sin(i * Math.PI / 8) * q); } c.fill(); c.restore();
    }
  }
}
