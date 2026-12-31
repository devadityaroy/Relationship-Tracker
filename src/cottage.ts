import { flame } from './flame'
import * as T from 'three'
import { group, oval, sides, line } from './clay'
import { smooth, type Layout } from './pose'
import { pulse } from './routine'

// A small visitor confined to the open window. Two curved membranes
// pivot around the thorax. Short powered flights alternate with glides.
function visitor(scene: T.Scene) {
  const root = group(scene)
  const body = group(root)
  const map = new T.TextureLoader().load('/home/monarch.webp')
  map.colorSpace = T.SRGBColorSpace
  const wing = new T.MeshStandardMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.38,
    roughness: 0.85,
    color: 0xffd4a7,
  })
  const ink = '#3d2519'
  oval(body, ink, 0, 0, 0, 0.78, 6, 0.68)
  oval(body, ink, 0, 5, 0, 1.05)
  const wings = sides.map((s) => {
    line(body, ink, 0.17, [
      [0, 5, 0],
      [s * 1.4, 7, 0],
      [s * 3, 9, 0.5],
    ])
    const g = new T.PlaneGeometry(12, 16, 5, 4)
    const { position, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i)
      const r = s < 0 ? 1 - u : u
      uv.setX(i, s > 0 ? 0.5 + 0.5 * u : 0.5 * u)
      position.setXYZ(i, 12 * r * s, position.getY(i), 1.5 * r * r)
    }
    g.computeVertexNormals()
    const m = new T.Mesh(g, wing)
    m.castShadow = true
    body.add(m)
    return m
  })
  // A loop back to the sill, with a long pause beside the cushion.
  const path = new T.CatmullRomCurve3(
    [
      [0.87, 0.95, 0.65],
      [0.75, 0.57, 0.3],
      [0.31, 0.62, 0.23],
      [0.12, 0.32, 0.08],
      [0.48, 0.12, 0.36],
      [0.83, 0.29, 0.65],
      [0.53, 0.56, 0.8],
      [0.29, 0.83, 0.54],
      [0.87, 0.95, 0.65],
    ].map(([x, y, z]) => new T.Vector3(x, y, z)),
  )
  return (phone: boolean, t: number, dusk: number) => {
    const phase = (t + 2) % 25
    const flying = pulse(phase, 0, 0.8, 12.5, 13.5)
    root.visible = dusk < 0.86
    if (!root.visible) return
    const u = smooth(Math.min(1, phase / 13.5))
    const pos = path.getPoint(u),
      dir = path.getTangent(u)
    const x = (phone ? 31 : 84) + pos.x * (phone ? 138 : 265)
    const y = (phone ? 548 : 217) + pos.y * (phone ? 288 : 325)
    const beat = t * 44 + Math.sin(t * 7) * 1.8
    root.position.set(
      x + 4 * Math.sin(t * 6) * flying,
      -y + flying * (4 * Math.sin(t * 8) + 1.4 * Math.cos(beat)),
      -325 + 80 * pos.z,
    )
    root.rotation.z = T.MathUtils.lerp(-0.42, Math.atan2(-dir.x, -dir.y), flying)
    body.rotation.x = -0.92 + 0.21 * Math.sin(t * 3.5)
    body.rotation.y = 0.35 * Math.cos(t * 4.2)
    const flap = 0.78 + (0.48 + 0.25 * Math.sin(t * 6)) * Math.sin(beat)
    const tilt = T.MathUtils.lerp(1.07 + 0.29 * Math.sin(t * 2), flap, flying)
    wings.forEach((w, i) => (w.rotation.y = -sides[i] * tilt))
    root.scale.setScalar(
      (phone ? 0.84 : 1.15) * (0.8 + 0.42 * pos.z) * (1 - smooth((dusk - 0.5) / 0.36)),
    )
  }
}

export function cottage(scene: T.Scene) {
  const blaze = flame(scene)
  const butterfly = visitor(scene)
  const fire = new T.PointLight(0xff7829, 0, 680, 2)
  scene.add(fire)
  return {
    draw(room: Layout, t: number, dusk: number) {
      const phone = room.width === 852
      blaze(phone, t)
      butterfly(phone, t, dusk)
      fire.position.set(phone ? 532 : 992, phone ? -870 : -592, 20)
      fire.intensity =
        (phone ? 47000 : 96000) *
        (0.68 + dusk * 0.58 + 0.12 * Math.sin(t * 8) + 0.09 * Math.cos(t * 14))
    },
  }
}
