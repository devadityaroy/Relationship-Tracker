import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { plantsAfter, readTags, sheetTags } from '../src/days.ts'
import { filters, filterEntries } from '../src/filters.ts'
import { layout, visit } from '../src/pose.ts'
import { createSheet, key } from './sheet-fixture.mjs'

test('The garden starts full, clips each event and replays edits and deletions', () => {
  const good = { mood: 'happy' },
    bad = { mood: 'bad' }
  assert.equal(plantsAfter([]), 16)
  assert.equal(plantsAfter([good, bad]), 11)
  assert.equal(plantsAfter([bad, good]), 12)
  assert.equal(plantsAfter([{}, bad, bad, bad, bad]), 0)
  assert.equal(plantsAfter([bad, bad, bad, bad, good]), 1)
  assert.equal(plantsAfter([good, good]), 16)
  assert.equal(plantsAfter([{}]), 11)
})

test('Each layout has all sixteen plants in distinct reachable positions', () => {
  for (const tall of [true, false]) {
    const scene = layout(tall)
    assert.equal(scene.slots.length, 16)
    assert.deepEqual(
      scene.slots.map((p) => p.plant).sort((a, b) => a - b),
      Array.from({ length: 16 }, (_, i) => i),
    )
    assert.equal(new Set(scene.slots.map((p) => p.x + ',' + p.y)).size, 16)
    for (const slot of scene.slots) {
      const feet = visit(scene, slot)
      assert.ok(feet.x > 80 && feet.x < scene.width - 80)
      assert.ok(feet.y < scene.height && feet.y > scene.scale * 600)
      assert.ok(Math.abs(slot.x - feet.x) <= 136 * scene.scale)
      assert.ok((feet.y - slot.y) / scene.scale < 600)
    }
  }
})

test('Both mood filters combine with IST dates, legacy entries and search', () => {
  const old = { reason: 'We listened', date: '2026-01-01T18:32Z', duration: '', tags: ['Stress'] }
  const happy = { ...old, mood: 'happy', duration: '1 hour', tags: ['Date night'] }
  const entries = [old, happy]
  const query = { ...filters(), from: '2026-01-02', to: '2026-01-02', text: 'listened' }
  assert.deepEqual(filterEntries(entries, { ...query, mood: 'bad' }), [old])
  assert.deepEqual(filterEntries(entries, { ...query, mood: 'happy', tags: ['Date night'] }), [
    happy,
  ])
  assert.deepEqual(filterEntries(entries, { ...query, duration: 'Resolved' }), [])
  assert.deepEqual(filterEntries(entries, { ...query, text: 'happy day' }), [happy])
})

test('Setup targets the requested file and round trips moods in column G', () => {
  const s = createSheet()
  assert.equal(s.post({ action: 'probe' }).file, '1UmZnC9Lr4xcsErcgJSPB-in3Jf2AFCrrCIVDF4Ua7mM')
  assert.ok(s.post({ action: 'connect', key }).ok)
  assert.equal(s.rows[0][6], 'Day type and tags')
  const log = {
    id: randomUUID(),
    time: '1 Jan',
    version: 1,
    fields: ['', '', '', '', '', sheetTags('happy', ['Laughter'])],
  }
  assert.ok(s.sync(1, [log]).ok)
  assert.equal(s.rows[1][6], 'Happy day, Laughter')
  s.rows[1][6] = 'Bad day, Stress'
  const patch = s.sync(1, [log]).incoming[0]
  assert.deepEqual(readTags(patch.fields[5]), { mood: 'bad', tags: ['Stress'] })
  assert.deepEqual(readTags('Trust'), { mood: 'bad', tags: ['Trust'] })
  assert.throws(() => readTags('Happy day, Bad day'))
})
