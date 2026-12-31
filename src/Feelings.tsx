import { useState } from 'react'
import { choices, feelings, type Person, type Mood } from './emotions'
import { viewer } from './reactions'
import { save, type Feeling } from './store'
import './feelings.css'

// One record per person, scoped to the shared home.
const ids = {
  her: 'b978c127-e9fb-453d-8708-67272dc59d14',
  him: '40f2c103-6ec4-462e-b8f0-01eafaec9c01',
}
export function Feelings({
  person,
  current,
  selected,
  close,
}: {
  person: Person
  selected: Mood
  current?: Feeling
  close: () => void
}) {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  async function choose(mood: Mood) {
    if (mood === 'idle' && (!current || current.mood === 'idle')) return close()
    setPending(true)
    try {
      await save({
        type: 'feeling',
        sender: viewer,
        person,
        mood,
        id: ids[person],
        version: current?.version ?? 0,
        date: new Date().toISOString(),
      })
      close()
    } catch (e) {
      setError((e as Error).message)
      setPending(false)
    }
  }
  return (
    <>
      <h2>{person === 'her' ? 'Her' : 'His'} mood</h2>
      <p>How are you feeling right now?</p>
      <div className="feeling-grid">
        {choices[person].map((mood) => (
          <button
            key={mood}
            disabled={pending}
            aria-pressed={selected === mood}
            onClick={() => choose(mood)}
          >
            <span aria-hidden>{feelings[mood][0]}</span>
            {feelings[mood][1]}
          </button>
        ))}
      </div>
      <small>
        Plays for 10 seconds now and when your partner opens Home. Tap again to replay.
      </small>
      {error && <p role="alert">{error}</p>}
    </>
  )
}
