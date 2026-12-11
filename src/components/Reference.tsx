import { Say } from '../speak'
import { useMemo, useState } from 'react'
import { useLang, t, tx } from '../i18n'
import { loose } from '../check'
import { GrammarPoint, Tables } from './Lesson'

export function Glossary({ content, goLesson }: any) {
  const lang = useLang()
  const [q, setQ] = useState('')
  const [view, setView] = useState<'lex' | 'theme'>('lex')
  const entries: any[] = content.lexique?.entries || []
  const hits = useMemo(() => {
    const s = loose(q)
    if (!s) return entries.slice(0, 200)
    return entries.filter((e) => loose(e.fr).includes(s) || (e.zh || '').includes(q.trim()) || loose(e.en).includes(s)).slice(0, 300)
  }, [q])
  return (
    <div className="ref">
      <div className="row">
        <input className="search" placeholder={t(lang, 'search')} value={q} onChange={(e) => setQ(e.target.value)} autoCapitalize="off" />
        <nav className="tabs inline">
          <button className={view === 'lex' ? 'on' : ''} onClick={() => setView('lex')}>A–Z</button>
          {content.thematique && <button className={view === 'theme' ? 'on' : ''} onClick={() => setView('theme')}>{lang === 'zh' ? '主题' : 'Themes'}</button>}
        </nav>
      </div>
      {view === 'lex' ? (
        <table className="vocab">
          <tbody>
            {hits.map((e, k) => (
              <tr key={k} className={e.subEntryOf ? 'sub' : ''}>
                <td className="fr word"><Say text={e.fr} />{e.fr}</td><td className="pos">{e.pos}</td>
                <td>{tx(lang, e)}</td>
                <td className="small">{[].concat(e.lesson ?? []).map((l: any) => <a key={l} onClick={() => goLesson(String(l))}>L{l} </a>)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        (content.thematique?.themes || []).filter((th: any) => !q || th.words.some((w: any) => loose(w.fr).includes(loose(q)))).map((th: any, k: number) => (
          <div key={k} className="card">
            <h3><span className="fr">{th.title?.fr}</span> <span className="gloss">{tx(lang, th.title)}</span></h3>
            <div className="theme-words">{th.words.map((w: any, j: number) => <span key={j}><Say text={w.fr} /><span className="fr">{w.fr}</span> <span className="gloss">{tx(lang, w)}</span></span>)}</div>
          </div>
        ))
      )}
    </div>
  )
}

export function GrammarRef({ content }: any) {
  const lang = useLang()
  const secs: any[] = content.memento?.sections || []
  let part = ''
  return (
    <div className="ref">
      <h2>Mémento grammatical <span className="gloss">{lang === 'zh' ? '语法概要' : 'Grammar summary'}</span></h2>
      {secs.map((s, k) => {
        const head = s.part && tx(lang, s.part) !== part ? (part = tx(lang, s.part)) : null
        return (
          <div key={k}>
            {head && <h2 className="part"><span className="fr">{s.part.fr}</span> <span className="gloss">{head}</span></h2>}
            <GrammarPoint g={{ ...s, tables: (s.tables || []).map((tb: any) => ({ ...tb, headers: lang === 'en' && tb.headersEn ? tb.headersEn : tb.headers })) }} />
          </div>
        )
      })}
    </div>
  )
}

export function Conjugation({ content }: any) {
  const lang = useLang()
  const verbs: any[] = content.conjugaison?.verbs || []
  const [v, setV] = useState(verbs.find((x) => x.infinitive === 'être')?.infinitive || verbs[0]?.infinitive)
  const verb = verbs.find((x) => x.infinitive === v)
  return (
    <div className="ref">
      <div className="verb-list">{verbs.map((x) => <button key={x.infinitive} className={'chip' + (x.infinitive === v ? ' on' : '')} onClick={() => setV(x.infinitive)}>{x.infinitive}</button>)}</div>
      {verb && (
        <div className="card">
          <h2 className="fr">{verb.infinitive} <span className="small">{lang === 'zh' ? `第${verb.group}组` : `group ${verb.group}`}</span></h2>
          <div className="conj-grid">
            {Object.entries(verb.tenses).map(([tn, forms]: any) => (
              <Tables key={tn} tables={[{ verb: tn, forms: Array.isArray(forms) ? forms.map((f: string) => [f]) : [[String(forms)]] }]} />
            ))}
          </div>
          {content.conjugaison?.legend && <p className="small">{typeof content.conjugaison.legend === 'string' ? content.conjugaison.legend : Object.entries(content.conjugaison.legend).map(([a, b]: any) => `${a} = ${typeof b === 'object' ? tx(lang, b) : b}`).join(' · ')}</p>}
        </div>
      )}
    </div>
  )
}
