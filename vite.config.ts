import react from '@vitejs/plugin-react'
import { defineConfig, type PreviewServer, type ViteDevServer } from 'vite'
import { journal } from './server/journal.ts'
import handler from './api/tree.ts'

function api(server: ViteDevServer | PreviewServer) {
  if (process.env.DATABASE_URL_UNPOOLED) {
    server.middlewares.use('/api/tree', handler)
    return
  }
  // A local PostgreSQL engine for the same queries, versions and notifications.
  const open = async () =>
    new (await import('@electric-sql/pglite')).PGlite(
      process.env.SORRIES_TEST === '1' ? undefined : '.sorries',
    )
  let local: ReturnType<typeof open> | undefined
  server.middlewares.use('/api/tree', (req, res) =>
    journal(req, res, async () => {
      const db = await (local ??= open())
      return {
        query: (sql, params) => db.query(sql, params),
        subscribe: (channel, changed) => db.listen(channel, changed),
        close: async () => {},
      }
    }),
  )
}

export default defineConfig({
  plugins: [react(), { name: 'local-journal', configureServer: api, configurePreviewServer: api }],
  server: {
    watch: { ignored: ['**/.sorries/**'] },
    fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.sorries/**'] },
  },
})
