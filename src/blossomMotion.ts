import { canopyMask, maskWidth, maskHeight } from './branches'

// Keep a separate mask per flowering branch for the staggered shedding
// transition. The whole crown shares one subtle wind movement.
export function prepareBoughs(host: HTMLElement, img: HTMLImageElement) {
  const sprites = host.querySelectorAll<HTMLCanvasElement>('.bough')
  const mask = document.createElement('canvas')
  const cut = mask.getContext('2d')!
  let before = canopyMask(0)
  sprites.forEach((el, id) => {
    const after = canopyMask(id + 1)
    let x0 = maskWidth,
      y0 = maskHeight,
      x1 = 0,
      y1 = 0
    for (let k = 0; k < before.length; k++) {
      if (before[k] === after[k]) continue
      const x = k % maskWidth,
        y = Math.floor(k / maskWidth)
      x0 = Math.min(x, x0)
      x1 = Math.max(x, x1)
      y0 = Math.min(y, y0)
      y1 = Math.max(y, y1)
    }
    const w = (mask.width = x1 - x0 + 1),
      h = (mask.height = y1 - y0 + 1)
    el.style.left = (x0 / maskWidth) * 100 + '%'
    el.style.top = (y0 / maskHeight) * 100 + '%'
    el.style.width = (w / maskWidth) * 100 + '%'
    el.style.height = (h / maskHeight) * 100 + '%'
    const alpha = cut.createImageData(w, h)
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const k = (y + y0) * maskWidth + x + x0
        alpha.data[(y * w + x) * 4 + 3] = before[k] - after[k]
      }
    cut.putImageData(alpha, 0, 0)
    const canvas = el
    canvas.width = w * 3
    canvas.height = h * 3
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(
      img,
      (x0 * img.width) / maskWidth,
      (y0 * img.height) / maskHeight,
      (w * img.width) / maskWidth,
      (h * img.height) / maskHeight,
      0,
      0,
      canvas.width,
      canvas.height,
    )
    ctx.globalCompositeOperation = 'destination-in'
    ctx.drawImage(mask, 0, 0, canvas.width, canvas.height)
    before = after
  })
}
