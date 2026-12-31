import { DAY } from './cycle.ts'
import { dates } from './journeys.ts'
import { species } from './pots.ts'

export type ProgressRecord = {
  logs: number
  since: string
  quiet: number
  sampled: string
  received: number
}
export const rewards = [
  {
    id: 'lights',
    title: 'First roots',
    goal: 'Save your first entry',
    gift: 'Fairy lights',
    logs: 1,
  },
  {
    id: 'wings',
    title: 'Taking stock',
    goal: 'Save 3 entries',
    gift: 'Blue butterflies',
    logs: 3,
  },
  {
    id: 'hearts',
    title: 'Half a dozen',
    goal: 'Save 6 entries',
    gift: 'Floating hearts',
    logs: 6,
  },
  {
    id: 'stars',
    title: 'A full season',
    goal: 'Save 12 entries',
    gift: 'Meteor shower',
    logs: 12,
  },
  {
    id: 'glow',
    title: 'A quiet week',
    goal: '7 days between entries',
    gift: 'Honey lanterns',
    quiet: 1,
  },
  {
    id: 'bow',
    title: 'A month of calm',
    goal: '1 month between entries',
    gift: 'Velvet bows',
    quiet: 2,
  },
  {
    id: 'aurora',
    title: 'A quiet season',
    goal: '3 months between entries',
    gift: 'Northern lights',
    quiet: 3,
  },
] as const
export type Reward = (typeof rewards)[number]['id']

export function anniversary(start: number, months: number) {
  const offset = 330 * 60000
  const local = new Date(start + offset)
  const day = local.getUTCDate()
  local.setUTCMonth(local.getUTCMonth() + months, 1)
  const last = new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 0)).getUTCDate()
  local.setUTCDate(Math.min(day, last))
  return local.getTime() - offset
}

export function milestones(stats: ProgressRecord, now: number) {
  const start = Date.parse(stats.since)
  const elapsed = Math.max(0, Date.parse(stats.sampled) + now - stats.received - start)
  const ends = [start + 7 * DAY, anniversary(start, 1), anniversary(start, 3)]
  return rewards.map((item) => {
    if ('logs' in item)
      return {
        ...item,
        unlocked: stats.logs >= item.logs,
        ratio: Math.min(1, stats.logs / item.logs),
        status: Math.min(stats.logs, item.logs) + ' / ' + item.logs,
      }
    const end = ends[item.quiet - 1]
    const unlocked = stats.quiet >= item.quiet || elapsed >= end - start
    const days = Math.ceil((end - start - elapsed) / DAY)
    return {
      ...item,
      unlocked,
      ratio: unlocked ? 1 : elapsed / (end - start),
      status: days === 1 ? '1 day left' : days + ' days left',
    }
  })
}

// Passport and journal counters are both high-water marks kept by the shared
// home. Editing a past entry never takes a stamp back out of the collection.
const keepsakes = [
  ['Handwritten', 8, 'entries'],
  ['A full chapter', 16, 'entries'],
  ['Love letters', 28, 'entries'],
  ['Sunday papers', 52, 'entries'],
  ['A little novel', 120, 'entries'],
  ['Two hundred pages', 200, 'entries'],
  ['A year in ink', 365, 'entries'],
  ['Library for two', 500, 'entries'],
  ['Sunday drivers', 2, 'dates'],
  ['Three postcards', 3, 'dates'],
  ['Table for two', 6, 'dates'],
  ['Around the world', 12, 'dates'],
  ['Second honeymoon', 18, 'dates'],
  ['Two full albums', 24, 'dates'],
  ['Frequent flyers', 36, 'dates'],
] as const

export function collection(logs: number, trips: number) {
  const goals = [2, 4, 5, 7, 9, 10, 14, 18, 21, 25, 30, 40, 50, 75, 100, 150]
  return [
    ...keepsakes.map(([title, goal, unit], i) => ({
      title,
      id: 'keepsake-' + i,
      plant: -1,
      cell: -1,
      goal,
      unit,
      value: unit === 'entries' ? logs : trips,
    })),
    ...species.map((title, i) => ({
      title,
      id: 'leaf-' + i,
      plant: i,
      cell: -1,
      goal: goals[i],
      value: logs,
      unit: 'entries',
    })),
    ...dates.map(({ title, cell }, i) => ({
      title,
      id: 'date-' + i,
      plant: -1,
      cell,
      goal: i + 1,
      value: trips,
      unit: i ? 'dates' : 'date',
    })),
  ].map((item) => ({ ...item, unlocked: item.value >= item.goal }))
}
