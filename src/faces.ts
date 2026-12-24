import { group, oval, line, sides, type Parent } from './clay'

const dark = '#231923',
  hair = '#28202a',
  gold = '#ffc251'
export function face(parent: Parent, woman: boolean, skin: string) {
  const head = group(parent)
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
  line(head, '#7a382e', 1.55, [
    [-12, -25, 54],
    [-5, -29, 54],
    [3, -29.5, 54],
    [10, -27, 53],
    [13, -24, 53],
  ])
  for (const s of sides) {
    oval(head, skin, 60 * s, -6, 0, 10, 15, 10)
    if (woman) oval(head, gold, s * 62, -19, 7, 4, 6, 4)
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
    line(head, dark, woman ? 2 : 3, [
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
      oval(head, '#f5a582', s * 35, -17, 45, 9, 4, 2).rotation.y = s * 0.66
    } else {
      line(head, '#955e4a', 1.2, [
        [2 * s, -20, 56],
        [7 * s, -19, 56],
        [14 * s, -21, 54],
      ])
    }
  }
  if (woman) {
    oval(head, dark, 0, 1, -22, 72, 77, 56)
    oval(head, hair, 0, -46, -40, 72, 75, 36)
    for (const s of sides) {
      oval(head, hair, 60 * s, -25, -12, 19, 74, 36).rotation.z = 0.095 * s
      oval(head, dark, 55 * s, -83, -28, 25, 46, 32).rotation.z = 0.19 * s
      line(head, hair, 10, [
        [s * 61, 4, 19],
        [s * 66, -36, 12],
        [s * 63, -73, 17],
        [s * 72, -99, 27],
        [s * 83, -100, 16],
      ])
      line(head, dark, 7, [
        [s * 62, -8, 24],
        [s * 61, -39, 21],
        [s * 57, -75, 25],
        [s * 65, -92, 37],
      ])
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
    expression(t: number, look: number, rest: number) {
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
