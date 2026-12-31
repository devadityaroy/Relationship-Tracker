export type Mood = 'happy' | 'neutral' | 'bad'
export const capacity = 16
export const moodName = (mood?: Mood) =>
  mood === 'happy' ? 'Happy day' : mood === 'neutral' ? 'Neutral' : 'Bad day'

// Server creation time and id are stable across edits, including changes to
// the displayed journal date. This matches the stream's (created, id) order.
export type Checkpoint = { date: string; id: string }
type LogDay = { mood?: Mood } & Partial<Checkpoint>
type PassportProgress = { trips: number; through?: Checkpoint }

export function gardenProgress(entries: readonly LogDay[], passport?: PassportProgress) {
  const redeemed = (passport?.trips ?? 0) * 5
  let plants = capacity,
    bonus = passport?.through ? redeemed : 0
  let through = passport?.through
  for (const { mood, date, id } of entries) {
    // All days affect plants, including days spent on earlier dates.
    if (mood !== 'happy') plants = Math.max(0, plants - (mood === 'neutral' ? 1 : 5))
    else if (plants < capacity) plants++
    else {
      const spent = passport?.through
      if (spent && date && id && (date < spent.date || (date === spent.date && id <= spent.id)))
        continue
      bonus++
      if (bonus % 5 === 0 && date && id) through = { date, id }
    }
  }
  // Older passports had only a date count. Recover the last completed
  // group, or start fresh after the last log if some were already removed.
  if (bonus < redeemed) {
    const last = entries.at(-1)
    through = last?.date && last.id ? { date: last.date, id: last.id } : { date: '', id: '' }
    bonus = redeemed
  }
  return { plants, bonus, through }
}
export const plantsAfter = (entries: readonly { mood?: Mood }[]) => gardenProgress(entries).plants

export const neutralTags = [
  'Routine',
  'Work',
  'Errands',
  'Time apart',
  'Rest',
  'A quiet moment',
  'Mixed feelings',
  'Family',
  'Other',
]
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
export const categories = [...new Set([...happyTags, ...neutralTags, ...badTags])]
