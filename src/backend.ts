import { createClient, SupabaseClient } from '@supabase/supabase-js'

export type User = { id: string; name: string; email?: string }
export type Progress = Record<string, any>

const URL = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const mode: 'supabase' | 'locked' | 'local' = URL && KEY ? 'supabase' : import.meta.env.VITE_LOCKED ? 'locked' : 'local'

// ---------- shared-password (encrypted static) mode ----------
let aesKey: CryptoKey | null = null
const b64 = (u: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(u)))
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))
async function fetchBin(p: string) { const r = await fetch(p); if (!r.ok) throw new Error('missing ' + p); return new Uint8Array(await r.arrayBuffer()) }
async function decrypt(buf: Uint8Array, key = aesKey!): Promise<ArrayBuffer> {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12))
}
export async function unlock(password: string): Promise<boolean> {
  const salt = await fetchBin('c/salt.bin')
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey'])
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt'])
  try { await decrypt(await fetchBin('c/check.bin'), key) } catch { return false }
  aesKey = key
  localStorage.setItem('bj.key', b64(await crypto.subtle.exportKey('raw', key)))
  return true
}
async function restoreKey(): Promise<boolean> {
  if (aesKey) return true
  const k = localStorage.getItem('bj.key'); if (!k) return false
  try { aesKey = await crypto.subtle.importKey('raw', unb64(k), 'AES-GCM', false, ['decrypt']); return true } catch { return false }
}
export const isUnlocked = () => (mode === 'locked' ? restoreKey() : Promise.resolve(true))
export async function availableBooks(): Promise<number[]> {
  if (mode === 'locked') return (await fetch('c/books.json')).json()
  if (mode === 'local') { const r = await fetch('/content/books.json'); return r.ok ? r.json() : [1] }
  return [1, 3]
}
const sb: SupabaseClient | null = mode === 'supabase' ? createClient(URL!, KEY!) : null

// ---------- auth ----------
export async function currentUser(): Promise<User | null> {
  if (sb) {
    const { data } = await sb.auth.getSession()
    const u = data.session?.user
    if (!u) return null
    const { data: p } = await sb.from('profiles').select('name').eq('id', u.id).maybeSingle()
    return { id: u.id, email: u.email, name: p?.name || u.email?.split('@')[0] || 'Moi' }
  }
  const name = localStorage.getItem('bj.user')
  return name ? { id: name, name } : null
}
export async function signIn(email: string, password: string): Promise<string | null> {
  if (!sb) return 'local mode'
  const { error } = await sb.auth.signInWithPassword({ email, password })
  return error ? error.message : null
}
export function localSignIn(name: string) {
  localStorage.setItem('bj.user', name)
  const all = localProfiles()
  if (!all.includes(name)) localStorage.setItem('bj.profiles', JSON.stringify([...all, name]))
}
export function localProfiles(): string[] {
  try { return JSON.parse(localStorage.getItem('bj.profiles') || '[]') } catch { return [] }
}
export async function signOut() {
  if (sb) await sb.auth.signOut()
  localStorage.removeItem('bj.user')
}
export function forgetDevice() { localStorage.removeItem('bj.key'); aesKey = null }
export async function saveName(user: User, name: string) {
  if (sb) await sb.from('profiles').upsert({ id: user.id, name })
}

// ---------- progress ----------
export async function loadProgress(user: User): Promise<Progress> {
  if (sb) {
    const out: Progress = {}
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('progress').select('key,data').range(from, from + 999)
      if (error) throw error
      for (const r of data || []) out[r.key] = r.data
      if (!data || data.length < 1000) break
    }
    return out
  }
  try { return JSON.parse(localStorage.getItem('bj.p.' + user.id) || '{}') } catch { return {} }
}
let pending: Record<string, any> = {}
let timer: any = null
export function saveProgress(user: User, all: Progress, key: string) {
  if (!sb) { localStorage.setItem('bj.p.' + user.id, JSON.stringify(all)); return }
  pending[key] = all[key]
  clearTimeout(timer)
  timer = setTimeout(async () => {
    const rows = Object.entries(pending).map(([key, data]) => ({ user_id: user.id, key, data, updated_at: new Date().toISOString() }))
    pending = {}
    const { error } = await sb!.from('progress').upsert(rows)
    if (error) console.error('save failed', error)
  }, 800)
}

// ---------- content ----------
export async function loadContent(book: number): Promise<any> {
  const file = `book${book}.json`
  if (sb) {
    const { data, error } = await sb.storage.from('content').download(file)
    if (error) throw error
    return JSON.parse(await data.text())
  }
  if (mode === 'locked') { await restoreKey(); return JSON.parse(new TextDecoder().decode(await decrypt(await fetchBin(`c/book${book}.bin`)))) }
  const r = await fetch(`/content/${file}`)
  if (!r.ok) throw new Error('content not found: run npm run content')
  return r.json()
}
// Daily notes (Carnet). A site without notes yet simply has no file, which is not an error.
export async function loadNotes(): Promise<{ days: any[] }> {
  const none = { days: [] }
  if (sb) { const { data } = await sb.storage.from('content').download('notes.json'); return data ? JSON.parse(await data.text()) : none }
  // no-cache: notes change daily, so always check for a newer file.
  const r = await fetch(mode === 'locked' ? 'c/notes.bin' : '/content/notes.json', { cache: 'no-cache' })
  if (r.status === 404 || r.headers.get('content-type')?.includes('text/html')) return none
  if (!r.ok) throw new Error('notes: HTTP ' + r.status)
  if (mode !== 'locked') return r.json()
  await restoreKey()
  return JSON.parse(new TextDecoder().decode(await decrypt(new Uint8Array(await r.arrayBuffer()))))
}
const urlCache = new Map<string, string>()
export async function audioUrl(path: string): Promise<string> {
  if (mode === 'locked') {
    if (urlCache.has(path)) return urlCache.get(path)!
    await restoreKey()
    const plain = await decrypt(await fetchBin('c/audio/' + path.replace(/\.mp3$/, '.bin')))
    const u = window.URL.createObjectURL(new Blob([plain], { type: 'audio/mpeg' }))
    urlCache.set(path, u); return u
  }
  if (!sb) return `/audio/${path}`
  if (urlCache.has(path)) return urlCache.get(path)!
  const { data, error } = await sb.storage.from('content').createSignedUrl(`audio/${path}`, 60 * 60 * 6)
  if (error) throw error
  urlCache.set(path, data.signedUrl)
  return data.signedUrl
}
