import * as T from 'three'
import { cat } from './cat'
import { couple } from './couple'
import { crops, plant } from './clay'
import { type Layout, type Slot } from './pose'
import { sofa, type Pose } from './routine'

function contact(parent: T.Scene) {
  const stamp = document.createElement('canvas')
  stamp.width = stamp.height = 96
  const c = stamp.getContext('2d')!
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, '#441515cc')
  g.addColorStop(0.5, '#52181166')
  g.addColorStop(1, '#45100200')
  c.fillStyle = g
  c.fillRect(0, 0, 96, 96)
  const texture = new T.CanvasTexture(stamp)
  texture.colorSpace = T.SRGBColorSpace
  const geometry = new T.PlaneGeometry()
  return () => {
    const m = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
    )
    parent.add(m)
    return (x: number, y: number, w: number, h: number, opacity: number) => {
      m.position.set(x, -y, -550)
      m.scale.set(w * 2, h * 2, 1)
      m.material.opacity = opacity
    }
  }
}
// Without WebGL, keep both characters and every saved plant visible.
// The transparent still is a frame from the same rig, cropped in plate units.
function stillRoom(canvas: HTMLCanvasElement, sheet: HTMLImageElement, invalidate: () => void) {
  const ctx = canvas.getContext('2d')!
  const pair = new Image()
  pair.onload = invalidate
  pair.src = '/home/seated.webp'
  return {
    animated: false,
    resize(room: Layout, w: number, h: number, scaleY: number, top: number) {
      canvas.width = w
      canvas.height = h
      ctx.setTransform(w / room.width, 0, 0, scaleY, 0, top)
    },
    call() {},
    draw(room: Layout, _pose: Pose, count: number) {
      ctx.clearRect(0, 0, room.width, room.height)
      for (const s of room.slots.slice(0, count)) plant(ctx, sheet, s)
      const { size, y } = sofa(room)
      if (pair.naturalWidth)
        ctx.drawImage(pair, room.center - 323 * size, y - 500 * size, 640 * size, 630 * size)
    },
    dispose() {
      pair.onload = null
    },
  }
}

export function stage(canvas: HTMLCanvasElement, sheet: HTMLImageElement, invalidate: () => void) {
  const scene = new T.Scene()
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) return stillRoom(canvas, sheet, invalidate)
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })

  const camera = new T.OrthographicCamera(0, 1, 0, -1, 1, 4000)
  camera.position.z = 1800
  const windowLight = new T.DirectionalLight(0xfff0cd, 2.05)
  windowLight.position.set(-5, 7, 4)
  const rim = new T.DirectionalLight(0xffc784, 2.35)
  rim.position.set(-5, 6, -6)
  const bounce = new T.DirectionalLight(0xfffffb, 0.55)
  bounce.position.set(2, 0, 6)
  scene.add(windowLight, rim, bounce, new T.HemisphereLight(0xfff9f1, 0xffdfce, 1.99))
  const drawCouple = couple(scene),
    kitten = cat(scene)
  const shade = contact(scene),
    catShadow = shade(),
    floor = shade(),
    seatL = shade(),
    seatR = shade(),
    feet = shade()
  const pots = crops.map(([x, y, w, h]) => {
    const map = new T.Texture(sheet)
    map.colorSpace = T.SRGBColorSpace
    map.repeat.set(w / sheet.width, h / sheet.height)
    map.offset.set(x / sheet.width, 1 - (y + h) / sheet.height)
    map.needsUpdate = true
    const m = new T.Mesh(
      new T.PlaneGeometry(),
      new T.MeshBasicMaterial({ map, alphaTest: 0.16, transparent: true }),
    )
    scene.add(m)
    const shadow = shade()
    return (slot: Slot, visible: boolean, moving: boolean) => {
      m.visible = visible
      m.position.set(
        slot.x,
        -slot.y + slot.size / 2,
        moving ? 215 : slot.y >= 830 && slot.size > 160 ? 500 : -450 + slot.y / 5,
      )
      m.scale.set((slot.size * w) / h, slot.size, 1)
      shadow(slot.x + 4, slot.y, slot.size * 0.39, slot.size * 0.06, visible && !moving ? 0.86 : 0)
    }
  })
  let aspect = 1
  return {
    animated: true,
    resize(room: Layout, w: number, h: number, scaleY: number, top: number) {
      aspect = Math.min(1.42, Math.max(0.74, (scaleY * room.width) / w))
      renderer.setSize(w, h, false)

      camera.right = room.width
      camera.top = top / scaleY
      camera.bottom = (top - h) / scaleY
      camera.updateProjectionMatrix()
    },
    call(room: Layout, x: number) {
      kitten.call((x - room.center) / aspect / (room.width === 852 ? 0.78 : 0.94))
    },
    draw(room: Layout, p: Pose, count: number, t: number, dt: number, bow: boolean) {
      const seat = sofa(room)
      const { pot, herX } = drawCouple(room, p, t, aspect)
      const catPos = kitten.draw(room, t, dt, aspect, bow)
      catShadow(catPos.x, catPos.y, 107 * catPos.size * aspect, 16 * catPos.size, 0.8)
      seatL(herX, seat.y - seat.size * 132, 105 * seat.size, 22 * seat.size, p.sit * 0.76)
      seatR(
        room.center + 81 * seat.size * Math.min(1.16, aspect),
        seat.y - seat.size * 132,
        105 * seat.size,
        22 * seat.size,
        0.83,
      )
      feet(
        room.center + 81 * seat.size * Math.min(1.16, aspect),
        seat.y,
        93 * seat.size,
        15 * seat.size,
        0.7,
      )
      floor(herX, p.y, 103 * aspect * p.size, 17 * p.size, 0.72)
      room.slots.forEach((slot, i) => {
        const hand = pot?.plant === slot.plant
        pots[slot.plant](
          hand ? pot : slot,
          hand ? (p.delta !== 0 || count > 0) && p.weight > 0.001 : i < count,
          hand && p.lift > 0,
        )
      })
      renderer.render(scene, camera)
    },
    dispose() {
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose()
          m.material.map?.dispose()
          m.material.dispose()
        }
      })
      renderer.dispose()
    },
  }
}
