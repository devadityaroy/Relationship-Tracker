import { mix, smooth, type Layout } from './pose.ts'
import { pulse, resting, sofa, walkProgress } from './routine.ts'

export const pickupTime = 4.09
export const readTime = 10.8
export const pitch = 0.135

// Book and palms share the same target throughout the pickup. Its closed
// cover rests on the top of the mantel in the coordinates of each painting.
export function journalWalk(room: Layout, t: number) {
  const phone = room.width === 852
  const seat = sofa(room)
  const start = room.center + 81 * seat.size
  const end = phone ? 506 : 876
  const ground = phone ? 1036 : 796
  const dx = end - start
  const dz = (ground - seat.y) / Math.sin(pitch)
  const distance = Math.hypot(dx, dz)
  const heading = Math.atan2(dx, dz)
  const steps = Math.max(2, Math.ceil(distance / (60 * seat.size)))
  const outbound = walkProgress((t - 1.99) / 1.14)
  const inbound = walkProgress((t - 6.27) / 1.14)
  const progress = outbound - inbound
  const returning = t >= 5.1
  const rise = pulse(t, 0.34, 1.19, 8.04, 9.02)
  const turn = smooth((t - 1.19) / 0.8)
  const reach = smooth((t - 3.13) / 0.36)
  const pivot = smooth((t - 5.1) / 1.17)
  const face = smooth((t - 7.41) / 0.63)
  const pose = {
    ...resting(room),
    x: mix(start, end, progress),
    y: mix(seat.y, ground, progress),
    social: 1 - smooth(t / 0.4),
    sit: 1 - rise,
    lean: pulse(t, 0.12, 0.54, 0.71, 1.32) + pulse(t, 8.04, 8.41, 8.55, 9.02),
    yaw:
      heading * turn +
      (Math.PI / 2 - heading) * reach +
      (heading - 1.5 * Math.PI) * pivot +
      (Math.PI - heading) * face,
    turn: 0.78 * Math.sin(2 * Math.PI * (turn + reach + 2 * pivot + face)),
    steps,
    step: steps * (returning ? inbound : outbound),
    stride: distance / (steps * seat.size),
  }
  const grip = smooth((t - 3.49) / (pickupTime - 3.49))
  const lift = smooth((t - pickupTime) / 1.01)
  const read = smooth((t - 9.03) / 1.04)
  const shelf = {
    x: end + 118 * seat.size,
    y: (phone ? 739 : 409) - 16 * seat.size,
    size: seat.size,
  }
  const high = (ground - shelf.y) / (seat.size * Math.cos(pitch)) - 249
  const carry = pulse(t, 4.28, 5.13, 7.83, 8.83)
  const book = {
    x: -64 * read,
    y: mix(high, 67, lift) + 30 * Math.sin(lift * Math.PI) + 10 * read,
    z: 118 + 13 * Math.sin(lift * Math.PI) + 28 * read - 47 * carry,
    tilt: mix(-Math.PI / 2, -0.36, lift) - 0.29 * read,
  }
  return { pose, shelf, book, grip, read, lift, progress, carried: t >= pickupTime }
}
