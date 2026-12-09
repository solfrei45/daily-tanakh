// Shared rules for combining two copies of a player's daily history.
const DATE = /^\d{4}-\d{2}-\d{2}$/
const MAX_GUESSES = 25

export function cleanDay(d) {
  if (!d || typeof d !== 'object') return null
  const guesses = Array.isArray(d.guesses)
    ? d.guesses.filter(g => typeof g === 'string' && g.length <= 80).slice(0, MAX_GUESSES)
    : []
  const hints = Array.isArray(d.hints)
    ? [...new Set(d.hints.filter(h => Number.isInteger(h) && h >= 0 && h <= 2))]
    : []
  return { guesses, hints, done: d.done === true, won: d.won === true && d.done === true }
}

const used = d => d.guesses.length + 3 * d.hints.length

// A finished game beats an unfinished one; otherwise keep whichever got further.
function better(a, b) {
  if (!a) return b
  if (!b) return a
  if (a.done !== b.done) return a.done ? a : b
  return used(b) > used(a) ? b : a
}

export function mergeDays(a = {}, b = {}) {
  const out = {}
  for (const src of [a, b]) {
    if (!src || typeof src !== 'object') continue
    for (const [date, day] of Object.entries(src)) {
      if (!DATE.test(date)) continue
      const clean = cleanDay(day)
      if (clean) out[date] = better(out[date], clean)
    }
  }
  return out
}
