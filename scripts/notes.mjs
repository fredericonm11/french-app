// Build the Carnet (daily notes) from one JSON file per day, and encrypt it for the site.
// usage: node scripts/notes.mjs <notesDir> [siteDir]
// Always writes public/content/notes.json (local mode). With siteDir (a checkout of gh-pages) and
// SITE_PASSWORD set, also writes <siteDir>/c/notes.bin using that site's existing salt.
import fs from 'node:fs'
import path from 'node:path'
import { webcrypto as crypto } from 'node:crypto'

const [dir, site] = process.argv.slice(2)
if (!dir) { console.error('usage: node scripts/notes.mjs <notesDir> [siteDir]'); process.exit(1) }
const days = fs.readdirSync(dir).filter((f) => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort() // oldest day first, latest at the end
  .map((f) => ({ ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), date: f.slice(0, 10) }))

const cats = new Set(JSON.parse(fs.readFileSync(new URL('../src/categories.json', import.meta.url), 'utf8')).map((c) => c.id))
const bad = []
const need = (day, where, e, keys) => { for (const k of keys) if (!e?.[k]) bad.push(`${day} ${where} "${e?.fr ?? '?'}": missing ${k}`) }
for (const d of days) {
  for (const k of ['words', 'sentences']) for (const e of d[k] || []) {
    need(d.date, k, e, ['fr', 'ipa', 'zh', 'en'])
    if (k === 'words' && !cats.has(e.cat)) bad.push(`${d.date} "${e.fr}": unknown category ${e.cat}`)
    if (e.fem || e.pos === 'adj.') need(d.date, `${k} feminine`, { ...e.fem }, ['fr', 'ipa'])
    if (e.wrote) need(d.date, `${k} fix`, { fr: e.fr, ...e.fix }, ['zh', 'en'])
    if (e.example) need(d.date, `${k} example`, e.example, ['fr', 'ipa', 'zh', 'en'])
  }
  for (const g of d.grammar || []) { need(d.date, 'grammar title', g.title, ['fr', 'zh', 'en']); need(d.date, 'grammar body', { fr: g.title?.fr, ...g.body }, ['zh', 'en']) }
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1) }

// A word or sentence is shown only on the first day it appears. The article doesn't count: "thé" repeats "le thé".
const seen = new Map()
const norm = (s) => { const n = s.normalize('NFC').toLowerCase().replace(/’/g, "'").replace(/[.!?…]/g, '').trim(); return n.replace(/^(le|la|les|un|une|des) |^l'/, '') || n }
for (const d of days) for (const k of ['words', 'sentences']) {
  d[k] = (d[k] || []).filter((e) => {
    const first = seen.get(norm(e.fr))
    if (first) { console.log(`repeat hidden: ${e.fr} (${d.date}, first on ${first})`); return false }
    seen.set(norm(e.fr), d.date); return true
  })
}

const json = JSON.stringify({ days })
fs.mkdirSync('public/content', { recursive: true })
fs.writeFileSync('public/content/notes.json', json)
if (site) {
  const pw = process.env.SITE_PASSWORD
  if (!pw) { console.error('Set SITE_PASSWORD'); process.exit(1) }
  const c = path.join(site, 'c')
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: fs.readFileSync(`${c}/salt.bin`), iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
  const check = fs.readFileSync(`${c}/check.bin`)
  try { await crypto.subtle.decrypt({ name: 'AES-GCM', iv: check.subarray(0, 12) }, key, check.subarray(12)) }
  catch { console.error('SITE_PASSWORD does not match this site'); process.exit(1) }
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(json))
  fs.writeFileSync(`${c}/notes.bin`, Buffer.concat([Buffer.from(iv), Buffer.from(ct)]))
}
console.log(`${days.length} days, ${days.reduce((n, d) => n + (d.words?.length || 0), 0)} words${site ? ', encrypted' : ''}`)
