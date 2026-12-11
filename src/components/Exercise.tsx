import { useMemo, useState } from 'react'
import { useLang, t, tx } from '../i18n'
import { compare, answerSlots, inlineChoices, Verdict, norm } from '../check'
import { Audio, trackPath } from './Audio'

type Props = { ex: any; book: number; saved?: any; onResult: (r: { score: number; total: number; done: boolean }) => void }

const SELF = new Set(['writing', 'speaking', 'pronunciation', 'self-check'])
const asList = (a: any) => (Array.isArray(a) ? a : [a])
const show = (a: any, lang?: string): string => {
  if (Array.isArray(a)) return a.map((x) => show(x, lang)).join(' · ')
  if (a && typeof a === 'object') {
    if (typeof a.fr === 'string') { const tr = lang && typeof a[lang] === 'string' ? a[lang] : ''; return tr && tr !== a.fr ? `${a.fr}  —  ${tr}` : a.fr }
    return Object.entries(a).filter(([k]) => k !== 'zh' || lang === 'zh').map(([, v]) => show(v, lang)).join(' · ')
  }
  return String(a ?? '')
}

// Choices come as a list, or as a map from letter to text ({a: '...', b: '...'}).
const opts = (c: any): [string, string, string][] =>
  Array.isArray(c) ? c.map((x) => { const v = typeof x === 'string' ? x : show(x); return [v, v, v] })
    : c && typeof c === 'object' ? Object.entries(c).map(([k, v]) => { const t = show(v); return [k, `${k}. ${t}`, t] }) : []

export function Exercise({ ex, book, saved, onResult }: Props) {
  const lang = useLang()
  const [checked, setChecked] = useState(false)
  const [reveal, setReveal] = useState(false)
  const [state, setState] = useState<Record<string, any>>({})
  const [override, setOverride] = useState<Record<string, boolean>>({})
  const set = (k: string, v: any) => setState((s) => ({ ...s, [k]: v }))
  const items: any[] = Array.isArray(ex.items) ? ex.items.filter((i: any) => i && typeof i === 'object') : []
  const kind = classify(ex, items)

  // ----- scoring -----
  const verdicts = useMemo(() => {
    const v: Record<string, Verdict> = {}
    if (kind === 'match') {
      const pairs = matchPairs(ex)
      pairs.forEach((p, i) => { v['m' + i] = p.key == null ? 'right' : norm(state['m' + i]) === norm(p.key) ? 'right' : 'wrong' })
    } else if (kind === 'order') {
      const ans: string[] = asList(ex.answer).map(String)
      const got: string[] = state.order || []
      v.order = got.join(',') === ans.join(',') ? 'right' : 'wrong'
    } else if (kind === 'items') {
      items.forEach((it, i) => {
        if (it.answer == null) return
        const choices = it.choices || ex.choices
        const inl = !choices && inlineChoices(String(it.prompt ?? ''))
        if (choices) {
          const exp = String(asList(it.answer)[0])
          const pick = String(state['i' + i] ?? '')
          const o = opts(choices).find(([v]) => v === pick)
          const first = (x: string) => x.trim().split(/\s+/)[0]
          const ok = norm(pick) === norm(exp) || (!!o && (norm(o[1]) === norm(exp) || norm(o[2]) === norm(exp) || norm(first(exp)).replace(/[.)]$/, '') === norm(pick))) || (first(exp).length <= 2 && norm(first(pick)) === norm(first(exp)))
          v['i' + i] = ok ? 'right' : 'wrong'
        } else if (inl) {
          const exp = asList(it.answer)
          inl.groups.forEach((_, g) => { v[`i${i}g${g}`] = norm(state[`i${i}g${g}`]) === norm(exp[g] ?? exp[0]) ? 'right' : 'wrong' })
        } else {
          const { slots, perSlot } = answerSlots(String(it.prompt ?? ''), it.answer, ex.acceptAny)
          if (perSlot) for (let s = 0; s < slots; s++) v[`i${i}s${s}`] = compare(state[`i${i}s${s}`] ?? '', it.answer[s])
          else {
            const g = state[`i${i}s0`] ?? ''
            const alts = asList(it.answer)
            const best = alts.map((a: any) => compare(g, a)).sort((a: Verdict, b: Verdict) => rank(a) - rank(b))[0]
            v[`i${i}s0`] = best
          }
        }
      })
    }
    for (const k in override) if (override[k]) v[k] = 'right'
    return v
  }, [state, override, checked])

  const doCheck = () => {
    setChecked(true)
    const vals = Object.values(verdicts)
    const score = vals.filter((x) => x === 'right').length
    onResult({ score, total: vals.length, done: true })
  }
  const reset = () => { setChecked(false); setReveal(false); setState({}); setOverride({}) }
  const mark = (k: string) => checked && verdicts[k] ? ` mark-${verdicts[k]}` : ''
  const right = Object.values(verdicts).filter((x) => x === 'right').length
  const total = Object.values(verdicts).length

  return (
    <div className={'exercise' + (saved?.done ? ' ex-done' : '')}>
      <div className="ex-head">
        <span className={'ex-src ' + ex.source}>{ex.source === 'workbook' ? t(lang, 'workbook') : t(lang, 'student')}{ex.n != null ? ` ${ex.n}` : ''}</span>
        {ex.title && <strong className="fr">{ex.title.fr}</strong>}
        {ex.title && <span className="gloss">{tx(lang, ex.title)}</span>}
        {saved?.done && <span className="badge">✓ {saved.total ? `${saved.score}/${saved.total}` : t(lang, 'done')}</span>}
      </div>
      <p className="instr"><span className="fr">{ex.instructions?.fr}</span><br /><span className="gloss">{tx(lang, ex.instructions)}</span></p>
      {ex.audio && <Audio path={trackPath(book, ex.audio)} />}
      {ex.text && <div className="ex-text fr">{show(ex.text, lang)}</div>}
      {ex.context && <div className="ex-text fr">{show(ex.context, lang)}</div>}

      {kind === 'self' && <SelfCheck ex={ex} items={items} lang={lang} reveal={reveal} />}

      {kind === 'items' && (
        <ol className="items">
          {items.map((it, i) => {
            const choices = it.choices || ex.choices
            const inl = !choices && inlineChoices(String(it.prompt ?? ''))
            const noAns = it.answer == null
            return (
              <li key={i}>
                {choices ? (
                  <div className="choice-row">
                    <span className="fr prompt">{it.prompt}</span>
                    <span className="choices">
                      {opts(choices).map(([c, label]) => (
                        <button key={c} className={'chip' + (state['i' + i] === c ? ' on' : '') + (state['i' + i] === c ? mark('i' + i) : '')}
                          disabled={checked} onClick={() => set('i' + i, c)}>{label}</button>
                      ))}
                    </span>
                  </div>
                ) : inl ? (
                  <div className="fr prompt">
                    {inl.parts.map((p, g) => (
                      <span key={g}>{p}{g < inl.groups.length && (
                        <span className="inline-choice">
                          {inl.groups[g].map((c) => (
                            <button key={c} className={'chip sm' + (state[`i${i}g${g}`] === c ? ' on' + mark(`i${i}g${g}`) : '')} disabled={checked}
                              onClick={() => set(`i${i}g${g}`, c)}>{c}</button>
                          ))}
                        </span>)}</span>
                    ))}
                  </div>
                ) : (
                  <BlankItem it={it} i={i} acceptAny={ex.acceptAny} state={state} set={set} checked={checked} mark={mark} />
                )}
                {(checked || reveal) && !noAns && (
                  <div className="answer">
                    {t(lang, 'answer')}: <span className="fr">{show(it.answer, lang)}</span>
                    {checked && Object.keys(verdicts).some((k) => k.startsWith(`i${i}`) && verdicts[k] !== 'right') && (
                      <button className="link" onClick={() => setOverride((o) => { const n = { ...o }; Object.keys(verdicts).filter((k) => k.startsWith(`i${i}`)).forEach((k) => (n[k] = true)); return n })}>{t(lang, 'iWasRight')}</button>
                    )}
                  </div>
                )}
                {it.match && (checked || reveal) && <div className="answer fr">→ {it.match}</div>}
              </li>
            )
          })}
        </ol>
      )}

      {kind === 'match' && <MatchView ex={ex} state={state} set={set} checked={checked} reveal={reveal} mark={mark} />}
      {kind === 'order' && <OrderView ex={ex} state={state} set={set} checked={checked} reveal={reveal} />}

      {ex.transcript && (checked || reveal) && (
        <details className="transcript"><summary>{t(lang, 'transcript')}</summary>{asList(ex.transcript).map((l: string, k: number) => <div key={k} className="fr">{show(l, lang)}</div>)}</details>
      )}
      {ex.answerSource && (checked || reveal) && <div className="unofficial">ⓘ {t(lang, 'unofficial')}: {ex.answerSource}</div>}

      <div className="ex-actions">
        {kind === 'self' ? (
          <>
            <button onClick={() => setReveal((r) => !r)}>{t(lang, 'showAnswer')}</button>
            <button className="primary" onClick={() => onResult({ score: 0, total: 0, done: true })}>{t(lang, 'markDone')}</button>
          </>
        ) : !checked ? (
          <>
            <button className="primary" onClick={doCheck}>{t(lang, 'check')}</button>
            <button onClick={() => setReveal((r) => !r)}>{t(lang, 'showAnswer')}</button>
          </>
        ) : (
          <>
            <span className={'score ' + (right === total ? 'all' : '')}>{right === total ? t(lang, 'correct') : `${t(lang, 'score')}: ${right}/${total}`}</span>
            <button onClick={reset}>{t(lang, 'retry')}</button>
          </>
        )}
      </div>
    </div>
  )
}

const rank = (v: Verdict) => (v === 'right' ? 0 : v === 'accents' ? 1 : 2)

function classify(ex: any, items: any[]): 'self' | 'items' | 'match' | 'order' {
  if (ex.left && ex.right && ex.answer) return 'match'
  if (ex.pieces && ex.answer) return 'order'
  if (SELF.has(ex.type) && !(ex.type === 'pronunciation' && ex.choices)) return 'self'
  if (!items.length || items.every((i) => i.answer == null)) return 'self'
  if (['writing'].includes(ex.type)) return 'self'
  return 'items'
}

function BlankItem({ it, i, acceptAny, state, set, checked, mark }: any) {
  const prompt = String(it.prompt ?? '')
  const { slots, perSlot } = answerSlots(prompt, it.answer, acceptAny)
  const long = String(asList(it.answer)[0] ?? '').length > 24
  const segs = prompt.split(/…|\.\.\.|_{2,}/)
  if (perSlot || (slots === 1 && !long)) {
    if (segs.length - 1 === slots) {
      return (
        <div className="fr prompt">
          {segs.map((s, k) => (
            <span key={k}>{s}{k < slots && (
              <input className={'blank' + mark(`i${i}s${k}`)} disabled={checked} value={state[`i${i}s${k}`] ?? ''}
                onChange={(e) => set(`i${i}s${k}`, e.target.value)} size={Math.max(4, String(perSlot ? it.answer[k] : asList(it.answer)[0] ?? '').length + 1)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
            )}</span>
          ))}
        </div>
      )
    }
  }
  return (
    <div className="blank-row">
      <span className="fr prompt">{prompt}</span>
      {Array.from({ length: slots }).map((_, k) => (
        <input key={k} className={'blank wide' + (long ? ' long' : '') + mark(`i${i}s${k}`)} disabled={checked} value={state[`i${i}s${k}`] ?? ''}
          onChange={(e) => set(`i${i}s${k}`, e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} />
      ))}
    </div>
  )
}

function matchPairs(ex: any): { label: string; key: string | null }[] {
  const left: any[] = Array.isArray(ex.left) ? ex.left : Object.values(ex.left)
  const ans = ex.answer || {}
  return left.map((l, idx) => {
    const label = String(l)
    let key: any = ans[String(idx + 1)]
    if (key == null) key = ans[label]
    if (key == null) {
      const k = Object.keys(ans).find((k) => label.startsWith(k) || norm(label).startsWith(norm(k)))
      key = k ? ans[k] : null
    }
    return { label, key: key == null ? null : String(key) }
  })
}

function MatchView({ ex, state, set, checked, reveal, mark }: any) {
  const lang = useLang()
  const pairs = matchPairs(ex)
  const right: [string, string][] = Array.isArray(ex.right) ? ex.right.map((r: string, k: number) => [String.fromCharCode(97 + k), r]) : Object.entries(ex.right)
  return (
    <div className="match">
      <div className="match-right">
        {right.map(([k, v]) => <div key={k} className="fr"><b>{k}</b> {String(v)}</div>)}
      </div>
      <ol className="items">
        {pairs.map((p, i) => (
          <li key={i} className="match-row">
            <span className="fr prompt">{p.label}</span>
            <span className="choices">
              {right.map(([k]) => (
                <button key={k} disabled={checked} className={'chip sm' + (state['m' + i] === k ? ' on' + mark('m' + i) : '')} onClick={() => set('m' + i, k)}>{k}</button>
              ))}
            </span>
            {(checked || reveal) && p.key && <span className="answer">{t(lang, 'answer')}: {p.key}</span>}
          </li>
        ))}
      </ol>
    </div>
  )
}

function OrderView({ ex, state, set, checked, reveal }: any) {
  const lang = useLang()
  const order: string[] = state.order || []
  const pieces: [string, string][] = Object.entries(ex.pieces)
  const left = pieces.filter(([k]) => !order.includes(k))
  return (
    <div className="order">
      <ol className="order-built">
        {order.map((k) => (
          <li key={k} className="fr" onClick={() => !checked && set('order', order.filter((x) => x !== k))}><b>{k}</b> {ex.pieces[k]}</li>
        ))}
      </ol>
      <div className="order-pool">
        {left.map(([k, v]) => (
          <button key={k} className="piece fr" disabled={checked} onClick={() => set('order', [...order, k])}><b>{k}</b> {String(v)}</button>
        ))}
      </div>
      {(checked || reveal) && <div className="answer">{t(lang, 'answer')}: {asList(ex.answer).join(' → ')}</div>}
    </div>
  )
}

function SelfCheck({ ex, items, lang, reveal }: any) {
  const models = ex.models || ex.lines
  return (
    <div className="self">
      <p className="hint">{t(lang, 'yourTurn')}</p>
      {items.length > 0 && (
        <ol className="items">
          {items.map((it: any, i: number) => (
            <li key={i}>
              <div className="fr prompt">{show(it.prompt, lang)}</div>
              <textarea rows={it.answer && String(it.answer).length > 80 ? 3 : 1} />
              {reveal && it.answer != null && <div className="answer">{t(lang, 'model')}: <span className="fr">{show(it.answer, lang)}</span></div>}
            </li>
          ))}
        </ol>
      )}
      {models && <div className="models">{asList(models).map((m: any, k: number) => <div key={k} className="fr">{show(m, lang)}</div>)}</div>}
      {ex.table && <pre className="fr small">{show(ex.table, lang)}</pre>}
      {!items.length && <textarea rows={4} placeholder="…" />}
    </div>
  )
}
