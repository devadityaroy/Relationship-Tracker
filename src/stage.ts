import * as T from 'three'
import { roomLight } from './roomLight'
import type { Moment } from './gestures'
import type { Pair } from './emotions'
import { interior } from './interior'
import { cottage } from './cottage'
import { cat } from './cat'
import { couple } from './couple'
import { crops, hem, spread } from './pots'
import { type Layout, type Slot } from './pose'
import { type Pose } from './routine'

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
    return (x: number, y: number, w: number, h: number, opacity: number, z = -550) => {
      m.position.set(x, -y, z)
      m.scale.set(w * 2, h * 2, 1)
      m.material.opacity = opacity
    }
  }
}
export function stage(
  canvas: HTMLCanvasElement,
  sheet: HTMLImageElement,
  context: WebGL2RenderingContext,
) {
  const scene = new T.Scene()
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: false })

  const camera = new T.OrthographicCamera(0, 1, 0, -1, 1, 4000)
  camera.position.z = 1800
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  // Update occluders with every rendered pose. Reusing a shadow from a
  // previous pose makes hair and arm shadows jump across the dress.
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const light = roomLight(renderer)
  const windowLight = new T.DirectionalLight(0xffefd4, 2.6)
  windowLight.castShadow = true
  const shadow = windowLight.shadow
  shadow.mapSize.set(768, 768)
  Object.assign(shadow.camera, {
    left: -840,
    right: 840,
    top: 800,
    bottom: -800,
    near: 50,
    far: 3300,
  })
  shadow.camera.updateProjectionMatrix()
  shadow.normalBias = 2.2
  shadow.bias = -0.00026
  shadow.radius = 1.85
  shadow.intensity = 0.78
  const rim = new T.DirectionalLight(0xffc784, 3.25)
  rim.position.set(-5, 5, -6)
  const bounce = new T.DirectionalLight(0xffece4, 0.45)
  bounce.position.set(2, 0, 6)
  const sky = new T.HemisphereLight(0xfffaf2, 0xffd3c3, 1.65)
  const pendant = new T.PointLight(0xffcf90, 0, 1300, 2)
  scene.add(windowLight, windowLight.target, rim, bounce, sky, pendant)
  const sun = new T.Color(0xffefd4),
    lamp = new T.Color(0xffdab2)
  const sunset = new T.Color(0xffc784),
    moon = new T.Color(0x889eff)
  const warm = new T.Color(0xfff8f1),
    cool = new T.Color(0xb5bfee)
  const paper = new T.Color(0xffffff),
    shadowTint = new T.Color(0x887b86)
  const surfaces = interior(scene)
  const house = cottage(scene)
  const drawCouple = couple(scene),
    kitten = cat(scene)
  const shade = contact(scene),
    catShadow = shade(),
    floor = shade(),
    cushionL = shade(),
    cushionR = shade(),
    seatL = shade(),
    seatR = shade(),
    feet = shade()
  // One atlas for all 16 plants. Offset UVs on the geometry rather
  // than uploading the same texture once for every pot.
  const map = new T.Texture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  const pots = crops.map(([x, y, w, h], index) => {
    const geometry = new T.PlaneGeometry(1, 1, 1, 8)
    const uv = geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (x + uv.getX(i) * w) / sheet.width, 1 - (y + (1 - uv.getY(i)) * h) / sheet.height)
    }
    const m = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({ map, alphaTest: 0.16, transparent: true }),
    )
    // Bend only the crown. Leave the ceramic base fixed to its shelf.
    const sway = { value: 0 }
    m.material.onBeforeCompile = (shader) => {
      shader.uniforms.sway = sway
      shader.vertexShader =
        'uniform float sway;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n transformed.x += sway * pow(max(0.0,position.y+.18),2.0);',
        )
    }
    // Use the atlas alpha at a softer mip level to cast the leaves on
    // the plaster. Keep the footprint fixed at the lip of the shelf.
    const cast = new T.Mesh(
      geometry,
      new T.MeshBasicMaterial({
        map,
        color: 0x452411,
        transparent: true,
        depthWrite: false,
        opacity: 0.24,
      }),
    )
    cast.material.onBeforeCompile = (shader) => {
      m.material.onBeforeCompile(shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        'diffuseColor.a *= texture2D(map,vMapUv,1.65).a;',
      )
    }
    scene.add(m, cast)
    const shadow = shade()
    return (slot: Slot, visible: boolean, moving: boolean, t: number, dusk: number) => {
      m.material.color.lerpColors(paper, shadowTint, dusk * (0.55 + (0.35 * slot.x) / 1672))
      sway.value =
        (moving ? 0.12 : 0.044) *
        (Math.sin(t * 1.57 + index * 1.31) + 0.36 * Math.sin(t * 2.7 + index))
      if (index === rustle) {
        const age = t - rustledAt
        sway.value += 0.36 * Math.sin(age * 15) * Math.exp(-age * 3)
      }
      m.visible = visible
      m.position.set(slot.x, -slot.y + slot.size * (0.5 - hem[index]), -450 + slot.y / 5)
      m.scale.set((spread * (slot.size * w)) / h, slot.size, 1)
      cast.visible = visible && slot.size > 1
      cast.position.copy(m.position)
      cast.position.x += slot.size * 0.064
      cast.position.y -= slot.size * 0.015
      cast.position.z -= 15
      cast.scale.copy(m.scale)
      cast.scale.y *= 0.97
      shadow(slot.x + 4, slot.y, slot.size * 0.39, slot.size * 0.06, visible && !moving ? 0.86 : 0)
    }
  })
  // A single draw call links her palm to a growing or fading plant.
  const pollen = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: 0xffdb78 }),
    18,
  )
  const grainMatrix = new T.Matrix4()
  pollen.frustumCulled = false
  scene.add(pollen)
  let rustle = -1
  let rustledAt = 0
  return {
    animated: true,
    resize(room: Layout, w: number, h: number, scaleY: number, top: number, economy = false) {
      renderer.setSize(w, h, false)
      light.resize(room, w, h, scaleY, top, economy)
      windowLight.target.position.set(room.center, -room.floor + 160, 0)
      windowLight.position.copy(windowLight.target.position).add(new T.Vector3(-1100, 1040, 710))

      const portrait = room.width === 852
      surfaces.resize(portrait)
      pendant.position.set(portrait ? 279 : 601, portrait ? -530 : -183, 85)
      camera.right = room.width
      camera.top = top / scaleY
      camera.bottom = (top - h) / scaleY
      camera.updateProjectionMatrix()
    },
    call(room: Layout, x: number, y: number, count: number, clock: number) {
      const slot = room.slots
        .slice(0, count)
        .find((s) => Math.abs(s.x - x) < s.size * 0.39 && y < s.y && y > s.y - s.size)
      if (slot) {
        rustle = slot.plant
        rustledAt = clock
        return
      }
      kitten.call(
        (x - room.center + (room.width === 852 ? 0 : 134)) / (room.width === 852 ? 0.78 : 0.94),
      )
    },
    draw(
      room: Layout,
      p: Pose,
      count: number,
      t: number,
      dt: number,
      bow: boolean,
      dusk: number,
      moment: Moment | undefined,
      pair: Pair,
      elapsed: number,
      bonus: number,
      album: number,
      garden: boolean,
    ) {
      surfaces.draw(t, dusk)
      house.draw(room, t, dusk)
      windowLight.color.lerpColors(sun, lamp, dusk)
      const breath = Math.sin(t * 0.8) * 0.035 + Math.sin(t * 1.8) * 0.015
      pendant.intensity =
        (room.width === 852 ? 135000 : 118000) * (0.26 + 0.74 * dusk) * (1 + breath)
      windowLight.intensity = 2.12 - dusk * 1.13 + (1 - dusk) * Math.sin(t * 0.59) * 0.12
      rim.color.lerpColors(sunset, moon, dusk)
      sky.color.lerpColors(warm, cool, dusk)
      sky.intensity = 1.28 - dusk * 0.6
      const { palm, pot, herX, heX, partner } = drawCouple(
        room,
        p,
        t,
        moment,
        pair,
        elapsed,
        bonus,
        album,
        dt > 0,
      )
      pollen.visible = !!palm
      if (palm && p.slot) {
        const potX = p.slot.x,
          potY = -p.slot.y + 0.49 * p.slot.size
        for (let i = 0; i < pollen.count; i++) {
          const u = T.MathUtils.clamp(
            ((p.delta > 0 ? p.transfer : 1 - p.transfer) - 0.19 - i * 0.01) / 0.37,
            0,
            1,
          )
          const arc = Math.sin(u * Math.PI),
            r = (3.8 - i * 0.13) * arc * p.size
          grainMatrix.makeScale(r, r, r)
          grainMatrix.setPosition(
            T.MathUtils.lerp(palm.x, potX, u) + arc * 13 * Math.sin(i * 4),
            T.MathUtils.lerp(palm.y, potY, u) + arc * (46 + 14 * Math.cos(i * 3)),
            420,
          )
          pollen.setMatrixAt(i, grainMatrix)
        }
        pollen.instanceMatrix.needsUpdate = true
      }
      const catPos = kitten.draw(
        room,
        t,
        dt,
        bow,
        p.partner ? 1 : p.social < 1 || album >= 0 ? -1 : 0,
      )
      catShadow(catPos.x, catPos.y, 107 * catPos.size, 16 * catPos.size, 0.8)
      const offset = 44 - dusk * 25
      for (const [actor, x, back, contact, ground] of [
        [p, herX, cushionL, seatL, floor],
        [partner, heX, cushionR, seatR, feet],
      ] as const) {
        const { y, size, sit, window: atWindow } = actor
        back(
          x + offset * size,
          y - size * 195,
          130 * size,
          121 * size,
          0.75 * sit * (1 - 0.6 * atWindow),
        )
        contact(x, y - size * (132 - 13 * atWindow), 102 * size, 23 * size, sit * 0.87, -210)
        ground(x, y, 99 * size, 16 * size, 0.72 * (1 - atWindow * sit), -195)
      }
      room.slots.forEach((slot, i) => {
        const hand = pot?.plant === slot.plant
        pots[slot.plant](
          hand ? pot : slot,
          !garden && (hand ? p.weight > 0.001 : i < count),
          !!hand,
          t,
          dusk,
        )
      })
      light.render(scene, camera, t, dusk, catPos, herX, p.y)
    },
    dispose() {
      pollen.dispose()
      scene.traverse((m) => {
        if (m instanceof T.Mesh) {
          m.geometry.dispose()
          if (m.material.map !== map) m.material.map?.dispose()
          m.material.dispose()
        }
      })
      surfaces.dispose()
      map.dispose()
      light.dispose()
      shadow.dispose()
      renderer.dispose()
    },
  }
}
