import { CylinderGeometry, TorusGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { group, line, mesh, oval, sides, type Parent } from './clay'

export function accessories(body: Parent, head: Parent) {
  const phones = group(head)
  line(phones, '#46415f', 7, [
    [-70, 0, 0],
    [-69, 47, 0],
    [-40, 77, 0],
    [0, 83, 0],
    [40, 77, 0],
    [69, 47, 0],
    [70, 0, 0],
  ])
  for (const s of sides) {
    oval(phones, '#282338', 70 * s, 0, 3, 16, 29, 23)
    oval(phones, '#9388bf', 78 * s, 0, 6, 12, 24, 19)
  }
  const laptop = group(body, 0, 30, 104)
  function panel(w: number, h: number, d: number, y: number, z: number, color: string) {
    const part = mesh(laptop, new RoundedBoxGeometry(w, h, d, 3, 4), color)
    part.position.set(0, y, z)
    return part
  }
  panel(156, 8, 98, 0, 0, '#716f89')
  panel(156, 98, 8, 46, 49, '#a3abc4').rotation.x = 0.16
  oval(laptop, '#fff8db', 0, 50, 56, 9, 9, 2)
  const flowers = group(body)
  for (const [x, y, z, color] of [
    [-29, 55, 0, '#ea4864'],
    [0, 76, 0, '#ff8790'],
    [28, 59, 2, '#dc244d'],
    [-8, 51, 15, '#ffb290'],
    [14, 46, 17, '#ff637d'],
  ] as const) {
    line(flowers, '#427647', 3, [
      [0, -24, 0],
      [0, 0, 0],
      [x, y, z],
    ])
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3
      oval(flowers, color, x + 10 * Math.cos(a), y + 10 * Math.sin(a), z, 10, 10, 9)
    }
    oval(flowers, '#ffcb57', x, y, z + 7, 8)
  }
  for (const s of sides) {
    oval(flowers, '#57935b', s * 22, 26, 0, 9, 25, 7).rotation.z = -s * 0.84
    oval(flowers, '#fa4158', s * 10, 6, 9, 12, 7, 5).rotation.z = s * 0.36
  }
  const heart = group(body)
  for (const s of sides) oval(heart, '#fa425c', s * 6, 0, 0, 10, 17, 7).rotation.z = -s * 0.65
  return { phones, laptop, flowers, heart }
}

export function teacup(parent: Parent, side: number) {
  const cup = group(parent)
  const porcelain = '#ffe6c6'
  mesh(cup, new CylinderGeometry(22, 16, 33, 28), porcelain)
  const rim = mesh(cup, new TorusGeometry(21.7, 1.8, 6, 28), '#b56c3e')
  rim.rotation.x = Math.PI / 2
  rim.position.y = 16
  const handle = mesh(cup, new TorusGeometry(10, 3.6, 8, 24), porcelain)
  handle.position.set(side * 21, 0, 0)
  oval(cup, '#865031', 0, 16, 0, 20, 1, 20)
  for (const s of sides) oval(cup, '#b54a42', s * 3.5, 1, 20, 4.2, 8, 1.5).rotation.z = -s * 0.74
  return cup
}

export function mausambi(parent: Parent) {
  const juice = group(parent)
  mesh(juice, new CylinderGeometry(17, 13, 47, 24), '#ffcf52')
  for (const y of [-24, 24]) {
    const rim = mesh(juice, new TorusGeometry(y > 0 ? 17 : 13, 1.7, 6, 24), '#fff4ce')
    rim.rotation.x = Math.PI / 2
    rim.position.y = y
  }
  oval(juice, '#fff4c7', -8, 0, 13, 1.4, 17, 1.4)
  oval(juice, '#7d9d41', -14, 23, 8, 12, 12, 2)
  oval(juice, '#fff385', -14, 23, 10, 10, 10, 1)
  for (const side of sides) oval(juice, '#ffc844', -14 + side * 4, 23, 11, 3, 7, 1)
  return juice
}
