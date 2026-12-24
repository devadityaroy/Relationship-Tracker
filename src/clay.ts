import * as T from 'three'
import type { Slot } from './pose'
export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const sides = [-1, 1]
export type Parent = T.Object3D
export function group(parent: Parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
const globe = new T.SphereGeometry(1, 28, 20)
const small = new T.SphereGeometry(1, 14, 10)
const paints = new Map<string, T.MeshPhongMaterial>()
export function mesh(parent: Parent, geometry: T.BufferGeometry, color: string) {
  if (!paints.has(color))
    paints.set(color, new T.MeshPhongMaterial({ color, shininess: 18, specular: 0x14100c }))
  const m = new T.Mesh(geometry, paints.get(color)!)
  parent.add(m)
  return m
}
export function oval(
  parent: Parent,
  color: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h = w,
  d = w,
) {
  const m = mesh(parent, Math.max(w, h, d) < 25 ? small : globe, color)
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function line(parent: Parent, color: string, r: number, points: number[][], loop = false) {
  const curve = new T.CatmullRomCurve3(
    points.map((p) => v(...p)),
    loop,
  )
  return mesh(parent, new T.TubeGeometry(curve, points.length * 4, r, 8, loop), color)
}
// Join rounded sections on a common centreline, keeping the seam inside the joint.
export function section(parent: Parent, color: string, start: number, end = start) {
  const body = mesh(parent, new T.CylinderGeometry(end, start, 1, 18), color)
  const up = v(0, 1)
  return (a: T.Vector3, b: T.Vector3) => {
    body.position.lerpVectors(a, b, 0.5)
    const delta = b.clone().sub(a)
    body.scale.y = delta.length() || 0.01
    if (delta.lengthSq()) body.quaternion.setFromUnitVectors(up, delta.normalize())
  }
}
// Loft a succession of elliptical rings. The skirt can bend along the thigh
// independently of the bodice as the hips lift off the cushion.
export function loft(parent: Parent, color: string, rings: number[][], pleat = 0) {
  const n = 48,
    geom = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(n * rings.length * 3), 3)
  const indices: number[] = []
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n)
      indices.push(a, b, a + n, b, b + n, a + n)
    }
  geom.setIndex(indices)
  geom.setAttribute('position', positions)
  const body = mesh(parent, geom, color)
  body.frustumCulled = false
  function update(profile: number[][]) {
    profile.forEach(([y, w, d, z = 0, angle = 0], i) => {
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * j) / n,
          fold = 1 + pleat * (i / (rings.length - 1)) ** 2 * Math.sin(a * 10)
        const depth = Math.sin(a) * d * fold
        positions.setXYZ(
          i * n + j,
          Math.cos(a) * w * fold,
          y + depth * Math.sin(angle),
          z + depth * Math.cos(angle),
        )
      }
    })
    positions.needsUpdate = true
    geom.computeVertexNormals()
  }
  update(rings)
  return update
}
// Trim each sprite to its silhouette so all bases land exactly on the shelf.
export const crops = [
  [49, 9, 258, 301],
  [375, 9, 204, 301],
  [641, 30, 259, 280],
  [959, 4, 250, 306],
  [35, 329, 266, 272],
  [386, 346, 173, 256],
  [651, 328, 243, 274],
  [956, 354, 267, 248],
  [42, 634, 229, 285],
  [350, 654, 239, 262],
  [653, 641, 244, 275],
  [957, 631, 275, 288],
  [40, 937, 236, 306],
  [342, 951, 250, 292],
  [650, 944, 246, 299],
  [971, 939, 218, 304],
]
export function plant(c: CanvasRenderingContext2D, sheet: HTMLImageElement, slot: Slot) {
  const [sx, sy, w, h] = crops[slot.plant]
  const width = (slot.size * w) / h
  c.drawImage(sheet, sx, sy, w, h, slot.x - width / 2, slot.y - slot.size, width, slot.size)
}
