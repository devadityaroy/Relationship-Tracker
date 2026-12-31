import { generateVAPIDKeys, sendNotification } from 'web-push'
import type { Connection } from './journal.ts'

export const pushKeySchema = `CREATE TABLE IF NOT EXISTS sorries_push_keys (
  id smallint PRIMARY KEY CHECK (id = 1),
  public_key text NOT NULL,
  private_key text NOT NULL,
  created timestamptz NOT NULL DEFAULT now()
)`

export const pushSubscriptionSchema = `CREATE TABLE IF NOT EXISTS sorries_push_subscriptions (
  tree char(64) NOT NULL,
  endpoint text NOT NULL,
  client text NOT NULL,
  p256dh text NOT NULL,
  auth text NOT NULL,
  created timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tree, endpoint)
)`

type Vapid = { publicKey: string; privateKey: string }
type SubRow = { endpoint: string; client: string; p256dh: string; auth: string }

const vercelHost = (process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL || '')
  .replace(/^https?:\/\//, '')
  .replace(/\/$/, '')
const subject =
  process.env.VAPID_SUBJECT || (vercelHost ? `https://${vercelHost}` : 'mailto:admin@theroys.app')
const envKeys: Vapid | null =
  process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
    ? { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY }
    : null

const endpointHost =
  /(?:^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/i

const readClient = (value: unknown) =>
  typeof value === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(value) ? value : undefined

export async function getVapid(db: Connection): Promise<Vapid> {
  if (envKeys) return envKeys
  const read = async () => {
    const { rows } = await db.query(
      'SELECT public_key, private_key FROM sorries_push_keys WHERE id=1',
    )
    const row = rows[0] as { public_key: string; private_key: string } | undefined
    return row ? { publicKey: row.public_key, privateKey: row.private_key } : null
  }
  const existing = await read()
  if (existing) return existing
  const created = generateVAPIDKeys()
  await db.query(
    `INSERT INTO sorries_push_keys (id, public_key, private_key)
     VALUES (1,$1,$2) ON CONFLICT (id) DO NOTHING`,
    [created.publicKey, created.privateKey],
  )
  const stored = await read()
  if (!stored) throw Error('Could not create notification keys.')
  return stored
}

export function parseSubscription(input: unknown) {
  if (!input || typeof input !== 'object') return null
  const { endpoint, keys, client } = input as {
    endpoint?: unknown
    keys?: { p256dh?: unknown; auth?: unknown }
    client?: unknown
  }
  if (typeof endpoint !== 'string' || endpoint.length > 2048) return null
  let url: URL
  try {
    url = new URL(endpoint)
  } catch {
    return null
  }
  if (url.protocol !== 'https:' || !endpointHost.test(url.hostname)) return null
  if (!keys || typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string') return null
  if (!/^[A-Za-z0-9_-]{20,200}={0,2}$/.test(keys.p256dh)) return null
  if (!/^[A-Za-z0-9_-]{8,100}={0,2}$/.test(keys.auth)) return null
  const id = readClient(client)
  if (!id) return null
  return { endpoint, client: id, p256dh: keys.p256dh, auth: keys.auth }
}

export async function subscribePush(db: Connection, tree: string, body: unknown) {
  const sub = parseSubscription(body)
  if (!sub) return false
  await db.query(
    `INSERT INTO sorries_push_subscriptions (tree, endpoint, client, p256dh, auth)
     VALUES ($1,$2,$3,$4,$5)
     ON CONFLICT (tree, endpoint) DO UPDATE SET
       client=EXCLUDED.client, p256dh=EXCLUDED.p256dh, auth=EXCLUDED.auth`,
    [tree, sub.endpoint, sub.client, sub.p256dh, sub.auth],
  )
  return true
}

export async function unsubscribePush(db: Connection, tree: string, body: unknown) {
  if (!body || typeof body !== 'object') return false
  const { endpoint, client } = body as { endpoint?: unknown; client?: unknown }
  const id = readClient(client)
  if (typeof endpoint === 'string' && endpoint.length <= 2048) {
    await db.query('DELETE FROM sorries_push_subscriptions WHERE tree=$1 AND endpoint=$2', [
      tree,
      endpoint,
    ])
    return true
  }
  if (id) {
    await db.query('DELETE FROM sorries_push_subscriptions WHERE tree=$1 AND client=$2', [
      tree,
      id,
    ])
    return true
  }
  return false
}

type PushMeta = {
  collection?: unknown
  kind?: unknown
  action?: unknown
  client?: unknown
  created?: boolean
  deleting?: boolean
}

const actions = ['added', 'updated', 'deleted', 'done', 'reopened', 'replied', 'hidden', 'shown']

export function describeUpdate(meta: PushMeta) {
  const action = meta.deleting
    ? 'deleted'
    : typeof meta.action === 'string' && actions.includes(meta.action)
      ? meta.action
      : meta.created
        ? 'added'
        : 'updated'
  if (meta.collection === 'shared' && meta.kind === 'feeling')
    return { title: 'The Roys', body: 'A little moment is waiting at home.' }
  const kind =
    meta.collection === 'shared'
      ? meta.kind === 'period' || meta.kind === 'want'
        ? meta.kind
        : 'shared'
      : 'log'
  if (kind === 'period') {
    const body =
      action === 'added'
        ? 'A period was logged.'
        : action === 'deleted'
          ? 'A period entry was removed.'
          : action === 'hidden'
            ? 'A cycle was hidden from predictions.'
            : action === 'shown'
              ? 'A cycle was included in predictions again.'
              : 'Cycle dates were updated.'
    return { title: 'The Roys · Cycle tracker', body }
  }
  if (kind === 'want') {
    const body =
      action === 'added'
        ? 'A new want was added.'
        : action === 'deleted'
          ? 'A want was removed.'
          : action === 'done'
            ? 'A want was marked done.'
            : action === 'reopened'
              ? 'A want was reopened.'
              : action === 'replied'
                ? 'A want got a reply.'
                : 'A want was updated.'
    return { title: 'The Roys · Wants', body }
  }
  if (kind === 'shared') {
    return { title: 'The Roys', body: 'Shared dates or requests were updated.' }
  }
  return {
    title: 'The Roys · Journal',
    body:
      action === 'added'
        ? 'A new log was added.'
        : action === 'deleted'
          ? 'A log entry was removed.'
          : 'A log entry was updated.',
  }
}

async function deliver(
  db: Connection,
  tree: string,
  rows: SubRow[],
  payload: { title: string; body: string },
  vapid: Vapid,
) {
  if (!rows.length) return { sent: 0, total: 0 }
  let sent = 0
  await Promise.allSettled(
    rows.map(async (row) => {
      try {
        await sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          JSON.stringify({ ...payload, url: '/' }),
          {
            vapidDetails: { subject, ...vapid },
            TTL: 43200,
            urgency: 'normal',
            timeout: 5000,
          },
        )
        sent++
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode
        if (statusCode === 404 || statusCode === 410) {
          await db
            .query('DELETE FROM sorries_push_subscriptions WHERE tree=$1 AND endpoint=$2', [
              tree,
              row.endpoint,
            ])
            .catch(() => {})
        } else {
          const message = err instanceof Error ? err.message : 'unknown error'
          console.error('Push failed', statusCode ?? 'network error', message.slice(0, 300))
        }
      }
    }),
  )
  return { sent, total: rows.length }
}

export async function sendPushUpdate(db: Connection, tree: string, meta: PushMeta) {
  // Automatic album bookkeeping and read receipts are silent.
  if (
    meta.collection === 'shared' &&
    (meta.kind === 'passport' || (meta.kind === 'feeling' && meta.action === 'seen'))
  )
    return 0
  const { rows } = await db.query(
    'SELECT endpoint, client, p256dh, auth FROM sorries_push_subscriptions WHERE tree=$1',
    [tree],
  )
  if (!rows.length) return 0
  const vapid = await getVapid(db)
  // Every subscribed device is notified for every app change, including the
  // device that made it, so a single-device setup still receives notifications.
  const result = await deliver(db, tree, rows as SubRow[], describeUpdate(meta), vapid)
  return result.sent
}

export async function sendPushTest(db: Connection, tree: string, client: unknown) {
  const id = readClient(client)
  if (!id) return { sent: 0, total: 0 }
  const { rows } = await db.query(
    `SELECT endpoint, client, p256dh, auth FROM sorries_push_subscriptions
     WHERE tree=$1 AND client=$2`,
    [tree, id],
  )
  if (!rows.length) return { sent: 0, total: 0 }
  const vapid = await getVapid(db)
  return deliver(
    db,
    tree,
    rows as SubRow[],
    { title: 'The Roys', body: 'Notifications are working on this phone.' },
    vapid,
  )
}
