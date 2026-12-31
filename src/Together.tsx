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
  Eye,
  EyeOff,
  X,
} from 'lucide-react'
import { save, deviceKey, type Want, type PeriodLog } from './store'
import {
  DEFAULT_CYCLE,
  MAX_CYCLE,
  MIN_CYCLE,
  cycleLengthError,
  eachDay,
  outlook,
  periodError,
  periodLength,
  type Forecast,
  type Regularity,
} from './periods'
import { NotificationSettings } from './notifications'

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
const formatNumber = (value: number) =>
  Number.isInteger(value) ? String(value) : value.toFixed(1)
const spanLabel = (start: string, end: string, withYear = false) => {
  if (start === end) return label(start, withYear)
  const sameMonth = start.slice(0, 7) === end.slice(0, 7)
  const sameYear = start.slice(0, 4) === end.slice(0, 4)
  const showYear = withYear || !sameYear
  if (sameMonth) return `${Number(start.slice(8, 10))}–${label(end, showYear)}`
  return `${label(start, !sameYear || withYear)} – ${label(end, showYear)}`
}
const regularityTitle: Record<Regularity, string> = {
  learning: 'Learning',
  regular: 'Regular',
  'slightly-variable': 'Slightly variable',
  variable: 'Variable',
  'highly-variable': 'Highly variable',
}
const regularityNote: Record<Regularity, string> = {
  learning: 'Add another period start',
  regular: 'Regular cycle (7 days or less)',
  'slightly-variable': 'Slightly variable (8–10 days)',
  variable: 'Variable (11–14 days)',
  'highly-variable': 'Highly variable (15+ days)',
}
function useChanges() {
  const [error, fail] = useState('')
  const [pending, wait] = useState(false)
  const [deleting, confirm] = useState('')
  async function commit(
    entry: Want | PeriodLog,
    after?: () => void,
    remove = false,
    action?: string,
  ) {
    if (pending) return
    wait(true)
    fail('')
    try {
      await save(entry, remove, action)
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
    commit(
      item,
      () => {
        if (!editing) localStorage.setItem(deviceKey + '.name', item.author)
        done()
      },
      false,
      editing ? 'updated' : 'added',
    )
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
                        commit(
                          { ...replying, reply: response.trim() },
                          () => reply(undefined),
                          false,
                          'replied',
                        )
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
                      onClick={() =>
                        commit(
                          { ...item, done: !item.done },
                          undefined,
                          false,
                          item.done ? 'reopened' : 'done',
                        )
                      }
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
  const [showFertility, setShowFertility] = useState(
    () => localStorage.getItem('roys.fertility') !== 'off',
  )
  const {
    typical,
    average,
    source,
    n,
    last,
    cycleDay,
    estimates,
    next,
    missing,
    lateDays,
    variation,
    regularity,
    periodAverage,
    periodDays,
    periodSource,
    periodN,
    history,
    cycles,
  } = outlook(items, today)
  const [year, m] = month.split('-').map(Number)
  const first = new Date(Date.UTC(year, m - 1, 1)),
    days = new Date(Date.UTC(year, m, 0)).getUTCDate()
  const shift = (step: number) =>
    setMonth(new Date(Date.UTC(year, m - 1 + step, 1)).toISOString().slice(0, 7))
  const sorted = [...items].sort((a, b) => b.start.localeCompare(a.start))
  const historyByStart = new Map(history.map((entry) => [entry.start, entry]))
  const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
  const lengthProblem = length.trim() ? cycleLengthError(length) : ''
  const loggedDays = periodLength({ start, end })
  const hiddenCount = items.filter((item) => item.hidden).length
  const maxCycle = cycles.length ? Math.max(...cycles.map((cycle) => cycle.length)) : 1
  const nextYear = next ? next.date.slice(0, 4) !== today.slice(0, 4) : false

  const forecastByStart = new Map<string, Forecast>()
  for (const forecast of [...(next ? [next] : []), ...estimates]) {
    forecastByStart.set(forecast.date, forecast)
  }
  const predictedDays = new Set<string>()
  const predictedStarts = new Set<string>()
  const fertileDays = new Set<string>()
  const ovulationDays = new Set<string>()
  for (const forecast of forecastByStart.values()) {
    predictedStarts.add(forecast.date)
    for (const day of eachDay(forecast.date, forecast.end)) predictedDays.add(day)
    if (showFertility) {
      for (const day of eachDay(forecast.fertileStart, forecast.fertileEnd)) fertileDays.add(day)
      ovulationDays.add(forecast.ovulation)
    }
  }

  const typicalNote =
    source === 'recorded'
      ? `adapted from ${plural(n, 'cycle')}`
      : source === 'usual'
        ? 'your usual length'
        : source === 'default'
          ? `${DEFAULT_CYCLE}-day default`
          : ''
  const nextNote = next
    ? next.days < 0
      ? `late by ${plural(lateDays, 'day')}`
      : next.days === 0
        ? 'expected today'
        : `in ${plural(next.days, 'day')}`
    : ''
  const rhythmNote =
    variation === null
      ? n
        ? 'Log another period start'
        : 'Log two period starts'
      : variation === 0
        ? 'Same length recently'
        : `Varies by ${plural(variation, 'day')}`

  function begin(item?: PeriodLog, date = today) {
    edit(item)
    setStart(item?.start ?? date)
    setEnd(item?.end ?? '')
    const usual = item?.usual
    setLength(usual && !cycleLengthError(String(usual)) ? String(usual) : '')
    fail('')
    select('Log dates')
  }
  function toggleFertility() {
    const nextValue = !showFertility
    setShowFertility(nextValue)
    localStorage.setItem('roys.fertility', nextValue ? 'on' : 'off')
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
    if (lengthProblem) return fail(lengthProblem)
    commit(
      {
        ...(editing ?? stamp()),
        type: 'period',
        start,
        end,
        usual: length.trim() ? Number(length) : undefined,
      },
      () => {
        setMonth(today.slice(0, 7))
        edit(undefined)
        setStart(today)
        setEnd('')
        setLength('')
        select('Overview')
      },
      false,
      editing ? 'updated' : 'added',
    )
  }
  return (
    <section className="together cycle">
      <CalendarHeart />
      <h2>Period tracker</h2>
      <p className="sub">Shared with everyone who has your private link.</p>
      <div className="switcher">
        {['Overview', 'Log dates', 'Analysis'].map((key) => (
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
              <strong>{last ? 'Day ' + cycleDay : '—'}</strong>
              <small className="overview-sub">
                {last ? 'Started ' + label(last.start) : 'Log a start date'}
              </small>
            </div>
            <div>
              <small>Typical cycle</small>
              <strong>{typical ? formatNumber(typical) + ' days' : '—'}</strong>
              <small className="overview-sub">{typicalNote || '—'}</small>
            </div>
            <div>
              <small>Next period</small>
              <strong>{next ? label(next.date, nextYear) : '—'}</strong>
              <small className="overview-sub">{nextNote || 'Add dates'}</small>
            </div>
          </div>
          {last && (
            <div className="cycle-pattern">
              <div>
                <small>Period length</small>
                <strong>{plural(periodDays, 'day')}</strong>
                <small>
                  {periodSource === 'recorded'
                    ? `avg ${formatNumber(periodAverage as number)} of last ${plural(periodN, 'period')}`
                    : 'default estimate'}
                </small>
              </div>
              <div>
                <small>Cycle rhythm</small>
                <strong>{regularityTitle[regularity]}</strong>
                <small>{rhythmNote}</small>
              </div>
            </div>
          )}
          {regularity === 'highly-variable' && variation !== null && (
            <div className="cycle-hint">
              <span>
                Your cycle has varied by {plural(variation, 'day')} recently, so dates further ahead
                may shift more. You can hide atypical cycles in Analysis.
              </span>
            </div>
          )}
          {source === 'default' && last && (
            <div className="cycle-hint">
              <span>
                Using a {DEFAULT_CYCLE}-day default until you log another period start or set your
                usual cycle length.
              </span>
              <button
                type="button"
                onClick={() => begin(items.find((p) => p.start === last.start))}
              >
                Set cycle length
              </button>
            </div>
          )}
          {missing && next && (
            <div className="cycle-alert">
              <strong>Period is {plural(lateDays, 'day')} late</strong>
              <small>
                Expected {spanLabel(next.early, next.late, true)}. If it has started, log the new
                start date.
              </small>
              <button className="primary small" type="button" onClick={() => begin(undefined, today)}>
                <Plus size={15} />
                Log period start
              </button>
            </div>
          )}
          <div className="between month">
            <button type="button" aria-label="Previous month" onClick={() => shift(-1)}>
              <ChevronLeft />
            </button>
            <strong>
              {first.toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
            </strong>
            <button type="button" aria-label="Next month" onClick={() => shift(1)}>
              <ChevronRight />
            </button>
          </div>
          <div key={month} className="calendar">
            {'SMTWTFS'.split('').map((d, i) => (
              <small key={i}>{d}</small>
            ))}
            {Array.from({ length: days }, (_, i) => {
              const day = month + '-' + String(i + 1).padStart(2, '0')
              const saved = items.find((p) => p.start <= day && (p.end || p.start) >= day)
              const predicted = predictedDays.has(day)
              const predictedStart = predictedStarts.has(day)
              const fertile = showFertility && fertileDays.has(day)
              const ovulation = showFertility && ovulationDays.has(day)
              const classes = [
                saved
                  ? 'logged'
                  : predicted
                    ? 'forecast' + (predictedStart ? ' forecast-start' : '')
                    : fertile
                      ? 'fertile' + (ovulation ? ' ovulation' : '')
                      : '',
                day === today ? 'today' : '',
              ]
                .filter(Boolean)
                .join(' ')
              const detail = saved
                ? ', logged'
                : predicted
                  ? predictedStart
                    ? ', predicted period start'
                    : ', predicted period day'
                  : ovulation
                    ? ', estimated ovulation'
                    : fertile
                      ? ', fertile window'
                      : ''
              return (
                <button
                  key={day}
                  type="button"
                  aria-label={
                    label(day, true) + detail + (day === today ? ', today' : '')
                  }
                  className={classes}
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
            <small className="legend-item">
              <i className="legend-dot logged" aria-hidden="true" />
              Logged
            </small>
            <small className="legend-item">
              <i className="legend-dot forecast" aria-hidden="true" />
              Predicted period
            </small>
            {showFertility && (
              <small className="legend-item">
                <i className="legend-dot fertile" aria-hidden="true" />
                Fertile
              </small>
            )}
            {showFertility && (
              <small className="legend-item">
                <i className="legend-dot ovulation" aria-hidden="true" />
                Ovulation
              </small>
            )}
            <button type="button" onClick={() => setMonth(today.slice(0, 7))}>
              Today
            </button>
          </div>
          <div className="cycle-fertility">
            <button type="button" aria-pressed={showFertility} onClick={toggleFertility}>
              {showFertility ? 'Hide fertile window' : 'Show fertile window'}
            </button>
            {showFertility && <small>Estimate only — not birth control.</small>}
          </div>
          {!last ? (
            <button className="primary" onClick={() => begin()}>
              <Plus size={17} />
              Log first period
            </button>
          ) : (
            <>
              <h3>Upcoming periods</h3>
              {estimates.length ? (
                <>
                  <div className="forecast-grid">
                    {estimates.map((p) => (
                      <div key={p.date}>
                        <strong>
                          {label(p.date, p.date.slice(0, 4) !== today.slice(0, 4))}
                        </strong>
                        {p.end !== p.date && <small>{spanLabel(p.date, p.end)}</small>}
                        {p.early !== p.late && <small>Window {spanLabel(p.early, p.late)}</small>}
                      </div>
                    ))}
                  </div>
                  <small className="cycle-footnote">
                    {source === 'recorded'
                      ? `Learned from your last ${plural(n, 'cycle')}${
                          n > 1 ? ', weighting recent cycles more heavily' : ''
                        }.${average !== null ? ` Average of recent cycles: ${formatNumber(average)} days.` : ''}`
                      : source === 'usual'
                        ? 'Based on your usual cycle length until you have logged two period starts.'
                        : `Based on a ${DEFAULT_CYCLE}-day default until you have logged two period starts or set your usual length.`}
                    {variation !== null && ` Variation: ${plural(variation, 'day')}.`}
                    {hiddenCount > 0 && ' Hidden cycles are excluded from predictions.'} Ranges use
                    your shortest and longest recent cycles. Dates can vary, especially further
                    ahead. Don’t use these estimates for contraception.
                  </small>
                </>
              ) : (
                <small>Log another start date to see upcoming periods.</small>
              )}
            </>
          )}
          <NotificationSettings />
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
        <form onSubmit={submit} noValidate>
          <div className="dates">
            <label>
              Period start
              <input
                required
                type="date"
                min="1900-01-01"
                max={today}
                value={start}
                onChange={(e) => {
                  setStart(e.target.value)
                  fail('')
                }}
              />
            </label>
            <label>
              End (optional)
              <input
                type="date"
                min={start}
                max={today}
                value={end}
                onChange={(e) => {
                  setEnd(e.target.value)
                  fail('')
                }}
              />
            </label>
          </div>
          <small className="field-note">
            {loggedDays
              ? `Period length: ${plural(loggedDays, 'day')}.`
              : end && end < start
                ? 'End date must be on or after the start date.'
                : 'Leave the end date blank if your period is still going.'}
          </small>
          <label className="cycle-length-field">
            Usual cycle length in days (optional)
            <input
              type="number"
              inputMode="numeric"
              min={MIN_CYCLE}
              max={MAX_CYCLE}
              step={1}
              value={length}
              placeholder={`e.g. ${DEFAULT_CYCLE}`}
              onChange={(e) => {
                setLength(e.target.value)
                fail('')
              }}
            />
            <small className="field-note">
              Used only until you have logged two period starts. Count from the first day of one
              period to the first day of the next — usually 21–35 days, not how long your period
              lasts.
            </small>
            {length.trim() && lengthProblem && (
              <small className="field-error">{lengthProblem}</small>
            )}
          </label>
          {editing?.hidden && (
            <small className="field-note">
              This cycle is hidden from predictions. Use Analysis to include it again.
            </small>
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
      {tab === 'Analysis' && (
        <>
          {!sorted.length ? (
            <p className="sub">No periods logged yet.</p>
          ) : (
            <>
              <div className="cycle-stats">
                <div>
                  <small>Average cycle</small>
                  <strong>{average !== null ? `${formatNumber(average)} days` : '—'}</strong>
                  <small>
                    {average !== null
                      ? `last ${plural(Math.min(n, 6), 'cycle')}`
                      : 'needs 2 period starts'}
                  </small>
                </div>
                <div>
                  <small>Cycle variation</small>
                  <strong>{variation !== null ? plural(variation, 'day') : '—'}</strong>
                  <small>
                    {variation !== null ? regularityNote[regularity] : 'needs 2 completed cycles'}
                  </small>
                </div>
                <div>
                  <small>Period length</small>
                  <strong>{plural(periodDays, 'day')}</strong>
                  <small>
                    {periodSource === 'recorded'
                      ? `avg ${formatNumber(periodAverage as number)} of last ${plural(periodN, 'period')}`
                      : 'default estimate'}
                  </small>
                </div>
              </div>
              {regularity === 'highly-variable' && variation !== null && (
                <small className="cycle-footnote">
                  Your recent cycles vary by {plural(variation, 'day')}. Predictions follow your
                  recent average, but dates further ahead can move more. Hide atypical cycles below
                  if one unusually long or short cycle is skewing your pattern.
                </small>
              )}
              {cycles.length > 0 && (
                <>
                  <h3>Cycle pattern</h3>
                  <div
                    className="cycle-bars"
                    role="img"
                    aria-label={`Recent cycle lengths: ${cycles
                      .map((cycle) => `${cycle.length} days from ${label(cycle.start, true)}`)
                      .join(', ')}`}
                  >
                    {cycles.map((cycle) => (
                      <div
                        className="cycle-bar"
                        key={cycle.start}
                        title={`${label(cycle.start, true)}: ${plural(cycle.length, 'day')}`}
                      >
                        <span className="cycle-bar-value">{cycle.length}</span>
                        <span className="cycle-bar-track">
                          <i
                            style={{
                              height: `${Math.max(
                                12,
                                Math.round((cycle.length / maxCycle) * 100),
                              )}%`,
                            }}
                          />
                        </span>
                        <small>{label(cycle.start)}</small>
                      </div>
                    ))}
                  </div>
                  <small className="cycle-footnote">
                    {cycles.length === 1
                      ? 'One completed cycle so far.'
                      : `Last ${plural(cycles.length, 'completed cycle')}.`}{' '}
                    Recent cycles carry more weight in predictions.
                  </small>
                </>
              )}
            </>
          )}
          {sorted.length > 0 && (
            <>
              <h3>Period history</h3>
              {sorted.map((p) => {
                const days = periodLength(p)
                const entry = historyByStart.get(p.start)
                const usual = p.usual && !cycleLengthError(String(p.usual)) ? p.usual : null
                return (
                  <article
                    className={'between' + (p.hidden ? ' hidden-cycle' : '')}
                    key={p.id}
                  >
                    <div>
                      <strong>
                        {label(p.start, true)}
                        {p.end && p.end !== p.start && ' – ' + label(p.end, true)}
                      </strong>
                      <small>
                        {days ? plural(days, 'day') + ' period' : 'Period length not set'}
                        {entry?.cycleLength ? ` · ${plural(entry.cycleLength, 'day')} cycle` : ''}
                        {usual && !p.hidden ? ` · usual cycle ${usual} days` : ''}
                      </small>
                      {p.hidden && (
                        <small className="cycle-hidden-note">Hidden from predictions</small>
                      )}
                    </div>
                    <div className="controls">
                      <button
                        type="button"
                        aria-label={
                          p.hidden ? 'Include cycle in predictions' : 'Hide cycle from predictions'
                        }
                        title={p.hidden ? 'Include in predictions' : 'Hide from predictions'}
                        aria-pressed={!!p.hidden}
                        onClick={() =>
                          commit(
                            { ...p, hidden: !p.hidden },
                            undefined,
                            false,
                            p.hidden ? 'shown' : 'hidden',
                          )
                        }
                      >
                        {p.hidden ? <Eye size={15} /> : <EyeOff size={15} />}
                      </button>
                      <button type="button" aria-label="Edit period" onClick={() => begin(p)}>
                        <Pencil size={15} />
                      </button>
                      {remove(p)}
                    </div>
                  </article>
                )
              })}
            </>
          )}
        </>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  )
}
