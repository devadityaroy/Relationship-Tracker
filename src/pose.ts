export type Point = { x: number; y: number }
export const mix = (a: number, b: number, p: number) => a + (b - a) * p
export const clamp = (n: number) => Math.max(0, Math.min(1, n))
export function smooth(n: number) {
  const u = clamp(n)
  return u * u * (3 - 2 * u)
}
export type Slot = Point & { size: number; plant: number }
// Shelves in the two background plates have different proportions. Positions
// are the contact point of the base, in the source artwork's coordinate space.
const wide = [
  [115, 635, 255],
  [232, 620, 213],
  [337, 587, 165],
  [442, 546, 158],
  [1295, 210, 112],
  [1425, 210, 99],
  [1550, 210, 103],
  [1347, 358, 111],
  [1491, 358, 123],
  [1290, 502, 95],
  [1418, 502, 109],
  [1550, 502, 125],
  [1195, 744, 238],
  [1368, 693, 147],
  [1535, 693, 158],
  [456, 834, 211],
]
const tall = [
  [83, 1037, 158],
  [200, 1035, 140],
  [193, 869, 72],
  [291, 869, 70],
  [191, 705, 79],
  [294, 705, 76],
  [665, 705, 84],
  [192, 788, 71],
  [294, 788, 72],
  [664, 788, 69],
  [764, 705, 82],
  [767, 788, 73],
  [774, 1041, 151],
  [663, 870, 70],
  [764, 870, 72],
  [664, 1041, 144],
]
// Neighbouring pots are visited consecutively to avoid unnecessary crossings.
const order = [0, 15, 12, 6, 5, 4, 1, 2, 3, 8, 7, 11, 10, 9, 14, 13]
export function layout(mobile: boolean) {
  const slots: Slot[] = order.map((plant) => {
    const [x, y, size] = (mobile ? tall : wide)[plant]
    return { x, y, size, plant }
  })
  return {
    slots,
    width: mobile ? 852 : 1672,
    height: mobile ? 1846 : 941,
    center: mobile ? 432 : 823,
    floor: mobile ? 1202 : 775,
    scale: mobile ? 0.97 : 1,
  }
}
export type Layout = ReturnType<typeof layout>
export function visit(scene: Layout, slot: Slot) {
  const side = Math.sign(slot.x - scene.center)
  const mobile = scene.width === 852
  const x =
    !mobile && slot.plant === 4
      ? 1286
      : slot.x - side * scene.scale * (slot.y < 250 || (mobile && slot.y < 740) ? 85 : 133)
  const y = mobile
    ? 1190
    : slot.y < 250
      ? 694
      : x > 1190 || x < 350
        ? 846
        : Math.max(784, slot.y + 13)
  return { x, y }
}
