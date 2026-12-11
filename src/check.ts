// Answer normalisation and comparison.
export const norm = (s: any) =>
  String(s ?? '')
    .normalize('NFC')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[«»"“”]/g, '')
    .replace(/ /g, ' ')
    .replace(/^[\s–—-]+/, '')
    .replace(/[\s.!?;:,…]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim()

// Loose: also ignores accents (used to say "almost: check accents").
export const loose = (s: any) => norm(s).normalize('NFD').replace(/[̀-ͯ]/g, '')

export type Verdict = 'right' | 'accents' | 'wrong'
export function compare(given: string, expected: any): Verdict {
  const alts = String(expected ?? '').split(/\s*\/\s*|\s+or\s+|\s+ou\s+/).concat(String(expected ?? ''))
  if (alts.some((a) => norm(a) === norm(given) && norm(a) !== '')) return 'right'
  if (alts.some((a) => loose(a) === loose(given) && loose(a) !== '')) return 'accents'
  return 'wrong'
}

// Count blanks in a prompt ("…", "...", "___").
export const blanks = (p: string) => (String(p).match(/…|\.\.\.|_{2,}/g) || []).length

// Decide how an item's answer maps to inputs.
export function answerSlots(prompt: string, answer: any, acceptAny?: boolean): { slots: number; perSlot: boolean } {
  if (!Array.isArray(answer)) return { slots: 1, perSlot: false }
  const b = blanks(prompt)
  if (!acceptAny && answer.length > 1 && (b === answer.length || b === 0 || b > 1)) return { slots: answer.length, perSlot: true }
  return { slots: 1, perSlot: false }
}

// Inline choices in a prompt: "(êtes – s'appelle)" or "(êtes / s'appelle)".
export function inlineChoices(prompt: string): { parts: string[]; groups: string[][] } | null {
  const re = /\(([^()]+?(?:\s[–\/-]\s)[^()]+?)\)/g
  const parts: string[] = []; const groups: string[][] = []
  let last = 0; let m: RegExpExecArray | null
  while ((m = re.exec(prompt))) {
    parts.push(prompt.slice(last, m.index))
    groups.push(m[1].split(/\s[–\/-]\s/).map((x) => x.trim()))
    last = m.index + m[0].length
  }
  if (!groups.length) return null
  parts.push(prompt.slice(last))
  return { parts, groups }
}
