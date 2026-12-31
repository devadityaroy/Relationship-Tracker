import { group, oval, section, mesh, line, sides, v, type Parent } from './clay'
import { ConeGeometry } from 'three'
import { mix, smooth, clamp, type Layout } from './pose'
import { footfall, pulse, pi } from './routine'
const ginger = '#fa8d29',
  white = '#fff3db',
  stripe = '#cd551c',
  ink = '#402328'
function paws(body: Parent, side: number, front: number) {
  const leg = section(body, ginger, 13, 9)
  const joint = oval(body, ginger, 0, 0, 0, 14, 19, 14)
  const foot = oval(body, white, 0, 0, 0, 10, 9, 15)
  return (
    height: number,
    swing: number,
    air: number,
    stretch: number,
    groom: number,
    tap: number,
    sit: number,
    nap: number,
  ) => {
    const reach = front === 1 ? stretch * 28 : 0
    const wash = front === 1 && side === -1 ? groom : 0
    const play = front === 1 && side === 1 ? tap : 0
    const z = front * 31
    const shoulder = v(side * 14, height, z)
    const ankle = v(
      side * 14,
      9 + air * 15 + wash * 44 + play * 18,
      z + swing + reach + wash * 30 + play * 37 + sit * 12 + nap * 21,
    )
    leg(shoulder, ankle)
    joint.position.copy(shoulder)
    foot.position.copy(ankle)
  }
}
function model(parent: Parent) {
  const root = group(parent),
    body = group(root)
  const chest = oval(body, ginger, 0, 0, 0, 29, 30, 60)
  const bib = oval(body, white, 0, 0, 33, 25, 26, 20)
  const rump = oval(body, ginger, 0, 0, -29, 32, 32, 33)
  const head = group(body)
  oval(head, ginger, 0, 0, 0, 42, 36, 35)
  oval(head, white, 0, -13, 20, 29, 21, 15)
  const ears = group(head)
  const bow = group(head, 25, 26, 14)
  const eyes = group(head),
    closed = group(head)
  for (const s of sides) {
    const ear = group(ears, s * 26, 30, 0)
    ear.rotation.z = -s * 0.37
    mesh(ear, new ConeGeometry(16, 34, 20), '#fa8d29')
    const inside = mesh(ear, new ConeGeometry(10, 22, 20), '#f48a74')
    inside.position.set(0, -1, 5)
    oval(eyes, ink, 17 * s, 0, 32, 4.5, 6, 3)
    oval(eyes, white, 17 * s - 1, 2, 35, 1.3)
    line(closed, ink, 1.35, [
      [s * 11, 0, 34],
      [s * 17, -3, 33],
      [s * 23, 0, 29],
    ])
    line(head, ink, 1, [
      [0, -11, 36],
      [s * 4, -15, 35],
      [s * 8, -13, 35],
    ])
    oval(bow, '#e93059', s * 8, 0, 0, 10, 9, 6)
    for (let j = 0; j < 2; j++)
      line(head, '#9d522a', 0.7, [
        [s * 21, -10 - j * 5, 31],
        [s * 34, -10 - j * 6, 26],
        [s * 45, -8 - j * 9, 21],
      ])
    oval(head, stripe, s * 10, 25, 22, 3, 10, 3).rotation.x = -0.67
  }
  oval(head, '#b4574b', 0, -9, 36, 4, 3, 3)
  oval(bow, '#ff8490', 0, 0, 4, 6)
  const tongue = oval(head, '#ef716d', 0, -17, 35, 4, 7, 2)
  const legs = [paws(body, -1, 1), paws(body, 1, 1), paws(body, 1, -1), paws(body, -1, -1)]
  const tail = Array.from({ length: 19 }, (_, i) =>
    oval(body, i > 15 ? white : i % 6 < 2 ? stripe : ginger, 0, 0, 0, 9),
  )
  return { root, body, chest, bib, rump, head, ears, bow, eyes, closed, tongue, legs, tail }
}
const actions = [
  'watch',
  'stretch',
  'pounce',
  'play',
  'groom',
  'sniff',
  'nap',
  'watch',
  'chase',
  'play',
  'sniff',
  'groom',
] as const
const durations = [1.2, 2.1, 1.2, 3, 4, 2.3, 5, 2.5, 1.7, 3, 2.6, 4]
const stops = [157, 157, 28, 28, -152, -214, -91, 46, 171, 171, 114, -48]
export function cat(parent: Parent) {
  const { root, body, chest, bib, rump, head, ears, bow, eyes, closed, tongue, legs, tail } =
    model(parent)
  const ball = group(parent)
  oval(ball, '#f65769', 0, 0, 0, 14)
  oval(ball, '#ffd583', 0, 0, 0, 14.5, 3, 14.5)
  let index = 0,
    elapsed = 0,
    from = stops[0],
    x = from,
    to = x,
    duration = 0,
    yaw = -0.7,
    oldYaw = yaw,
    phase = 0
  let waiting = 0
  function go(dest: number) {
    oldYaw = yaw
    from = x
    to = dest
    duration =
      Math.abs(to - from) < 2
        ? 0
        : 0.38 + Math.abs(to - from) / (actions[index] === 'chase' ? 270 : 145)
    elapsed = 0
  }
  return {
    call(offset: number) {
      if (waiting) return
      index = 7
      go(Math.min(216, Math.max(-216, offset)))
    },
    draw(room: Layout, t: number, dt: number, accessory: boolean, clearAisle: number) {
      if (clearAisle && waiting !== clearAisle) {
        index = 7
        go(clearAisle > 0 ? (room.width === 852 ? 201 : 416) : room.width === 852 ? -233 : -172)
      }
      waiting = clearAisle
      elapsed += dt
      if (!waiting && elapsed >= duration + durations[index]) {
        index = (index + 1) % actions.length
        go(stops[index])
      }
      const action = actions[index]
      const u = duration ? clamp(elapsed / duration) : 1
      const time = Math.min(waiting ? 0.5 : 1, Math.max(0, elapsed - duration) / durations[index])
      const amount = pulse(time, 0, 0.24, 0.73, 1)
      const pose = (name: string) => (action === name ? amount : 0)
      const pace = pulse(u, 0, 0.25, 0.8, 1)
      const progress = smooth((u - 0.09) / 0.91)
      const previous = x
      x = mix(from, to, progress)
      phase += (Math.abs(x - previous) * pi) / 37
      const sign =
        action === 'play' ? Math.sign(oldYaw) : Math.sign(to - from) || Math.sign(-x) || 1
      const toward =
        action === 'play' || action === 'pounce' || action === 'chase'
          ? sign * 1.35
          : -Math.sign(to) * 0.55
      yaw = mix(mix(oldYaw, (sign * pi) / 2, smooth(u * 3)), toward, smooth((u - 0.81) / 0.19))
      if (duration === 0) yaw = mix(oldYaw, toward, smooth(time * 4))
      const stretch = pose('stretch'),
        wash = pose('groom'),
        sniff = pose('sniff'),
        nap = pose('nap')
      const sit = pose('watch') + wash
      const tap = pose('play') * Math.max(0, Math.sin(time * 6 * pi))
      const pounce = action === 'pounce' ? Math.sin(pi * clamp((u - 0.45) / 0.49)) : 0
      const gather = action === 'pounce' ? pulse(u, 0.25, 0.36, 0.45, 0.55) : 0
      const front =
        49 +
        sit * 22 -
        stretch * 28 -
        nap * 24 -
        sniff * 21 -
        gather * 17 +
        pace * 3 * Math.sin(phase * 2)
      const back =
        49 - sit * 21 + stretch * 9 - nap * 22 - gather * 18 + pace * 3 * Math.sin(phase * 2 + 0.8)
      const size = room.width === 852 ? 0.78 : 0.94
      const y = (room.width === 852 ? 1198 : 895) + Math.sin(x / 76) * 10
      root.position.set(
        room.center + x * size - (room.width === 852 ? 0 : 134),
        -y + 45 * pounce,
        580,
      )
      root.scale.set(size, size, size)
      root.rotation.x = 0.16
      body.rotation.y = yaw
      chest.position.y = (front + back) / 2 + 2
      chest.rotation.x = Math.atan2(back - front, 62)
      rump.position.y = back
      bib.position.y = front
      head.position.set(
        0,
        front + 25 - nap * 13 - wash * 9 + Math.sin(t * 3) * 1.7,
        45 + sniff * 16 + stretch * 16,
      )
      head.rotation.set(
        wash * (0.48 + 0.17 * Math.sin(t * 8)) + sniff * 0.64 - stretch * 0.32 - 0.1,
        0.46 * pose('watch') * Math.sin(t * 2.3) - 0.3 * wash,
        nap * 0.27 + pose('watch') * 0.18 * Math.sin(t * 3),
      )
      ears.rotation.z = 0.1 * Math.pow(Math.max(0, Math.sin(t * 4.3)), 12)
      bow.visible = accessory
      closed.visible = nap > 0.55 || wash > 0.6 || stretch > 0.7 || t % 4.6 < 0.14
      eyes.visible = !closed.visible
      tongue.visible = wash > 0.6 && Math.sin(t * 8) > 0.1
      const distance = Math.abs(to - from)
      const steps = Math.max(2, Math.ceil(distance / 32))
      legs.forEach((draw, i) => {
        const step = progress * steps
        const stagger = i >= 2 ? 0.23 * pace : 0
        const foot = footfall(step + stagger, steps, i % 2)
        draw(
          i < 2 ? front : back,
          (foot.offset * distance) / steps,
          foot.lift * clamp(distance / 44),
          stretch,
          wash,
          tap,
          sit,
          nap,
        )
      })
      const tip = v(0, back, -48)
      tail.forEach((part, i) => {
        const k = i / 18,
          a = 0.16 + k * 2.12 + 0.3 * Math.sin(t * 3 - k * 3)
        tip.x += Math.sin(t * 2 - k) * k * 3 + sit * 3
        tip.y += Math.sin(a) * 4.7 * (1 - nap - sit) - nap * (1 - k) * 1.2
        tip.z -= Math.cos(a) * 5.4 - nap * k * 4
        part.position.copy(tip)
      })
      ball.visible = action === 'play' || action === 'pounce' || action === 'chase'
      const show = action === 'play' ? smooth((1 - time) * 5) : smooth(elapsed * 3)
      const roll = action === 'play' ? Math.sin(time * 6 * pi) * 12 : Math.abs(to - x) * 0.58
      ball.position.set(root.position.x + sign * (85 + roll) * size, -y + 9 + tap * 13, 610)
      ball.rotation.z = -x / 14 - roll * 0.1
      ball.scale.set(size * show, size * show, size * show)
      return { x: root.position.x, y, size }
    },
  }
}
