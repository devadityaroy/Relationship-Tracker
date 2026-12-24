// Flowering twigs on the two trees framing the valley. Positions are in the
// same 1152 × 720 coordinate system as the lanterns. The radii include the
// leaves that move with each spray, keeping the surrounding bark fixed.
type Spray = {
  joint: [number, number]
  buds: [number, number, number][]
  flex: number
}
const sprays: Spray[] = [
  {
    joint: [4, 73],
    buds: [
      [46, 102, 21],
      [63, 121, 23],
      [84, 146, 23],
      [106, 134, 21],
      [110, 160, 13],
    ],
    flex: 0.46,
  },
  {
    joint: [-12, 98],
    buds: [
      [20, 126, 22],
      [13, 157, 23],
      [8, 198, 19],
      [29, 206, 15],
      [38, 173, 12],
    ],
    flex: 0.42,
  },
  {
    joint: [45, 149],
    buds: [
      [81, 183, 12],
      [98, 199, 20],
      [130, 188, 20],
      [110, 213, 14],
    ],
    flex: 0.48,
  },
  {
    joint: [94, 194],
    buds: [
      [128, 221, 13],
      [141, 224, 22],
      [162, 237, 15],
      [181, 239, 17],
      [175, 253, 14],
      [145, 255, 13],
    ],
    flex: 0.58,
  },
  {
    joint: [1168, 71],
    buds: [
      [1142, 104, 22],
      [1115, 122, 23],
      [1090, 138, 15],
    ],
    flex: -0.57,
  },
  {
    joint: [1168, 108],
    buds: [
      [1131, 149, 24],
      [1113, 171, 15],
      [1099, 160, 13],
      [1150, 132, 15],
    ],
    flex: -0.73,
  },
  {
    joint: [930, 115],
    buds: [
      [888, 143, 13],
      [864, 153, 17],
      [851, 167, 17],
      [831, 189, 15],
      [856, 187, 12],
    ],
    flex: -0.43,
  },
  {
    joint: [288, 141],
    buds: [
      [316, 121, 12],
      [328, 109, 14],
      [342, 100, 12],
    ],
    flex: 0.63,
  },
]

export function frameFlowers(layer: HTMLElement, source: HTMLCanvasElement, winter: boolean) {
  const sx = source.width / 1152,
    sy = source.height / 720
  layer.replaceChildren()
  function sprite(x: number, y: number, w: number, h: number) {
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(w * sx)
    canvas.height = Math.round(h * sy)
    const ctx = canvas.getContext('2d')!
    ctx.scale(canvas.width / w, canvas.height / h)
    ctx.drawImage(source, -x, -y, 1152, 720)
    layer.append(canvas)
    return { canvas, ctx }
  }
  sprays.forEach(({ joint: [jx, jy], buds, flex }, idx) => {
    const x = Math.min(...buds.map(([a, , r]) => a - r)),
      y = Math.min(...buds.map(([, b, r]) => b - r))
    const w = Math.max(...buds.map(([a, , r]) => a + r)) - x,
      h = Math.max(...buds.map(([, b, r]) => b + r)) - y
    const { canvas, ctx } = sprite(x, y, w, h)
    const mask = document.createElement('canvas')
    mask.width = canvas.width
    mask.height = canvas.height
    const paint = mask.getContext('2d')!
    paint.scale(canvas.width / w, canvas.height / h)
    for (const [a, b, r] of buds) {
      const g = paint.createRadialGradient(a - x, b - y, r * 0.69, a - x, b - y, r)
      g.addColorStop(0, 'black')
      g.addColorStop(1, 'transparent')
      paint.fillStyle = g
      paint.fillRect(a - x - r, b - y - r, r * 2, r * 2)
    }
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mask, 0, 0, w, h)
    Object.assign(canvas.style, {
      left: x / 11.52 + '%',
      top: y / 7.2 + '%',
      width: w / 11.52 + '%',
      height: h / 7.2 + '%',
      transformOrigin: ((jx - x) / w) * 100 + '% ' + ((jy - y) / h) * 100 + '%',
    })
    canvas.style.setProperty('--flex', String(flex * (winter ? 0.59 : 1)))
    canvas.style.setProperty('--offset', -(4.1 - jx * 0.002 - idx * 0.083) + 's')
    canvas.style.setProperty('--pace', String(1 + (idx % 3) * 0.035))
  })
  // In portrait the framing trunks are outside the viewport. Carry their
  // flowering tips inwards so they still hang from the edges of the scene.
  for (const side of ['left', 'right']) {
    const { canvas, ctx } = sprite(100, 203, 99, 73)
    canvas.className = 'overhang ' + side
    ctx.globalCompositeOperation = 'destination-in'
    ctx.fill(
      new Path2D(
        'M0 0 L20 11 Q24 4 32 6 L35 11 Q47 3 48 12 Q56 8 71 19 L51 20 L68 31 Q79 29 87 25 L86 33 Q100 45 85 45 Q97 49 95 64 Q88 52 83 53 L83 62 L78 51 L69 48 Q82 55 68 70 L63 48 L49 44 Q58 51 41 72 L38 49 Q30 51 24 45 L0 26Z',
      ),
    )
    canvas.style.setProperty('--flex', winter ? '.45' : '.78')
  }
}
