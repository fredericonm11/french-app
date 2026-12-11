import { Say } from '../speak'
import { useState } from 'react'
import { useLang, t, tx } from '../i18n'
import { Audio, trackPath } from './Audio'
import { Exercise } from './Exercise'

const pad = (id: string) => (/^\d+$/.test(id) ? id.padStart(2, '0') : id)
const show = (a: any) => (Array.isArray(a) ? a.join(' · ') : typeof a === 'object' && a ? Object.values(a).join(' · ') : String(a ?? ''))

export function Lesson({ item, book, progress, setP, onAddCards }: any) {
  const lang = useLang()
  const tabs = [
    (item.dialogues?.length || item.readings?.length) && 'dialogues',
    item.vocabulary?.length && 'vocabulary',
    item.grammar?.length && 'grammar',
    (item.notes?.length || item.culture) && 'notes',
    item.savoirDire?.length && 'savoirDire',
    item.exercises?.length && 'exercises',
  ].filter(Boolean) as string[]
  const [tab, setTab] = useState(tabs[0] || 'exercises')
  const [showTr, setShowTr] = useState(true)
  const exDone = (item.exercises || []).filter((e: any) => progress[`ex:${book}-${item.id}:${e.id}`]?.done).length
  const cardsAdded = (item.vocabulary || []).every((w: any) => progress['card:' + w.fr])
  const lessonAudio = (kind: string) => item.kind === 'lesson' && /^\d+$/.test(item.id) ? `book${book}/lecon-${pad(item.id)}-${kind}.mp3` : null

  return (
    <div className="lesson">
      <header className="lesson-head">
        <div className="kicker">{item.kind === 'lesson' ? (/^\d/.test(item.id) ? t(lang, 'lesson', { n: item.id }) : '') : tx(lang, item.title)}</div>
        <h1 className="fr">{item.title?.fr}</h1>
        <div className="gloss big">{tx(lang, item.title)}</div>
        {item.exercises?.length > 0 && (
          <div className="meter"><div style={{ width: `${(100 * exDone) / item.exercises.length}%` }} /><span>{exDone}/{item.exercises.length} {t(lang, 'exercises')}</span></div>
        )}
      </header>
      {item.tracks?.length > 0 && (
        <div className="tracks">{item.tracks.map((tr: any) => <Audio key={tr.path} path={tr.path} label={tx(lang, tr.label)} />)}</div>
      )}
      <nav className="tabs">
        {tabs.map((k) => <button key={k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{t(lang, k as any)}</button>)}
      </nav>

      {tab === 'dialogues' && (
        <section>
          <label className="toggle"><input type="checkbox" checked={showTr} onChange={(e) => setShowTr(e.target.checked)} /> {lang === 'zh' ? '显示翻译' : 'Show translation'}</label>
          {(item.unitIntro && <div className="card intro">{show(tx(lang, item.unitIntro.objectives) || item.unitIntro.fr || '')}</div>) || null}
          {(item.dialogues || []).map((d: any, k: number) => (
            <div key={k} className="card dialogue">
              <div className="dlg-head"><b>{d.section ? `${d.section} · ` : ''}{d.n ?? k + 1}</b>{d.title && <span className="fr"> {d.title.fr}</span>}</div>
              <Audio path={trackPath(book, d.audio)} />
              {(d.lines || []).map((l: any, j: number) => (
                <div key={j} className="line">
                  <div className="fr"><Say text={l.fr} />{l.speaker ? <b>{l.speaker} : </b> : '– '}{l.fr}</div>
                  {showTr && <div className="gloss">{tx(lang, l)}</div>}
                </div>
              ))}
              {d.footnote && <p className="small gloss">* {tx(lang, d.footnote)}</p>}
            </div>
          ))}
          {(item.readings || []).map((r: any, k: number) => (
            <div key={'r' + k} className="card dialogue">
              {r.title && <div className="dlg-head"><b className="fr">{r.title.fr}</b> <span className="gloss">{tx(lang, r.title)}</span></div>}
              {r.audio && <Audio path={trackPath(book, r.audio)} />}
              {(r.paragraphs || r.lines || []).map((p: any, j: number) => (
                <div key={j} className="line">
                  <div className="fr pre">{typeof p === 'string' ? p : p.fr}</div>
                  {showTr && typeof p === 'object' && <div className="gloss pre">{tx(lang, p)}</div>}
                </div>
              ))}
              {typeof r.text === 'string' && <div className="fr pre">{r.text}</div>}
            </div>
          ))}
        </section>
      )}

      {tab === 'vocabulary' && (
        <section>
          <div className="row">
            <Audio path={lessonAudio('vocabulaire')} label={t(lang, 'vocabulary')} />
            <button className="primary" disabled={cardsAdded} onClick={() => onAddCards(item.vocabulary)}>{cardsAdded ? '✓ ' + t(lang, 'added') : '+ ' + t(lang, 'addCards')}</button>
          </div>
          <table className="vocab">
            <tbody>
              {item.vocabulary.map((w: any, k: number) => (
                <tr key={k}>
                  <td className="fr word"><Say text={w.fr} />{w.fr}{w.ipa && <span className="ipa"> [{w.ipa}]</span>}</td>
                  <td className="pos">{w.pos}</td>
                  <td>{tx(lang, w)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === 'grammar' && (
        <section>
          <Audio path={lessonAudio('conjugaison')} label={t(lang, 'conj')} />
          {item.conjugation && <Tables tables={[].concat(item.conjugation)} />}
          {item.grammar.map((g: any, k: number) => <GrammarPoint key={k} g={g} book={book} />)}
        </section>
      )}

      {tab === 'notes' && (
        <section>
          {(item.notes || []).map((n: any, k: number) => (
            <div key={k} className="card">
              <div><b className="fr">{k + 1}. {n.ref?.fr}</b> <span className="gloss">{n.ref && tx(lang, n.ref)}</span></div>
              <div className="pre">{tx(lang, n.body)}</div>
            </div>
          ))}
          {item.culture && [].concat(item.culture).map((c: any, k: number) => (
            <div key={'c' + k} className="card culture">
              <h3><span className="fr">{c.title?.fr}</span> <span className="gloss">{tx(lang, c.title)}</span></h3>
              <div className="pre">{tx(lang, c.body)}</div>
            </div>
          ))}
        </section>
      )}

      {tab === 'savoirDire' && (
        <section>
          <Audio path={lessonAudio('savoir-dire')} label={t(lang, 'savoirDire')} />
          {item.savoirDire.map((s: any, k: number) => (
            <div key={k} className="card">
              <h3><span className="fr">{s.function?.fr}</span> <span className="gloss">{tx(lang, s.function)}</span></h3>
              {(s.phrases || []).map((p: any, j: number) => <div key={j} className="fr">{typeof p === 'string' ? p : `${p.fr}  `}{typeof p === 'object' && <span className="gloss"> {tx(lang, p)}</span>}</div>)}
            </div>
          ))}
        </section>
      )}

      {tab === 'exercises' && (
        <section>
          {(item.exercises || []).map((e: any) => (
            <Exercise key={e.id} ex={e} book={book} saved={progress[`ex:${book}-${item.id}:${e.id}`]}
              onResult={(r) => setP(`ex:${book}-${item.id}:${e.id}`, { ...r, at: Date.now() })} />
          ))}
        </section>
      )}
    </div>
  )
}

export function GrammarPoint({ g, book }: any) {
  const lang = useLang()
  return (
    <div className="card grammar">
      <h3>{g.n ? <span className="num">{g.n}</span> : null}<span className="fr">{g.title?.fr}</span> <span className="gloss">{tx(lang, g.title)}</span></h3>
      {book && g.audio && <Audio path={trackPath(book, g.audio)} />}
      {g.tables && <Tables tables={g.tables} />}
      {g.body && <div className="pre">{tx(lang, g.body)}</div>}
      {(g.tips || []).map((tp: any, k: number) => <div key={k} className="tip pre">💡 {tx(lang, tp)}</div>)}
    </div>
  )
}

// French letter names, so the 🔊 on the alphabet table says "bé", "ache", "i grec"...
const LETTERS: Record<string, string> = { a: 'a', b: 'bé', c: 'cé', d: 'dé', e: 'e', f: 'effe', g: 'gé', h: 'ache', i: 'i', j: 'ji', k: 'ka', l: 'elle', m: 'emme', n: 'enne', o: 'o', p: 'pé', q: 'ku', r: 'erre', s: 'esse', t: 'té', u: 'u', v: 'vé', w: 'double vé', x: 'ixe', y: 'i grec', z: 'zède' }
// Which table cells get a 🔊: French words and letters, not sound/spelling/translation columns.
function sayable(header: any, cell: any): string | null {
  if (typeof cell !== 'string' || !cell.trim()) return null
  const h = typeof header === 'string' ? header : header ? Object.values(header).join(' ') : ''
  const m = cell.trim().match(/^([A-Z])\s+([a-z])$/)
  if (m && m[1].toLowerCase() === m[2]) return LETTERS[m[2]]
  if (/sound|prononciation|spelling|rule|règle|中文|english|structure|音素|字母|规则|读音|ending|词尾/i.test(h)) return null
  if (/[\u4e00-\u9fff]/.test(cell) || /^\s*[\[/]/.test(cell) || !/[a-zA-Zà-ÿ]{2}/.test(cell)) return null
  return cell
}

export function Tables({ tables }: { tables: any[] }) {
  const lang = useLang()
  return (
    <div className="tables">
      {tables.map((tb: any, k: number) => {
        if (tb.forms) {
          return (
            <table key={k} className="conj">
              <thead><tr><th colSpan={2}><span className="fr">{tb.verb}</span> {tb.gloss && <span className="gloss">{tx(lang, tb.gloss)}</span>}</th></tr></thead>
              <tbody>{tb.forms.map((r: any, j: number) => <tr key={j}>{[].concat(r).map((c: any, i: number) => <td key={i} className="fr">{String(c)}</td>)}</tr>)}</tbody>
            </table>
          )
        }
        const rows = tb.rows || (Array.isArray(tb) ? tb : null)
        if (!rows) return <pre key={k} className="small">{JSON.stringify(tb, null, 1)}</pre>
        return (
          <table key={k} className="gtable">
            {tb.title && <caption>{typeof tb.title === 'string' ? tb.title : tx(lang, tb.title)}</caption>}
            {tb.headers && <thead><tr>{tb.headers.map((h: any, i: number) => <th key={i}>{typeof h === 'string' ? h : tx(lang, h)}</th>)}</tr></thead>}
            <tbody>{rows.map((r: any, j: number) => <tr key={j}>{(Array.isArray(r) ? r : Object.values(r)).map((c: any, i: number) => {
              const txt = typeof c === 'object' && c ? tx(lang, c) || JSON.stringify(c) : String(c)
              const fr = typeof c === 'object' && c ? c.fr : c
              const say = sayable(tb.headers?.[i], fr)
              return <td key={i} className="fr">{say && <Say text={say} />}{txt}</td>
            })}</tr>)}</tbody>
          </table>
        )
      })}
    </div>
  )
}
