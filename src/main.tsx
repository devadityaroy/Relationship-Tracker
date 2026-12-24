import { useSheetSync } from './sheets'
import { SheetsButton, SheetsPanel } from './SheetsPanel'
import { Room, type Light } from './Room'
import { capacity, plantsAfter } from './days'
import { CyclePanel, Wants, WantForm } from './Together'
import { Achievements, useRewards } from './Achievements'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Trophy,
  Check,
  House,
  Heart,
  RefreshCw,
  Sun,
  Moon,
  UserPlus,
  Copy,
  Plus,
  X,
  BookOpen,
  Sprout,
  ChevronRight,
  Maximize,
} from 'lucide-react'
import '@fontsource-variable/nunito/index.css'
import { inviteUrl, useTree, type Want, type Reflection } from './store'
import { Sound } from './Sound'
import { Journal, ReflectionForm, Detail } from './Journal'
import './styles.css'
import './achievements.css'
import './together.css'
import './sheets.css'
import './home.css'

function Dialog({
  close,
  children,
  label,
}: {
  close: () => void
  children: ReactNode
  label: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      className="glass"
      ref={ref}
      aria-label={label}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="sheet">
        <button className="icon close" aria-label="Close" onClick={close}>
          <X size={21} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

function Invite() {
  const [status, update] = useState('')
  const field = useRef<HTMLInputElement>(null)
  async function copy() {
    try {
      await navigator.clipboard.writeText(inviteUrl)
      update('Copied')
    } catch {
      field.current?.select()
      update('Copy the selected link manually.')
    }
  }
  return (
    <div className="invite">
      <img src="/home/heart.webp" width="58" alt="" />
      <h2>Invite your partner</h2>
      <p>
        Send this link privately. Opening it connects your partner to this home and syncs your
        journal, wants and shared period tracker in real time.
      </p>
      <input
        aria-label="Private invite link"
        ref={field}
        readOnly
        value={inviteUrl}
        onFocus={(e) => e.currentTarget.select()}
      />
      <button className="primary" onClick={copy}>
        {status === 'Copied' ? (
          <>
            <Check />
            Link copied
          </>
        ) : (
          <>
            <Copy size={18} />
            Copy private link
          </>
        )}
      </button>
      <small>
        {status && status !== 'Copied'
          ? status
          : 'Anyone with the link can read, edit, or delete shared dates, wants and logs. Keep a copy to reconnect on a new device.'}
      </small>
      {['localhost', '127.0.0.1'].includes(location.hostname) && (
        <small>
          This link only works on this computer. Share the deployed link for another device.
        </small>
      )}
    </div>
  )
}

type Panel =
  | { kind: 'Add a want'; suggestion?: string; editing?: Want }
  | { kind: 'Period tracker' | 'Google Sheets' }
  | {
      kind:
        'Achievements' | 'Room lighting' | 'Our growth' | 'Invite partner' | 'What happened today?'
    }
  | { kind: 'Edit entry' | 'Entry details'; entry: Reflection }

function App() {
  const { entries, issue, periods, progress, wants, menstrual, sheets, revision } = useTree()
  const sync = useSheetSync(sheets, entries, revision, !issue)
  const [motion, setMotion] = useState(() =>
    localStorage.getItem('sorries.motion')
      ? localStorage.getItem('sorries.motion') === 'true'
      : !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const [now, setNow] = useState(Date.now)
  const [light, setLight] = useState<Light>(() => {
    const value = localStorage.getItem('roys.light')
    return value === 'day' || value === 'night' ? value : 'auto'
  })
  const hours = new Date(now + 330 * 60_000).getUTCHours()
  const night = light === 'auto' ? hours < 6 || hours >= 18 : light === 'night'
  const count = plantsAfter(entries)
  const rewards = useRewards(progress, now)
  const [limitMessage, setLimitMessage] = useState('')
  useEffect(() => {
    if (!limitMessage) return
    const timer = setTimeout(() => setLimitMessage(''), 3400)
    return () => clearTimeout(timer)
  }, [limitMessage])
  const awards = () => {
    rewards.acknowledge()
    setPanel({ kind: 'Achievements' })
  }
  const [view, setView] = useState<'Home' | 'Logs' | 'Wants'>('Home')
  const journal = view !== 'Home'
  const [wantVersion, resetWants] = useState(0)
  const [watching, setWatching] = useState(false)
  useEffect(() => {
    if (!watching) return
    const exit = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWatching(false)
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [watching])
  const [panel, setPanel] = useState<Panel | null>(null)
  const close = () => setPanel(null)
  const add = () => setPanel({ kind: 'What happened today?' })
  const show = (entry: Reflection) => setPanel({ kind: 'Entry details', entry })
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const timer = setInterval(tick, 10000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  useEffect(() => {
    document.title = 'The Roys · ' + view
  }, [view])
  const navigate = (next: typeof view) => {
    setView(next)
  }
  return (
    <div
      className={
        'app' +
        (motion ? '' : ' still') +
        (journal ? ' reading' : '') +
        (watching ? ' watching' : '')
      }
    >
      <Room
        count={count}
        entries={entries}
        loaded={revision >= 0}
        motion={motion}
        paused={journal || !!panel}
        night={night}
        rewards={rewards.active}
      />
      {watching && (
        <button
          autoFocus
          className="exit-watch"
          aria-label="Show controls"
          onClick={() => setWatching(false)}
        />
      )}
      <header>
        <button className="brand glass" onClick={() => navigate('Home')}>
          <img src="/home/heart.webp" alt="" />
          The Roys
        </button>
        <nav className="glass">
          <button aria-current={!journal ? 'page' : undefined} onClick={() => navigate('Home')}>
            <House />
            Home
          </button>
          <button
            aria-current={view === 'Logs' ? 'page' : undefined}
            onClick={() => navigate('Logs')}
          >
            <BookOpen />
            Logs
          </button>
          <button
            aria-current={view === 'Wants' ? 'page' : undefined}
            onClick={() => navigate('Wants')}
            className="wants-link"
            aria-label="Wants"
          >
            <Heart />
            Wants{wants.some((i) => !i.done) && <i />}
          </button>
          <button onClick={() => setPanel({ kind: 'Period tracker' })} aria-label="Period tracker">
            <RefreshCw />
            Cycle
          </button>
          <button aria-label="Achievements" className="awards-link" onClick={awards}>
            <Trophy />
          </button>
        </nav>
        <div className="tools">
          <button
            className="icon glass"
            aria-label="Invite partner"
            onClick={() => setPanel({ kind: 'Invite partner' })}
          >
            <UserPlus />
          </button>
          <Sound />
        </div>
      </header>
      {journal && (
        <main key={view}>
          {view === 'Wants' ? (
            <Wants
              key={wantVersion}
              items={wants}
              edit={(editing) => setPanel({ kind: 'Add a want', editing })}
            />
          ) : (
            <Journal
              sheets={<SheetsButton sync={sync} open={() => setPanel({ kind: 'Google Sheets' })} />}
              entries={entries}
              show={show}
              periods={periods}
            />
          )}
        </main>
      )}
      {limitMessage && !journal && !panel && !watching && (
        <div role="status" className="award-toast glass">
          {limitMessage}
        </div>
      )}
      {rewards.notice && !limitMessage && !panel && !watching && (
        <button className="award-toast glass" onClick={awards}>
          <Trophy size={18} />
          {rewards.notice}
          <ChevronRight size={15} />
        </button>
      )}
      {issue && (
        <div role="alert" className="issue glass">
          {issue}
        </div>
      )}
      <footer>
        {!journal && (
          <button
            className="progress glass"
            aria-label={'Our growth, ' + count + ' of 16 plants'}
            onClick={() => setPanel({ kind: 'Our growth' })}
          >
            <img src="/home/sprout.webp" alt="" />
            <span aria-live="polite">
              {count} / {capacity} plants
            </span>
          </button>
        )}
        {view === 'Wants' ? (
          <button className="primary" onClick={() => setPanel({ kind: 'Add a want' })}>
            <Plus /> Add a want
          </button>
        ) : (
          <button className="primary" onClick={add}>
            <Plus /> What happened today?
          </button>
        )}
        {!journal && (
          <button
            className="icon glass lighting"
            aria-label="Room lighting"
            onClick={() => setPanel({ kind: 'Room lighting' })}
          >
            {night ? <Moon /> : <Sun />}
          </button>
        )}
      </footer>
      {panel && (
        <Dialog key={panel.kind} label={panel.kind} close={close}>
          {panel.kind === 'Google Sheets' ? (
            <SheetsPanel sync={sync} />
          ) : panel.kind === 'Add a want' ? (
            <WantForm
              editing={panel.editing}
              suggestion={panel.suggestion}
              done={() => {
                if (!panel.editing) {
                  resetWants((v) => v + 1)
                  document.querySelector('main')?.scrollTo(0, 0)
                }
                close()
              }}
            />
          ) : panel.kind === 'Period tracker' ? (
            <CyclePanel
              items={menstrual}
              now={now}
              ask={(suggestion) => {
                navigate('Wants')
                setPanel({ kind: 'Add a want', suggestion })
              }}
            />
          ) : panel.kind === 'Achievements' ? (
            <Achievements state={rewards} />
          ) : panel.kind === 'Invite partner' ? (
            <Invite />
          ) : panel.kind === 'Room lighting' ? (
            <div className="growth-info">
              <h2>Room lighting</h2>
              <p>
                Automatic follows the journal clock. The sun comes up at 6 am and sets at 6 pm IST.
              </p>
              <div className="mood-filter">
                {(['auto', 'day', 'night'] as const).map((key, i) => (
                  <button
                    key={key}
                    aria-pressed={light === key}
                    onClick={() => {
                      setLight(key)
                      localStorage.setItem('roys.light', key)
                      close()
                    }}
                  >
                    {['Automatic', 'Day', 'Night'][i]}
                  </button>
                ))}
              </div>
            </div>
          ) : panel.kind === 'Our growth' ? (
            <div className="growth-info">
              <img width="56" src="/home/sprout.webp" alt="" />
              <h2>
                {count} of {capacity} plants
              </h2>
              <div className="milestones">
                {Array.from({ length: capacity }, (_, i) => (
                  <Sprout size={20} className={i < count ? 'lit' : ''} key={i} />
                ))}
              </div>
              <p>
                Our home starts with 16 plants. Each happy entry grows one back. A bad entry takes
                away up to five. At either limit, you can still save your day.
              </p>
              <button
                className="primary"
                onClick={() => {
                  close()
                  setWatching(true)
                }}
              >
                <Maximize size={17} />
                Just watch
              </button>
              <p>Tap anywhere to bring the controls back.</p>
              <button
                className="pill glass"
                aria-pressed={motion}
                onClick={() => {
                  localStorage.setItem('sorries.motion', String(!motion))
                  setMotion(!motion)
                }}
              >
                Animations {motion ? 'on' : 'off'}
              </button>
            </div>
          ) : panel.kind === 'Entry details' ? (
            <Detail
              entry={panel.entry}
              close={close}
              edit={() => setPanel({ ...panel, kind: 'Edit entry' })}
            />
          ) : (
            <ReflectionForm
              existing={panel.kind === 'Edit entry' ? panel.entry : undefined}
              done={(entry) => {
                if (panel.kind === 'What happened today?') {
                  setLimitMessage(
                    entry.mood === 'happy' && count === capacity
                      ? 'Day saved. All 16 plants are here.'
                      : entry.mood === 'bad' && count === 0
                        ? 'Day saved. No plants left to remove.'
                        : '',
                  )
                  navigate('Home')
                }
                close()
              }}
            />
          )}
        </Dialog>
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
