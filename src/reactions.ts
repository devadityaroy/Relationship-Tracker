import { useEffect, useRef, useState } from 'react'
import { interaction, type Pair, type Mood } from './emotions'
import { deviceKey, save, type Feeling } from './store'

const key = deviceKey + '.viewer'
export const viewer = localStorage.getItem(key) || crypto.randomUUID()
localStorage.setItem(key, viewer)

const lines: Record<Mood, string[]> = {
  idle: ['', ''],
  hug: ['Arms wide open…', 'Hold me a little longer?'],
  angry: ['I need a minute.', 'Let’s go slowly.'],
  sorry: ['Can you come sit close?', 'I want to make it right.'],
  sad: ['It’s been a hard day.', 'Stay here with me?'],
  baby: ['Look at these eyes…', 'Extra cuddles today?'],
  happy: ['You make me smile!', 'My favourite person ♥'],
  sleep: ['Just five minutes…', 'Sweet dreams, love.'],
  focus: ['Almost there…', 'One last little thing.'],
  talk: ['Hey, I’m right here.', 'I’m ready to listen.'],
  flowers: ['These are for you.', 'Can we start again?'],
}
export function dialogue(pair: Pair, beat: number) {
  const scene = interaction(pair)
  if (!beat) return scene.words
  const i = beat - 1
  const her = lines[pair.her][i]
  let him = lines[pair.him][i]
  if (scene.angry && (scene.flowers || pair.him === 'happy' || pair.him === 'hug'))
    him = ['Take your time.', 'I’m here for you.'][i]
  if (pair.him === 'idle' && scene.words.him)
    him =
      pair.her === 'sorry'
        ? ['We can talk.', 'Tell me everything.'][i]
        : ['Right here, love.', 'I’ve got you.'][i]
  return { her, him }
}

// The sender sees a preview. Only another device acknowledges the shared
// version. A late acknowledgement cannot clear a newer reaction.
export function useReactions(records: Feeling[], paused: boolean) {
  const playback = useRef({ token: '', elapsed: 0 })
  const [, refresh] = useState(0)
  const [beat, setBeat] = useState(0)
  const active = records.filter(
    (r) =>
      r.mood !== 'idle' &&
      localStorage.getItem(deviceKey + '.seen.' + r.person) !== String(r.version),
  )
  const pair: Pair = { her: 'idle', him: 'idle' }
  for (const r of active) pair[r.person] = r.mood
  const token = active
    .map((r) => r.person + r.version)
    .sort()
    .join('/')
  useEffect(() => {
    if (token !== playback.current.token) {
      playback.current = { token, elapsed: 0 }
      setBeat(0)
    }
    if (!token || paused) return
    let previous = performance.now()
    const visible = () => {
      previous = performance.now()
    }
    document.addEventListener('visibilitychange', visible)
    const tick = () => {
      const now = performance.now()
      if (!document.hidden) playback.current.elapsed += now - previous
      const elapsed = playback.current.elapsed
      previous = now
      setBeat(Math.min(2, Math.floor(elapsed / 3333)))
      if (elapsed < 10000) return
      clearInterval(timer)
      for (const r of active) {
        localStorage.setItem(deviceKey + '.seen.' + r.person, String(r.version))
        if (r.sender !== viewer)
          void save({ ...r, mood: 'idle' }, false, 'seen').catch(() => {
            // Retry on the next visit if offline. A newer version has its own key.
            if (localStorage.getItem(deviceKey + '.seen.' + r.person) === String(r.version))
              localStorage.removeItem(deviceKey + '.seen.' + r.person)
          })
      }
      refresh((n) => n + 1)
    }
    const timer = window.setInterval(tick, 80)
    return () => {
      document.removeEventListener('visibilitychange', visible)
      clearInterval(timer)
    }
  }, [token, paused])
  return { pair, token, beat }
}
