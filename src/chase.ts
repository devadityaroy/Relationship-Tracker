const { PI, sin, cos, min, max, atan2 } = Math
const ease = (u: number) => {
  const t = min(1, max(0, u))
  return t * t * (3 - 2 * t)
}
const turn = (a: number, b: number, t: number) => a + atan2(sin(b - a), cos(b - a)) * ease(t)
const tau = 2 * PI
// Horizontal distances are in painting widths. Track depth separately to
// foreshorten turns and let the tree occlude the rabbits on the far side.
export function chase(time: number, id: number, edge: number, scale: number) {
  const sign = id ? -1 : 1
  const home = 0.554 - sign * 0.615 * scale
  const left = 0.5 - edge,
    right = 0.5 + edge
  const sprint = (right - 0.49) / 0.246
  const cross = (edge * 2) / 0.279
  const enter = (edge - 0.125) / 0.185
  const orbit = 4.33
  const start = 3.1 + (1 - id) * 0.66
  const circle = start + 1.6
  const exit = circle + orbit * 1.75
  const back = 3.1 + 0.66 + 1.6 + orbit * 1.75 + sprint + 0.56 + id * 0.52
  const returning = back - id * 0.52 + cross + 1.25
  const meet = returning + enter + 2 + id * 0.32
  const end = meet - id * 0.32 + 2.33
  const t = time % (end + 3.6)
  let x = home,
    y = 0.765,
    yaw = id ? PI : 0,
    run = 0,
    stride = 0,
    front = 0
  const cuddle = 1 - ease((t - 1.8) / 0.96) + ease((t - end) / 0.94)
  yaw += sign * (0.28 * (1 - cuddle) + 0.1 * sin(time * 2 + id) * (1 - cuddle))
  if (t < start) {
    yaw = turn(yaw, id ? 0.02 : 0.22, (t - start + 0.64) / 0.64)
  } else if (t < circle) {
    const u = (t - start) / 1.6
    x = home + (0.654 - home) * ease(u)
    y = 0.765 + 0.013 * sin(PI * u)
    yaw = turn(id ? 0.02 : 0.22, -PI / 2, (u - 0.54) / 0.46)
    run = ease(u * 5)
    stride = u * 4
  } else if (t < exit) {
    const u = (t - circle) / orbit
    const angle = tau * u
    x = 0.49 + 0.164 * cos(angle)
    y = 0.765 - 0.034 * sin(angle)
    yaw = atan2(-0.66 * cos(angle), -sin(angle))
    run = 1
    stride = u * 12
  } else if (t < back) {
    const u = min(1, (t - exit) / sprint)
    x = 0.49 + u * (right - 0.49)
    y = 0.799 - 0.026 * ease(u)
    yaw = -0.19 * sin(PI * u)
    run = 1
    stride = 21 + (t - exit) * 3.12
  } else if (t < returning) {
    const u = min(1, (t - back) / cross)
    x = right - 2 * edge * u
    y = 0.792 + 0.029 * sin(PI * u)
    front = 1
    yaw = PI - 0.135 * cos(PI * u)
    stride = (t - back) * 3.48
    run = 1
  } else if (t < meet) {
    const u = min(1, (t - returning) / enter)
    const progress = u + u * u - u * u * u
    x = (id ? right : left) + sign * (edge - 0.125) * progress
    y = 0.774 - 0.018 * progress
    yaw =
      (id ? PI : 0) +
      sign * (0.36 * ease((u - 0.65) / 0.35) + 0.15 * sin((t - returning - enter) * 3.8) * ease(u))
    stride = (t - returning) * 2.5
    run = 1 - ease((u - 0.76) / 0.24)
  } else if (t < meet + 2) {
    const u = (t - meet) / 2
    const perch = 0.5 - sign * 0.125
    x = perch + (home - perch) * ease(u)
    y = 0.756 + 0.009 * ease(u) + 0.034 * sin(PI * u)
    yaw = turn(
      (id ? PI : 0) + sign * (0.36 * cos(PI * u) + 0.6 * ease((u - 0.64) / 0.36)),
      yaw,
      (u - 0.83) / 0.17,
    )
    run = ease(u * 5) * ease((1 - u) * 5) * (id ? 0.57 : 1)
    stride = u * (id ? 3 : 5)
  }
  return { x, y, yaw, run, stride, cuddle, front, center: 0.554 }
}

// Daisies, lupines and the two flower banks in the illustration, expressed
// in frame coordinates. The third value is the width of the detour.
const flowers = [
  [0.11, 0.724, 0.044],
  [0.213, 0.759, 0.086],
  [0.269, 0.824, 0.058],
  [0.35, 0.836, 0.059],
  [0.456, 0.795, 0.032],
  [0.609, 0.789, 0.037],
  [0.733, 0.824, 0.055],
  [0.795, 0.758, 0.09],
  [0.91, 0.74, 0.05],
]
const drifts = [
  [0.327, 0.794, 0.068],
  [0.43, 0.812, 0.045],
  [0.516, 0.793, 0.041],
  [0.647, 0.797, 0.063],
  [0.69, 0.769, 0.044],
]
function ground(x: number, lane: number, snow: boolean, front: number) {
  const bank = ease((Math.abs(x - 0.5) - 0.19) / 0.264)
  let y = lane + bank * (0.679 - lane)
  for (const [cx, cy, r] of snow ? drifts : flowers) {
    const span = ease(1 - Math.abs(cx - x) / (r + 0.025))
    // Pick a side once for the entire pass, including narrow screens.
    const near = cx > 0.38 && cx < 0.71 ? front : 0
    const farEdge = min(0, cy - 0.039 - y)
    const nearEdge = max(0, cy + 0.044 - y)
    y += (farEdge * (1 - near) + nearEdge * near) * span
  }
  return y
}

export function terrain(p: ReturnType<typeof chase>, snow: boolean) {
  const { x, y: lane, front } = p
  const sample = (u: number) => ground(u, lane, snow, front)
  const slope = atan2(sample(x + 0.029) - sample(x - 0.029), 0.0928)
  // Settle at a common height when the pair touch noses on a slope.
  const contact = p.cuddle * (1 - p.run)
  const y = sample(x) * (1 - contact) + sample(p.center) * contact
  const pitch = Math.max(-0.34, Math.min(0.34, slope * 0.57)) * p.run
  return { ...p, y, pitch, yaw: p.yaw + pitch * 0.82, behind: lane < 0.745 }
}

// Interruptible trips to a spot picked in the meadow. Follow the same
// terrain as the chase. The pair settle nose to nose before going home.
type Pose = ReturnType<typeof chase>
export function visit(from: Pose[], target: number, scale: number) {
  const home = [chase(0, 0, 0.5, scale), chase(0, 1, 0.5, scale)]
  const spot = home.map((p) => ({ ...p, x: p.x - 0.554 + target, y: 0.781, center: target }))
  const duration = (a: Pose[], b: Pose[]) =>
    0.94 + Math.max(...a.map((p, i) => Math.abs(p.x - b[i].x))) * 4.65
  const outward = duration(from, spot),
    inward = duration(spot, home)
  function move(a: Pose, b: Pose, t: number, duration: number, id: number) {
    const u = ease((t - 0.14 * id) / (duration - 0.14))
    const heading = b.x > a.x ? 0 : PI
    const settle = ease((t - duration + 0.43) / 0.43)
    const begin = ease(t / 0.33)
    const distance = Math.abs(b.x - a.x)
    return {
      x: a.x + (b.x - a.x) * u,
      y: a.y + (b.y - a.y) * u + 0.02 * sin(PI * u),
      yaw: turn(turn(a.yaw, heading, begin), b.yaw, settle),
      front: a.front * (1 - begin),
      center: a.center + (b.center - a.center) * u,
      stride: a.stride + u * max(1, Math.round(distance / 0.076)),
      run: (a.run + (min(1, distance * 14) - a.run) * begin) * (1 - settle),
      cuddle: a.cuddle * (1 - begin) + settle,
    }
  }
  return {
    duration: outward + 2.4 + inward,
    sample: (t: number, id: number) =>
      t < outward
        ? move(from[id], spot[id], t, outward, id)
        : t < outward + 2.4
          ? spot[id]
          : move(spot[id], home[id], t - outward - 2.4, inward, id),
  }
}
