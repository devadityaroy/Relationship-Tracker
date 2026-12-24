// Reference coordinates for all five paintings. The occupied patches are small
// enough to reconstruct once on load, without keeping duplicate painted actors.
const { max, min, sin, cos, PI } = Math
const clamp = (t: number) => min(1, max(0, t))
export const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))
export function clearing(canvas: HTMLCanvasElement, photo: HTMLImageElement, plate: string) {
  const w = (canvas.width = photo.naturalWidth),
    h = (canvas.height = photo.naturalHeight)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(photo, 0, 0)
  ctx.scale(w / 1152, h / 720)
  // Fill between the edges of the sky behind a hanging lamp.
  function sky(x: number, top: number, bottom: number, half: number, neck: number) {
    const sx = w / 1152,
      sy = h / 720
    const width = Math.ceil((half + 6) * sx) * 2
    const px = Math.round(x * sx) - width / 2,
      py = Math.round(top * sy)
    const area = ctx.getImageData(px, py, width, Math.ceil((bottom - top) * sy))
    for (let j = 0; j < area.height; j++) {
      const y = j / sy + top
      const r = Math.round(sx * (3.4 + (half - 3.4) * smooth((y - neck) / 13)))
      const start = width / 2 - r - 2,
        end = width / 2 + r + 2
      for (let i = start + 1; i < end; i++) {
        const a = smooth(min(i - start, end - i, (bottom - y) * sy) / 4)
        const t = (i - start) / (end - start)
        for (let k = 0; k < 3; k++) {
          const row = j * width * 4 + k
          const shade = area.data[row + start * 4] * (1 - t) + area.data[row + end * 4] * t
          area.data[row + i * 4] += (shade - area.data[row + i * 4]) * a
        }
      }
    }
    ctx.putImageData(area, px, py)
  }
  sky(229, 204, 284, 21, 227)
  sky(823, 75, 166, 22, 106)
  // Interpolate along the branch grain behind the perches. The second
  // perch lies against upright bark, so its grain runs the other way.
  const winter = plate === 'winter'
  function patch(left: boolean) {
    ctx.save()
    ctx.translate(left ? 207 : 994, left ? 187 : 174)
    ctx.rotate(left ? -0.32 : 1.05)
    const path = left
      ? 'M-30 -5L-16 -9Q-9 -14 -2 -19Q12 -29 24 -9L18 -1L14 13L-29 11Z'
      : 'M-29 -7L-20 -15L18 -16L33 -12L33 -5L15 5L6 14L-21 10Z'
    ctx.clip(new Path2D(path))
    const dx = left ? 207 : 994,
      dy = left ? 187 : 174
    const angle = left ? -0.32 : 1.05
    // A thin strip of neighbouring sky or bark continues under the feet.
    for (let y = -26; y < 18; y++) {
      const u = left ? -19 : 36
      const sampleX = left ? 184 : dx + u * cos(angle) - y * sin(angle),
        sampleY = left ? max(178, min(185, 181 + y * 0.25)) : dy + u * sin(angle) + y * cos(angle)
      ctx.drawImage(photo, (sampleX * w) / 1152, (sampleY * h) / 720, 3, 2, -38, y, 76, 1.25)
    }
    if (left) {
      const g = ctx.createLinearGradient(0, 2, 0, 16)
      g.addColorStop(0, winter ? '#f5f6ff' : '#413023')
      g.addColorStop(0.37, winter ? '#9da6c0' : '#211b1b')
      g.addColorStop(1, '#39231b')
      ctx.fillStyle = g
      ctx.fill(new Path2D('M-38 3 Q-12 1 3 4 Q19 5 35 1 V20H-38Z'))
    }
    ctx.restore()
    if (!left) {
      // Small shaded climbing leaves on the right trunk.
      for (let i = 0; i < 19; i++) {
        ctx.save()
        ctx.translate(971 + i * 2.9, 153 + i * 1.9 + sin(i * 2.3) * 6)
        ctx.rotate(i * 2.3)
        const g = ctx.createLinearGradient(0, -5, 0, 5)
        g.addColorStop(0, winter ? '#ced9eb' : '#686d3d')
        g.addColorStop(0.5, winter ? '#8a8c9b' : '#303921')
        g.addColorStop(1, '#191a18')
        ctx.fillStyle = g
        ctx.fill(new Path2D('M-9 0 Q0 -10 10 0 Q0 8 -9 0'))
        ctx.restore()
      }
    }
  }
  patch(true)
  patch(false)
}

// Periodic fractal noise gives the cloud banks fine edges and broad pockets
// of shadow. Animate the two depths independently on the compositor.
export function vapor(canvas: HTMLCanvasElement, night: boolean, storm: boolean, seed: number) {
  const w = (canvas.width = 768),
    h = (canvas.height = 128)
  const ctx = canvas.getContext('2d')!,
    img = ctx.createImageData(w, h)
  let value = seed + 219
  const random = () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0
    return value / 4294967296
  }
  const levels = Array.from({ length: 6 }, (_, i) => {
    const n = 6 * 2 ** i,
      weight = 0.58 ** i
    const a = Float32Array.from({ length: n * (n + 1) }, random)
    return (x: number, y: number) => {
      const u = x * n,
        v = y * n,
        j = Math.floor(v) * n,
        i = Math.floor(u) % n
      const f = smooth(u % 1),
        g = smooth(v % 1),
        k = (i + 1) % n
      return (
        ((a[j + i] * (1 - f) + a[j + k] * f) * (1 - g) +
          (a[j + n + i] * (1 - f) + a[j + n + k] * f) * g) *
        weight
      )
    }
  })
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let noise = 0
      for (const fn of levels) noise += fn(x / w, (y / h) * 0.32)
      const v = y / h
      const a = smooth((noise - 0.83 - Math.abs(v - 0.54) * 1.52) * 1.6)
      const l = (night ? 158 : storm ? 196 : 255) - max(0, v - 0.4) * 116 + (noise - 1.28) * 35
      const i = (y * w + x) * 4
      img.data[i] = l - (night ? 56 : 5)
      img.data[i + 1] = l - (night ? 15 : 1)
      img.data[i + 2] = l + (night ? 53 : 10)
      img.data[i + 3] = 255 * a * sin(PI * v) ** 2
    }
  ctx.putImageData(img, 0, 0)
}
