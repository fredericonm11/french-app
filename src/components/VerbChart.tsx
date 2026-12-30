// One-page map of the French moods and tenses, with TCF Canada study levels.
import { ReactNode } from 'react'
import { Say, canSpeak, speak } from '../speak'
import { Lang, useLang } from '../i18n'

type L = [en: string, zh: string]
type Tag = 'core' | 'boost' | 'read'
const l = (lang: Lang, s: L) => s[lang === 'zh' ? 1 : 0]

const P = ['je', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles']
const QUE = ['que je', 'que tu', 'qu’il/elle', 'que nous', 'que vous', 'qu’ils/elles']
const subject = (i: number, next: string, que = false) => {
  const p = (que ? QUE : P)[i]
  return i === 0 && /^[aeéiou]/.test(next) ? p.replace('je', 'j’') : p
}
const E = ({ children }: { children: ReactNode }) => <b className="vc-e">{children}</b>


// What the voice reads for one form: "il/elle" + "parle" -> "il parle", "j’" + "ai parlé" -> "j’ai parlé".
const spoken = (subj: string, form: string) => {
  const p = subj.replace(/\/elles?$/, '')
  return p + (!p || p.endsWith('’') ? '' : ' ') + form
}
// A French form that is read aloud when clicked.
function Hear({ say, children }: { say: string; children: ReactNode }) {
  if (!canSpeak) return <>{children}</>
  return <button type="button" className="vc-hear" title="Écouter" onClick={() => speak(say)}>{children}</button>
}
// `say` gives the spoken text per row and column (first column excluded); its columns also get a play-all button.
function Table({ head, rows, say }: { head: ReactNode[]; rows: ReactNode[][]; say?: string[][] }) {
  return (
    <div className="vc-scroll"><table>
      <thead><tr>{head.map((h, k) => <th key={k}>{say && k > 0 && <Say text={say.map((r) => r[k - 1]).join('. ').replace(/!\. /g, '! ')} />}{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, k) => <tr key={k}>{r.map((c, j) => <td key={j}>{say && j > 0 ? <Hear say={say[k][j - 1]}>{c}</Hear> : c}</td>)}</tr>)}</tbody>
    </table></div>
  )
}
const ALLER = ['vais', 'vas', 'va', 'allons', 'allez', 'vont']
const VERBS = ['', 'parler', 'finir', 'vendre']
// Endings are space-separated, one per person; "_" means no ending.
function Simple({ stems, ends, que }: { stems: string[]; ends: string[]; que?: boolean }) {
  return <Table head={VERBS} rows={P.map((_, i) => [subject(i, 'x', que),
    ...stems.map((s, j) => <>{s}<E>{ends[j].split(' ')[i].replace('_', '')}</E></>)])}
    say={P.map((_, i) => stems.map((s, j) => spoken(subject(i, 'x', que), s + ends[j].split(' ')[i].replace('_', ''))))} />
}
const AGREE = ['(e)', '(e)', '(e)', '(e)s', '(e)(s)', '(e)s']
function Compound({ avoir, etre, que }: { avoir: string; etre: string; que?: boolean }) {
  const lang = useLang()
  const half = (aux: string[], title: L, verbs: string[], parts: string[], agree: boolean) => (
    <div>
      <b>{l(lang, title)}</b>
      <Table head={['', ...verbs]} rows={P.map((_, i) => [subject(i, aux[i], que),
        ...parts.map((p) => <><E>{aux[i]}</E> <span className="vc-nb">{p}{agree ? AGREE[i] : ''}</span></>)])}
        say={P.map((_, i) => parts.map((p) => spoken(subject(i, aux[i], que), `${aux[i]} ${p}`)))} />
    </div>
  )
  return (
    <div className="vc-two">
      {half(avoir.split(' '), ['With avoir', '用 avoir'], ['-er: parler', '-ir: finir', '-re: vendre'], ['parlé', 'fini', 'vendu'], false)}
      {half(etre.split(' '), ['With être', '用 être'], ['-er: arriver', '-ir: partir', '-re: descendre'], ['arrivé', 'parti', 'descendu'], true)}
    </div>
  )
}
function Groups({ avoir, etre }: { avoir: [string, string][]; etre: [string, string][] }) {
  const lang = useLang()
  const cells = (xs: [string, string][]) => xs.map(([s, e]) => <span className="vc-nb">{s}<E>{e}</E></span>)
  return <div className="vc-groups"><Table head={['', '-er', '-ir', '-re']} rows={[
    [l(lang, ['avoir verbs', 'avoir 类']), ...cells(avoir)], [l(lang, ['être verbs', 'être 类']), ...cells(etre)]]}
    say={[avoir, etre].map((xs) => xs.map(([s, e]) => (s + e).replace(/\(.*/, '')))} /></div>
}

const TAGS: Record<Tag, L> = {
  core: ['Core: use it with ease', '核心：要能熟练使用'],
  boost: ['B2 boost: use it to show range', 'B2 加分：用来展示表达能力'],
  read: ['Recognize it when reading', '阅读时能认出即可'],
}
type Tense = { name: string; when?: L; level: string; tag: Tag; ex: string; en: string; zh: string; pt: string; use: L; build: L; wide?: boolean; table: ReactNode }

const IMP = 'ais ais ait ions iez aient', FUT = 'ai as a ons ez ont', SUBJ = 'e es e ions iez ent', PS = 'is is it îmes îtes irent'
const PAST: L = ['← past', '← 过去'], NOW: L = ['present', '现在'], NEXT: L = ['future →', '将来 →']
const aux = (en: string, zh: string): L => [`avoir / être in the ${en} + participe passé`, `avoir / être 的${zh} + participe passé（过去分词）`]

const INDICATIF: Tense[] = [
  { name: 'Plus-que-parfait', when: PAST, level: 'B1', tag: 'core', ex: 'j’avais parlé', en: 'I had spoken', zh: '我（那时）已经说过了', pt: 'eu tinha falado',
    use: ['before another past event', '发生在另一个过去事件之前'], build: aux('imparfait', '未完成过去时'), wide: true,
    table: <Compound avoir="avais avais avait avions aviez avaient" etre="étais étais était étions étiez étaient" /> },
  { name: 'Passé composé', when: PAST, level: 'A2', tag: 'core', ex: 'j’ai parlé', en: 'I spoke', zh: '我说了', pt: 'eu falei',
    use: ['completed past action', '过去已完成的动作'], build: aux('présent', '现在时'), wide: true,
    table: <Compound avoir="ai as a avons avez ont" etre="suis es est sommes êtes sont" /> },
  { name: 'Imparfait', when: PAST, level: 'A2', tag: 'core', ex: 'je parlais', en: 'I used to speak / was speaking', zh: '我以前常说 / 当时正在说', pt: 'eu falava',
    use: ['past habit, background', '过去的习惯、背景描写'],
    build: ['nous form of the présent, minus -ons, plus the endings. Only être differs: j’étais', '现在时 nous 的形式去掉 -ons，加词尾。只有 être 例外：j’étais'],
    table: <Simple stems={['parl', 'finiss', 'vend']} ends={[IMP, IMP, IMP]} /> },
  { name: 'Passé simple', when: ['← past, literary', '← 过去，书面语'], level: 'B2+', tag: 'read', ex: 'je parlai', en: 'I spoke', zh: '我说了', pt: 'eu falei',
    use: ['found in books', '出现在书籍中'], build: ['verb stem plus the endings', '动词词干加词尾'],
    table: <Simple stems={['parl', 'fin', 'vend']} ends={['ai as a âmes âtes èrent', PS, PS]} /> },
  { name: 'Présent', when: NOW, level: 'A1', tag: 'core', ex: 'je parle', en: 'I speak / I’m speaking', zh: '我说 / 我正在说', pt: 'eu falo / estou falando',
    use: ['now, habits', '现在、习惯'], build: ['drop -er, -ir or -re, then add the endings', '去掉 -er、-ir 或 -re，再加词尾'],
    table: <Simple stems={['parl', 'fin', 'vend']} ends={['e es e ons ez ent', 'is is it issons issez issent', 's s _ ons ez ent']} /> },
  { name: 'Futur proche', when: NEXT, level: 'A1', tag: 'core', ex: 'je vais parler', en: 'I’m going to speak', zh: '我马上要说', pt: 'eu vou falar',
    use: ['plans, near future', '计划、不久的将来'], build: ['aller in the présent + infinitif', 'aller 的现在时 + infinitif（不定式）'],
    table: <Table head={VERBS} rows={P.map((p, i) => [p, ...VERBS.slice(1).map((v) => <><E>{ALLER[i]}</E> {v}</>)])}
      say={P.map((p, i) => VERBS.slice(1).map((v) => spoken(p, `${ALLER[i]} ${v}`)))} /> },
  { name: 'Futur simple', when: NEXT, level: 'A2', tag: 'core', ex: 'je parlerai', en: 'I will speak', zh: '我将会说', pt: 'eu falarei',
    use: ['predictions, promises', '预测、承诺'], build: ['infinitif plus the endings (-re verbs drop the e)', 'infinitif（不定式）加词尾（-re 动词去掉 e）'],
    table: <Simple stems={['parler', 'finir', 'vendr']} ends={[FUT, FUT, FUT]} /> },
  { name: 'Futur antérieur', when: NEXT, level: 'B2', tag: 'boost', ex: 'j’aurai parlé', en: 'I will have spoken', zh: '（到那时）我将已经说完', pt: 'eu terei falado',
    use: ['done before a future point', '在将来某一时刻之前完成'], build: aux('futur simple', '简单将来时'), wide: true,
    table: <Compound avoir="aurai auras aura aurons aurez auront" etre="serai seras sera serons serez seront" /> },
]
const CONDITIONNEL: Tense[] = [
  { name: 'Conditionnel passé', when: PAST, level: 'B2', tag: 'boost', ex: 'j’aurais parlé', en: 'I would have spoken', zh: '我本来会说的', pt: 'eu teria falado',
    use: ['what would have happened, regrets', '本来会发生的事、遗憾'], build: aux('conditionnel présent', '条件式现在时'), wide: true,
    table: <Compound avoir="aurais aurais aurait aurions auriez auraient" etre="serais serais serait serions seriez seraient" /> },
  { name: 'Conditionnel présent', when: NOW, level: 'A2 → B1', tag: 'core', ex: 'je parlerais', en: 'I would speak', zh: '我会说（假设）', pt: 'eu falaria',
    use: ['politeness first (A2), then hypotheses (B1)', '先学礼貌用法（A2），再学假设（B1）'], build: ['futur simple stem + imparfait endings', '简单将来时词干 + 未完成过去时词尾'],
    table: <Simple stems={['parler', 'finir', 'vendr']} ends={[IMP, IMP, IMP]} /> },
]
const SUBJONCTIF: Tense[] = [
  { name: 'Subjonctif passé', when: PAST, level: 'B2', tag: 'boost', ex: 'que j’aie parlé', en: 'that I spoke / have spoken', zh: '（虚拟）我已经说过', pt: 'que eu tenha falado',
    use: ['same triggers, action already done', '触发条件相同，但动作已完成'], build: aux('subjonctif présent', '虚拟式现在时'), wide: true,
    table: <Compound avoir="aie aies ait ayons ayez aient" etre="sois sois soit soyons soyez soient" que /> },
  { name: 'Subjonctif présent', when: NOW, level: 'B1', tag: 'core', ex: 'que je parle', en: 'that I speak', zh: '（虚拟）我说', pt: 'que eu fale',
    use: ['after il faut que, vouloir que', '用在 il faut que、vouloir que 之后'],
    build: ['ils form of the présent, minus -ent, plus the endings. For nous and vous use the nous stem: que je vienne, que nous venions', '现在时 ils 的形式去掉 -ent，加词尾。nous 和 vous 用 nous 的词干：que je vienne, que nous venions'],
    table: <Simple stems={['parl', 'finiss', 'vend']} ends={[SUBJ, SUBJ, SUBJ]} que /> },
]
const ORDERS = [['tu', 'e', 'is', 's'], ['nous', 'ons', 'issons', 'ons'], ['vous', 'ez', 'issez', 'ez']]
const IMPERATIF: Tense[] = [
  { name: 'Impératif', when: NOW, level: 'A1', tag: 'core', ex: 'parle ! parlons ! parlez !', en: 'speak! let’s speak! speak!', zh: '（你）说！我们说吧！（您/你们）说！', pt: 'fale! falemos! falem!',
    use: ['orders, advice, invitations', '命令、建议、邀请'], build: ['présent of tu, nous, vous without the pronoun. -er verbs drop the tu -s', '现在时 tu、nous、vous 的形式去掉主语。-er 动词的 tu 形式去掉 -s'],
    table: <Table head={VERBS} rows={ORDERS.map(([p, ...e]) => [p, ...['parl', 'fin', 'vend'].map((s, j) => <>{s}<E>{e[j]}</E></>)])}
      say={ORDERS.map(([, ...e]) => ['parl', 'fin', 'vend'].map((s, j) => `${s}${e[j]} !`))} /> },
]
const NO_SUBJECT: Tense[] = [
  { name: 'Infinitif', level: 'A1', tag: 'core', ex: 'parler', en: 'to speak', zh: '说', pt: 'falar',
    use: ['dictionary form, after another verb', '词典形式，用在另一个动词之后'], build: ['the verb as listed', '动词原形'],
    table: <Groups avoir={[['parl', 'er'], ['fin', 'ir'], ['vend', 're']]} etre={[['arriv', 'er'], ['part', 'ir'], ['descend', 're']]} /> },
  { name: 'Participe passé', level: 'A2', tag: 'core', ex: 'parlé', en: 'spoken', zh: '说过的', pt: 'falado',
    use: ['builds the compound tenses', '构成复合时态'], build: ['-er: é, regular -ir: i, regular -re: u. With être it agrees with the subject', '-er：é，规则 -ir：i，规则 -re：u。与 être 连用时，要和主语性数一致'],
    table: <Groups avoir={[['parl', 'é'], ['fin', 'i'], ['vend', 'u']]} etre={[['arriv', 'é(e)(s)'], ['part', 'i(e)(s)'], ['descend', 'u(e)(s)']]} /> },
  { name: 'Participe présent', level: 'B2', tag: 'boost', ex: 'parlant', en: 'speaking', zh: '正在说的', pt: 'falando',
    use: ['“-ing”, mostly written', '相当于英语 “-ing”，多用于书面语'], build: ['nous stem of the présent + -ant', '现在时 nous 的词干 + -ant'],
    table: <Groups avoir={[['parl', 'ant'], ['finiss', 'ant'], ['vend', 'ant']]} etre={[['arriv', 'ant'], ['part', 'ant'], ['descend', 'ant']]} /> },
  { name: 'Gérondif', level: 'B1', tag: 'core', ex: 'en parlant', en: 'while speaking', zh: '一边说 / 通过说', pt: 'falando / ao falar',
    use: ['while doing, by doing', '一边做……、通过做……'], build: ['en + participe présent', 'en + participe présent（现在分词）'],
    table: <Groups avoir={[['en parl', 'ant'], ['en finiss', 'ant'], ['en vend', 'ant']]} etre={[['en arriv', 'ant'], ['en part', 'ant'], ['en descend', 'ant']]} /> },
]

const PLAN: [string, L, L][] = [
  ['A1', ['présent, futur proche, impératif, infinitif', 'présent, futur proche, impératif, infinitif'], ['talk about yourself and your plans', '介绍自己和自己的计划']],
  ['A2', ['passé composé, imparfait, futur simple, conditionnel présent (je voudrais)', 'passé composé, imparfait, futur simple, conditionnel présent (je voudrais)'], ['tell a story, make polite requests', '讲述经历、礼貌地提出请求']],
  ['B1', ['plus-que-parfait, subjonctif présent, gérondif, conditionnel présent (hypotheses)', 'plus-que-parfait, subjonctif présent, gérondif, conditionnel présent（假设）'], ['give opinions and reasons, which speaking and writing ask for', '表达观点和理由，口语和写作都会考']],
  ['B2', ['conditionnel passé, subjonctif passé, futur antérieur, participe présent', 'conditionnel passé, subjonctif passé, futur antérieur, participe présent'], ['add precision and range', '让表达更准确、更丰富']],
  ['B2+', ['passé simple', 'passé simple'], ['recognize it in reading, no need to produce it', '阅读时能认出即可，不需要会用']],
]
const ETRE = 'aller venir revenir devenir arriver partir entrer rentrer sortir monter descendre retourner passer rester tomber naître mourir'.split(' ')
const BOTH = [['monter', 'je suis monté(e)', 'j’ai monté la valise'], ['sortir', 'je suis sorti(e)', 'j’ai sorti le chien'], ['descendre', 'je suis descendu(e)', 'j’ai descendu l’escalier']]
const IRREGULAR: [inf: string, en: string, zh: string, pt: string, present: string, part: string, fut: string, subj: string][] = [
  ['être', 'to be', '是', 'ser / estar', 'suis es est sommes êtes sont', 'été', 'je serai', 'que je sois'],
  ['avoir', 'to have', '有', 'ter', 'ai as a avons avez ont', 'eu', 'j’aurai', 'que j’aie'],
  ['aller', 'to go', '去', 'ir', 'vais vas va allons allez vont', 'allé', 'j’irai', 'que j’aille'],
  ['faire', 'to do / make', '做', 'fazer', 'fais fais fait faisons faites font', 'fait', 'je ferai', 'que je fasse'],
  ['pouvoir', 'can', '能，可以', 'poder', 'peux peux peut pouvons pouvez peuvent', 'pu', 'je pourrai', 'que je puisse'],
  ['vouloir', 'to want', '想要', 'querer', 'veux veux veut voulons voulez veulent', 'voulu', 'je voudrai', 'que je veuille'],
  ['devoir', 'must', '必须，应该', 'dever', 'dois dois doit devons devez doivent', 'dû', 'je devrai', 'que je doive'],
  ['savoir', 'to know', '知道', 'saber', 'sais sais sait savons savez savent', 'su', 'je saurai', 'que je sache'],
  ['venir', 'to come', '来', 'vir', 'viens viens vient venons venez viennent', 'venu', 'je viendrai', 'que je vienne'],
  ['prendre', 'to take', '拿，乘坐', 'pegar', 'prends prends prend prenons prenez prennent', 'pris', 'je prendrai', 'que je prenne'],
]

function Meaning({ en, zh, pt }: { en: string; zh: string; pt: string }) {
  const lang = useLang()
  return <div className="gloss">{lang === 'zh' ? <>中：{zh}</> : <>EN: {en}</>}<br />PT: {pt}</div>
}
function TenseCard({ x }: { x: Tense }) {
  const lang = useLang()
  const zh = lang === 'zh'
  return (
    <article className={'vc-card' + (x.wide ? ' wide' : '')}>
      <div className="vc-h"><h3 className="fr">{x.name}</h3>{x.when && <span>{l(lang, x.when)}</span>}</div>
      <div className={'vc-lv ' + x.tag}><b>{x.level}</b> {l(lang, TAGS[x.tag])}</div>
      <p className="vc-ex fr"><Say text={x.ex} />{x.ex}</p>
      <Meaning en={x.en} zh={x.zh} pt={x.pt} />
      <p><b>{zh ? '用法：' : 'Use: '}</b>{l(lang, x.use)}</p>
      <p><b>{zh ? '构成：' : 'Build: '}</b>{l(lang, x.build)}</p>
      {x.table}
    </article>
  )
}
const Cards = ({ of, pairs }: { of: Tense[]; pairs?: boolean }) => <div className={'vc-grid' + (pairs ? ' pairs' : '')}>{of.map((x) => <TenseCard key={x.name} x={x} />)}</div>

export function VerbChart() {
  const lang = useLang()
  const zh = lang === 'zh'
  const sections: { id: string; color: string; title: L; sub?: L; body: ReactNode }[] = [
    { id: 'plan', color: 'green', title: ['Study order for TCF Canada', 'TCF Canada 学习顺序'], sub: ['Aim for NCLC 7 in all four skills, roughly a solid B2', '目标：四项都达到 NCLC 7，大约相当于扎实的 B2'], body: <>
      <Table head={zh ? ['级别', '学什么', '有什么用'] : ['Level', 'Learn', 'Why it helps']} rows={PLAN.map(([lv, a, b]) => [lv, l(lang, a), l(lang, b)])} />
      <p className="vc-key">{(Object.keys(TAGS) as Tag[]).map((k) => <span key={k} className={'vc-lv ' + k}>● {l(lang, TAGS[k])}</span>)}</p></> },
    { id: 'ind', color: 'blue', title: ['Indicatif', 'Indicatif 直陈式'], sub: ['Facts: what happened, happens or will happen', '事实：已经发生、正在发生或将要发生的事'], body: <>
      <div className="vc-time"><span>{zh ? '← 过去' : '← PAST'}</span><span>{zh ? '现在' : 'PRESENT'}</span><span>{zh ? '将来 →' : 'FUTURE →'}</span></div>
      <Cards of={INDICATIF} /></> },
    { id: 'cond', color: 'green', title: ['Conditionnel', 'Conditionnel 条件式'], sub: ['Hypotheses and politeness: “would”', '假设和礼貌：相当于英语的 “would”'], body: <Cards of={CONDITIONNEL} /> },
    { id: 'subj', color: 'amber', title: ['Subjonctif', 'Subjonctif 虚拟式'], sub: ['Wish, doubt, need: after il faut que, vouloir que', '愿望、怀疑、必要：用在 il faut que、vouloir que 之后'], body: <Cards of={SUBJONCTIF} /> },
    { id: 'imp', color: 'red', title: ['Impératif', 'Impératif 命令式'], sub: ['Commands', '命令'], body: <Cards of={IMPERATIF} /> },
    { id: 'nosubj', color: 'grey', title: ['Forms with no subject', '无人称形式'], sub: ['They do not change for je, tu, il...', '不随 je、tu、il 等主语变化'], body: <Cards of={NO_SUBJECT} pairs /> },
    { id: 'aux', color: 'blue', title: ['Avoir or être?', '用 avoir 还是 être？'], sub: ['A2: learn this together with the passé composé', 'A2：和 passé composé 一起学'], body: <>
      <p>{zh ? <>大多数动词用 <b>avoir</b>。自反动词（je me suis levé）和下面 17 个动词用 <b>être</b>：</> : <>Most verbs take <b>avoir</b>. Reflexive verbs (je me suis levé) and these 17 take <b>être</b>:</>}</p>
      <div className="vc-chips fr">{ETRE.map((v) => <span key={v}><Hear say={v}>{v}</Hear></span>)}</div>
      <Table head={zh ? ['同一动词', 'être：没有直接宾语', 'avoir：有直接宾语'] : ['Same verb', 'être: no direct object', 'avoir: direct object']}
        rows={BOTH} say={BOTH.map((r) => r.slice(1).map((x) => x.replace('(e)', '')))} />
      <p>{zh ? 'passer、rentrer 和 retourner 的用法相同。' : 'Passer, rentrer and retourner work the same way.'}</p></> },
    { id: 'irr', color: 'red', title: ['Main irregular verbs', '主要不规则动词'], sub: ['All core for the TCF. Learn each part at the level shown', '都是 TCF 的核心动词，按标出的级别学习各部分'], body:
      <div className="vc-grid">{IRREGULAR.map(([inf, en, cn, pt, pres, part, fut, subj]) => {
        const f = pres.split(' ')
        return (
          <article key={inf} className="vc-card">
            <div className="vc-h"><h3 className="fr"><Say text={inf} />{inf}</h3><span><Say text={f.map((x, i) => spoken(subject(i, x), x)).join('. ')} />présent: A1</span></div>
            <Meaning en={en} zh={cn} pt={pt} />
            <table><tbody>{[0, 1, 2].map((i) => <tr key={i}><td>{subject(i, f[i])}</td><td><Hear say={spoken(subject(i, f[i]), f[i])}>{f[i]}</Hear></td><td className="gloss">{P[i + 3]}</td><td><Hear say={spoken(P[i + 3], f[i + 3])}>{f[i + 3]}</Hear></td></tr>)}</tbody></table>
            <p>Participe (A2): <Hear say={part}><E>{part}</E></Hear><br />Futur (A2): <Hear say={fut}><E>{fut}</E></Hear><br />Subjonctif (B1): <Hear say={subj}><E>{subj}</E></Hear></p>
          </article>
        )
      })}</div> },
    { id: 'traps', color: 'amber', title: ['Two traps for Portuguese speakers', '葡萄牙语母语者的两个易错点'], body: zh ? <>
      <p><Hear say="j’ai parlé"><b>J’ai parlé</b></Hear> 看起来像 “tenho falado”，但意思是 “falei”。</p>
      <p><b>法语没有将来虚拟式。</b>“Quando eu falar” 是 <Hear say="quand je parlerai"><i>quand je parlerai</i></Hear>，“se eu falar” 是 <Hear say="si je parle"><i>si je parle</i></Hear>。</p></> : <>
      <p><Hear say="j’ai parlé"><b>J’ai parlé</b></Hear> looks like “tenho falado”, but it means “falei”.</p>
      <p><b>French has no future subjunctive.</b> “Quando eu falar” is <Hear say="quand je parlerai"><i>quand je parlerai</i></Hear>, and “se eu falar” is <Hear say="si je parle"><i>si je parle</i></Hear>.</p></> },
  ]
  return (
    <div className="card vc">
      <h1>{zh ? '法语动词：语式和时态' : 'French verbs: moods and tenses'}</h1>
      <p className="gloss">{zh ? '级别仅供参考，不同教材大约会相差一级。' : 'Levels are approximate, because textbooks differ by about one level.'}</p>
      {canSpeak && <p className="vc-hint">{zh ? '🔊 点击任意动词形式即可听发音。点击列标题旁的 🔊 可听整列。' : '🔊 Click any verb form to hear it. Click the 🔊 above a column to hear the whole column.'}</p>}
      <nav className="vc-jump" aria-label={zh ? '跳转' : 'Jump to'}>
        {sections.map((s) => <button key={s.id} onClick={() => document.getElementById('vc-' + s.id)?.scrollIntoView({ behavior: 'smooth' })}>{l(lang, s.title)}</button>)}
      </nav>
      {sections.map((s) => (
        <section key={s.id} id={'vc-' + s.id} className={'vc-sec ' + s.color}>
          <h2>{l(lang, s.title)}</h2>
          {s.sub && <div className="gloss">{l(lang, s.sub)}</div>}
          {s.body}
        </section>
      ))}
    </div>
  )
}
