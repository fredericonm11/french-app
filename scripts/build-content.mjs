// Merge the digitized JSON files of a book into one content file.
// usage: node scripts/build-content.mjs [dataDir] [outFile]
import fs from 'node:fs'
import path from 'node:path'

const bookN = Number(process.env.BOOK || 1)
const dataDir = process.argv[2] || process.env.DATA_DIR || `../data/book${bookN}`
const out = process.argv[3] || `public/content/book${bookN}.json`
const read = (f) => JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8'))
const files = fs.readdirSync(dataDir).filter((f) => f.endsWith('.json'))

const units = new Map()
const addTo = (n, title) => {
  if (!units.has(n)) units.set(n, { n, title, items: [] })
  const u = units.get(n)
  if (!u.title?.en && title) u.title = title
  return u
}
const lessonKey = (f) => {
  let m = f.match(/^lesson-00-(\d)\.json$/); if (m) return { id: `0-${m[1]}`, sort: Number(m[1]) / 10 }
  m = f.match(/^lesson-(\d+)\.json$/); if (m) return { id: String(Number(m[1])), sort: Number(m[1]) }
  return null
}
const lessonFiles = files.map((f) => ({ f, k: lessonKey(f) })).filter((x) => x.k).sort((a, b) => a.k.sort - b.k.sort)
for (const { f, k } of lessonFiles) {
  const d = read(f)
  const u = addTo(d.unit?.n ?? 0, d.unit?.title)
  u.items.push({ ...d, id: k.id, kind: 'lesson' })
}
for (const f of files.filter((f) => f.startsWith('savoir-faire-'))) {
  const d = read(f); const n = Number(f.match(/U(\d+)/)[1])
  addTo(n, d.unit?.title).items.push({ ...d, id: `sf${n}`, kind: 'savoir-faire',
    title: d.title || { fr: 'Savoir-faire', zh: '学以致用', en: 'Putting it into practice' } })
}
for (const f of files.filter((f) => f.startsWith('workbook-U'))) {
  const d = read(f); const n = Number(f.match(/U(\d+)/)[1])
  const u = addTo(n, d.unit?.title)
  u.items.push({ ...d, id: `wb${n}`, kind: 'workbook', title: d.title || { fr: "Cahier d'exercices", zh: '练习册', en: 'Workbook' } })
}
const evalAfter = bookN === 3 ? { 1: 3, 2: 6 } : { 1: 3, 2: 6, 3: 9 }
for (const f of files.filter((f) => f.startsWith('evaluation-'))) {
  const d = read(f); const n = Number(f.match(/(\d+)/)[1])
  addTo(evalAfter[n], null).items.push({ ...d, id: `ev${n}`, kind: 'evaluation',
    title: d.title || { fr: `Évaluation ${n}`, zh: `仿真摸拟${n}`, en: `Test ${n}` } })
}
// Attach whole-lesson audio tracks found in AUDIO_DIR/bookN (file names as on the CDs).
const audioDir = process.env.AUDIO_DIR && path.join(process.env.AUDIO_DIR, `book${bookN}`)
if (audioDir && fs.existsSync(audioDir)) {
  const byId = new Map(); for (const u of units.values()) for (const it of u.items) byId.set(it.id, it)
  const add = (id, file, label) => { const it = byId.get(id); if (!it) return
    (it.tracks ||= []).push({ path: `book${bookN}/${file.toLowerCase().replace(/\s+/g, '-')}`, label }) }
  for (const f of fs.readdirSync(audioDir).filter((f) => /\.mp3$/i.test(f)).sort()) {
    const n = f.toLowerCase().replace(/\.mp3$/, '')
    let m
    if ((m = n.match(/^lecon (\d+)$/))) add(String(Number(m[1])), f, { fr: 'Texte', zh: '课文', en: 'Text' })
    else if ((m = n.match(/lecon (\d+) (decouvrez|prononcez)\s*(\d*)/))) add(String(Number(m[1])), f,
      m[2] === 'decouvrez' ? { fr: `Découvrez ${m[3]}`.trim(), zh: `发现 ${m[3]}`.trim(), en: `Discover ${m[3]}`.trim() }
        : { fr: `Prononcez ${m[3]}`.trim(), zh: `发音 ${m[3]}`.trim(), en: `Pronunciation ${m[3]}`.trim() })
    else if ((m = n.match(/unite (\d+) savoir/))) add(`sf${m[1]}`, f, { fr: 'Savoir-faire', zh: '学以致用', en: 'Savoir-faire' })
    else if ((m = n.match(/^(\d+)$/)) && bookN === 2) {
      // Book 2: CD tracks with no matching scanned text; collect them in one listening item.
      if (!byId.has('cd')) { const it = { id: 'cd', kind: 'lesson', title: { fr: 'CD audio', zh: '音频 CD', en: 'Audio CD' }, exercises: [] }
        byId.set('cd', it); addTo(99, { fr: 'Écoute', zh: '听力', en: 'Listening' }).items.push(it) }
      add('cd', f, { fr: `Piste ${Number(m[1])}`, zh: `音轨 ${Number(m[1])}`, en: `Track ${Number(m[1])}` })
    }
    else if ((m = n.match(/^\d* ?evaluation (\d+)/))) add(`ev${m[1]}`, f, { fr: `Évaluation ${m[1]}`, zh: `测评 ${m[1]}`, en: `Test ${m[1]}` })
  }
}
const opt = (f) => (fs.existsSync(path.join(dataDir, f)) ? read(f) : null)
const book = {
  book: bookN,
  title: { fr: `Le nouveau taxi ! ${bookN}`, zh: `你好！法语 ${bookN}`, en: `Le nouveau taxi! ${bookN}` },
  level: bookN === 3 ? 'B1' : bookN === 2 ? 'A2' : 'A1',
  units: [...units.values()].sort((a, b) => a.n - b.n),
  lexique: opt('lexique.json'),
  thematique: opt('vocab-thematique.json'),
  memento: opt('memento.json'),
  conjugaison: opt('conjugaison.json'),
  enOverrides: fs.existsSync(path.join(dataDir, '../en-overrides.json')) ? JSON.parse(fs.readFileSync(path.join(dataDir, '../en-overrides.json'), 'utf8')) : {},
}
fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify(book))
const count = book.units.reduce((s, u) => s + u.items.length, 0)
console.log(`wrote ${out}: ${book.units.length} units, ${count} items, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`)
