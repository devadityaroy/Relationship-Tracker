import { clamp, mix, smooth, visit, type Layout, type Point, type Slot } from './pose.ts'
export const pi = Math.PI
export const pulse = (t: number, a: number, b: number, c: number, d: number) =>
  smooth((t - a) / (b - a)) * smooth((d - t) / (d - c))
export function sofa(scene: Layout) {
  const phone = scene.width === 852
  const size = phone ? 0.68 : 1
  return { size, x: scene.center - 81 * size, y: phone ? 1146 : 735 }
}

export function resting(scene: Layout) {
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
    stairs: 0,
    reach: 0,
    weight: 0,
    lift: 0,
    slot: undefined as Slot | undefined,
    delta: 0,
  }
}
export type Pose = ReturnType<typeof resting>
type Segment = { seconds: number; sample: (t: number) => Pose }
function wrap(a: number) {
  return Math.atan2(Math.sin(a), Math.cos(a))
}

// Choreograph in floor coordinates. One stride has a planted half and a
// returning half. Distance drives the feet even during acceleration.
export function route(scene: Layout, count: number, target: number) {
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
      seconds: 0.18 + Math.abs(difference) * 0.24,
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
      dz = (to.y - current.y) / (0.34 * size)
    const distance = Math.hypot(dx, dz)
    if (distance < 0.01) return
    pivot(Math.atan2(dx, dz))
    const from = current
    const steps = Math.max(2, Math.ceil(distance / 88))
    segments.push({
      seconds: 0.23 + distance / 255,
      sample: (t) => {
        // Constant velocity through the middle, easing into and out of the first and last steps.
        const r = 0.18
        const u =
          (t < r ? (t * t) / (2 * r) : t > 1 - r ? 1 - r - (1 - t) ** 2 / (2 * r) : t - r / 2) /
          (1 - r)
        return {
          ...from,
          x: mix(from.x, to.x, u),
          y: mix(from.y, to.y, u),
          size: mix(from.size, scale, u),
          step: u * steps,
          steps,
          stride: distance / steps,
        }
      },
    })
    current = { ...from, ...to, size: scale }
  }
  function climb(ground: number, destination: number, ascending: boolean) {
    const start = current
    const height = Math.abs(destination - ground) / size
    segments.push({
      seconds: 1.05,
      sample: (t) => {
        const u = ascending ? t : 1 - t
        const progress = smooth((u - 0.26) / 0.56)
        return { ...start, y: mix(ground, destination, progress), stairs: height, step: u }
      },
    })
    current = { ...start, y: ascending ? destination : ground }
  }
  const phone = scene.width === 852
  const aisle = { x: home.x, y: phone ? 1190 : 784 }
  walk(aisle)
  let visible = count
  function addVisit(index: number) {
    const slot = scene.slots[index]
    const side = Math.sign(slot.x - scene.center)
    const to = visit(scene, slot)
    const high = to.y < aisle.y
    const ground = high ? 843 : to.y
    walk({ x: to.x, y: ground })
    pivot(side * (high && slot.plant === 4 ? 2.69 : high ? 2.1 : 1.93))
    if (high) climb(ground, to.y, true)
    const from = current
    segments.push({
      seconds: delta ? 1.85 : 2.1,
      sample: (t) => {
        const u = delta === 1 ? 1 - t : t
        return {
          ...from,
          slot,
          delta,
          reach: pulse(u, 0, 0.32, 0.7, 1),
          lift: delta ? smooth((u - 0.35) / 0.33) : 0,
          weight: delta ? 1 - smooth((u - 0.54) / 0.22) : 1,
        }
      },
    })
    if (high) climb(ground, to.y, false)
  }
  if (!delta) addVisit(count ? count - 1 : 0)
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
  constructor(scene: Layout, count: number, target: number) {
    this.segments = route(scene, count, target)
    this.count = count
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
