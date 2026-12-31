import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { journal } from '../server/journal.ts'
import { describeUpdate, parseSubscription, sendPushUpdate } from '../server/push.ts'

test('Web push subscriptions validate, store and remove safely', async (t) => {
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
  const headers = {
    Authorization: 'Bearer ' + randomBytes(32).toString('hex'),
    'Content-Type': 'application/json',
  }
  const key = async () => {
    const res = await fetch(url + '?push=key', { headers, signal: t.signal })
    assert.equal(res.status, 200)
    return (await res.json()).key
  }
  const first = await key()
  assert.match(first, /^[A-Za-z0-9_-]{80,100}$/)
  assert.equal(await key(), first)

  const sub = {
    endpoint: 'https://fcm.googleapis.com/fcm/send/test-endpoint',
    keys: { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) },
    client: '11111111-1111-1111-1111-111111111111',
  }
  const post = (path, body) =>
    fetch(url + path, { method: 'POST', headers, body: JSON.stringify(body), signal: t.signal })
  assert.equal(
    (await post('?push=subscribe', { ...sub, endpoint: 'https://evil.example/x' })).status,
    400,
  )
  assert.equal(
    (await post('?push=subscribe', { ...sub, keys: { p256dh: 'x', auth: 'y' } })).status,
    400,
  )
  assert.equal((await post('?push=subscribe', { ...sub, client: '../bad' })).status, 400)
  assert.equal((await post('?push=subscribe', sub)).status, 204)
  const count = async () =>
    (await db.query('SELECT count(*)::int AS n FROM sorries_push_subscriptions')).rows[0].n
  assert.equal(await count(), 1)
  assert.equal((await post('?push=unsubscribe', { endpoint: sub.endpoint })).status, 204)
  assert.equal(await count(), 0)
  const testRes = await post('?push=test', { client: sub.client })
  assert.equal(testRes.status, 200)
  assert.deepEqual(await testRes.json(), { sent: 0, total: 0 })
})

test('Push subscription parsing and notification wording', () => {
  const base = {
    endpoint: 'https://web.push.apple.com/abc',
    keys: { p256dh: 'A'.repeat(87), auth: 'B'.repeat(22) },
    client: '11111111-1111-1111-1111-111111111111',
  }
  assert.deepEqual(parseSubscription(base), {
    endpoint: base.endpoint,
    client: base.client,
    p256dh: base.keys.p256dh,
    auth: base.keys.auth,
  })
  assert.equal(parseSubscription({ ...base, endpoint: 'http://web.push.apple.com/abc' }), null)
  assert.equal(parseSubscription({ ...base, endpoint: 'https://example.com/push' }), null)
  assert.equal(parseSubscription({ ...base, client: 'short' }), null)
  const updates = [
    [{ collection: 'journal', action: 'added' }, 'The Roys · Journal', 'A new log was added.'],
    [{ collection: 'journal' }, 'The Roys · Journal', 'A log entry was updated.'],
    [{ collection: 'journal', deleting: true }, 'The Roys · Journal', 'A log entry was removed.'],
    [
      { collection: 'shared', kind: 'want', created: true },
      'The Roys · Wants',
      'A new want was added.',
    ],
    [{ collection: 'shared', kind: 'want' }, 'The Roys · Wants', 'A want was updated.'],
    [
      { collection: 'shared', kind: 'want', action: 'replied' },
      'The Roys · Wants',
      'A want got a reply.',
    ],
    [
      { collection: 'shared', kind: 'want', action: 'done' },
      'The Roys · Wants',
      'A want was marked done.',
    ],
    [
      { collection: 'shared', kind: 'want', action: 'reopened' },
      'The Roys · Wants',
      'A want was reopened.',
    ],
    [
      { collection: 'shared', kind: 'want', deleting: true },
      'The Roys · Wants',
      'A want was removed.',
    ],
    [
      { collection: 'shared', kind: 'period', action: 'added' },
      'The Roys · Cycle tracker',
      'A period was logged.',
    ],
    [
      { collection: 'shared', kind: 'period' },
      'The Roys · Cycle tracker',
      'Cycle dates were updated.',
    ],
    [
      { collection: 'shared', kind: 'period', action: 'hidden' },
      'The Roys · Cycle tracker',
      'A cycle was hidden from predictions.',
    ],
    [
      { collection: 'shared', kind: 'period', action: 'shown' },
      'The Roys · Cycle tracker',
      'A cycle was included in predictions again.',
    ],
    [
      { collection: 'shared', kind: 'period', action: 'deleted' },
      'The Roys · Cycle tracker',
      'A period entry was removed.',
    ],
    [{ collection: 'shared' }, 'The Roys', 'Shared dates or requests were updated.'],
  ]
  for (const [meta, title, body] of updates) {
    assert.deepEqual(describeUpdate(meta), { title, body })
  }
  assert.equal(
    describeUpdate({ collection: 'shared', kind: 'food', created: true }).title,
    'The Roys',
  )
})

test('mood receipts and automatic date saves do not trigger extra push messages', async () => {
  assert.equal(
    describeUpdate({ collection: 'shared', kind: 'feeling' }).body,
    'A little moment is waiting at home.',
  )
  const db = {
    query() {
      assert.fail('silent update queried subscriptions')
    },
  }
  assert.equal(await sendPushUpdate(db, 'tree', { collection: 'shared', kind: 'passport' }), 0)
  assert.equal(
    await sendPushUpdate(db, 'tree', { collection: 'shared', kind: 'feeling', action: 'seen' }),
    0,
  )
})
