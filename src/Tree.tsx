import { Grasses, DistantFlight } from './Meadow'
import { LandscapeArt, Clouds, Lanterns, Wildflowers } from './Forest.tsx'
import { Effects } from './Achievements'
import type { Reward } from './rewards'
import { useEffect, useState, useRef, memo, type CSSProperties } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
import type { Weather } from './Weather'
import type { Reflection } from './store'
import { FULL } from './cycle'

import { Dogwood } from './Dogwood'
import { Rabbits } from './Rabbits'
import type { Kind } from './sky'
const drift = Array.from(
  { length: 58 },
  (_, i) =>
    ({
      left: ((i * 47.755) % 96) + 2 + '%',
      top: ((i * 37.3) % 86) + 6 + '%',
      animationDuration: 7 + (i % 11) + 's',
      animationDelay: -((i * 13.57) % 17) + 's',
      '--shift': Math.sin(i) * 53 + 'px',
      '--size': 1 + (i % 4) + 'px',
    }) as CSSProperties,
)

const Air = memo(function Air({
  stage,
  kind,
  wind,
  motion,
  shedding,
}: {
  kind: Kind
  stage: number
  wind: number
  motion: boolean
  shedding: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    if (!motion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      return
    }
    const snow = ['Snow', 'Heavy snow', 'Blizzard'].includes(kind)
    const hail = kind === 'Hail'
    const rain = ['Rain', 'Drizzle', 'Downpour', 'Freezing rain', 'Thunderstorm', 'Hail'].includes(
      kind,
    )
    const blizzard = kind === 'Blizzard'
    const heavy = ['Heavy snow', 'Downpour', 'Thunderstorm', 'Hail'].includes(kind)
    const density = blizzard
      ? 520
      : heavy
        ? 310
        : kind === 'Drizzle'
          ? 64
          : rain
            ? 175
            : snow
              ? 120
              : 0
    if (!density && !stage && !shedding) {
      canvas.width = 0
      return
    }
    let animation = 0,
      last = performance.now()
    function size() {
      const scale = Math.min(1, 1024 / innerWidth, 820 / innerHeight)
      canvas.width = Math.round(innerWidth * scale)
      canvas.height = Math.round(innerHeight * scale)
    }
    size()
    const particles = Array.from({ length: shedding ? 135 : density }, (_, i) => ({
      x: shedding ? 0.5 + (Math.random() - 0.5) * 0.55 : Math.random(),
      y: shedding ? 0.22 + Math.random() * 0.35 : Math.random(),
      speed: 0.4 + Math.random() * 0.7,
      phase: i * 7.2,
    }))
    const petals = Array.from(
      {
        length:
          rain || snow || shedding ? 0 : Math.round((stage / FULL) * (innerWidth < 700 ? 14 : 28)),
      },
      (_, i) => ({
        x: Math.random(),
        y: Math.random(),
        phase: i * 2.34,
        spin: 1.2 + Math.random() * 1.1,
        scale: 0.45 + Math.random() ** 2 * 1.02,
        color: ['#fffde9', '#ffebbe', '#f3e5ff', '#faf5ff'][i % 4],
      }),
    )
    function frame(now: number) {
      const dt = Math.min(0.06, (now - last) / 1000)
      last = now
      const { width, height } = canvas
      ctx.clearRect(0, 0, width, height)
      // A tumbling petal presents a narrower profile as it turns edge on.
      for (const p of petals) {
        const t = now * 0.001,
          phase = p.phase + t * p.spin
        p.y += dt * (0.044 * p.scale + 0.016 + 0.009 * Math.sin(phase))
        p.x += dt * (0.013 + Math.min(wind, 35) * 0.0006 + 0.057 * Math.sin(phase * 0.68))
        if (p.y > 1.03 || p.x > 1.05) {
          p.y = -0.025
          p.x = Math.random() * 0.99 - 0.08
        }
        const size = p.scale * (width < 600 ? 7 : 10)
        ctx.save()
        ctx.translate(p.x * width, p.y * height)
        ctx.rotate(phase * 0.5 + 0.75 * Math.sin(phase))
        ctx.scale(size, size * (0.16 + 0.84 * Math.abs(Math.cos(phase * 0.89))))
        ctx.globalAlpha =
          Math.max(0, Math.min(0.9, p.y * 10, (1 - p.y) * 7)) * (0.5 + 0.38 * p.scale)

        ctx.beginPath()
        ctx.moveTo(-1, 0.12)
        ctx.bezierCurveTo(-0.2, -0.08, 0.24, -0.93, 1, -0.23)
        ctx.bezierCurveTo(0.58, 0.53, -0.28, 0.77, -1, 0.12)
        ctx.fillStyle = p.color
        ctx.fill()
        ctx.beginPath()
        ctx.moveTo(-0.96, 0.13)
        ctx.quadraticCurveTo(0.3, 0.26, 0.95, -0.23)

        ctx.restore()
      }
      for (const p of particles) {
        const ice = hail && !shedding && p.phase % 3 < 1
        const streak = rain && !shedding && !ice
        const v = shedding
          ? 0.26
          : rain
            ? kind === 'Drizzle'
              ? 0.58
              : heavy
                ? 1.7
                : 1.2
            : blizzard
              ? 0.46
              : 0.135
        p.y += v * dt * p.speed
        const gust = 0.75 + Math.sin(now * 0.0016) * 0.24
        const vx = (blizzard ? 0.9 : wind * 0.003) * gust + Math.sin(now * 0.0015 + p.phase) * 0.027
        p.x = (p.x + vx * dt * p.speed + 1) % 1
        if (p.y > 1 && !shedding) {
          p.y = 0
          p.x = Math.random()
        }
        const alpha = Math.min(1, p.y * 7, (1 - p.y) * 5)
        if (alpha <= 0) continue
        ctx.save()
        ctx.translate(p.x * width, p.y * height)
        ctx.rotate(streak ? -Math.atan2(vx * width, v * height) : p.phase + now * 0.0012)
        ctx.fillStyle = streak ? '#ddf3ff' : '#fffff1'
        ctx.globalAlpha = alpha * p.speed * (streak ? 0.39 : 0.9)
        ctx.beginPath()
        const radius = (shedding ? 6 : snow ? 3 : 3.5) * p.speed
        ctx.ellipse(
          0,
          0,
          streak ? 0.55 : radius,
          streak
            ? (kind === 'Drizzle' ? 5 : heavy ? 16 : 11) * p.speed
            : shedding
              ? radius * 0.55
              : radius,
          0,
          0,
          Math.PI * 2,
        )
        ctx.fill()
        ctx.restore()
      }
      animation = requestAnimationFrame(frame)
    }
    animation = requestAnimationFrame(frame)
    window.addEventListener('resize', size)
    return () => {
      cancelAnimationFrame(animation)

      window.removeEventListener('resize', size)
    }
  }, [kind, wind, shedding, motion, stage])
  return (
    <div className="air" aria-hidden>
      <canvas ref={ref} />
      {drift.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  )
})

export function Tree({
  entries,
  count,
  weather,
  rewards,
  show,
  motion,
  shedding,
  preview,
}: {
  entries: Reflection[]
  count: number
  weather: Weather
  rewards: Reward[]
  show: (entry: Reflection) => void
  motion: boolean
  shedding: boolean
  preview: boolean
}) {
  const stage = Math.min(count, FULL)
  const { wind, kind, sky, light } = weather
  const style = {
    '--light': light.brightness,

    '--bend': 4.8 + Math.min(56, wind) * 0.17 + 'deg',
    '--gust': 5.7 - Math.min(wind, 54) * 0.043 + 's',
    '--warmth': light.warmth,
    '--clouds': weather.preview
      ? kind === 'Partly cloudy'
        ? 0.55
        : 0
      : (weather.current?.cloud_cover ?? 0) / 100,
  } as CSSProperties
  return (
    <div className="landscape" data-time={sky} data-weather={kind} style={style}>
      <div className="stage">
        <div className={'scenery ' + light.plate}>
          <LandscapeArt plate={light.plate} />
          {light.plate === 'sunlight' && <div className="shafts" />}
          {light.plate === 'moonlight' && <i className="shooting-star" />}
          <div className="atmosphere" />
        </div>
        <Clouds wind={wind} motion={motion} night={light.night} storm={light.plate === 'rain'} />
        <DistantFlight motion={motion} night={light.night} />
        <Lanterns />
        <Grasses motion={motion} wind={wind} snow={light.snow} />
        <Wildflowers />
        <Dogwood
          motion={motion}
          count={preview ? stage : entries.length}
          open={preview ? undefined : (i) => show(entries[i])}
        />
        <Rabbits
          motion={motion}
          snow={light.snow}
          rain={light.rain}
          bow={rewards.includes('bow')}
        />
        <Effects active={rewards} />
      </div>
      {light.plate === 'sunlight' && (
        <div aria-hidden className="butterflies">
          <i />
          <i />
        </div>
      )}
      {(kind === 'Fog' || kind === 'Blizzard') && <div className="mist" />}
      {light.storm && <div className="lightning" />}
      <Air stage={FULL - stage} motion={motion} kind={kind} wind={wind} shedding={shedding} />
    </div>
  )
}
function playGarden() {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0.035
  master.connect(context.destination)
  // Soft pentatonic tones over an airy, low-pass filtered breeze.
  const wind = context.createBuffer(1, context.sampleRate * 5, context.sampleRate)
  const samples = wind.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const breeze = context.createBufferSource()
  breeze.buffer = wind
  breeze.loop = true
  const filter = context.createBiquadFilter()
  filter.frequency.value = 550
  breeze.connect(filter).connect(master)
  breeze.start()
  const notes = [293.66, 440, 587.33, 659.26, 493.88, 392, 293.66, 220]
  let step = 0
  function chime() {
    const t = context.currentTime
    const tone = context.createOscillator()
    tone.frequency.value = notes[step++ % notes.length]
    const level = context.createGain()
    level.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(0.42, t + 0.45)
      .exponentialRampToValueAtTime(0.0001, t + 6)
    tone.connect(level).connect(master)
    tone.start(t)
    tone.stop(t + 6)
  }
  chime()
  function sing() {
    for (const delay of [0, 0.13, 0.27, 0.66, 0.79]) {
      const t = context.currentTime + delay
      const voice = context.createOscillator(),
        level = context.createGain()
      voice.frequency
        .setValueAtTime(1970 + delay * 370, t)
        .exponentialRampToValueAtTime(delay > 0.6 ? 1430 : 3100, t + 0.086)
      level.gain
        .setValueAtTime(0, t)
        .linearRampToValueAtTime(0.24, t + 0.025)
        .exponentialRampToValueAtTime(0.001, t + 0.108)
      voice.connect(level).connect(master)
      voice.start(t)
      voice.stop(t + 0.11)
    }
  }
  window.addEventListener('grove-song', sing)
  const timer = setInterval(chime, 2900)
  return () => {
    window.removeEventListener('grove-song', sing)
    clearInterval(timer)
    master.gain.setTargetAtTime(0, context.currentTime, 0.06)
    setTimeout(() => context.close(), 400)
  }
}
export function Sound() {
  const [on, set] = useState(false)
  useEffect(() => {
    if (on) return playGarden()
  }, [on])
  return (
    <button
      className="icon glass"
      aria-label={on ? 'Mute garden' : 'Play garden sounds'}
      aria-pressed={on}
      onClick={() => set(!on)}
    >
      {on ? <Volume2 /> : <VolumeX />}
    </button>
  )
}
