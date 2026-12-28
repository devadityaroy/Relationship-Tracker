import test from 'node:test'
import assert from 'node:assert/strict'
import {
  cycleLengthError,
  eachDay,
  outlook,
  periodError,
  periodLength,
} from '../src/periods.ts'

const addDays = (iso, days) =>
  new Date(Date.parse(iso + 'T00:00:00Z') + days * 86400000).toISOString().slice(0, 10)

const fromGaps = (gaps, start = '2025-01-01') => {
  const starts = [start]
  let current = start
  for (const gap of gaps) {
    current = addDays(current, gap)
    starts.push(current)
  }
  return starts.map((start) => ({ start, end: '' }))
}

test('Defaults to 28 days until a valid usual length or recorded cycle exists', () => {
  const data = [{ start: '2024-02-01', end: '2024-02-05' }]
  const initial = outlook(data, '2024-02-23')
  assert.equal(initial.source, 'default')
  assert.equal(initial.typical, 28)
  assert.equal(initial.average, null)
  assert.equal(initial.n, 0)
  assert.equal(initial.periodSource, 'recorded')
  assert.equal(initial.periodDays, 5)
  assert.equal(initial.periodAverage, 5)
  assert.equal(initial.variation, null)
  assert.equal(initial.regularity, 'learning')
  assert.equal(initial.estimates.length, 6)
  assert.equal(initial.estimates[0].date, '2024-02-29')
  assert.deepEqual(initial.next, {
    date: '2024-02-29',
    early: '2024-02-29',
    late: '2024-02-29',
    end: '2024-03-04',
    ovulation: '2024-02-15',
    fertileStart: '2024-02-10',
    fertileEnd: '2024-02-16',
    days: 6,
  })

  // An old/invalid value such as a 5-day period duration must never become a 5-day cycle.
  assert.equal(outlook([{ ...data[0], usual: 5 }], '2024-02-23').source, 'default')
  const usual = outlook([{ ...data[0], usual: 30 }], '2024-02-23')
  assert.equal(usual.source, 'usual')
  assert.equal(usual.typical, 30)
  assert.equal(usual.next.date, '2024-03-02')
})

test('Adapts to recent cycles with recency weighting and keeps the last 12 cycles', () => {
  // Gaps: 30, 30, 26, 26, 26. Recent 26-day cycles pull the prediction down.
  const starts = ['2025-11-01', '2025-12-01', '2025-12-31', '2026-01-26', '2026-02-21', '2026-03-19']
  const stats = outlook(starts.map((start) => ({ start, end: '' })), '2026-03-20')
  assert.equal(stats.source, 'recorded')
  assert.equal(stats.n, 5)
  assert.equal(stats.typical, 26.8) // weighted: 402 / 15
  assert.equal(stats.average, 27.6) // simple average of recent cycles
  assert.equal(stats.variation, 4)
  assert.equal(stats.regularity, 'regular')
  assert.equal(stats.next.date, '2026-04-15')
  assert.equal(stats.next.early, '2026-04-14')
  assert.equal(stats.next.late, '2026-04-18')
  assert.equal(stats.next.end, '2026-04-19')
  assert.equal(stats.next.ovulation, '2026-04-01')
  assert.equal(stats.estimates[0].date, '2026-04-15')
  assert.deepEqual(
    stats.estimates.slice(0, 3).map((p) => p.date),
    ['2026-04-15', '2026-05-12', '2026-06-07'],
  )

  // Trend: older 32-day cycles, newer 27-day cycles. Weighted prediction is
  // closer to the recent trend than the plain average.
  const trend = outlook(fromGaps([32, 32, 30, 28, 27]), '2025-07-20')
  assert.equal(trend.typical, 28.9)
  assert.equal(trend.average, 29.8)
  assert.equal(trend.variation, 5)

  // Only the latest 12 cycles affect predictions.
  const long = outlook(
    fromGaps([...Array(2).fill(40), ...Array(12).fill(28)]),
    addDays('2025-01-01', 40 + 40 + 12 * 28),
  )
  assert.equal(long.n, 12)
  assert.equal(long.typical, 28)
  assert.equal(long.variation, 0)
  assert.equal(long.regularity, 'regular')
})

test('Hidden atypical cycles stay in history but are excluded from predictions', () => {
  const starts = ['2025-11-01', '2025-12-01', '2025-12-31', '2026-01-26', '2026-02-21', '2026-03-19']
  const records = starts.map((start) => ({ start, end: '' }))
  records[1].hidden = true // hides the second 30-day cycle (Dec 1 -> Dec 31)
  const stats = outlook(records, '2026-03-20')
  assert.equal(stats.n, 4)
  assert.equal(stats.typical, 26.4)
  assert.equal(stats.average, 27)
  assert.equal(stats.variation, 4)
  const hiddenEntry = stats.history.find((entry) => entry.start === '2025-12-01')
  assert.equal(hiddenEntry.hidden, true)
  assert.equal(hiddenEntry.cycleLength, 30)
  assert.equal(stats.cycles.some((entry) => entry.start === '2025-12-01'), false)
})

test('Predicts period length from recent completed periods and ignores open or hidden ones', () => {
  const records = [
    { start: '2025-11-01', end: '2025-11-08' }, // 8 days
    { start: '2025-11-29', end: '2025-12-02' }, // 4 days
    { start: '2025-12-27', end: '2025-12-30' }, // 4 days
    { start: '2026-01-24', end: '' }, // ongoing, not counted
  ]
  const stats = outlook(records, '2026-01-25')
  assert.equal(stats.periodN, 3)
  assert.equal(stats.periodAverage, 5.3)
  assert.equal(stats.periodDays, 5)
  assert.equal(stats.periodSource, 'recorded')
  assert.equal(stats.n, 3)
  assert.equal(stats.typical, 28)

  records[0].hidden = true
  const hidden = outlook(records, '2026-01-25')
  assert.equal(hidden.periodN, 2)
  assert.equal(hidden.periodAverage, 4)
  assert.equal(hidden.periodDays, 4)
  assert.equal(hidden.n, 2)
  assert.equal(hidden.typical, 28)

  const noEnd = outlook([{ start: '2024-02-01', end: '' }], '2024-02-05')
  assert.equal(noEnd.periodSource, 'default')
  assert.equal(noEnd.periodDays, 5)
  assert.equal(noEnd.periodAverage, null)
})

test('A 25 Dec period with a bad 5-day usual value uses 28 days and stays on Day 3', () => {
  const stats = outlook([{ start: '2026-12-25', end: '2026-12-29', usual: 5 }], '2026-12-27')
  assert.equal(stats.typical, 28)
  assert.equal(stats.source, 'default')
  assert.equal(stats.cycleDay, 3)
  assert.equal(stats.next.date, '2027-01-22')
  assert.equal(stats.next.end, '2027-01-26')
  assert.equal(stats.next.days, 26)
  assert.equal(stats.next.ovulation, '2027-01-08')
  assert.equal(stats.next.fertileStart, '2027-01-03')
  assert.equal(stats.next.fertileEnd, '2027-01-09')
  assert.deepEqual(
    stats.estimates.map((p) => p.date),
    ['2027-01-22', '2027-02-19', '2027-03-19', '2027-04-16', '2027-05-14', '2027-06-11'],
  )
  assert.deepEqual(eachDay('2027-01-22', '2027-01-26'), [
    '2027-01-22',
    '2027-01-23',
    '2027-01-24',
    '2027-01-25',
    '2027-01-26',
  ])
})

test('Impossible gaps are ignored and a due date is not skipped or marked late', () => {
  const corrected = outlook(
    [
      { start: '2026-01-01', end: '' },
      { start: '2026-01-06', end: '' },
      { start: '2026-02-01', end: '' },
    ],
    '2026-02-02',
  )
  assert.equal(corrected.typical, 26)
  assert.equal(corrected.source, 'recorded')
  assert.equal(corrected.n, 1)
  assert.equal(corrected.history.find((entry) => entry.start === '2026-01-01').cycleLength, null)

  const late = outlook([{ start: '2026-01-01', end: '', usual: 28 }], '2026-02-02')
  assert.equal(late.next.date, '2026-01-29')
  assert.equal(late.next.days, -4)
  assert.equal(late.missing, true)
  assert.equal(late.lateDays, 4)
  assert.equal(late.estimates[0].date, '2026-02-26')

  const due = outlook(
    [
      { start: '2024-02-01', end: '' },
      { start: '2024-03-02', end: '' },
      { start: '2024-04-01', end: '' },
    ],
    '2024-05-01',
  )
  assert.equal(due.typical, 30)
  assert.equal(due.next.date, '2024-05-01')
  assert.equal(due.next.days, 0)
  assert.equal(due.missing, false)
  assert.equal(due.estimates[0].date, '2024-05-01')
})

test('Cycle length and period duration validation are separate', () => {
  assert.equal(cycleLengthError(''), '')
  assert.equal(cycleLengthError('28'), '')
  assert.equal(cycleLengthError('21'), '')
  assert.equal(cycleLengthError('90'), '')
  assert.ok(cycleLengthError('5'))
  assert.ok(cycleLengthError('0'))
  assert.ok(cycleLengthError('120'))
  assert.ok(cycleLengthError('28.5'))
  assert.equal(periodLength({ start: '2026-12-25', end: '2026-12-29' }), 5)
  assert.equal(periodLength({ start: '2026-12-25', end: '2026-12-25' }), 1)
  assert.equal(periodLength({ start: '2026-12-25', end: '' }), null)
})

test('Overlapping, malformed and future periods are rejected', () => {
  const check = (s, e) =>
    periodError(s, e, '2026-01-31', [{ start: '2026-01-03', end: '2026-01-07' }])
  assert.ok(check('2026-01-03', ''))
  assert.ok(check('2026-01-01', '2026-01-04'))
  assert.ok(check('2026-01-10', '2026-01-09'))
  assert.ok(check('2026-02-01', ''))
  assert.ok(check('2025-02-29', ''))
  assert.equal(check('2026-01-31', ''), '')
})
