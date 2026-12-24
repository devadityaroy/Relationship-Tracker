import { prepareBoughs } from './blossomMotion'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { FULL } from './cycle'
import {
  base,
  canopyMask,
  maskWidth,
  maskHeight,
  treeWidth,
  sections,
  remainingBlooms,
} from './branches'

export function Dogwood({
  count,
  open,
  still = false,
  motion = true,
}: {
  count: number
  open?: (i: number) => void
  still?: boolean
  motion?: boolean
}) {
  const stage = Math.min(FULL, count)
  const ref = useRef<HTMLCanvasElement>(null)
  const [transition, setTransition] = useState({ from: stage, to: stage })
  if (transition.to !== stage) setTransition({ from: transition.to, to: stage })
  const { from } = transition
  const boughs = useRef<HTMLSpanElement>(null)
  const live = motion && !still

  const fall = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!live) return
    const img = new Image()
    const host = boughs.current!
    img.onload = () => {
      prepareBoughs(host, img)
      host.classList.add('ready')
    }
    img.src = '/dogwood.webp'
    return () => {
      img.onload = null
      host.classList.remove('ready')
    }
  }, [live])
  useEffect(() => {
    if (live) {
      const host = fall.current!
      for (let i = from; i < stage; i++) {
        const [x, y] = sections[i]
        for (let j = 0; j < 16; j++) {
          const petal = document.createElement('i')
          petal.style.left = x + Math.sin(3 * j) * 7 + '%'
          petal.style.top = y + Math.cos(j * 1.68) * 8 + '%'
          petal.style.setProperty('--drift', Math.round(60 * Math.sin(i + j) + 18) + 'px')
          petal.style.animationDelay = (i - from) * 0.15 + j * 0.05 + 's'
          petal.style.animationDuration = 1.4 + (j % 5) * 0.26 + 's'
          petal.onanimationend = () => petal.remove()
          host.append(petal)
        }
      }
      return () => host.replaceChildren()
    }
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    if (stage === FULL) return
    const img = new Image()
    img.onload = () => {
      const mask = document.createElement('canvas')
      mask.width = maskWidth
      mask.height = maskHeight
      const cut = mask.getContext('2d')!
      const pixels = cut.createImageData(maskWidth, maskHeight)
      canopyMask(stage).forEach((a, i) => (pixels.data[i * 4 + 3] = a))
      cut.putImageData(pixels, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      ctx.globalCompositeOperation = 'destination-in'
      ctx.drawImage(mask, 0, 0, canvas.width, canvas.height)
    }
    img.src = '/dogwood.webp'
    return () => {
      img.onload = null
    }
  }, [stage, from, live])
  return (
    <span
      className="dogwood"
      style={{
        width: treeWidth + '%',
        height: (treeWidth * 1.6) / 1.5 + '%',
        bottom: 100 - base + '%',
      }}
      role={still ? undefined : 'group'}
      aria-label={
        still
          ? undefined
          : stage === 0
            ? 'White dogwood in full bloom'
            : stage === FULL
              ? 'Bare dogwood'
              : remainingBlooms(stage) + ' flowering branches'
      }
    >
      <span className="tree-shadow" />
      <img className="wood" alt="" src="/sapling.webp" draggable={false} />
      <span className="boughs" ref={boughs} aria-hidden>
        {live &&
          sections.map((_, i) => (
            <canvas
              key={i}
              className={'bough' + (i < stage ? ' shed' : '')}
              style={
                {
                  '--drop-delay': Math.max(0, stage > from ? i - from : from - 1 - i) * 0.15 + 's',
                } as CSSProperties
              }
            />
          ))}
      </span>
      {!live && (
        <canvas
          ref={ref}
          className="crown"
          width={still ? 540 : 1080}
          height={still ? 360 : 720}
          aria-hidden
        />
      )}
      <span className="fall" ref={fall} aria-hidden />
      {open &&
        sections
          .slice(0, stage)
          .map(([x, y], i) => (
            <button
              key={i}
              aria-label={'Open log ' + (i + 1)}
              className="bloom-target"
              style={{ left: x + '%', top: y + '%' }}
              onClick={() => open(i)}
            />
          ))}
    </span>
  )
}

export function StillTree({ count }: { count: number }) {
  return (
    <span
      className="still-photo"
      role="img"
      aria-label={'Tree with ' + remainingBlooms(count) + ' flowering branches'}
    >
      <Dogwood count={count} still />
      <span className="still-pair" />
    </span>
  )
}
