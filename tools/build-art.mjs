// Bakes tools/art-*.js into assets/*.webp. Needs Google Chrome and cwebp.   node tools/build-art.mjs [name...]
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '../assets'), tmp = mkdtempSync(join(tmpdir(), 'art-')), only = process.argv.slice(2);
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--no-first-run', '--remote-debugging-port=9333', `--user-data-dir=${tmp}/p`, '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let tab; for (let i = 0; i < 60 && !tab; i++) { await wait(250); try { tab = (await (await fetch('http://127.0.0.1:9333/json')).json()).find(t => t.type === 'page'); } catch {} }
const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { pend.get(m.id)(m); pend.delete(m.id); } };
const cdp = (method, params = {}) => new Promise((ok, no) => { pend.set(++id, m => m.error ? no(new Error(m.error.message)) : ok(m.result)); ws.send(JSON.stringify({ id, method, params })); });
const errors = []; const run = async x => { const r = await cdp('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval'); return r.result.value; };
for (const mode of ['day', 'night']) {
  await cdp('Page.navigate', { url: pathToFileURL(join(here, 'art.html')).href + '?m=' + mode }); await wait(1500);
  await run(`Promise.all(['700 30px Mali','600 30px Mitr'].map(f=>document.fonts.load(f,'กขA')))`);
  await cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const n of await run('Object.keys(ART)')) {
    if (only.length && !only.includes(n)) continue;
    const s = await run(`show('${n}')`); await cdp('Emulation.setDeviceMetricsOverride', { width: s.w, height: s.h, deviceScaleFactor: s.scale, mobile: false });
    await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))');
    const { data } = await cdp('Page.captureScreenshot', { format: 'png' }), png = join(tmp, 'x.png'); writeFileSync(png, Buffer.from(data, 'base64'));
    const shared = !['back','ground','front','wave1','wave2','wave3','cloudA','cloudB','boat'].includes(n);
    execFileSync('cwebp', [...(s.lossless ? ['-quiet', '-lossless', '-exact'] : ['-quiet', '-q', '80', '-alpha_q', '90', '-m', '6']), png, '-o', join(out, (shared ? n : `${n}-${mode}`) + '.webp')]);
  }
}
ws.close(); chrome.kill(); await wait(400); rmSync(tmp, { recursive: true, force: true });
