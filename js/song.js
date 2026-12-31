// The couple's own song, played by YouTube's official player. The song itself is never copied into this site, and YouTube asks
// that its player stays in sight and at least 200 x 200, so it sits in a paper frame that follows an empty slot on the page.
import { h } from './ui.js?v=8';
import { soundOn } from './sfx.js?v=8';
const ID = 'y0fPnp7I3E0', LONG = 148; // seconds
let box, tip, yp = null, slot = null, st = -1, want = false, going = false, seekAt = 0, off = 0, askedAt = 0, heard = null, held = false, lastOn = 0, tries = 0, lastAt = 0;
export const song = { ready: false, primed: false, failed: false, tap: false, ad: false, get at() { try { return yp?.getCurrentTime?.() || 0; } catch { return 0; } }, get state() { return st; } };
const say = s => { if (tip && tip.textContent !== s) { tip.textContent = s; tip.hidden = !s; } };
const fail = why => { if (song.ready && song.primed) return; console.warn('song', why); song.failed = true; };
function build() {
  box = h('div', { id: 'song', hidden: true }, h('div', { class: 'tv' }, h('div', { id: 'songTv' })), tip = h('p', { hidden: true })); document.body.append(box);
  const make = () => { yp = new YT.Player('songTv', { width: 200, height: 200, videoId: ID, playerVars: { playsinline: 1, controls: 0, rel: 0, fs: 0, disablekb: 1, iv_load_policy: 3, origin: location.origin }, events: {
    onReady: () => { song.ready = true; mute(true); if (want) yp.playVideo(); }, onError: e => fail(e.data), onAutoplayBlocked: () => { song.tap = true; },
    onStateChange: e => { st = e.data; if (st === 1) song.tap = false; } } }); };
  if (window.YT?.Player) make(); else { window.onYouTubeIframeAPIReady = make; document.head.append(h('script', { src: 'https://www.youtube.com/iframe_api', onerror: () => fail('api') })); }
}
function mute(force) { const on = soundOn(); if (!song.ready || !force && on === heard) return; heard = on; on ? yp.unMute() : yp.mute(); }
export function songBar() { return h('div', { class: 'songbar' }, h('div', { class: 'slot' }), h('p', { class: 'songname' }, h('b', {}, 'ใกล้กว่านี้'), h('span', {}, 'YUNGTARR'))); }
export function moveSong(el) { if (!box) build(); slot = el.querySelector('.slot'); box.hidden = false; follow(); }
export function openSong(el) { moveSong(el); if (song.primed) hold(); }
function hold() { going = false; if (!song.ready) return; yp.pauseVideo(); yp.seekTo(0, true); yp.setVolume(100); }
/* Called inside a real tap. The song plays for an instant and is wound back, so later it may start by itself at the first note. */
export function primeSong() { if (song.primed || song.failed) return; want = true; askedAt = performance.now(); if (song.ready) { mute(true); yp.setVolume(0); yp.playVideo(); } }
export function closeSong() { going = false; want = false; slot = null; if (box) { box.hidden = true; if (song.ready) yp.pauseVideo(); } }
export function songTime(t, end) { // film time in seconds; the song starts from its very beginning when the film does
  if (!song.ready || song.failed || !song.primed) return; const ms = performance.now();
  if (!going) { if (t < -.1 || t > end) return; going = true; held = false; off = 0; tries = 0; lastOn = ms; if (t > 3) yp.seekTo(t, true); yp.setVolume(100); yp.playVideo(); seekAt = ms; return; }
  if (document.hidden) { held = true; return; } if (st === 2 && held) { held = false; yp.seekTo(t, true); yp.playVideo(); seekAt = ms; return; } if (st === 1) held = false;
  if (Math.abs(song.at - lastAt) > .05) { lastAt = song.at; if (st !== 1) lastOn = ms; }
  if (st !== 1 && st !== 2) { if (ms - lastOn > 5000 && ms - seekAt > 5000 && tries < 4) { tries++; seekAt = ms; yp.loadVideoById({ videoId: ID, startSeconds: Math.max(0, t + .4) }); } return; } lastOn = ms; // it broke off: load it again at the same bar
  if (st !== 1 || ms - seekAt < 4000) return; off = Math.abs(song.at - t) > 2 ? off + 1 : 0; if (off > 40) { off = 0; seekAt = ms; yp.seekTo(t + .15, true); }
}
function follow() { if (!slot?.isConnected) return; const r = slot.getBoundingClientRect(); box.style.transform = `translate(${Math.round(r.left)}px,${Math.round(r.top)}px)`; }
export function songTick() { // every frame while the boat ride is open
  if (!box || box.hidden) return; follow(); mute(); if (want && !song.primed && !song.failed) { const w = performance.now() - askedAt, at = song.at, own = song.ready && Math.abs(yp.getDuration() - LONG) < 5;
    if (st === 1 && at > .02 && own) { want = false; song.primed = true; song.tap = song.ad = false; hold(); }
    else if (at > .25 && at !== lastAt) { if (!song.ad) { song.ad = true; yp.setVolume(100); } song.tap = false; lastAt = at; } // time runs but it is not the song: YouTube is showing an advertisement first. Better here than over the film
    else if (!song.ad && w > 4000 && song.ready && st !== 1 && st !== 3) song.tap = true; if (w > 15000 && !song.ready) fail('slow'); }
  say(song.failed ? 'เปิดเพลงไม่ได้' : song.ad ? 'รอโฆษณาจบก่อน กดข้ามได้' : song.tap && !song.primed ? 'แตะที่เพลงหนึ่งครั้ง' : want && !song.primed ? 'กำลังเปิดเพลง' : '');
}
