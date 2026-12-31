// Paper-cut drawing helpers. Everything on the site is drawn here, then baked to /assets.
const NIGHT = new URLSearchParams(location.search).get('m') === 'night';
const OUT = '#3b2116';
let seed = 11, uid = 0;
const R = () => (seed = seed * 16807 % 2147483647, (seed - 1) / 2147483646);
const rr = (a, b) => a + R() * (b - a);
const pick = a => a[Math.floor(R() * a.length)];
const P = NIGHT ? {
  sky:['#10174a','#2b2a7c','#6b4497','#e07f9c'], cloud:['#5a58a8','#7a74c2','#968fd6'],
  far:'#3d4590', mid:'#2e3679', win:'#ffd86b', hill:['#2b4f86','#24616f','#1f7268'], palm:'#17405c',
  river:['#2a4f9c','#2f63ad','#3a78bd']
} : {
  sky:['#3b82bf','#79bfe0','#ffe0b0','#ffbd8f'], cloud:['#d5e6ea','#eef5f2','#fffdf6'],
  far:'#86bccb', mid:'#5b9fb8', win:'#fff0b8', hill:['#5aa5a6','#3f9890','#2f8a7c'], palm:'#22635f',
  river:['#3d93bd','#52a9cb','#74c3d8']
};

/* ---------- paper helpers ---------- */
function blob(cx, cy, rx, ry, n, j = .12) {
  const p = [];
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2 + rr(-j, j), k = 1 + rr(-j, j) * .5;
    p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  let d = `M${p[0]}`;
  for (let i = 1; i <= n; i++) {
    const q = p[i % n], o = p[i - 1], c = Math.hypot(q[0]-o[0], q[1]-o[1]) * .58;
    d += `A${c},${c} 0 0 1 ${q}`;
  }
  return d + 'Z';
}
// d = outline, fold = x of the crease, everything right of it falls into shade
function piece(d, fill, o = {}) {
  const id = 'c' + (++uid), f = o.f === undefined ? 'cut' : o.f;
  let s = `<g ${f ? `filter="url(#${f})"` : ''}><path d="${d}" fill="${fill}"/>`;
  if (o.fold !== undefined || o.inner) s += `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})">${o.inner || ''}`;
  if (o.fold !== undefined) s += `<rect x="${o.fold}" y="-600" width="2600" height="2400" fill="#14203c" opacity="${o.shade ?? .17}"/>
    <rect x="${o.fold - 1.5}" y="-600" width="2" height="2400" fill="#fff" opacity=".4"/>`;
  if (o.fold !== undefined || o.inner) s += '</g>';
  return s + '</g>';
}
const at = (x, y, s, g, extra = '') => `<g transform="translate(${x},${y}) scale(${Array.isArray(s) ? s.join(',') : s}) ${extra}">${g}</g>`;
const mirror = pts => 'M' + pts.map(p => `${-p[0]},${p[1]}`).join('L') + 'L' + [...pts].reverse().map(p => `${p[0]},${p[1]}`).join('L') + 'Z';

/* ---------- sky ---------- */
function cloud(x, y, w, h) {
  const c = P.cloud;
  return `<g>${piece(blob(x, y + h * .22, w * .54, h * .42, 11), c[0])}${piece(blob(x - w * .04, y + h * .06, w * .46, h * .42, 10), c[1])}${piece(blob(x + w * .06, y - h * .1, w * .32, h * .34, 8), c[2])}</g>`;
}
function star(x, y, r, col, n = 5, k = .48) {
  let d = '';
  for (let i = 0; i < n * 2; i++) { const a = i * Math.PI / n - Math.PI / 2, q = i % 2 ? r * k : r; d += (i ? 'L' : 'M') + (x + Math.cos(a) * q) + ',' + (y + Math.sin(a) * q); }
  return piece(d + 'Z', col, { fold: x, shade: .13 });
}
const hung = (x, y, r, c) => `<path d="M${x},-10V${y - r}" stroke="#fff" stroke-opacity=".5" stroke-width="1.6"/>` + star(x, y, r, c);

/* ---------- Bangkok skyline ---------- */
function windows(x, y, w, h, cw = 9, ch = 12) {
  let s = '';
  for (let i = x + 9; i < x + w - 9; i += cw + 8) for (let j = y + 12; j < y + h; j += ch + 9)
    if (R() < (NIGHT ? .72 : .5)) s += `<rect x="${i}" y="${j}" width="${cw}" height="${ch}" fill="${P.win}" opacity="${rr(.4, NIGHT ? 1 : .75)}"/>`;
  return s;
}
const tower = (x, y, w, col, inner = '') => piece(`M${x},${y}h${w}V640h${-w}Z`, col, { fold: x + w * .6, inner: windows(x, y, w, 620 - y) + inner, shade: .13 });
function mahanakhon(x, y) { // the tower with the pixelated bite taken out of it
  const d = `M${x},${y}h74v52h-12v26h-14v26h12v30h14v36h-13v26h-12v28h14v30h12V640h-76Z`;
  return piece(d, P.mid, { fold: x + 44, inner: windows(x, y, 84, 400, 8, 9), shade: .15 });
}
function baiyoke(x, y) {
  return piece(`M${x+36},${y-74}h5v40h14v26h15v36h10V640h-84V${y+28}h12v-36h14v-26h14Z`, P.mid, { fold: x + 44, inner: windows(x - 4, y + 30, 84, 400) + `<rect x="${x}" y="${y+2}" width="84" height="12" fill="#ffd45e"/>`, shade: .15 });
}
function elephantTower(x, y) { // ตึกช้าง
  const d = `M${x},${y+20}q0,-20 20,-20h150q34,0 34,34V640h-46V${y+70}h-32V640h-44V${y+70}h-32V640h-50Z`;
  return piece(d, P.far, { inner: windows(x, y + 80, 204, 400) + `<circle cx="${x+176}" cy="${y+34}" r="9" fill="${NIGHT ? '#ffe28a' : '#2c5d72'}"/><path d="M${x+204},${y+88}q24,10 26,46l-26,-14Z" fill="#fff"/>` });
}
function prang(x, y, s) { // Wat Arun
  const cream = NIGHT ? '#ffe6b0' : '#fbeed6', cr2 = NIGHT ? '#f5c987' : '#eed3ae', gold = '#eeb03c';
  const band = (yy, w, col = gold, n = 9) => { let t = `<rect x="${-w}" y="${yy}" width="${w*2}" height="7" fill="${col}"/>`; for (let i = 0; i < n; i++) t += `<path d="M${-w + (i+.5)*2*w/n - w/n*.8},${yy+7}h${w/n*1.6}l${-w/n*.8},${w/n*1.7}Z" fill="${['#e2735c','#5ab0a0','#eeb03c'][i%3]}"/>`; return t; };
  const top = mirror([[3,-372],[4,-330],[14,-322],[22,-296],[26,-262],[29,-222],[36,-214],[34,-196],[42,-190],[44,-158],[56,-152],[56,-128]]);
  const t1 = mirror([[60,-134],[70,-126],[72,-88],[92,-82],[92,-70]]);
  const t2 = mirror([[98,-78],[108,-70],[112,-36],[140,-30],[146,0]]);
  let ribs = ''; for (let i = -2; i <= 2; i++) ribs += `<path d="M${i*4},-322Q${i*11},-270 ${i*13},-190" stroke="${cr2}" stroke-width="3.5" fill="none"/>`;
  return at(x, y, s,
    piece(t2, cr2, { fold: 0, inner: band(-66, 112, '#e2735c', 13) + band(-26, 146, gold, 17) }) +
    piece(t1, cream, { fold: 0, inner: band(-122, 72, '#5ab0a0', 9) + band(-80, 92, gold, 11) + `<path d="M-15,-70v-26q15,-20 30,0v26Z" fill="#b9634b"/>` }) +
    piece(top, cream, { fold: 0, inner: ribs + band(-296, 30, '#e2735c', 5) + band(-240, 34, '#5ab0a0', 5) + band(-190, 46, gold, 7) + band(-150, 60, '#e2735c', 7) }) +
    `<path d="M0,-420V-368M-7,-396q7,10 14,0M-5,-408q5,8 10,0" stroke="${gold}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
}
function bridge(x, y) { // Rama VIII
  let c = '';
  for (let i = 0; i < 15; i++) c += `<path d="M${x},${y - 330 + i * 9}L${x + 70 + i * 30},${y}" stroke="${NIGHT ? '#ffd977' : '#fff6dc'}" stroke-width="2.4" opacity=".9"/>`;
  for (let i = 0; i < 9; i++) c += `<path d="M${x},${y - 330 + i * 12}L${x - 60 - i * 15},${y}" stroke="${NIGHT ? '#ffd977' : '#fff6dc'}" stroke-width="2.4" opacity=".9"/>`;
  const py = `M${x-6},${y-372}L${x},${y-398}L${x+6},${y-372}L${x+10},${y-210}L${x+46},${y+44}h-20L${x},${y-168}L${x-26},${y+44}h-20L${x-10},${y-210}Z`;
  return c + piece(`M${x-250},${y-4}H${x+640}v22H${x-250}Z`, NIGHT ? '#c9a24c' : '#e8d3a2', { inner: `<rect x="${x-250}" y="${y+10}" width="1000" height="8" fill="#a9793e"/>` }) + piece(py, '#f1b73d', { fold: x });
}
function palm(x, y, h, s = 1, col = P.palm, col2) {
  let g = `<path d="M0,0Q${-h*.1},${-h*.5} 0,${-h}" stroke="${col2 || col}" stroke-width="${9*s}" fill="none"/>`;
  [-170,-145,-110,-70,-35,-10,20,160].forEach(a => { const L = 52 * s; g += `<path transform="translate(0,${-h}) rotate(${a})" d="M0,0Q${L*.5},${-L*.36} ${L},${L*.14}Q${L*.5},${-L*.02} 0,0Z" fill="${col}"/>`; });
  return `<g transform="translate(${x},${y})">${g}</g>`;
}
function wave(y, col, w, amp) {
  let d = `M-60,${y}`; for (let x = -60; x < 3300; x += w) d += `q${w*.25},${-amp} ${w*.5},0t${w*.5},0`;
  return piece(d + `V${y+130}H-60Z`, col);
}
function longtail(x, y, s) {
  return at(x, y, s, piece('M-150,-34Q-120,-6 -80,0H90Q130,-2 150,-14L146,-26Q80,-18 -60,-20Q-110,-24 -150,-34Z', '#a65a32', { inner: '<path d="M-160,-20Q0,6 160,-14" stroke="#f3c14b" stroke-width="5" fill="none"/>' }) +
    piece('M-50,-66Q20,-82 96,-66L92,-56Q20,-68 -46,-56Z', '#e8574a') + '<path d="M-38,-58V-18M28,-64V-18M84,-58V-18" stroke="#7a4527" stroke-width="4"/>' +
    '<path d="M-138,-32q-16,14 -10,34M-134,-30q-4,16 6,30M-130,-28q8,12 18,24" stroke-width="5" fill="none" stroke="#ff7fa5"/><path d="M-134,-30q-10,14 -2,30" stroke-width="4" fill="none" stroke="#ffd84f"/>');
}

/* ---------- ground props ---------- */
function tuft(x, y, s, col, n = 6) {
  let d = 'M-34,0'; for (let i = 0; i < n; i++) { const a = -34 + i * 68 / n, m = a + 34 / n, h = rr(34, 66), l = (i - n / 2 + .5) * 5; d += `L${a + 2},-12Q${m + l * .4},${-h * .6} ${m + l},${-h}Q${m + l * .3 + 6},${-h * .5} ${a + 68 / n - 1},-12`; }
  return at(x, y, s, piece(d + 'L34,0Z', col));
}
function flower(x, y, r, c) {
  return `<path d="${blob(x, y, r, r * .92, 9, .05)}" fill="${c[0]}"/><path d="${blob(x, y, r * .68, r * .62, 8, .05)}" fill="${c[1]}"/><path d="${blob(x, y, r * .36, r * .33, 6, .05)}" fill="${c[2]}"/>`;
}
const GOLD = ['#f59a1f','#ffb52e','#ffd35a'], YEL = ['#f4bd26','#ffd84a','#ffec94'];
function marigolds(x, y, w, s = 1) { // ดาวเรือง replaces the wheat rows
  let d = `M0,0`, f = '', n = Math.round(w / 26);
  for (let i = 0; i < n; i++) { const a = i * w / n, h = rr(34, 58), m = a + w / n / 2; d += `L${a},-20L${m + rr(-6, 6)},${-h}L${a + w / n},-20`; f += flower(m + rr(-4, 4), -h - rr(2, 16), rr(15, 21), i % 3 === 1 ? YEL : GOLD); }
  return at(x, y, s, `<g filter="url(#cut)"><path d="${d}L${w - 6},0Z" fill="#3fa24a"/><path d="M4,0L0,-14H${w}L${w-6},0Z" fill="#358c42"/></g><g filter="url(#cutS)">${f}</g>`);
}
function plank(x, y, w, h, rot, col = '#a8743f') {
  return `<g transform="translate(${x},${y}) rotate(${rot})">${piece(`M0,0L6,${-h}L${w * .5},${-h - 8}L${w - 4},${-h + 5}L${w},0Z`, col, { inner: `<path d="M${w*.3},4Q${w*.5},${-h*.5} ${w*.32},${-h-8}M${w*.7},4Q${w*.52},${-h*.4} ${w*.74},${-h-8}" stroke="#7d5229" stroke-width="4" fill="none" opacity=".6"/>` })}<circle cx="${w*.3}" cy="${-h*.4}" r="3.5" fill="#5e3a1b"/><circle cx="${w*.7}" cy="${-h*.42}" r="3.5" fill="#5e3a1b"/></g>`;
}
function tree(x, y) {
  const g = NIGHT ? ['#1f6b4d','#2c8658','#3da064'] : ['#2c8d4e','#3fa857','#58be62'];
  const trunk = `M${x-52},${y}Q${x-34},${y-110} ${x-42},${y-210}L${x-150},${y-310}L${x-128},${y-322}L${x-30},${y-262}V${y-380}H${x+30}V${y-250}L${x+120},${y-318}L${x+138},${y-300}L${x+42},${y-196}Q${x+38},${y-90} ${x+64},${y}Q${x},${y-20} ${x-52},${y}Z`;
  const rings = `<circle cx="${x-10}" cy="${y-120}" r="22" fill="none" stroke="#6d4320" stroke-width="7" opacity=".45"/><circle cx="${x-10}" cy="${y-120}" r="44" fill="none" stroke="#6d4320" stroke-width="7" opacity=".3"/>`;
  let dots = ''; for (let i = 0; i < 46; i++) dots += `<circle cx="${x + rr(-290, 290)}" cy="${y - rr(330, 690)}" r="${rr(4, 9)}" fill="${pick(['#a6dc6c','#c9e86b','#7fd07b'])}" opacity=".75"/>`;
  let s = piece(blob(x - 160, y - 410, 135, 105, 9), g[0], { fold: x - 150 }) + piece(blob(x + 165, y - 415, 140, 105, 9), g[0], { fold: x + 170 });
  s += piece(trunk, '#8a5a2e', { fold: x + 2, inner: rings, shade: .26 });
  s += piece(blob(x, y - 530, 292, 178, 15), g[1], { fold: x + 6, inner: dots, shade: .2 });
  s += piece(blob(x - 128, y - 500, 128, 118, 10), g[2], { fold: x - 112, inner: dots }) + piece(blob(x + 138, y - 520, 122, 112, 10), g[1], { fold: x + 150, inner: dots }) + piece(blob(x + 4, y - 590, 112, 100, 9), g[2], { fold: x + 14, inner: dots });
  // ราชพฤกษ์ blossoms, hanging in chains
  [[-232,-430,5],[-168,-396,6],[-86,-392,5],[-18,-400,4],[92,-404,6],[170,-420,5],[238,-444,5]].forEach(([dx, dy, n]) => {
    let c = `<path d="M${x+dx},${y+dy-16}v${n*17+8}" stroke="#5f8f37" stroke-width="3"/>`;
    for (let i = 0; i < n; i++) c += flower(x + dx + (i % 2 ? 7 : -7), y + dy + i * 17, 14 - i * 1.3, YEL);
    s += `<g filter="url(#cutS)">${c}</g>`;
  });
  return s;
}
function lantern(x, y, s, rot = 0, txt = '') {
  return `<g transform="translate(${x},${y}) scale(${s}) rotate(${rot})"><circle r="92" cy="-44" fill="url(#glow)" opacity="${NIGHT ? .95 : .5}"/>${piece('M-38,-84Q-34,-104 0,-106Q34,-104 38,-84L28,0H-28Z', 'url(#lan)', { fold: 6, shade: .1 })}<path d="M-28,-1H28" stroke="#b5602a" stroke-width="5"/><path d="M0,2q-9,-12 0,-24q9,12 0,24" fill="#fff3b0"/>${txt}</g>`;
}
function tuktuk(x, y, s) {
  return at(x, y, s, `<ellipse cx="0" cy="0" rx="150" ry="13" fill="#1b2b20" opacity=".28"/>
   <g filter="url(#cut)"><circle cx="86" cy="-24" r="25" fill="#33343c"/><circle cx="86" cy="-24" r="11" fill="#d9dde0"/><circle cx="-112" cy="-22" r="23" fill="#33343c"/><circle cx="-112" cy="-22" r="10" fill="#d9dde0"/></g>
   <path d="M-86,-86L-104,-176M-22,-90V-176M112,-90V-176" stroke="#e9eef0" stroke-width="8"/>
   ${piece('M8,-142Q8,-150 18,-150H98Q108,-150 108,-140V-84H8Z', '#e8574a', { inner: '<path d="M33,-150V-80M58,-150V-80M83,-150V-80" stroke="#b83c36" stroke-width="4"/>' })}
   ${piece('M-32,-92H122Q136,-92 136,-74V-40Q136,-34 128,-34H-78L-72,-56H-40Z', '#2f7fc4', { fold: 52, inner: '<rect x="-90" y="-66" width="240" height="9" fill="#ffd34d"/><rect x="-90" y="-52" width="240" height="5" fill="#fff"/>' })}
   ${piece('M-128,-94H-78L-66,-34H-146Q-152,-70 -128,-94Z', '#2f7fc4', { inner: '<rect x="-160" y="-54" width="100" height="8" fill="#ffd34d"/>' })}
   <circle cx="-138" cy="-72" r="12" fill="#fff2b3" stroke="#d8a92f" stroke-width="4"/>
   <path d="M-92,-96L-74,-116L-60,-112" stroke="#33343c" stroke-width="6" fill="none" stroke-linecap="round"/>
   ${piece('M-128,-172Q-126,-204 -96,-206H104Q130,-206 132,-172Z', '#ffc933', { fold: 40, inner: '<path d="M-130,-178H140" stroke="#e8574a" stroke-width="9"/>' })}
   ${piece('M-54,-232H30V-206H-54Z', '#fff7e0')}<text x="-12" y="-212" font-size="19" text-anchor="middle" fill="#c23d35">ตุ๊กตุ๊ก</text>`);
}
function panIcon() { // หมูกระทะ: domed grill with a soup moat
  return `<g filter="url(#cutS)"><path d="M-46,0H46L36,20H-36Z" fill="#8a4b2a"/><ellipse cx="0" cy="-2" rx="54" ry="13" fill="#5d636d"/><ellipse cx="0" cy="-4" rx="46" ry="9" fill="#f2c987"/><path d="M-32,-5Q-24,-34 0,-35Q24,-34 32,-5Q0,4 -32,-5Z" fill="#767d89"/><path d="M-22,-16q9,-9 18,-2l-3,8q-8,-4 -14,1ZM2,-29q12,-1 14,7l-8,4q-2,-6 -7,-5Z" fill="#ef8d7d"/><path d="M6,-13q9,-5 16,1l-3,6q-7,-4 -12,0Z" fill="#d9695a"/></g>`;
}
function stall(x, y, s) {
  let aw = ''; for (let i = 0; i < 8; i++) { const w = 42, a = -168 + i * w; aw += `<path d="M${-146 + i * 36.5},-300H${-146 + (i+1) * 36.5}L${a + w},-236a${w/2},17 0 0 1 ${-w},0Z" fill="${i % 2 ? '#fff6e2' : '#e8574a'}"/>`; }
  const steam = [[-22,0],[4,-10],[28,2]].map(([a, b]) => `<path d="M${a},${-168+b}q-12,-13 0,-26t0,-26" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" opacity=".85"/>`).join('');
  return at(x, y, s, `<ellipse cx="0" cy="0" rx="180" ry="14" fill="#1b2b20" opacity=".28"/>
   <path d="M-138,-4V-300M138,-4V-300" stroke="#9b6635" stroke-width="13"/><path d="M-134,-4V-300M142,-4V-300" stroke="#6f4520" stroke-width="4"/>
   ${piece('M-150,-112H150V-94H140V0H-140V-94H-150Z', '#c78d4f', { fold: 58, inner: '<rect x="-160" y="-112" width="320" height="18" fill="#e3b272"/><path d="M-70,-94V0M0,-94V0M70,-94V0" stroke="#9b6635" stroke-width="4"/>' })}
   ${piece('M-92,-80H92V-26H-92Z', '#fff7e0')}<text x="0" y="-42" font-size="36" text-anchor="middle" fill="#c23d35">หมูกระทะ</text>
   ${at(0, -132, 1.12, panIcon())}${steam}
   <g filter="url(#cutS)"><path d="M-128,-112h26l-4,-34h-18Z" fill="#7cc36a"/><path d="M-128,-140q12,-26 26,0" fill="#4fa353"/><path d="M96,-112h30v-26h-30Z" fill="#e35b4b"/><path d="M106,-138h10v-15h-10Z" fill="#c23d35"/></g>
   <g filter="url(#cut)">${aw}</g>${piece('M-152,-314H152V-296H-152Z', '#c23d35')}`);
}
function stool(x, y, c) { return at(x, y, 1, piece('M-24,-38H24L30,0H20L16,-22H-16L-20,0H-30Z', c) + piece('M-28,-46H28V-36H-28Z', c)); }

/* ---------- characters (original) ---------- */
const limb = (d, c, w = 17) => `<path d="${d}" stroke="${OUT}" stroke-width="${w + 9}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const ink = `stroke="${OUT}" stroke-width="5" stroke-linejoin="round"`;
const ele = (x, y, k = 1) => `<g transform="translate(${x},${y}) scale(${k})" fill="#fff"><ellipse rx="8" ry="5.6"/><circle cx="8" cy="-3" r="4.6"/><path d="M11,-3q5,4 2,9" stroke="#fff" stroke-width="2.6" fill="none"/><path d="M-6,3v6h4v-6M3,3v6h4v-6"/></g>`;
function pants(c, band) { // กางเกงช้าง
  const id = 'p' + (++uid), d = 'M-33,-74L33,-74Q48,-42 41,-15L7,-15L0,-40L-7,-15L-41,-15Q-48,-42 -33,-74Z';
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${c}"/><g clip-path="url(#${id})">${ele(-24,-52,.95)}${ele(20,-54,.95)}${ele(-28,-31,.8)}${ele(24,-33,.8)}<path d="M-50,-20H50" stroke="${band}" stroke-width="8"/><path d="M0,-80V0H60V-80Z" fill="#14203c" opacity=".12"/></g><path d="${d}" fill="none" ${ink}/>`;
}
const feet = c => `<ellipse cx="-24" cy="-8" rx="21" ry="11.5" fill="${c}" ${ink}/><ellipse cx="26" cy="-8" rx="21" ry="11.5" fill="${c}" ${ink}/>`;
const shirt = (c, trim) => `<path d="M-30,-116Q0,-128 30,-116L37,-66Q0,-56 -37,-66Z" fill="${c}" ${ink}/><path d="M-34,-80Q0,-70 35,-80" stroke="${trim}" stroke-width="6" fill="none"/>`;
const hat = (x, y, rot, a, b) => `<g transform="translate(${x},${y}) rotate(${rot})"><path d="M-25,0L0,-62L25,0Q0,10 -25,0Z" fill="${a}" ${ink}/><path d="M-17,-16Q0,-8 18,-17L13,-31Q0,-24 -12,-31Z" fill="${b}"/><circle cy="-64" r="10" fill="${b}" ${ink}/></g>`;
const eyes = (dx, y, gap, happy) => happy
  ? `<path d="M${dx-gap-9},${y+4}q9,-15 18,0M${dx+gap-9},${y+4}q9,-15 18,0" stroke="${OUT}" stroke-width="6" fill="none" stroke-linecap="round"/>`
  : `<ellipse cx="${dx-gap}" cy="${y}" rx="8" ry="12" fill="${OUT}"/><ellipse cx="${dx+gap}" cy="${y}" rx="8" ry="12" fill="${OUT}"/><circle cx="${dx-gap+2.5}" cy="${y-5}" r="3.4" fill="#fff"/><circle cx="${dx+gap+2.5}" cy="${y-5}" r="3.4" fill="#fff"/>`;
const blush = (dx, y, g) => `<ellipse cx="${dx-g}" cy="${y}" rx="10" ry="6.5" fill="#ff8a7a" opacity=".75"/><ellipse cx="${dx+g}" cy="${y}" rx="10" ry="6.5" fill="#ff8a7a" opacity=".75"/>`;
const grin = (x, y, w, open) => open
  ? `<path d="M${x-w},${y}Q${x},${y+5} ${x+w},${y}Q${x+w-2},${y+21} ${x},${y+22}Q${x-w+2},${y+21} ${x-w},${y}Z" fill="#8c2f2b" stroke="${OUT}" stroke-width="4" stroke-linejoin="round"/><path d="M${x-w*.55},${y+17}Q${x},${y+8} ${x+w*.55},${y+17}Q${x},${y+24} ${x-w*.55},${y+17}Z" fill="#ff8a7a"/>`
  : `<path d="M${x-w},${y}Q${x},${y+14} ${x+w},${y}" stroke="${OUT}" stroke-width="5" fill="none" stroke-linecap="round"/>`;

function tag(x, y, t, c) {
  return `<g transform="translate(${x},${y})">${piece('M-38,-40H38V-6H11L0,8L-11,-6H-38Z', c, { f: 'cutS' })}<text x="0" y="-14" font-size="25" text-anchor="middle" fill="#fff">${t}</text></g>`;
}
