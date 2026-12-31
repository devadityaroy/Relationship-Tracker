import { driveArt } from './driveFrame'
import { Ivy } from './Ivy'
import { layout } from './pose'
import { Hearth } from './Hearth'
import { useEffect, useRef, useState } from 'react'
import { dialogue } from './reactions'
import type { Pair } from './emotions'
import { readTime } from './journalWalk'
import { SkipForward, Images, Heart, Leaf, X } from 'lucide-react'
import { Effects } from './Achievements'
import type { Reward } from './rewards'
import { frameRoom } from './framing'
import { stillRoom, species, crops, hem, spread } from './pots'
import { camera } from './camera'
import { resting, Routine, windowDuration, windowPose, pulse } from './routine'
import type { Gesture, Moment } from './gestures'

export type Light = 'auto' | 'day' | 'night'
type State = {
  count: number
  pair: Pair
  gallery?: () => void
  fetching: boolean
  opened: () => void
  token: string
  beat: number
  bonus: number
  counter: number
  onBusy: (value: boolean) => void
  loaded: boolean
  motion: boolean
  paused: boolean
  night: boolean
  rewards: Reward[]
  touring: boolean
  stopTour: () => void
  changeLight: () => void
}

function animate(
  actors: ReturnType<typeof import('./stage').stage> | ReturnType<typeof stillRoom>,
  canvas: HTMLCanvasElement,
  slider: HTMLInputElement,
  state: () => State,
  setBusy: (active: boolean) => void,
) {
  let visitTime = -1,
    nextVisit = 57,
    garden = false
  function windowVisit() {
    if (
      busy ||
      state().fetching ||
      state().touring ||
      state().token ||
      !state().motion ||
      state().paused
    )
      return
    visitTime = 0
    focusUntil = 0
    pending = undefined
    if (moment) moment.end ??= clock
    wake()
  }
  const world = canvas.parentElement!
  const viewport = world.parentElement!
  const lens = camera(world, slider, () => state().stopTour())
  let framing = frameRoom(viewport.clientWidth, viewport.clientHeight)
  let scene = framing.room,
    dirty = true

  let previousBonus = -1
  let loaded = false,
    started = 0,
    album = -1,
    reaction = '',
    count = state().count,
    action: Routine | undefined
  let moment: Moment | undefined = state().motion ? { kind: 'duet', start: 0 } : undefined
  let pending: Gesture | undefined
  let cameraTime = 0
  let focusUntil = 0
  let lastPaint = 0
  let restingFrame = false
  let wasPaused = !state().motion
  let dusk = Number(state().night)
  let prior = 0,
    clock = 0,
    frame = 0,
    slowFrames = 0,
    budget = 1900000,
    bow = false,
    busy = false
  function wake() {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function skip() {
    count = state().count
    action = undefined
    visitTime = -1
    nextVisit = clock + 79
    dirty = true
  }
  function resize() {
    const w = viewport.clientWidth,
      h = viewport.clientHeight
    if (!w || !h) return
    framing = frameRoom(w, h)
    const { width, height, left, top, portrait, scale } = framing
    if (scene.width !== framing.room.width && action) action = action.reframe(framing.room)
    scene = framing.room
    world.classList.toggle('portrait', portrait)
    viewport.toggleAttribute('data-extend-x', left > 0.5)
    viewport.toggleAttribute('data-extend-y', top > 0.5)
    Object.assign(world.style, {
      width: width + 'px',
      height: height + 'px',
      left: left + 'px',
      top: top + 'px',
    })
    // The sky and the empty floor outside the acting area need no GPU buffer.
    const first = portrait ? 0.26 : 0.075
    const span = portrait ? 0.55 : 0.925
    const pixels = width * height * span
    const ratio = Math.min(
      Math.max(devicePixelRatio, portrait ? 1.55 : 1),
      2,
      Math.sqrt(budget / pixels),
    )
    canvas.style.top = first * 100 + '%'
    canvas.style.height = span * 100 + '%'
    actors.resize(
      scene,
      Math.round(width * ratio),
      Math.round(height * span * ratio),
      scale * ratio,
      -height * first * ratio,
      budget < 1900000,
    )
    dirty = true
    wake()
  }
  function react(kind: Gesture) {
    if (action || visitTime >= 0 || state().fetching || !state().motion || state().paused) return
    focusUntil = clock + 2.65
    if (moment && clock - moment.start < 3.25) {
      // Retract a raised hand before starting the next gesture.
      pending = kind
      moment.end ??= clock
    } else moment = { kind, start: clock }
  }
  function call(e: PointerEvent) {
    if (!state().motion || state().paused || state().touring) return
    const rect = world.getBoundingClientRect()
    actors.call(
      scene,
      ((e.clientX - rect.left) / rect.width) * scene.width,
      ((e.clientY - rect.top) / rect.height) * scene.height,
      count,
      clock,
    )
  }
  function draw(now: number) {
    frame = 0
    const next = state()
    const moving = next.motion && !next.paused
    if (moving) wake()
    else {
      prior = 0
      cameraTime = 0
    }
    if (
      wasPaused &&
      moving &&
      actors.animated &&
      !action &&
      !moment &&
      visitTime < 0 &&
      !next.fetching
    )
      moment = { kind: 'duet', start: clock }
    wasPaused = !next.motion
    if (moving && cameraTime && now - cameraTime < 1000 / 60 - 0.75) return
    const delta = cameraTime && moving ? Math.min(0.14, (now - cameraTime) / 1000) : 0
    cameraTime = moving ? now : 0
    if (!next.paused && (moving || !restingFrame)) {
      if (
        lens.step(
          framing,
          delta,
          next.motion,
          next.touring,
          clock < focusUntil,
          pulse(visitTime, 1.4, 7.9, windowDuration - 7.9, windowDuration - 1.4),
          Number(garden),
          album,
        ) &&
        actors.animated
      )
        react('snuggle')
      restingFrame = !moving
    }
    if (moving && !dirty && now - lastPaint < (slowFrames > 6 ? 1000 / 24 : 1000 / 40) - 1) return
    lastPaint = now
    const motion = next.motion && actors.animated
    const dt = prior && !next.paused && motion ? Math.min(0.14, (now - prior) / 1000) : 0
    prior = moving ? now : 0
    // Back off on sustained GPU pressure, ignoring startup shader compilation.
    if (dt && clock > 0.6 && budget > 420000) {
      slowFrames = dt > 0.058 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
      if (slowFrames > 12 && (budget === 1900000 || canvas.width * canvas.height > 421000)) {
        budget = Math.max(420000, Math.min(budget, canvas.width * canvas.height) * 0.55)
        slowFrames = 0
        resize()
      }
    }
    // Only changes in occupancy move a plant. Bonus days, mood sync and
    // edits with the same result all leave the couple on the sofa.
    if (next.loaded && !loaded) {
      count = next.count
      dirty = true
      loaded = true
    }
    if (!motion && (action || visitTime >= 0 || count !== next.count)) skip()
    if (visitTime >= 0 && next.touring) next.stopTour()
    if (
      dt &&
      loaded &&
      !action &&
      !next.fetching &&
      !next.touring &&
      !next.token &&
      !garden &&
      !moment &&
      visitTime < 0 &&
      clock >= nextVisit &&
      count === next.count
    )
      windowVisit()
    if (visitTime >= 0) {
      visitTime += dt
      if (visitTime >= windowDuration) {
        visitTime = -1
        nextVisit = clock + 85
      }
    }
    if (previousBonus !== next.bonus) {
      previousBonus = next.bonus
      dirty = true
    }
    if (reaction !== next.token || (next.token && (busy || album >= 0 || next.touring))) {
      reaction = next.token
      started = clock
      dirty = true
    }
    if (!next.fetching) album = -1
    else if (!next.paused && !action && visitTime < 0) {
      album = motion ? Math.max(0, album) + dt : readTime
      if (album >= readTime) next.opened()
    }
    const showBow = next.rewards.includes('bow')
    if (
      moment &&
      (!motion ||
        clock - moment.start > 4.2 ||
        (moment.end !== undefined && clock - moment.end >= 0.32))
    ) {
      moment = motion && pending && !action ? { kind: pending, start: clock } : undefined
      pending = undefined
      dirty = true
    }
    if (!dt && !dirty && showBow === bow && dusk === Number(next.night)) return
    const target = Number(next.night)
    dusk = dt
      ? dusk + Math.sign(target - dusk) * Math.min(dt / 0.95, Math.abs(target - dusk))
      : target
    dirty = false
    bow = showBow
    clock += dt
    if (dt && loaded && visitTime < 0 && !next.fetching && !action && count !== next.count)
      action = new Routine(scene, count, next.count)
    const pose = visitTime >= 0 ? windowPose(scene, visitTime) : action?.advance(dt)
    if (action) {
      count = action.count
      if (!pose) action = undefined
    }
    if (action && next.touring) next.stopTour()
    if (busy !== (!!action || visitTime >= 0)) {
      busy = !!action || visitTime >= 0
      setBusy(busy)
    }
    actors.draw(
      scene,
      pose ?? resting(scene),
      count,
      clock,
      dt,
      bow,
      dusk,
      moment,
      album >= 0 || next.touring || busy ? { her: 'idle', him: 'idle' } : next.pair,
      motion ? clock - started : 2.6,
      next.bonus,
      album,
      garden,
    )
  }
  const observer = new ResizeObserver(resize)
  observer.observe(viewport)
  resize()
  canvas.addEventListener('pointerdown', call)
  return {
    wake,
    skip,
    react,
    windowVisit,
    garden(value: boolean) {
      garden = value
      dirty = true
      wake()
    },
    stop() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('pointerdown', call)
      lens.dispose()
      actors.dispose()
    },
  }
}
export function Room(props: State) {
  const words = dialogue(props.pair, props.beat)
  const canvas = useRef<HTMLCanvasElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const controller = useRef<ReturnType<typeof animate> | undefined>(undefined)
  const state = useRef(props)
  const [busy, setBusy] = useState(false)
  const [live, setLive] = useState<boolean | null>(null)
  const [burst, setBurst] = useState<{ id: number; kind: Gesture } | null>(null)
  const [selected, select] = useState(0)
  const [garden, setGarden] = useState(false)
  const showGarden =
    props.count > 0 &&
    garden &&
    !busy &&
    !props.fetching &&
    !props.paused &&
    !props.touring &&
    !props.token &&
    props.motion
  useEffect(() => {
    controller.current?.garden(showGarden)

    if (!showGarden) {
      setGarden(false)
      return
    }
    function escape(e: KeyboardEvent) {
      if (e.key === 'Escape') setGarden(false)
    }
    window.addEventListener('keydown', escape)
    return () => window.removeEventListener('keydown', escape)
  }, [showGarden])
  const hugs = useRef(0)
  useEffect(() => props.onBusy(busy), [busy, props.onBusy])
  function respond(kind: Gesture) {
    controller.current?.react(kind)
    setBurst((prev) => ({ id: (prev?.id ?? 0) + 1, kind }))
  }
  useEffect(() => {
    if (!burst) return
    const timer = window.setTimeout(() => setBurst(null), 2900)
    return () => clearTimeout(timer)
  }, [burst])
  useEffect(() => {
    state.current = props
    controller.current?.wake()
  }, [props])
  useEffect(() => {
    const sheet = new Image()
    sheet.src = '/home/pots.webp'
    let cancel = false
    const target = canvas.current!
    const context = target.getContext('webgl2', { alpha: true, antialias: false })
    const load = context ? import('./stage') : null
    Promise.all([sheet.decode(), load]).then(([, module]) => {
      if (cancel || !slider.current) return
      const actors =
        module && context ? module.stage(target, sheet, context) : stillRoom(target, sheet)
      controller.current = animate(actors, target, slider.current, () => state.current, setBusy)
      setLive(actors.animated)
    })
    return () => {
      cancel = true
      controller.current?.stop()
    }
  }, [])
  return (
    <>
      <div
        className={'room' + (props.night ? ' night' : '') + (props.paused ? ' paused' : '')}
        role="group"
        aria-label={'Our home with ' + props.count + ' plants, the two of us and our kitten'}
      >
        <div className="world">
          <div className="day-plate" />
          <div className="night-plate" />
          <div className="window-light" aria-hidden />
          <div className="our-frame">
            <i aria-hidden />
            <div className="frame-glass">
              <img src={driveArt} alt="The two of us on a sunset drive" />
            </div>
          </div>
          <WindowView />
          <Ivy />
          <Hearth brighter={props.rewards.includes('lights')} />
          {/* Stay in shelf coordinates and behind the entire cast, including during camera moves. */}
          {props.rewards.includes('wings') && (
            <div className="shelf-butterflies" aria-hidden>
              <i />
              <i />
            </div>
          )}
          <canvas ref={canvas} aria-hidden />
          {live === false && (
            <img
              alt=""
              className="fallback-pair"
              src={props.motion && !props.paused ? '/home/moments.webp' : '/home/cuddle.webp'}
            />
          )}
          {!props.touring && !props.paused && (
            <button
              className="lamp-switch"
              aria-label="Change the light"
              title="Room lighting"
              onClick={props.changeLight}
            />
          )}
          {props.gallery && !showGarden && !busy && (
            <button
              className="book-button"
              aria-label="Our days together"
              title="Our days together"
              onClick={props.gallery}
            >
              <Images />
            </button>
          )}

          <div className="sun-dust" aria-hidden>
            {Array.from({ length: 28 }, (_, i) => (
              <i
                key={i}
                style={{
                  left: ((i * 37) % 99) + '%',
                  top: 12 + ((i * 23) % 78) + '%',
                  animationDelay: -i * 1.41 + 's',
                  animationDuration: 6 + (i % 7) + 's',
                }}
              />
            ))}
          </div>
          {live &&
            props.motion &&
            !props.touring &&
            !props.paused &&
            !busy &&
            !props.fetching &&
            !props.token && (
              <div className="plant-targets">
                {shelves.map(({ room, mobile }) => (
                  <div key={room.width} className={mobile ? 'small-shelves' : 'wide-shelves'}>
                    {room.slots.slice(0, props.count).map(({ x, y, size, plant }) => {
                      const [, , w, h] = crops[plant]
                      return (
                        <button
                          className="shelf-zoom"
                          key={plant}
                          style={{
                            left: (100 * x) / room.width + '%',
                            top: (100 * (y + size * hem[plant])) / room.height + '%',
                            width: (100 * spread * size * w) / h / room.width + '%',
                            height: (100 * size) / room.height + '%',
                          }}
                          title={species[plant]}
                          aria-label={'Look closer at ' + species[plant]}
                          aria-pressed={showGarden && plant === selected}
                          onClick={() => {
                            select(plant)
                            setGarden(true)
                          }}
                        >
                          {showGarden && <PlantArt index={plant} />}
                        </button>
                      )
                    })}
                  </div>
                ))}
              </div>
            )}
          {live &&
            !showGarden &&
            props.motion &&
            !props.fetching &&
            !props.touring &&
            !props.token &&
            !busy &&
            !props.paused && (
              <div className="sofa-actions">
                <button
                  className="window-visit"
                  aria-label="Coffee and mausambi juice by the window"
                  title="Coffee and mausambi juice by the window"
                  onClick={() => controller.current?.windowVisit()}
                />
                <button
                  className="share-tea"
                  aria-label="Share a cup of tea"
                  title="Tea for two"
                  onClick={() => respond('tea')}
                />
                <button
                  className="greet her"
                  aria-label="Wave to her"
                  onClick={() => respond('wave')}
                />
                <button
                  className="greet him"
                  aria-label="Blow a kiss"
                  onClick={() => respond('kiss')}
                />
                <button
                  className="love"
                  aria-label="Share a moment together"
                  onClick={() => respond(hugs.current++ % 2 === 0 ? 'snuggle' : 'duet')}
                >
                  <Heart className="heartbeat" />
                  {burst && (
                    <span key={burst.id} className={'burst ' + burst.kind} aria-hidden>
                      {Array.from({ length: 9 }, (_, i) => (
                        <i
                          key={i}
                          style={{
                            rotate: (i - 4) * 32 + 'deg',
                            animationDelay: i * 0.035 + (burst.kind === 'kiss' ? 1.22 : 0) + 's',
                          }}
                        />
                      ))}
                    </span>
                  )}
                </button>
              </div>
            )}
        </div>
        <Effects active={props.rewards} />
      </div>
      {showGarden && (
        <aside className="garden-view">
          <button className="pill glass" onClick={() => setGarden(false)}>
            <X size={16} /> Back home
          </button>
          <div className="plant-note glass" key={selected}>
            <PlantArt index={selected} />
            <small>
              <Leaf size={14} /> Our garden · {props.count} / 16{' '}
              {props.bonus > 0 && ' +' + props.counter}
            </small>
            <h2>{species[selected]}</h2>
          </div>
        </aside>
      )}
      <input
        ref={slider}
        type="range"
        step=".01"
        defaultValue="0"
        className="tour-time"
        aria-label="Room tour position"
        hidden={!props.touring}
      />
      {props.fetching && !props.paused && !busy && (
        <button className="skip-animation glass" onClick={props.opened}>
          <SkipForward size={16} />
          Open now
        </button>
      )}
      {!props.fetching && !props.touring && props.token && !busy && !props.paused && (
        <div className="speech" aria-live="polite">
          {(['her', 'him'] as const).map(
            (person) =>
              words[person] && (
                <div className={person} key={props.token + person + words[person]}>
                  <span>{words[person]}</span>
                </div>
              ),
          )}
        </div>
      )}
      {busy && !props.paused && props.motion && (
        <button className="skip-animation glass" onClick={() => controller.current?.skip()}>
          <SkipForward size={17} />
          Skip animation
        </button>
      )}
    </>
  )
}

// Keep the original wooden muntins and curtain edges. Only the glass
// changes colour, so the light can fade independently of the wall.
function WindowView() {
  return (
    <>
      {[false, true].map((phone) => {
        const id = phone ? 'bay' : 'arch'
        const panes = phone
          ? [
              'M33 524L55 531V637L33 631Z',
              'M63 535Q84 546 99 565V650L63 640Z',
              'M106 576Q134 606 142 635V662L106 653Z',
              'M34 640L55 646V747L35 745Z',
              'M63 648L99 658V751L63 748Z',
              'M106 660L142 671V755L106 752Z',
              'M35 754L55 755V862L37 865Z',
              'M63 756L99 759V857L63 861Z',
              'M106 759L142 763V851L106 856Z',
              'M37 872L55 870V940L38 925Z',
              'M63 869L99 865V901L80 902L84 949L63 956Z',
              'M106 864L142 858V886L111 884L109 899L106 900Z',
            ]
          : [
              'M84 107L119 118V247L86 239Z',
              'M132 123Q167 138 193 163V264L132 250Z',
              'M205 175Q241 212 261 247V280L205 267Z',
              'M86 249L120 257V377L88 375Z',
              'M133 260L193 274V382L133 378Z',
              'M205 277L261 289V386L205 383Z',
              'M88 385L120 387V505L89 508Z',
              'M133 387L193 390V499L133 504Z',
              'M205 391L261 395V492L205 498Z',
              'M90 517L120 515V612L91 584Z',
              'M133 514L193 508V551L171 548L185 616L133 630Z',
              'M205 507L261 501V527L229 524L226 555L205 551Z',
            ]
        return (
          <svg
            key={id}
            aria-hidden
            className={'landscape ' + id}
            viewBox={phone ? '0 0 250 1100' : '0 0 470 880'}
          >
            <defs>
              <clipPath id={id}>
                {panes.map((d) => (
                  <path key={d} d={d} />
                ))}
              </clipPath>
              {['morning', 'evening'].map((light, i) => (
                <linearGradient key={light} id={id + light} x2="0" y2="1">
                  {(i
                    ? ['#19213c', '#454d78', '#be8a95', '#504d76', '#223556']
                    : ['#9dc6db', '#ffe1bf', '#fff3ce', '#e6bea0', '#97b7b5']
                  ).map((color, k) => (
                    <stop key={k} stopColor={color} offset={[0, 0.47, 0.66, 0.71, 1][k]} />
                  ))}
                </linearGradient>
              ))}
            </defs>
            <g clipPath={'url(#' + id + ')'}>
              <g transform={phone ? 'translate(32 520) scale(.62 .82)' : 'translate(84 105)'}>
                {[false, true].map((night) => (
                  <g key={String(night)} className={night ? 'twilight' : ''}>
                    <rect
                      width="180"
                      height="535"
                      fill={'url(#' + id + (night ? 'evening' : 'morning') + ')'}
                    />
                    <g transform={night ? 'translate(83 191)' : 'translate(78 232)'}>
                      <circle r="57" fill="#fff6cf" opacity=".07" />
                      <circle r="34" fill="#fff6cf" opacity=".14" />
                      <ellipse rx="19" ry={phone ? 14.36 : 19} fill="#fff7d9" />
                    </g>
                    {night && (
                      <g fill="#ffe8c1" className="star-dust">
                        {Array.from({ length: 21 }, (_, i) => (
                          <circle
                            key={i}
                            cx={(i * 43) % 179}
                            cy={27 + ((i * 73) % 207)}
                            r={(i % 3) * 0.4 + 0.6}
                          />
                        ))}
                      </g>
                    )}
                    <path
                      d="M0 303Q32 286 76 307T180 289V363H0"
                      fill={night ? '#585781' : '#e4b9a1'}
                    />
                    <path
                      d="M0 314Q65 348 109 316T180 311V365H0"
                      fill={night ? '#373e65' : '#a4aca8'}
                    />
                    <path
                      d="M0 321Q30 323 67 347L103 365H0M180 330L122 366H180"
                      fill={night ? '#252e53' : '#779597'}
                    />
                  </g>
                ))}
                <g
                  className="ripples"
                  fill="none"
                  stroke="#fff2d0"
                  strokeLinecap="round"
                  strokeWidth="1.2"
                  opacity=".65"
                >
                  <path d="M53 373h47m-27 7h33m-43 9h27m-14 11h9m-21 11h13m9 13h4" />
                </g>
              </g>
            </g>
          </svg>
        )
      })}
    </>
  )
}

const shelves = [true, false].map((mobile) => ({ room: layout(mobile), mobile }))
function PlantArt({ index }: { index: number }) {
  const [x, y, w, h] = crops[index]
  return (
    <svg
      style={{ aspectRatio: w + '/' + h }}
      preserveAspectRatio="none"
      viewBox={[x, y, w, h].join(' ')}
      aria-hidden
    >
      <image href="/home/pots.webp" width="1254" height="1254" />
    </svg>
  )
}
