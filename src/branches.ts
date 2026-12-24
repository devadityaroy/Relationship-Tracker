import { FULL } from './cycle.ts'
export const base = 75.2
export const treeWidth = 52
export const remainingBlooms = (logs: number) => Math.max(0, FULL - logs)

// Coordinates on the full-size dogwood, in percent. Alternate between
// the top, flanks and centre, leaving the innermost boughs until last.
export const sections = [
  [50, 12],
  [13, 54],
  [88, 61],
  [31, 26],
  [71, 30],
  [35, 60],
  [65, 60],
  [24, 43],
  [79, 46],
  [50, 51],
  [40, 36],
  [59, 35],
]
// Balanced against the alpha-weighted light petals of dogwood.webp.
const bias = [-82, -250, 235, -119, 95, -121, 183, -167, 200, 20, -51, 54]
export const maskWidth = 360,
  maskHeight = 240

// A weighted Voronoi partition follows clusters rather than rectangular
// strips. Neighbouring cells interlock along fine, irregular petal edges.
export function partition() {
  const field = new Float32Array(maskWidth * maskHeight)
  const { sin, cos } = Math
  for (let j = 0; j < maskHeight; j++)
    for (let i = 0; i < maskWidth; i++) {
      const x =
        i / 3.6 +
        sin(j * 0.21) * 1.41 +
        cos(i * 0.38 + j * 0.57) * 0.94 +
        0.51 * sin(i * 3 - j * 0.9)
      const y =
        j / 2.4 + cos(i * 0.15) * 2.21 + sin(j * 0.42 + i * 0.68) * 1.08 + 0.71 * cos(i * 2 + j * 3)
      let index = 0,
        best = Infinity
      for (let n = 0; n < FULL; n++) {
        const [a, b] = sections[n]
        const distance = (x - a) ** 2 + ((y - b) / 1.5) ** 2 - bias[n]
        if (distance < best) {
          index = n
          best = distance
        }
      }
      // Each group's outer flowers fall first.
      field[j * maskWidth + i] =
        index +
        0.93 -
        Math.min(0.86, Math.hypot(x - sections[index][0], (y - sections[index][1]) / 1.5) / 23)
    }
  return field
}
let field: Float32Array
export function canopyMask(count: number) {
  field ??= partition()
  const alpha = new Uint8Array(field.length)
  for (let i = 0; i < field.length; i++) {
    const y = Math.floor(i / maskWidth) / maskHeight
    const trunk = Math.min(1, Math.max(0, (0.81 - y) * 7))
    alpha[i] = Math.round(255 * trunk * Math.max(0, Math.min(1, 0.5 + (field[i] - count) * 9)))
  }
  return alpha
}
