// Scene layers and sprites. window.ART[name] = { w, h, scale, svg }
const W = 3200, WB = 2600, H = 1080;
const cutF = (id, e, dx, dy, b, o) => `<filter id="${id}" x="-25%" y="-25%" width="150%" height="160%" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="${e}" result="m"/><feFlood flood-color="#fffaf0" flood-opacity=".8"/><feComposite in2="m" operator="in" result="edge"/><feGaussianBlur in="m" stdDeviation="${b}"/><feOffset dx="${dx}" dy="${dy}"/><feColorMatrix values="0 0 0 0 .06 0 0 0 0 .1 0 0 0 0 .2 0 0 0 ${o} 0" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="edge"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const DEFS = (w, h) => `<defs>
 <linearGradient id="cliff" x2="0" y2="1"><stop offset="0" stop-color="${NIGHT ? '#7a5a4a' : '#a8743a'}"/><stop offset="1" stop-color="${NIGHT ? '#9c7552' : '#d5a55e'}"/></linearGradient>
 <linearGradient id="lan" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset=".6" stop-color="#ffd27a"/><stop offset="1" stop-color="#fff3c4"/></linearGradient>
 <radialGradient id="glow"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffc45a" stop-opacity="0"/></radialGradient>
 ${cutF('cut', 1, 3, 5, 3.5, .5)}${cutF('cutS', .7, 1.5, 2.5, 1.6, .42)}${cutF('cutBig', 1.2, 0, 14, 9, .7)}${cutF('sticker', 3, 4, 6, 3.5, .5)}
 <filter id="moonlight" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB"><feColorMatrix values=".84 0 0 0 0 0 .84 0 0 .01 0 0 .98 0 .05 0 0 0 1 0"/></filter>
 <filter id="bake" filterUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency=".03 .75" numOctaves="2" seed="3" result="a"/><feTurbulence type="fractalNoise" baseFrequency=".75 .03" numOctaves="2" seed="8" result="b"/>
  <feComposite in="a" in2="b" operator="arithmetic" k2=".5" k3=".5"/><feColorMatrix values=".55 0 0 0 .68 .55 0 0 0 .68 .55 0 0 0 .68 0 0 0 0 1" result="weave"/>
  <feTurbulence type="fractalNoise" baseFrequency=".009" numOctaves="4" seed="5"/><feColorMatrix values=".5 0 0 0 .74 .5 0 0 0 .74 .5 0 0 0 .74 0 0 0 0 1" result="wash"/>
  <feComposite in="SourceGraphic" in2="weave" operator="arithmetic" k1="1"/><feComposite in2="wash" operator="arithmetic" k1="1"/></filter></defs>`;
const moon = g => `<g ${NIGHT ? 'filter="url(#moonlight)"' : ''}>${g}</g>`;

/* ---------- characters, one drawing per pose ---------- */
const POSES = ['idle','blink','walk1','walk2','wave','joy','hold','peace','shy','eat'];
const hand = (x, y, c) => `<circle cx="${x}" cy="${y}" r="12" fill="${c}" ${ink}/>`;
const ARMS = {
  idle:['M-28,-102Q-58,-92 -54,-70','M28,-102Q58,-92 54,-70'], walk1:['M-28,-102Q-62,-96 -66,-78','M28,-102Q46,-88 40,-68'], walk2:['M-28,-102Q-46,-88 -40,-68','M28,-102Q62,-96 66,-78'],
  wave:['M-28,-102Q-58,-92 -54,-70','M28,-104Q78,-98 94,-134'], joy:['M-28,-104Q-74,-104 -92,-138','M28,-104Q74,-104 92,-138'],
  hold:['M-28,-102Q-58,-92 -54,-70','M28,-102Q58,-92 88,-98'], peace:['M-28,-102Q-62,-84 -44,-66','M28,-104Q82,-92 86,-126'],
  shy:['M-30,-98Q-76,-104 -50,-132','M30,-98Q80,-104 60,-132'], eat:['M-28,-102Q-58,-92 -54,-70','M28,-102Q58,-92 54,-70'] };
ARMS.blink = ARMS.idle;
const endOf = d => d.split(' ').pop().split(',').map(Number);
const legs = (p, c) => p === 'walk1' ? `<ellipse cx="-34" cy="-14" rx="20" ry="11.5" transform="rotate(24 -34 -14)" fill="${c}" ${ink}/><ellipse cx="34" cy="-9" rx="21" ry="11.5" transform="rotate(-8 34 -9)" fill="${c}" ${ink}/>`
  : p === 'walk2' ? `<ellipse cx="-14" cy="-8" rx="21" ry="11.5" fill="${c}" ${ink}/><ellipse cx="14" cy="-15" rx="20" ry="11.5" transform="rotate(14 14 -15)" fill="${c}" ${ink}/>` : feet(c);
const face = (p, dx, y, gap) => p === 'blink' ? `<path d="M${dx-gap-8},${y+2}h16M${dx+gap-8},${y+2}h16" stroke="${OUT}" stroke-width="5.5" stroke-linecap="round"/>` : eyes(dx, y, gap, ['joy','hold','shy','eat'].includes(p));
const vee = (x, y, c) => limb(`M${x},${y}L${x-9},${y-25}`, c, 8) + limb(`M${x},${y}L${x+10},${y-25}`, c, 8) + hand(x, y, c);
function monkey(p) {
  const fur = '#8d5430', skin = '#fbd3a0', y = -170, [L, Rr] = ARMS[p], e = endOf(Rr), l = endOf(L);
  const arms = limb(Rr, fur) + (p === 'peace' ? vee(e[0], e[1] - 6, skin) : hand(e[0], e[1] - 3, skin)), back = limb(L, fur) + (['joy','shy'].includes(p) ? hand(l[0], l[1] - 3, skin) : '');
  return `<g filter="url(#sticker)">${limb('M-28,-62C-86,-52 -108,-92 -88,-122C-74,-142 -48,-126 -60,-106', fur, 11)}
    ${legs(p, fur)}${pants('#2b55a3', '#ffd34d')}${p === 'shy' ? '' : back}${shirt('#e8483f', '#ffd34d')}${p === 'shy' ? '' : arms}
    <circle cx="-60" cy="${y+2}" r="23" fill="${fur}" ${ink}/><circle cx="-60" cy="${y+2}" r="12" fill="${skin}"/><circle cx="62" cy="${y+2}" r="23" fill="${fur}" ${ink}/><circle cx="62" cy="${y+2}" r="12" fill="${skin}"/>
    <ellipse cx="0" cy="${y}" rx="62" ry="56" fill="${fur}" ${ink}/>
    <path d="M8,${y-22}C-2,${y-46} -46,${y-38} -42,${y-4}C-40,${y+12} -44,${y+48} 10,${y+49}C60,${y+48} 58,${y+12} 56,${y-4}C58,${y-38} 18,${y-46} 8,${y-22}Z" fill="${skin}"/>
    ${face(p, 8, y - 4, 19)}${blush(8, y + 17, 34)}<path d="M4,${y+11}q4,4 8,0" stroke="${OUT}" stroke-width="4.5" fill="none" stroke-linecap="round"/>${p === 'shy' ? grin(8, y + 24, 9) : grin(8, y + (p === 'eat' ? 19 : 21), p === 'eat' ? 20 : 15, true)}
    <path d="M-10,${y-52}q-4,-18 -20,-16q8,6 6,18" fill="${fur}" ${ink}/>${hat(16, y - 48, 10, '#ffd34d', '#e8483f')}${p === 'shy' ? back + arms : ''}</g>`;
}
function bear(p) {
  const fur = '#dfa04b', skin = '#fff0d2', y = -172, snack = ['idle','blink','walk1','walk2'].includes(p), [L, R0] = ARMS[p], Rr = snack ? 'M28,-104Q54,-92 68,-106' : R0, e = endOf(Rr);
  const back = limb(L, fur, 19), arms = limb(Rr, fur, 19) + (p === 'peace' ? vee(e[0], e[1] - 6, fur) : '');
  const satay = `<path d="M70,-100L82,-186" stroke="${OUT}" stroke-width="8" stroke-linecap="round"/><path d="M70,-100L82,-186" stroke="#f1d59a" stroke-width="4"/><g ${ink}><ellipse cx="75" cy="-135" rx="15" ry="12" fill="#b5532f"/><ellipse cx="78" cy="-155" rx="15" ry="12" fill="#cf6a3a"/><ellipse cx="81" cy="-175" rx="14" ry="12" fill="#b5532f"/></g>`;
  return `<g filter="url(#sticker)"><circle cx="-42" cy="-72" r="13" fill="${fur}" ${ink}/>${legs(p, fur)}${pants('#c23f86', '#8fe0cf')}${p === 'shy' ? '' : back}${shirt('#22a18f', '#fff0d2')}${snack ? satay : ''}${p === 'shy' ? '' : arms}
    <circle cx="-45" cy="${y-44}" r="22" fill="${fur}" ${ink}/><circle cx="-45" cy="${y-44}" r="11" fill="#f7c98a"/><circle cx="47" cy="${y-44}" r="22" fill="${fur}" ${ink}/><circle cx="47" cy="${y-44}" r="11" fill="#f7c98a"/>
    <ellipse cx="0" cy="${y}" rx="67" ry="58" fill="${fur}" ${ink}/>${face(p, 10, y - 8, 27)}${blush(10, y + 14, 42)}
    <ellipse cx="12" cy="${y+20}" rx="29" ry="23" fill="${skin}"/><path d="M2,${y+4}q10,-6 20,0q0,11 -10,13q-10,-2 -10,-13Z" fill="${OUT}"/><path d="M12,${y+16}v6" stroke="${OUT}" stroke-width="4"/>${grin(12, y + 22, p === 'eat' ? 15 : 11, ['joy','eat','wave','peace','hold'].includes(p))}
    ${hat(-6, y - 54, -8, '#8fe0cf', '#c23f86')}${p === 'shy' ? back + arms : ''}</g>`;
}
const sheet = f => POSES.map((p, i) => at(150 + (i % 5) * 300, 352 + Math.floor(i / 5) * 380, 1, f(p))).join('');

/* ---------- more Bangkok ---------- */
function ferris(x, y, r) { // Asiatique
  let s = `<path d="M${x-70},640L${x},${y}L${x+70},640" stroke="#fff" stroke-width="12" fill="none"/><circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#fff" stroke-width="9"/><circle cx="${x}" cy="${y}" r="${r*.7}" fill="none" stroke="#fff" stroke-width="4"/>`, c = '';
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; s += `<path d="M${x},${y}L${X},${Y}" stroke="#fff" stroke-width="3.5"/>`; c += `<rect x="${X-12}" y="${Y-4}" width="24" height="24" rx="7" fill="${['#e8574a','#ffc933','#22a18f','#ff7fa5'][i%4]}"/>`; }
  return `<g filter="url(#cutS)">${s}<circle cx="${x}" cy="${y}" r="15" fill="#e8574a"/>${c}</g>`;
}
function swing(x, y) { // เสาชิงช้า
  const red = '#d8432f';
  return piece(`M${x-86},${y}L${x-58},${y-310}h20L${x-40},${y}Z`, red, { fold: x - 60 }) + piece(`M${x+86},${y}L${x+58},${y-310}h-20L${x+40},${y}Z`, red, { fold: x + 60 }) +
    piece(`M${x-110},${y-300}Q${x-84},${y-322} ${x-70},${y-318}H${x+70}Q${x+84},${y-322} ${x+110},${y-300}L${x+70},${y-292}H${x-70}Z`, red) + piece(`M${x-78},${y-326}Q${x-40},${y-338} ${x},${y-372}Q${x+40},${y-338} ${x+78},${y-326}Z`, '#e8583c', { fold: x, inner: `<path d="M${x-40},${y-328}q40,-26 80,0" stroke="#ffc933" stroke-width="5" fill="none"/>` }) +
    piece(`M${x-128},${y}h62l-8,-24h-46ZM${x+128},${y}h-62l8,-24h46Z`, '#fbeed6');
}
function goldenMount(x, y) { // ภูเขาทอง
  return piece(`M${x-190},${y}Q${x-150},${y-120} ${x-92},${y-170}H${x+92}Q${x+150},${y-120} ${x+190},${y}Z`, NIGHT ? '#cfc8dd' : '#f4ecdc', { fold: x + 10, inner: `<path d="M${x-190},${y-40}Q${x},${y-90} ${x+190},${y-30}M${x-150},${y-104}Q${x},${y-140} ${x+150},${y-96}" stroke="#4ba06b" stroke-width="22" fill="none" opacity=".75"/>` }) +
    piece(`M${x-78},${y-168}h156v-26h-156Z`, '#fff7e4') + piece(`M${x-60},${y-192}h120l-12,-22h-10Q${x+34},${y-268} ${x+14},${y-286}L${x},${y-388}L${x-14},${y-286}Q${x-34},${y-268} ${x-38},${y-214}h-10Z`, '#f1b73d', { fold: x });
}
function sala(x, y) { // ศาลาทายใจ
  const post = a => piece(`M${x+a-9},${y}V${y-190}h18V${y}Z`, '#b5442f');
  return `<ellipse cx="${x}" cy="${y}" rx="190" ry="14" fill="#1b2b20" opacity=".28"/>` + piece(`M${x-172},${y}v-30h344v30Z`, '#e3b272', { inner: `<path d="M${x-172},${y-16}h344" stroke="#9b6635" stroke-width="4"/>` }) + post(-140) + post(140) + post(-64) + post(64) +
    piece(`M${x-206},${y-176}Q${x-120},${y-196} ${x-92},${y-262}H${x+92}Q${x+120},${y-196} ${x+206},${y-176}Z`, '#2f8a63', { fold: x, inner: `<path d="M${x-206},${y-182}H${x+206}" stroke="#ffc933" stroke-width="11"/>` }) +
    piece(`M${x-122},${y-254}Q${x-50},${y-278} ${x},${y-350}Q${x+50},${y-278} ${x+122},${y-254}Z`, '#e8703a', { fold: x, inner: `<path d="M${x-122},${y-258}H${x+122}" stroke="#ffc933" stroke-width="9"/>` }) +
    `<path d="M${x},${y-348}q-8,-20 4,-42" stroke="#ffc933" stroke-width="7" fill="none" stroke-linecap="round"/>` + piece(`M${x-90},${y-168}h180v54h-180Z`, '#fff7e0') + `<text x="${x}" y="${y-130}" font-size="33" text-anchor="middle" fill="#c23d35">ใจตรงกัน</text>` +
    at(x, y - 66, 1.5, heartPiece('#e8483f'));
}
const heartPiece = c => piece('M0,22C-34,-2 -26,-26 -11,-24Q-3,-23 0,-14Q3,-23 11,-24C26,-26 34,-2 0,22Z', c, { f: 'cutS', fold: 0, shade: .12 });
function booth(x, y) { // ตู้ถ่ายรูป
  return `<ellipse cx="${x}" cy="${y}" rx="170" ry="14" fill="#1b2b20" opacity=".28"/>` + piece(`M${x-150},${y}V${y-300}H${x+150}V${y}Z`, '#ff8fb0', { fold: x + 62, inner: [...Array(9)].map((_, i) => `<path d="M${x-150+i*38},${y}v-300" stroke="#fff" stroke-width="9" opacity=".5"/>`).join('') }) +
    piece(`M${x-128},${y-8}V${y-212}H${x+34}V${y-8}Z`, '#3c3566') + piece(`M${x-128},${y-212}h84q10,90 -26,176h-58Z`, '#e8574a', { inner: `<path d="M${x-104},${y-212}q8,90 -8,180M${x-76},${y-212}q10,90 -14,180" stroke="#b83c36" stroke-width="5" fill="none"/>` }) +
    piece(`M${x-164},${y-292}h328v-62h-328Z`, '#fff7e0') + `<text x="${x}" y="${y-311}" font-size="36" text-anchor="middle" fill="#c23f86">ถ่ายรูปคู่</text>` + at(x + 92, y - 170, 1.25, `<g filter="url(#cutS)"><path d="M-34,-22H-16L-10,-34H12L18,-22H34V22H-34Z" fill="#3f4a63"/><circle r="15" fill="#dfe8ee"/><circle r="9" fill="#2f7fc4"/></g>`) + piece(`M${x+66},${y-116}h52v82h-52Z`, '#fff', { f: 'cutS', inner: `<rect x="${x+72}" y="${y-110}" width="40" height="30" fill="#8ecbe6"/><rect x="${x+72}" y="${y-74}" width="40" height="30" fill="#ffd86b"/>` });
}
const rocket = (x, y, c, rot = 0, s = 1) => `<g transform="translate(${x},${y}) rotate(${rot}) scale(${s})"><path d="M0,0V70" stroke="#c89a5b" stroke-width="6"/>${piece('M-16,0V-62H16V0Z', c, { fold: 3, f: 'cutS', inner: '<path d="M-20,-14L20,-34M-20,-38L20,-58" stroke="#fff" stroke-width="9"/>' })}${piece('M-23,-60L0,-98L23,-60Z', '#e8483f', { fold: 0, f: 'cutS' })}</g>`;
function pad(x, y) {
  return `<ellipse cx="${x}" cy="${y}" rx="150" ry="13" fill="#1b2b20" opacity=".28"/>` + rocket(x - 78, y - 100, '#2f7fc4', -9, 1.25) + rocket(x, y - 118, '#f0a021', 0, 1.45) + rocket(x + 78, y - 100, '#22a18f', 9, 1.25) +
    piece(`M${x-128},${y}V${y-96}H${x+128}V${y}Z`, '#a8743f', { fold: x + 40, inner: `<path d="M${x-128},${y-64}h256M${x-128},${y-32}h256" stroke="#7d5229" stroke-width="4"/>` }) + piece(`M${x-86},${y-78}h172v52h-172Z`, '#fff7e0') + `<text x="${x}" y="${y-41}" font-size="33" text-anchor="middle" fill="#c23d35">จุดพลุ</text>`;
}
const ground = () => {
  const G = NIGHT ? ['#2a8a55','#1f7448','#57b46a'] : ['#48b454','#2f9446','#8ad768'];
  let S = `<rect y="890" width="${W}" height="190" fill="url(#cliff)"/>`;
  for (let i = 0; i < 20; i++) { const x = i * 172 + rr(-20, 20); S += `<path d="M${x},900L${x+rr(20,60)},1080h${rr(50,96)}L${x+rr(90,130)},900Z" fill="#8a5a2a" opacity="${rr(.12,.3)}"/><path d="M${x},900L${x+rr(-14,26)},1080" stroke="#ffe6b5" stroke-width="3" opacity=".55"/>`; }
  let lip = 'M-20,676', x0 = -20; while (x0 < W + 20) { const w = rr(70, 110); lip += `q${w*.5},${-rr(5,14)} ${w},0`; x0 += w; }
  lip += 'V896'; while (x0 > -20) { const w = rr(96, 170); lip += `a${w*.56},${rr(38,56)} 0 0 1 ${-w},0`; x0 -= w; }
  let sp = ''; for (let i = 0; i < 380; i++) sp += `<circle cx="${rr(0,W)}" cy="${rr(680,950)}" r="${rr(1.6,4)}" fill="${G[2]}" opacity="${rr(.4,.9)}"/>`;
  S += piece(lip + 'Z', G[1], { f: 'cutBig' }) + piece(lip.replace('V896', 'V874') + 'Z', G[0], { inner: sp });
  let p = 'M-20,722'; x0 = -20; while (x0 < W + 20) { p += `q30,${-rr(2,8)} 60,0`; x0 += 60; } p += 'V842'; while (x0 > -20) { p += `q-32,${rr(3,10)} -64,0`; x0 -= 64; }
  let t = ''; for (let i = 0; i < 44; i++) t += `<ellipse cx="${rr(0,W)}" cy="${rr(735,830)}" rx="${rr(40,90)}" ry="${rr(6,14)}" fill="#f6b660" opacity=".25"/>`;
  S += piece(p + 'Z', NIGHT ? '#e9c987' : '#ffe58f', { inner: t });
  let st = ''; for (let x = -10; x < W + 10; x += rr(44, 62)) st += `<ellipse cx="${x}" cy="${722+rr(-3,3)}" rx="${rr(20,28)}" ry="8" fill="${pick(['#e8eadf','#cfe0d6','#f7f1e0'])}"/><ellipse cx="${x+14}" cy="${842+rr(-3,3)}" rx="${rr(22,31)}" ry="9" fill="${pick(['#e8eadf','#cfe0d6','#f7f1e0'])}"/>`;
  return S + `<g filter="url(#cutS)">${st}</g>`;
};
const bulbs = (a, b, sag, n = 13) => { const cx = (a[0]+b[0])/2, cy = (a[1]+b[1])/2 + sag * 2; let t = `<path d="M${a}Q${cx},${cy} ${b}" stroke="#5b3a22" stroke-width="3" fill="none"/>`; for (let i = 1; i <= n; i++) { const k = i / (n + 1), x = (1-k)**2*a[0]+2*k*(1-k)*cx+k*k*b[0], y = (1-k)**2*a[1]+2*k*(1-k)*cy+k*k*b[1]; t += `<circle cx="${x}" cy="${y+9}" r="26" fill="url(#glow)" opacity="${NIGHT ? .95 : .4}"/><path d="M${x-7},${y+3}h14l-3,15h-8Z" fill="${['#ff6a5c','#ffd34d','#5fd3c4','#ff9ec4'][i%4]}" stroke="#fff" stroke-width="1.4"/>`; } return t; };

/* ---------- the layers ---------- */
function backLayer() {
  let S = ''; const T = (x, y, w) => tower(x, y, w, P.far);
  S += T(20, 430, 80) + T(420, 400, 70) + T(500, 446, 84) + T(960, 392, 66) + T(1360, 430, 76) + T(1700, 410, 70) + T(1790, 460, 90) + T(2210, 440, 74) + T(2530, 400, 80) + elephantTower(1160, 340);
  S += ferris(230, 420, 150) + baiyoke(1060, 356) + mahanakhon(2090, 300) + tower(610, 480, 62, P.mid) + tower(1420, 500, 66, P.mid) + tower(1880, 500, 60, P.mid);
  for (let i = 0; i < 15; i++) S += piece(blob(i * 195 - 20, 618, rr(110, 140), rr(62, 98), 9), P.hill[i % 2]);
  S += goldenMount(2390, 618) + bridge(1500, 560) + piece(blob(2150, 604, 120, 74, 9), P.hill[2]) + piece(blob(1240, 612, 90, 60, 8), P.hill[2]) + swing(1960, 616);
  [70,470,540,600,985,1110,1290,1700,1760,2060,2130,2230,2560].forEach(x => S += palm(x, 604, rr(70, 120), rr(.75, 1)));
  return moon(S + prang(665, 612, .58) + prang(935, 612, .58) + prang(800, 616, .92));
}
function groundLayer() {
  let S = ground();
  S += at(2740, 0, 1, `<g transform="translate(0,150) scale(.79)">${tree(0, 716)}</g>`) + tree(285, 716);
  S += marigolds(480, 712, 200, .85) + marigolds(1180, 714, 190, .85) + marigolds(1660, 714, 170, .8) + marigolds(2210, 714, 190, .85) + tuft(450, 716, 1, '#4fbf55') + tuft(760, 714, 1, '#4fbf55') + tuft(1270, 712, .8, '#4fbf55') + tuft(1800, 716, 1.1, '#4fbf55') + tuft(2330, 716, 1, '#4fbf55') + tuft(3150, 716, 1.1, '#4fbf55');
  S += plank(30, 726, 62, 92, -4) + plank(104, 724, 60, 84, 5) + plank(3100, 726, 60, 88, 4);
  S += sala(1000, 742) + tuktuk(1500, 748, .95) + stall(2020, 752, .98) + stool(1842, 768, '#2f7fc4') + stool(2192, 770, '#e8483f') + booth(2520, 746) + pad(2940, 748);
  return moon(S) + `<ellipse cx="590" cy="760" rx="90" ry="10" fill="#1b2b20" opacity=".25"/>` + lantern(560, 752, 1.12, -4) + lantern(646, 750, .85, 6) + bulbs([505, 330], [880, 486], 22, 8) + bulbs([1120, 486], [1868, 448], 26, 15) + bulbs([2172, 448], [2366, 410], 14, 4);
}
function frontLayer() {
  let S = ''; const F = [[120,884,270,1.15],[470,902,170,1.05],[1250,900,190,1.1],[1500,886,250,1.12],[2060,900,220,1.1],[2560,890,260,1.12]];
  F.forEach(a => S += marigolds(...a));
  [[700,894,1.1],[760,906,.8],[56,896,1.15],[985,906,.8],[1190,896,1],[1868,900,1.2],[1930,908,.8],[2400,896,1.1],[2470,906,.8],[2920,898,1.1],[3130,896,1.2]].forEach(([x, y, s], i) => S += tuft(x, y, s, i % 2 ? '#6fd06a' : '#4fbf55'));
  return moon(S);
}

/* ---------- mini-game sprites ---------- */
function tukRight() { // same vehicle, driving right, lettering kept readable
  return at(165, 246, [-1, 1], tuktuk(0, 0, 1).replace(/<text[\s\S]*?<\/text>/, '')) + `<text x="177" y="34" font-size="19" text-anchor="middle" fill="#c23d35">ตุ๊กตุ๊ก</text>`;
}
const pork = (a, b, c) => piece('M-44,6Q-50,-22 -20,-28Q14,-38 40,-20Q54,2 34,20Q4,34 -26,26Q-42,22 -44,6Z', a, { inner: `<path d="M-40,-4Q-10,-20 40,-8M-36,12Q0,-2 42,8" stroke="${b}" stroke-width="7" fill="none" stroke-linecap="round"/>${c || ''}` });
const marks = (c, o = 1) => `<path d="M-26,-30L-8,30M-2,-34L16,30M20,-32L36,22" stroke="${c}" stroke-width="5" opacity="${o}"/>`;
function pan() {
  let s = piece('M40,330Q40,120 500,120Q960,120 960,330Q960,560 500,560Q40,560 40,330Z', '#4c525e') + piece('M70,325Q70,142 500,142Q930,142 930,325Q930,530 500,530Q70,530 70,325Z', '#f3cf92', { inner: [...Array(26)].map(() => `<circle cx="${rr(80,920)}" cy="${pick([rr(150,200), rr(470,525)])}" r="${rr(5,13)}" fill="#fff" opacity=".45"/>`).join('') });
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + .3; s += at(500 + Math.cos(a) * 395, 335 + Math.sin(a) * 172, 1, piece('M-24,8Q-20,-18 0,-16Q24,-18 24,8Q8,20 -24,8Z', ['#6fc06a','#ffb27a','#fff2c9'][i % 3], { f: 'cutS' })); }
  s += piece('M150,325Q150,178 500,178Q850,178 850,325Q850,480 500,480Q150,480 150,325Z', '#7b8290', { fold: 500, shade: .12, inner: [...Array(15)].map((_, i) => `<path d="M${170 + i * 47},170Q${200 + i * 42},325 ${170 + i * 47},490" stroke="#5d636f" stroke-width="7" fill="none"/>`).join('') });
  return s;
}
const cone = piece('M-34,0H34V-12H20L8,-78H-8L-20,-12H-34Z', '#f27a2c', { fold: 0, inner: '<path d="M-30,-34H30" stroke="#fff" stroke-width="13"/>' });
const dog = `<g filter="url(#sticker)"><path d="M-62,-6Q-70,-42 -28,-46Q24,-54 52,-28Q62,-12 54,-4Z" fill="#c98d56" ${ink}/><path d="M54,-10q24,-2 20,-22" stroke="${OUT}" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M54,-10q24,-2 20,-22" stroke="#c98d56" stroke-width="6" fill="none" stroke-linecap="round"/><ellipse cx="-56" cy="-26" rx="28" ry="23" fill="#dba56c" ${ink}/><path d="M-44,-44l12,-14l6,20Z" fill="#8a5a33" ${ink}/><path d="M-72,-28q6,6 12,0" stroke="${OUT}" stroke-width="4.5" fill="none" stroke-linecap="round"/><circle cx="-83" cy="-20" r="5" fill="${OUT}"/></g><text x="-34" y="-68" font-size="24" fill="#fff" stroke="${OUT}" stroke-width="5" paint-order="stroke">Zzz</text>`;
const pigeon = up => `<g filter="url(#sticker)"><path d="M-30,-20Q-28,-46 0,-44Q12,-60 26,-52L36,-46L26,-42Q30,-12 0,-8Q-22,-8 -44,-20Z" fill="#8d97ad" ${ink}/>${up ? `<path d="M-12,-34Q-32,-74 -4,-84Q14,-58 8,-32Z" fill="#b9c1d3" ${ink}/>` : `<path d="M-22,-30Q0,-40 12,-26Q0,-12 -20,-18Z" fill="#b9c1d3" ${ink}/><path d="M-6,-8v8M6,-8v8" stroke="#e8703a" stroke-width="4"/>`}<circle cx="20" cy="-48" r="3.4" fill="${OUT}"/></g>`;
const mango = piece('M-44,-6Q-40,20 0,22Q40,20 44,-6Z', '#fff', { f: 'cutS' }) + piece('M-38,-6Q-30,-34 -4,-32Q18,-30 16,-6Z', '#fffdf2', { f: 'cutS' }) + piece('M0,-4Q6,-34 28,-30Q46,-22 40,-2Z', '#ffb52e', { f: 'cutS', inner: '<path d="M10,-30L20,0M22,-32L32,0" stroke="#f08a1a" stroke-width="3"/>' });
const garland = `<g filter="url(#cutS)"><circle r="27" cy="-12" fill="none" stroke="#fff" stroke-width="17"/><circle r="27" cy="-12" fill="none" stroke="#f0e2d2" stroke-width="17" stroke-dasharray="4 7"/>${flower(0, 18, 14, ['#e8483f','#ff7f75','#ffb3aa'])}${flower(0, 36, 11, GOLD)}</g>`;
const coconut = piece('M-34,-14Q-36,26 0,28Q36,26 34,-14Q0,-30 -34,-14Z', '#6fbf5e', { f: 'cutS', fold: 6 }) + `<ellipse cy="-15" rx="27" ry="9" fill="#fffdf2"/><path d="M6,-14L20,-46" stroke="#e8483f" stroke-width="6" stroke-linecap="round"/>`;
const bowl = piece('M-60,-20H60Q56,30 26,34H-26Q-56,30 -60,-20Z', '#e8483f', { fold: 10, inner: '<path d="M-60,-8H60" stroke="#ffd34d" stroke-width="7"/>' });
const sun = piece(blob(0, 0, 74, 74, 22, 0), '#ffd86b', { fold: 14, shade: .08 }), moonS = piece('M-20,-66A68,68 0 1 0 50,46A58,58 0 0 1 -20,-66Z', '#fff0b8');
const backdrop = i => { const c = [['#5fb7d8','#ffe58f'],['#ff8fb0','#ffd34d'],['#2b2a7c','#6b4497']][i]; let s = `<rect width="480" height="360" fill="${c[0]}"/>`;
  if (i === 0) s += at(330, 96, .62, cloud(0, 0, 340, 150)) + at(240, 330, .62, prang(0, 0, 1)) + wave(306, '#3d93bd', 60, 8) + wave(332, '#74c3d8', 50, 7);
  if (i === 1) for (let k = 0; k < 16; k++) s += at(40 + (k % 5) * 100 + (k % 2) * 20, 44 + Math.floor(k / 5) * 96, rr(.7, 1.2), heartPiece(pick(['#fff','#ffd34d','#e8483f'])));
  if (i === 2) { for (let k = 0; k < 40; k++) s += `<circle cx="${rr(0,480)}" cy="${rr(0,250)}" r="${rr(1,3)}" fill="#fff6cf"/>`; s += lantern(90, 130, .6, -6) + lantern(390, 100, .7, 6) + lantern(240, 74, .45) + piece(blob(80, 350, 130, 60, 9), '#24616f') + piece(blob(400, 352, 140, 66, 9), '#1f7268'); }
  return s; };

const box = (w, h, x, y, g, scale = 2) => ({ w, h, scale, svg: at(x, y, 1, g) });
window.ART = {
  back: { w: WB, h: 700, scale: 1, bake: 1, svg: backLayer }, ground: { w: W, h: H, scale: 1.4, bake: 1, svg: groundLayer }, front: { w: W, h: H, scale: 1.4, bake: 1, svg: frontLayer, crop: 780 },
  wave1: { w: 3240, h: 120, scale: 1, bake: 1, svg: () => moon(wave(14, P.river[0], 74, 9)) }, wave2: { w: 3240, h: 120, scale: 1, bake: 1, svg: () => moon(wave(14, P.river[1], 88, 10)) }, wave3: { w: 3240, h: 120, scale: 1, bake: 1, svg: () => moon(wave(14, P.river[2], 66, 8)) },
  cloudA: { w: 760, h: 380, scale: 1, bake: 1, svg: () => cloud(380, 175, 540, 190) }, cloudB: { w: 500, h: 290, scale: 1, bake: 1, svg: () => cloud(250, 132, 330, 140) },
  boat: { w: 360, h: 130, scale: 1.5, svg: () => moon(longtail(190, 92, 1)) },
};
if (!NIGHT) Object.assign(window.ART, {
  monkey: { w: 1500, h: 760, scale: 2, svg: () => sheet(monkey) }, bear: { w: 1500, h: 760, scale: 2, svg: () => sheet(bear) },
  sun: box(190, 190, 95, 95, sun), moon: box(190, 190, 95, 95, moonS), lantern: box(120, 150, 60, 128, piece('M-38,-84Q-34,-104 0,-106Q34,-104 38,-84L28,0H-28Z', 'url(#lan)', { fold: 6, shade: .1 }) + '<path d="M-28,-1H28" stroke="#b5602a" stroke-width="5"/><path d="M0,2q-11,-14 0,-28q11,14 0,28" fill="#ff9a3c"/><path d="M0,2q-6,-8 0,-16q6,8 0,16" fill="#fff3b0"/>'),
  tuk: { w: 330, h: 270, scale: 2, svg: tukRight }, cone: box(90, 100, 45, 90, cone), dog: box(200, 110, 104, 98, dog), pigeon1: box(120, 110, 60, 96, pigeon(false)), pigeon2: box(120, 110, 60, 96, pigeon(true)),
  mango: box(110, 80, 55, 44, mango), garland: box(100, 110, 50, 52, garland), coconut: box(100, 100, 50, 60, coconut), bowl: box(150, 80, 75, 34, bowl), heart: box(80, 70, 40, 34, heartPiece('#e8483f')),
  raw: box(120, 80, 58, 40, pork('#ff9c93', '#ffd9d2')), done: box(120, 80, 58, 40, pork('#d9813c', '#f2b56b', marks('#8a4520'))), burnt: box(120, 80, 58, 40, pork('#4a3a36', '#6b5750', marks('#2a1f1c'))),
  pan: { w: 1000, h: 600, scale: 1.4, bake: 1, svg: pan }, rocket: box(70, 190, 35, 108, rocket(0, 0, '#f0a021')),
  bg0: { w: 480, h: 360, scale: 1.5, bake: 1, svg: () => backdrop(0) }, bg1: { w: 480, h: 360, scale: 1.5, bake: 1, svg: () => backdrop(1) }, bg2: { w: 480, h: 360, scale: 1.5, bake: 1, svg: () => backdrop(2) },
  paper: { w: 256, h: 256, scale: 1, bake: 1, svg: () => '<rect width="256" height="256" fill="#fff7e4"/>' }, board: { w: 256, h: 256, scale: 1, bake: 1, svg: () => '<rect width="256" height="256" fill="#b98247"/>' },
  share: { w: 1200, h: 630, scale: 1, bake: 1, svg: () => `<rect width="1200" height="630" fill="#7cc0de"/>` + at(930, 130, 1, sun) + at(210, 110, .7, cloud(0, 0, 540, 190)) + at(600, 520, .95, prang(0, 0, 1)) + wave(500, P.river[0], 74, 9) + wave(530, P.river[1], 88, 10) + piece('M-20,560Q300,545 600,560T1220,556V660H-20Z', '#48b454') + at(400, 612, 1.1, monkey('wave')) + at(800, 612, [-1.1, 1.1], bear('joy')) },
});
window.show = name => { const a = ART[name]; seed = 11; uid = 0; const c = a.crop || 0, body = typeof a.svg === 'function' ? a.svg() : a.svg;
  document.getElementById('stage').innerHTML = `<svg width="${a.w}" height="${a.h - c}" viewBox="0 ${c} ${a.w} ${a.h - c}" xmlns="http://www.w3.org/2000/svg">${DEFS(a.w, a.h)}<g ${a.bake ? 'filter="url(#bake)"' : ''}>${body}</g></svg>`; return { w: a.w, h: a.h - c, scale: a.scale }; };
