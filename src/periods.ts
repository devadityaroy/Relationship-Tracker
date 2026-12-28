import { DAY } from './cycle.ts'

type Range = { start: string; end?: string; usual?: number; hidden?: boolean }
export type Forecast = {
  date: string
  early: string
  late: string
  end: string
  ovulation: string
  fertileStart: string
  fertileEnd: string
}
export type Regularity =
  | 'learning'
  | 'regular'
  | 'slightly-variable'
  | 'variable'
  | 'highly-variable'
export type CycleHistoryEntry = {
  start: string
  end: string
  hidden: boolean
  periodDays: number | null
  cycleLength: number | null
  current: boolean
}

export const MIN_CYCLE = 15
export const MAX_CYCLE = 90
export const DEFAULT_CYCLE = 28
export const DEFAULT_PERIOD = 5
// Clue-style learning windows: predictions learn from the last 12 cycles,
// while displayed averages and variation use the last 6.
export const RECENT_PREDICTION = 12
export const RECENT_AVERAGE = 6
export const OVULATION_BEFORE_NEXT = 14
export const FERTILE_DAYS_BEFORE = 5
const MAX_PERIOD_FOR_PREDICTION = 31

const day = (iso: string) => Date.parse(iso + 'T00:00:00Z') / DAY
const iso = (n: number) => new Date(n * DAY).toISOString().slice(0, 10)
const valid = (s: string) =>
  /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(day(s)) && iso(day(s)) === s
const validCycle = (n: unknown): n is number =>
  Number.isInteger(n) && (n as number) >= MIN_CYCLE && (n as number) <= MAX_CYCLE
const round1 = (n: number) => Math.round(n * 10) / 10

export function periodLength(p: { start: string; end?: string }) {
  if (!p.end || !valid(p.start) || !valid(p.end) || p.end < p.start) return null
  return day(p.end) - day(p.start) + 1
}

export function cycleLengthError(value: string | number) {
  const text = String(value ?? '').trim()
  if (!text) return ''
  const n = Number(text)
  if (!Number.isFinite(n) || !Number.isInteger(n)) return 'Enter a whole number of days.'
  if (!validCycle(n))
    return `Usual cycle length is usually 21–35 days (between ${MIN_CYCLE} and ${MAX_CYCLE}). Count from the first day of one period to the first day of the next — not how many days your period lasts.`
  return ''
}

export function periodError(start: string, end: string, today: string, other: Range[]) {
  if (!valid(start) || start > today || start < '1900-01-01')
    return 'Choose a start date up to today.'
  if (end && (!valid(end) || end > today || end < start))
    return 'Choose an end date between the start and today.'
  if (other.some((p) => p.start <= (end || start) && (p.end || p.start) >= start))
    return 'These dates overlap a saved period. Edit that entry instead.'
  return ''
}

export function eachDay(start: string, end: string) {
  if (!valid(start) || !valid(end) || end < start) return []
  const first = day(start)
  const last = day(end)
  if (last - first > 366) return []
  const days: string[] = []
  for (let n = first; n <= last; n++) days.push(iso(n))
  return days
}

function regularityFor(variation: number | null): Regularity {
  if (variation === null) return 'learning'
  if (variation <= 7) return 'regular'
  if (variation <= 10) return 'slightly-variable'
  if (variation <= 14) return 'variable'
  return 'highly-variable'
}

// Date-only UTC arithmetic avoids shifting calendar days across time zones.
// A cycle is counted from the first day of one period to the first day of the
// next. Period duration (start..end) is never used as a cycle length.
//
// Predictions adapt to recent cycles: the last 12 completed cycles are averaged
// with more weight on recent cycles, while the headline average, cycle
// variation and period length use the last 6. Atypical cycles can be hidden so
// one unusual cycle does not distort future predictions.
export function outlook(records: Range[], today: string) {
  const sorted = records
    .filter((p) => valid(p.start) && p.start <= today)
    .sort((a, b) => a.start.localeCompare(b.start))
  const byStart = new Map<string, Range>()
  for (const record of sorted) byStart.set(record.start, record)
  const unique = [...byStart.values()]
  const last = unique.at(-1)

  const history: CycleHistoryEntry[] = unique.map((record, index) => {
    const next = unique[index + 1]
    const rawGap = next ? day(next.start) - day(record.start) : null
    return {
      start: record.start,
      end: record.end ?? '',
      hidden: !!record.hidden,
      periodDays: periodLength(record),
      // Impossible gaps (for example a typo or duplicate start) are ignored so
      // one bad entry cannot turn every future period into a tiny cycle.
      cycleLength: rawGap !== null && validCycle(rawGap) ? rawGap : null,
      current: index === unique.length - 1,
    }
  })

  // Only cycles that start on a non-hidden period and have a plausible length.
  const validCycles = history.filter(
    (entry): entry is CycleHistoryEntry & { cycleLength: number } =>
      !entry.hidden && entry.cycleLength !== null,
  )
  const usedLengths = validCycles
    .slice(-RECENT_PREDICTION)
    .map((entry) => entry.cycleLength)
  const averageLengths = usedLengths.slice(-RECENT_AVERAGE)
  const n = usedLengths.length
  const variation =
    averageLengths.length > 1
      ? Math.max(...averageLengths) - Math.min(...averageLengths)
      : null
  const regularity = regularityFor(variation)

  // Period length prediction uses completed, non-hidden periods from the last 6.
  const periodValues = history
    .filter(
      (entry) =>
        !entry.hidden &&
        entry.periodDays !== null &&
        entry.periodDays >= 1 &&
        entry.periodDays <= MAX_PERIOD_FOR_PREDICTION,
    )
    .slice(-RECENT_AVERAGE)
    .map((entry) => entry.periodDays as number)
  const periodN = periodValues.length
  const periodAverage = periodN
    ? round1(periodValues.reduce((sum, value) => sum + value, 0) / periodN)
    : null
  const periodDays = periodN
    ? Math.max(1, Math.round(periodAverage as number))
    : DEFAULT_PERIOD
  const periodSource: 'recorded' | 'default' = periodN ? 'recorded' : 'default'

  const usual = [...unique]
    .reverse()
    .find((p) => !p.hidden && validCycle(p.usual))?.usual

  let typical: number | null = null
  let average: number | null = null
  let source: 'recorded' | 'usual' | 'default' | null = null
  if (last) {
    if (n) {
      // Linear recency weights: the newest cycle counts n times, the oldest 1.
      const weightSum = (n * (n + 1)) / 2
      const weighted = usedLengths.reduce(
        (sum, value, index) => sum + value * (index + 1),
        0,
      )
      typical = round1(weighted / weightSum)
      average = round1(
        averageLengths.reduce((sum, value) => sum + value, 0) / averageLengths.length,
      )
      source = 'recorded'
    } else if (usual) {
      typical = usual
      source = 'usual'
    } else {
      typical = DEFAULT_CYCLE
      source = 'default'
    }
  }

  const elapsed = last ? day(today) - day(last.start) : 0
  const cycleDay = last ? elapsed + 1 : 0
  const estimates: Forecast[] = []
  let next: (Forecast & { days: number }) | null = null
  let lateDays = 0

  if (last && typical) {
    const base = day(last.start)
    const todayDay = day(today)
    const shortest = n ? Math.min(...usedLengths) : typical
    const longest = n ? Math.max(...usedLengths) : typical
    const stepCenter = (i: number) => Math.round(typical as number * i)
    const forecastAt = (i: number): Forecast => {
      const center = base + stepCenter(i)
      // One cycle out uses the observed shortest and longest bounds. Further
      // cycles widen by the square root of the distance so the range grows
      // with uncertainty instead of becoming implausibly wide many months out.
      const widen = n ? Math.sqrt(i) : 1
      const early =
        base + Math.round(typical * i - (typical - shortest) * widen)
      const late = base + Math.round(typical * i + (longest - typical) * widen)
      const date = iso(center)
      const ovulation = iso(center - OVULATION_BEFORE_NEXT)
      return {
        date,
        early: iso(Math.min(early, center)),
        late: iso(Math.max(late, center)),
        end: iso(center + periodDays - 1),
        ovulation,
        fertileStart: iso(day(ovulation) - FERTILE_DAYS_BEFORE),
        fertileEnd: iso(day(ovulation) + 1),
      }
    }

    const first = forecastAt(1)
    next = { ...first, days: day(first.date) - todayDay }
    lateDays = Math.max(0, todayDay - day(first.date))

    // Future estimates only. If a predicted date has passed, `next` keeps it
    // visible as late instead of silently rolling to the following cycle.
    const elapsedFromBase = todayDay - base
    let i = 1
    if (elapsedFromBase > stepCenter(1)) {
      i = Math.max(1, Math.floor(elapsedFromBase / typical) - 1)
      while (i < 100000 && base + stepCenter(i) < todayDay) i++
    }
    while (estimates.length < 6 && i < 100000) estimates.push(forecastAt(i++))
  }

  return {
    typical,
    average,
    source,
    n,
    variation,
    regularity,
    periodAverage,
    periodDays,
    periodSource,
    periodN,
    last,
    elapsed,
    cycleDay,
    estimates,
    next,
    missing: lateDays > 0,
    lateDays,
    history,
    cycles: validCycles.slice(-RECENT_PREDICTION).map((entry) => ({
      start: entry.start,
      length: entry.cycleLength,
    })),
  }
}
