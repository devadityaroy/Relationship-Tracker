import { useState, useEffect } from 'react'
import { Volume2, VolumeX } from 'lucide-react'
function playGarden() {
  const context = new AudioContext()
  const master = context.createGain()
  master.gain.value = 0.035
  master.connect(context.destination)
  // Soft pentatonic tones over an airy, low-pass filtered breeze.
  const wind = context.createBuffer(1, context.sampleRate * 5, context.sampleRate)
  const samples = wind.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  const breeze = context.createBufferSource()
  breeze.buffer = wind
  breeze.loop = true
  const filter = context.createBiquadFilter()
  filter.frequency.value = 550
  breeze.connect(filter).connect(master)
  breeze.start()
  const notes = [293.66, 440, 587.33, 659.26, 493.88, 392, 293.66, 220]
  let step = 0
  function chime() {
    const t = context.currentTime
    const tone = context.createOscillator()
    tone.frequency.value = notes[step++ % notes.length]
    const level = context.createGain()
    level.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(0.42, t + 0.45)
      .exponentialRampToValueAtTime(0.0001, t + 6)
    tone.connect(level).connect(master)
    tone.start(t)
    tone.stop(t + 6)
  }
  chime()
  function sing() {
    for (const delay of [0, 0.13, 0.27, 0.66, 0.79]) {
      const t = context.currentTime + delay
      const voice = context.createOscillator(),
        level = context.createGain()
      voice.frequency
        .setValueAtTime(1970 + delay * 370, t)
        .exponentialRampToValueAtTime(delay > 0.6 ? 1430 : 3100, t + 0.086)
      level.gain
        .setValueAtTime(0, t)
        .linearRampToValueAtTime(0.24, t + 0.025)
        .exponentialRampToValueAtTime(0.001, t + 0.108)
      voice.connect(level).connect(master)
      voice.start(t)
      voice.stop(t + 0.11)
    }
  }
  window.addEventListener('grove-song', sing)
  const timer = setInterval(chime, 2900)
  return () => {
    window.removeEventListener('grove-song', sing)
    clearInterval(timer)
    master.gain.setTargetAtTime(0, context.currentTime, 0.06)
    setTimeout(() => context.close(), 400)
  }
}
export function Sound() {
  const [on, set] = useState(false)
  useEffect(() => {
    if (on) return playGarden()
  }, [on])
  return (
    <button
      className="icon glass"
      aria-label={on ? 'Mute sounds' : 'Play ambient sounds'}
      aria-pressed={on}
      onClick={() => set(!on)}
    >
      {on ? <Volume2 /> : <VolumeX />}
    </button>
  )
}
