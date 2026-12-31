import { smooth } from './pose'
import { pulse } from './routine'

type Context = CanvasRenderingContext2D

function panel(
  c: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}

export function invitation(c: Context, t: number) {
  const open = pulse(t, 0.2, 1.03, 1.99, 2.5)
  if (!open) return
  c.save()
  c.translate(384, 527 - 60 * open)
  c.rotate(-0.09)
  c.scale(open, open)
  c.shadowColor = '#37140c66'
  c.shadowBlur = 7
  panel(c, -43, -27, 86, 56, 5, '#e5ae75')
  c.shadowBlur = 0
  panel(c, -42, -26, 84, 54, 4, '#ffe8c6')
  c.fillStyle = '#edb98f'
  c.beginPath()
  c.moveTo(-42, -25)
  c.lineTo(0, 9)
  c.lineTo(42, -25)
  c.fill()
  c.fillStyle = '#a82d41'
  c.font = '24px serif'
  c.textAlign = 'center'
  c.fillText('♥', 0, 10)
  c.restore()
}

// Front tracking shot. The dashboard shares wheel coordinates with the
// driver's wrists. As the car brakes, the camera dollies back to the gate.
export const steering = (t: number) => 0.16 * Math.sin(t * 1.65) * (1 - smooth((t - 5) / 2))
const tau = Math.PI * 2
function oval(
  c: Context,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string | CanvasGradient,
) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, w, h, 0, 0, tau)
  c.fill()
}
function gleam(c: Context, x: number, y: number, r: number) {
  const halo = c.createRadialGradient(x, y, 0, x, y, r)
  halo.addColorStop(0, '#fff8d3')
  halo.addColorStop(0.18, '#ffdb7caa')
  halo.addColorStop(1, '#ffb14c00')
  oval(c, x, y, r, r, halo)
}
function fade(c: Context, top: number, end: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, top, 0, end)
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color))
  return g
}
function path(c: Context, d: string, fill: string | CanvasGradient) {
  c.fillStyle = fill
  c.fill(new Path2D(d))
}
function coast(c: Context, t: number, night: boolean) {
  const sky = night ? ['#1e2045', '#59446a', '#d98983'] : ['#82668f', '#ffa785', '#ffdf9b']
  panel(c, 0, 0, 768, 768, 0, fade(c, 0, 340, ...sky))
  const sun = 175 + 18 * Math.sin(t * 0.65)
  gleam(c, sun, 147, 149)
  oval(c, sun, 147, 36, 36, '#fff3ce')
  for (let i = 0; i < 45; i++) {
    const x = (i * 137 + 17 * t) % 768
    oval(c, x, 26 + ((i * 67) % 211), 1.5, 1.5, '#fff4bcad')
  }
  panel(c, 0, 320, 768, 448, 0, fade(c, 320, 580, '#ffcb8f', '#78618a', '#3a3756'))
  path(c, 'M0 317 Q128 216 251 278T476 254T768 232V320Z', '#985f78')
  path(c, 'M0 300 Q129 241 214 311L0 334ZM768 264Q625 273 551 326L768 341Z', '#5a475f')
  for (let i = 0; i < 36; i++)
    panel(c, sun + Math.sin(i * 18 + t) * 46, 327 + 5 * i, 24 + 23 * Math.sin(i), 2, 1, '#ffd98e88')
  path(c, 'M367 328H401L1182 768H-414Z', fade(c, 327, 768, '#a46c78', '#3f364b', '#291e30'))
  for (const s of [-1, 1]) {
    c.save()
    c.translate(384, 328)
    c.scale(s, 1)
    path(c, 'M14 0L800 451H756L14 3Z', '#fcd39a')
    // Lamp spacing and size both fall off with distance behind the car.
    for (let i = 9; i >= 0; i--) {
      const d = (i + t * 1.92) % 10
      const z = 1 / (0.43 + d * 0.74)
      c.save()
      c.translate(18 + 435 * z, 195 * z)
      c.scale(z, z)
      panel(c, -5, -404, 10, 404, 4, '#342037')
      panel(c, -94, -410, 100, 9, 5, '#342037')
      panel(c, -99, -410, 46, 16, 7, '#643540')
      oval(c, -76, -393, 20, 8, '#ffe69b')
      gleam(c, -76, -391, 91)
      panel(c, -9, -129, 18, 129, 4, '#4a3144')
      panel(c, -12, -122, 24, 6, 3, '#efbf86')
      c.restore()
    }
    c.restore()
  }
}
function autoBody(c: Context, t: number, passengers: CanvasImageSource) {
  const enamel = fade(c, 469, 697, '#ff9882', '#dd3e3d', '#a51d35', '#581b30')
  const chrome = fade(c, 641, 686, '#633446', '#fff6c1', '#f2c487', '#663544')
  oval(c, 384, 708, 356, 42, '#23162488')
  for (const x of [100, 668]) {
    panel(c, x - 37, 577, 74, 141, 20, '#241a2a')
    panel(c, x - 32, 700, 64, 5, 2, '#3d2a32')
  }
  const bounce = Math.sin(t * 6) * 2 + Math.sin(t * 11) * 1.5
  c.save()
  c.translate(0, bounce)
  panel(c, 88, 357, 592, 195, 62, '#832139')
  for (const x of [259, 509]) {
    panel(c, x - 112, 255, 224, 282, 69, '#73343a')
    panel(c, x - 104, 262, 208, 279, 55, fade(c, 262, 516, '#f6bd87', '#aa573f', '#753733'))
    for (let i = -3; i <= 3; i++) panel(c, x + i * 22, 280, 3, 230, 1, '#5a273782')
  }
  // Keep the footwell and the passengers' floor shadows below the dashboard.
  c.drawImage(passengers, 0, 0, 768, 500, 0, 0, 768, 500)
  c.save()
  c.translate(509, 446)
  c.rotate(steering(t))
  c.strokeStyle = '#362033'
  c.lineWidth = 13
  c.beginPath()
  c.arc(0, 0, 79, 0, tau)
  c.stroke()
  for (let i = 0; i < 3; i++) {
    panel(c, 0, -5, 79, 10, 5, '#633742')
    panel(c, 0, -3, 68, 4, 2, '#edba80')
    c.rotate(tau / 3)
  }
  oval(c, 0, 0, 22, 22, '#f8ce95')
  oval(c, 0, 0, 17, 17, '#8f2942')
  c.restore()
  const glass = 'M81 513L118 141Q122 98 167 93Q384 68 601 93Q646 98 650 141L687 513Z'
  path(c, glass, '#ffefcf0c')
  c.lineJoin = 'round'
  for (const [w, color] of [
    [21, '#582537'],
    [14, '#d7463c'],
    [5, '#ffb87d'],
  ] as const) {
    c.lineWidth = w
    c.strokeStyle = color
    c.stroke(new Path2D(glass))
  }
  c.save()
  c.clip(new Path2D(glass))
  const x = 132 + 29 * Math.sin(t * 2.2)
  c.transform(1, 0, -0.34, 1, x, 0)
  for (const x of [82, 134, 594]) panel(c, x, 0, x === 134 ? 12 : 42, 510, 0, '#fff6d51c')
  c.restore()
  panel(c, 378, 82, 12, 41, 4, '#62373d')
  panel(c, 331, 108, 106, 31, 12, '#3c2430')
  panel(c, 337, 112, 94, 6, 4, '#926552')
  c.save()
  c.translate(384, 138)
  c.rotate(0.17 * Math.sin(t * 4.1))
  panel(c, -1, 0, 2, 47, 1, '#ffeaa8')
  path(c, 'M0 61Q-23 44 -10 39Q-5 37 0 43Q8 33 14 42Q18 48 0 61', '#f56059')
  c.restore()
  for (const x of [48, 720]) {
    panel(c, x - 8, 427, 16, 90, 6, '#692e39')
    oval(c, x, 427, 43, 26, '#7c1c2a')
    oval(c, x, 422, 41, 24, '#dc473c')
    oval(c, x, 411, 28, 5, '#ffad7c')
  }
  panel(c, 19, 481, 730, 197, 68, enamel)
  path(
    c,
    'M112 497Q384 474 656 497L577 553Q384 537 191 553Z',
    fade(c, 481, 554, '#cb333d', '#ff8761'),
  )
  panel(c, 191, 560, 386, 96, 39, '#f1b481')
  panel(c, 198, 567, 372, 86, 34, '#321a30')
  for (let i = 0; i < 5; i++) panel(c, 214, 574 + 15 * i, 340, 6, 3, '#9b6561')
  panel(c, 25, 644, 718, 44, 21, chrome)
  panel(c, 298, 627, 172, 59, 10, '#663242')
  panel(c, 302, 631, 164, 51, 7, '#fff0c5')
  c.textAlign = 'center'
  c.font = 'bold 26px Georgia'
  c.fillStyle = '#713244'
  c.fillText('YOU ♥ ME', 384, 665)
  for (const x of [107, 661]) {
    oval(c, x, 577, 63, 63, '#762033')
    oval(c, x, 577, 57, 57, '#e6b780')
    oval(c, x, 577, 49, 49, '#fff4c3')
    gleam(c, x, 577, 125)
  }
  c.restore()
}
// Pull up outside the venue. The building lights come on behind them.
export function drive(
  c: Context,
  t: number,
  night: boolean,
  title: string,
  view: () => void,
  passengers: CanvasImageSource,
) {
  const park = smooth((t - 4.92) / 2.81)
  const distance =
    Math.min(t, 5.3) + 1.45 * (1 - (1 - Math.min(1, Math.max(0, (t - 5.3) / 2.9))) ** 2)
  coast(c, distance, night)
  if (park > 0) {
    c.save()
    c.globalAlpha = park
    view()
    panel(c, 0, 0, 768, 768, 0, fade(c, 438, 768, '#31182700', '#382135dc'))
    const y = 103 - (1 - park) * 140
    panel(c, 106, y - 48, 556, 96, 46, '#f9ca83')
    panel(c, 111, y - 43, 546, 86, 43, '#542536')
    c.fillStyle = '#ffe1ab'
    c.font = 'italic 42px Georgia'
    c.textAlign = 'center'
    c.fillText(title, 384, y + 13, 466)
    for (let i = 0; i < 17; i++) {
      const x = 24 + i * 45,
        h = y + 72 + 52 * Math.sin((i * Math.PI) / 16)
      panel(c, x - 1, 0, 2, h, 1, '#341926b0')
      gleam(c, x, h, 24 + 5 * Math.cos(t * 5 + i))
      oval(c, x, h, 5, 7, '#fff9da')
    }
    c.restore()
  }
  c.save()
  c.translate(384 - 79 * park, 727)
  const scale = 0.96 - 0.38 * park
  c.scale(scale, scale)
  c.translate(-384, -727)
  autoBody(c, distance, passengers)
  c.restore()
  if (park > 0.55) fireworks(c, t - 6.4)
}
function fireworks(c: Context, t: number) {
  c.save()
  c.globalCompositeOperation = 'screen'
  for (const [x, y, start] of [
    [132, 255, 0],
    [613, 304, 0.34],
    [427, 197, 0.83],
  ]) {
    const u = (t - start) / 1.64
    if (u < 0 || u > 1) continue
    c.globalAlpha = 1 - u * u
    for (let i = 0; i < 36; i++) {
      const angle = (i * tau) / 36
      const radius = (1 - (1 - u) ** 3) * (i % 2 ? 104 : 70)
      const px = x + Math.cos(angle) * radius,
        py = y + Math.sin(angle) * radius + 72 * u * u
      oval(c, px, py, 3, 3, i % 2 ? '#ffe28b' : '#ff807e')
      if (i % 3 === 0) gleam(c, px, py, 14)
    }
  }
  c.restore()
}
export function celebration(c: Context, t: number) {
  c.save()
  for (let i = 0; i < 60; i++) {
    const age = t - (i % 15) * 0.09
    if (age < 0 || age > 3.5) continue
    const side = i % 2 ? 1 : -1
    const x = 384 + side * (407 - age * (125 + ((i * 23) % 147)))
    const y = 680 - age * (540 + ((i * 113) % 240)) + 173 * age * age
    c.save()
    c.translate(x, y)
    c.rotate(age * 3 + i)
    c.scale(0.36 + Math.abs(Math.cos(i + age * 4)), 1)
    panel(c, -4, -8, 8, 16, 4, ['#ffd583', '#fc8a86', '#fff6db', '#df5269', '#8fb69e'][i % 5])
    c.restore()
  }
  c.restore()
}

export function album(c: Context, photos: HTMLCanvasElement[], t: number) {
  c.save()
  c.fillStyle = '#30172699'
  c.fillRect(0, 0, 768, 768)
  photos.forEach((photo, i) => {
    const u = smooth((t - 0.32 * i) / 0.86)
    c.save()
    c.translate(384 + 202 * (i - 1), 355 + Math.abs(i - 1) * 52 + 688 * (1 - u))
    c.rotate((i - 1) * 0.14)
    c.shadowColor = '#19081b88'
    c.shadowBlur = 24
    panel(c, -132, -132, 264, 299, 3, '#fff9e9')
    c.shadowBlur = 0
    c.drawImage(photo, -122, -122, 244, 244)
    c.restore()
  })
  celebration(c, t)
  c.restore()
}
