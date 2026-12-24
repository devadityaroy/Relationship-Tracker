import { useState, useEffect, type FormEvent } from 'react'
import {
  CalendarHeart,
  Check,
  ChevronLeft,
  ChevronRight,
  HeartHandshake,
  Heart,
  Clock3,
  Pencil,
  Trash2,
  Plus,
  Search,
  ChevronDown,
  MessageCircle,
  X,
} from 'lucide-react'
import { save, deviceKey, type Want, type PeriodLog } from './store'
import { outlook, periodError } from './periods'

const stamp = () => ({ id: crypto.randomUUID(), date: new Date().toISOString(), version: 0 })
const localDate = (now: number) => {
  const d = new Date(now)
  return new Date(now - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)
}
const label = (iso: string, year = false) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: year ? 'numeric' : undefined,
    timeZone: 'UTC',
  })
function useChanges() {
  const [error, fail] = useState('')
  const [pending, wait] = useState(false)
  const [deleting, confirm] = useState('')
  async function commit(entry: Want | PeriodLog, after?: () => void, remove = false) {
    if (pending) return
    wait(true)
    fail('')
    try {
      await save(entry, remove)
      confirm('')
      after?.()
    } catch (e) {
      fail((e as Error).message)
    } finally {
      wait(false)
    }
  }
  function remove(item: Want | PeriodLog, after?: () => void) {
    return deleting === item.id ? (
      <>
        <button disabled={pending} onClick={() => commit(item, after, true)}>
          Confirm delete
        </button>
        <button onClick={() => confirm('')}>Cancel</button>
      </>
    ) : (
      <button aria-label="Delete" onClick={() => confirm(item.id)}>
        <Trash2 size={16} />
      </button>
    )
  }
  return { commit, remove, pending, fail, error }
}
const ideas = [
  ['Listen', 'Could you hear me out for a few minutes before we look for a solution?'],
  ['Hug', 'Could I have a long hug when we’re both ready?'],
  ['Time together', 'Can we put our phones away and take a walk together?'],
  ['Reassurance', 'I’d love to hear that we’re still on the same team.'],
  ['Take 20', 'I need a short break. Can we check in again in 20 minutes?'],
]
function Pause({ until }: { until: number }) {
  const [now, time] = useState(Date.now)
  useEffect(() => {
    const t = setInterval(() => time(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const left = Math.max(0, Math.ceil((until - now) / 1000))
  return (
    <small className="pause">
      <Clock3 size={15} />
      {left
        ? 'Check in again in ' + Math.floor(left / 60) + 'm ' + (left % 60) + 's'
        : 'Ready to check in?'}
    </small>
  )
}
export function WantForm({
  editing,
  suggestion,
  done,
}: {
  editing?: Want
  suggestion?: string
  done: () => void
}) {
  const { commit, pending, error } = useChanges()
  const [text, write] = useState(editing?.text ?? suggestion ?? '')
  const [kind, setKind] = useState(editing?.kind ?? (suggestion ? 'Care' : ''))
  const [author, sign] = useState(
    () => editing?.author ?? localStorage.getItem(deviceKey + '.name') ?? '',
  )
  function send(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    const item: Want = {
      ...(editing ?? stamp()),
      type: 'want',
      text: text.trim(),
      author: author.trim(),
      kind,
      done: editing?.done ?? false,
      pause: kind === 'Take 20' ? (editing?.pause ?? Date.now() + 1200000) : undefined,
    }
    commit(item, () => {
      if (!editing) localStorage.setItem(deviceKey + '.name', item.author)
      done()
    })
  }

  return (
    <section className="together">
      <HeartHandshake />
      <h2>{editing ? 'Edit want' : 'Add a want'}</h2>
      <p className="sub">What would help you feel closer right now?</p>
      <form onSubmit={send}>
        <label>
          From
          <input
            placeholder="Your name (optional)"
            maxLength={36}
            value={author}
            onChange={(e) => sign(e.target.value)}
          />
        </label>
        <div className="tags">
          {ideas.map(([key, copy]) => (
            <button
              key={key}
              type="button"
              aria-pressed={kind === key}
              onClick={() => {
                const selected = kind === key
                if (!text.trim() || ideas.some((t) => t[1] === text)) write(selected ? '' : copy)
                setKind(selected ? '' : key)
              }}
            >
              {key}
            </button>
          ))}
        </div>
        <textarea
          aria-label="What I want"
          rows={3}
          maxLength={1000}
          required
          placeholder="I’d love it if we could…"
          value={text}
          onChange={(e) => write(e.target.value)}
        />
        {kind === 'Take 20' && <small>Sharing starts a 20-minute timer for both of you.</small>}
        <button className="primary" disabled={pending || !text.trim()}>
          <Heart size={17} />
          {editing ? 'Save changes' : 'Share a want'}
        </button>
      </form>
      {error && <p role="alert">{error}</p>}
    </section>
  )
}

export function Wants({ items, edit }: { items: Want[]; edit: (item: Want) => void }) {
  const { commit, remove, pending, error } = useChanges()
  const [searching, search] = useState(false)
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [expanded, expand] = useState('')
  const [replying, reply] = useState<Want>()
  const [response, answer] = useState('')
  const options = ['All', 'Open', 'Done']
  const status = (item: Want) => (item.done ? 'Done' : 'Open')
  const shown = items.filter(
    (item) =>
      (filter === 'All' || status(item) === filter) &&
      [item.text, item.author, item.kind, item.reply, label(localDate(Date.parse(item.date)), true)]
        .join(' ')
        .toLocaleLowerCase()
        .includes(query.trim().toLocaleLowerCase()),
  )
  return (
    <section className="album wants-page">
      <h1>
        <img src="/sprig.svg" alt="" />
        Our wants
        <img src="/sprig.svg" alt="" />
      </h1>
      <p>Little things we can do for each other.</p>
      <div className="want-tools">
        <button
          className="glass pill"
          aria-expanded={searching}
          onClick={() => {
            search(!searching)
            setQuery('')
          }}
        >
          {searching ? <X size={17} /> : <Search size={17} />}
          {searching ? 'Close search' : 'Search wants'}
        </button>
        <div className="glass switcher">
          {options.map((v) => (
            <button key={v} aria-pressed={filter === v} onClick={() => setFilter(v)}>
              {v} · {items.filter((i) => v === 'All' || status(i) === v).length}
            </button>
          ))}
        </div>
      </div>
      {searching && (
        <input
          type="search"
          autoFocus
          aria-label="Search wants"
          className="want-search glass"
          placeholder="Search names, requests, dates or replies"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      {error && <p role="alert">{error}</p>}
      {!shown.length ? (
        <div className="want-empty glass">
          <HeartHandshake size={34} />
          <h3>{!items.length ? 'What would make you feel loved?' : 'No matching wants'}</h3>
          <p>
            {!items.length
              ? 'Add a want to share a request, ask for a little space or plan time together.'
              : 'Try a different search or filter.'}
          </p>
        </div>
      ) : null}
      <div className="want-grid">
        {shown.map((item) => {
          const open = item.id === expanded
          return (
            <article key={item.id} className={'want-card glass' + (open ? ' expanded' : '')}>
              <button
                className="want-summary"
                aria-expanded={open}
                aria-controls={open ? 'details-' + item.id : undefined}
                onClick={() => expand(open ? '' : item.id)}
              >
                <span>
                  <strong>{item.author || 'From us'}</strong>
                  <small>{label(localDate(Date.parse(item.date)), true)}</small>
                </span>
                <span className="want-text">{item.text}</span>
                <span>
                  <small className={item.done ? 'done' : ''}>
                    {item.done ? <Check size={14} /> : <Heart size={14} />}
                    {status(item)}
                    {item.kind && ' · ' + item.kind}
                    {item.reply && <MessageCircle size={14} />}
                  </small>
                  <ChevronDown size={18} />
                </span>
              </button>
              {open && (
                <div className="together want-details" id={'details-' + item.id}>
                  {!item.done && item.pause && <Pause until={item.pause} />}
                  {item.reply && <p className="response">{item.reply}</p>}
                  {replying?.id === item.id && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        commit({ ...replying, reply: response.trim() }, () => reply(undefined))
                      }}
                    >
                      <textarea
                        autoFocus
                        rows={2}
                        maxLength={800}
                        aria-label="Your reply"
                        value={response}
                        onChange={(e) => answer(e.target.value)}
                        placeholder="Here’s what I can do…"
                      />
                      <button disabled={pending} type="submit">
                        Save reply
                      </button>
                      <button type="button" onClick={() => reply(undefined)}>
                        Cancel
                      </button>
                    </form>
                  )}
                  <div className="controls">
                    <button
                      disabled={pending}
                      onClick={() => commit({ ...item, done: !item.done })}
                    >
                      <Check size={15} />
                      {item.done ? 'Reopen' : 'Mark done'}
                    </button>
                    <button
                      onClick={() => {
                        reply(item)
                        answer(item.reply || '')
                      }}
                    >
                      {item.reply ? 'Edit reply' : 'Reply'}
                    </button>
                    <button aria-label="Edit want" onClick={() => edit(item)}>
                      <Pencil size={16} />
                    </button>
                    {remove(item)}
                  </div>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

export function CyclePanel({
  items,
  now,
  ask,
}: {
  items: PeriodLog[]
  now: number
  ask: (text: string) => void
}) {
  const today = localDate(now)
  const { commit, remove, pending, error, fail } = useChanges()
  const [editing, edit] = useState<PeriodLog>()
  const [start, setStart] = useState(today),
    [end, setEnd] = useState(''),
    [length, setLength] = useState('')
  const [tab, select] = useState('Overview')
  const [month, setMonth] = useState(today.slice(0, 7))
  const { typical, n, last, elapsed, estimates, missing } = outlook(items, today)
  const [year, m] = month.split('-').map(Number)
  const first = new Date(Date.UTC(year, m - 1, 1)),
    days = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const shift = (step: number) =>
    setMonth(new Date(Date.UTC(year, m - 1 + step, 1)).toISOString().slice(0, 7))
  const sorted = [...items].sort((a, b) => b.start.localeCompare(a.start))
  function begin(item?: PeriodLog, date = today) {
    edit(item)
    setStart(item?.start ?? date)
    setEnd(item?.end ?? '')
    setLength(item?.usual ? String(item.usual) : '')
    fail('')
    select('Log dates')
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const problem = periodError(
      start,
      end,
      today,
      items.filter((p) => p.id !== editing?.id),
    )
    if (problem) return fail(problem)
    commit(
      {
        ...(editing ?? stamp()),
        type: 'period',
        start,
        end,
        usual: length ? Number(length) : undefined,
      },
      () => {
        setMonth(today.slice(0, 7))
        select('Overview')
      },
    )
  }
  return (
    <section className="together cycle">
      <CalendarHeart />
      <h2>Period tracker</h2>
      <p className="sub">Shared with everyone who has your private link.</p>
      <div className="switcher">
        {['Overview', 'Log dates', 'History'].map((key) => (
          <button
            key={key}
            aria-pressed={key === tab}
            onClick={() => {
              fail('')
              if (key === 'Log dates') begin()
              else select(key)
            }}
          >
            {key}
          </button>
        ))}
      </div>
      {tab === 'Overview' && (
        <>
          <div className="overview">
            <div>
              <small>Current cycle</small>
              <strong>{last ? 'Day ' + (elapsed + 1) : 'No dates yet'}</strong>
            </div>
            <div>
              <small>Typical cycle</small>
              <strong>{typical ? typical + ' days' : '—'}</strong>
            </div>
            <div>
              <small>Next estimate</small>
              <strong>{estimates.length ? label(estimates[0].date) : '—'}</strong>
            </div>
          </div>
          <div className="between month">
            <button aria-label="Previous month" onClick={() => shift(-1)}>
              <ChevronLeft />
            </button>
            <strong>
              {first.toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </strong>
            <button aria-label="Next month" onClick={() => shift(1)}>
              <ChevronRight />
            </button>
          </div>
          <div className="calendar">
            {'SMTWTFS'.split('').map((d, i) => (
              <small key={i}>{d}</small>
            ))}
            {Array.from({ length: days }, (_, i) => {
              const day = month + '-' + String(i + 1).padStart(2, '0')
              const saved = items.find((p) => p.start <= day && (p.end || p.start) >= day)
              const estimated = estimates.some((p) => p.date === day)
              return (
                <button
                  key={day}
                  aria-label={
                    label(day, true) + (saved ? ', logged' : estimated ? ', estimated start' : '')
                  }
                  className={
                    (saved ? 'logged' : estimated ? 'forecast' : '') +
                    (day === today ? ' today' : '')
                  }
                  style={i === 0 ? { gridColumnStart: first.getUTCDay() + 1 } : undefined}
                  disabled={day > today}
                  onClick={() => begin(saved, day)}
                >
                  {i + 1}
                </button>
              )
            })}
          </div>
          <div className="legend">
            <small>● Logged</small>
            <small>◌ Estimated start</small>
            <button onClick={() => setMonth(today.slice(0, 7))}>Today</button>
          </div>
          {!last ? (
            <button className="primary" onClick={() => begin()}>
              <Plus size={17} />
              Log first period
            </button>
          ) : (
            <>
              <h3>Upcoming periods</h3>
              {missing && (
                <p>A predicted date has passed. Add any missing starts to update the estimates.</p>
              )}
              {estimates.length ? (
                <>
                  <div className="forecast-grid">
                    {estimates.map((p) => (
                      <div key={p.date}>
                        <strong>{label(p.date, true)}</strong>
                        {p.early !== p.late && (
                          <small>
                            {label(p.early)} – {label(p.late)}
                          </small>
                        )}
                      </div>
                    ))}
                  </div>
                  <small>
                    Based on{' '}
                    {n === 0
                      ? 'your usual length'
                      : n === 1
                        ? 'one recorded cycle'
                        : 'the median of your last ' + n + ' cycles'}
                    . {n > 1 && 'Ranges use the shortest and longest observed cycles. '}Dates can
                    vary, especially further ahead. Don’t use these estimates for contraception.
                  </small>
                </>
              ) : (
                <small>
                  Add another start date or enter your usual cycle length for estimates.
                </small>
              )}
            </>
          )}
          <button
            className="care"
            onClick={() =>
              ask(
                'Could we have a quiet evening together? A warm drink and some company would mean a lot.',
              )
            }
          >
            <Heart size={17} />
            Ask for a little care
          </button>
        </>
      )}
      {tab === 'Log dates' && (
        <form onSubmit={submit}>
          <div className="dates">
            <label>
              Period start
              <input
                required
                type="date"
                min="1900-01-01"
                max={today}
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              End (optional)
              <input
                type="date"
                min={start}
                max={today}
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </div>
          {items.length < 2 && (
            <label>
              Usual cycle length in days (optional)
              <input
                type="number"
                min={1}
                max={365}
                value={length}
                placeholder="Days from one start to the next"
                onChange={(e) => setLength(e.target.value)}
              />
            </label>
          )}
          <p>
            Everyone with the private link can see, change or remove these dates and see estimates.
            Only enter dates you have permission to share.
          </p>
          <button disabled={pending} className="primary">
            {editing ? 'Share changes' : 'Save and share'}
          </button>
        </form>
      )}
      {tab === 'History' && (
        <>
          {!sorted.length && <p className="sub">No periods logged yet.</p>}
          {sorted.map((p) => (
            <article className="between" key={p.id}>
              <strong>
                {label(p.start, true)}
                {p.end && ' – ' + label(p.end, true)}
              </strong>
              <div className="controls">
                <button aria-label="Edit period" onClick={() => begin(p)}>
                  <Pencil size={15} />
                </button>
                {remove(p)}
              </div>
            </article>
          ))}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
