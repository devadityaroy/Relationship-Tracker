import { gardenProgress, type Mood } from './days.ts'
export const bonusDays = (entries: readonly { mood?: Mood }[]) => gardenProgress(entries).bonus

// Keep the fifth day on display through the celebration. Replays never
// spend a second set of days or send the itinerary back to dinner.
export function dateCounter(bonus: number, seen: number) {
  const remainder = bonus % 5
  return remainder === 0 && earnedTrips(bonus) > seen ? 5 : remainder
}
// Each spread has three camera cues in the same location.
export const dates = [
  {
    title: 'Candlelight dinner',
    cell: 6,
    poses: ['Toast', 'Slow dance', 'Candle wishes'],
  },
  {
    title: 'Garden picnic',
    cell: 7,
    poses: ['Picnic pals', 'Big stretch', 'Bunny ears'],
  },
  {
    title: 'Sunset Beach',
    cell: 0,
    poses: ['One heart', 'Beach jump', 'Toes in sand'],
  },
  { title: 'China', cell: 1, poses: ['Wall wave', 'Rest stop', 'Back ride'] },
  {
    title: 'Japan',
    cell: 2,
    poses: ['Petal dance', 'Cherry cheeks', 'Fuji view'],
  },
  { title: 'Stargazing', cell: 8, poses: ['Look up', 'Make a wish', 'Moon hug'] },
  { title: 'France', cell: 3, poses: ['Paris kiss', 'Café break', 'Twirl'] },
  {
    title: 'Movie night',
    cell: 9,
    poses: ['Popcorn', 'Scared silly', 'Sleepyheads'],
  },
  {
    title: 'Greece',
    cell: 4,
    poses: ['Sea breeze', 'Blue steps', 'Jump for joy'],
  },
  {
    title: 'Baking together',
    cell: 10,
    poses: ['Mix it up', 'Taste test', 'Sweethearts'],
  },
  {
    title: 'Switzerland',
    cell: 5,
    poses: ['Snow angels', 'Warm hands', 'Peak peek'],
  },
  {
    title: 'Lantern festival',
    cell: 11,
    poses: ['Light it', 'Let go', 'Side by side'],
  },
] as const
export function itinerary(index: number) {
  const date = dates[index % dates.length]
  const cycle = Math.floor(index / dates.length)
  return { ...date, poses: date.poses.map((_, i) => date.poses[(i + cycle) % 3]) }
}
export const place = (index: number) => itinerary(index).title
export const earnedTrips = (bonus: number) => Math.floor(bonus / 5)
export const nextStop = (points: number) => place(earnedTrips(points))
export type Shot = (typeof dates)[number]['poses'][number]
export function seated(shot?: Shot) {
  return (
    !!shot &&
    (
      [
        'Toast',
        'Candle wishes',
        'Picnic pals',
        'Toes in sand',
        'Rest stop',
        'Fuji view',
        'Look up',
        'Make a wish',
        'Café break',
        'Popcorn',
        'Scared silly',
        'Sleepyheads',
        'Blue steps',
        'Taste test',
        'Warm hands',
        'Side by side',
      ] as Shot[]
    ).includes(shot)
  )
}

export const takeLength = 4.15
export function dateCue(t: number) {
  const pose = Math.min(2, Math.floor(t / takeLength))
  const local = t - pose * takeLength
  return { pose, local }
}

// A single clock owns the invitation, the journey, arrival, three
// exposures and the album. Nothing depends on wall-clock timeouts.
export const departureLength = 7.52
export const driveLength = 8.7
export const arrivalLength = 5.1
export const leadIn = departureLength + driveLength + arrivalLength
export const albumAt = leadIn + takeLength * 3
export const filmLength = albumAt + 4.6
export function filmCue(t: number) {
  if (t < departureLength) return { pose: -3, local: t }
  if (t < departureLength + driveLength) return { pose: -2, local: t - departureLength }
  if (t < leadIn) return { pose: -1, local: t - departureLength - driveLength }
  if (t >= albumAt) return { pose: 3, local: t - albumAt }
  return dateCue(t - leadIn)
}
