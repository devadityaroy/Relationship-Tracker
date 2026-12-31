import { layout, clamp, mix, smooth } from './pose.ts'

// Crop empty wall and floor before clipping the living space. Extra-wide
// windows get a soft continuation of the room outside the camera aperture.
export function frameRoom(w: number, h: number) {
  const portrait = w / h < 1.18
  const room = layout(portrait)
  const scale = portrait
    ? Math.min(w / room.width, h / 990)
    : Math.max(Math.min(w / room.width, h / 925), Math.min(h / room.height, w / 1648))
  const width = scale * room.width,
    height = scale * room.height
  const left = (w - width) / 2
  const top = (h - height) / 2
  return { room, portrait, width, height, left, top, scale }
}

export type Framing = ReturnType<typeof frameRoom>
export const duration = 16
export type Shot = { x: number; y: number; zoom: number }
const home: Shot = { x: 0.5, y: 0.5, zoom: 1 }
export function tourShot(time: number, portrait: boolean): Shot {
  // Center points are normalized to the artwork. Match camera velocity
  // at each stop so the viewer can scrub freely in either direction.
  const shots = [
    [0, 0.5, 0.5, 1],
    [2.4, 0.2, portrait ? 0.49 : 0.54, 1.77],
    [3.8, 0.19, portrait ? 0.53 : 0.63, 1.86],
    [6.5, 0.81, portrait ? 0.46 : 0.39, 1.78],
    [7.7, 0.84, portrait ? 0.51 : 0.47, 1.8],
    [10, 0.42, portrait ? 0.71 : 0.86, 1.72],
    [11, 0.42, portrait ? 0.71 : 0.86, 1.86],
    [13, 0.416, portrait ? 0.535 : 0.535, portrait ? 2.35 : 1.75],
    [14.2, 0.416, portrait ? 0.535 : 0.535, portrait ? 2.42 : 1.8],
    [duration, 0.5, 0.5, 1],
  ]
  for (let i = 1; i < shots.length; i++) {
    const [end, x, y, z] = shots[i]
    if (time > end) continue
    const [start, px, py, pz] = shots[i - 1]
    const f = smooth((time - start) / (end - start))
    return { x: mix(px, x, f), y: mix(py, y, f), zoom: mix(pz, z, f) }
  }
  return home
}

export function cameraOffset(f: Framing, shot: Shot) {
  const axis = (size: number, inset: number, point: number) => {
    const extra = size * (shot.zoom - 1)
    // Preserve any intentional portrait crop. Only pan within the artwork.
    const travel = Math.max(0, extra / 2 - inset)
    const shift = (0.5 - point) * size * shot.zoom
    return Math.min(travel, Math.max(-travel, shift))
  }
  return { x: axis(f.width, f.left, clamp(shot.x)), y: axis(f.height, f.top, clamp(shot.y)) }
}
