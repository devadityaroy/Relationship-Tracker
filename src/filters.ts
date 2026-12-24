import { moodName, type Mood } from './days.ts'
import type { Reflection } from './store'
// IST is UTC+05:30 throughout the year. Date inputs use ISO days in every locale.
export const istDate = (iso: string) =>
  new Date(Date.parse(iso) + 330 * 60000).toISOString().slice(0, 10)
export const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
export { categories } from './days.ts'
export const fields = {
  all: 'All answers',
  reason: 'What happened',
  cause: 'Why it mattered',
  repair: 'Gratitude or support',
  lesson: 'Reflections',
}
export const filters = () => ({
  text: '',
  mood: '' as Mood | '',
  scope: 'all' as keyof typeof fields,
  tags: [] as string[],
  duration: '',
  from: '',
  to: '',
  sort: 'Newest first',
})
export function filterEntries(entries: Reflection[], query: ReturnType<typeof filters>) {
  const terms = query.text.trim().toLowerCase().split(/\s+/)
  const result = entries.filter((r) => {
    if (query.mood && query.mood !== (r.mood ?? 'bad')) return false
    const date = istDate(r.date)
    if ((query.from && date < query.from) || (query.to && date > query.to)) return false
    if (
      query.duration === 'Not recorded'
        ? !!r.duration
        : query.duration === 'Resolved'
          ? r.mood === 'happy' || !r.duration || r.duration === 'Still working on it'
          : query.duration && query.duration !== r.duration
    )
      return false
    if (!query.tags.every((t) => (t === 'Untagged' ? !r.tags.length : r.tags.includes(t))))
      return false
    const body =
      query.scope === 'all'
        ? [
            moodName(r.mood),
            r.reason,
            r.cause,
            r.repair,
            r.lesson,
            r.duration,
            ...r.tags,
            shortDate(r.date),
          ].join(' ')
        : (r[query.scope] ?? '')
    const content = body.toLowerCase()
    return terms.every((word) => content.includes(word))
  })
  return query.sort === 'Newest first' ? result.reverse() : result
}
