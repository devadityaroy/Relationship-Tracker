import { useEffect, useRef, useState } from 'react'
import { Camera, ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { place, itinerary, filmCue, filmLength, takeLength } from './journeys'
import { driveArt, photograph } from './driveFrame'
import { invitation, drive, celebration, album } from './dateJourney'
import { setting } from './dateProps'
import { travelRig } from './travelRig'
import { smooth } from './pose'
import './trips.css'

const captureAt = 2.25
const cache = new Map<number, string[]>()
function useFilm(index: number, playing: boolean, finish?: () => void, night = false) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [prints, setPrints] = useState<string[]>([])
  const [chapter, setChapter] = useState(-4)
  const [failed, setFailed] = useState(false)
  const done = useRef(finish)
  done.current = finish
  useEffect(() => {
    setFailed(false)
    setPrints([])
    if (index < 0) return
    if (!playing && cache.has(index)) {
      setPrints(cache.get(index)!)
      return
    }
    let cancelled = false,
      frame = 0
    const atlas = new Image()
    const date = itinerary(index)
    atlas.src = date.cell >= 6 ? '/home/dates.webp' : '/home/trips.webp'
    const rig = travelRig(index)
    const canvas = ref.current!
    const c = canvas.getContext('2d')!
    const result: string[] = []
    const photos: HTMLCanvasElement[] = []
    const house = new Image(),
      photo = new Image()
    if (playing) {
      house.src = night ? '/home/night.webp' : '/home/room.webp'
      photo.src = driveArt
    }
    const cell = date.cell % 6
    function background() {
      c.drawImage(
        atlas,
        (cell % 3) * 512 + 2,
        Math.floor(cell / 3) * 512 + 2,
        508,
        508,
        0,
        0,
        768,
        768,
      )
    }
    function draw(t: number, pose: number) {
      c.save()
      const zoom = 1 + 0.033 * smooth(t / takeLength)
      c.translate(384, 384)
      c.scale(zoom, zoom)
      c.translate(-384, -384)
      background()
      const shot = date.poses[pose]
      if (rig) {
        setting(c, shot, t, false)
        c.drawImage(rig.render(t, pose), 0, 0)
        setting(c, shot, t, true)
      } else c.drawImage(roomPair, 80, 114, 608, 598)
      c.restore()
    }
    function capture(i: number) {
      draw(captureAt, i)
      if (playing) {
        const copy = document.createElement('canvas')
        copy.width = copy.height = 288
        copy.getContext('2d')!.drawImage(canvas, 0, 0, 288, 288)
        photos.push(copy)
      }
      result.push(canvas.toDataURL('image/webp', 0.92))
      if (result.length === 3) {
        if (cache.size >= 6) cache.delete(cache.keys().next().value!)
        cache.set(index, [...result])
      }
      setPrints([...result])
    }
    const roomPair = new Image()
    if (!rig) roomPair.src = '/home/seated.webp'
    Promise.all([
      atlas.decode(),
      rig ? null : roomPair.decode(),
      playing && house.decode(),
      playing && photo.decode(),
    ])
      .then(() => {
        if (cancelled) return
        if (!playing) {
          date.poses.forEach((_, i) => capture(i))
          return
        }
        const previousFrame = document.createElement('canvas')
        previousFrame.width = previousFrame.height = 768
        let time = 0,
          previous = 0,
          current = -4
        function tick(now: number) {
          if (cancelled) return
          if (previous && now - previous < 32) {
            frame = requestAnimationFrame(tick)
            return
          }
          if (previous && !document.hidden) time += Math.min(0.1, (now - previous) / 1000)
          previous = now
          if (time >= filmLength) return done.current?.()
          const { pose, local } = filmCue(time)
          if (current !== pose) {
            if (current !== -4) previousFrame.getContext('2d')!.drawImage(canvas, 0, 0)
            current = pose
            setChapter(pose)
          }
          if (pose >= 0 && pose < 3 && local >= captureAt && result.length === pose) capture(pose)
          if (pose === 3) {
            c.drawImage(previousFrame, 0, 0)
            album(c, photos, local)
          } else if (pose < 0) {
            c.save()
            if (pose === -3) {
              c.drawImage(house, 315, 96, 768, 768, 0, 0, 768, 768)
              photograph(c, photo, local, night)
            } else if (pose === -2)
              drive(
                c,
                local,
                night,
                date.title,
                background,
                rig ? rig.render(local, pose) : roomPair,
              )
            else {
              background()
              setting(c, date.poses[0], 0, false)
            }
            if (rig && pose !== -2) {
              c.drawImage(rig.render(local, pose), 0, 0)
              if (pose === -3) invitation(c, local)
              if (pose === -1) setting(c, date.poses[0], 0, true)
            } else if (!rig && pose !== -2) c.drawImage(roomPair, 80, 114, 608, 598)
            c.restore()
          } else {
            draw(local, pose)
            if (pose === 2) celebration(c, local - 0.85)
          }
          // Pull the entire previous print away in one piece. There is
          // never an unoccupied background or a crossfade of two bodies.
          if (pose !== -3 && pose !== 3 && local < 0.73) {
            const u = smooth(local / 0.73)
            c.save()
            c.translate(384 - 860 * u, 384 + 115 * u)
            c.rotate(-0.16 * u)
            c.fillStyle = '#fff5df'
            c.fillRect(-397, -397, 794, 818)
            c.drawImage(previousFrame, -384, -384)
            c.restore()
          }
          frame = requestAnimationFrame(tick)
        }
        frame = requestAnimationFrame(tick)
      })
      .catch(() => {
        if (!cancelled) setFailed(true)
      })
    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      rig?.dispose()
    }
  }, [index, playing, night])
  return { ref, prints, failed, chapter }
}

export function Trip({
  index,
  close,
  preview,
  night,
}: {
  night: boolean
  index: number
  close: () => void
  preview: boolean
}) {
  const [evening] = useState(night)
  const [leaving, leave] = useState(false)
  const { ref, prints, failed, chapter } = useFilm(index, true, () => leave(true), evening)
  useEffect(() => {
    if (!leaving) return
    const timer = window.setTimeout(close, 480)
    return () => clearTimeout(timer)
  }, [leaving, close])
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialog.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className={leaving ? 'film leaving' : 'film'}
      onCancel={close}
      aria-label="Our date"
    >
      <canvas width="768" height="768" ref={ref} />
      {chapter === -4 && !failed && <p role="status">Getting ready for our date…</p>}
      <strong>
        {preview ? 'Preview · ' : 'Date ' + (index + 1) + ' · '}
        {place(index)}
      </strong>
      <button className="icon glass" aria-label="Return home" onClick={close}>
        <X />
      </button>
      {failed && <p role="alert">Couldn’t load the scenery. Close and try again.</p>}
      <section className="film-strip">
        <span key={chapter}>
          {chapter === -4
            ? ''
            : chapter === -3
              ? 'Five more happy days. A date for two?'
              : chapter === -2
                ? 'The long way, just us'
                : chapter === -1
                  ? 'Here we are, love'
                  : chapter === 3
                    ? preview
                      ? 'Three little memories'
                      : 'Saved in Our days together'
                    : itinerary(index).poses[chapter]}
        </span>
        {prints.map((src, i) => (
          <img key={i} src={src} alt={itinerary(index).poses[i]} />
        ))}
      </section>
    </dialog>
  )
}

export function Gallery({
  points,
  total,
  play,
}: {
  points: number
  total: number
  play: (i: number) => void
}) {
  const [selected, setIndex] = useState(Math.max(0, total - 1))
  const index = Math.max(0, Math.min(selected, total - 1))
  const [zoom, setZoom] = useState<number | null>(null)
  const { ref, prints, failed } = useFilm(total ? index : -1, false)
  function change(step: number) {
    setZoom(null)
    setIndex(index + step)
  }
  return (
    <section className="passport">
      <h2>Our days together</h2>
      <p>
        {points === 5
          ? 'Date unlocked · ' + place(total - 1)
          : '+' + points + ' / 5 · Next up, ' + place(total)}
      </p>
      <progress aria-label="Bonus days toward the next date" value={points} max={5} />
      <canvas hidden width="768" height="768" ref={ref} />
      {total ? (
        <>
          <div className="row">
            <button
              className="icon glass"
              aria-label="Previous date"
              disabled={!index}
              onClick={() => change(-1)}
            >
              <ChevronLeft />
            </button>
            <b>
              {place(index)} · {index + 1} / {total}
            </b>
            <button
              className="icon glass"
              aria-label="Next date"
              disabled={index >= total - 1}
              onClick={() => change(1)}
            >
              <ChevronRight />
            </button>
          </div>
          {failed && <p role="alert">Couldn’t load the pictures.</p>}
          {!prints.length && !failed && <p role="status">Developing photos…</p>}
          <div className="prints">
            {prints.map(
              (src, i) =>
                (zoom === null || zoom === i) && (
                  <button
                    key={i}
                    className={zoom === i ? 'big' : ''}
                    onClick={() => setZoom(zoom === i ? null : i)}
                  >
                    <img src={src} alt={place(index)} />
                    {itinerary(index).poses[i]}
                  </button>
                ),
            )}
          </div>
        </>
      ) : (
        <>
          <div className="first-stop">
            <Camera /> Candlelight dinner
          </div>
          <p>
            With all 16 plants at home, each extra happy entry earns a bonus day. The first date
            brings flower crowns and the second earns his watch.
          </p>
          <p>
            First dinner, then a picnic, then the beach. After each date the count returns to +0.
            Five more bonus days unlock the next outing and three photos.
          </p>
        </>
      )}
      {!total && (
        <button className="pill glass" onClick={() => play(2)}>
          Preview beach
        </button>
      )}
      <button className="pill glass" onClick={() => play(index)}>
        <Play size={17} />
        {total ? 'Replay date' : 'Preview dinner'}
      </button>
    </section>
  )
}
