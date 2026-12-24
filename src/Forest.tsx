import { memo, useEffect, useRef, useState, type CSSProperties } from 'react'
import { clearing, vapor } from './mountainArt'
import { frameFlowers } from './branchFlowers'
import './forest.css'

export const LandscapeArt = memo(function LandscapeArt({ plate }: { plate: string }) {
  const [active, setActive] = useState(0)
  const layers = useRef<HTMLDivElement>(null)
  const current = useRef(1)
  useEffect(() => {
    const img = new Image()
    img.onload = () => {
      const next = 1 - current.current
      const layer = layers.current!.children[next] as HTMLElement
      const canvas = layer.firstElementChild as HTMLCanvasElement
      clearing(canvas, img, plate)
      frameFlowers(layer.lastElementChild as HTMLElement, canvas, plate === 'winter')
      current.current = next
      setActive(next)
    }
    img.src = '/grove-' + plate + '.webp'
    return () => {
      img.onload = null
    }
  }, [plate])
  return (
    <div ref={layers} className="backdrop" aria-hidden>
      {[0, 1].map((i) => (
        <div
          key={i}
          className="painting"
          aria-hidden={i !== active}
          style={{ opacity: i ? active : 1 }}
        >
          <canvas />
          <div className="frame-flowers" />
        </div>
      ))}
    </div>
  )
})

// A single shallow texture for all three depths keeps the soft edges out
// of the full-resolution compositor. One pixel of travel takes several frames.
export const Clouds = memo(function Clouds({
  night,
  storm,
  wind,
  motion,
}: {
  night: boolean
  storm: boolean
  wind: number
  motion: boolean
}) {
  const cloud = useRef<HTMLCanvasElement>(null)
  const banks = useRef<HTMLCanvasElement[]>([])
  useEffect(() => {
    banks.current = [0, 794, 1588].map((seed) => {
      const canvas = document.createElement('canvas')
      vapor(canvas, night, storm, seed)
      return canvas
    })
  }, [night, storm])
  useEffect(() => {
    const ctx = cloud.current!.getContext('2d')!
    const mask = ctx.createRadialGradient(256, 117, 86, 256, 117, 253)
    mask.addColorStop(0, 'black')
    mask.addColorStop(1, 'transparent')
    let raf = 0,
      last = -100
    function frame(now: number) {
      if (motion) raf = requestAnimationFrame(frame)
      if (now - last < 32) return
      last = now
      const offset = (now * 0.001 * (14 + Math.min(wind, 65) * 0.66) * 512) / 850
      ctx.clearRect(0, 0, 512, 240)
      ctx.globalCompositeOperation = 'source-over'
      function pass(i: number, y: number, h: number, alpha: number, speed: number) {
        const x = (offset * speed + 173 * i) % 512
        ctx.globalAlpha = alpha
        ctx.drawImage(banks.current[i], x - 512, y, 512, h)
        ctx.drawImage(banks.current[i], x, y, 512, h)
      }
      pass(0, 0, 120, night ? 0.1 : 0.4, 1.23)
      pass(1, 92, 93, night ? 0.27 : 0.46, 0.63)
      pass(2, 118, 117, night ? 0.29 : 0.5, 1)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'destination-in'
      ctx.fillStyle = mask
      ctx.fillRect(0, 0, 512, 240)
    }
    frame(performance.now())
    return () => cancelAnimationFrame(raf)
  }, [motion, wind, night, storm])
  return <canvas width={512} height={240} className="clouds" ref={cloud} aria-hidden />
})

// Each chain pivots at its own branch. The flame stays upright in the housing.
function Lantern({ id }: { id: number }) {
  const paint = 'gold-' + id
  return (
    <div className={'swing lamp-' + id} aria-hidden>
      <svg viewBox="0 0 48 82" preserveAspectRatio="none">
        <defs>
          <linearGradient id={paint}>
            <stop stopColor="#431f12" />
            <stop offset=".26" stopColor="#cd8644" />
            <stop offset=".43" stopColor="#633317" />
            <stop offset=".74" stopColor="#a45821" />
            <stop offset="1" stopColor="#301b16" />
          </linearGradient>
        </defs>
        <g stroke="#492519" strokeWidth="1.2" fill={'url(#' + paint + ')'}>
          <path d="M24 0 Q23 7 24 19" fill="none" strokeWidth="1.8" />
          <circle cx="24" cy="21" r="3" fill="none" />
          <path d="M22 23H26Q27 31 41 38L39 40H9L7 38Q21 31 22 23Z" />
          <path d="M9 40L39 40L36 66Q24 72 12 66Z" fill="#ffcc62" />
          <path d="M10 65Q24 62 38 65L37 68Q25 70 24 74Q22 70 11 68Z" />
        </g>
        <path d="M13 42L35 42L32 64H16Z" fill="#ffedab" />
        <path className="flame" d="M24 44Q36 61 24 63Q14 60 24 44" fill="#fffef5" />
        <path d="M15 39L17 65M33 39L31 65M10 41L37 41" stroke="#924018" strokeWidth="2" />
        <path d="M10 38Q24 35 38 38M13 65Q24 62 35 65" fill="none" stroke="#ffc870" />
      </svg>
      <i />
    </div>
  )
}
export const Lanterns = memo(function Lanterns() {
  return (
    <>
      <Lantern id={0} />
      <Lantern id={1} />
    </>
  )
})

// Foreground daisies are rooted at different depths. Each stem pivots at the root.
const daisies = [
  [30, 620, 50],
  [90, 587, 45],
  [156, 627, 57],
  [1116, 522, 38],
  [1053, 555, 46],
  [1123, 593, 55],
  [311, 589, 20],
  [354, 613, 16],
  [246, 540, 18],
  [812, 633, 22],
  [724, 620, 19],
  [872, 686, 39],
  [786, 686, 40],
  [950, 652, 33],
  [1018, 643, 36],
  [126, 521, 14],
  [916, 541, 14],
  [51, 394, 19],
  [1081, 395, 17],
  [1007, 468, 13],
  [300, 506, 9],
  [902, 474, 10],
]
// Rasterize the detailed petals just once and share three head textures.
function petals(variant: number) {
  const colors = ['#fffaf1', '#ffe9e3', '#ffd9e1']
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-55 -55 110 110" width="170" height="170">' +
    '<defs><linearGradient id="p" x2="1" y2=".3"><stop stop-color="#b08a85"/><stop offset=".14" stop-color="#fff9ed"/><stop offset=".4" stop-color="' +
    colors[variant] +
    '"/><stop offset=".62" stop-color="#f4ddd3"/><stop offset=".79" stop-color="#fff8ef"/><stop offset="1" stop-color="#bb8a7a"/></linearGradient>' +
    '<radialGradient id="c" cx=".48" cy=".34" r=".65"><stop stop-color="#fff295"/><stop offset=".42" stop-color="#fbbc32"/><stop offset=".78" stop-color="#b7651f"/><stop offset="1" stop-color="#7b4016"/></radialGradient></defs>' +
    Array.from(
      { length: 8 },
      (_, j) =>
        '<path transform="rotate(' +
        (j * 45 + Math.cos(j) * 4) +
        ') scale(1 ' +
        (0.94 + Math.sin(j * 3.7 + variant) * 0.1) +
        ')" fill="url(#p)" d="M0 -3C-14 -8 -22 -44 -8 -49 C15 -58 21 -27 1 -3Z"/>',
    ).join('') +
    '<ellipse rx="13" ry="12" fill="url(#c)"/></svg>'
  return 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")'
}
const flowerHeads = [0, 1, 2].map(petals)
export const Wildflowers = memo(function Wildflowers() {
  return (
    <div className="wildflowers" aria-hidden>
      {daisies.map(([x, y, r], i) => (
        <div
          className="stem"
          key={i}
          style={
            {
              left: x / 11.52 + '%',
              top: y / 7.2 + '%',
              width: r / 5.76 + '%',
              '--phase': -(x * 0.004 + y * 0.003) + 's',
              '--lean': ((i % 5) - 2) * 14 + 'deg',
              '--flower': flowerHeads[i % 3],
            } as CSSProperties
          }
        >
          <span className="stalk" />
          <span className="daisy" />
        </div>
      ))}
    </div>
  )
})
