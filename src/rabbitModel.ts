// X is forward, Y is up and Z is the rabbit's right. A small orthographic
// depth buffer lets ears, paws and faces turn through the camera continuously.
type Point = [number, number, number]
const { sin, cos, sqrt, min, max, PI } = Math
const size = 192,
  scale = 64
const coat = 1,
  pink = 2,
  eye = 3,
  light = 4,
  nose = 5,
  gold = 6,
  petal = 7,
  ribbon = 8
export function createModel(canvas: HTMLCanvasElement) {
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const pixels = ctx.createImageData(size, size)
  const depth = new Float32Array(size * size)
  const color = new Uint8Array(size * size)
  const grain = Float32Array.from(depth, () => Math.random() - 0.5)
  let c = 1,
    s = 0
  function project([x, y, z]: Point): Point {
    const d = x * s + z * c
    return [
      size / 2 + scale * (x * c - z * s),
      144 - scale * (y - 0.115 * d),
      scale * (d + 0.115 * y),
    ]
  }
  // Sweep a rounded volume between two joints. Project its long axis, then
  // solve for the front surface along each viewing ray. Smoothly join fur.
  function shape(a: Point, b: Point, r: number, material = coat, extra = r * 0.45) {
    const [x1, y1, z1] = project(a),
      [x2, y2, z2] = project(b)
    const x = (x1 + x2) / 2,
      y = (y1 + y2) / 2,
      z = (z1 + z2) / 2
    const dx = x2 - x1,
      dy = y2 - y1,
      dz = z2 - z1
    const len = sqrt(dx * dx + dy * dy + dz * dz)
    const inv = len > 0 ? 1 / len : 0
    const u = dx * inv,
      v = dy * inv,
      w = dz * inv
    const rad = r * scale,
      l = len * 0.5 + extra * scale
    const f = len > 0 ? 1 - (rad * rad) / (l * l) : 0
    const zz = 1 - f * w * w
    const hx = sqrt(rad * rad + (l * l - rad * rad) * u * u)
    const hy = sqrt(rad * rad + (l * l - rad * rad) * v * v)
    const x0 = max(1, Math.ceil(x - hx)),
      x3 = min(size - 2, x + hx)
    const y0 = max(1, Math.ceil(y - hy)),
      y3 = min(size - 2, y + hy)
    for (let j = y0; j <= y3; j++) {
      const py = j - y
      for (let i = x0; i <= x3; i++) {
        const px = i - x,
          prod = u * px + v * py
        const disc = zz * (rad * rad - px * px - py * py) + f * prod * prod
        if (disc <= 0) continue
        const d = z + (f * w * prod + sqrt(disc)) / zz
        const k = j * size + i
        const diff = d - depth[k]
        if (material === coat && color[k] === coat && Math.abs(diff) < 5) {
          depth[k] = max(depth[k], d) + (5 - Math.abs(diff)) ** 2 / 20
        } else if (diff > 0) {
          depth[k] = d
          color[k] = material
        }
      }
    }
  }
  const ball = (p: Point, r: number, m = coat) => shape(p, p, r, m)
  function shade() {
    const rgba = pixels.data
    for (let k = size; k < depth.length - size; k++) {
      const m = color[k]
      if (!m) continue
      const d = depth[k]
      const x = (depth[k - 1] - depth[k + 1]) * 0.5,
        y = (depth[k + size] - depth[k - size]) * 0.5
      const normal = 1 / sqrt(1 + x * x + y * y)
      const sun = (0.85 * y - 0.32 * x + 0.38) * normal
      const rim = (1 - normal) ** 2
      const occlusion = min(1, max(0, ((depth[k - size * 5] ?? d) - d - 3) * 0.07))
      const fur = grain[k] * 10 + (grain[k + size] ?? 0) * 5
      const shade = min(260, 193 + sun * 62 + rim * 46 - occlusion * 57 + fur)
      let red = shade + 14,
        green = shade - 1,
        blue = shade - 9 + max(0, -sun) * 27
      if (m === ribbon) {
        red = shade * 0.95
        green = shade * 0.3
        blue = shade * 0.46
      }
      if (m === pink) {
        red = shade + 16
        green = shade * 0.69
        blue = shade * 0.66
      }
      if (m === eye) {
        red = 37 + sun * 16
        green = 21
        blue = 24
      }
      if (m === nose) {
        red = 205
        green = 111
        blue = 112
      }
      if (m === gold) {
        red = 255
        green = 178
        blue = 43
      }
      if (m === light || m === petal) {
        red = 255
        green = 253
        blue = m === petal ? 222 : 255
      }
      const i = k * 4
      rgba[i] = red
      rgba[i + 1] = green
      rgba[i + 2] = blue
      rgba[i + 3] = m === coat && normal < 0.08 ? 185 + grain[k] * 120 : 255
    }
    ctx.putImageData(pixels, 0, 0)
  }
  // Cubic periodic tracks through contact, compression, hind-leg thrust,
  // suspension, forepaw landing and recovery. End tangents meet every stride.
  function track(phase: number, keys: number[]) {
    const t = ((phase + 1) % 1) * keys.length
    const i = Math.floor(t),
      f = t - i,
      n = keys.length
    const a = keys[(i + n - 1) % n],
      b = keys[i],
      c = keys[(i + 1) % n],
      d = keys[(i + 2) % n]
    return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
  }
  return function render(
    id: number,
    time: number,
    yaw: number,
    stride: number,
    run: number,
    cuddle: number,
    bow = false,
    rain = false,
    jump = 0,
  ) {
    depth.fill(-999)
    color.fill(0)
    pixels.data.fill(0)
    c = cos(yaw)
    s = sin(yaw)
    const clock = time + id * 2.51
    const bounce = 0.38 * jump
    const mix = (idle: number, active: number) => idle + (active - idle) * run
    const breathe = 0.012 * sin(clock * 3.8)
    const hip: Point = [
      mix(-0.18, track(stride, [-0.19, -0.22, -0.31, -0.38, -0.42, -0.39, -0.3, -0.21])),
      bounce +
        mix(
          0.403 + breathe,
          track(stride, [0.475, 0.39, 0.494, 0.687, 0.852, 0.856, 0.749, 0.619]),
        ),
      0,
    ]
    const chest: Point = [
      mix(0.095, track(stride, [0.14, 0.15, 0.21, 0.25, 0.27, 0.245, 0.21, 0.18])),
      bounce +
        mix(0.61 + breathe, track(stride, [0.43, 0.426, 0.617, 0.82, 0.877, 0.722, 0.5, 0.414])),
      0,
    ]
    ball(hip, 0.362)
    shape(hip, chest, 0.317, coat, 0.24)
    ball(chest, 0.294)
    ball([hip[0] - 0.327, hip[1] - 0.028 + 0.035 * sin(stride * 2 * PI + 0.78) * run, 0.006], 0.145)
    for (const sign of [-1, 1]) {
      const t = stride + sign * 0.025
      const knee: Point = [
        mix(-0.04, track(t, [0.06, 0.022, -0.17, -0.44, -0.62, -0.55, -0.29, -0.05])),
        bounce * 0.72 + mix(0.259, track(t, [0.275, 0.23, 0.284, 0.439, 0.68, 0.628, 0.48, 0.355])),
        sign * 0.203,
      ]
      const ankle: Point = [
        mix(-0.316, track(t, [-0.17, -0.32, -0.5, -0.741, -0.92, -0.807, -0.53, -0.31])),
        bounce * 0.72 + mix(0.107, track(t, [0.109, 0.1, 0.169, 0.32, 0.528, 0.458, 0.343, 0.235])),
        sign * 0.204,
      ]
      const toe: Point = [
        mix(0.084, track(t, [0.19, 0.022, -0.31, -0.918, -1.17, -1.05, -0.442, 0.092])),
        bounce * 0.72 + mix(0.07, track(t, [0.08, 0.074, 0.078, 0.115, 0.365, 0.254, 0.14, 0.09])),
        sign * 0.204,
      ]
      shape([hip[0] - 0.04, hip[1], sign * 0.16], knee, 0.214, coat, 0.19)
      shape(knee, ankle, 0.119, coat, 0.074)
      shape(ankle, toe, 0.078, coat, 0.07)
      const elbow: Point = [
        mix(0.107, track(t, [0.02, 0.01, 0.083, 0.21, 0.372, 0.384, 0.251, 0.104])),
        bounce * 0.72 +
          mix(0.282, track(t, [0.235, 0.233, 0.421, 0.599, 0.707, 0.522, 0.268, 0.2])),
        sign * 0.13,
      ]
      const paw: Point = [
        mix(0.293, track(t, [-0.014, 0.22, 0.413, 0.56, 0.759, 0.638, 0.42, 0.2])),
        bounce * 0.72 +
          mix(0.075, track(t, [0.145, 0.232, 0.364, 0.461, 0.603, 0.277, 0.082, 0.073])),
        sign * 0.117,
      ]
      shape([chest[0], chest[1], sign * 0.132], elbow, 0.103, coat, 0.072)
      shape(elbow, paw, 0.079, coat, 0.055)
      shape(paw, [paw[0] + 0.105, paw[1] - 0.008, paw[2]], 0.07)
    }
    const sniff = (1 - cuddle) * (0.038 * sin(clock * 3) + 0.022 * sin(clock * 5.1))
    const head: Point = [
      chest[0] + mix(0.105 + 0.05 * cuddle, 0.335),
      chest[1] + mix(0.365 + sniff - 0.09 * cuddle, 0.146 + 0.042 * sin(stride * 2 * PI - 1.1)),
      0,
    ]
    const tilt = mix(sniff - 0.12 * cuddle, 0.17 * cos(2 * PI * (stride - 0.28)) - 0.09)
    function face(x: number, y: number, z: number): Point {
      return [head[0] + x * cos(tilt) - y * sin(tilt), head[1] + x * sin(tilt) + y * cos(tilt), z]
    }
    shape(chest, head, 0.221, coat, 0.11)
    ball(head, 0.302)
    shape(face(0.02, -0.04, 0), face(0.256, -0.076, 0), 0.184, coat, 0.135)
    for (const sign of [-1, 1]) {
      const twitch = 0.24 * Math.pow(max(0, sin(clock * 2.21 + sign * 0.75)), 14)
      const sweep =
        mix(
          0.29 + twitch + 0.074 * sin(clock * 2 + sign),
          1.04 + 0.19 * sin(stride * 2 * PI - 0.81 + sign * 0.17),
        ) +
        sign * 0.155 +
        (rain ? 0.22 : 0) -
        jump * 0.2
      const ear = (length: number, forward: number) =>
        face(
          -0.078 - sin(sweep) * length + forward,
          0.181 + cos(sweep) * length,
          sign * (0.104 + 0.3 * length + forward * 0.7),
        )
      shape(ear(0, 0), ear(0.574, 0), 0.092, coat, 0.028)
      shape(ear(0.103, 0.061), ear(0.533, 0.055), 0.066, pink, 0.015)
      const blink = Math.pow(max(0, cos(clock * 1.64)), 220)
      const open = (1 - blink) * (1 - cuddle)
      if (open > 0.05) {
        shape(
          face(0.164, 0.016, sign * 0.233),
          face(0.195, 0.02, sign * 0.217),
          0.015 + 0.046 * open,
          eye,
          0.027,
        )
        ball(face(0.182, 0.038, sign * 0.291), 0.016 * open, light)
      } else shape(face(0.13, 0.014, sign * 0.275), face(0.218, 0.005, sign * 0.213), 0.014, eye)
      ball(face(0.282, -0.107, sign * 0.066), 0.084)
      if (id === 0 || sign === -1) {
        const flower = face(0.012, 0.222, sign * 0.209)
        if (bow) {
          for (const side of [-1, 1]) {
            shape(flower, face(0.012 + side * 0.123, 0.245, sign * 0.225), 0.052, ribbon, 0.01)
          }
          ball([flower[0], flower[1], flower[2] + sign * 0.056], 0.038, gold)
          continue
        }
        for (let j = 0; j < 5; j++) {
          const a = j * PI * 0.4
          ball([flower[0] + 0.052 * cos(a), flower[1] + 0.05 * sin(a), flower[2]], 0.033, petal)
        }
        ball([flower[0] + 0.011, flower[1] + 0.01, flower[2] + sign * 0.027], 0.03, gold)
      }
    }
    ball(face(0.389, -0.064 + 0.006 * sin(18 * clock), 0), 0.029, nose)
    shade()
    return canvas
  }
}
