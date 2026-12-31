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
// Each pot is anchored at its base, including the trailing ivy.
const sizes = [124, 119, 128, 114, 117, 110, 125, 118, 120, 116, 110, 131, 119, 130, 114, 117]
const order = [0, 1, 2, 3, 7, 6, 5, 4, 8, 9, 10, 11, 15, 14, 13, 12]
export function layout(mobile: boolean) {
  const scale = mobile ? 852 / 909 : 1
  const slots: Slot[] = order.map((plant) => {
    const column = plant % 4,
      row = Math.floor(plant / 4)
    const x = mobile ? [694, 753, 812, 871][column] : [1251, 1360, 1468, 1576][column]
    const y = (mobile ? [630, 737, 841, 975] : [239, 397, 549, 698])[row]
    return { x: x * scale, y: y * scale, size: sizes[plant] * (mobile ? 0.525 : 1), plant }
  })
  return {
    slots,
    width: mobile ? 852 : 1672,
    height: mobile ? 1731 * scale : 941,
    center: mobile ? 345 : 699,
    floor: mobile ? 1116 : 861,
    scale: mobile ? 0.73 : 1.04,
  }
}
export type Layout = ReturnType<typeof layout>
export function visit(scene: Layout, _slot: Slot) {
  // One clear spot next to the shelves. Never cross the set to the table.
  return { x: scene.width === 852 ? 554 : 1120, y: scene.floor }
}
