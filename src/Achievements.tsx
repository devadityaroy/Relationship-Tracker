import { useEffect, useRef, useState, type CSSProperties } from 'react'
import {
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
import { milestones, type ProgressRecord, type Reward } from './rewards'

const icons = {
  lights: Lightbulb,
  wings: Sparkles,
  hearts: Heart,
  stars: Stars,
  glow: MoonStar,
  bow: Rabbit,
  aurora: Crown,
}

export function useRewards(progress: ProgressRecord | null, now: number) {
  const items = progress ? milestones(progress, now) : []
  const earned = items.filter((item) => item.unlocked)
  const [chosen, choose] = useState(() => localStorage.getItem('roys.effects')?.split(',') ?? [])
  const active = earned.filter((item) => chosen.includes(item.id)).map((item) => item.id)
  const [notice, setNotice] = useState('')
  const last = useRef<number | null>(null)
  useEffect(() => {
    if (!progress) return
    if (last.current !== null && earned.length > last.current) setNotice('New reward unlocked')
    last.current = earned.length
  }, [earned.length, progress])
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
  return { items, earned, active, toggle, notice, acknowledge: () => setNotice('') }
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
            {state.earned.length} of {state.items.length} rewards unlocked together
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
            Only a new entry restarts quiet time. Edits and deletions don’t affect it. Both of
            you keep earned rewards.
          </p>
          <small>Choose which effects to show on this device.</small>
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
      {active.includes('wings') && (
        <div className="butterflies azure">
          <i />
          <i />
        </div>
      )}
      {active.includes('lights') && (
        <div className="festoon">
          {Array.from({ length: 29 }, (_, i) => (
            <i
              key={i}
              style={
                {
                  left: (i / 28) * 100 + '%',
                  top: Math.abs(Math.sin((i * Math.PI) / 14)) * 100 + '%',
                  animationDelay: -i * 0.46 + 's',
                } as CSSProperties
              }
            />
          ))}
        </div>
      )}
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
