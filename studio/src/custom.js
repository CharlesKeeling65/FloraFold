import { bendPetals } from './corolla.js'
import { family, variety } from './varieties.js'
import { cut, leafIds } from './arrangements.js'
import { flowers, tenths } from './state.js'

export function groups(types) {
  const result = new Map()
  for (const i of types) {
    const key = family(flowers[i][0], i)
    if (!result.has(key)) result.set(key, [])
    result.get(key).push(i)
  }
  return result
}
export function canBloom(t) {
  return (
    variety(t)?.bloom ??
    [0, 1, 2, 6, 7, 9, 10, 11, 12, 13, 14, 36, 37, 38, 39, 49, 50].includes(t)
  )
}
export function changeForm(p, b, t) {
  if (
    !flowers[t] ||
    family(flowers[t][0], t) !== family(flowers[b.type][0], b.type)
  )
    throw Error('花种不一致')
  if (p.scene) b.seat ??= cut(b.type) ? b.type : 0
  if (t === b.seat) delete b.seat
  b.type = t
  // A classic tint belongs to the procedural model. Keep it dormant when
  // a photographed cultivar with its own pigment is selected.
  if (t >= 5 && b.petals) {
    b.legacyPetals = b.petals
    delete b.petals
  } else if (t < 5 && b.legacyPetals) {
    b.petals = b.legacyPetals
    delete b.legacyPetals
  }
  const leaves = leafIds(t, b.seat !== undefined ? 0 : p.scene)
  b.removed = b.removed.filter((k) => leaves.includes(k))
  // A focus target stores old mesh coordinates. Reacquire it on the next draw.
  if (p.camera.target?.id === b.id) {
    p.camera.target = null
    p.camera.focusMode = 'single'
  }
}
// Tilt the stem toward/away from the camera while keeping the actual depth
// buffer, shadows and picking consistent from every other angle.
export function reposition(b, c, sign) {
  const rad = Math.PI / 180,
    theta = b.az * rad,
    yaw = c.yaw * rad
  const x = Math.sin(theta) * b.tilt + sign * 6 * Math.sin(yaw)
  const z = Math.cos(theta) * b.tilt + sign * 6 * Math.cos(yaw)
  b.az = tenths(Math.atan2(x, z) / rad)
  b.tilt = Math.min(65, tenths(Math.hypot(x, z)))
  if (c.pitch > 45)
    b.depth = Math.min(24, Math.max(1, tenths(b.depth - sign * 1.8)))
}
export function furl(m, b, thumb = false) {
  if (b.bloom != null && b.bloom !== 1 && b.type < 53 && canBloom(b.type))
    bendPetals(m.geometry, b, thumb)
  return m
}
