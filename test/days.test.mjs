import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plantsAfter } from '../src/days.ts'
import { filters, filterEntries } from '../src/filters.ts'
import { layout, visit } from '../src/pose.ts'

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

test('Each layout has sixteen distinct plants in view, above a clear aisle', () => {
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
      // Each pot grows in place rather than requiring a handoff at shelf height.
      assert.equal(feet.y, scene.floor)
      assert.ok(feet.x + 90 * scene.scale < slot.x)
      assert.ok(slot.x + slot.size * 0.5 < scene.width)
      assert.ok(slot.y - slot.size > 0 && slot.y < feet.y)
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

test('Backdated logs sort and filter by selected day while older logs use IST save time', () => {
  const first = { date: '2026-01-01T18:30Z', tags: [] }
  const second = { ...first, logDay: '2025-12-31' }
  const logs = [first, second]
  assert.deepEqual(filterEntries(logs, filters()), [first, second])
  assert.deepEqual(filterEntries(logs, { ...filters(), sort: 'Oldest first' }), [second, first])
  assert.deepEqual(filterEntries(logs, { ...filters(), to: '2026-01-01', text: '31 Dec' }), [
    second,
  ])
  assert.deepEqual(logs, [first, second])
  second.logDay = '2026-01-02'
  assert.deepEqual(filterEntries(logs, { ...filters(), from: '2026-01-02' }), [second, first])
})

test('Neutral logs can be found independently without implying a conflict was resolved', () => {
  const neutral = {
    mood: 'neutral',
    tags: ['Routine'],
    date: '2026-10-10T10:30Z',
    duration: '1 hour',
  }
  assert.equal(plantsAfter([neutral]), 15)
  assert.equal(plantsAfter(Array(17).fill(neutral)), 0)
  assert.equal(plantsAfter([neutral, { mood: 'happy' }]), 16)
  assert.deepEqual(
    filterEntries([neutral], { ...filters(), mood: 'neutral', text: 'routine neutral' }),
    [neutral],
  )
  assert.deepEqual(filterEntries([neutral], { ...filters(), duration: 'Resolved' }), [])
})
