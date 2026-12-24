import { Vector3 } from 'three'
import { group, loft, oval, section, sides, v, type Parent } from './clay'
import { face } from './faces'
import { clamp, mix, smooth, type Layout } from './pose'
import { footfall, pulse, sofa, type Pose } from './routine'

const navy = '#22263f',
  cream = '#fff1cd',
  ivory = '#fffaf1',
  sand = '#f5ecd9',
  blush = '#e8958a'
const pitch = 0.135
const up = v(0, 1)

// Solve the triangle in a plane containing the bend guide. The same three
// points drive clothing, skin and accessories, including during turns.
function joint(start: Vector3, end: Vector3, length: number, pole: Vector3) {
  const dir = end.clone().sub(start)
  const half = dir.length() / 2
  dir.normalize()
  const bend = pole.addScaledVector(dir, -dir.dot(pole)).normalize()
  return v()
    .lerpVectors(start, end, 0.5)
    .addScaledVector(bend, Math.sqrt(Math.max(0, length ** 2 - half ** 2)))
}
function arm(parent: Parent, s: number, woman: boolean, skin: string) {
  const color = woman ? ivory : navy
  const radius = woman ? 16 : 20
  const shoulder = oval(parent, color, 0, 0, 0, radius)
  const upper = section(parent, color, radius, radius - 2)
  const stripe = woman ? null : section(parent, cream, radius + 0.4, radius - 0.7)
  const elbow = oval(parent, color, 0, 0, 0, radius - 2)
  const lower = section(parent, woman ? ivory : skin, radius - 2, woman ? 17 : 11)
  const cuff = woman ? section(parent, '#fff3e4', 16, 20) : null
  const palm = group(parent)
  oval(palm, skin, 0, 0, 0, 12, 16, 11)
  oval(palm, skin, -s * 8, 3, 6, 6, 9, 6)
  if (woman) oval(palm, '#e3ac57', 0, 10, 0, 12.8, 3.5, 12.8)
  return (a: Vector3, b: Vector3, pole: Vector3) => {
    const mid = joint(a, b, woman ? 86 : 95, pole)
    shoulder.position.copy(a)
    elbow.position.copy(mid)
    upper(a, mid)
    stripe?.(a.clone().lerp(mid, 0.21), a.clone().lerp(mid, 0.76))
    lower(mid, b)
    cuff?.(mid.clone().lerp(b, 0.6), mid.clone().lerp(b, 0.85))
    palm.position.copy(b)
    palm.quaternion.setFromUnitVectors(up, mid.clone().sub(b).normalize())
  }
}
function leg(parent: Parent, s: number, woman: boolean, skin: string) {
  const color = woman ? skin : sand
  const thigh = section(parent, color, 25, 22)
  const knee = oval(parent, color, 0, 0, 0, 22)
  const shin = section(parent, color, 22, woman ? 12 : 23)
  const foot = group(parent)
  if (woman) {
    oval(foot, blush, 0, 6, 12, 20, 6, 36)
    oval(foot, skin, 0, 13, 10, 17, 10, 32)
    oval(foot, blush, 0, 18, 19, 18, 7, 13)
    oval(foot, '#ffcebc', 0, 25, 21, 6, 2, 6)
  } else {
    oval(foot, '#514344', 0, 6, 13, 25, 7, 42)
    oval(foot, '#23212a', 0, 16, 12, 25, 14, 41)
    for (let j = 0; j < 3; j++) oval(foot, '#534b52', 0, 29 - j * 1.4, 18 + j * 6, 12, 1.4, 1.8)
  }
  return (ankle: Vector3, sit: number, tipping: number) => {
    const hip = v(s * (woman ? 21 : 26), 0, 0)
    const k = joint(hip, ankle, woman ? 113 : 120, v(s * 0.055, 0, 1))
    thigh(hip, k)
    knee.position.copy(k)
    shin(k, ankle)
    foot.position.copy(ankle).add(v(0, -18, 0))
    foot.rotation.set(tipping, s * 0.108 - sit * (woman ? 0.08 : 0.0), 0)
    return k
  }
}
function figure(parent: Parent, woman: boolean) {
  const skin = woman ? '#f5bf97' : '#efb98e'
  const root = group(parent)
  const body = group(root)
  const torso = group(body)
  const { head, expression } = face(torso, woman, skin)
  head.position.set(0, woman ? 208 : 222, 3)
  oval(torso, skin, 0, 142, 0, 18, 31, 18)
  oval(body, woman ? ivory : sand, 0, 0, 0, 51, 32, 37)
  let skirt: ReturnType<typeof loft> | undefined
  if (woman) {
    loft(torso, ivory, [
      [142, 14, 15],
      [136, 41, 25],
      [119, 53, 32],
      [99, 49, 36],
      [80, 44, 34],
      [53, 39, 30],
      [23, 45, 33],
      [0, 47, 33],
    ])
    const wrap = group(torso, 0, 106, 0)
    wrap.rotation.z = 0.24
    oval(wrap, '#fff4df', 0, 0, 0, 56, 25, 38)
    oval(wrap, ivory, 0, 9, 0, 54, 24, 37)
    oval(torso, '#fff7e4', 0, 136, 0, 31, 11, 24)
    skirt = loft(
      body,
      ivory,
      Array.from({ length: 9 }, () => [0, 1, 1]),
      0.032,
    )
  } else {
    loft(torso, navy, [
      [154, 18, 19],
      [149, 43, 26],
      [131, 60, 34],
      [107, 60, 37],
      [45, 54, 36],
      [8, 59, 40],
      [-5, 57, 38],
      [-8, 36, 24],
    ])
    loft(torso, cream, [
      [110, 61, 38],
      [82, 59, 38],
      [66, 57, 37.5],
    ])
    for (const s of sides) oval(torso, '#303553', s * 18, 140, 24, 21, 13, 10).rotation.z = s * 0.42
    oval(torso, navy, 0, 119, 36, 7, 22, 3)
    for (const y of [112, 126]) oval(torso, '#918ea2', 0, y, 39, 2.3)
  }
  const arms = sides.map((s) => arm(body, s, woman, skin))
  const legs = sides.map((s) => leg(body, s, woman, skin))
  return { root, body, torso, head, expression, arms, legs, skirt }
}

export function couple(scene: Parent) {
  const her = figure(scene, true),
    him = figure(scene, false)
  return (room: Layout, p: Pose, t: number, aspect: number) => {
    const seat = sofa(room),
      social = p.social
    const time = (t + 3) % 42
    const look =
      social *
      (pulse(time, 1, 4, 8, 10) + pulse(time, 13, 15, 22, 26) + pulse(time, 31, 33, 37, 40))
    const hug = social * (pulse(time, 9, 12, 22, 25) + pulse(time, 26, 28, 34, 37))
    const settle = social * (pulse(time, 11, 14, 19, 22) + pulse(time, 28, 31, 33, 35))
    const hold = social * (1 - pulse(time, 7, 9, 24, 26) - pulse(time, 26, 28, 37, 39))
    const squeeze = settle * (0.5 + 0.5 * Math.sin(t * 2.2))
    const sittingAspect = Math.min(1.16, aspect)
    const comfort = social * pulse(time, 2, 4, 6, 7.5)
    const laugh = social * pulse(time, 34, 35, 36, 38) * Math.sin(t * 9)
    const heX = room.center + 81 * seat.size * sittingAspect
    const herX =
      p.x + seat.size * (81 * (1 - sittingAspect) * p.sit + (hug * 13 + settle * 3) * sittingAspect)
    const side = p.slot ? Math.sign(p.slot.x - p.x) : 0
    const height = p.slot ? (p.y - p.slot.y + p.slot.size * 0.18) / p.size : 0
    const squat = p.reach * (1 - p.lift) * clamp((280 - height) / 198)
    const feet = [0, 1].map((i) => footfall(p.step, p.steps, i))
    const wave = ((feet[0].offset - feet[1].offset) * p.stride) / 175
    const armSwing = wave * 65
    const gripHeight = mix(height, 254, p.lift)
    const inside = room.width === 1672 && p.slot?.plant === 4
    const shift =
      p.lift * (p.slot ? (p.slot.x - p.x) / p.size - side * (inside ? 29 : 116) * aspect : 0)
    const pot = p.slot
      ? {
          ...p.slot,
          x: p.slot.x - shift * p.size,
          y: p.y - gripHeight * p.size + p.slot.size * 0.18 * p.weight,
          size: p.slot.size * p.weight,
        }
      : null
    for (const woman of [false, true]) {
      const { root, body, torso, head, expression, legs, arms, skirt } = woman ? her : him
      const sit = woman ? p.sit : 1
      const size = woman ? p.size : seat.size
      const faceSide = woman ? 1 : -1
      const x = woman ? herX : heX
      const floor = woman ? p.y : seat.y
      const pace = woman ? p.stride : 0
      const yaw = woman ? p.yaw : 0
      const breathe = Math.sin(t * 2 + (woman ? 0 : 1.7))
      const walking = woman ? wave : 0
      const stage = woman ? p.stairs : 0
      const crouch = woman ? squat : 0
      const stepUp = stage * smooth((p.step - 0.26) / 0.56)
      const trailing = stage * (1 - smooth((p.step - 0.47) / 0.48))
      const load = stage ? Math.min(stepUp, trailing) : 0
      const hip = mix(243, woman ? 133 : 139, sit) - crouch * 123 - load * 0.91
      // A step twists the shoulders. Forward flexion belongs only to getting
      // off the sofa, sitting back down and reaching a low pot.
      const angle = (woman ? p.lean * 0.26 + crouch * 0.85 : 0) + sit * (0.022 + 0.012 * breathe)
      root.position.set(x, -floor, 0)
      root.scale.set(size * mix(aspect, sittingAspect, sit), size, size)
      root.rotation.x = pitch
      body.position.set(0, hip, -sit * 110)
      body.rotation.y = yaw
      // Keep the new turn in front of the seated partner as she leaves the sofa.
      if (woman) root.position.z = (1 - sit) * 280
      torso.rotation.set(
        angle,
        -walking * 0.065 + faceSide * look * 0.12,
        -faceSide * (hug * 0.014 + settle * 0.008) + 0.012 * breathe,
        'YXZ',
      )
      torso.position.y = breathe * 0.85 + laugh * 2
      head.rotation.set(
        0.035 +
          0.04 * Math.sin(t * 1.5) +
          settle * 0.12 +
          laugh * 0.046 +
          (woman
            ? p.reach * clamp((368 - height) / 180) * 0.29 * (1 - p.lift) -
              p.reach * clamp((height - 365) / 130) * 0.44
            : 0),
        faceSide * (look * 0.39 + 0.075) +
          (!woman ? (1 - social) * clamp((heX - p.x) / 360) * -0.55 : -0.08 * walking),
        -faceSide * (0.055 + 0.04 * Math.sin(t * 0.85) + settle * 0.21 + squeeze * 0.028),
        'YXZ',
      )
      expression(t, faceSide * look, settle)
      torso.updateMatrix()
      const knees = sides.map((s, i) => {
        const { offset, lift: air } = feet[i]
        // Each foot stays fixed in the room through stance, then rolls off the toe.
        const along = offset * pace
        const lift = woman ? air * clamp(pace / 80) : 0
        const turn = woman ? Math.max(0, s * p.turn) : 0
        const climb =
          stage * (s === 1 ? smooth(p.step / 0.38) : smooth((p.step - 0.47) / 0.48)) - stepUp
        const ankle = v(
          s * mix(woman ? 24 : 27, woman ? 15 : 34, sit) + (woman ? -sit * 10 : 0),
          18 - hip + lift * 21 + turn * 12 + climb,
          along + sit * 111 + turn * 9 + Math.abs(climb) * 0.33,
        )
        return legs[i](ankle, sit, lift * 0.21)
      })
      if (skirt) {
        const mid = knees[0].clone().lerp(knees[1], 0.5)
        const bend = Math.atan2(mid.z, -mid.y) * mix(0.2, 1, Math.max(sit, crouch))
        const drape = Math.abs(knees[0].z - knees[1].z) * 0.58
        const width = Math.abs(knees[0].x - knees[1].x) * 0.5 + 37
        const coverage = Math.max(sit, crouch)
        const rings = [
          [39, 40, 31, Math.sin(angle) * 39],
          [19, 47, 35, Math.sin(angle) * 19],
          [4, 52, 38, 0],
        ]
        for (let i = 1; i <= 6; i++) {
          const u = i / 6
          rings.push([
            mix(-100, mid.y * 0.92 - 13 * sit, Math.max(coverage, clamp(stage / 30))) * u,
            mix(52, width + 9 - sit * 6, u),
            40 + u * (drape + 4 + sit * 2),
            mid.z * u * mix(0.86, 1.03, coverage),
            bend * smooth(u * 1.6),
          ])
        }
        skirt(rings)
      }
      sides.forEach((s, i) => {
        const inner = s === faceSide
        const shoulder = v(s * (woman ? 46 : 54), woman ? 117 : 126, 0).applyMatrix4(torso.matrix)
        const relaxed = v(s * 65, -50 + armSwing ** 2 / 340, s * armSwing + 10)
        const pole = v(s * 0.55, -0.55, -1).lerp(v(s * 0.74, -0.9, -0.32), sit)
        const wrist = relaxed.lerp(v(s * 26, 29, 113), sit)
        if (inner) {
          wrist.lerp(
            v((room.center - x) / (size * sittingAspect) + s * 3, 40 - (woman ? 0 : 9), 114),
            hold,
          )
          if (woman) wrist.lerp(v(37, 32, 109), hug)
          else {
            // Sweep around her back, then over the outside of her shoulder.
            const sweep = smooth(hug * 2)
            const wrap = smooth((hug - 0.43) / 0.57)
            wrist.lerp(v(-82, 111, -63), sweep)
            wrist.lerp(v(-208, 88 - squeeze * 6, 27), wrap)
            pole.lerp(v(-0.25, 0.3, -1), sweep)
          }
        } else {
          wrist.z += 5 * Math.sin(t * 1.22) * sit
          wrist.x += s * 6 * breathe * sit
          if (woman) wrist.lerp(v(14, 32, 113), hug)
          else wrist.lerp(v(-75, 54, 127), comfort)
        }
        if (woman && pot && s === (inside ? side : -side)) {
          const dx = (pot.x - p.x) / (size * aspect)
          const localX = s * (inside ? 33 : 42)
          const z = (dx - localX * Math.cos(yaw)) / Math.sin(yaw)
          const depth = z * Math.cos(yaw) - localX * Math.sin(yaw)
          const y = (gripHeight + depth * Math.sin(pitch)) / Math.cos(pitch) - hip
          const target = v(localX, y, z)
          wrist.lerp(target, p.reach)
          pole.lerp(v(s * 0.55, -1, -0.3), p.reach)
        } else if (woman && p.reach) {
          wrist.lerp(v(s * 62, -43 + 70 * crouch, 35 + 82 * crouch), p.reach)
        }
        arms[i](shoulder, wrist, pole)
      })
    }
    return { pot, herX }
  }
}
