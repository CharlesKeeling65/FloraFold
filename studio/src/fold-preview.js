// Trace only kind-1 surfaces, in the order used by the generator. This
// remains true when grow() moves the hydrangea florets into a packed prefix.
import { Vector3 } from 'three'
import { mesh23 } from './flora23.js'
import { mesh7 } from './flora7.js'
import { meshGypsophila } from './gypsophila.js'
import { meshSunflower } from './sunflower.js'
import { meshBellflower } from './bellflower.js'

import { meshCarnation } from './carnation.js'
import { meshLisianthus } from './lisianthus.js'

export const folded = (type) =>
  [53, 56, 57, 70, 72, 73, 74, 76, 79, 80, 81, 82].includes(type)

export function traceFolds(b) {
  const parts = []
  let length = 0
  function trace(cols, rows, sample, pose, move) {
    const rest = new Float64Array((cols + 1) * (rows + 1) * 3)
    let i = 0
    for (let j = 0; j <= rows; j++) {
      for (let k = 0; k <= cols; k++) {
        const [p] = sample(k / cols, j / rows)
        p.toArray(rest, i)
        i += 3
      }
    }
    parts.push({ rest, pose, move, cols, rows })
    length += i
  }
  const blade = (cols, rows, sample, kind = 1) => {
    // The white throats between hydrangea petals are stationary.
    if (kind === 1) trace(cols, rows, sample)
  }
  blade.trace = trace
  if (b.type < 60) mesh23(b, { tube() {}, patch: blade })
  else if (b.type === 76) meshGypsophila(b, blade)
  else if (b.type === 79) meshSunflower(b, blade)
  else if (b.type === 80) meshBellflower(b, blade)
  else if (b.type === 81) meshCarnation(b, blade)
  else if (b.type === 82) meshLisianthus(b, blade)
  else
    mesh7(b, {
      tube() {},
      patch() {},
      corolla(o, r, draw) {
        draw()
      },
      petal: blade,
      finish() {},
    })

  const point = new Vector3()
  function write(dst, bloom) {
    let offset = 0
    for (const { rest, pose, move, cols, rows } of parts) {
      if (!pose || bloom === 1) dst.set(rest, offset)
      else {
        pose(bloom)
        let i = 0
        for (let j = 0; j <= rows; j++) {
          for (let k = 0; k <= cols; k++) {
            point.fromArray(rest, i)
            move(point, j / rows)
            point.toArray(dst, offset + i)
            i += 3
          }
        }
      }
      offset += rest.length
    }
  }
  return { length, write }
}
