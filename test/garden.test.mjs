import test from 'node:test'
import assert from 'node:assert/strict'
import { PGlite } from '@electric-sql/pglite'
import { milestones, anniversary } from '../src/rewards.ts'
import { chase, terrain, visit } from '../src/chase.ts'
import { ensureProgress, progressSchema, readProgress, recordProgress } from '../server/progress.ts'
import { canopyMask, remainingBlooms, maskWidth, maskHeight } from '../src/branches.ts'

test('A quiet season uses three calendar months in journal time, including month ends', () => {
  const since = '2025-01-31T00:35:00+05:30'
  const start = Date.parse(since)
  const end = Date.parse('2025-04-30T00:35:00+05:30')
  assert.equal(anniversary(start, 3), end)
  assert.equal(
    anniversary(Date.parse('2024-01-31T00:00:00+05:30'), 1),
    Date.parse('2024-02-29T00:00:00+05:30'),
  )
  const stats = { since, logs: 0, quiet: 0, sampled: since, received: start }
  assert.equal(milestones(stats, end - 1).at(-1).unlocked, false)
  assert.equal(milestones(stats, end).at(-1).unlocked, true)
  assert.equal(
    milestones({ ...stats, quiet: 3, logs: 12 }, start).every((x) => x.unlocked),
    true,
  )
})
test('New and existing trees keep shared progress across idle periods, logs and deletion', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  await db.exec(
    progressSchema + '; CREATE TABLE sorries_reflections(tree char(64),created timestamptz);',
  )
  await ensureProgress(db, 'empty')
  const first = await readProgress(db, 'empty')
  assert.equal(first.logs, 0)
  assert.equal(first.quiet, 0)
  await db.exec(
    "INSERT INTO sorries_reflections VALUES ('past','2025-01-31 00:35+05:30'),('past','2025-04-30 00:35+05:30')",
  )
  await ensureProgress(db, 'past')
  const past = await readProgress(db, 'past')
  assert.equal(past.logs, 2)
  assert.equal(past.quiet, 3)
  await db.exec("UPDATE sorries_progress SET since=now()-interval '4 months' WHERE tree='empty'")
  await db.query(
    'WITH changed AS (INSERT INTO sorries_reflections VALUES ($1,now()) RETURNING created)' +
      recordProgress +
      ' SELECT 1',
    ['empty'],
  )
  await db.exec('DELETE FROM sorries_reflections')
  await ensureProgress(db, 'empty')
  const saved = await readProgress(db, 'empty')
  assert.equal(saved.logs, 1)
  assert.equal(saved.quiet, 3)
  assert.ok(saved.since >= first.since)
})
test('Each log sheds one twelfth of the flower cover and leaves all other sections intact', async () => {
  const { default: sharp } = await import('sharp')
  const image = await sharp('public/dogwood.webp').resize(maskWidth, maskHeight).raw().toBuffer()
  const weight = (mask) =>
    mask.reduce((sum, a, i) => sum + a * image[i * 4 + 3] * Math.max(0, image[i * 4 + 1] - 90), 0)
  let prev = canopyMask(0)
  const full = weight(prev)
  for (let i = 1; i <= 12; i++) {
    const mask = canopyMask(i)
    assert.ok(mask.every((a, j) => a <= prev[j]))
    const delta = (weight(prev) - weight(mask)) / full
    assert.ok(delta > 0.075 && delta < 0.092, 'lost ' + delta + ' at log ' + i)
    assert.equal(remainingBlooms(i), 12 - i)
    prev = mask
  }
  assert.ok(prev.every((a) => a === 0))
  assert.equal(remainingBlooms(13), 0)
})
test('Rabbit paths clear the daisies, change elevation, loop behind the tree and return together', () => {
  for (const id of [0, 1]) {
    const points = Array.from({ length: 2100 }, (_, f) =>
      terrain(chase(f / 60, id, 0.588, 0.032), false),
    )
    assert.ok(points.some((p) => p.x < 0))
    assert.ok(points.some((p) => p.x > 1))
    assert.ok(points.some((p) => p.behind && Math.abs(p.x - 0.49) < 0.01))
    assert.ok(points.some((p) => p.x < 0.2 && p.y < 0.72))
    for (const p of points.filter((p) => Math.abs(p.x - 0.213) < 0.004)) assert.ok(p.y < 0.73)
    const trip = visit([points[7], points[1]], 0.372, 0.032)
    assert.ok(Math.abs(trip.sample(trip.duration / 2, id).x - 0.372) < 0.021)
    assert.ok(Math.abs(trip.sample(trip.duration, id).x - points[0].x) < 0.001)
  }
})

test('Detours are continuous at phone and desktop sizes and the rabbits meet at a common height', () => {
  for (const edge of [0.24, 0.588])
    for (const snow of [false, true]) {
      const poses = [0, 1].map((id) => chase(11, id, edge, 0.032))
      const trip = visit(poses, 0.291, 0.032)
      const settled = poses.map((_, i) => terrain(trip.sample(trip.duration * 0.5, i), snow))
      assert.equal(settled[0].y, settled[1].y)
      for (const id of [0, 1]) {
        let last = terrain(chase(0, id, edge, 0.032), snow)
        for (let i = 1; i < 60 * 35; i++) {
          const p = terrain(chase(i / 60, id, edge, 0.032), snow)
          if (Math.abs(p.x - 0.5) < edge - 0.05) assert.ok(Math.abs(p.y - last.y) < 0.011)
          last = p
        }
      }
    }
})
