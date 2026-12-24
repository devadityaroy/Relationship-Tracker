import test from 'node:test'
import assert from 'node:assert/strict'
import { atmosphere, sunAt, weatherKind } from '../src/sky.ts'

test('The sun follows the selected coordinates across time zones and seasons', () => {
  const sky = (time) => sunAt(Date.parse('2026-12-22T' + time + ':00+05:30'), 13.08, 80.27).sky
  assert.deepEqual(['04:00', '06:25', '08:30', '12:00', '15:30', '17:45', '20:20'].map(sky), [
    'Night',
    'Dawn',
    'Morning',
    'Day',
    'Afternoon',
    'Dusk',
    'Night',
  ])
  const noon = Date.parse('2026-12-22T06:30:00Z')
  assert.equal(sunAt(noon, 40.71, -74).sky, 'Night')
  assert.equal(sunAt(noon, 86, 80).sky, 'Night')
  assert.equal(sunAt(noon, -86, 80).sky, 'Day')
})
test('Weather codes distinguish rain, ice and high winds', () => {
  const describe = (weather_code, extra = {}) =>
    weatherKind({
      weather_code,
      wind_speed_10m: 5,
      wind_gusts_10m: 8,
      relative_humidity_2m: 60,
      precipitation: 0,
      ...extra,
    })
  assert.deepEqual(
    [0, 1, 3, 45, 53, 57, 61, 65, 67, 71, 75, 81, 82, 85, 86, 95, 96, 99].map((code) =>
      describe(code),
    ),
    [
      'Clear',
      'Partly cloudy',
      'Overcast',
      'Fog',
      'Drizzle',
      'Freezing rain',
      'Rain',
      'Downpour',
      'Freezing rain',
      'Snow',
      'Heavy snow',
      'Rain',
      'Downpour',
      'Snow',
      'Heavy snow',
      'Thunderstorm',
      'Hail',
      'Hail',
    ],
  )
  assert.equal(describe(75, { wind_gusts_10m: 72 }), 'Blizzard')
  assert.equal(describe(0, { relative_humidity_2m: 20 }), 'Dry')
  assert.equal(describe(2, { wind_speed_10m: 40 }), 'Windy')
})
test('Weather and time combine even in the dark', () => {
  assert.equal(atmosphere('Clear', 'Night', 0, -30).plate, 'moonlight')
  assert.equal(atmosphere('Clear', 'Dawn', 0, -2).plate, 'twilight')
  assert.equal(atmosphere('Blizzard', 'Night', 100, -30).plate, 'winter')
  assert.equal(atmosphere('Thunderstorm', 'Night', 100, -30).storm, true)
  assert.ok(
    atmosphere('Snow', 'Night', 100, -30).brightness <
      atmosphere('Snow', 'Day', 100, 40).brightness,
  )
})
