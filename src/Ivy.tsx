import { memo } from 'react'

// Stems share the shelf coordinates. Each leaf grows out of a node on
// its stem, with a sunlit face, folded underside and pale midrib.
function runner(
  x: number,
  y: number,
  dx: number,
  dy: number,
  count: number,
  droop: number,
  seed: number,
) {
  const nodes = Array.from({ length: count + 1 }, (_, i) => {
    const t = i / count
    const bend = Math.sin(t * Math.PI)
    return [
      x + dx * t + (Math.sin(11 * t + seed) * 12 + Math.cos(t * 21) * 4) * bend,
      y + dy * t + (droop + Math.sin(t * 14 + seed) * 5) * bend,
    ]
  })
  return (
    <g key={seed}>
      <polyline points={nodes.join(' ')} fill="none" stroke="#554823" strokeWidth="2.8" />
      <polyline points={nodes.join(' ')} fill="none" stroke="#8a903e" strokeWidth="1" />
      {nodes.map(([a, b], i) => {
        const side = i % 2 ? 1 : -1
        const r = Math.sin(i * 17 + seed * 29)
        const size = (0.92 + r * 0.24) * (1 - 0.56 * (i / count) ** 3)
        const rotation = (dx > 100 ? 17 : 46) * side + 32 * r
        return (
          <use
            key={i}
            href={'#ivy' + ((i + seed) % 4)}
            transform={`translate(${a} ${b}) rotate(${rotation}) scale(${side * size * (0.85 + 0.22 * r)} ${size})`}
          />
        )
      })}
    </g>
  )
}

export const Ivy = memo(function Ivy() {
  return (
    <svg viewBox="0 0 550 690" className="ivy" aria-hidden preserveAspectRatio="none">
      <defs>
        {['#738936', '#adc150', '#568340', '#829639'].map((color, i) => (
          <linearGradient id={'leaf' + i} key={i} x2="80%" y2="85%">
            <stop stopColor={color} />
            <stop offset=".45" stopColor={['#405722', '#698330', '#31571e', '#435f2b'][i]} />
            <stop offset="1" stopColor="#263616" />
          </linearGradient>
        ))}
        {[0, 1, 2, 3].map((i) => (
          <g id={'ivy' + i} key={i}>
            <path d="M0 0Q-3 7 0 14" fill="none" stroke="#49551f" strokeWidth="1.7" />
            <path
              d="M0 14C-14 -1 -23 20 -10 32Q0 40 2 49C6 38 20 30 17 16C15 8 7 6 0 14"
              fill={'url(#leaf' + i + ')'}
              stroke="#344016"
              strokeWidth=".85"
            />
            <path d="M0 14C-14 -1 -23 20 -10 32Q0 40 2 48Q4 26 0 14" fill="#ffef84" opacity=".17" />
            <path
              d="M0 14Q4 28 2 47M1 19L-10 16M2 25Q-2 21 -12 22M2 32L-8 28M2 26L12 17M3 32L13 23"
              fill="none"
              stroke="#e1e388"
              strokeWidth=".8"
              opacity=".46"
            />
          </g>
        ))}
      </defs>
      {runner(2, 2, 62, 395, 24, 19, 1)}
      {runner(3, 1, 205, 65, 15, 29, 2)}
      {runner(47, 148, 32, 400, 20, 12, 3)}
      {runner(83, 157, 166, 14, 12, 44, 4)}
      {runner(546, 3, -26, 590, 32, 7, 5)}
      {runner(547, 2, -201, 53, 15, 29, 6)}
      {runner(496, 301, -37, 238, 14, 19, 7)}
      {runner(310, 316, 179, 1, 11, 35, 8)}
      {runner(89, 470, 139, 10, 10, 26, 9)}
      {runner(105, 156, -11, 154, 10, 0, 10)}
      {runner(526, 34, -41, 206, 12, 0, 11)}
    </svg>
  )
})
