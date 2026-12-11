// Upload the content JSON and audio to the private Supabase bucket "content".
// usage: SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/upload.mjs <audioDir> [book=1]
// Never commit the service role key.
import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'

const { SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY } = process.env
if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) { console.error('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY'); process.exit(1) }
const sb = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)
const audioDir = process.argv[2]
const book = process.argv[3] || '1'

async function put(key, file, type) {
  const body = fs.readFileSync(file)
  const { error } = await sb.storage.from('content').upload(key, body, { contentType: type, upsert: true })
  console.log(error ? `✗ ${key}: ${error.message}` : `✓ ${key}`)
}
// "Lecon 01 Vocabulaire.mp3" -> lecon-01-vocabulaire.mp3 ; "001.mp3" stays
export const audioKey = (name) => name.toLowerCase().replace(/\s+/g, '-').replace('savoir-dire', 'savoir-dire')

await put(`book${book}.json`, `public/content/book${book}.json`, 'application/json')
if (audioDir) {
  for (const f of fs.readdirSync(audioDir).filter((f) => f.toLowerCase().endsWith('.mp3')).sort()) {
    await put(`audio/book${book}/${audioKey(f)}`, path.join(audioDir, f), 'audio/mpeg')
  }
}
