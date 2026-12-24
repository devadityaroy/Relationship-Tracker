import { categories } from './filters'
import type { ProgressRecord } from './rewards'
import { useEffect, useState } from 'react'

type Item = { id: string; version: number; date: string }
export type SheetsLink = Item & { type: 'sheets'; deployment: string }
export type PeriodLog = Item & { type: 'period'; start: string; end: string; usual?: number }
export type Want = Item & {
  type: 'want'
  text: string
  author: string
  kind: string
  done: boolean
  reply?: string
  pause?: number
}
export type Reflection = {
  mood?: import('./days').Mood
  id: string
  version: number
  date: string
  reason: string
  cause: string
  duration: string
  repair: string
  lesson: string
  tags: string[]
}
export const blank = (): Reflection => ({
  id: crypto.randomUUID(),
  version: 0,
  date: new Date().toISOString(),
  reason: '',
  cause: '',
  duration: '',
  repair: '',
  lesson: '',
  tags: [],
})
type Row = Pick<Reflection, 'id' | 'version'> & {
  payload: string
  created: string
  renewal: string | null
  previous: string | null
}

const hex = (bytes: Uint8Array) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
const encode = new TextEncoder()
const decode = new TextDecoder()
const storageKey = 'sorries.tree.v1'

function openTree() {
  const invitation = location.hash.slice(1)
  if (invitation && !/^[a-f0-9]{64}$/.test(invitation))
    throw Error('This invite link looks incomplete. Ask your partner to copy it again.')
  if (!crypto.subtle)
    throw Error('Open The Roys over HTTPS or localhost to use your private journal.')
  const key =
    invitation ||
    localStorage.getItem(storageKey) ||
    hex(crypto.getRandomValues(new Uint8Array(32)))
  localStorage.setItem(storageKey, key)
  if (invitation) history.replaceState(null, '', location.pathname)
  window.addEventListener('hashchange', () => location.reload())
  return key
}

let secret = ''
try {
  secret = openTree()
} catch (error) {
  document.getElementById('root')!.textContent = (error as Error).message
  throw error
}
export const inviteUrl = location.origin + location.pathname + '#' + secret
export const deviceKey = 'roys.' + secret.slice(0, 16)
const raw = Uint8Array.from(secret.match(/../g)!, (h) => parseInt(h, 16))
// Separate capability for the sheet. Neither the invite nor the database
// bearer token goes to Google. The installation script embeds only a verifier.
export async function sheetCredentials() {
  const key = hex(
    new Uint8Array(await crypto.subtle.digest('SHA-256', encode.encode('roys/sheet/v1/' + secret))),
  )
  const verifier = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encode.encode(key))))
  return { key, verifier }
}
const aes = crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt'])
const auth = crypto.subtle
  .digest('SHA-256', raw)
  .then((bytes) => ({ Authorization: 'Bearer ' + hex(new Uint8Array(bytes)) }))

// Only the browser receives the invite fragment. The API sees a distinct
// lookup token and an authenticated, encrypted payload for each reflection.
async function encrypt(entry: Reflection | Want | PeriodLog | SheetsLink) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const data = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv, additionalData: encode.encode(entry.id) },
    await aes,
    encode.encode(JSON.stringify(entry)),
  )
  return btoa(String.fromCharCode(...iv, ...new Uint8Array(data)))
}
async function decrypt<T extends Item>({ id, version, payload, created }: Row): Promise<T> {
  const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0))
  const data = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: encode.encode(id) },
    await aes,
    bytes.slice(12),
  )
  return { ...JSON.parse(decode.decode(data)), id, version, date: created }
}
export async function save(entry: Reflection | Want | PeriodLog | SheetsLink, remove = false) {
  const response = await fetch('/api/tree', {
    method: 'POST',
    headers: { ...(await auth), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      collection: 'type' in entry ? 'shared' : 'journal',
      id: entry.id,
      version: entry.version,
      payload: remove ? null : await encrypt(entry),
    }),
    signal: AbortSignal.timeout(15000),
  })
  if (response.status === 409)
    throw Error('This entry has changed. Reopen it to see the latest version.')
  if (response.status !== 204) throw Error('Couldn’t save. Check your connection and try again.')
}

export type Period = { starts: string; ends: string; blooms: number }
export async function getPhoto(end: number, signal: AbortSignal) {
  const response = await fetch('/api/tree?photo=' + end, { headers: await auth, signal })
  if (!response.ok) throw Error('Could not load the saved photograph.')
  return response.blob()
}
export function useTree() {
  const [revision, setRevision] = useState(-1)
  const [shared, setShared] = useState<(Want | PeriodLog | SheetsLink)[]>([])
  const [entries, setEntries] = useState<Reflection[]>([])
  const [progress, setProgress] = useState<ProgressRecord | null>(null)
  const [periods, setPeriods] = useState<Period[]>([])
  const [cycle, setCycle] = useState({ previous: 0, renewal: 0 })
  const [issue, setIssue] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    let timer: number
    const stream = async () => {
      let retry = 300
      try {
        const res = await fetch('/api/tree?album=1', {
          headers: await auth,
          signal,
          cache: 'no-store',
        })
        if (res.headers.get('X-Tree-Setup')) {
          setIssue('Connect a direct PostgreSQL database to enable saving and sharing.')
          return
        }
        if (!res.ok || !res.body || !res.headers.get('Content-Type')?.includes('ndjson'))
          throw Error()
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        let pending = ''
        for (;;) {
          const { value, done } = await reader.read()
          if (done) break
          pending += value
          const lines = pending.split('\n')
          pending = lines.pop()!
          for (const line of lines) {
            if (!line) continue
            const {
              rows,
              shared = [],
              revision = -1,
              periods: album,
              progress: stats,
            }: {
              rows: Row[]
              revision?: number
              shared?: Row[]
              periods: Period[]
              progress: ProgressRecord
            } = JSON.parse(line)
            const [next, requests] = await Promise.all([
              Promise.all(rows.map(decrypt<Reflection>)),
              Promise.all(shared.map(decrypt<Want | PeriodLog | SheetsLink>)),
            ])
            if (signal.aborted) return
            setProgress({ ...stats, received: Date.now() })
            // Older records keep their original text. Only offer current journal categories in the UI.
            setEntries(
              next.map((item) => ({
                ...item,
                tags: item.tags.filter((tag) => categories.includes(tag)),
              })),
            )
            setRevision(revision)
            setShared(requests)
            setPeriods(album)
            setCycle({
              previous:
                Date.parse(rows[0]?.previous || '') || Date.parse(album[0]?.ends || '') || 0,
              renewal: Date.parse(rows[0]?.renewal || '') || 0,
            })
            setIssue('')
          }
        }
      } catch {
        if (signal.aborted) return
        retry = 3500
        setIssue('Sync interrupted. Reconnecting…')
      }
      if (!signal.aborted) timer = window.setTimeout(stream, retry)
    }
    void stream()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [])
  return {
    entries,
    issue,
    cycle,
    periods,
    progress,
    revision,
    sheets: shared.find((s) => s.type === 'sheets'),
    wants: shared.filter((s) => s.type === 'want'),
    menstrual: shared.filter((s) => s.type === 'period'),
  }
}
