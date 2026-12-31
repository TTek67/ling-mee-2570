// Two browsers, no server of our own. Messages go through public MQTT relays, sealed with a key
// that only exists in the invite link, so the relays carry nothing readable.
import { now } from './clock.js?v=8';
const RELAYS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder();
const str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(head, body) {
  const len = []; let l = body.length;
  do { let d = l % 128; l = Math.floor(l / 128); if (l) d |= 128; len.push(d); } while (l);
  const out = new Uint8Array(1 + len.length + body.length); out[0] = head; out.set(len, 1); out.set(body, 1 + len.length); return out;
}

class Relay {
  constructor(url, topic, onData, onChange) { Object.assign(this, { url, topic, onData, onChange, up: false, tries: 0, dead: false }); this.open(); }
  open() {
    if (this.dead) return;
    let ws; try { ws = new WebSocket(this.url, 'mqtt'); } catch { return this.retry(); }
    this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const giveUp = setTimeout(() => { if (!this.up) ws.close(); }, 12000);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, 45, ...str('lm' + crypto.randomUUID().replace(/-/g, '').slice(0, 18))]));
    ws.onmessage = e => this.feed(new Uint8Array(e.data));
    ws.onclose = () => { clearTimeout(giveUp); clearInterval(this.ping); if (this.ws !== ws) return; const was = this.up; this.up = false; if (was) this.onChange(); this.retry(); };
  }
  retry() { if (!this.dead) setTimeout(() => this.open(), Math.min(12000, 700 * 1.7 ** this.tries++)); }
  feed(u) {
    const b = new Uint8Array(this.buf.length + u.length); b.set(this.buf); b.set(u, this.buf.length); let p = 0;
    for (;;) {
      let i = p + 1, len = 0, mul = 1, d; if (i >= b.length) break;
      do { if (i >= b.length) { d = -1; break; } d = b[i++]; len += (d & 127) * mul; mul *= 128; } while (d & 128);
      if (d === -1 || b.length < i + len) break;
      this.packet(b[p] >> 4, b.subarray(i, i + len)); p = i + len;
    }
    this.buf = b.slice(p);
  }
  packet(type, body) {
    if (type === 2) { if (body[1]) return this.ws.close(); this.ws.send(packet(0x82, [0, 1, ...str(this.topic), 0])); this.ping = setInterval(() => this.ws.readyState === 1 && this.ws.send(new Uint8Array([0xc0, 0])), 20000); }
    if (type === 9) { this.up = true; this.tries = 0; this.onChange(); }
    if (type === 3) { const n = body[0] << 8 | body[1]; this.onData(body.slice(2 + n)); }
  }
  publish(bytes) { if (!this.up || this.ws.readyState !== 1 || this.ws.bufferedAmount > 60000) return; const t = str(this.topic), b = new Uint8Array(t.length + bytes.length); b.set(t); b.set(bytes, t.length); this.ws.send(packet(0x30, b)); }
  stop() { this.dead = true; try { this.ws.close(); } catch {} }
}

export class Net {
  constructor(secret, onMessage, onStatus) { Object.assign(this, { secret, onMessage, onStatus, sid: crypto.randomUUID().slice(0, 8), born: now(), n: 0, seen: new Map(), relays: [], offset: 0, best: Infinity }); }
  async start() {
    const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(s + this.secret)));
    this.key = await crypto.subtle.importKey('raw', await h('key:'), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const topic = 'lm2570/' + [...await h('topic:')].slice(0, 14).map(b => b.toString(16).padStart(2, '0')).join('');
    this.relays = RELAYS.map(u => new Relay(u, topic, b => this.read(b), () => this.onStatus(this.up)));
  }
  get up() { return this.relays.some(r => r.up); }
  async send(kind, role, data) {
    if (!this.key || !this.up) return;
    const m = { i: this.sid, b: this.born, n: ++this.n, k: kind, o: role, t: now(), d: data }; if (this.last) m.e = this.last;
    const out = await this.seal(m); this.relays.forEach(r => r.publish(out));
  }
  // Encryption is async and a closing page will not wait for it, so the goodbye is sealed in advance.
  async prepareBye(role) { if (this.key) this.bye = await this.seal({ i: this.sid, b: this.born, n: 1, k: 'x', o: role, t: now() }); }
  leave() { if (this.bye) this.relays.forEach(r => r.publish(this.bye)); }
  async seal(m) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify(m))));
    const out = new Uint8Array(12 + ct.length); out.set(iv); out.set(ct, 12); return out;
  }
  async read(b) {
    let m; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.key, b.slice(12)))); } catch { return; }
    if (m.i === this.sid) return;
    const id = m.i + m.k; if ((this.seen.get(id) || 0) >= m.n) return; this.seen.set(id, m.n); // both relays deliver a copy
    const t = now();
    if (m.e && m.e[2] === this.sid) { const rtt = (t - m.e[0]) - (m.t - m.e[1]); if (rtt >= 0 && rtt <= this.best + 25) { this.best = Math.min(this.best, rtt); this.offset = ((m.e[1] - m.e[0]) + (m.t - t)) / 2; } }
    this.last = [m.t, t, m.i];
    this.onMessage(m);
  }
  toLocal(peerTime) { return peerTime - this.offset; }
  stop() { this.relays.forEach(r => r.stop()); }
}
