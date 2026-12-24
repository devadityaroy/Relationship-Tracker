import { useEffect, useRef, useState } from 'react'
import { SkipForward } from 'lucide-react'
import { Effects } from './Achievements'
import type { Reward } from './rewards'
import { layout } from './pose'
import { resting, Routine } from './routine'
import { stage } from './stage'

export type Light = 'auto' | 'day' | 'night'
type State = {
  count: number
  entries: readonly { id: string }[]
  loaded: boolean
  motion: boolean
  paused: boolean
  night: boolean
  rewards: Reward[]
}

function animate(
  canvas: HTMLCanvasElement,
  image: HTMLImageElement,
  state: () => State,
  setBusy: (active: boolean) => void,
) {
  let scene = layout(false),
    dirty = true
  const actors = stage(canvas, image, () => {
    dirty = true
  })
  let seen: State['entries'] | undefined,
    count = state().count,
    action: Routine | undefined
  let prior = 0,
    clock = 0,
    frame = 0,
    bow = false,
    queued = false,
    busy = false
  function skip() {
    count = state().count
    action = undefined
    queued = false
    dirty = true
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(devicePixelRatio, 2, Math.sqrt(3000000 / (w * h)))
    const tall = w / h < 0.97
    if (tall !== (scene.width === 852)) {
      scene = layout(tall)
      if (action) action = new Routine(scene, action.count, state().count)
    }
    let scaleY = h / scene.height
    if (tall) scaleY = Math.max(scaleY, Math.min(w / scene.width, h / 1240))
    const top = (h - scene.height * scaleY) * 0.57
    canvas.parentElement!.style.setProperty('--plate-height', scene.height * scaleY + 'px')
    canvas.parentElement!.style.setProperty('--plate-top', top + 'px')
    actors.resize(scene, Math.round(w * ratio), Math.round(h * ratio), scaleY * ratio, top * ratio)
    dirty = true
  }
  function call(e: PointerEvent) {
    if (state().motion && !state().paused)
      actors.call(scene, (e.offsetX / canvas.clientWidth) * scene.width)
  }
  function draw(now: number) {
    frame = requestAnimationFrame(draw)
    const next = state()
    const motion = next.motion && actors.animated
    const dt = prior && !next.paused && motion ? Math.min(0.08, (now - prior) / 1000) : 0
    prior = now
    if (next.loaded && seen !== next.entries) {
      if (!seen) skip()
      else {
        const ids = new Set(seen.map((entry) => entry.id))
        queued ||= next.entries.some((e) => !ids.has(e.id))
      }
      seen = next.entries
    }
    if (!motion && (action || count !== next.count || queued)) skip()
    const showBow = next.rewards.includes('bow')
    if (!dt && !dirty && showBow === bow) return
    dirty = false
    bow = showBow
    clock += dt
    if (dt && !action && (queued || count !== next.count)) {
      action = new Routine(scene, count, next.count)
      queued = false
    }
    const pose = action?.advance(dt)
    if (action) {
      count = action.count
      if (!pose) action = undefined
    }
    if (busy !== !!action) {
      busy = !!action
      setBusy(busy)
    }
    actors.draw(scene, pose ?? resting(scene), count, clock, dt, bow)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  canvas.addEventListener('pointerdown', call)
  frame = requestAnimationFrame(draw)
  return {
    skip,
    stop() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', call)
      actors.dispose()
    },
  }
}
export function Room(props: State) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const controller = useRef<ReturnType<typeof animate> | undefined>(undefined)
  const state = useRef(props)
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    state.current = props
  }, [props])
  useEffect(() => {
    const sheet = new Image()
    sheet.src = '/home/pots.webp'
    let cancel = false
    sheet.decode().then(() => {
      if (!cancel && canvas.current)
        controller.current = animate(canvas.current, sheet, () => state.current, setBusy)
    })
    return () => {
      cancel = true
      controller.current?.stop()
    }
  }, [])
  return (
    <>
      <div
        className={'room' + (props.night ? ' night' : '')}
        role="img"
        aria-label={'Our home with ' + props.count + ' plants, the two of us and an orange kitten'}
      >
        <div className="day-plate" />
        <div className="night-plate" />
        <canvas ref={canvas} aria-hidden />
        <Effects active={props.rewards} />
      </div>
      {busy && !props.paused && props.motion && (
        <button className="skip-animation glass" onClick={() => controller.current?.skip()}>
          <SkipForward size={17} />
          Skip animation
        </button>
      )}
    </>
  )
}
