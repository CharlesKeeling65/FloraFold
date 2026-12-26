import { Object3D } from 'three'
import { collar } from './arrangements.js'
import { arrangeStem } from './placement.js'

// Keep a little of the actual silhouette above the rim. Work on a scratch
// transform, so checking an old or deliberately deep arrangement never moves
// the displayed stem. Sliding the grip changes translation, not orientation.
export function visibleDepth(p, b, geometry, clearance = 1.2) {
  const obj = new Object3D()
  obj.geometry = geometry
  arrangeStem(b, obj, p)
  obj.updateMatrix()
  const e = obj.matrix.elements
  const rim = p.hand ? collar(p.scene) : 0
  const level = rim + (p.vessel === 'mini' ? clearance * 0.68 : clearance)
  const pos = geometry.attributes.position.array
  let top = -Infinity
  for (let i = 0; i < pos.length; i += 3) {
    const y = e[1] * pos[i] + e[5] * pos[i + 1] + e[9] * pos[i + 2]
    if (y + e[13] >= level) return b.depth
    top = Math.max(top, y)
  }
  // Curved profiles have a lateral offset at each grip. Reuse the real
  // placement equations for each depth, down to the slider's 1 mm step.
  let lo = 10,
    hi = Math.ceil(b.depth * 10)
  while (hi - lo > 1) {
    const mid = Math.floor((hi + lo) / 2)
    arrangeStem({ ...b, depth: mid / 10 }, obj, p)
    if (top + obj.position.y >= level) lo = mid
    else hi = mid
  }
  return lo / 10
}
