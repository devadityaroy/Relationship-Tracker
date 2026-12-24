import { memo, useEffect, useRef } from 'react'
const { sin, cos, PI } = Math

// Each tussock shares the same wind impulse. Root positions and blade lengths
// stay fixed while the tips flex. Keep the snowy path open in winter.
export const Grasses = memo(function Grasses({
  wind,
  snow,
  motion,
}: {
  wind: number
  snow: boolean
  motion: boolean
}) {
  const field = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = field.current!
    const ctx = canvas.getContext('2d')!
    let seed = 142
    const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const palette = snow
      ? ['#c5b7a7', '#746c72', '#e1dee4', '#bab4d1']
      : ['#645f27', '#4c672b', '#c5c451', '#fff098', '#709137', '#fae87b']
    const clumps = Array.from({ length: snow ? 95 : 580 }, () => {
      const x = next() * 1152,
        depth = next() ** 1.32
      const edge = Math.abs(x - 576) / 576
      const y = 92 + depth * 172 - edge ** 4 * 74
      const length = (4 + depth * 19 + edge ** 2 * 12) * (0.6 + 0.85 * next())
      const color =
        !snow && depth < 0.28 && edge < 0.58
          ? next() > 0.5
            ? 3
            : 2
          : Math.floor(next() * palette.length)
      return { x, y, depth, length, color, phase: next() * 6 }
    }).filter(({ x, y }) => !snow || y > 191 || x < 228 || x > 934)
    let raf = 0,
      last = -100
    const strength = 0.48 + Math.min(wind, 60) * 0.018
    function draw(now: number) {
      if (motion) raf = requestAnimationFrame(draw)
      if (now - last < 24) return
      last = now
      ctx.clearRect(0, 0, 1152, 266)
      const t = now * 0.001 * (1.32 + Math.min(wind, 60) * 0.028)
      ctx.globalAlpha = snow ? 0.43 : 0.57
      for (let i = 0; i < palette.length; i++) {
        ctx.fillStyle = palette[i]
        ctx.beginPath()
        for (const { x, y, length, color, phase, depth } of clumps) {
          if (i !== color) continue
          const gust = t - x * 0.012 + y * 0.027
          const flex =
            strength *
            (0.38 +
              0.53 * sin(gust) +
              0.25 * sin(1.6 * gust - phase * 0.24) +
              0.14 * sin(t * 3 + phase))
          for (let j = -1; j <= 1; j++) {
            const h = length * (1 - 0.24 * Math.abs(j) + 0.14 * sin(phase + 3 * j))
            const base = x + 2.2 * j + sin(phase * j) * 2
            const dx = h * (flex + j * 0.49)
            const dy = h * (1 - 0.26 * Math.min(1, flex * flex))
            const thick = 0.49 + depth * 0.64
            ctx.moveTo(base - thick, y)
            ctx.quadraticCurveTo(base + dx * 0.25 - thick, y - dy * 0.72, base + dx, y - dy)
            ctx.quadraticCurveTo(base + dx * 0.25 + thick, y - dy * 0.65, base + thick, y)
          }
        }
        ctx.fill()
      }
    }
    draw(0)
    return () => cancelAnimationFrame(raf)
  }, [wind, snow, motion])
  return <canvas ref={field} width={1152} height={266} className="grass-bed" aria-hidden />
})

// A pair glides across the far valley, alternating brief bouts of flapping
// and gliding. Each wing bends independently at the wrist.
export const DistantFlight = memo(function DistantFlight({
  motion,
  night,
}: {
  motion: boolean
  night: boolean
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!motion || night) return
    const ctx = ref.current!.getContext('2d')!
    let timer = 0,
      raf = 0,
      reverse = false
    function cross() {
      const start = performance.now()
      window.dispatchEvent(new Event('grove-song'))
      function frame(now: number) {
        const t = (now - start) / 1000
        ctx.clearRect(0, 0, 1000, 240)
        for (let i = 0; i < 2; i++) {
          const u = (t - i * 0.61) / 10
          if (u < 0 || u > 1) continue
          const x = u * 1000
          const y = 178 - 93 * sin(u * PI) + 18 * sin(8 * u + i * 0.42) + 15 * i
          const glide = Math.min(1, Math.max(0, 1.6 * sin(t * 1.32 + i) + 0.76))
          const phase = t * (i ? 23 : 21)
          const lift = sin(phase) * glide
          const tip = sin(phase - 0.68) * glide
          ctx.save()
          ctx.translate(reverse ? 1000 - x : x, y)
          const scale = (1 - 0.22 * i) * (1 - 0.36 * u)
          ctx.scale((reverse ? -1 : 1) * scale, scale)
          ctx.rotate(-0.17 + 0.21 * sin(t * 2 + i))
          ctx.globalAlpha = Math.min(1, u * 9, (1 - u) * 9) * 0.79
          ctx.fillStyle = '#2b3247'
          ctx.beginPath()
          ctx.ellipse(0, 0, 4.2, 1.35, 0, 0, 2 * PI)
          ctx.fill()
          for (const side of [-1, 1]) {
            const wrist = -3 - 4.4 * lift + side * 1.6
            const end = -2 - 8 * tip + side * 2
            ctx.beginPath()
            ctx.moveTo(-2, 1)
            ctx.quadraticCurveTo(side * 5, wrist - 3, side * 12, end)
            ctx.quadraticCurveTo(side * 6, wrist - 0.5, 1, 1)
            ctx.fill()
          }
          ctx.restore()
        }
        if (t < 10.7) raf = requestAnimationFrame(frame)
        else {
          reverse = !reverse
          timer = window.setTimeout(cross, 31000 + Math.random() * 26000)
        }
      }
      raf = requestAnimationFrame(frame)
    }
    timer = window.setTimeout(cross, 8200)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [motion, night])
  return !motion || night ? null : (
    <canvas ref={ref} className="flock" width={1000} height={240} aria-hidden />
  )
})
