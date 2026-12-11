// Encrypt content (and optionally audio) for static hosting behind a shared password.
// usage: SITE_PASSWORD=... node scripts/encrypt.mjs [audioRoot]   -> writes public/c/
// audioRoot contains book1/, book3/ folders of mp3 files.
import fs from 'node:fs'
import path from 'node:path'
import { webcrypto as crypto } from 'node:crypto'

const pw = process.env.SITE_PASSWORD
if (!pw) { console.error('Set SITE_PASSWORD'); process.exit(1) }
const outDir = 'public/c'
fs.mkdirSync(outDir, { recursive: true })
let salt
if (fs.existsSync(`${outDir}/salt.bin`)) salt = fs.readFileSync(`${outDir}/salt.bin`)
else { salt = Buffer.from(crypto.getRandomValues(new Uint8Array(16))); fs.writeFileSync(`${outDir}/salt.bin`, salt) }
const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt'])
async function enc(buf, out) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, buf))
  fs.mkdirSync(path.dirname(out), { recursive: true })
  fs.writeFileSync(out, Buffer.concat([Buffer.from(iv), Buffer.from(ct)]))
}
await enc(new TextEncoder().encode('bonjour'), `${outDir}/check.bin`)
const books = []
for (const f of fs.readdirSync('public/content').filter((f) => /^book\d+\.json$/.test(f))) {
  await enc(fs.readFileSync(`public/content/${f}`), `${outDir}/${f.replace('.json', '.bin')}`)
  books.push(Number(f.match(/\d+/)[0]))
}
fs.writeFileSync(`${outDir}/books.json`, JSON.stringify(books.sort()))
const audioRoot = process.argv[2]
let n = 0
if (audioRoot) {
  for (const b of fs.readdirSync(audioRoot)) {
    const dir = path.join(audioRoot, b)
    if (!fs.statSync(dir).isDirectory()) continue
    for (const f of fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith('.mp3'))) {
      const name = f.toLowerCase().replace(/\s+/g, '-')
      const out = `${outDir}/audio/${b}/${name.replace(/\.mp3$/, '.bin')}`
      if (!fs.existsSync(out)) { await enc(fs.readFileSync(path.join(dir, f)), out); n++ }
    }
  }
}
console.log(`encrypted books ${books.join(', ')}; ${n} new audio files`)
