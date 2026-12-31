import { useEffect, useRef, useState } from 'react'
import {
  Feather,
  BookOpen,
  Mail,
  Newspaper,
  BookHeart,
  BookMarked,
  CalendarHeart,
  LibraryBig,
  CarFront,
  Images,
  Utensils,
  Globe,
  HeartHandshake,
  BookCopy,
  Plane,
  Crown,
  Heart,
  Lightbulb,
  LockKeyhole,
  MoonStar,
  Rabbit,
  Sparkles,
  Stars,
  Trophy,
  Check,
} from 'lucide-react'
import { crops } from './pots'
import { collection, milestones, type ProgressRecord, type Reward } from './rewards'

const medals = [
  Feather,
  BookOpen,
  Mail,
  Newspaper,
  BookHeart,
  BookMarked,
  CalendarHeart,
  LibraryBig,
  CarFront,
  Images,
  Utensils,
  Globe,
  HeartHandshake,
  BookCopy,
  Plane,
]
function Keepsake({ id }: { id: string }) {
  const Icon = medals[Number(id.split('-')[1])]
  return <Icon className="keepsake" strokeWidth={1.45} aria-hidden />
}
const icons = {
  lights: Lightbulb,
  wings: Sparkles,
  hearts: Heart,
  stars: Stars,
  glow: MoonStar,
  bow: Rabbit,
  aurora: Crown,
}

export function useRewards(progress: ProgressRecord | null, now: number, trips: number) {
  const items = progress ? milestones(progress, now) : []
  const stamps = collection(progress?.logs ?? 0, trips)
  const earned = items.filter((item) => item.unlocked)
  const [chosen, choose] = useState(() => localStorage.getItem('roys.effects')?.split(',') ?? [])
  const active = earned.filter((item) => chosen.includes(item.id)).map((item) => item.id)
  const [notice, setNotice] = useState('')
  const score = earned.length + stamps.filter((a) => a.unlocked).length
  const last = useRef<number | null>(null)
  useEffect(() => {
    if (!progress) return
    if (last.current !== null && score > last.current) setNotice('New reward unlocked')
    last.current = score
  }, [score, progress])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 5200)
    return () => clearTimeout(timer)
  }, [notice])
  function toggle(id: Reward) {
    const next = chosen.includes(id) ? chosen.filter((v) => v !== id) : [...chosen, id]
    localStorage.setItem('roys.effects', next.join(','))
    choose(next)
  }
  return {
    items,
    earned,
    stamps,
    score,
    active,
    toggle,
    notice,
    acknowledge: () => setNotice(''),
  }
}
export function Achievements({ state }: { state: ReturnType<typeof useRewards> }) {
  return (
    <div className="achievements">
      <Trophy size={32} />
      <h2>Achievements</h2>
      {state.items.length === 0 ? (
        <p className="sub">Waiting for your shared home…</p>
      ) : (
        <>
          <p className="sub">
            {state.score} of {state.items.length + state.stamps.length} achievements unlocked
            together
          </p>
          <div className="award-list">
            {state.items.map((a, i) => {
              const Icon = icons[a.id]
              const on = state.active.includes(a.id)
              return (
                <div key={a.id} className={'award' + (a.unlocked ? ' earned' : '')}>
                  {i === 0 && <h3>Journal entries</h3>}
                  {i === 4 && <h3>Quiet time</h3>}
                  <span className="medal">
                    <Icon size={21} />
                  </span>
                  <div className="award-info">
                    <strong>{a.title}</strong>
                    <small>{a.goal}</small>
                    <span>{a.gift}</span>
                  </div>
                  {a.unlocked ? (
                    <button
                      className="equip"
                      aria-pressed={on}
                      aria-label={a.gift}
                      onClick={() => state.toggle(a.id)}
                    >
                      {on && <Check size={14} />}
                      {on ? 'On' : 'Use'}
                    </button>
                  ) : (
                    <div className="locked">
                      <LockKeyhole size={14} />
                      {a.status}
                      <progress max={1} value={a.ratio} />
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          <p>
            Only a new entry restarts quiet time. Edits and deletions don’t affect it. Both of you
            keep earned rewards.
          </p>
          <small>Choose which effects to show on this device.</small>
          {['Garden collection', 'Date stamps', 'Keepsakes'].map((name, i) => (
            <section className="stamp-page" key={name}>
              <h3>{name}</h3>
              <p>
                {i === 2
                  ? 'Little mementos for the pages you fill and places you go.'
                  : i
                    ? 'Each date leaves a stamp in your album.'
                    : 'Keep a little illustration for every journal milestone.'}
              </p>
              <div>
                {state.stamps
                  .filter((s) =>
                    i === 2 ? s.id.startsWith('keepsake-') : i ? s.cell >= 0 : s.plant >= 0,
                  )
                  .map((s) => (
                    <div key={s.id} className={'stamp' + (s.unlocked ? ' earned' : '')}>
                      {i === 2 ? (
                        <Keepsake id={s.id} />
                      ) : s.plant >= 0 ? (
                        <svg
                          preserveAspectRatio="none"
                          viewBox={crops[s.plant].join(' ')}
                          aria-hidden
                        >
                          <image href="/home/pots.webp" width="1254" height="1254" />
                        </svg>
                      ) : (
                        <svg
                          preserveAspectRatio="none"
                          viewBox={[
                            (s.cell % 3) * 512 + 2,
                            Math.floor((s.cell % 6) / 3) * 512 + 2,
                            508,
                            508,
                          ].join(' ')}
                          aria-hidden
                        >
                          <image
                            href={s.cell < 6 ? '/home/trips.webp' : '/home/dates.webp'}
                            width="1536"
                            height="1024"
                          />
                        </svg>
                      )}
                      <span>{s.title}</span>
                      <small>
                        {s.unlocked
                          ? '✓ Earned'
                          : Math.min(s.value, s.goal) + ' / ' + s.goal + ' ' + s.unit}
                      </small>
                    </div>
                  ))}
              </div>
            </section>
          ))}
        </>
      )}
    </div>
  )
}
export function Effects({ active }: { active: Reward[] }) {
  return (
    <div className="effects" aria-hidden>
      {active.includes('aurora') && <div className="aurora" />}
      {active.includes('hearts') &&
        Array.from({ length: 13 }, (_, i) => (
          <Heart
            className="heart-drift"
            key={i}
            size={10 + (i % 4) * 3}
            style={{ left: 8 + i * 7 + '%', animationDelay: -i * 1.7 + 's' }}
          />
        ))}
      {active.includes('stars') &&
        Array.from({ length: 7 }, (_, i) => (
          <i
            key={i}
            className="shooting-star shower"
            style={{
              left: 33 + i * 7 + '%',
              top: 11 + ((i * 7) % 14) + '%',
              animationDelay: -i * 1.3 + 's',
            }}
          />
        ))}
      {active.includes('glow') &&
        [14, 29, 73, 86].map((x, i) => (
          <div
            className="honey"
            key={x}
            style={{ left: x + '%', animationDelay: -i * 2.4 + 's' }}
          />
        ))}
    </div>
  )
}
