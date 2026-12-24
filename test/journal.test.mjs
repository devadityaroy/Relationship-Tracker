import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { randomBytes, randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { cycleAt, seasonAt, countdown } from '../src/cycle.ts'
import { archive } from '../server/album.ts'
import { filterEntries, filters } from '../src/filters.ts'
import { journal, schedule } from '../server/journal.ts'

test(
  'Partners share a live tree, with isolated rooms and version-checked edits',
  { timeout: 90000 },
  async (t) => {
    const db = new PGlite()
    const sessions = []
    const server = createServer((req, res) =>
      sessions.push(
        journal(req, res, async () => ({
          query: (sql, args) => db.query(sql, args),
          subscribe: (channel, changed) => db.listen(channel, changed),
          close: async () => {},
        })),
      ),
    )
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    t.after(async () => {
      server.closeAllConnections()
      server.close()
      await Promise.all(sessions)
      await db.close()
    })
    const url = 'http://127.0.0.1:' + server.address().port
    const token = () => ({ Authorization: 'Bearer ' + randomBytes(32).toString('hex') })
    const headers = token()
    const view = async (auth) => {
      const res = await fetch(url, { headers: auth, signal: t.signal })
      assert.equal(res.status, 200)
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
      let buffer = ''
      return async () => {
        while (!buffer.includes('\n')) {
          const { value, done } = await reader.read()
          assert(!done)
          buffer += value
        }
        const boundary = buffer.indexOf('\n')
        const line = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 1)
        return JSON.parse(line)
      }
    }
    const mockPayload = () => randomBytes(64).toString('base64')
    const change = (entry, auth = headers) =>
      fetch(url, { method: 'POST', headers: auth, body: JSON.stringify(entry) }).then(
        (r) => r.status,
      )
    assert.equal((await fetch(url)).status, 401)
    const [a, b] = await Promise.all([view(headers), view(headers)])
    assert.deepEqual(await a(), [])
    assert.deepEqual(await b(), [])
    const first = { id: randomUUID(), version: 0, payload: mockPayload() }
    const second = { id: randomUUID(), version: 0, payload: mockPayload() }
    assert.deepEqual(await Promise.all([change(first), change(second)]), [204, 204])
    await a()
    await b()
    const current = await a()
    assert.equal(current.length, 2)
    assert.deepEqual(current, await b())
    const other = await view(token())
    assert.deepEqual(await other(), [])
    assert.equal(await change(first), 409)
    const edits = await Promise.all([
      change({ ...current[0], payload: mockPayload() }),
      change({ ...current[0], payload: mockPayload() }),
    ])
    assert.deepEqual(edits.sort(), [204, 409])
    const updated = await a()
    assert.equal(updated[0].version, 2)
    assert.equal(await change({ ...current[0], payload: null }), 409)
    assert.equal(await change({ ...updated[0], payload: null }), 204)
    assert.deepEqual(await a(), [current[1]])

    const snapshot = async () => {
      const res = await fetch(url + '?album=1', { headers, signal: t.signal })
      const stream = res.body.pipeThrough(new TextDecoderStream()).getReader()
      const { value } = await stream.read()
      await stream.cancel()
      return JSON.parse(value)
    }
    const { progress, revision } = await snapshot()
    assert.equal(revision, 4)
    const request = { collection: 'shared', id: randomUUID(), version: 0, payload: mockPayload() }
    assert.equal(await change(request), 204)
    const withWant = await snapshot()
    assert.equal(withWant.shared.length, 1)
    assert.equal(withWant.revision, revision)
    assert.equal(withWant.progress.logs, progress.logs)
    assert.equal(withWant.progress.since, progress.since)
    assert.equal(withWant.rows.length, 1)
    assert.equal(await change({ ...request, version: 1, payload: null }), 204)
    assert.equal((await snapshot()).shared.length, 0)

    // A calendar quarter measured from Jan 31 in India ends April 30.
    const tree = randomBytes(32).toString('hex')
    const entryTime = '2025-01-31T00:35:00+05:30'
    const renewal = Date.parse('2025-04-30T00:35:00+05:30')
    const insert = async (count, time) =>
      db.query(
        `INSERT INTO sorries_reflections (tree,id,created,payload)
       SELECT $1,gen_random_uuid(),$2,$3 FROM generate_series(1,$4::int)`,
        [tree, time, mockPayload(), count],
      )
    await insert(11, entryTime)
    await schedule(db, tree)
    const deadlines = async () =>
      (await db.query('SELECT * FROM sorries_renewals WHERE tree=$1 ORDER BY ends', [tree])).rows
    assert.equal((await deadlines()).length, 0)
    await insert(1, entryTime)
    await schedule(db, tree)
    const firstEnd = (await deadlines())[0].ends.getTime()
    assert.equal(firstEnd, renewal)
    await insert(1, '2025-03-05')
    await insert(1, new Date(renewal).toISOString())
    const all = (
      await db.query(
        'SELECT created as date,payload FROM sorries_reflections WHERE tree=$1 ORDER BY created',
        [tree],
      )
    ).rows.map((r) => ({ ...r, date: r.date.toISOString() }))
    const cycle = { previous: 0, renewal }
    assert.equal(cycleAt(all.slice(0, 13), cycle, renewal - 1).active.length, 13)
    assert.deepEqual(cycleAt(all, cycle, renewal).active, [all[13]])
    await schedule(db, tree)
    assert.equal((await deadlines()).length, 1)
    await insert(11, '2025-05-01')
    await schedule(db, tree)
    assert.equal((await deadlines()).length, 2)
    assert.equal(
      (await db.query('SELECT id FROM sorries_reflections WHERE tree=$1', [tree])).rows.length,
      25,
    )
    await archive(db, tree)
    const photos = async () =>
      (
        await db.query(
          'SELECT starts,ends,blooms,photo FROM sorries_photos WHERE tree=$1 ORDER BY ends',
          [tree],
        )
      ).rows
    const before = await photos()
    assert.deepEqual(
      before.map((p) => p.blooms),
      [13, 12],
    )
    assert.equal(before[0].starts.getTime(), Date.parse(entryTime))
    assert.equal(before[0].ends.getTime(), renewal)
    assert.equal(before[1].starts.getTime(), renewal)
    assert.equal(Buffer.from(before[0].photo).toString('ascii', 8, 12), 'WEBP')
    await db.query('DELETE FROM sorries_reflections WHERE tree=$1', [tree])
    await archive(db, tree)
    assert.deepEqual(await photos(), before)
  },
)

test('Seasons switch at midnight in India and countdown includes the final minute', () => {
  const seasons = [
    'Winter',
    'Winter',
    'Pre-monsoon',
    'Pre-monsoon',
    'Pre-monsoon',
    'Monsoon',
    'Monsoon',
    'Monsoon',
    'Monsoon',
    'Post-monsoon',
    'Post-monsoon',
    'Post-monsoon',
  ]
  seasons.forEach((season, i) => assert.equal(seasonAt(Date.UTC(2026, i, 1) - 330 * 60000), season))
  assert.equal(countdown(1), '1m')
  assert.equal(countdown(86400000 + 3600000 + 60000, true), '1d 1h 1m')
})

test('Log filters combine date in India, tags, response fields and resolution', () => {
  const entries = [
    { date: '2026-01-01T18:28:00Z', tags: [], duration: '', reason: 'Listen' },
    {
      date: '2026-01-01T18:31:00Z',
      tags: ['Between us', 'Distance'],
      duration: '1 hour',
      lesson: 'Listen with care',
    },
    {
      date: '2026-01-02T12:00:00Z',
      tags: ['Distance'],
      duration: 'Still working on it',
      cause: 'Distance',
    },
  ]
  const search = (q) => filterEntries(entries, { ...filters(), ...q })
  assert.deepEqual(
    search({
      tags: ['Between us', 'Distance'],
      from: '2026-01-02',
      to: '2026-01-02',
      scope: 'lesson',
      text: 'CARE listen',
      duration: 'Resolved',
    }),
    [entries[1]],
  )
  assert.deepEqual(search({ to: '2026-01-01', tags: ['Untagged'], duration: 'Not recorded' }), [
    entries[0],
  ])
  assert.deepEqual(search({ tags: ['Distance'], sort: 'Oldest first' }), entries.slice(1))
  assert.deepEqual(search({ duration: 'Still working on it' }), [entries[2]])
  assert.deepEqual(search({ duration: '1 hour', text: 'Listen', scope: 'reason' }), [])
})
