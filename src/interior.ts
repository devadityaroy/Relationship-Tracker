import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grain } from './finish'

// Project the two illustrations into matching shallow relief. Preserve the
// ink work underneath while the live lights graze timber, stone and cloth.
export function interior(scene: T.Scene) {
  const night = { value: 0 }
  const breeze = { value: 0 }
  let portrait: boolean | undefined
  const dayMap = { value: new T.Texture() }
  const nightMap = { value: new T.Texture() }
  const roomSize = { value: new T.Vector2() }
  const loader = new T.TextureLoader()
  const surface = new T.MeshStandardMaterial({
    normalMap: grain.normal,
    normalScale: new T.Vector2(0.56, 0.56),
    roughnessMap: grain.orm,
    aoMap: grain.orm,
    roughness: 0.87,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  })
  surface.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { night, dayMap, nightMap, roomSize, breeze })
    shader.vertexShader =
      `
      uniform vec2 roomSize;
      uniform float breeze;
      varying vec2 screenUv;
    ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      screenUv=vec2(position.x/roomSize.x, 1.+position.y/roomSize.y);
      // The last layer is the hanging linen. Its upper seam stays fixed.
      if(position.z> -460.){
        float hem=smoothstep(.13,.9,1.-screenUv.y);
        float ripple=sin(.094*position.x+1.7*breeze+position.y*.009);
        transformed.x+=hem*(sin(breeze*1.2)*4.+ripple*2.1);
        transformed.z+=hem*6.*ripple;
      }
    `,
      )
    shader.fragmentShader =
      `
      varying vec2 screenUv;
      uniform sampler2D dayMap,nightMap;
      uniform float night;
    ` +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      vec3 painted=mix(texture2D(dayMap,screenUv).rgb,texture2D(nightMap,screenUv).rgb,night);
      diffuseColor.rgb*=painted;
    `,
      )
  }
  const relief = new T.Mesh(new T.BufferGeometry(), surface)
  relief.receiveShadow = true
  relief.renderOrder = -2
  scene.add(relief)
  function resize(phone: boolean) {
    if (portrait === phone) return
    portrait = phone
    const scale = phone ? 852 / 909 : 1
    roomSize.value.set(phone ? 852 : 1672, phone ? 1731 * scale : 941)
    const textures = [dayMap, nightMap]
    const plates = phone ? ['mobile', 'mobileNight'] : ['room', 'night']
    textures.forEach((uniform, i) => {
      uniform.value.dispose()
      uniform.value = loader.load('/home/' + plates[i] + '.webp')
      uniform.value.colorSpace = T.SRGBColorSpace
    })
    const parts: T.BufferGeometry[] = []
    function part(x: number, y: number, w: number, h: number, z: number, depth: number) {
      const g = depth
        ? new RoundedBoxGeometry(w, h, depth, 1, Math.min(4, h / 4))
        : new T.PlaneGeometry(w, h, 16, 30)
      g.translate(x + w / 2, -y - h / 2, 0)
      g.scale(scale, scale, 1)
      g.translate(0, 0, z)
      const { uv, position } = g.attributes
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, position.getX(i) / 148, position.getY(i) / 152)
      if (g.index) {
        parts.push(g.toNonIndexed())
        g.dispose()
      } else parts.push(g)
    }
    if (phone) {
      part(479, 548, 160, 313, -715, 38)
      part(468, 790, 180, 12, -570, 54)
      for (const y of [630, 736, 842, 969]) part(673, y, 224, 12, -560, 46)
      part(184, 558, 33, 314, -440, 0)
      part(4, 478, 25, 688, -440, 0)
    } else {
      part(889, 163, 218, 350, -715, 56)
      part(858, 410, 255, 14, -570, 54)
      for (const y of [239, 397, 549, 694]) part(1213, y, 404, 15, -560, 46)
      part(350, 168, 53, 450, -440, 0)
      part(1, 76, 75, 850, -440, 0)
    }
    relief.geometry.dispose()
    relief.geometry = mergeGeometries(parts)
    for (const g of parts) g.dispose()
  }
  return {
    resize,
    draw(t: number, dusk: number) {
      night.value = dusk
      breeze.value = t
    },
    dispose() {
      dayMap.value.dispose()
      nightMap.value.dispose()
    },
  }
}
