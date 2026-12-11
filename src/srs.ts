// Simplified SM-2 spaced repetition.
export type Card = { ease: number; interval: number; due: string; reps: number; lapses: number }
export const today = () => new Date().toISOString().slice(0, 10)
const addDays = (d: number) => { const x = new Date(); x.setDate(x.getDate() + d); return x.toISOString().slice(0, 10) }
export const newCard = (): Card => ({ ease: 2.5, interval: 0, due: today(), reps: 0, lapses: 0 })
export function grade(c: Card, q: 0 | 1 | 2 | 3): Card {
  // q: 0 again, 1 hard, 2 good, 3 easy
  let { ease, interval, reps, lapses } = c
  if (q === 0) { reps = 0; lapses++; interval = 0; ease = Math.max(1.3, ease - 0.2) }
  else {
    reps++
    if (reps === 1) interval = q === 3 ? 3 : 1
    else if (reps === 2) interval = q === 1 ? 3 : 6
    else interval = Math.round(interval * (q === 1 ? 1.2 : q === 3 ? ease * 1.3 : ease))
    ease = Math.max(1.3, ease + (q === 1 ? -0.15 : q === 3 ? 0.15 : 0))
  }
  return { ease, interval, reps, lapses, due: addDays(interval) }
}
export const isDue = (c: Card) => c.due <= today()
