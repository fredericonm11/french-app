// Pronounce French text with the browser's built-in speech voice.
let voice: SpeechSynthesisVoice | null | undefined
function frVoice() {
  if (voice) return voice
  const vs = typeof speechSynthesis !== 'undefined' ? speechSynthesis.getVoices() : []
  voice = vs.find((v) => v.lang === 'fr-FR' && /premium|enhanced|natural|google/i.test(v.name))
    || vs.find((v) => v.lang === 'fr-FR') || vs.find((v) => v.lang?.startsWith('fr')) || null
  return voice
}
if (typeof speechSynthesis !== 'undefined') speechSynthesis.onvoiceschanged = () => { voice = undefined }

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window

export function speak(text: string, rate = 0.9) {
  if (!canSpeak || !text) return
  const s = text
    .replace(/’/g, "'")
    .replace(/\[[^\]]*\]/g, ' ')                  // IPA
    .replace(/\((qn|qch|qqn|qqch)[^)]*\)|\b(qn|qch|qqn|qqch)\b\.?/g, ' ')
    .replace(/^([a-zàâçéèêëîïôûùüÿœ'-]+)\(([a-zàâçéèêëîïôûùüÿœ]+)\)$/i, '$1, $1$2') // chat(te) -> chat, chatte
    .replace(/[()]/g, '')
    .replace(/\s*\/\s*/g, ', ')                   // beau / belle -> both
    .replace(/[~…]+/g, ' ').replace(/\s+/g, ' ').trim()
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(s)
  u.lang = 'fr-FR'; u.rate = rate
  const v = frVoice(); if (v) u.voice = v
  speechSynthesis.speak(u)
}

export function Say({ text, className = '' }: { text: string; className?: string }) {
  if (!canSpeak) return null
  return <button type="button" className={'say ' + className} title="Écouter" aria-label="Écouter"
    onClick={(e) => { e.stopPropagation(); speak(text) }}>🔊</button>
}
