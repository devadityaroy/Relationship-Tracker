import { group, oval, loft, line, sides, type Parent } from './clay'

const dark = '#29191c',
  hair = '#37232a',
  gold = '#ffc251'
export function face(parent: Parent, woman: boolean, skin: string) {
  const head = group(parent)
  const locks: ((t: number, turn: number) => void)[] = []
  const eyes = group(head)
  const closed = group(head)
  const pupils = group(eyes)
  oval(head, skin, 0, 0, 0, 62, 65, 57)
  oval(head, skin, 0, -9, 3, 58, 54, 55)
  oval(head, skin, 0, -11, 58, 5, 6, 5)
  if (woman) {
    oval(head, gold, -4, -12, 62, 1.4)
    // Dark curved stroke with a separate dot following the forehead's surface.
    const bindi = '#3c1b29'
    line(head, bindi, 1.38, [
      [-0.45, 25.6, 52.9],
      [0.48, 22.6, 53.95],
      [-0.9, 19.3, 55],
      [0.75, 16.7, 55.9],
    ])
    oval(head, bindi, 0, 12.7, 56.75, 1.35)
  }
  const pout = line(head, '#7a382e', 2.2, [
    [-12, -30, 52],
    [0, -25, 55],
    [12, -30, 52],
  ])
  const lips = oval(head, '#be5147', 0, -26, 55, 6, 5, 4)
  const brows = group(head)
  const tears = group(head)
  const smile = line(head, '#7a382e', 1.55, [
    [-12, -25, 54],
    [-5, -29, 54],
    [3, -29.5, 54],
    [10, -27, 53],
    [13, -24, 53],
  ])
  const cheeks = group(head)
  for (const s of sides) {
    oval(head, skin, 60 * s, -6, 0, 10, 15, 10)
    if (woman) oval(head, gold, s * 62, -19, 7, 4, 6, 4)
    oval(cheeks, '#fa9177', s * 34, -17, 45, 9, 4.5, 2.5).rotation.y = s * 0.66
    const eye = group(pupils, 23 * s, -5, 54)
    eye.rotation.y = s * 0.31
    oval(eye, dark, 0, 0, 0, 6.2, 9, 3)
    oval(eye, '#fff6e8', -1.7, 3, 2.8, 1.65)
    line(closed, dark, 1.8, [
      [16 * s, -6, 56],
      [22 * s, -9, 54],
      [27 * s, -8, 52],
      [31 * s, -4, 50],
    ])
    oval(tears, '#85cefa', s * 25, -18, 51, 3.8, 7, 3)
    line(brows, dark, woman ? 2 : 3, [
      [14 * s, 14, 55],
      [21 * s, 18, 52],
      [29 * s, 18, 48],
      [36 * s, 14, 45],
    ])
    if (woman) {
      line(eye, dark, 1.2, [
        [3 * s, 3, 1],
        [7 * s, 5, 1],
        [9 * s, 8, 1],
      ])
    } else {
      line(head, '#955e4a', 1.2, [
        [2 * s, -20, 56],
        [7 * s, -19, 56],
        [14 * s, -21, 54],
      ])
    }
  }
  const scowl = group(head)
  const worry = group(head)
  for (const s of sides) {
    line(scowl, dark, 3, [
      [12 * s, 6, 57],
      [24 * s, 12, 53],
      [36 * s, 19, 46],
    ])
    line(worry, dark, 2.5, [
      [12 * s, 21, 55],
      [22 * s, 16, 54],
      [35 * s, 12, 48],
    ])
  }
  if (woman) {
    oval(head, dark, 0, 1, -22, 72, 77, 56)
    // Curved tapered sections flex from fixed roots. Phase travels down each
    // lock, with extra follow-through opposite the turn of the face.
    for (const s of sides)
      for (let j = 0; j < 5; j++) {
        const fringe = j >= 3
        const rings = Array.from({ length: 14 }, () => [0, 1, 1, 0, 0, 0])
        const shape = loft(head, j % 2 ? dark : hair, rings, 0, 14)
        locks.push((t, turn) => {
          rings.forEach((ring, i) => {
            const u = i / 13
            const wave = t * 1.95 - u * 3.2 + s * 0.42 + j * 0.27
            const r = Math.sqrt(Math.max(0.001, 1 - (u * 1.67 - 0.67) ** 2))
            const flow = u * u * (Math.sin(wave) * 12 + 5 * Math.sin(1.8 * wave) - turn * 19)
            ring[0] = 26 - u * (fringe ? 147 + (j - 3) * 15 : 172 - j * 8)
            ring[1] = r * (fringe ? (j === 3 ? 13 : 6) : 27)
            ring[2] = r * (fringe ? 14 : 28)
            ring[3] =
              (fringe ? 11 + (j - 3) * 11 + u * 19 : -53 + j * 13) + u * u * 7 * Math.cos(wave)
            ring[5] =
              s * ((fringe ? 59 : 12 + j * 20) + u * 10 + u * 9 * Math.sin(u * 7 + j * 0.29)) +
              flow
          })
          shape(rings)
        })
      }
    oval(head, hair, 23, 46, 27, 54, 27, 33).rotation.z = -0.49
    oval(head, dark, -41, 40, 23, 38, 23, 32).rotation.z = 0.72
    line(head, hair, 6, [
      [-12, 65, 28],
      [16, 48, 54],
      [51, 29, 44],
      [65, 3, 31],
      [69, -35, 26],
    ])
  } else {
    oval(head, dark, 0, 18, -21, 66, 56, 45)
    for (const s of sides) oval(head, dark, 55 * s, 25, 0, 10, 30, 23)
    oval(head, hair, 0, 49, 9, 62, 25, 41)
    oval(head, hair, -16, 54, 32, 46, 21, 23).rotation.z = 0.19
    oval(head, dark, 38, 46, 26, 26, 16, 23).rotation.z = -0.57
    oval(head, hair, -41, 44, 37, 21, 13, 15).rotation.z = 0.46
    oval(head, '#955e4a', 0, -41, 48, 5, 2, 2)
  }
  return {
    head,
    expression(
      t: number,
      look: number,
      rest: number,
      upset: boolean,
      angry: boolean,
      sad: boolean,
      puppy: number,
      kiss: number,
      joy = 0,
    ) {
      for (const flow of locks) flow(t, head.rotation.y + parent.rotation.y)
      scowl.visible = angry
      worry.visible = upset && !angry
      brows.visible = !upset
      pout.visible = upset && kiss < 0.6
      lips.visible = kiss >= 0.6
      smile.visible = !upset && !lips.visible
      tears.visible = sad
      tears.position.y = -10 * ((t * 0.76) % 1)
      tears.position.z = tears.position.y * 0.28
      pupils.children.forEach((eye) => eye.scale.setScalar(1 + puppy * 0.65))
      smile.scale.x = 1 + 0.22 * joy
      smile.position.y = 1.5 * joy
      cheeks.position.z = 1.2 * joy
      const blink = Math.max(
        rest,
        Math.max(0, 1 - Math.abs(((t + (woman ? 1.4 : 0)) % (woman ? 4.7 : 5.3)) - 1) / 0.115),
      )
      eyes.scale.y = 1 - 0.98 * blink
      eyes.visible = blink < 0.79
      closed.visible = !eyes.visible
      pupils.position.x = look * 2
    },
  }
}
