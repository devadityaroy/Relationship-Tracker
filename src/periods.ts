import { DAY } from './cycle.ts'
type Range = { start: string; end: string; usual?: number }
const day = (iso: string) => Date.parse(iso + 'T00:00:00Z') / DAY
const iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
const valid = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(day(s)) && iso(day(s)) === s

export function periodError(start: string, end: string, today: string, other: Range[]) {
  if (!valid(start) || start > today || start < '1900-01-01')
    return 'Choose a start date up to today.'
  if (end && (!valid(end) || end > today || end < start))
    return 'Choose an end date between the start and today.'
  if (other.some((p) => p.start <= (end || start) && (p.end || p.start) >= start))
    return 'These dates overlap a saved period. Edit that entry instead.'
  return ''
}

// Date-only UTC arithmetic avoids shifting calendar days across time zones.
// The median limits the influence of a missed entry. The spread is descriptive,
// not a confidence interval or a prediction of ovulation.
export function outlook(records: Range[], today: string) {
  const sorted = records
    .filter((p) => valid(p.start) && p.start <= today)
    .sort((a, b) => a.start.localeCompare(b.start))
  const last = sorted.at(-1)
  const starts = [...new Set(sorted.map((p) => day(p.start)))].slice(-7)
  const gaps = starts
    .slice(1)
    .map((v, i) => v - starts[i])
    .sort((a, b) => a - b)
  const n = gaps.length
  const typical = n
    ? (gaps[Math.floor(n / 2)] + gaps[Math.floor((n - 1) / 2)]) / 2
    : [...sorted].reverse().find((p) => p.usual)?.usual
  const elapsed = last ? day(today) - day(last.start) : 0
  const estimates = []
  if (last && typical && typical > 0 && typical < 366) {
    for (let i = Math.max(1, Math.ceil(elapsed / typical)); estimates.length < 6; i++) {
      const center = day(last.start) + Math.round(typical * i)
      if (center < day(today)) continue
      estimates.push({
        date: iso(center),
        early: iso(day(last.start) + (gaps[0] ?? typical) * i),
        late: iso(day(last.start) + (gaps.at(-1) ?? typical) * i),
      })
    }
  }
  return { typical, n, last, elapsed, estimates, missing: !!typical && elapsed > typical }
}
