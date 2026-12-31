import { cameraOffset, duration, tourShot, type Framing } from './framing'
import { mix, smooth } from './pose'

export function camera(world: HTMLElement, slider: HTMLInputElement, finish: () => void) {
  let x = 0,
    y = 0,
    zoom = 1
  let aimX = 0,
    aimY = 0,
    panX = 0,
    panY = 0
  let elapsed = 0,
    intro = true,
    touring = false,
    held = false,
    time = 0
  let startX = 0,
    startTime = 0
  let previousTime = 0
  const view = world.parentElement!
  function point(e: PointerEvent) {
    if (touring && held) {
      seek(startTime + ((startX - e.clientX) * duration) / view.clientWidth)
    } else {
      aimX = e.clientX / window.innerWidth - 0.5
      aimY = e.clientY / window.innerHeight - 0.5
    }
  }
  function center() {
    aimX = 0
    aimY = 0
  }
  function seek(value: number) {
    time = Math.max(0, Math.min(duration, value))
    slider.value = String(time)
  }
  function wheel(e: WheelEvent) {
    if (!touring || e.ctrlKey) return
    e.preventDefault()
    seek(time + Math.sign(e.deltaY) * Math.min(0.6, Math.abs(e.deltaY) * 0.005))
  }
  function down(e: PointerEvent) {
    if (!touring) return
    startX = e.clientX
    startTime = time
    held = true
    view.setPointerCapture(e.pointerId)
  }
  function release() {
    held = false
  }
  function grab() {
    held = true
  }
  function scrub() {
    seek(slider.valueAsNumber)
  }
  slider.max = String(duration)
  slider.addEventListener('input', scrub)
  slider.addEventListener('pointerdown', grab)
  view.addEventListener('pointerdown', down)
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  view.addEventListener('pointermove', point)
  view.addEventListener('pointerleave', center)
  view.addEventListener('wheel', wheel, { passive: false })
  return {
    step(
      f: Framing,
      dt: number,
      motion: boolean,
      play: boolean,
      focus: boolean,
      windowSeat: number,
      garden: number,
      album: number,
    ) {
      if (play !== touring) {
        touring = play
        held = false
        intro = false
        seek(0)
      }
      if (!motion) {
        intro = false
        x = y = 0
        zoom = 1
        world.style.transform = ''
        return false
      }
      elapsed += dt
      const last = previousTime
      if (touring && !held) {
        seek(time + dt)
        if (time >= duration) finish()
      }
      previousTime = time
      const ease = 1 - Math.exp(-dt * 4)
      panX = mix(panX, aimX, ease)
      panY = mix(panY, aimY, ease)
      if (garden || windowSeat || album >= 0) intro = false
      const opening = intro ? 1 - smooth((elapsed - 0.25) / 3.6) : 0
      const pulse = (1 + Math.sin(elapsed * 0.48)) * 0.5
      const shot = touring
        ? tourShot(time, f.portrait)
        : {
            x:
              0.5 -
              0.08 * (focus ? 1 : 0) +
              0.24 * opening +
              panX * 0.042 +
              0.008 * Math.sin(elapsed * 0.66),
            y:
              0.5 +
              panY * 0.029 +
              0.006 * Math.cos(elapsed * 0.52) +
              0.046 * (focus ? 1 : -opening),
            zoom: 1.001 + 0.006 * pulse + (focus ? 0.24 : 0) + opening * (f.portrait ? 0.45 : 0.27),
          }
      if (!touring && album >= 0) {
        const follow = smooth((album - 0.3) / 2.4) * (1 - smooth((album - 5.1) / 3.5))
        const close = smooth((album - 7.5) / 2.4)
        shot.x = mix(0.42, 0.55, follow)
        shot.y = f.portrait ? 0.565 : 0.54 + close * 0.06
        shot.zoom =
          1 +
          smooth(album / 1.6) *
            (f.portrait
              ? 0.18 + follow * 0.22 + close * 0.35
              : 0.06 + follow * 0.085 + close * 0.23)
      } else if (!touring && (windowSeat || garden)) {
        const blend = windowSeat || garden
        shot.x = mix(0.5, garden ? 0.85 : 0.15, blend)
        shot.y = mix(0.5, garden ? (f.portrait ? 0.474 : 0.43) : f.portrait ? 0.55 : 0.664, blend)
        shot.zoom = mix(
          1,
          garden
            ? Math.min(
                f.portrait ? 2.84 : 1.42,
                (f.height + f.top * 2) / f.scale / (f.portrait ? 535 : 680),
              )
            : f.portrait
              ? Math.min(2.75, (f.height + f.top * 2) / f.scale / 465)
              : 1.65,
          blend,
        )
      } else if (!touring) {
        // Keep the heart clear of the controls even on short, wide phones
        // and tablets where the portrait artwork is cropped vertically.
        const height = f.height + 2 * f.top
        const heart = f.portrait ? 0.363 : 0.268
        const clearance = Math.min(height / 3, f.portrait && f.width < 540 ? 157 : 94)
        shot.y = Math.min(shot.y, heart + (height / 2 - clearance) / (f.height * shot.zoom))
      }
      const offset = cameraOffset(f, shot)
      const blend = elapsed === dt || opening > 0 ? 1 : 1 - Math.exp(-dt * (touring ? 12 : 4))
      x = mix(x, offset.x, blend)
      y = mix(y, offset.y, blend)
      zoom = mix(zoom, shot.zoom, blend)
      world.style.transform =
        'translate3d(' +
        x.toFixed(2) +
        'px,' +
        y.toFixed(2) +
        'px,0) scale(' +
        zoom.toFixed(5) +
        ')'
      return touring && last < 11.55 && time >= 11.55
    },
    dispose() {
      view.removeEventListener('pointerdown', down)
      view.removeEventListener('pointermove', point)
      view.removeEventListener('pointerleave', center)
      view.removeEventListener('wheel', wheel)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      slider.removeEventListener('input', scrub)
      slider.removeEventListener('pointerdown', grab)
    },
  }
}
