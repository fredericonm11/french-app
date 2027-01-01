import { useMemo, useState } from 'react'
import { Say } from '../speak'
import { useLang, t, tx, Lang } from '../i18n'
import { loose } from '../check'
import cats from '../categories.json'

// "Carnet": what was learned outside the textbook, one entry per day.
// A word or sentence is { fr, ipa, zh, en, pos?, cat (words only, an id from categories.json), fem?{fr,ipa} (feminine form), say? (what 🔊 reads), wrote?, fix?{zh,en}, tip?{zh,en}, example?{fr,ipa,zh,en} };
// `wrote` is set only when the handwritten note had a mistake.
const dayLabel = (lang: Lang, d: string) =>
  new Date(d + 'T12:00:00').toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

// A note-pad sheet. Closed, every sheet is the same height; `all` opens the tips and examples of every sheet.
const tidy = (s: string) => s.replace(/ ([?!:;])/g, '\u00a0$1') // keep French punctuation on the same line
const Gender = ({ f }: { f?: boolean }) => <span className={f ? 'gen f' : 'gen m'}>{f ? '♀' : '♂'}</span>

function Entry({ e, all }: any) {
  const lang = useLang()
  const [mine, setMine] = useState(false)
  const more = e.tip || e.example || (e.wrote && e.fix)
  const open = all || mine
  return (
    <div className={'pad' + (more ? (open ? ' open' : ' closed') : '')}>
      <div className="note-fr"><Say text={e.say || e.fr} /><span className="fr">{tidy(e.fr)}</span>{(e.fem || e.pos === 'n.m.') && <Gender />}{!e.fem && e.pos === 'n.f.' && <Gender f />}</div>
      {e.fem && <div className="note-fr"><Say text={e.fem.fr} /><span className="fr">{tidy(e.fem.fr)}</span><Gender f /></div>}
      <div className="note-ipa"><span className="ipa">[{e.ipa}]{e.fem && e.fem.ipa !== e.ipa && ` · [${e.fem.ipa}]`}</span>{e.pos && <span className="pos"> {e.pos}</span>}</div>
      <div className="gloss" title={tx(lang, e)}>{tx(lang, e)}</div>
      {e.wrote && <div className="note-fix"><s>{e.wrote}</s> → <b className="fr">{e.fr}</b>{open && e.fix && <div className="small">{tx(lang, e.fix)}</div>}</div>}
      {open && e.tip && <div className="small">💡 {tx(lang, e.tip)}</div>}
      {open && e.example && (
        <div className="note-ex"><Say text={e.example.fr} /><span className="fr">{e.example.fr}</span>{e.example.ipa && <div className="ipa">[{e.example.ipa}]</div>}
          <div className="gloss small">{tx(lang, e.example)}</div></div>
      )}
      {more && !all && <button className="note-more" aria-expanded={open} onClick={() => setMine(!mine)}>{open ? t(lang, 'less') + ' ▴' : `💡 ${t(lang, 'more')} ▾`}</button>}
    </div>
  )
}

const known = new Set(cats.map((c) => c.id))
export const catOf = (w: any): string => (known.has(w.cat) ? w.cat : 'other')
export const matches = (e: any, q: string) => { const s = loose(q); return !s || [e.fr, e.fem?.fr, e.en, e.wrote].some((x) => loose(x).includes(s)) || (e.zh || '').includes(q.trim()) }
// Every word from every day once, A to Z without counting the article.
const bare = (fr: string) => fr.replace(/^(le |la |les |l')(?=.)/, '')
export function noteWords(notes: any): any[] {
  const m = new Map<string, any>()
  for (const d of notes.days) for (const w of d.words || []) if (!m.has(w.fr)) m.set(w.fr, w)
  return [...m.values()].sort((a, b) => bare(a.fr).localeCompare(bare(b.fr), 'fr'))
}

// Words under their theme (family, food...), in the order of categories.json.
function Grouped({ words, all }: { words: any[]; all: boolean }) {
  const lang = useLang()
  return <div className="cats">{cats.map((c) => {
    const ws = words.filter((w) => catOf(w) === c.id)
    return ws.length > 0 && (
      <div key={c.id} className={'note-cat' + (ws.length > 5 ? ' full' : '')} style={{ '--n': ws.length, '--n4': Math.min(ws.length, 4) } as any}>
        <h4><span className="fr">{c.fr}</span> <span className="gloss">{tx(lang, c)}</span></h4>
        <div className="pads">{ws.map((w) => <Entry key={w.fr} e={w} all={all} />)}</div>
      </div>
    )
  })}</div>
}

export function Notebook({ notes, progress, onAddCards }: any) {
  const lang = useLang()
  const [q, setQ] = useState('')
  const [view, setView] = useState<'days' | 'fixes'>('days')
  const [all, setAll] = useState(localStorage.getItem('bj.notes.all') === '1')
  const [newest, setNewest] = useState(localStorage.getItem('bj.notes.newest') === '1')
  const order = (v: boolean) => { setNewest(v); localStorage.setItem('bj.notes.newest', v ? '1' : '0') }
  const days: any[] = useMemo(() => [...notes.days].sort((a, b) => a.date.localeCompare(b.date) * (newest ? -1 : 1)), [notes, newest])
  const s = loose(q)
  const match = (e: any) => matches(e, q)
  const entries = useMemo(() => days.flatMap((d) => [...(d.words || []), ...(d.sentences || [])]), [days])
  const fixes = entries.filter((e) => e.wrote)
  const hitGrammar = (g: any) => !s || [g.title?.fr, g.title?.en, g.body?.en].some((x) => loose(x).includes(s)) || `${g.title?.zh}${g.body?.zh}`.includes(q.trim())

  const head = <h2><span className="fr">Carnet</span> <span className="gloss">{t(lang, 'notebook')}</span></h2>
  if (!days.length) return <div className="ref">{head}<div className="card">{t(lang, 'noNotes')}</div></div>

  return (
    <div className="ref">
      {head}
      <div className="row">
        <input className="search" placeholder={t(lang, 'search')} value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" />
        <nav className="tabs inline">
          <button className={view === 'days' ? 'on' : ''} onClick={() => setView('days')}>{t(lang, 'byDay')} ({days.length})</button>
          <button className={view === 'fixes' ? 'on' : ''} onClick={() => setView('fixes')}>{t(lang, 'corrections')} ({fixes.length})</button>
        </nav>
        {view === 'days' && <div className="lang-switch" role="group" aria-label={t(lang, 'order')}>
          <button className={newest ? '' : 'on'} aria-pressed={!newest} onClick={() => order(false)}>{t(lang, 'oldestFirst')}</button>
          <button className={newest ? 'on' : ''} aria-pressed={newest} onClick={() => order(true)}>{t(lang, 'latestFirst')}</button>
        </div>}
        {view !== 'fixes' && <label className="toggle"><input type="checkbox" checked={all} onChange={(e) => { setAll(e.target.checked); localStorage.setItem('bj.notes.all', e.target.checked ? '1' : '0') }} /> {t(lang, 'showTips')}</label>}
      </div>
      {view === 'fixes' && <div className="card">{fixes.length ? <div className="pads">{fixes.filter(match).map((e) => <Entry key={e.fr + e.wrote} e={e} all />)}</div> : t(lang, 'noFixes')}</div>}
      {view === 'days' && days.map((d) => {
        const ws = (d.words || []).filter(match), ss = (d.sentences || []).filter(match), gs = (d.grammar || []).filter(hitGrammar)
        if (!ws.length && !ss.length && !gs.length) return null
        const added = (d.words || []).every((w: any) => progress['card:' + w.fr])
        return (
          <section key={d.date} className="card">
            <div className="kicker">{dayLabel(lang, d.date)}</div>
            {d.title && <h3><span className="fr">{d.title.fr}</span> <span className="gloss">{tx(lang, d.title)}</span></h3>}
            {ws.length > 0 && <>
              <div className="row between"><b>{t(lang, 'vocabulary')}</b>
                <button disabled={added} onClick={() => onAddCards(d.words)}>{added ? '✓ ' + t(lang, 'added') : '+ ' + t(lang, 'addCards')}</button></div>
              <Grouped words={ws} all={all} />
            </>}
            {ss.length > 0 && <><b className="note-h">{t(lang, 'sentences')}</b><div className="pads wide">{ss.map((e: any) => <Entry key={e.fr} e={e} all={all} />)}</div></>}
            {gs.length > 0 && <><b className="note-h">{t(lang, 'grammar')}</b>{gs.map((g: any, k: number) => (
              <div key={k} className="note-entry"><b className="fr">{g.title?.fr}</b> <span className="gloss">{tx(lang, g.title)}</span><div className="pre">{tx(lang, g.body)}</div>
                {(g.examples || []).map((e: any, j: number) => <div key={j} className="note-ex"><Say text={e.fr} /><span className="fr">{e.fr}</span>{e.ipa && <span className="ipa"> [{e.ipa}]</span>} <span className="gloss small">{tx(lang, e)}</span></div>)}
              </div>))}</>}
          </section>
        )
      })}
    </div>
  )
}
