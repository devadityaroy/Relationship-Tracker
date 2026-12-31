import { smooth } from './pose.ts'
import { pulse } from './routine.ts'

// The same animation clock drives both rigs. A tap can interrupt the idle
// choreography, but fades out before either character leaves the sofa.
export type Gesture = 'snuggle' | 'wave' | 'kiss' | 'duet' | 'tea'
export type Moment = { kind: Gesture; start: number; end?: number }
export function gestures(t: number, social: number, moment?: Moment) {
  const age = moment ? (moment.end ?? t) - moment.start : -1
  const fade = moment?.end === undefined ? 1 : 1 - smooth((t - moment.end) / 0.32)
  const active = fade * pulse(age, 0, 0.48, 3.25, 4.1)
  const time = (t + 3) % 42
  const idle = social * (1 - active)
  const tea = moment?.kind === 'tea' ? social * active : 0
  const toast = tea * pulse(age, 0.45, 1.18, 1.62, 2.18)
  const sip = tea * pulse(age, 1.78, 2.32, 2.78, 3.26)
  const snuggle = moment?.kind === 'snuggle' ? social * active : 0
  const cuddle = snuggle * pulse(age, 0.32, 1.27, 2.94, 3.6)
  const look =
    idle *
      (pulse(time, 1, 4, 8, 10) + pulse(time, 13, 15, 22, 26) + pulse(time, 31, 33, 37, 40)) +
    snuggle +
    tea * 0.45
  const hug = idle * (pulse(time, 9, 12, 22, 25) + pulse(time, 26, 28, 34, 37)) + cuddle
  const settle =
    idle * (pulse(time, 11, 14, 19, 22) + pulse(time, 28, 31, 33, 35)) +
    cuddle * pulse(age, 1, 1.66, 2.71, 3.2)
  const hold =
    idle * (1 - pulse(time, 7, 9, 24, 26) - pulse(time, 26, 28, 37, 39)) +
    (social * active - cuddle - tea)
  const comfort = idle * pulse(time, 2, 4, 6, 7.5)
  const laugh =
    idle * pulse(time, 34, 35, 36, 38) +
    social * active * pulse(age, 2.3, 2.8, 3, 3.6) * (1 - snuggle)
  const kiss = moment?.kind === 'kiss' ? social * fade * pulse(age, 0.18, 0.86, 1.84, 2.66) : 0
  const release = pulse(age, 1, 1.76, 2.6, 3)
  const duet = moment?.kind === 'duet'
  // Once per idle loop she waves first, then he joins a beat later.
  const wave = (woman: boolean) => {
    const delay = woman ? 0 : 0.4
    const invited = duet || (woman && moment?.kind === 'wave')
    return (
      idle * pulse(time - delay, 38, 38.75, 40.36, 41.5) +
      (invited ? social * fade * pulse(age - delay, 0.1, 0.78, 2.08, 2.84) : 0)
    )
  }
  return { tea, toast, sip, look, hug, settle, hold, comfort, laugh, kiss, release, wave, cuddle }
}
