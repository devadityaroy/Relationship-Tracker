import { ensureProgress, readProgress, recordProgress, progressSchema } from './progress.ts'
import { albumSchema, archive } from './album.ts'
import {
  getVapid,
  pushKeySchema,
  pushSubscriptionSchema,
  sendPushTest,
  sendPushUpdate,
  subscribePush,
  unsubscribePush,
} from './push.ts'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createHash } from 'node:crypto'

export interface Connection {
  query(sql: string, args?: unknown[]): Promise<{ rows: unknown[] }>
  subscribe(channel: string, changed: () => void): Promise<() => Promise<void>>
  close(): Promise<void>
}

const schema = `CREATE TABLE IF NOT EXISTS sorries_reflections (
  tree char(64) NOT NULL, id uuid NOT NULL,
  created timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1, payload text NOT NULL,
  PRIMARY KEY (tree, id)
)`

const sharedSchema = schema.replace('sorries_reflections', 'sorries_shared')

// Snapshot revisions keep increasing even after the last journal entry is deleted.
const revisionSchema = `CREATE TABLE IF NOT EXISTS sorries_revisions (
 tree char(64) PRIMARY KEY, revision integer NOT NULL
)`
const advanceRevision = `, advanced AS (
 INSERT INTO sorries_revisions(tree,revision) SELECT $1,1 FROM changed
 ON CONFLICT (tree) DO UPDATE SET revision=sorries_revisions.revision+1
)`

const historySchema = `CREATE TABLE IF NOT EXISTS sorries_renewals (
  tree char(64) NOT NULL, starts timestamptz NOT NULL, ends timestamptz NOT NULL,
  PRIMARY KEY (tree, starts)
)`

// Legacy tree archives only. New journal entries never schedule a renewal.
// ON CONFLICT also covers two subscribers discovering the same milestone.
export async function schedule(db: Connection, tree: string) {
  await db.query(
    `WITH boundary AS (
    SELECT coalesce(max(ends), 'epoch'::timestamptz) AS starts
    FROM sorries_renewals WHERE tree=$1
  )
  INSERT INTO sorries_renewals (tree, starts, ends)
    SELECT $1, starts, ((created AT TIME ZONE 'Asia/Kolkata') + INTERVAL '3 months') AT TIME ZONE 'Asia/Kolkata'
    FROM sorries_reflections, boundary WHERE tree=$1 AND created >= starts
    ORDER BY created, id OFFSET 11 LIMIT 1
    ON CONFLICT DO NOTHING`,
    [tree],
  )
}

let initialized: Promise<unknown> | undefined

async function readBody(req: IncomingMessage & { body?: unknown }) {
  if (req.body !== undefined) return typeof req.body === 'string' ? JSON.parse(req.body) : req.body
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 65536) throw Error('Too large')
  }
  return JSON.parse(body)
}

// One row per reflection. Changes and notifications commit together.
// Updates from stale editors never overwrite the other partner's changes.
async function mutate(
  db: Connection,
  tree: string,
  channel: string,
  req: IncomingMessage,
  res: ServerResponse,
) {
  await archive(db, tree)
  const change = await readBody(req).catch(() => null)
  const { id, version, payload } = change ?? {}
  const shared = change?.collection === 'shared'
  const deleting = payload === null
  if (
    typeof id !== 'string' ||
    !/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
    !Number.isSafeInteger(version) ||
    version < 0 ||
    version > 2147483646 ||
    (deleting
      ? !version
      : typeof payload !== 'string' ||
        payload.length > 64000 ||
        !/^[A-Za-z0-9+/]{40,}={0,2}$/.test(payload))
  ) {
    res.writeHead(400).end()
    return
  }
  const statement = deleting
    ? 'DELETE FROM sorries_reflections WHERE tree=$1 AND id=$2 AND version=$3'
    : version === 0
      ? 'INSERT INTO sorries_reflections(tree,id,payload) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING'
      : 'UPDATE sorries_reflections SET payload=$3, version=version+1 WHERE tree=$1 AND id=$2 AND version=$4'
  const args = deleting
    ? [tree, id, version]
    : version === 0
      ? [tree, id, payload]
      : [tree, id, payload, version]
  // Requests and period dates sync through the same stream without growing or renewing the tree.
  const query = shared ? statement.replace('sorries_reflections', 'sorries_shared') : statement
  const { rows } = await db.query(
    `WITH changed AS (${query} RETURNING id,created)${!shared && version === 0 ? recordProgress : ''}${shared ? '' : advanceRevision}
    SELECT pg_notify('${channel}', 'changed') FROM changed`,
    args,
  )
  if (!rows.length) {
    res.writeHead(409).end()
    return
  }
  // Notify other subscribed devices before finishing the request so serverless
  // runtimes do not freeze the function before delivery completes. Failure to
  // notify must never undo or fail a save.
  await sendPushUpdate(db, tree, {
    collection: shared ? 'shared' : 'journal',
    kind: change?.kind,
    action: change?.action,
    client: change?.client,
    created: version === 0,
    deleting,
  }).catch(() => {})
  res.writeHead(204).end()
}

async function watch(
  db: Connection,
  tree: string,
  channel: string,
  res: ServerResponse,
  album: boolean,
) {
  // Subscribe before fetching, so a concurrent write cannot fall in the gap.
  let updates = Promise.resolve()
  const send = () => {
    updates = updates
      .then(async () => {
        await archive(db, tree)
        const snapshot = await db.query(
          `SELECT coalesce((SELECT revision FROM sorries_revisions WHERE tree=$1),0) revision,
            coalesce(json_agg(logs ORDER BY created,id),'[]'::json) rows FROM (
              SELECT id, version, payload, created,
              (SELECT max(ends) FROM sorries_renewals WHERE tree=$1) AS renewal,
              (SELECT max(starts) FROM sorries_renewals WHERE tree=$1) AS previous
              FROM sorries_reflections WHERE tree=$1) logs`,
          [tree],
        )
        const { rows, revision } = snapshot.rows[0] as { rows: unknown[]; revision: number }
        const data = album
          ? {
              rows,
              revision,
              shared: (
                await db.query(
                  'SELECT id, version, payload, created FROM sorries_shared WHERE tree=$1 ORDER BY created DESC, id',
                  [tree],
                )
              ).rows,
              progress: await readProgress(db, tree),
              periods: (
                await db.query(
                  `
           SELECT starts,ends,blooms FROM sorries_photos WHERE tree=$1 ORDER BY ends DESC`,
                  [tree],
                )
              ).rows,
            }
          : rows
        if (!res.destroyed && !res.writableEnded) res.write(JSON.stringify(data) + '\n')
      })
      .catch(() => {
        res.destroy()
      })
  }
  const unsubscribe = await db.subscribe(channel, send)
  try {
    if (res.destroyed) return
    res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8' })
    send()
    await new Promise<void>((resolve) => {
      const heartbeat = setInterval(() => res.write('\n'), 12000)
      const timeout = setTimeout(() => res.end(), 45000)
      function done() {
        clearTimeout(timeout)
        clearInterval(heartbeat)
        resolve()
      }
      res.once('close', done)
      res.once('finish', done)
    })
  } finally {
    await unsubscribe()
  }
}

export async function journal(
  req: IncomingMessage,
  res: ServerResponse,
  connect: () => Promise<Connection>,
) {
  res.setHeader('Cache-Control', 'private, no-store, no-transform')
  const token = req.headers.authorization?.match(/^Bearer ([a-f0-9]{64})$/)?.[1]
  if (!token) return void res.writeHead(401).end()
  if (req.method !== 'GET' && req.method !== 'POST') return void res.writeHead(405).end()
  const tree = createHash('sha256').update(token).digest('hex')
  const channel = 'tree_' + tree.slice(0, 48)
  let db
  try {
    db = await connect()
    initialized ??= db
      .query(schema)
      .then(() => db!.query(sharedSchema))
      .then(() => db!.query(revisionSchema))
      .then(() => db!.query(historySchema))
      .then(() => db!.query(albumSchema))
      .then(() => db!.query(progressSchema))
      .then(() => db!.query(pushKeySchema))
      .then(() => db!.query(pushSubscriptionSchema))
      .catch((err) => {
        initialized = undefined
        throw err
      })
    await initialized
    await ensureProgress(db, tree)
    const params = new URL(req.url || '/', 'http://localhost').searchParams
    if (params.has('push')) {
      const action = params.get('push')
      if (req.method === 'GET' && action === 'key') {
        const { publicKey } = await getVapid(db)
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end(
          JSON.stringify({ key: publicKey }),
        )
      } else if (req.method === 'POST' && action === 'subscribe') {
        const body = await readBody(req).catch(() => null)
        res.writeHead((await subscribePush(db, tree, body)) ? 204 : 400).end()
      } else if (req.method === 'POST' && action === 'unsubscribe') {
        const body = await readBody(req).catch(() => null)
        res.writeHead((await unsubscribePush(db, tree, body)) ? 204 : 400).end()
      } else if (req.method === 'POST' && action === 'test') {
        const body = await readBody(req).catch(() => null)
        const result = await sendPushTest(
          db,
          tree,
          (body as { client?: unknown } | null)?.client,
        )
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' }).end(
          JSON.stringify(result),
        )
      } else {
        res.writeHead(400).end()
      }
    } else if (req.method === 'GET' && params.has('photo')) {
      const end = Number(params.get('photo'))
      if (!Number.isSafeInteger(end) || end <= 0 || end > 8640000000000000)
        return void res.writeHead(400).end()
      const result = await db.query(
        `SELECT photo FROM sorries_photos WHERE tree=$1 AND date_trunc('milliseconds',ends)=$2`,
        [tree, new Date(end)],
      )
      const item = result.rows[0] as { photo: Uint8Array } | undefined
      if (!item) return void res.writeHead(404).end()
      res.writeHead(200, { 'Content-Type': 'image/webp' }).end(item.photo)
    } else if (req.method === 'GET') await watch(db, tree, channel, res, params.has('album'))
    else await mutate(db, tree, channel, req, res)
  } catch (err) {
    console.error('Journal unavailable', (err as { code?: string }).code ?? 'connection failed')
    if (!res.headersSent) res.writeHead(503)
    res.end()
  } finally {
    await db?.close()
  }
}
