import { Client } from 'pg'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { journal } from '../server/journal.js'

// LISTEN needs a dedicated PostgreSQL session, never a transaction pooler.
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL
  if (!connectionString || new URL(connectionString).hostname.includes('-pooler.')) {
    res.writeHead(503, { 'X-Tree-Setup': 'database' }).end()
    return
  }
  await journal(req, res, async () => {
    const client = new Client({ connectionString, connectionTimeoutMillis: 8000 })
    client.on('error', () => res.destroy())
    await client.connect()
    return {
      query: (sql, params) => client.query(sql, params),
      subscribe: async (channel, changed) => {
        client.on('notification', changed)
        await client.query('LISTEN ' + channel)
        return async () => {
          client.off('notification', changed)
        }
      },
      close: () => client.end(),
    }
  })
}
