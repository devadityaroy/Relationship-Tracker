import { memo } from 'react'

// Light anchors are in the native pixel space of each painting.
const lights = [
  [
    [386, 765],
    [1096, 714],
    [1158, 737],
    [499, 350],
    [603, 158],
  ],
  [
    [152, 1072],
    [608, 1033],
    [646, 1045],
    [258, 733],
    [298, 545],
  ],
]
const strings = [
  [
    [271, 70],
    [335, 63],
    [395, 87],
    [455, 95],
    [514, 99],
    [575, 92],
    [667, 72],
    [720, 35],
    [805, 78],
    [866, 93],
    [928, 101],
    [989, 101],
    [1055, 93],
    [1115, 68],
    [1176, 105],
    [1257, 59],
    [1307, 87],
    [1371, 97],
    [1425, 108],
    [1485, 104],
    [1547, 101],
    [1609, 86],
    [1658, 61],
    [457, 138],
    [500, 160],
    [691, 145],
    [733, 128],
    [794, 150],
    [838, 157],
    [910, 144],
  ],
  [
    [19, 158],
    [110, 179],
    [220, 210],
    [300, 232],
    [382, 247],
    [463, 252],
    [539, 247],
    [625, 231],
    [710, 204],
    [787, 172],
    [827, 151],
    [22, 362],
    [109, 401],
    [172, 426],
    [241, 441],
    [330, 435],
    [418, 405],
    [480, 422],
    [552, 434],
    [625, 419],
    [692, 390],
    [205, 508],
    [363, 529],
    [449, 491],
    [544, 502],
    [618, 484],
    [679, 520],
    [754, 501],
    [833, 499],
    [901, 466],
  ],
]
export const Hearth = memo(function Hearth({ brighter }: { brighter: boolean }) {
  return (
    <div className={brighter ? 'hearth brighter' : 'hearth'} aria-hidden>
      {lights.map((set, i) => {
        const at = ([x, y]: number[]) => ({
          left: (x / (i ? 909 : 1672)) * 100 + '%',
          top: (y / (i ? 1731 : 941)) * 100 + '%',
        })
        return (
          <div key={i} className={i ? 'narrow-lights' : 'wide-lights'}>
            {set.map((pt, j) => (
              <i
                className={j < 3 ? 'wick' : 'lamplight'}
                key={j}
                style={{ ...at(pt), animationDelay: -0.41 * j + 's' }}
              />
            ))}
            {strings[i].map((pt, j) => (
              <i className="fairy" key={j} style={{ ...at(pt), animationDelay: -0.77 * j + 's' }} />
            ))}
          </div>
        )
      })}
      <div className="firelight">
        {Array.from({ length: 9 }, (_, i) => (
          <i
            key={i}
            style={{
              left: 12 + i * 9 + '%',
              animationDelay: -0.31 * i + 's',
              animationDuration: 1.25 + i * 0.11 + 's',
            }}
          />
        ))}
      </div>
      <svg className="vapour" viewBox="0 0 64 100">
        <path d="M31 100C55 67 8 71 23 44S62 22 37 0" />
        <path d="M34 99C12 80 57 70 37 50S7 26 24 4" />
      </svg>
    </div>
  )
})
