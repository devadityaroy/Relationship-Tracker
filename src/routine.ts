import { clamp, mix, smooth, visit, type Layout, type Point, type Slot } from './pose.ts'
export const pi = Math.PI
export const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  smooth((t - a) / (b - a)) * smooth((d - t) / (d - c))
export function sofa(scene: Layout) {
  const phone = scene.width === 852
  const size = phone ? 0.73 : 1.06
  return { size, x: scene.center - 81 * size, y: phone ? 1050 : 799 }
}

function base(scene: Layout) {
  const { x, y, size } = sofa(scene)
  return {
    x,
    y,
    size,
    yaw: 0,
    sit: 1,
    lean: 0,
    social: 1,
    step: 0,
    steps: 0,
    stride: 0,
    turn: 0,
    window: 0,
    drink: 0,
    sip: 0,
    nestle: 0,
    reachCup: 0,

    reach: 0,
    weight: 0,
    transfer: 0,

    slot: undefined as Slot | undefined,
    delta: 0,
  }
}
type PoseBase = ReturnType<typeof base>
export type Pose = PoseBase & { partner?: PoseBase }
export const resting = (scene: Layout): Pose => base(scene)
type Segment = { seconds: number; sample: (t: number) => Pose }
function wrap(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

// Ease just the first and last steps. A full smoothstep would make
// the middle of a long walk nearly twice as fast as the rest.
export function walkProgress(time: number, ramp = 0.15) {
  const t = clamp(time)
  const distance =
    t < ramp
      ? (t * t) / (2 * ramp)
      : t > 1 - ramp
        ? 1 - ramp - (1 - t) ** 2 / (2 * ramp)
        : t - ramp / 2
  return distance / (1 - ramp)
}

// Choreograph in floor coordinates. One stride has a planted half and a
// returning half. Distance drives the feet even during acceleration.
export function route(scene: Layout, count: number, target: number) {
  if (count === target) return []
  const home = resting(scene),
    size = scene.scale,
    delta = Math.sign(target - count)
  const segments: Segment[] = []
  let current: Pose = { ...home, social: 0, sit: 0 }
  const rise = (t: number) => ({
    ...home,
    social: 1 - smooth(t * 3),
    sit: 1 - smooth((t - 0.34) / 0.66),
    lean: pulse(t, 0.21, 0.49, 0.56, 0.96),
  })
  segments.push({ seconds: 1.65, sample: rise })
  function pivot(yaw: number) {
    const from = current,
      difference = wrap(yaw - from.yaw)
    if (Math.abs(difference) < 0.02) return
    segments.push({
      seconds: 0.24 + Math.abs(difference) * 0.31,
      sample: (t) => ({
        ...from,
        yaw: from.yaw + difference * smooth(t),
        turn: Math.sin(2 * pi * t) * Math.min(1, Math.abs(difference)),
      }),
    })
    current = { ...from, yaw }
  }
  function walk(to: Point, scale = size) {
    const dx = (to.x - current.x) / size,
      dz = (to.y - current.y) / (Math.sin(0.135) * size)
    const distance = Math.hypot(dx, dz)
    if (distance < 0.01) return
    pivot(Math.atan2(dx, dz))
    const from = current
    const steps = Math.max(2, Math.ceil(distance / 70))
    segments.push({
      seconds: 0.21 + distance / 212,
      sample: (t) => {
        const u = walkProgress(t)
        const atScale = mix(from.size, scale, u)
        return {
          ...from,
          x: mix(from.x, to.x, u),
          y: mix(from.y, to.y, u),
          size: atScale,
          step: u * steps,
          steps,
          stride: (distance * size) / (steps * atScale),
        }
      },
    })
    current = { ...from, ...to, size: scale }
  }
  const aisle = { x: home.x, y: scene.floor }
  walk(aisle)
  let visible = count
  function addVisit(index: number) {
    const slot = scene.slots[index]
    walk(visit(scene, slot))
    pivot(1.17)
    const from = current
    segments.push({
      seconds: 1.28,
      sample: (t) => ({
        ...from,
        slot,
        delta,
        transfer: t,
        reach: pulse(t, 0, 0.29, 0.67, 1),
        weight: delta > 0 ? smooth((t - 0.43) / 0.4) : 1 - smooth((t - 0.17) / 0.4),
      }),
    })
  }
  while (visible !== target) {
    addVisit(delta > 0 ? visible : visible - 1)
    visible += delta
  }
  walk(aisle)
  walk({ x: home.x, y: home.y }, home.size)
  pivot(0)
  segments.push({ seconds: 1.65, sample: (t) => rise(1 - t) })
  return segments
}

// A single saved snapshot may contain several removals. Keep the count at
// the last completed hand-off so no plant is duplicated between segments.
export class Routine {
  readonly segments: Segment[]
  elapsed = 0
  index = 0
  count: number
  readonly start: number
  readonly target: number
  constructor(scene: Layout, count: number, target: number) {
    this.start = count
    this.target = target
    this.segments = route(scene, count, target)
    this.count = count
  }
  reframe(room: Layout) {
    // Both layouts have the same order of stops, with different travel times.
    const next = new Routine(room, this.start, this.target)
    next.count = this.count
    next.index = this.index
    next.elapsed =
      (this.elapsed * next.segments[this.index].seconds) / this.segments[this.index].seconds
    return next
  }
  advance(seconds: number) {
    this.elapsed += seconds
    while (this.index < this.segments.length) {
      const segment = this.segments[this.index]
      if (this.elapsed < segment.seconds)
        return segment.sample(clamp(this.elapsed / segment.seconds))
      this.elapsed -= segment.seconds
      this.count += segment.sample(1).delta
      this.index++
    }
  }
}

// Successive footfalls are fixed in floor space. The leading foot takes a
// shorter first step and the other foot catches up at the destination.
export function footfall(step: number, steps: number, foot: number) {
  if (!steps) return { offset: 0, lift: 0 }
  const k = Math.min(steps - 1, Math.floor(step))
  const swinging = k % 2 === foot
  const u = step - k
  const position = swinging
    ? mix(k < 2 ? 0 : k - 0.5, k >= steps - 2 ? steps : k + 1.5, smooth(u))
    : k === 0
      ? 0
      : k === steps - 1
        ? steps
        : k + 0.5
  return { offset: position - step, lift: swinging ? Math.sin(u * pi) ** 2 : 0 }
}

// The two plates have different perspective. Anchor each hip on the
// upholstered stone ledge, just inside the front seam, in artwork units.
export function windowSeat(room: Layout, woman: boolean) {
  const phone = room.width === 852
  const size = phone ? 0.505 : 0.81
  const x = (phone ? 99 : 220) + (woman ? -73 : 73) * size
  const edge = phone ? 983 - x * 0.48 : 763 - x * 0.37
  const inset = (woman ? 24 : 7) * size
  return { x, y: edge - inset + (woman ? 119 : 125) * size, size }
}

export const windowDuration = 24
export function windowPose(room: Layout, t: number): Pose {
  const returning = t > windowDuration / 2
  const outing = Math.min(t, windowDuration - t)
  function track(woman: boolean) {
    // She sets off first. On the way back he's nearest the sofa and leads.
    const time = outing - (woman ? 0 : 0.54)
    const travel = walkProgress((time - 2.36) / (woman ? 3.32 : 3.12), woman ? 0.17 : 0.12)
    const leave = smooth((time - 1.48) / 0.88)
    const end = woman ? 5.68 : 5.48
    const arrive = smooth((time - end) / 0.87)
    const stand = pulse(time, 0.4, 1.48, end + 0.87, end + 1.96)
    const p = base(room)
    const sign = woman ? 1 : -1
    p.x = room.center - sign * 81 * p.size
    const seat = windowSeat(room, woman)
    // Approach the open floor in front of the sill, then plant hands
    // and scoot backwards onto it. The feet leave the floor only here.
    const phone = room.width === 852
    const floor = phone ? (woman ? 1124 : 1096) : woman ? 880 : 852
    const approach = seat.x + (phone ? 15 : 24)
    const settle = smooth((time - end - 1.02) / 0.84)
    const dx = approach - p.x
    const dz = (floor - p.y) / Math.sin(0.135)
    const length = Math.hypot(dx, dz)
    const heading = Math.atan2(dx, dz) + (returning ? pi : 0)
    const size = mix(p.size, seat.size, travel)
    const steps = Math.ceil(length / ((woman ? 57 : 69) * (p.size + seat.size) * 0.5))
    return {
      ...p,
      x: mix(mix(p.x, approach, travel), seat.x, settle),
      y: mix(mix(p.y, floor, travel), seat.y, settle) - Math.sin(settle * pi) * 16 * size,
      size,
      social: 1 - smooth(outing / 0.38),
      window: travel,
      sit: 1 - stand,
      lean:
        pulse(time, 0.26, 0.58, 0.82, 1.48) +
        pulse(time, end + 0.87, end + 1.26, end + 1.45, end + 1.96),
      yaw: heading * (leave - arrive),
      steps,
      step: steps * (returning ? 1 - travel : travel),
      stride: length / (steps * size),
      turn: Math.sin(pi * 2 * (leave + arrive)) * Math.min(1, Math.abs(heading)),
      reachCup: smooth((time - 7.67) / 0.63),
      drink: smooth((time - 8.3) / 0.73),
      sip: pulse(t - (woman ? 0 : 1.08), 9.34, 10.34, 11.02, 12.18),
      nestle: pulse(outing, 8.3, 9.55, 13, 14),
    }
  }
  return { ...track(true), partner: track(false) }
}
