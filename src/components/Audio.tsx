import { useEffect, useState } from 'react'
import { audioUrl } from '../backend'

export function trackPath(book: number, ref: any): string | null {
  if (ref == null || ref === '') return null
  const s = String(ref)
  if (/\.mp3$/i.test(s) && !/^\d+\.mp3$/.test(s)) return `book${book}/${s}`
  const m = s.match(/\d+/)
  return m ? `book${book}/${m[0].padStart(3, '0')}.mp3` : null
}

// Loads the audio only when the user presses play.
export function Audio({ path, label }: { path: string | null; label?: string }) {
  const [src, setSrc] = useState<string | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle')
  useEffect(() => { setSrc(null); setState('idle') }, [path])
  if (!path || state === 'error') return null
  const load = () => { setState('loading'); audioUrl(path).then(setSrc).catch(() => setState('error')) }
  return (
    <div className="audio">
      {label && <span className="audio-label">♪ {label}</span>}
      {src ? <audio controls autoPlay src={src} onError={() => setState('error')} />
        : <button className="play" onClick={load} disabled={state === 'loading'}>{state === 'loading' ? '…' : '▶'} {path.split('/').pop()?.replace('.mp3', '')}</button>}
    </div>
  )
}
