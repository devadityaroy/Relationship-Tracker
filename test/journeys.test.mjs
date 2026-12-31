import assert from 'node:assert/strict'
import test from 'node:test'
import { bonusDays, earnedTrips, itinerary, dates, nextStop, seated } from '../src/journeys.ts'

const happy = (n) => Array.from({ length: n }, () => ({ mood: 'happy' }))
test('restoring missing plants neither spends nor earns extra days', () => {
  const log = [...happy(4), { mood: 'bad' }, ...happy(5)]
  assert.equal(bonusDays(log), 4)
  assert.equal(bonusDays([...log, ...happy(1)]), 5)
  assert.equal(bonusDays([...log, { mood: 'bad' }, ...happy(7)]), 6)
})
test('every five full-room happy entries earns a date and three distinct photo cues', () => {
  const shots = new Set()
  for (let i = 0; i < dates.length; i++) {
    const count = 5 * (i + 1)
    assert.equal(earnedTrips(count - 1), i)
    assert.equal(earnedTrips(count), i + 1)
    assert.equal(nextStop(count - 1), itinerary(i).title)
    for (const shot of itinerary(i).poses) shots.add(shot)
  }
  assert.equal(shots.size, dates.length * 3)
  assert.ok([...shots].some(seated))
  assert.ok([...shots].some((s) => !seated(s)))
  assert.equal(itinerary(2).title, 'Sunset Beach')
  assert.equal(itinerary(3).title, 'China')
  assert.equal(itinerary(4).title, 'Japan')
  assert.notDeepEqual(itinerary(dates.length).poses, itinerary(0).poses)
})

import { filmCue, filmLength, leadIn, albumAt, takeLength } from '../src/journeys.ts'
import { rewards, collection } from '../src/rewards.ts'
test('Every date goes from sofa to road trip to arrival, exposes three prints, then opens the album', () => {
  for (const rate of [10, 24, 30, 60, 120]) {
    const sequence = [],
      prints = []
    for (let tick = 0; tick < filmLength * rate; tick++) {
      const { pose, local } = filmCue(tick / rate)
      assert.ok(local >= 0)
      if (pose !== sequence.at(-1)) sequence.push(pose)
      if (pose >= 0 && pose < 3 && local >= 2.25 && prints.length === pose) prints.push(pose)
    }
    assert.deepEqual(sequence, [-3, -2, -1, 0, 1, 2, 3])
    assert.deepEqual(prints, [0, 1, 2])
  }
  assert.equal(filmCue(leadIn).pose, 0)
  assert.equal(filmCue(albumAt).pose, 3)
  for (let i = 0; i < 3; i++) assert.equal(filmCue(leadIn + i * takeLength + 2.25).pose, i)
})
test('Distinct shared milestones unlock garden illustrations and date stamps', () => {
  const all = collection(150, 12)
  assert.equal(new Set([...rewards, ...all].map((a) => a.id)).size, 50)
  assert.equal(all.filter((s) => s.unlocked).length, 37)
  assert.equal(collection(500, 36).filter((s) => s.unlocked).length, 43)
  assert.ok(collection(0, 0).every((s) => !s.unlocked))
  assert.equal(collection(2, 1).filter((s) => s.unlocked).length, 2)
})

import { dateCounter } from '../src/journeys.ts'
test('Every celebration resets only the visible count and advances the route', () => {
  for (let i = 0; i < 24; i++) {
    const bonus = i * 5
    for (let j = 0; j <= 5; j++) assert.equal(dateCounter(bonus + j, i), j)
    assert.equal(dateCounter(bonus + 5, i + 1), 0)
    assert.equal(nextStop(bonus + 5), itinerary(i + 1).title)
  }
})
test('Neutral costs one plant, keeps the current bonus and requires a recovery day', () => {
  const days = [...happy(9), { mood: 'neutral' }]
  assert.equal(bonusDays(days), 9)
  assert.equal(bonusDays([...days, ...happy(1)]), 9)
  assert.equal(bonusDays([...days, ...happy(2)]), 10)
})

import { gardenProgress } from '../src/days.ts'
test('Editing or deleting a redeemed day cannot spend it twice or erase a completed date', () => {
  const log = happy(10).map((day, index) => ({
    ...day,
    date: '2026-12-20T00:00:00Z',
    id: String(index),
  }))
  const { through } = gardenProgress(log.slice(0, 5))
  assert.equal(through.id, '4')
  const passport = { trips: 1, through }
  const shorter = log.filter((entry) => entry.id !== '4')
  const earned = gardenProgress(shorter, passport)
  assert.equal(earned.bonus, 10)
  assert.equal(earned.through.id, '9')
  assert.equal(dateCounter(earned.bonus, 1), 5)
  const edit = log.map((entry, i) => (i === 4 ? { ...entry, mood: 'neutral' } : entry))
  const replay = gardenProgress(edit, passport)
  assert.equal(replay.plants, 16)
  assert.equal(replay.bonus, 9)
  assert.equal(replay.through.id, '4')
  assert.equal(gardenProgress(log.slice(0, 7), { trips: 1 }).bonus, 7)
  assert.equal(gardenProgress(log.slice(0, 3), { trips: 1 }).bonus, 5)
})
