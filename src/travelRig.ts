import * as T from 'three'
import { steering } from './dateJourney'
import { itinerary, seated } from './journeys'
import { dress, figure } from './couple'
import { group, oval, sides, v, line } from './clay'
import { smooth, mix, clamp } from './pose'
import { pulse, footfall, walkProgress } from './routine'

export function travelRig(index: number) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.setSize(768, 768, false)
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(0, 768, 768, 0, 1, 3000)
  camera.position.z = 1500
  const sun = new T.DirectionalLight(0xffeed8, 2.15)
  sun.position.set(-4, 7, 5)
  const rim = new T.DirectionalLight(0xffc899, 2.4)
  rim.position.set(3, 5, -5)
  scene.add(sun, rim, new T.HemisphereLight(0xfffafa, 0xffe0cd, 1.85))
  const date = itinerary(index)
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 64
  const ctx = stamp.getContext('2d')!
  const radial = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  radial.addColorStop(0, '#3e1817b8')
  radial.addColorStop(1, '#42101b00')
  ctx.fillStyle = radial
  ctx.fillRect(0, 0, 64, 64)
  const shadowMap = new T.CanvasTexture(stamp)
  const shadows = sides.map(() => {
    const shadow = new T.Mesh(
      new T.PlaneGeometry(184, 26),
      new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
    )
    scene.add(shadow)
    return shadow
  })
  function expose() {
    cast.forEach(({ actor }, i) => {
      const { x, y } = actor.root.position
      const shadow = shadows[i]
      shadow.position.set(x, Math.min(65, y), -400)
      shadow.material.opacity = 1 - smooth((y - 65) / 140)
    })
    renderer.render(scene, camera)
    return canvas
  }
  const cast = [true, false].map((woman) => {
    const actor = figure(scene, woman)
    const outfit = group(actor.head)

    const shirt = new T.MeshStandardMaterial({
      roughness: 0.88,
      color: (woman
        ? ['#be5967', '#ebb97a', '#dd87a0', '#b45253', '#68a7a8', '#973e5a']
        : ['#284743', '#883a32', '#525976', '#27335a', '#325c73', '#346561'])[index % 6],
    })
    const cloth: [T.Mesh, T.Material][] = []
    actor.root.traverse((o) => {
      if (
        o instanceof T.Mesh &&
        (woman ? ['fffaf1', 'fff4df', 'fff3e4'] : ['22263f', '303553']).includes(
          o.material.color.getHexString(),
        )
      )
        cloth.push([o, o.material])
    })
    if (woman) {
      oval(outfit, '#ffda89', 0, 55, 0, 105, 9, 91)
      oval(outfit, '#f5bd67', 0, 72, 0, 64, 35, 62)
      oval(outfit, '#d74252', 0, 68, 0, 66, 12, 64)
    } else {
      for (const s of sides) {
        oval(outfit, '#ffcb66', s * 25, -4, 56, 23, 19, 6)
        oval(outfit, '#23253f', s * 25, -4, 60, 20, 16, 6)
        oval(outfit, '#8298ad', s * 25 - 7, 1, 66, 6, 2, 1).rotation.z = 0.7
      }
      oval(outfit, '#372542', 0, 0, 59, 12, 3, 4)
    }
    const ears = group(actor.head)
    for (const s of sides) oval(ears, '#fff4de', s * 23, 98, 0, 15, 44, 13).rotation.z = -s * 0.29
    const half = group(actor.body)
    const sign = woman ? 1 : -1
    line(half, '#ff4964', 7, [
      [sign * 80, 169, 105],
      [sign * 56, 182, 105],
      [sign * 27, 159, 105],
      [sign * 36, 130, 105],
      [sign * 80, 92, 105],
    ])
    const cup = group(actor.body)
    oval(cup, '#ffdab0', 0, 0, 0, 16, 23, 16)
    oval(cup, '#9f4730', 0, 18, 0, 12, 4, 12)
    const chef = group(actor.head)
    for (const s of [-1, 0, 1]) oval(chef, '#fff9ec', s * 33, 82, 0, 39, 39, 56)
    oval(chef, '#fff7e8', 0, 58, 0, 71, 21, 66)
    return { cloth, actor, outfit, shirt, ears, half, woman, sign, cup, chef }
  })

  // Use the actual actors through the whole outing. The first beat happens
  // on their own sofa. On the road the driver keeps both hands on the wheel.
  function journey(t: number, phase: number) {
    const home = phase === -3
    const driving = phase === -2
    const arrival = phase === -1
    const sitDown = seated(date.poses[0])
    const size = home ? 1.06 : driving ? 1.42 : sitDown ? 1.12 : 0.94
    const reading = home ? pulse(t, 0.2, 1.03, 1.99, 2.5) : 0
    const hold = home ? pulse(t, 2, 2.64, 3.2, 3.56) : 0
    const gap = home
      ? 81
      : driving
        ? 88
        : sitDown &&
            ['Toast', 'Candle wishes', 'Café break', 'Taste test', 'Warm hands'].includes(
              date.poses[0],
            )
          ? 117
          : 85
    for (const { actor, shirt, ears, chef, cup, half, outfit, sign, woman, cloth } of cast) {
      // He heads for the door first. She takes shorter, quicker steps
      // and catches up as he turns toward their spot.
      const clock = t - (woman ? 0.39 : 0)
      const sit = home
        ? 1 - smooth((clock - 2.44) / 1.04)
        : driving
          ? 1
          : sitDown
            ? smooth((clock - 3.58) / 1.1)
            : 0
      const walk = home
        ? walkProgress((clock - 4.14) / 2.97)
        : arrival
          ? walkProgress((clock - 0.28) / 2.65)
          : 0
      const shift = home ? walk * 524 : arrival ? (walk - 1) * 615 : 0
      const distance = home ? Math.hypot(524, 42 / 0.135) : 615
      const steps = Math.ceil(distance / (size * (woman ? 61 : 72)))
      const stride = distance / (steps * size)
      const yaw =
        (home ? Math.atan2(524, 42 / 0.135) : Math.PI / 2) *
        (home ? smooth((clock - 3.48) / 0.66) : arrival ? 1 - smooth((clock - 2.93) / 0.65) : 0)
      const tilt = home
        ? pulse(clock, 2.27, 2.77, 2.91, 3.48)
        : arrival && sitDown
          ? pulse(clock, 3.58, 4.05, 4.19, 4.68)
          : 0
      const cuddle = driving && woman ? pulse(t, 1.2, 2.34, 3.36, 4.8) : 0
      const { root, body, torso, head, crown, watch, arms, legs, expression, skirt } = actor
      cloth.forEach(([part, original]) => (part.material = home ? original : shirt))
      ears.visible = chef.visible = cup.visible = half.visible = outfit.visible = false
      crown.forEach((f) => (f.visible = home || [2, 6, 11].includes(date.cell)))
      watch.visible = !woman && index >= 1
      const feet = [0, 1].map((i) => footfall(walk * steps, steps, woman ? i : 1 - i))
      const swing = (feet[0].offset - feet[1].offset) * stride * 0.43
      const hip =
        mix(woman ? 237 : 249, woman ? 133 : 139, sit) + 3 * Math.sin(Math.PI * walk * steps) ** 2
      root.scale.setScalar(size)
      root.position.set(384 - sign * gap * size + shift, 65 - (home ? 42 * walk : 0), 0)
      body.position.set(0, hip, 0)
      body.rotation.set(0, yaw, 0)
      const gaze = home
        ? pulse(t, 0.22, 0.9, 2.9, 3.75)
        : driving
          ? woman
            ? pulse(t, 0.4, 1.5, 3.44, 4.72)
            : 0.52 * pulse(t, 2.22, 2.8, 3.12, 3.7)
          : 0.18
      torso.position.y = Math.sin(t * 2 + sign) * 1.5
      torso.rotation.set(
        tilt * 0.31,
        sign * gaze * 0.11 - swing * 0.001,
        -sign * (0.06 * cuddle + 0.014 * gaze),
      )
      head.rotation.set(
        0.26 * reading + 0.055 * Math.sin(t * 3 + sign),
        sign * gaze * 0.44,
        -sign * (0.04 + 0.21 * cuddle + 0.06 * reading),
      )
      expression(t, sign * gaze, cuddle, false, false, false, 0, 0, gaze)
      torso.updateMatrix()
      const knees = sides.map((s, i) => {
        const shoulder = v(s * (woman ? 46 : 54), woman ? 117 : 126, 0).applyMatrix4(torso.matrix)
        const wrist = v(s * 65, -48 + (swing * swing) / 320, s * swing + 9).lerp(
          v(s * 31, 37, 109),
          sit,
        )
        if (driving) {
          if (!woman) {
            const a = steering(t)
            wrist.set(
              s * 49 * Math.cos(a) + 26 * Math.sin(a),
              42 + 26 * Math.cos(a) - s * 49 * Math.sin(a),
              114,
            )
          } else {
            const wave = s === -1 ? pulse(t, 3.82, 4.5, 5.66, 6.5) : 0
            wrist.lerp(v(-80 + 15 * Math.sin(t * 8), 165, 54), wave)
          }
        }
        if (s === sign) {
          wrist.lerp(v(sign * 75, woman ? 88 : 81, 113), reading)
          wrist.lerp(
            v(sign * (gap - 9), mix(-27, 39, sit) + (woman ? 5 : -5), mix(47, 117, sit)),
            hold,
          )
        }
        const elbow = arms[i](shoulder, wrist, v(s * 0.63, -0.88, -0.39))
        if (watch.visible && s === 1) watch.position.copy(wrist).lerp(elbow, 0.18)
        const f = feet[i]
        return legs[i](
          v(s * (woman ? 23 : 28), 18 - hip + 22 * f.lift, f.offset * stride + sit * 111),
          sit,
          f.lift * 0.18,
        )
      })
      if (skirt) skirt(dress(knees, sit, torso.rotation.x))
    }
    return expose()
  }

  function render(t: number, pose: number) {
    if (pose < 0) return journey(t, pose)
    for (const { cloth, shirt } of cast) cloth.forEach(([part]) => (part.material = shirt))
    const shot = date.poses[pose]
    const sitting = seated(shot)
    const piggy = shot === 'Back ride' ? 1 : 0
    const dance = ['Slow dance', 'Petal dance', 'Twirl'].includes(shot)
    const close = [
      'Bunny ears',
      'Cherry cheeks',
      'Peak peek',
      'Sweethearts',
      'Paris kiss',
      'Moon hug',
      'Scared silly',
    ].includes(shot)
    const gaze = ['Look up', 'Fuji view', 'Let go', 'Sea breeze'].includes(shot)
    const cheers = ['Toast', 'Café break', 'Taste test', 'Warm hands'].includes(shot)
    const leap = ['Beach jump', 'Jump for joy', 'Snow angels'].includes(shot)
    const heart = shot === 'One heart' || shot === 'Sweethearts'
    const huddle = ['Sleepyheads', 'Side by side', 'Moon hug', 'Toes in sand'].includes(shot)
    const kiss = shot === 'Paris kiss' ? pulse(t, 0.52, 1.8, 2.65, 3.72) : 0
    const beat = pulse(t, 0.46, 1.63, 2.67, 3.88)
    const release = smooth((t - 0.95) / 2.65)
    const sway = Math.sin((t - 1.2) * 1.86)
    for (const { actor, outfit, shirt, ears, half, woman, sign, cup, chef } of cast) {
      const { root, body, head, torso, skirt, arms, legs, expression, watch, crown } = actor
      const swing = Math.sin(t * 2.55 + sign)
      const jump = leap ? Math.sin(Math.PI * clamp((t - 1.83) / 0.84)) * 72 : 0
      const bend = leap
        ? 20 * (pulse(t, 1.22, 1.7, 1.72, 1.83) + pulse(t, 2.67, 2.8, 2.85, 3.26))
        : dance
          ? 5 + 5 * Math.sin(t * 3.72)
          : piggy
            ? 11 + 10 * Math.sin(t * 5.6)
            : 0
      const size = sitting ? 1.12 : close ? 1.04 : 0.94
      const distance =
        shot === 'Let go' || shot === 'Light it'
          ? 107
          : sitting && (cheers || shot === 'Candle wishes')
            ? 117
            : piggy
              ? 53
              : huddle
                ? 82
                : 85 - 9 * kiss
      const ride = woman ? piggy : 0
      const angle = dance ? sign * (0.38 + 0.095 * sway) : sign * kiss * 0.48
      root.scale.setScalar(size)
      root.position.set(384 - sign * distance * size, 65 + jump, -ride * 115)
      body.position.set(0, (sitting ? 134 : 243) + ride * 131 - bend, 0)
      body.rotation.set(0, angle + 0.69 * piggy, 0)
      torso.rotation.x = piggy * (woman ? 0.21 : 0.32)
      torso.rotation.z = -sign * (huddle ? 0.012 + 0.047 * beat : 0.014) + (dance ? sway * 0.11 : 0)
      torso.position.y = Math.sin(t * 1.9 + sign) * 1.5
      head.rotation.set(
        0.025,
        0.07 * swing + sign * (kiss * 0.57 + (dance ? 0.23 : 0)),
        -sign * (0.08 + 0.045 * swing),
      )
      if (gaze) head.rotation.x -= 0.13 + 0.34 * beat
      if (huddle || shot === 'Picnic pals' || shot === 'Cherry cheeks') {
        head.rotation.y += sign * (1 - beat) * 0.48
        head.rotation.z -= sign * 0.15 * beat
      }
      if (shot === 'Scared silly') {
        torso.rotation.x -= 0.18 * beat
        head.rotation.z += sign * 0.19 * beat
      }
      if (shot === 'Mix it up') head.rotation.x += 0.24 + 0.08 * swing
      if (shot === 'Make a wish') head.rotation.x += 0.35 * beat
      if (shot === 'Light it') head.rotation.x += 0.25 * beat
      if (shot === 'Sleepyheads') head.rotation.z -= sign * 0.13 * beat
      if (shot === 'Candle wishes') {
        const wish = pulse(t, 0.48, 1.5, 2.75, 3.65)
        head.rotation.x += 0.31 * wish
        torso.rotation.x = 0.12 * wish
      }
      if (cheers || shot === 'Candle wishes') head.rotation.y += sign * 0.46
      if (piggy) head.rotation.y -= 0.48 * piggy
      if (shot === 'Picnic pals') head.rotation.z += sign * 0.27
      if (shot === 'Rest stop') head.rotation.y += sign * 0.63
      if (shot === 'Blue steps') body.rotation.y = -0.42
      if (shot === 'Fuji view') body.rotation.y = 0.65
      if (shot === 'Side by side') head.rotation.x -= 0.23
      if (shot === 'Twirl') head.rotation.z += 0.24
      if (shot === 'Wall wave') head.rotation.z += swing * 0.14
      if (shot === 'Let go') head.rotation.x = -0.2 - 0.35 * smooth((t - 1) / 2)
      torso.rotation.y = 0
      if (shot === 'Twirl') torso.rotation.y = sign * 0.22 * sway
      expression(
        t,
        0,
        Math.max(
          kiss,
          shot === 'Candle wishes' ? pulse(t, 0.65, 1.24, 2.8, 3.37) : 0,
          leap || shot === 'Sleepyheads' || shot === 'Make a wish' || shot === 'Moon hug'
            ? beat
            : 0,
        ),
        false,
        false,
        false,
        0,
        kiss,
      )
      outfit.visible = [0, 4].includes(date.cell) && !close
      ears.visible = shot === 'Bunny ears' || shot === 'Peak peek'
      chef.visible = date.cell === 10
      cup.visible = cheers
      half.visible = heart
      half.position.set(sign * (5 - 28 * (1 - beat)), -56 * (1 - beat), 0)
      crown.forEach((f) => (f.visible = [2, 6, 11].includes(date.cell)))
      watch.visible = !woman && index >= 1

      const sit = sitting ? 1 : ride
      torso.updateMatrix()
      const knees = sides.map((s, i) => {
        const shoulder = v(s * (woman ? 46 : 54), woman ? 117 : 126, 0).applyMatrix4(torso.matrix)
        const wrist = v(s * 65, -43, 18).lerp(v(s * 30, 40, 109), sit)
        const pole = v(s * 0.7, -0.9, -0.25)
        {
          const inner = s === sign
          if (shot === 'Picnic pals' && !inner) wrist.set(s * 101, -12, 30)
          else if (shot === 'Rest stop' && !inner) wrist.set(s * 35, 230, 74)
          else if (shot === 'Blue steps') wrist.set(s * 42, 43, 91)
          else if (shot === 'Toes in sand' && !inner) wrist.set(s * 108, -17, -15)
          else if (shot === 'Side by side' && !inner) wrist.set(s * 71, 176, 45)
          else if (heart) wrist.set(sign * 74, inner ? 168 : 91, 104).add(half.position)
          else if (leap || shot === 'Big stretch')
            wrist.lerp(
              v(
                s * (inner ? 46 : 128),
                shot === 'Snow angels' ? 129 : 254 + 20 * swing,
                inner ? 78 : 22,
              ),
              pulse(t, 0.88, 1.94, 2.61, 3.75),
            )
          else if (shot === 'Cherry cheeks' || shot === 'Scared silly' || ears.visible)
            wrist.lerp(v(s * 48, shot === 'Scared silly' ? 160 : 187 + 7 * swing, 75), beat)
          else if (cheers && inner) {
            wrist.set(
              sign * (shot === 'Taste test' ? 18 : 62 + 27 * pulse(t, 0.5, 1.64, 2.44, 3.6)),
              107 + 44 * pulse(t, 0.55, 1.67, 2.37, 3.53) + 3 * swing,
              98,
            )
            cup.position.copy(wrist).add(v(sign * 12, 8, 0))
          } else if (shot === 'Wall wave' && !inner) wrist.set(s * (105 + swing * 36), 220, 50)
          else if (shot === 'Mix it up')
            wrist.set(s * 35 + 24 * swing, 64 + 14 * Math.cos(t * 5), 112)
          else if (shot === 'Popcorn') wrist.set(s * 25, inner ? 90 : 154 + swing * 26, 85)
          else if (shot === 'Make a wish' || shot === 'Candle wishes') wrist.set(s * 12, 109, 62)
          else if (shot === 'Light it' || shot === 'Let go')
            wrist.set(
              inner ? sign * 80 : s * 59,
              inner
                ? shot === 'Let go'
                  ? 218 + 42 * release - 110 * smooth((t - 2.15) / 1.7)
                  : 107 + 10 * beat
                : -25,
              inner ? 96 : 41,
            )
          else if (gaze && !inner) wrist.set(s * 120, 229 + 6 * swing, 25)
          else if (inner && !sitting) wrist.set(sign * 79, 19, 56)
        }
        if (dance) {
          const joined = v(
            sign * (distance - 9),
            118 + 22 * sway + (woman ? 5 : -5),
            76,
          ).applyAxisAngle(v(0, 1), -angle)
          wrist.copy(
            s === sign ? joined : v(s * 114, shot === 'Petal dance' ? 164 : 70 + 18 * sway, 20),
          )
        }
        if (shot === 'Toes in sand' && s !== sign) wrist.y += 10 * beat
        if (shot === 'Moon hug' && s !== sign) wrist.lerp(v(sign * 40, 80, 90), beat)
        if (piggy) wrist.lerp(woman ? v(60 + s * 53, 20, 84) : v(s * 56, 36, -43), piggy)
        const elbow = arms[i](shoulder, wrist, pole)
        if (!woman && s === 1) watch.position.copy(wrist).lerp(elbow, 0.18)
        const kick = shot === 'Toes in sand' ? 0.5 + 0.5 * Math.sin(t * 4 + s + sign) : 0
        return legs[i](
          v(
            s * (27 + ride * 55 + (shot === 'Toes in sand' ? 21 : 0)),
            -225 + sit * 109 + 14 * kick + bend + jump * (woman ? 0.12 : s === sign ? 0.7 : 0.1),
            sit * 114 + kick * 43,
          ),
          sit,
          0,
        )
      })
      if (skirt) skirt(dress(knees, sit, torso.rotation.x))
    }
    return expose()
  }
  return {
    render,
    dispose() {
      scene.traverse((o) => {
        if (o instanceof T.Mesh && o.geometry.type !== 'SphereGeometry') o.geometry.dispose()
      })
      cast.forEach((c) => c.shirt.dispose())
      shadows.forEach((s) => s.material.dispose())
      shadowMap.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
