// English mode: the digitized book mixes Chinese into tables, prompts and headers.
// This makes a copy of a book's content with every Chinese fragment removed or replaced
// by an English translation (book.enOverrides maps whole Chinese strings to English).
const CJK = /[一-鿿]/

function strip(s: string): string {
  const m = s.match(/^([\s\S]*[一-鿿][\s\S]*?)\s*\(([^()一-鿿]+)\)\s*$/)
  if (m && /[A-Za-z]{2}/.test(m[2])) return m[2].trim()
  return s
    .replace(/[（(][^()（）]*[一-鿿][^()（）]*[)）]/g, '')
    .replace(/[一-鿿　-〿＀-￯“”…]+/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/^[\s,;:，]+|[\s,;:，]+$/g, '')
}

export function englishContent(book: any): any {
  const over: Record<string, string> = book?.enOverrides || {}
  const fix = (s: string) => (CJK.test(s) ? over[s] ?? strip(s) : s)
  const walk = (o: any): any => {
    if (typeof o === 'string') return fix(o)
    if (Array.isArray(o)) return o.map(walk)
    if (!o || typeof o !== 'object') return o
    const out: any = {}
    for (const [k, v] of Object.entries(o)) {
      if (k === 'zh') { out.zh = v; continue }
      if (k.endsWith('Zh') || k === 'enOverrides') continue
      out[k] = walk(v)
    }
    if (typeof o.zh === 'string' && !o.en) out.en = o.fr || (over[o.zh] ?? strip(o.zh)) || o.zh
    return out
  }
  return walk(book)
}
