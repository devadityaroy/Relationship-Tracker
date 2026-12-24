export type Conditions = {
  temperature_2m: number
  weather_code: number
  wind_speed_10m: number
  wind_gusts_10m: number
  relative_humidity_2m: number
  precipitation: number
  cloud_cover: number
  time: string
}

export const skies = ['Dawn', 'Morning', 'Day', 'Afternoon', 'Dusk', 'Night'] as const
export type Sky = (typeof skies)[number]
export const conditions = [
  'Clear',
  'Dry',
  'Windy',
  'Partly cloudy',
  'Overcast',
  'Fog',
  'Drizzle',
  'Rain',
  'Downpour',
  'Freezing rain',
  'Thunderstorm',
  'Hail',
  'Snow',
  'Heavy snow',
  'Blizzard',
] as const
export type Kind = (typeof conditions)[number]

// Solar position from UTC and coordinates, independent of the device time zone.
// The fractional-year approximation also works when the sun never sets or rises.
export function sunAt(now: number, lat: number, lon: number) {
  const day = new Date(now)
  const start = Date.UTC(day.getUTCFullYear(), 0, 1)
  const year = Date.UTC(day.getUTCFullYear() + 1, 0, 1) - start
  const g = (2 * Math.PI * (now - start - 43200000)) / year
  const { cos, sin } = Math
  const equation =
    229.18 *
    (0.000075 +
      0.001868 * cos(g) -
      0.032077 * sin(g) -
      0.014615 * cos(2 * g) -
      0.040849 * sin(2 * g))
  const decl =
    0.006918 -
    0.399912 * cos(g) +
    0.070257 * sin(g) -
    0.006758 * cos(2 * g) +
    0.000907 * sin(2 * g) -
    0.002697 * cos(3 * g) +
    0.00148 * sin(3 * g)
  const rad = Math.PI / 180
  const minutes = ((now % 86400000) / 60000 + equation + 4 * lon + 1440) % 1440
  const elevation =
    Math.asin(
      sin(lat * rad) * sin(decl) + cos(lat * rad) * cos(decl) * cos((minutes / 4 - 180) * rad),
    ) / rad
  const sky: Sky =
    elevation < -7
      ? 'Night'
      : elevation < 5
        ? minutes < 720
          ? 'Dawn'
          : 'Dusk'
        : minutes < 600
          ? 'Morning'
          : minutes < 810
            ? 'Day'
            : 'Afternoon'
  return { sky, elevation }
}

// WMO codes distinguish showers, frozen precipitation and thunderstorms.
// Blizzard is a visual approximation for heavy snow with high winds.
export function weatherKind(c: Conditions): Kind {
  const code = c.weather_code
  if (code === 96 || code === 99) return 'Hail'
  if (code >= 95) return 'Thunderstorm'
  if ([75, 86].includes(code))
    return c.wind_speed_10m >= 56 || c.wind_gusts_10m >= 65 ? 'Blizzard' : 'Heavy snow'
  if ([71, 73, 77, 85].includes(code)) return 'Snow'
  if ([56, 57, 66, 67].includes(code)) return 'Freezing rain'
  if ([65, 82].includes(code) || c.precipitation >= 2) return 'Downpour'
  if ([51, 53, 55].includes(code)) return 'Drizzle'
  if (code >= 61 || c.precipitation > 0) return 'Rain'
  if (code === 45 || code === 48) return 'Fog'
  if (c.wind_speed_10m >= 32) return 'Windy'
  if (code === 3) return 'Overcast'
  if (c.relative_humidity_2m < 30) return 'Dry'
  return code === 0 ? 'Clear' : 'Partly cloudy'
}

export function atmosphere(kind: Kind, sky: Sky, clouds: number, elevation: number) {
  const snow = ['Snow', 'Heavy snow', 'Blizzard'].includes(kind)
  const storm = kind === 'Thunderstorm' || kind === 'Hail'
  const rain = storm || ['Drizzle', 'Rain', 'Downpour', 'Freezing rain'].includes(kind)
  const night = sky === 'Night'
  const twilight = sky === 'Dusk' || sky === 'Dawn'
  const grey = rain || kind === 'Fog' || kind === 'Overcast' || clouds > 86
  const plate = snow
    ? 'winter'
    : grey
      ? 'rain'
      : night
        ? 'moonlight'
        : twilight
          ? 'twilight'
          : 'sunlight'
  const lowSun = Math.max(0, Math.min(1, (34 - elevation) / 29))
  const warmth = night ? 0 : twilight ? 0.22 : (sky === 'Afternoon' ? 0.09 : 0) + lowSun * 0.22
  const brightness =
    night && (snow || grey)
      ? 0.44
      : storm
        ? 0.69
        : twilight && (snow || grey)
          ? 0.8
          : 1 - clouds * 0.00085 - (night ? 0 : lowSun * 0.05)
  return { snow, storm, rain, night, twilight, plate, warmth, brightness }
}
