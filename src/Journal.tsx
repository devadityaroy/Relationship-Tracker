import { useState, useEffect, type FormEvent } from 'react'
import {
  ArrowLeft,
  Link2,
  Check,
  Clock3,
  Flower2,
  Pencil,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Sun,
  CloudRain,
  Cloud,
  Search,
  Download,
  BookOpen,
  SlidersHorizontal,
  X,
} from 'lucide-react'
import { blank, save, getPhoto, type Period, type Reflection } from './store'
import { categories, fields, filters, filterEntries, shortDate, istDate, entryDay } from './filters'
import { moodName, happyTags, neutralTags, badTags, type Mood } from './days'

const times = [
  'Still working on it',
  'A few minutes',
  '30 minutes',
  '1 hour',
  'A few hours',
  '1 day',
  '2 days',
  '3 days',
  'A week',
  'Over a week',
]
const happyTimes = ['A moment', 'A few minutes', '30 minutes', '1 hour', 'A few hours', 'All day']
const happyQuestions = [
  ['reason', 'What made you smile?', 'A moment you want to hold onto…'],
  ['cause', 'Why did it mean so much?', 'How did it make you feel?'],
  ['duration', 'How long did it last?', 'Select a time'],
  ['repair', 'What are you grateful for?', 'Something you appreciated about each other…'],
  ['lesson', 'What would you love to do again?', 'An idea for another day…'],
] as const
const neutralQuestions = [
  ['reason', 'What filled your day?', 'A small detail from an ordinary day…'],
  ['cause', 'How did you feel about it?', 'Somewhere in the middle, or a little of both?'],
  ['duration', 'How long did it feel that way?', 'Select a time'],
  ['repair', 'What would have felt nice?', 'Quiet company, a little space, a hug…'],
  ['lesson', 'What would you like tomorrow?', 'One small thing to look forward to…'],
] as const
function prompts(mood?: Mood) {
  if (mood === 'neutral')
    return { tags: neutralTags, durations: happyTimes, fields: neutralQuestions }
  if (mood === 'happy') return { tags: happyTags, durations: happyTimes, fields: happyQuestions }
  return { tags: badTags, durations: times, fields: questions }
}
function MoodIcon({ mood }: { mood?: Mood }) {
  if (mood === 'neutral') return <Cloud className="overcast" aria-hidden />
  return mood === 'happy' ? (
    <Sun className="sunny" aria-hidden />
  ) : (
    <CloudRain className="rainy" aria-hidden />
  )
}
const questions = [
  ['reason', 'What felt hard?', 'What happened between you or around you?'],
  ['cause', 'What was underneath it?', 'What did each of us feel or need?'],
  ['duration', 'Time to resolve', 'Select a time'],
  ['repair', 'What helped?', 'What calmed things down or helped us resolve it?'],
  ['lesson', 'What can we do differently?', 'One change we can try next time…'],
] as const

function Tags({
  tags,
  onChange,
  options = categories,
}: {
  tags: string[]
  onChange?: (tags: string[]) => void
  options?: string[]
}) {
  return (
    <div className="tags">
      {(onChange ? options : tags).map((tag) => {
        const active = tags.includes(tag)
        return onChange ? (
          <button
            key={tag}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? tags.filter((t) => t !== tag) : [...tags, tag])}
          >
            {active && <Check size={12} />}
            {tag}
          </button>
        ) : (
          <span key={tag}>{tag}</span>
        )
      })}
    </div>
  )
}

export function ReflectionForm({
  existing,
  full = false,
  done,
}: {
  existing?: Reflection
  full?: boolean
  done: (entry: Reflection) => void
}) {
  const [draft, setDraft] = useState<Reflection>(() =>
    existing ? { ...existing, mood: existing.mood ?? 'bad' } : blank(),
  )
  const [day, setDay] = useState(() => entryDay(draft))
  const today = istDate(new Date().toISOString())
  const form = prompts(draft.mood)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(e: FormEvent) {
    e.preventDefault()
    if (pending || !draft.mood) return
    setPending(true)
    try {
      const entry = { ...draft, logDay: day }
      await save(entry, false, existing ? 'updated' : 'added')
      done(entry)
    } catch (err) {
      setError((err as Error).message)
      setPending(false)
    }
  }
  return (
    <form onSubmit={submit}>
      <h2>{existing ? 'Edit entry' : 'Log a day'}</h2>
      <label>
        Entry date (IST)
        <input
          type="date"
          required
          max={today}
          value={day}
          disabled={pending}
          onChange={(event) => setDay(event.target.value)}
        />
      </label>
      <div className="moods">
        {(['happy', 'neutral', 'bad'] as const).map((mood) => (
          <button
            key={mood}
            type="button"
            aria-pressed={draft.mood === mood}
            disabled={pending}
            onClick={() => {
              if (mood === draft.mood) return
              const { tags, durations } = prompts(mood)
              setDraft({
                ...draft,
                mood,
                tags: draft.tags.filter((t) => tags.includes(t)),
                duration: durations.includes(draft.duration) ? draft.duration : '',
              })
            }}
          >
            <MoodIcon mood={mood} />
            <span>
              {moodName(mood)}
              <small>
                {mood === 'happy'
                  ? full && !existing
                    ? '+1 bonus day'
                    : '+1 plant'
                  : mood === 'neutral'
                    ? '−1 plant'
                    : '−5 plants'}
              </small>
            </span>
          </button>
        ))}
      </div>
      {draft.mood && (
        <>
          <fieldset disabled={pending}>
            {form.fields.map(([key, label, placeholder], i) => {
              const props = {
                value: draft[key],
                onChange: (e: React.ChangeEvent<HTMLTextAreaElement | HTMLSelectElement>) =>
                  setDraft({ ...draft, [key]: e.target.value }),
              }
              return (
                <div key={key}>
                  <label>
                    {label}
                    {key === 'duration' ? (
                      <select {...props}>
                        <option value="">{placeholder}</option>
                        {form.durations.map((t) => (
                          <option key={t}>{t}</option>
                        ))}
                      </select>
                    ) : (
                      <textarea rows={2} maxLength={1600} placeholder={placeholder} {...props} />
                    )}
                  </label>
                  {i === 0 && (
                    <div className="category">
                      <strong>Tags</strong> <small>Choose any that fit</small>
                      <Tags
                        options={form.tags}
                        tags={draft.tags}
                        onChange={(tags) => setDraft({ ...draft, tags })}
                      />
                    </div>
                  )}
                </div>
              )
            })}
          </fieldset>
          <div className="save">
            {error && <p role="alert">{error}</p>}
            <button disabled={pending} type="submit" className="primary">
              <Check size={19} />
              {pending ? 'Saving…' : existing ? 'Save changes' : 'Save day'}
            </button>
          </div>
        </>
      )}
    </form>
  )
}

const date = (entry: Reflection) => shortDate(entryDay(entry))
function Duration({ time, mood }: { time: string; mood?: Mood }) {
  return (
    time && (
      <div className="duration">
        <Clock3 size={15} />
        {(mood ?? 'bad') !== 'bad' || time === times[0]
          ? time
          : 'Resolved in ' + time.toLowerCase()}
      </div>
    )
  )
}

function Archive({ period }: { period: Period }) {
  const [src, setSrc] = useState('')
  const [error, failed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    let url = ''
    getPhoto(Date.parse(period.ends), controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return
        url = URL.createObjectURL(blob)
        setSrc(url)
      })
      .catch(() => {
        if (!controller.signal.aborted) failed(true)
      })
    return () => {
      controller.abort()
      if (url) URL.revokeObjectURL(url)
    }
  }, [period.ends])
  return src ? (
    <a href={src} download={'The Roys-' + istDate(period.ends) + '.webp'}>
      <img width="100%" alt="Archived tree" src={src} />
      <Download size={16} /> {shortDate(period.starts)} – {shortDate(period.ends)}
    </a>
  ) : (
    <small>{error ? 'Could not load snapshot.' : 'Loading…'}</small>
  )
}

function Month({
  entries,
  selected,
  choose,
}: {
  entries: Reflection[]
  selected: string
  choose: (date: string) => void
}) {
  const today = istDate(new Date().toISOString())
  const [month, move] = useState(() => new Date(today.slice(0, 7) + '-01T00:00Z'))
  const day = (n: number, offset = 0) =>
    new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + offset, n))
  const days = new Map<string, Set<Mood>>()
  for (const entry of entries) {
    const key = entryDay(entry)
    if (!days.has(key)) days.set(key, new Set())
    days.get(key)!.add(entry.mood ?? 'bad')
  }
  const change = (offset: number) => {
    move(day(1, offset))
    if (selected) choose('')
  }
  return (
    <div className="month-view">
      <div className="row">
        <button className="icon" aria-label="Previous month" onClick={() => change(-1)}>
          <ChevronLeft />
        </button>
        <h3 aria-live="polite">
          {month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })}
        </h3>
        <button className="icon" aria-label="Next month" onClick={() => change(1)}>
          <ChevronRight />
        </button>
      </div>
      <div key={month.getTime()} className="dates-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((name) => (
          <small key={name}>{name}</small>
        ))}
        {Array.from({ length: day(0, 1).getUTCDate() }, (_, i) => {
          const iso = day(i + 1)
            .toISOString()
            .slice(0, 10)
          const moods = Array.from(days.get(iso) ?? [])
          return (
            <button
              key={iso}
              style={i === 0 ? { gridColumnStart: 1 + month.getUTCDay() } : undefined}
              aria-current={today === iso ? 'date' : undefined}
              aria-pressed={iso === selected}
              aria-label={[shortDate(iso), ...moods.map(moodName)].join(', ')}
              onClick={() => choose(iso === selected ? '' : iso)}
            >
              {i + 1}
              <span>
                {moods.map((m) => (
                  <MoodIcon key={m} mood={m} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function LogSearch({
  periods,
  entries,
  show,
}: {
  periods: Period[]
  entries: Reflection[]
  show: (entry: Reflection) => void
}) {
  const [query, set] = useState(filters)
  const [expanded, expand] = useState(false)
  const visible = filterEntries(entries, query)
  const change = (patch: Partial<typeof query>) => set((prev) => ({ ...prev, ...patch }))
  const filtered = JSON.stringify(query) !== JSON.stringify(filters())
  const extra = [query.scope !== 'all', query.from, query.to, query.duration, ...query.tags].filter(
    Boolean,
  ).length
  return (
    <div className="log-layout">
      <div>
        <Month
          entries={entries}
          selected={query.from === query.to ? query.from : ''}
          choose={(date) => change({ from: date, to: date })}
        />
        {!!periods.length && (
          <details>
            <summary>Saved tree photos</summary>
            {periods.map((period) => (
              <Archive key={period.ends} period={period} />
            ))}
          </details>
        )}
      </div>
      <div className="results">
        <div className="search-tools">
          <label className="search-field glass">
            <Search size={18} />
            <input
              aria-label="Search entries"
              value={query.text}
              onChange={(e) => change({ text: e.target.value })}
              placeholder="Search entries…"
              type="search"
            />
          </label>
          <button className="glass pill" aria-expanded={expanded} onClick={() => expand(!expanded)}>
            <SlidersHorizontal size={16} />
            Filters{extra > 0 ? ' (' + extra + ')' : ''}
          </button>
        </div>
        <div className="mood-filter">
          {(['', 'happy', 'neutral', 'bad'] as const).map((mood) => (
            <button key={mood} aria-pressed={query.mood === mood} onClick={() => change({ mood })}>
              {mood && <MoodIcon mood={mood} />}
              {mood ? moodName(mood) + (mood === 'neutral' ? '' : 's') : 'All'}
            </button>
          ))}
        </div>
        {query.from && query.from === query.to && (
          <button className="chosen-day" onClick={() => change({ from: '', to: '' })}>
            {shortDate(query.from)} <X size={15} />
          </button>
        )}
        {expanded && (
          <div className="filter-sheet glass">
            <div className="form-columns">
              <label>
                Search in
                <select
                  value={query.scope}
                  onChange={(e) => change({ scope: e.target.value as keyof typeof fields })}
                >
                  {Object.entries(fields).map(([key, value]) => (
                    <option key={key} value={key}>
                      {value}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Duration
                <select
                  value={query.duration}
                  onChange={(e) => change({ duration: e.target.value })}
                >
                  <option value="">Any duration</option>
                  {Array.from(new Set(['Resolved', ...times, ...happyTimes, 'Not recorded'])).map(
                    (t) => (
                      <option key={t}>{t}</option>
                    ),
                  )}
                </select>
              </label>
              <label>
                From
                <input
                  type="date"
                  value={query.from}
                  max={query.to || undefined}
                  onChange={(e) => change({ from: e.target.value })}
                />
              </label>
              <label>
                To
                <input
                  type="date"
                  value={query.to}
                  min={query.from || undefined}
                  onChange={(e) => change({ to: e.target.value })}
                />
              </label>
            </div>
            <strong>Tags</strong> <small>Match all selected</small>
            <Tags
              options={[...categories, 'Untagged']}
              tags={query.tags}
              onChange={(tags) =>
                change({
                  tags:
                    tags.at(-1) === 'Untagged'
                      ? ['Untagged']
                      : tags.filter((t) => t !== 'Untagged'),
                })
              }
            />
          </div>
        )}
        <div className="result-count row">
          <small aria-live="polite">
            {visible.length} {visible.length === 1 ? 'entry' : 'entries'}
          </small>
          {filtered && <button onClick={() => set(filters())}>Clear filters</button>}
          <select
            aria-label="Sort entries"
            value={query.sort}
            onChange={(e) => change({ sort: e.target.value })}
          >
            <option>Newest first</option>
            <option>Oldest first</option>
          </select>
        </div>
        {!visible.length && (
          <div className="no-results glass">
            <Flower2 />
            <p>
              {query.from && query.to && query.from > query.to
                ? 'Choose a start date before the end date.'
                : entries.length
                  ? 'No entries match these filters.'
                  : 'Your first entry will appear here.'}
            </p>
          </div>
        )}
        <div className="cards">
          {visible.map((r) => (
            <button key={r.id} className="glass card" onClick={() => show(r)}>
              <div className="row">
                <time>{date(r)}</time>
                <span className="day-name">
                  <MoodIcon mood={r.mood} />
                  {moodName(r.mood)}
                </span>
              </div>
              <h3>{r.reason.trim() || moodName(r.mood)}</h3>
              <Duration time={r.duration} mood={r.mood} />
              {!!r.tags.length && <Tags tags={r.tags} />}
              {r.lesson.trim() && (
                <div className="excerpt">
                  <b>
                    {r.mood === 'happy'
                      ? 'Again someday'
                      : r.mood === 'neutral'
                        ? 'Tomorrow'
                        : 'Next time'}
                  </b>{' '}
                  {r.lesson}
                </div>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Journal({
  connect,
  entries,
  periods,
  show,
}: {
  entries: Reflection[]
  periods: Period[]
  connect: () => void
  show: (r: Reflection) => void
}) {
  return (
    <section className="journal-page">
      <div className="row log-title">
        <h1>
          <BookOpen aria-hidden />
          Our days
        </h1>
        <button className="pill glass" onClick={connect}>
          <Link2 size={17} aria-hidden />
          Sync devices
        </button>
      </div>
      <LogSearch entries={entries} periods={periods} show={show} />
    </section>
  )
}
export function Detail({
  entry,
  edit,
  close,
}: {
  entry: Reflection
  edit: () => void
  close: () => void
}) {
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function remove() {
    setPending(true)
    try {
      await save(entry, true, 'deleted')
      close()
    } catch (e) {
      setError((e as Error).message)
      setPending(false)
    }
  }
  if (confirm)
    return (
      <div className="detail">
        <h2>Delete this entry?</h2>
        <p>This will delete this log for both of you. You can’t undo this.</p>
        <div className="actions">
          <button disabled={pending} onClick={() => setConfirm(false)}>
            <ArrowLeft size={17} />
            Keep it
          </button>
          <button disabled={pending} className="danger" onClick={remove}>
            Delete entry
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
      </div>
    )
  return (
    <div className="detail">
      <span className="day-name">
        <MoodIcon mood={entry.mood} />
        {moodName(entry.mood)} · {date(entry)}
      </span>
      <h2>{entry.reason.trim() || moodName(entry.mood)}</h2>
      <Duration time={entry.duration} mood={entry.mood} />
      {!!entry.tags.length && <Tags tags={entry.tags} />}
      {prompts(entry.mood)
        .fields.slice(1)
        .map(
          ([key, label]) =>
            key !== 'duration' &&
            entry[key].trim() && (
              <div className="answer" key={key}>
                <strong>{label}</strong>
                <p>{entry[key]}</p>
              </div>
            ),
        )}
      <div className="actions">
        <button onClick={edit}>
          <Pencil size={16} />
          Edit entry
        </button>
        <button className="danger" onClick={() => setConfirm(true)}>
          <Trash2 size={16} />
          Delete
        </button>
      </div>
    </div>
  )
}
