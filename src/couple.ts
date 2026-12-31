import { journalWalk, pitch } from './journalWalk'
import { albumModel } from './albumPose'
import { accessories, teacup, mausambi } from './accessories'
import { interaction, type Pair } from './emotions'
import { Vector3 } from 'three'
import { group, loft, oval, section, sides, v, type Parent } from './clay'
import { face } from './faces'
import { clamp, mix, smooth, type Layout } from './pose'
import { gestures, type Moment } from './gestures'
import { pulse, footfall, sofa, windowSeat, type Pose } from './routine'

const navy = '#22263f',
  cream = '#fff1cd',
  ivory = '#fffaf1',
  sand = '#f5ecd9',
  blush = '#e8958a'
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
  oval(palm, skin, 0, -2, 0, 13, 16, 11)
  const fingers = group(palm, 0, -8, 0)
  for (let i = -1.5; i < 2; i++) {
    const finger = oval(fingers, skin, i * 5, -3, 0, 3.45, 11 - Math.abs(i) * 1.6, 4.6)
    finger.rotation.z = i * 0.11
  }
  oval(palm, skin, -s * 8, 3, 6, 6, 9, 6)
  if (woman) oval(palm, '#e3ac57', 0, 10, 0, 12.8, 3.5, 12.8)
  return (a: Vector3, b: Vector3, pole: Vector3, open = 0) => {
    fingers.scale.y = 0.5 + open * 0.92
    const mid = joint(a, b, woman ? 86 : 95, pole)
    shoulder.position.copy(a)
    elbow.position.copy(mid)
    upper(a, mid)
    stripe?.(a.clone().lerp(mid, 0.21), a.clone().lerp(mid, 0.76))
    lower(mid, b)
    cuff?.(mid.clone().lerp(b, 0.6), mid.clone().lerp(b, 0.85))
    palm.position.copy(b)
    palm.quaternion.setFromUnitVectors(up, mid.clone().sub(b).normalize())
    return mid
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
export function figure(parent: Parent, woman: boolean) {
  const skin = '#f4b890'
  const root = group(parent)
  const body = group(root)
  const torso = group(body)
  const { head, expression } = face(torso, woman, skin)
  head.position.set(0, woman ? 205 : 216, 3)
  oval(torso, skin, 0, 145, 0, 22, 34, 22)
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
  const crown = Array.from({ length: 9 }, (_, i) => {
    const a = (i - 4) * 0.33
    const flower = group(head, 70 * Math.sin(a), 42 + 9 * Math.cos(a), 67 * Math.cos(a))
    flower.rotation.y = a
    for (let j = 0; j < 5; j++) {
      const b = j * Math.PI * 0.4
      oval(
        flower,
        i % 2 ? '#fff5cb' : woman ? '#ff7496' : '#63d6cf',
        7 * Math.sin(b),
        7 * Math.cos(b),
        0,
        5.6,
      )
    }
    oval(flower, '#ffac19', 0, 0, 5, 5)
    return flower
  })
  const watch = group(body)
  if (!woman) {
    oval(watch, '#543633', 0, 0, 0, 16, 9, 16)
    oval(watch, '#ffc251', 0, 0, 13, 13, 13, 5)
    oval(watch, '#263754', 0, 0, 16, 10, 10, 4)
    oval(watch, '#fff8e0', 0, 3, 20, 1.3, 4, 1)
    oval(watch, '#fff8e0', 3, 0, 20, 4, 1.3, 1)
  }
  const arms = sides.map((s) => arm(body, s, woman, skin))
  const legs = sides.map((s) => leg(body, s, woman, skin))
  return { root, body, torso, head, expression, arms, legs, skirt, crown, watch }
}

export function couple(scene: Parent) {
  const her = figure(scene, true),
    him = figure(scene, false)
  let bloom = -5,
    previousBonus = 0
  const cups = [teacup(her.body, -1), teacup(him.body, 1)]
  const sill = group(scene)
  sill.rotation.x = pitch
  const waiting = [mausambi(sill), teacup(sill, 1)]
  const juice = mausambi(her.body)
  const coffee = teacup(him.body, 1)
  const book = albumModel(scene, him.body)
  let shelved: ReturnType<typeof journalWalk> | undefined
  const props = accessories(him.body, him.head)
  return (
    room: Layout,
    p: Pose,
    t: number,
    moment: Moment | undefined,
    pair: Pair,
    elapsed: number,
    bonus: number,
    album: number,
    motion: boolean,
  ) => {
    const seat = sofa(room),
      social = album >= 0 ? 1 - smooth(album / 0.35) : p.social
    if (bonus >= 5 && previousBonus < 5) bloom = motion && t > 0 ? t : -5
    previousBonus = bonus
    const scene = interaction(pair)
    const active = pair.her !== 'idle' || pair.him !== 'idle'
    const weight = active ? social : 0
    const idle = active ? 0 : social
    const phase = elapsed % 10
    const enter = smooth(elapsed / 0.55) * weight
    const tiny = scene.baby ? enter : 0
    const offer = scene.flowers
      ? weight * (scene.angry ? smooth(elapsed / 0.5) : pulse(phase, 0, 0.6, 2.9, 3.6))
      : 0
    const embrace = scene.hug
      ? weight * pulse(phase, scene.flowers ? 3 : 1.45, scene.flowers ? 4.2 : 2.7, 8.3, 9.65)
      : 0
    const affection = scene.kiss
      ? embrace *
        (pulse(phase, 4.3, 5, 5.55, 6.1) + (scene.flowers ? 0 : pulse(phase, 6.2, 6.7, 7, 7.6)))
      : 0
    props.phones.visible = props.laptop.visible = scene.focus && weight > 0.5
    props.flowers.visible = offer > 0.01
    props.flowers.scale.setScalar(offer)
    props.heart.visible = affection > 0.05
    props.heart.position.set(-78, 300 + 32 * affection, 80)
    props.heart.scale.setScalar(affection)
    const action = gestures(t, idle, moment)
    const { hold, comfort, kiss, release, cuddle } = action
    const look = enter * (scene.focus ? 0 : 0.82) + action.look
    const hug = embrace + action.hug
    const settle =
      embrace * 0.72 +
      action.settle +
      p.nestle *
        (0.36 + 0.64 * (1 - Math.max(p.sip, p.partner?.sip ?? 0)) * (0.5 + Math.sin(t * 1.8) * 0.5))
    const squeeze = settle * (0.5 + 0.5 * Math.sin(t * 2.2))
    const laugh = action.laugh * Math.sin(t * 9)
    const encouragement = p.reach * (1 - social)
    const reading = album >= 0
    if (!shelved || shelved.pose.size !== seat.size) shelved = journalWalk(room, -1)
    const journal = reading ? journalWalk(room, album) : shelved
    book(journal)
    const heX = p.partner?.x ?? journal.pose.x
    const herX = p.x + seat.size * (hug * 6 + action.settle * 2 + tiny * 7)
    const height = p.slot ? (p.y - p.slot.y) / p.size : 0
    const pot = p.slot ? { ...p.slot, size: p.slot.size * p.weight } : null
    const partner = p.partner ?? journal.pose
    let palm: Vector3 | undefined
    waiting.forEach((cup, i) => {
      const seat = windowSeat(room, i === 0)
      const track = i ? p.partner : p
      cup.visible = !track?.reachCup
      cup.scale.setScalar(seat.size)
      // Convert body-local pickup coordinates through the floor pitch.
      const y = (i ? 166 : 130) * seat.size
      cup.position.set(
        seat.x + (i ? 57 : -48) * seat.size,
        -seat.y * Math.cos(pitch) + y,
        seat.y * Math.sin(pitch) - 110 * seat.size,
      )
    })
    coffee.visible = juice.visible = false
    for (const woman of [false, true]) {
      const { root, body, torso, head, expression, legs, arms, skirt, crown, watch } = woman
        ? her
        : him
      crown.forEach((flower, i) => {
        flower.visible = bonus >= 5
        if (flower.visible)
          flower.scale.setScalar(motion ? 0.01 + 0.99 * smooth((t - bloom - i * 0.12) / 0.42) : 1)
      })
      watch.visible = !woman && bonus >= 10
      const mood = woman ? pair.her : pair.him
      const angry = mood === 'angry' && weight > 0
      const sad = mood === 'sad' && weight > 0
      const worried =
        mood === 'sorry' || mood === 'flowers' || (scene.angry && !woman && !scene.focus)
      const upset = angry || sad || (weight > 0 && (worried || mood === 'baby'))
      const asleep = mood === 'sleep' ? enter : 0
      const focus = mood === 'focus' ? enter : 0
      const little = woman ? tiny : 0
      const track = woman ? p : partner
      const { sit, size, yaw, y: floor, stride: pace } = track
      const faceSide = woman ? 1 : -1
      const x = woman ? herX : heX
      const breathe = Math.sin(t * 2 + (woman ? 0 : 1.7))
      const feet = [0, 1].map((i) => footfall(track.step, track.steps, woman ? i : 1 - i))
      const walking = ((feet[0].offset - feet[1].offset) * pace) / 135
      const armSwing = walking * (woman ? 62 : 74)
      const greet = action.wave(woman)
      const flutter = Math.sin(t * 10 + faceSide)
      const joy = greet + (woman ? kiss * release : encouragement * 0.7)
      const nod = Math.sin(t * 5 + faceSide) * joy
      const hip =
        mix(woman ? 237 : 249, woman ? 133 : 139, sit) -
        5 *
          (1 - Math.abs(Math.sin(track.step * Math.PI))) *
          clamp(Math.min(track.step, track.steps - track.step) * 2) *
          clamp(pace / 55)
      const angle = track.lean * 0.32 + sit * (0.022 + 0.012 * breathe)
      root.position.set(x, -floor, 0)
      root.scale.setScalar(size)
      root.rotation.x = pitch
      body.position.set(0, hip, -sit * 110)
      body.scale.setScalar(1 - little * 0.085)
      head.scale.setScalar(0.96 + little * 0.06)
      body.rotation.y = yaw
      // Keep the new turn in front of the seated partner as she leaves the sofa.
      root.position.z = (1 - sit) * (woman ? 285 : 250)
      torso.rotation.set(
        angle,
        -walking * 0.065 + faceSide * look * 0.12,
        -faceSide * (hug * 0.014 + settle * 0.008) +
          0.012 * breathe +
          walking * (woman ? 0.047 : 0.029),
        'YXZ',
      )
      torso.position.y = breathe * 1.4 + laugh * 3 + nod * 2.5
      torso.rotation.z -= faceSide * track.nestle * (woman ? 0.037 : 0.016)
      torso.rotation.z += faceSide * (joy * 0.065 - cuddle * 0.022)
      torso.rotation.x += woman ? 0 : kiss * (0.12 - release * 0.2) + encouragement * 0.08
      if (!woman && scene.flowers) torso.position.y += affection * 15
      head.rotation.set(
        0.035 +
          0.04 * Math.sin(t * 1.5) +
          settle * 0.12 +
          laugh * 0.06 +
          nod * 0.06 +
          (woman
            ? p.reach * clamp((368 - height) / 180) * 0.29 -
              p.reach * clamp((height - 365) / 130) * 0.44
            : 0),
        faceSide * (look * 0.39 + 0.075 + cuddle * 0.17 - greet * 0.16) +
          (!woman && !p.partner && !reading
            ? (1 - social) * Math.tanh((p.x - heX) / 260) * 0.66
            : -0.08 * walking),
        -faceSide *
          (0.055 + 0.04 * Math.sin(t * 0.85) + settle * 0.21 + squeeze * 0.028 - joy * 0.18),
        'YXZ',
      )
      const moodNod = Math.sin(t * 3)
      torso.rotation.x += (sad ? 0.19 * enter : 0) + 0.11 * focus + 0.13 * asleep
      torso.rotation.y -= angry ? 0.48 * enter : 0
      torso.rotation.z += angry ? 0.09 * enter : -faceSide * 0.09 * asleep
      if (angry) head.rotation.y = -0.48 * enter + 0.08 * moodNod
      if (worried) head.rotation.x += enter * (0.12 + 0.09 * moodNod)
      if (sad) head.rotation.x += 0.22 * enter
      if (focus) head.rotation.x += focus * 0.21
      head.rotation.x += asleep * 0.24 - little * 0.46
      if (!woman) {
        torso.rotation.z += affection * 0.15
        head.rotation.y -= affection * 0.81
        head.rotation.x -= affection * (scene.flowers ? 0.42 : 0.08)
        head.rotation.z -= affection * 0.26
        head.rotation.x += 0.28 * tiny * (1 - focus)
      } else {
        head.rotation.x += affection * (scene.flowers ? 0.25 : 0.05)
        if (mood === 'happy') torso.position.y += enter * 4 * Math.sin(t * 6)
      }
      if (reading) {
        const follow = smooth(album / 0.65)
        const glance = woman ? 0.33 + 0.38 * journal.progress : -0.36 * journal.read
        head.rotation.y = mix(head.rotation.y, glance, follow)
        head.rotation.x +=
          0.36 * journal.read + (woman ? -0.16 * journal.progress : 0.18 * journal.grip)
        torso.rotation.y += woman ? 0.18 * journal.progress : 0
        torso.rotation.z -= faceSide * 0.055 * journal.read
      }
      const eyesClosed = Math.max(
        asleep,
        affection,
        upset || little ? 0 : settle,
        action.laugh,
        woman ? kiss * release : kiss * (1 - release),
      )
      expression(
        t,
        angry ? -1 : faceSide * look,
        eyesClosed,
        upset,
        angry,
        sad,
        little,
        woman ? 0 : affection,
        Math.max(joy, action.laugh, settle),
      )
      const pickUp = track.reachCup > 0
      const cup = pickUp ? (woman ? juice : coffee) : cups[woman ? 0 : 1]
      const drink = action.tea + track.drink
      const sip = action.sip + track.sip
      head.rotation.y += track.drink * faceSide * (0.21 + 0.16 * Math.sin(t * 1.4)) * (1 - sip)
      if (pickUp) cups[woman ? 0 : 1].visible = false
      cup.visible = pickUp || drink > 0.01
      if (cup.visible) {
        cup.scale.setScalar(pickUp ? 1 : drink)
        cup.position.set(
          faceSide * (8 + action.toast * 48),
          67 + action.toast * 52 + sip * (woman ? 87 : 104),
          112 - sip * 27,
        )
        if (pickUp) {
          cup.position.x = -faceSide * (36 - 27 * sip)
          cup.position.lerp(v(-faceSide * (woman ? 48 : 57), woman ? -3 : 27, 0), 1 - drink)
          cup.position.y += 32 * Math.sin(drink * Math.PI)
        }
        cup.rotation.x = -sip * 0.43
        head.rotation.x -= sip * 0.1
      }
      torso.updateMatrix()
      const knees = sides.map((s, i) => {
        const { offset, lift: air } = feet[i]
        // Each foot stays fixed in the room through stance, then rolls off the toe.
        const along = offset * pace
        // Keep the dangling shoes clear of the floor lantern. She swings
        // her ankles together, he rocks one foot a little later.
        const dangle =
          sit *
          track.window *
          (woman ? 0.5 + 0.5 * Math.sin(t * 2.56) : 0.65 + 0.35 * Math.sin(t * 2.1 + s))
        const kick = sit * joy * (0.5 + s * 0.5 * Math.sin(t * 6.1 + faceSide))
        const lift = air * clamp(pace / 65)
        const turn = Math.max(0, s * track.turn)
        const ankle = v(
          s * mix(woman ? 24 : 27, woman ? 15 : 34, sit) + (woman ? -sit * 10 : 0),
          18 - hip + lift * 21 + turn * 12 + kick * 12 + dangle * (woman ? 8 : 24),
          along + sit * 111 + turn * 9 + kick * 43 + dangle * (woman ? 27 : 21),
        )
        return legs[i](ankle, sit, lift * 0.21 - kick * 0.28 - dangle * 0.17)
      })
      if (skirt) skirt(dress(knees, sit, angle))
      sides.forEach((s, i) => {
        const inner = s === faceSide
        const shoulder = v(s * (woman ? 46 : 54), woman ? 117 : 126, 0).applyMatrix4(torso.matrix)
        const relaxed = v(s * 65, -50 + armSwing ** 2 / 340, s * armSwing + 10)
        const pole = v(s * 0.55, -0.55, -1).lerp(v(s * 0.74, -0.9, -0.32), sit)
        const wrist = relaxed.lerp(v(s * 26, 29, 113), sit)
        if (inner) {
          wrist.lerp(v((room.center - x) / size + s * 3, 40 - (woman ? 0 : 9), 114), hold)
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
          else {
            wrist.lerp(v(-75, 54, 127), comfort)
            wrist.lerp(v(4, 103, 61), encouragement)
            // Bring his palm up to his lips, then open out towards the viewer.
            wrist.lerp(v(8, 187, 91).lerp(v(64, 147, 164), release), kiss)
            pole.lerp(v(1, -1, 0.3), kiss)
          }
          wrist.lerp(v(s * (123 + 26 * flutter), 184 + 7 * flutter, 70), greet)
          pole.lerp(v(s * 1.3, -1, 0.1), greet)
        }
        if (track.window === 1 && !pickUp) {
          const brace = pulse(sit, 0, 0.18, 0.72, 1)
          wrist.lerp(v(s * 64, -12, -39), brace)
          pole.lerp(v(s, -0.2, -1), brace)
        }
        if (cup.visible) {
          const grip = cup.position
            .clone()
            .add(v(s * (inner ? 21 : woman && pickUp ? 20 : 25), inner ? -7 : 0, 0))
          const grasp = pickUp ? (inner ? 0 : track.reachCup) : drink
          wrist.lerp(grip, grasp)
          pole.lerp(v(s * 0.48, -1, 0.18), grasp)
        }
        if (inner && track.nestle) {
          // Reach around the back first, away from both faces.
          if (woman) wrist.lerp(v(62, 48, 111), track.nestle)
          else {
            const sweep = smooth(track.nestle * 2)
            wrist.lerp(v(-88, 92, -68), sweep)
            wrist.lerp(v(-187, 88, 21), smooth((track.nestle - 0.5) * 2))
            pole.lerp(v(-0.42, 0.12, -1), sweep)
          }
        }
        if (weight) {
          const bounce = Math.sin(t * 5)
          if (mood === 'hug' || mood === 'baby') {
            wrist.lerp(v(s * 95 + faceSide * 43, 115 + 9 * bounce, 112), enter * (1 - embrace))
          }
          if (woman) {
            if (angry) wrist.lerp(v(-s * 39, s === 1 ? 76 : 103, 63), enter)
            if (mood === 'sorry') wrist.lerp(v(s * 12, 94 + 6 * moodNod, 66), enter * (1 - embrace))
            if (little) wrist.lerp(v(s * 38, 151 + 4 * bounce, 70), little)
            if (inner && embrace && !little) wrist.lerp(v(126, 76, 62), embrace)
          } else {
            if (focus) wrist.lerp(v(s * 36, 44 + 5 * Math.sin(t * 13 + s), 98), focus)
            if (scene.talk && inner) {
              const tap = Math.pow((1 + Math.sin(t * 5)) / 2, 3)
              const target = scene.angry
                ? v(-123, 91, 70)
                : pair.her === 'sorry'
                  ? v(-150, 83, 70)
                  : v(-136, 18, 113)
              target.x += 31 * (1 - tap)
              target.y += 14 * (1 - tap)
              wrist.lerp(target, enter)
            }
            if (scene.flowers && inner) {
              wrist.lerp(v(-104, 60 + 6 * moodNod, 96), offer)
              props.flowers.position.copy(wrist)
              props.flowers.rotation.z = 0.27 + 0.06 * moodNod
            }
            if (!inner) wrist.lerp(v(-83, 69 - 16 * tiny, 86), embrace)
            if (inner && tiny) wrist.lerp(v(-159, 67, 22), tiny * embrace)
          }
          if (sad && !inner) wrist.lerp(v(s * 38, 179 + 4 * moodNod, 88), enter * (1 - embrace))
          if (asleep && !inner) wrist.lerp(v(s * 52, 183, 57), asleep * (1 - embrace))
        }
        if (woman && pot) {
          // She raises a palm toward the shelf. The leaves unfurl at the pot's own base.
          const high = clamp((height - 165) / 345)
          wrist.lerp(s < 0 ? v(-36, 42 + high * 177, 139) : v(53, 43, 68), p.reach)
          if (s < 0) palm = body.localToWorld(wrist.clone())
        }
        if (reading) {
          if (!woman) {
            const { x, y, z } = journal.book
            wrist.lerp(v(x + s * (39 + 25 * journal.read), y - 6, z), journal.grip)
            pole.lerp(v(s * 0.64, -1, -0.17), journal.grip)
          } else if (inner) wrist.lerp(v(42, 56, 139), journal.read)
        }
        const elbow = arms[i](
          shoulder,
          wrist,
          pole,
          inner ? 0 : greet + (woman ? 0 : kiss * release),
        )
        if (watch.visible && s === 1) {
          watch.position.copy(wrist).lerp(elbow, 0.19)
          watch.quaternion.setFromUnitVectors(up, elbow.clone().sub(wrist).normalize())
        }
      })
    }
    return { palm, pot, herX, heX, partner }
  }
}

// The waist stays fixed while the fabric spreads over both knees. Keep
// successive rings in height order so the top never folds inside the lap.
export function dress(knees: Vector3[], sit: number, angle: number) {
  const center = knees[0].clone().lerp(knees[1], 0.5)
  const spread = Math.abs(knees[0].z - knees[1].z)
  const front = Math.max(knees[0].z, knees[1].z) + 48
  const back = -39
  const seated = [
    [39, 41, 32, 2],
    [35, 48, 38, 4],
    [31, 56, 55, 18],
    [29, 65, 74, 37],
    [26, 71, (front - 17 - back) * 0.5, (front - 17 + back) * 0.5],
    [18, 74, (front - 5 - back) * 0.5, (front - 5 + back) * 0.5],
    [5, 76, (front - back) * 0.5, (front + back) * 0.5],
    [-10, 76, (front - back) * 0.5, (front + back) * 0.5],
    [-23, 77, (front - back) * 0.5, (front + back) * 0.5],
  ]
  return seated.map(([y, w, d, z], i) => {
    const u = i / 8
    return [
      mix(39 - 140 * u, y, sit),
      mix(41 + 30 * u, w, sit),
      mix(32 + (14 + spread * 0.55) * u, d, sit),
      mix(39 * Math.sin(angle) * (1 - u) + center.z * u, z, sit),
      0,
      center.x * u * 0.75,
    ]
  })
}
