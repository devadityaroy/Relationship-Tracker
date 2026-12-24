import test from 'node:test'
import assert from 'node:assert/strict'
import { outlook, periodError } from '../src/periods.ts'

test('Cycle estimates need a known length or two starts, then use recorded intervals', () => {
  const data = [{ start: '2024-02-01', end: '2024-02-05' }]
  assert.equal(outlook(data, '2024-02-23').estimates.length, 0)
  data[0].usual = 28
  assert.equal(outlook(data, '2024-02-23').estimates[0].date, '2024-02-29')
  data.push({ start: '2024-03-02', end: '' }, { start: '2024-04-02', end: '' })
  const stats = outlook([...data].reverse(), '2024-04-03')
  assert.equal(stats.typical, 30.5)
  assert.equal(stats.estimates.length, 6)
  assert.deepEqual(stats.estimates[0], {
    date: '2024-05-03',
    early: '2024-05-02',
    late: '2024-05-03',
  })
  assert.equal(stats.estimates[1].date, '2024-06-02')
  assert.equal(outlook(data, '2024-06-01').missing, true)
  assert.equal(outlook(data, '2024-06-01').estimates[0].date, '2024-06-02')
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
