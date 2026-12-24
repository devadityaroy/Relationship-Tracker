import { DAY } from './cycle.ts'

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
