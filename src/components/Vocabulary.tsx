import { useMemo, useState } from 'react'
import { Say } from '../speak'
import { useLang, t, tx } from '../i18n'
import { catOf, matches, noteWords } from './Notebook'
import cats from '../categories.json'

// One line per word. Clicking it opens the pronunciation, tip and example.
function Row({ w }: any) {
  const lang = useLang()
  const [open, setOpen] = useState(false)
  return (
    <li className={open ? 'open' : ''}>
      <div className="v-line">
        <Say text={w.say || (w.fem ? `${w.fr}, ${w.fem.fr}` : w.fr)} />
        <button className="v-word" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span className="fr">{w.fr}{w.fem && <> / {w.fem.fr}</>}</span><span className="gloss">{tx(lang, w)}</span>
        </button>
      </div>
      {open && (
        <div className="v-more small">
          <div className="ipa">[{w.ipa}]{w.fem && w.fem.ipa !== w.ipa && ` / [${w.fem.ipa}]`}</div>
          {w.tip && <div>{tx(lang, w.tip)}</div>}
          {w.example && <div><Say text={w.example.fr} /><span className="fr">{w.example.fr}</span> <span className="gloss">{tx(lang, w.example)}</span></div>}
        </div>
      )}
    </li>
  )
}

// Every word from the daily notes in one simple list, by category.
export function Vocabulary({ notes, go }: any) {
  const lang = useLang()
  const [q, setQ] = useState('')
  const words = useMemo(() => noteWords(notes), [notes])
  const shown = words.filter((w) => matches(w, q))
  return (
    <div className="vocab-page">
      <div className="v-head">
        <h1>{t(lang, 'myWords')}</h1>
        {words.length > 0 && <button className="primary big" onClick={() => go('review/notes')}>{t(lang, 'reviewAll', { n: words.length })}</button>}
      </div>
      {!words.length ? <div className="card">{t(lang, 'noNotes')}</div> : <>
        <input className="search" placeholder={t(lang, 'search')} value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" />
        <div className="v-cols">
          {cats.map((c) => {
            const ws = shown.filter((w) => catOf(w) === c.id)
            return ws.length > 0 && (
              <section key={c.id} className="card">
                <div className="v-cat"><h3>{tx(lang, c)}</h3><button className="link small" onClick={() => go('review/notes/' + c.id)}>{t(lang, 'review')}</button></div>
                <ul>{ws.map((w) => <Row key={w.fr} w={w} />)}</ul>
              </section>
            )
          })}
        </div>
      </>}
    </div>
  )
}
