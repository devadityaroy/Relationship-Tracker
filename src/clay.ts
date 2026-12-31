import * as T from 'three'
import { finish } from './finish'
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
const paints = new Map<string, T.MeshStandardMaterial>()
export function mesh(parent: Parent, geometry: T.BufferGeometry, color: string) {
  if (!paints.has(color)) paints.set(color, finish(color))
  const m = new T.Mesh(geometry, paints.get(color)!)
  m.castShadow = m.receiveShadow = true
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
  if (Math.max(w, h, d) < 10) m.castShadow = false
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
export function loft(parent: Parent, color: string, rings: number[][], pleat = 0, n = 40) {
  const geom = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(n * rings.length * 3), 3)
  const indices: number[] = []
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const a = i * n + j,
        b = i * n + ((j + 1) % n)
      indices.push(a, b, a + n, b, b + n, a + n)
    }
  const uv = new T.BufferAttribute(new Float32Array(n * rings.length * 2), 2)
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, (i % n) / n, Math.floor(i / n) / (rings.length - 1))
  geom.setAttribute('uv', uv)
  geom.setIndex(indices)
  geom.setAttribute('position', positions)
  const body = mesh(parent, geom, color)
  body.frustumCulled = false
  function update(profile: number[][]) {
    profile.forEach(([y, w, d, z = 0, angle = 0, x = 0], i) => {
      for (let j = 0; j < n; j++) {
        const a = (2 * Math.PI * j) / n,
          fold = 1 + pleat * (i / (rings.length - 1)) ** 2 * Math.sin(a * 10)
        const depth = Math.sin(a) * d * fold
        positions.setXYZ(
          i * n + j,
          x + Math.cos(a) * w * fold,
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
