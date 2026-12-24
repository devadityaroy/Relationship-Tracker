// PostgreSQL is authoritative for the start and end of each renewal period.
export const FULL = 12
export const DAY = 86400000
export function seasonAt(now: number) {
  const month = new Date(now + 330 * 60000).getUTCMonth() + 1
  return month <= 2
    ? 'Winter'
    : month <= 5
      ? 'Pre-monsoon'
      : month <= 9
        ? 'Monsoon'
        : 'Post-monsoon'
}
export type Cycle = { previous: number; renewal: number }
export function cycleAt<T extends { date: string }>(all: T[], cycle: Cycle, now: number) {
  const finished = cycle.renewal > 0 && cycle.renewal <= now
  const start = finished ? cycle.renewal : cycle.previous
  const active = all.filter((item) => Date.parse(item.date) >= start)
  const end = finished ? 0 : cycle.renewal
  return { active, start, end, remaining: Math.max(0, end - now) }
}
export function countdown(ms: number, detail = false) {
  const minutes = Math.ceil(ms / 60000)
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor(minutes / 60) % 24
  if (detail) return [days + 'd', hours + 'h', (minutes % 60) + 'm'].join(' ')
  return days ? days + 'd' : hours ? hours + 'h' : minutes + 'm'
}
