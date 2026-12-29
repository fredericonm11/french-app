import { speak } from '../speak'
import { useMemo, useState } from 'react'
import { useLang, t, tx } from '../i18n'
import { catOf, noteWords } from './Notebook'
import { Card, grade, isDue, newCard } from '../srs'

export function Review({ content, notes, progress, setP, goLesson, practise, goWords }: any) {
  const lang = useLang()
  const words = useMemo(() => {
    const m = new Map<string, any>()
    for (const d of notes.days) for (const w of d.words || []) if (!m.has(w.fr)) m.set(w.fr, { ...w, lesson: 'carnet' })
    for (const u of content.units) for (const it of u.items) for (const w of it.vocabulary || []) if (!m.has(w.fr)) m.set(w.fr, { ...w, lesson: it.id })
    return m
  }, [content, notes])
  const due = useMemo(() => Object.entries(progress).filter(([k, v]: any) => k.startsWith('card:') && isDue(v as Card)).map(([k]) => k.slice(5)).filter((w) => words.has(w)), [])
  // practise: go through all the note words (or one category) now, due or not, in random order.
  const deck = () => noteWords(notes).filter((w) => practise === 'all' || catOf(w) === practise).map((w) => w.fr)
    .map((fr) => [Math.random(), fr] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1])
  const [queue, setQueue] = useState<string[]>(() => (practise ? deck() : due))
  const [flip, setFlip] = useState(false)
  const [reverse, setReverse] = useState(false)
  const [doneCount, setDone] = useState(0)

  const learnNew = () => {
    const fresh = [...words.keys()].filter((w) => !progress['card:' + w]).slice(0, 10)
    fresh.forEach((w) => setP('card:' + w, newCard()))
    setQueue((q) => [...q, ...fresh])
  }
  const cur = queue[0] ? words.get(queue[0]) : null
  const answer = (q: 0 | 1 | 2 | 3) => {
    const key = 'card:' + cur.fr
    const next = grade(progress[key] || newCard(), q)
    // Practising a card before it is due must not push its next review further away.
    if (!practise || q === 0 || !progress[key] || isDue(progress[key])) setP(key, next)
    setFlip(false)
    setQueue((qq) => (q === 0 ? [...qq.slice(1), qq[0]] : qq.slice(1)))
    if (q > 0) setDone((d) => d + 1)
  }
  

  if (!cur) {
    return (
      <div className="review empty">
        {doneCount > 0 && <h2>🎉 {doneCount}</h2>}
        {practise ? <>
          <button className="primary" onClick={() => { setDone(0); setQueue(deck()) }}>{t(lang, 'practiseAgain')}</button>{' '}
          <button onClick={goWords}>{t(lang, 'backToWords')}</button>
        </> : <>
          <p>{t(lang, 'noDue')}</p>
          <button className="primary" onClick={learnNew}>{t(lang, 'learnNew')} (10)</button>
        </>}
      </div>
    )
  }
  const front = reverse ? <div className="gloss huge">{tx(lang, cur)}</div> : <div className="fr huge">{cur.fr}</div>
  return (
    <div className="review">
      <div className="row between">
        <span>{queue.length} {t(lang, practise ? 'left' : 'dueCards')}</span>
        <label className="toggle"><input type="checkbox" checked={reverse} onChange={(e) => setReverse(e.target.checked)} /> {lang === 'zh' ? '中→法' : 'EN→FR'}</label>
      </div>
      <div className={'flash' + (flip ? ' flipped' : '')} onClick={() => setFlip(true)}>
        {front}
        {flip && (
          <div className="back">
            {reverse ? <div className="fr huge">{cur.fr}</div> : <div className="gloss huge">{tx(lang, cur)}</div>}
            {cur.fem && <div className="fr">♂ {cur.fr} · ♀ {cur.fem.fr}</div>}
            <div className="small">{cur.pos} {cur.ipa && `[${cur.ipa}]`} · <a onClick={(e) => { e.stopPropagation(); goLesson(cur.lesson) }}>{cur.lesson === 'carnet' ? t(lang, 'notebook') : t(lang, 'lesson', { n: cur.lesson })}</a></div>
          </div>
        )}
        <button className="speak" onClick={(e) => { e.stopPropagation(); speak(cur.say || (cur.fem ? `${cur.fr}, ${cur.fem.fr}` : cur.fr)) }}>🔊</button>
      </div>
      {!flip ? (
        <button className="primary wide" onClick={() => setFlip(true)}>{t(lang, 'reveal')}</button>
      ) : (
        <div className="grades">
          <button className="g0" onClick={() => answer(0)}>{t(lang, 'again')}</button>
          <button className="g1" onClick={() => answer(1)}>{t(lang, 'hard')}</button>
          <button className="g2" onClick={() => answer(2)}>{t(lang, 'good')}</button>
          <button className="g3" onClick={() => answer(3)}>{t(lang, 'easy')}</button>
        </div>
      )}
    </div>
  )
}
