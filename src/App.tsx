import { useEffect, useMemo, useState } from 'react'
import { englishContent } from './english'
import * as be from './backend'
import { Lang, LangCtx, t, tx } from './i18n'
import { Lesson } from './components/Lesson'
import { Review } from './components/Review'
import { Glossary, GrammarRef, Conjugation } from './components/Reference'
import { Notebook } from './components/Notebook'
import { VerbChart } from './components/VerbChart'
import { Vocabulary } from './components/Vocabulary'
import { isDue, newCard } from './srs'

const useHash = () => {
  const [h, setH] = useState(location.hash.slice(1))
  useEffect(() => { const f = () => { setH(location.hash.slice(1)); window.scrollTo(0, 0) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return h
}
export const go = (h: string) => { location.hash = h }

export default function App() {
  const [lang, setLang] = useState<Lang>((localStorage.getItem('bj.lang') as Lang) || 'zh')
  const [user, setUser] = useState<be.User | null | undefined>(undefined)
  const [raw, setContent] = useState<any>(null)
  const content = useMemo(() => (raw && lang === 'en' ? englishContent(raw) : raw), [raw, lang])
  const [notes, setNotes] = useState<{ days: any[] } | null>(null)
  const [progress, setProgress] = useState<be.Progress>({})
  const [book, setBook] = useState<number>(Number(localStorage.getItem('bj.book') || 1))
  const [books, setBooks] = useState<number[]>([1])
  const [unlocked, setUnlocked] = useState<boolean | undefined>(undefined)
  const [err, setErr] = useState('')
  const hash = useHash()

  useEffect(() => { localStorage.setItem('bj.lang', lang); document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en' }, [lang])
  useEffect(() => { be.currentUser().then(setUser); be.isUnlocked().then(setUnlocked) }, [])
  useEffect(() => {
    if (!user || !unlocked) return
    be.availableBooks().then(setBooks).catch(() => {})
    be.loadNotes().then(setNotes).catch((e) => { setNotes({ days: [] }); setErr(String(e.message || e)) })
    be.loadProgress(user).then(setProgress).catch((e) => setErr(String(e.message || e)))
  }, [user, unlocked])
  useEffect(() => {
    if (!user || !unlocked) return
    localStorage.setItem('bj.book', String(book)); setContent(null); setErr('')
    be.loadContent(book).then(setContent).catch((e) => setErr(String(e.message || e)))
  }, [user, unlocked, book])

  const setP = (key: string, val: any) => setProgress((p) => { const n = { ...p, [key]: val }; be.saveProgress(user!, n, key); return n })
  const addCards = (words: any[]) => setProgress((p) => {
    const n = { ...p }; const t = newCard()
    for (const w of words) if (!n['card:' + w.fr]) { n['card:' + w.fr] = t; be.saveProgress(user!, n, 'card:' + w.fr) }
    return n
  })

  const LangSwitch = (
    <div className="lang-switch" role="group" aria-label="Language">
      <button className={lang === 'zh' ? 'on' : ''} onClick={() => setLang('zh')}>中文</button>
      <button className={lang === 'en' ? 'on' : ''} onClick={() => setLang('en')}>EN</button>
    </div>
  )

  if (user === undefined || unlocked === undefined) return null
  if (!user || !unlocked) return <LangCtx.Provider value={lang}><Login lang={lang} LangSwitch={LangSwitch} needPw={!unlocked} onIn={() => { be.currentUser().then(setUser); be.isUnlocked().then(setUnlocked) }} /></LangCtx.Provider>

  const [route, arg, arg2] = hash.split('/')
  const item = route === 'l' && content ? content.units.flatMap((u: any) => u.items).find((i: any) => i.id === arg) : null
  const dueN = Object.entries(progress).filter(([k, v]) => k.startsWith('card:') && isDue(v as any)).length

  return (
    <LangCtx.Provider value={lang}>
      <header className="topbar">
        <a className="brand" onClick={() => go('')}>🥐 <span className="fr">Bonjour !</span></a>
        <nav className="mainnav">
          <a className={!route ? 'on' : ''} onClick={() => go('')}>{t(lang, 'home')}</a>
          <a className={route === 'review' ? 'on' : ''} onClick={() => go('review')}>{t(lang, 'review')}{dueN > 0 && <span className="pill">{dueN}</span>}</a>
          <a className={route === 'carnet' ? 'on' : ''} onClick={() => go('carnet')}>{t(lang, 'notebook')}</a>
          <a className={route === 'vocab' ? 'on' : ''} onClick={() => go('vocab')}>{t(lang, 'myWords')}</a>
          <a className={route === 'glossary' ? 'on' : ''} onClick={() => go('glossary')}>{t(lang, 'glossary')}</a>
          <a className={route === 'grammar' ? 'on' : ''} onClick={() => go('grammar')}>{t(lang, 'grammarRef')}</a>
          <a className={route === 'conj' ? 'on' : ''} onClick={() => go('conj')}>{t(lang, 'conj')}</a>
          <a className={route === 'verbs' ? 'on' : ''} onClick={() => go('verbs')}>{t(lang, 'verbChart')}</a>
        </nav>
        <div className="top-right">
          {books.length > 1 && (
            <select className="book-pick" value={book} onChange={(e) => { setBook(Number(e.target.value)); go('') }}>
              {books.map((b) => <option key={b} value={b}>{lang === 'zh' ? `第${b}册` : `Book ${b}`}</option>)}
            </select>
          )}
          {LangSwitch}
          <button className="user" title={t(lang, 'signOut')} onClick={() => be.signOut().then(() => { setUser(null); setContent(null); setProgress({}) })}>{user.name} ⎋</button>
        </div>
      </header>
      <main className={route === 'carnet' ? 'wide' : route === 'vocab' || route === 'verbs' ? 'mid' : ''}>
        {err && <div className="error">{err}</div>}
        {route !== 'verbs' && (route === 'carnet' || route === 'vocab' ? !notes : !content) && !err && <p className="muted">{t(lang, 'loading')}</p>}
        {content && !route && <Home content={content} progress={progress} lang={lang} dueN={dueN} name={user.name} />}
        {content && item && <Lesson key={item.id} item={item} book={content.book} progress={progress} setP={setP} onAddCards={addCards} />}
        {notes && route === 'carnet' && <Notebook notes={notes} progress={progress} onAddCards={addCards} />}
        {notes && route === 'vocab' && <Vocabulary notes={notes} go={go} />}
        {content && notes && route === 'review' && <Review key={hash} practise={arg === 'notes' ? arg2 || 'all' : null} goWords={() => go('vocab')} content={content} notes={notes} progress={progress} setP={setP} goLesson={(id: string) => go(id === 'carnet' ? id : 'l/' + id)} />}
        {content && route === 'glossary' && <Glossary content={content} goLesson={(id: string) => go('l/' + id)} />}
        {content && route === 'grammar' && <GrammarRef content={content} />}
        {route === 'verbs' && <VerbChart />}
        {content && route === 'conj' && <Conjugation content={content} />}
      </main>
    </LangCtx.Provider>
  )
}

function Login({ lang, LangSwitch, onIn, needPw }: any) {
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [msg, setMsg] = useState(''); const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  if (be.mode === 'locked' && needPw) return (
    <div className="login"><div className="top-right fixed">{LangSwitch}</div><div className="login-card">
      <div className="logo">🥐</div><h1 className="fr">Bonjour !</h1>
      <form onSubmit={async (e) => { e.preventDefault(); setBusy(true); const ok = await be.unlock(pw); setBusy(false); ok ? onIn() : setMsg(lang === 'zh' ? '密码不对' : 'Wrong password') }}>
        <input type="password" placeholder={t(lang, 'password')} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
        <button className="primary wide" disabled={busy}>{busy ? '…' : t(lang, 'signIn')}</button>
        {msg && <p className="error">{msg}</p>}
      </form></div></div>)
  const profiles = be.localProfiles()
  return (
    <div className="login">
      <div className="top-right fixed">{LangSwitch}</div>
      <div className="login-card">
        <div className="logo">🥐</div>
        <h1 className="fr">Bonjour !</h1>
        <p className="muted">{lang === 'zh' ? '你好！法语 · 私人学习' : 'Le nouveau taxi! · private study'}</p>
        {be.mode === 'supabase' ? (
          <form onSubmit={async (e) => { e.preventDefault(); const m = await be.signIn(email, pw); m ? setMsg(m) : onIn() }}>
            <input type="email" placeholder={t(lang, 'email')} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
            <input type="password" placeholder={t(lang, 'password')} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" required />
            <button className="primary wide">{t(lang, 'signIn')}</button>
            {msg && <p className="error">{msg}</p>}
          </form>
        ) : (
          <div>
            <p>{t(lang, 'who')}</p>
            {profiles.map((p) => <button key={p} className="wide" onClick={() => { be.localSignIn(p); onIn() }}>{p}</button>)}
            <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { be.localSignIn(name.trim()); onIn() } }}>
              <input placeholder={t(lang, 'newProfile')} value={name} onChange={(e) => setName(e.target.value)} />
              <button className="primary wide">{t(lang, 'go')}</button>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}

function Home({ content, progress, lang, dueN, name }: any) {
  const stats = useMemo(() => {
    const cards = Object.entries(progress).filter(([k]) => k.startsWith('card:'))
    const learned = cards.filter(([, v]: any) => v.reps >= 2).length
    const exDone = Object.keys(progress).filter((k) => k.startsWith(`ex:${content.book}-`) && progress[k].done).length
    const exTotal = content.units.reduce((s: number, u: any) => s + u.items.reduce((a: number, i: any) => a + (i.exercises?.length || 0), 0), 0)
    return { learned, exDone, exTotal }
  }, [progress])
  const items = content.units.flatMap((u: any) => u.items)
  const pct = (it: any) => { const n = it.exercises?.length || 0; if (!n) return 0; return Math.round((100 * it.exercises.filter((e: any) => progress[`ex:${content.book}-${it.id}:${e.id}`]?.done).length) / n) }
  const next = items.find((it: any) => pct(it) < 100)
  return (
    <div className="home">
      <section className="hero">
        <div>
          <h1>{lang === 'zh' ? `${name}，你好！` : `Bonjour, ${name} !`}</h1>
          <p className="muted">{tx(lang, content.title)}</p>
        </div>
        <div className="stats">
          <div><b>{dueN}</b><span>{t(lang, 'dueCards')}</span></div>
          <div><b>{stats.learned}</b><span>{t(lang, 'wordsKnown')}</span></div>
          <div><b>{stats.exDone}<small>/{stats.exTotal}</small></b><span>{t(lang, 'exDone')}</span></div>
        </div>
        <div className="hero-actions">
          {dueN > 0 && <button className="primary" onClick={() => go('review')}>{t(lang, 'startReview')} ({dueN})</button>}
          {next && <button onClick={() => go('l/' + next.id)}>{t(lang, 'continue')}: <span className="fr">{next.title?.fr}</span></button>}
        </div>
      </section>
      {content.units.map((u: any) => (
        <section key={u.n} className="unit">
          <h2><span className="unit-n">{lang === 'zh' ? `第${u.n}单元` : `Unit ${u.n}`}</span> <span className="fr">{u.title?.fr}</span> <span className="gloss">{tx(lang, u.title)}</span></h2>
          <div className="lesson-grid">
            {u.items.map((it: any) => (
              <a key={it.id} className={'lesson-tile ' + it.kind} onClick={() => go('l/' + it.id)}>
                <span className="tile-k">{it.kind === 'lesson' ? (it.id.startsWith('0-') ? it.id : `L${it.id}`) : it.kind === 'evaluation' ? 'DELF' : it.kind === 'workbook' ? (lang === 'zh' ? '练习册' : 'WB') : 'SF'}</span>
                <span className="fr tile-t">{it.title?.fr}</span>
                <span className="gloss tile-g">{tx(lang, it.title)}</span>
                <span className="tile-bar"><span style={{ width: pct(it) + '%' }} /></span>
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
