import { useState } from 'react'
import { Check, Copy, ExternalLink, RefreshCw, Sheet } from 'lucide-react'
import { setupCode, sheetUrl, type useSheetSync } from './sheets'
import { deviceKey } from './store'

type Sync = ReturnType<typeof useSheetSync>
export function SheetsButton({ sync, open }: { sync: Sync; open: () => void }) {
  return (
    <button className="glass pill" aria-label="Google Sheets" onClick={open}>
      <Sheet size={18} />
      {sync.review.length ? 'Review sheet' : sync.warning ? 'Check sync' : 'Google Sheets'}
      {!!sync.last && !sync.warning && !sync.review.length && <Check size={16} />}
    </button>
  )
}
export function SheetsPanel({ sync }: { sync: Sync }) {
  const draftKey = deviceKey + '.deployment'
  const [url, setUrl] = useState(() => sessionStorage.getItem(draftKey) || '')
  const [error, fail] = useState('')
  const [pending, wait] = useState(false)
  const [confirm, ask] = useState(false)
  const [replace, setReplace] = useState(false)
  const [copied, setCopied] = useState(false)
  const [code, showCode] = useState('')
  async function task(job: () => Promise<unknown>) {
    if (pending) return
    wait(true)
    fail('')
    try {
      await job()
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  async function copy() {
    const script = await setupCode()
    try {
      await navigator.clipboard.writeText(script)
      setCopied(true)
    } catch {
      showCode(script)
    }
  }
  const link = sync.link
  return (
    <div className="sheets-panel">
      <Sheet />
      <h2>Google Sheets</h2>
      <p className="sub">
        <a href={sheetUrl} target="_blank" rel="noreferrer">
          Open your spreadsheet <ExternalLink size={14} />
        </a>
      </p>
      {link && !replace ? (
        <>
          <div role="status" className="sheet-state">
            <strong>{sync.busy ? 'Syncing…' : sync.status || 'Connecting…'}</strong>
            {!!sync.last && (
              <small>Last checked at {new Date(sync.last).toLocaleTimeString()}</small>
            )}
          </div>
          <p>
            Journal entries sync while the app is open. Edit columns B–G in the Day logs tab. Start
            column G with Happy day or Bad day, then add comma-separated tags. Keep the ID with its
            row. The app checks for changes every minute.
          </p>
          {sync.review.map((p) => (
            <div key={p.id} className="sheet-state">
              <strong>
                {p.fields ? 'This log changed on both sides.' : 'This log was removed in Sheets.'}
              </strong>
              <small>Log {p.id.slice(0, 8)}</small>
              {['What happened', 'Why', 'Duration', 'Support', 'Reflection', 'Day and tags'].map(
                (name, i) => {
                  const local = sync.local(p)?.[i],
                    remote = p.fields?.[i]
                  if (local === remote || (!local && !remote)) return null
                  return (
                    <p key={i}>
                      <b>{name}</b>
                      <br />
                      App · {local || '—'}
                      <br />
                      Sheet · {remote || '—'}
                    </p>
                  )
                },
              )}
              <button disabled={pending || sync.busy} onClick={() => sync.keep(p)}>
                Keep app version
              </button>
              <button disabled={pending || sync.busy} onClick={() => task(() => sync.accept(p))}>
                {p.fields ? 'Use sheet version' : 'Delete from app'}
              </button>
            </div>
          ))}
          <button className="primary" disabled={pending || sync.busy} onClick={sync.refresh}>
            <RefreshCw size={17} />
            Sync now
          </button>
          {sync.warning && (
            <button className="pill" onClick={() => setReplace(true)}>
              Set up a new deployment
            </button>
          )}
          {confirm ? (
            <>
              <p>Stop syncing for both partners? Existing rows will remain in Google Sheets.</p>
              <button
                disabled={pending}
                onClick={() =>
                  task(async () => {
                    await sync.disconnect()
                    ask(false)
                  })
                }
              >
                Disconnect for both
              </button>
              <button onClick={() => ask(false)}>Cancel</button>
            </>
          ) : (
            <button onClick={() => ask(true)}>Disconnect</button>
          )}
        </>
      ) : (
        <>
          <p>
            Connect once for both of you. Existing and future journal entries will be readable in
            the sheet. Wants, period dates and the invite key stay out.
          </p>
          {sync.warning && <p role="alert">{sync.status}</p>}
          <ol>
            <li>
              In the spreadsheet, set <b>Share → General access</b> to <b>Restricted</b>. Invite
              only your partner.
            </li>
            <li>
              Copy this journal’s script from the site you plan to use. Localhost and the hosted
              site have separate storage. Paste it into a{' '}
              <a
                href="https://script.google.com/home/projects/create"
                target="_blank"
                rel="noreferrer"
              >
                new standalone Apps Script project
              </a>{' '}
              and save. In the editor, select <b>doPost</b>, click <b>Run</b> and review the Google
              permission request.
              <button className="glass pill" onClick={() => task(copy)}>
                {copied ? <Check size={16} /> : <Copy size={16} />}
                {copied ? 'Copied' : 'Copy setup script'}
              </button>
              {code && (
                <textarea
                  aria-label="Setup script"
                  readOnly
                  value={code}
                  onFocus={(e) => e.target.select()}
                />
              )}
            </li>
            <li>
              Choose <b>Deploy → New deployment → Web app</b>. Select <b>Execute as Me</b> and{' '}
              <b>Who has access → Anyone</b>. Deploy, then copy <b>Web app → URL</b> above the
              Library section.
            </li>
          </ol>
          <small>
            Only the script endpoint is reachable without signing in. It checks your journal’s key
            and the file’s sharing settings before reading or writing logs.
          </small>
          <label>
            Web app URL
            <input
              type="url"
              autoComplete="off"
              placeholder="https://script.google.com/macros/s/…/exec"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
            />
          </label>
          <button
            className="primary"
            disabled={pending || sync.busy || !url.trim()}
            onClick={() =>
              task(async () => {
                sessionStorage.setItem(draftKey, url.trim())
                await sync.connect(url)
                sessionStorage.removeItem(draftKey)
                setReplace(false)
              })
            }
          >
            {pending || sync.busy ? 'Connecting…' : 'Connect and sync day logs'}
          </button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </div>
  )
}
