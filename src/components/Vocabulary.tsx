import { useMemo, useState } from 'react'
import { useLang, t, tx } from '../i18n'
import { catOf, Grouped, matches, noteWords } from './Notebook'
import cats from '../categories.json'

// Every word from the daily notes in one place, by category, with a self-test mode and flashcards.
export function Vocabulary({ notes, go }: any) {
  const lang = useLang()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [hide, setHide] = useState(false)
  const [all, setAll] = useState(false)
  const words = useMemo(() => noteWords(notes), [notes])
  const inCat = words.filter((w) => !cat || catOf(w) === cat)
  const shown = inCat.filter((w) => matches(w, q))
  const head = <h2><span className="fr">Vocabulaire</span> <span className="gloss">{t(lang, 'myWords')} · {words.length}</span></h2>
  if (!words.length) return <div className="ref">{head}<div className="card">{t(lang, 'noNotes')}</div></div>
  return (
    <div className="ref">
      {head}
      <div className="row">
        <input className="search" placeholder={t(lang, 'search')} value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" />
        <button className="primary" onClick={() => go('review/notes' + (cat ? '/' + cat : ''))}>{t(lang, 'practise')} ({inCat.length})</button>
        <label className="toggle"><input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} /> {t(lang, 'hideMeaning')}</label>
        {!hide && <label className="toggle"><input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} /> {t(lang, 'showTips')}</label>}
      </div>
      <div className="cat-pick">
        <button className={'chip' + (cat ? '' : ' on')} onClick={() => setCat('')}>{t(lang, 'all')} ({words.length})</button>
        {cats.map((c) => { const n = words.filter((w) => catOf(w) === c.id).length
          return n > 0 && <button key={c.id} className={'chip' + (cat === c.id ? ' on' : '')} onClick={() => setCat(c.id)}>{tx(lang, c)} ({n})</button> })}
      </div>
      <div className="card"><Grouped key={String(hide)} words={shown} all={all && !hide} hide={hide} /></div>
    </div>
  )
}
