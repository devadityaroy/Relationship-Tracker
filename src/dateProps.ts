import { seated, type Shot } from './journeys'
import { smooth } from './pose'

export function setting(c: CanvasRenderingContext2D, shot: Shot, t: number, foreground: boolean) {
  const rect = (x: number, y: number, w: number, h: number, r: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  const oval = (x: number, y: number, w: number, h: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, Math.PI * 2)
    c.fill()
  }
  const glow = (x: number, y: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, 96)
    g.addColorStop(0, '#ffdf78bd')
    g.addColorStop(1, '#ffb34000')
    c.fillStyle = g
    c.fillRect(x - 96, y - 96, 192, 192)
  }
  if (!foreground) {
    if (!seated(shot)) {
      oval(384, 704, 178, 16, '#38181448')
    }
    if (seated(shot)) {
      oval(384, 697, 230, 19, '#4b1e2140')
      for (const x of [188, 551]) rect(x, 588, 29, 110, 7, '#784232')
      rect(161, 594, 446, 40, 11, '#8e4634')
      rect(157, 575, 454, 38, 15, '#e69f59')
      rect(164, 571, 440, 22, 11, '#ffca85')
    }
    return
  }
  if (shot === 'Toast' || shot === 'Candle wishes' || shot === 'Café break') {
    oval(384, 703, 268, 25, '#38141555')
    const silk = c.createLinearGradient(115, 0, 653, 0)
    for (let i = 0; i <= 72; i++) {
      const l =
        29 + 10 * Math.sin((Math.PI * i) / 72) + 5 * Math.cos(i * 0.81) + 2 * Math.sin(i * 2)
      silk.addColorStop(i / 72, 'hsl(354 41% ' + l + '%)')
    }
    c.fillStyle = silk
    c.beginPath()
    c.moveTo(115, 521)
    c.lineTo(110, 655)
    c.bezierCurveTo(114, 731, 650, 731, 658, 655)
    c.lineTo(653, 521)
    c.fill()
    oval(384, 526, 269, 54, '#b77b45')
    oval(384, 521, 269, 54, '#f9e0bd')
    oval(384, 521, 251, 48, '#d7a677')
    oval(384, 521, 248, 46, '#ffe7c7')
    for (let i = 0; i < 25; i++) {
      const a = (i * Math.PI) / 24
      oval(384 + 271 * Math.cos(a), 639 + 54 * Math.sin(a), 2.3, 2.3, '#f5be7c')
    }
    for (const x of [240, 528]) {
      oval(x, 532, 71, 19, '#e7aa85')
      oval(x, 527, 71, 18, '#fffdf0')
      oval(x, 524, 47, 12, '#ffb552')
      for (let i = -1; i <= 1; i++)
        oval(x + 23 * i, 520 + 3 * Math.sin(i), 10, 8, i ? '#cc3828' : '#70a341')
    }
    oval(384, 533, 31, 8, '#a65f31')
    rect(373, 443, 22, 90, 6, '#fff6dd')
    // The flame goes out as they finish their wish.
    const flame = shot === 'Candle wishes' ? 1 - smooth((t - 2.46) / 0.52) : 1
    c.save()
    c.globalAlpha = flame
    glow(384, 436)
    oval(384 + Math.sin(t * 10) * 2, 432, 8, 15 + Math.sin(t * 12) * 3, '#ff9419')
    oval(384, 436, 4, 10, '#ffffdf')
    c.restore()
  }
  if (shot === 'Popcorn') {
    rect(324, 477, 120, 110, 14, '#ec584c')
    for (let i = 0; i < 4; i++) rect(335 + 26 * i, 480, 11, 104, 5, '#fff7df')
    for (let i = 0; i < 20; i++)
      oval(
        335 + (i % 5) * 24,
        476 - Math.floor(i / 5) * 10 + 7 * Math.sin(i),
        15,
        13,
        i % 2 ? '#fff5bc' : '#ffce67',
      )
  }
  if (shot === 'Mix it up') {
    for (const x of [148, 586]) {
      oval(x + 17, 707, 44, 8, '#39282059')
      rect(x, 521, 34, 188, 7, '#804121')
      rect(x + 3, 535, 9, 169, 4, '#bf7942')
    }
    rect(123, 497, 522, 56, 15, '#9f5f3b')
    rect(117, 488, 534, 34, 12, '#efb56f')
    for (const x of [313, 455]) {
      oval(x, 473, 61, 36, '#57acb5')
      oval(x, 456, 63, 14, '#aededd')
      oval(x, 455, 53, 10, '#ffe19d')
    }
  }
  if (shot === 'Light it' || shot === 'Let go') {
    const y = shot === 'Light it' ? 404 : 301 - smooth((t - 0.95) / 2.65) * 280
    c.save()
    c.translate(384, y)
    c.scale(0.58, 0.8)
    c.translate(-384, -y)
    rect(342, y - 90, 84, 95, 22, '#f96b27')
    rect(353, y - 86, 62, 88, 19, '#ffbd42')
    oval(384, y, 35, 7, '#ffed96')
    glow(384, y - 37)
    c.restore()
  }
}
