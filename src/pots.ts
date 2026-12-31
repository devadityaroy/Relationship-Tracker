import type { Slot, Layout } from './pose'
// Trim each sprite to its silhouette so all bases land exactly on the shelf.
export const species = [
  'Monstera',
  'Heart roses',
  'Lavender',
  'Boston fern',
  'String of pearls',
  'Marigolds',
  'Golden pothos',
  'Tulips',
  'Daisies',
  'Rubber tree',
  'Hydrangea',
  'Heartleaf vine',
  'Maidenhair fern',
  'Lemon tree',
  'Bellflowers',
  'Miniature roses',
]
export const crops = [
  [6, 2, 300, 305],
  [317, 3, 302, 304],
  [642, 2, 279, 305],
  [944, 1, 308, 304],
  [5, 317, 301, 303],
  [316, 318, 301, 294],
  [632, 313, 301, 301],
  [942, 312, 306, 301],
  [5, 627, 300, 305],
  [315, 625, 301, 300],
  [633, 625, 299, 300],
  [942, 618, 306, 314],
  [3, 934, 304, 317],
  [319, 932, 296, 318],
  [632, 936, 300, 314],
  [942, 935, 305, 315],
]
export const hem = [0, 0, 0, 0, 0.035, 0, 0, 0, 0, 0, 0, 0.085, 0, 0, 0, 0]
export const spread = 0.91
export function plant(c: CanvasRenderingContext2D, sheet: HTMLImageElement, slot: Slot) {
  const [sx, sy, w, h] = crops[slot.plant]
  const width = (spread * (slot.size * w)) / h
  c.drawImage(
    sheet,
    sx,
    sy,
    w,
    h,
    slot.x - width / 2,
    slot.y - slot.size * (1 - hem[slot.plant]),
    width,
    slot.size,
  )
}

// The fallback displays an animation rendered from the live rigs separately,
// so the canvas only needs repainting after a resize or a journal change.
export function stillRoom(canvas: HTMLCanvasElement, sheet: HTMLImageElement) {
  const ctx = canvas.getContext('2d')!
  return {
    animated: false,
    resize(room: Layout, w: number, h: number, scale: number, top: number) {
      canvas.width = w
      canvas.height = h
      ctx.setTransform(w / room.width, 0, 0, scale, 0, top)
    },
    call() {},
    draw(room: Layout, _pose: unknown, count: number) {
      ctx.clearRect(0, 0, room.width, room.height)
      for (const s of room.slots.slice(0, count)) plant(ctx, sheet, s)
    },
    dispose() {},
  }
}
