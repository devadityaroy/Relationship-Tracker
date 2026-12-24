import { useEffect, useState } from 'react'
import {
  Cloud,
  CloudFog,
  CloudRain,
  CloudSun,
  Sun,
  Snowflake,
  Wind,
  MapPin,
  ChevronDown,
} from 'lucide-react'
import { CloudLightning, Moon, LocateFixed, CloudMoon } from 'lucide-react'
import {
  sunAt,
  weatherKind,
  atmosphere,
  conditions,
  skies,
  type Kind,
  type Sky,
  type Conditions,
} from './sky'

export const cities = {
  Chennai: [13.08, 80.27],
  Madurai: [9.93, 78.12],
  Coimbatore: [11.02, 76.96],
  Puducherry: [11.94, 79.81],
  Bengaluru: [12.97, 77.59],
  Delhi: [28.61, 77.21],
  Mumbai: [19.08, 72.88],
  Kolkata: [22.57, 88.36],
  Hyderabad: [17.39, 78.49],
  Kochi: [9.93, 76.27],
  Thiruvananthapuram: [8.52, 76.94],
  Pune: [18.52, 73.86],
  Ahmedabad: [23.02, 72.57],
  Jaipur: [26.91, 75.79],
  Lucknow: [26.85, 80.95],
  Srinagar: [34.08, 74.8],
  Guwahati: [26.14, 91.74],
  Shillong: [25.58, 91.89],
  Bhopal: [23.26, 77.41],
  Bhubaneswar: [20.3, 85.82],
  Visakhapatnam: [17.69, 83.22],
  Chandigarh: [30.73, 76.78],
  Panaji: [15.49, 73.83],
  Patna: [25.59, 85.14],
}
type City = keyof typeof cities
type Place = City | [number, number]
const local = 'My location'
function savedPlace(): Place {
  const saved = localStorage.getItem('sorries.city') as City
  if (saved && Object.hasOwn(cities, saved)) return saved
  if (saved && /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/.test(saved)) {
    const [lat, lon] = saved.split(',').map(Number)
    if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) return [lat, lon]
  }
  return 'Chennai'
}

type Preview = { sky: Sky; kind: Kind }
export function useWeather(now: number) {
  const [place, setPlace] = useState<Place>(savedPlace)
  const [preview, setPreview] = useState<Preview | null>(null)
  const city = typeof place === 'string' ? place : local
  const [latitude, longitude] = typeof place === 'string' ? cities[place] : place
  const [current, set] = useState<Conditions | null>(null)
  const [offline, flag] = useState(false)
  useEffect(() => {
    localStorage.setItem('sorries.city', String(place))
    const controller = new AbortController()
    set(null)
    flag(false)
    let next: number
    let due = 0
    let busy = false
    async function refresh() {
      if (busy) return
      busy = true
      clearTimeout(next)
      try {
        const res = await fetch(
          'https://api.open-meteo.com/v1/forecast?latitude=' +
            latitude +
            '&longitude=' +
            longitude +
            '&current=temperature_2m,weather_code,wind_speed_10m,precipitation,cloud_cover,wind_gusts_10m,relative_humidity_2m&timezone=auto',
          {
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
            referrerPolicy: 'no-referrer',
          },
        )
        const data = await res.json()
        if (
          !res.ok ||
          !Number.isFinite(data.current?.temperature_2m) ||
          !Number.isFinite(data.current?.weather_code)
        )
          throw Error()
        if (controller.signal.aborted) return
        set(data.current)
        flag(false)
        due = Date.now() + 900000
      } catch {
        if (controller.signal.aborted) return
        set(null)
        flag(true)
        due = Date.now() + 120000
      } finally {
        busy = false
        if (!controller.signal.aborted) next = window.setTimeout(refresh, due - Date.now())
      }
    }
    const resume = () => {
      if (!document.hidden && Date.now() >= due) void refresh()
    }
    void refresh()
    document.addEventListener('visibilitychange', resume)
    window.addEventListener('online', refresh)
    return () => {
      controller.abort()
      clearTimeout(next)
      document.removeEventListener('visibilitychange', resume)
      window.removeEventListener('online', refresh)
    }
  }, [latitude, longitude, place])
  const solar = sunAt(now, latitude, longitude)
  const live = current ? weatherKind(current) : null
  const sky = preview?.sky ?? solar.sky
  const kind = preview?.kind ?? live ?? 'Clear'
  const wind = preview
    ? kind === 'Blizzard'
      ? 70
      : kind === 'Windy'
        ? 42
        : 10
    : (current?.wind_speed_10m ?? 6)
  const light = atmosphere(
    kind,
    sky,
    preview ? 0 : (current?.cloud_cover ?? 0),
    preview
      ? { Dawn: 0, Morning: 17, Day: 60, Afternoon: 14, Dusk: -2, Night: -30 }[sky]
      : solar.elevation,
  )
  const Icon = light.snow
    ? Snowflake
    : light.storm
      ? CloudLightning
      : light.rain
        ? CloudRain
        : kind === 'Fog'
          ? CloudFog
          : kind === 'Overcast'
            ? Cloud
            : kind === 'Windy'
              ? Wind
              : kind === 'Partly cloudy'
                ? light.night
                  ? CloudMoon
                  : CloudSun
                : light.night
                  ? Moon
                  : Sun
  const temperature = current ? Math.round(current.temperature_2m) + '°C' : ''
  function choose(value: Place) {
    setPreview(null)
    setPlace(value)
  }
  return {
    city,
    choose,
    current,
    Icon,
    offline,
    temperature,
    wind,
    kind,
    sky,
    light,
    preview,
    setPreview,
    live,
    liveSky: solar.sky,
  }
}
export type Weather = ReturnType<typeof useWeather>
export function WeatherButton({ weather: w, open }: { weather: Weather; open: () => void }) {
  return (
    <button className="weather glass" onClick={open} aria-label={'Weather in ' + w.city}>
      <w.Icon size={25} />
      <span>
        {w.preview ? 'Preview' : (w.live ?? w.sky)}
        {w.temperature && !w.preview && (
          <>
            <span className="separator"> · </span>
            <span>{w.temperature}</span>
          </>
        )}
      </span>
      <ChevronDown size={16} />
    </button>
  )
}
export function WeatherPanel({ weather: w, close }: { weather: Weather; close: () => void }) {
  const [sky, setSky] = useState(w.sky)
  const [kind, setKind] = useState(w.kind)
  const [locating, locate] = useState(false)
  const [error, setError] = useState('')
  function nearby() {
    function failed() {
      locate(false)
      setError('Location unavailable. Allow access in your browser or choose a city.')
    }
    if (!navigator.geolocation) return failed()
    setError('')
    locate(true)
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        w.choose([Number(coords.latitude.toFixed(2)), Number(coords.longitude.toFixed(2))])
        locate(false)
      },
      failed,
      { timeout: 10000, maximumAge: 300000 },
    )
  }
  return (
    <div className="weather-panel">
      <h2>Forest weather</h2>
      <div className="forecast">
        <h3>
          {w.liveSky} · {w.city}
        </h3>
        {w.current ? (
          <small>
            {w.temperature} · {w.live} · <Wind size={16} /> {Math.round(w.current.wind_speed_10m)}{' '}
            km/h · {w.current.time.slice(11)} local
          </small>
        ) : (
          <small>
            {w.offline
              ? 'Weather unavailable. The light still follows the sun.'
              : 'Checking weather…'}
          </small>
        )}
      </div>
      <label>
        <MapPin size={15} /> Location
        <select
          aria-label="Location"
          value={w.city}
          disabled={locating}
          onChange={(e) => {
            setError('')
            w.choose(e.target.value as City)
          }}
        >
          {w.city === local && <option>{local}</option>}
          {Object.keys(cities)
            .sort()
            .map((c) => (
              <option key={c}>{c}</option>
            ))}
        </select>
      </label>
      <button className="nearby" disabled={locating} onClick={nearby}>
        <LocateFixed size={17} />
        {locating ? 'Locating…' : 'Use my location'}
      </button>
      {error && <p role="alert">{error}</p>}
      <small>
        Approximate coordinates are saved on this device and sent to{' '}
        <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
          Open-Meteo
        </a>{' '}
        every 15 minutes.
      </small>
      <div className="sky-preview">
        <label>
          Time of day
          <select
            aria-label="Time of day"
            value={sky}
            onChange={(e) => setSky(e.target.value as Sky)}
          >
            {skies.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Weather
          <select
            aria-label="Weather"
            value={kind}
            onChange={(e) => setKind(e.target.value as Kind)}
          >
            {conditions.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="sky-actions">
        <button
          className="glass pill"
          onClick={() => {
            w.setPreview({ sky, kind })
            close()
          }}
        >
          Preview scene
        </button>
        <button
          className="primary"
          onClick={() => {
            w.setPreview(null)
            close()
          }}
        >
          {w.preview ? 'Back to live' : 'Use live sky'}
        </button>
      </div>
    </div>
  )
}
