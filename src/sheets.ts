import { useEffect, useRef, useState } from 'react'
import { save, sheetCredentials, type SheetsLink, type Reflection } from './store'
import { readTags, sheetTags } from './days'

export const sheetId = '1UmZnC9Lr4xcsErcgJSPB-in3Jf2AFCrrCIVDF4Ua7mM'
export const sheetUrl = 'https://docs.google.com/spreadsheets/d/' + sheetId + '/edit'
const endpoint = /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]{20,}\/exec$/
const linkId = 'bcd8a521-5f52-4ed9-8888-519ad3f3b180'
type Patch = { id: string; version: number; fields: string[] | null; hash: string }
type Reply = {
  ok?: boolean
  file?: string
  verifier?: string
  error?: string
  incoming?: Patch[]
  review?: Patch[]
}
const credentials = sheetCredentials()
const verified = new Set<string>()
async function send(url: string, body: object): Promise<Reply> {
  if (url.includes('/macros/library/'))
    throw Error(
      'This is the Library URL. Scroll up in Manage deployments to Web app → URL and copy the link ending in /exec.',
    )
  if (!endpoint.test(url)) throw Error('Paste the deployed Google Apps Script URL ending in /exec.')
  let response
  try {
    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(30000),
    })
    if (!res.ok) throw Error()
    response = (await res.json()) as Reply
  } catch {
    throw Error(
      'Google didn’t return a sync response. Your journal is still saved. In the Apps Script editor, run doPost once and review any permission prompts. Check the deployment uses Me and Anyone, then retry with the Web app URL ending in /exec.',
    )
  }
  if (response.error) throw Error(response.error)
  return response
}
async function request(url: string, body: object) {
  const { key, verifier } = await credentials
  // Verify the installation before sending the sheet-specific key or any logs.
  if (!verified.has(url)) {
    const probe = await send(url, { action: 'probe' })
    if (probe.file !== sheetId)
      throw Error(
        'This deployment points to a different spreadsheet. Copy the setup script here and deploy it in a new Apps Script project for the linked spreadsheet.',
      )
    if (probe.verifier !== verifier)
      throw Error(
        'This deployment belongs to another private journal. Localhost, different ports and the hosted site can each have separate journals. Copy the script from the journal you want to sync and deploy it for that journal.',
      )
    verified.add(url)
  }
  const reply = await send(url, { ...body, key })
  if (!reply.ok) throw Error('Unexpected Sheets response.')
  return reply
}
export async function connectSheet(url: string, version = 0) {
  const deployment = url.trim()
  await request(deployment, { action: 'connect' })
  await save({ type: 'sheets', deployment, id: linkId, date: new Date().toISOString(), version })
}
export async function setupCode() {
  const { verifier } = await credentials
  const script = await import('../integration/Code.gs?raw')
  return script.default.replace('__TREE_VERIFIER__', verifier)
}
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})
function exportLog(item: Reflection) {
  return {
    id: item.id,
    version: item.version,
    time: time.format(new Date(item.date)),
    fields: [
      item.reason,
      item.cause,
      item.duration,
      item.repair,
      item.lesson,
      sheetTags(item.mood, item.tags),
    ],
  }
}
function importChange(p: Patch, entries: Reflection[], allowDelete: boolean) {
  const prior = entries.find((row) => row.id === p.id)
  if ((prior?.version ?? 0) !== p.version)
    throw Error('The log changed during sync. Refresh and try again.')
  if (p.fields === null) {
    if (!allowDelete || !prior) throw Error('Review this deletion in Sheets settings.')
    return save(prior, true)
  }
  if (p.fields.length !== 6 || p.fields.some((f) => typeof f !== 'string' || f.length > 1600))
    throw Error('Check the lengths of your sheet fields.')
  const [reason, cause, duration, repair, lesson, labels] = p.fields
  const { mood, tags } = readTags(labels, prior?.mood)
  return save({
    id: p.id,
    mood,
    version: p.version,
    date: prior?.date || new Date().toISOString(),
    reason,
    cause,
    duration,
    repair,
    lesson,
    tags,
  })
}
export function useSheetSync(
  saved: SheetsLink | undefined,
  entries: Reflection[],
  revision: number,
  online: boolean,
) {
  const link = saved?.deployment ? saved : undefined
  const [status, setStatus] = useState('')
  const [review, setReview] = useState<Patch[]>([])
  const [busy, setBusy] = useState(false)
  const [warning, setWarning] = useState(false)
  const [last, setLast] = useState(0)
  const snapshot = useRef({ entries, revision, link, online })
  const sync = useRef<(resolve?: Patch) => void>(() => {})
  useEffect(() => {
    snapshot.current = { entries, revision, link, online }
  }, [entries, revision, link, online])
  useEffect(() => {
    setReview([])
    setStatus('')
    setLast(0)
    setBusy(false)
    setWarning(false)
    if (!link) return
    let disposed = false,
      running = false,
      again = false
    let timer: number
    const url = link.deployment
    async function run(resolve?: Patch) {
      if (disposed) return
      if (running) {
        again = true
        return
      }
      clearTimeout(timer)
      const current = snapshot.current
      if (!current.online || current.revision < 0 || current.link?.deployment !== url) {
        setStatus('Waiting for the journal connection…')
        timer = window.setTimeout(run, 15000)
        return
      }
      running = true
      setBusy(true)
      try {
        const response = await request(url, {
          action: 'sync',
          revision: current.revision,
          logs: current.entries.map(exportLog),
          resolve: resolve
            ? [{ id: resolve.id, hash: resolve.hash, version: resolve.version }]
            : [],
        })
        if (disposed) return
        if (current.revision !== snapshot.current.revision) {
          again = true
          return
        }
        setReview(response.review || [])
        for (const change of response.incoming || []) {
          if (disposed) return
          await importChange(change, current.entries, false)
        }
        setLast(Date.now())
        setWarning(false)
        setStatus(
          response.review?.length
            ? 'Review changes from Google Sheets'
            : response.incoming?.length
              ? 'Updating the journal…'
              : 'Up to date',
        )
      } catch (e) {
        if (!disposed) {
          setStatus((e as Error).message)
          setWarning(true)
        }
      } finally {
        running = false
        if (!disposed) {
          setBusy(false)
          timer = window.setTimeout(run, again ? 550 : 60000)
          again = false
        }
      }
    }
    sync.current = run
    const wake = () => {
      if (!document.hidden) void run()
    }
    window.addEventListener('online', wake)
    document.addEventListener('visibilitychange', wake)
    return () => {
      disposed = true
      clearTimeout(timer)
      window.removeEventListener('online', wake)
      document.removeEventListener('visibilitychange', wake)
    }
  }, [link?.deployment])
  useEffect(() => {
    if (!link || revision < 0) return
    const t = setTimeout(() => sync.current(), 300)
    return () => clearTimeout(t)
  }, [link?.deployment, revision, online])
  return {
    link,
    connect: (url: string) => connectSheet(url, saved?.version),
    disconnect: () => link && save({ ...link, deployment: '' }),
    busy,
    status,
    review,
    last,
    warning,
    local: (p: Patch) => {
      const item = entries.find((row) => row.id === p.id)
      return item ? exportLog(item).fields : null
    },
    refresh: () => sync.current(),
    keep: (p: Patch) => sync.current(p),
    accept: (p: Patch) => importChange(p, entries, true),
  }
}
