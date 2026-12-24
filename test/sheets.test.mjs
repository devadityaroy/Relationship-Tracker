import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createSheet, key } from './sheet-fixture.mjs'

const fight = () => ({
  id: randomUUID(),
  time: '1 Jan',
  version: 1,
  fields: ['=literal', '', '', '', '', 'Stress'],
})
test('Only the intended tree, restricted file and original managed tab can sync', () => {
  const sheet = createSheet()
  assert.ok(sheet.post({ action: 'probe' }).verifier)
  assert.match(sheet.post({ action: 'connect', key: 'wrong' }).error, /Wrong tree/)
  sheet.access = 'link'
  assert.match(sheet.post({ action: 'connect', key }).error, /Restricted/)
  assert.equal(sheet.tab, null)
  sheet.access = 'restricted'
  assert.ok(sheet.post({ action: 'connect', key }).ok)
  sheet.formula = '=1'
  assert.match(sheet.sync(0, []).error, /plain text/)
  sheet.formula = ''
  sheet.id++
  assert.match(sheet.sync(0, []).error, /Restore/)
})
test('Export, edits, conflicts, offline replay and app deletes converge', () => {
  const { sync, rows, post } = createSheet()
  post({ action: 'connect', key })
  const log = fight()
  assert.ok(sync(1, [log]).ok)
  assert.ok(sync(1, [log]).ok)
  assert.deepEqual(rows[1], [log.time, ...log.fields, log.id])
  assert.equal(rows.length, 2)
  log.fields[0] = 'updated'
  log.version++
  assert.ok(sync(2, [log]).ok)
  assert.equal(rows[1][1], 'updated')
  assert.match(sync(1, []).error, /latest/)
  rows[1][2] = 'edited on sheet'
  const { incoming } = sync(2, [log])
  assert.equal(incoming[0].version, 2)
  assert.equal(incoming[0].fields[1], 'edited on sheet')
  log.fields = incoming[0].fields
  log.version++
  assert.deepEqual(sync(3, [log]).review, [])
  rows[1][1] = 'simultaneous'
  log.version++
  log.fields[0] = 'chosen'
  const { review } = sync(4, [log])
  assert.equal(review.length, 1)
  rows[1][1] = 'changed after review'
  assert.equal(sync(4, [log], review).review.length, 1)
  assert.ok(sync(4, [log], sync(4, [log]).review).ok)
  assert.equal(rows[1][1], 'chosen')
  rows.splice(1, 1)
  const deleted = sync(4, [log]).review
  assert.equal(deleted[0].fields, null)
  assert.ok(sync(4, [log], deleted).ok)
  assert.equal(rows[1][1], 'chosen')
  assert.ok(sync(5, []).ok)
  assert.equal(rows.length, 1)
  assert.deepEqual(sync(5, []).incoming, [])
})
test('New sheet rows keep stable IDs and normalized tags, reviewed removal stays deleted', () => {
  const { sync, rows, post } = createSheet()
  post({ action: 'connect', key })
  rows.push(['', 'new', '', '', '', '', 'Stress,Trust', ''])
  const { incoming } = sync(0, [])
  assert.equal(incoming[0].version, 0)
  assert.equal(incoming[0].fields[5], 'Stress, Trust')
  assert.deepEqual(sync(0, []).incoming, incoming)
  const log = { ...incoming[0], time: '9 Feb', version: 1 }
  assert.deepEqual(sync(1, [log]).review, [])
  assert.equal(rows[1][0], log.time)
  rows.push([...rows[1]])
  assert.match(sync(1, [log]).error, /ID/)
  rows.splice(1)
  assert.equal(sync(1, [log]).review.length, 1)
  assert.ok(sync(2, []).ok)
  assert.deepEqual(sync(2, []).review, [])
  assert.equal(rows.length, 1)
})
