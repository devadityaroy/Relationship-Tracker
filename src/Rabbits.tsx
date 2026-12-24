import { memo, useEffect, useRef, useState } from 'react'
import { Heart } from 'lucide-react'

import { createModel } from './rabbitModel'
import { chase, terrain, visit } from './chase'
const wishes = [
  'You’re my favorite place.',
  'One more hug?',
  'I’d find you in every forest.',
  'Always on your team.',
  'My favorite part of today is you.',
]
export const Rabbits = memo(function Rabbits({
  motion,
  snow,
  rain,
  bow,
}: {
  motion: boolean
  snow: boolean
  rain: boolean
  bow: boolean
}) {
  const group = useRef<HTMLDivElement>(null)
  const call = useRef<(x: number) => void>(() => {})
  const reaction = useRef({ at: -1000, id: -1 })
  const environment = useRef({ snow, rain, bow })
  useEffect(() => {
    environment.current = { snow, rain, bow }
  }, [snow, rain, bow])
  const [love, setLove] = useState(0)
  const [message, setMessage] = useState(false)
  useEffect(() => {
    if (!love) return
    setMessage(true)
    const timeout = setTimeout(() => setMessage(false), 3300)
    return () => clearTimeout(timeout)
  }, [love])
  useEffect(() => {
    const el = group.current!
    const tracks = el.querySelector('.tracks')!
    const rabbits = Array.from(el.querySelectorAll<HTMLButtonElement>('.rabbit')).map((button) => ({
      button,
      shadow: button.querySelector('i')!,
      lastContact: -1,
      render: createModel(button.querySelector('canvas')!),
    }))
    let width = 0,
      height = 0,
      edge = 0,
      unit = 0,
      time = 0,
      last = 0,
      raf = 0
    let trip: ReturnType<typeof visit> | undefined
    function sample(id: number) {
      return trip ? trip.sample(time, id) : chase(time, id, edge, unit / width)
    }
    call.current = (target) => {
      const x = Math.max(0.166, Math.min(0.834, target))
      trip = visit([sample(0), sample(1)], x, unit / width)
      time = 0
      const marker = document.createElement('i')
      marker.className = 'meet-here'
      marker.style.left = x * 100 + '%'
      marker.style.top =
        terrain(trip.sample(trip.duration * 0.5, 0), environment.current.snow).y * 100 + '%'
      marker.textContent = '♡'
      marker.onanimationend = () => marker.remove()
      tracks.appendChild(marker)
    }
    function draw() {
      if (trip && time >= trip.duration) {
        time = 0
        trip = undefined
      }

      const { snow, rain, bow } = environment.current
      rabbits.forEach((rabbit, id) => {
        const { button, shadow, render } = rabbit
        const pose = terrain(sample(id), snow)
        const { x, y, yaw, stride, run, cuddle } = pose
        const size = unit * (1 + (y - 0.765) * 2.45) * (id ? 0.965 : 1)
        const zoom = size / 64
        const lift = run * (0.5 - 0.5 * Math.cos(2 * Math.PI * (stride - 0.075)))
        const hidden = Math.abs(x - 0.5) > edge - 0.003
        if (button.hidden !== hidden) button.hidden = hidden
        if (hidden) return
        const age = (performance.now() - reaction.current.at) / 1000
        const jump =
          motion && age < 0.48 && id === reaction.current.id ? Math.sin((age / 0.48) * Math.PI) : 0
        render(id, time, yaw, stride, run, cuddle, bow, rain, jump)
        if (
          (snow || rain) &&
          run > 0.6 &&
          stride % 1 < 0.28 &&
          Math.floor(stride) !== rabbit.lastContact
        ) {
          rabbit.lastContact = Math.floor(stride)
          const mark = document.createElement('i')
          mark.className = snow ? 'pawprint' : 'ripple'
          mark.style.left = x * 100 + '%'
          mark.style.top = y * 100 + '%'
          mark.onanimationend = () => mark.remove()
          tracks.appendChild(mark)
        }
        button.style.transform =
          'translate3d(' +
          x * width +
          'px,' +
          y * height +
          'px,0) rotate(' +
          pose.pitch +
          'rad) scale(' +
          zoom +
          ') translate(-42px,-86px)'
        button.parentElement!.style.zIndex = pose.behind ? '0' : y > 0.782 ? '3' : '2'
        shadow.style.transform = 'scale(' + (1 - lift * 0.27) + ',1)'
        shadow.style.opacity = String(0.87 - lift * 0.46 - jump * 0.36)
      })
    }
    function size() {
      width = el.clientWidth
      height = el.clientHeight
      edge = Math.min(0.5, innerWidth / (2 * width)) + 0.088
      unit = Math.min(width * 0.032, height * 0.053)
      draw()
    }
    function step(now: number) {
      if (last)
        time +=
          Math.min(0.06, (now - last) / 1000) *
          (environment.current.snow ? 0.82 : environment.current.rain ? 1.05 : 1)
      last = now
      draw()
      raf = requestAnimationFrame(step)
    }
    const observer = new ResizeObserver(size)
    observer.observe(el)
    size()
    if (motion) raf = requestAnimationFrame(step)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(raf)
      tracks.replaceChildren()
    }
  }, [motion, !motion && bow])
  return (
    <div className="playmates" ref={group}>
      {motion && (
        <button
          className="meadow-call"
          aria-label="Call the rabbits over"
          onClick={(e) => {
            const rect = group.current!.getBoundingClientRect()
            call.current(e.detail ? (e.clientX - rect.left) / rect.width : 0.38)
          }}
        />
      )}
      <div className="tracks" aria-hidden />

      {[0, 1].map((id) => (
        <div key={id} className="rabbit-path">
          <button
            className="rabbit"
            aria-label={id ? 'Pet the little bunny' : 'Give the rabbits a little love'}
            onClick={() => {
              reaction.current = { id, at: performance.now() }
              setLove((n) => n + 1)
            }}
          >
            <i />
            <canvas aria-hidden />
          </button>
        </div>
      ))}
      {message && (
        <span key={love} className="wish glass" role="status">
          {wishes[(love - 1) % wishes.length]}
          {Array.from({ length: 7 }, (_, i) => (
            <Heart
              key={i}
              size={12 + (i % 3) * 4}
              fill="currentColor"
              style={{ left: 10 + ((i * 43) % 78) + '%', animationDelay: i * 0.12 + 's' }}
            />
          ))}
        </span>
      )}
    </div>
  )
})
