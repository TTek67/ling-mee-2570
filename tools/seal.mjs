// Locks private pictures before they go into this public repo.   node tools/seal.mjs <folder> <key file>
// Every file in <folder> becomes assets/m/NN.bin (AES-GCM, 12-byte nonce first). The key never goes in the repo:
// it travels in the #m= part of the site link, which browsers do not send to any server.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { webcrypto as wc } from 'node:crypto';
const [dir, keyFile] = process.argv.slice(2), out = join(dirname(fileURLToPath(import.meta.url)), '../assets/m'); mkdirSync(out, { recursive: true });
if (!existsSync(keyFile)) writeFileSync(keyFile, Buffer.from(wc.getRandomValues(new Uint8Array(16))).toString('base64url'), { mode: 0o600 });
const key = await wc.subtle.importKey('raw', Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'base64url'), 'AES-GCM', false, ['encrypt']);
for (const f of readdirSync(dir).filter(f => /^\d\d\./.test(f)).sort()) { const iv = wc.getRandomValues(new Uint8Array(12)), ct = Buffer.from(await wc.subtle.encrypt({ name: 'AES-GCM', iv }, key, readFileSync(join(dir, f)))); writeFileSync(join(out, f.slice(0, 2) + '.bin'), Buffer.concat([iv, ct])); }
