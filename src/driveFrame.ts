export const driveArt = '/home/sunset-drive.webp'

// The date scene sees a 768px square of the room starting at (315, 96).
// Use the same mat, camera drift and reflected light as the room frame.
export function photograph(
  c: CanvasRenderingContext2D,
  photo: HTMLImageElement,
  t: number,
  night: boolean,
) {
  const wood = c.createLinearGradient(243, 115, 535, 351)
  wood.addColorStop(0, '#7b4220')
  wood.addColorStop(0.31, '#b56c36')
  wood.addColorStop(0.65, '#562d18')
  wood.addColorStop(1, '#985834')
  c.save()
  c.translate(243, 115)
  c.shadowColor = '#391c1270'
  c.shadowBlur = 8
  c.shadowOffsetY = 4
  c.fillStyle = wood
  c.fillRect(-1, -1, 294, 238)
  c.shadowBlur = c.shadowOffsetY = 0
  c.fillStyle = '#f4d8ad'
  c.fillRect(8, 8, 276, 220)
  c.fillStyle = '#a65b42'
  c.font = '13px Georgia'
  c.textAlign = 'center'
  c.fillText('♥', 146, 216)
  const w = 258,
    h = 172
  c.save()
  c.translate(17, 17)
  c.beginPath()
  c.rect(0, 0, w, h)
  c.clip()
  const drift = 0.5 - 0.5 * Math.cos((Math.PI * t) / 13)
  const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight) * (1.035 + 0.1 * drift)
  const width = photo.naturalWidth * scale,
    height = photo.naturalHeight * scale
  c.drawImage(photo, (w - width) * 0.32 - 6 * drift, (h - height) * 0.45 + 3 * drift, width, height)
  const x = -140 + 64 * t
  const glint = c.createLinearGradient(x, 0, x + 130, 64)
  glint.addColorStop(0, '#ffe7bd00')
  glint.addColorStop(0.48, '#ffe7bd30')
  glint.addColorStop(0.67, '#ffe7bd08')
  glint.addColorStop(0.74, '#ffe7bd29')
  glint.addColorStop(1, '#ffe7bd00')
  c.fillStyle = glint
  c.fillRect(0, 0, w, h)
  c.restore()
  if (night) {
    c.fillStyle = '#190f1469'
    c.fillRect(-1, -1, 294, 238)
  }
  c.restore()
}
