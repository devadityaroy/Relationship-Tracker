export type Mood = 'happy' | 'bad'
export const capacity = 16
export const moodName = (mood?: Mood) => (mood === 'happy' ? 'Happy day' : 'Bad day')

// The stream is sorted by creation time and id. Clamp at each step, so a
// happy entry at capacity never cancels a later loss or vice versa.
export function plantsAfter(entries: readonly { mood?: Mood }[]) {
  return entries.reduce(
    (n, entry) => (entry.mood === 'happy' ? Math.min(capacity, n + 1) : Math.max(0, n - 5)),
    capacity,
  )
}

export const badTags = [
  'Between us',
  'Other people',
  'Family',
  'Stress',
  'Miscommunication',
  'Distance',
  'Expectations',
  'Boundaries',
  'Trust',
  'Other',
]
export const happyTags = [
  'Quality time',
  'A little surprise',
  'Date night',
  'Laughter',
  'Affection',
  'Teamwork',
  'Celebration',
  'Family',
  'A quiet moment',
  'Other',
]
export const categories = [...new Set([...happyTags, ...badTags])]

// Column G stays compatible with the existing six-field Sheets protocol.
export function sheetTags(mood: Mood | undefined, tags: string[]) {
  return [moodName(mood), ...tags].join(', ')
}
export function readTags(labels: string, prior: Mood = 'bad') {
  const parts = labels
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
  const moods: string[] = parts.filter((t) => t === 'Happy day' || t === 'Bad day')
  const tags = parts.filter((t) => !moods.includes(t))
  if (moods.length > 1 || tags.some((t) => !categories.includes(t)))
    throw Error('Use one day type and the tags shown in the app, separated by commas.')
  const mood: Mood = !moods.length ? prior : moods[0] === 'Happy day' ? 'happy' : 'bad'
  return { mood, tags }
}
