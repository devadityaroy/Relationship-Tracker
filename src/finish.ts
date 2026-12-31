import * as T from 'three'

// Tileable height field. The same little depressions that interrupt the
// surface normal should also scatter the highlight and receive less sky light.
function weave() {
  const n = 128
  const height = new Float32Array(n * n)
  let seed = 179
  for (const size of [8, 16, 32, 64, 128]) {
    const grid = Float32Array.from({ length: size * size }, () => {
      seed = (1664525 * seed + 1013904223) >>> 0
      return seed / 4294967296
    })
    const at = (x: number, y: number) => grid[(y % size) * size + (x % size)]
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x * size) / n,
          v = (y * size) / n,
          i = Math.floor(u),
          j = Math.floor(v)
        height[y * n + x] +=
          T.MathUtils.lerp(
            T.MathUtils.lerp(at(i, j), at(i + 1, j), u - i),
            T.MathUtils.lerp(at(i, j + 1), at(i + 1, j + 1), u - i),
            v - j,
          ) / 5
      }
  }
  const normals = new Uint8Array(n * n * 4),
    orm = new Uint8Array(n * n * 4)
  const h = (x: number, y: number) => height[((y + n) % n) * n + ((x + n) % n)]
  const normal = new T.Vector3()
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const k = (y * n + x) * 4
      normal.set(h(x - 1, y) - h(x + 1, y), h(x, y - 1) - h(x, y + 1), 0.35).normalize()
      normals.set([128 + 127 * normal.x, 128 + 127 * normal.y, 128 + 127 * normal.z, 255], k)
      const valley = Math.max(
        0,
        (h(x - 1, y) + h(x + 1, y) + h(x, y - 1) + h(x, y + 1)) / 4 - h(x, y),
      )
      orm.set([255 - 300 * valley, 255 - 110 * h(x, y), 0, 255], k)
    }
  function map(bytes: Uint8Array) {
    const texture = new T.DataTexture(bytes, n, n)
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.generateMipmaps = true
    texture.magFilter = T.LinearFilter
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.repeat.set(2, 2)
    texture.needsUpdate = true
    return texture
  }
  return { normal: map(normals), orm: map(orm) }
}
export const grain = weave()

export function finish(color: string) {
  const skin = color === '#f4b890'
  const hair = color === '#37232a' || color === '#29191c'
  const cloth = [
    '#22263f',
    '#fff1cd',
    '#fffaf1',
    '#f5ecd9',
    '#fff4df',
    '#fff7e4',
    '#fff3e4',
  ].includes(color)
  const ivory = cloth && color.startsWith('#fff')
  const strength = ivory ? 0.13 : cloth ? 0.5 : skin ? 0.065 : hair ? 0.17 : 0.12
  const material = new T.MeshStandardMaterial({
    color,
    roughness: cloth ? 1 : hair ? 0.72 : 0.83,
    normalMap: grain.normal,
    normalScale: new T.Vector2(strength, strength),
    roughnessMap: grain.orm,
    aoMap: grain.orm,
    aoMapIntensity: ivory ? 0.32 : cloth ? 1 : 0.45,
  })
  material.customProgramCacheKey = () => (skin ? 'skin' : 'clay')
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      // Schlick grazing term, tinted by the window and back light.
      float edge = pow(1.0 - saturate(dot(normal, geometryViewDir)), 3.0);
      #if NUM_DIR_LIGHTS > 0
        vec3 key = directionalLights[0].direction;
        vec3 light = directionalLights[0].color;
        outgoingLight += edge * (0.012 + 0.11 * saturate(dot(normal,key))) * light;
        ${
          skin
            ? `
          // Single-scatter approximation: wrap diffuse light over the
          // terminator and transmit warm light through thinner edges.
          float nl = dot(normal,key);
          float wrap = saturate((nl + .55)/1.55) - saturate(nl);
          float transmission = edge * saturate(-nl);
          outgoingLight += diffuse * vec3(1.,.34,.18) * light * (.23*wrap + .18*transmission);
        `
            : ''
        }
      #endif
      #include <opaque_fragment>
    `,
    )
  }
  return material
}
