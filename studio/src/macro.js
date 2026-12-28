import { Matrix4, Vector3 } from 'three'
import { shelfTypes } from './shelf.js'

const mainTypes = new Set(shelfTypes(0, 0, 'main', ''))

// A hydrangea has one registered head but its visible florets are often
// 10 cm in front of the centre. Estimate the crown from its petal mesh for
// this shot only. Keep sprays on the smaller per-flower search radius.
export function giftHeads(candidates, meshes) {
  const ids = new Set(),
    sprays = new Set()
  for (const [id] of candidates) {
    if (ids.has(id)) sprays.add(id)
    ids.add(id)
  }
  return candidates.map(([id, centre, radius]) => {
    const m = meshes.get(id)
    const { position, surfaceKind } = m.geometry.attributes
    if (surfaceKind && !sprays.has(id)) {
      const point = new Vector3(),
        step = Math.max(1, Math.ceil(position.count / 96))
      let total = 0,
        n = 0
      for (let i = 0; i < position.count; i += step) {
        if (surfaceKind.getX(i) !== 1) continue
        point.fromBufferAttribute(position, i).applyMatrix4(m.matrixWorld)
        total += point.distanceToSquared(centre)
        n++
      }
      if (n) radius = Math.max(radius, Math.sqrt(total / n))
    }
    return [id, centre, radius]
  })
}

// Only take visible physical samples. Keep foliage as a fallback when a
// composition has no visible flower heads. Use the user's measured point
// before the nearest main flower, even if they focused on a leaf.
export function giftSubjects(samples, target) {
  const heads = samples.filter((p) => !p.foliage)
  const cost = (p) =>
    (mainTypes.has(p.target.type) ? 0 : 1) +
    (p.u - 0.5) ** 2 +
    (p.v - 0.42) ** 2 -
    (p.foliage ? p.merit || 0 : 0)
  const choices = (heads.length ? heads : [...samples]).sort(
    (a, b) => cost(a) - cost(b),
  )
  if (target?.visible) {
    const i = choices.findIndex(
      (p) =>
        p.id === target.id &&
        Math.hypot(p.u - target.u, p.v - target.v) < 0.015,
    )
    if (i >= 0) choices.splice(i, 1)
    choices.unshift(target)
  }
  return choices.map(
    ({ id, name, target: binding, u, v, depth, foliage, visible }) => ({
      id,
      name,
      type: binding.type,
      u,
      v,
      depth,
      tracked: !!visible,
      foliage: !!foliage,
    }),
  )
}

// Restrict the original camera's frustum to a square on the photograph.
// Preserve its off-axis sensor shift and its near/far planes, and tell the
// thin-lens shader about the narrower field of view for this 1400 px image.
export function macroCamera(photo, { u, v, depth }, zoom = 3) {
  if (
    ![u, v, depth, zoom].every(Number.isFinite) ||
    u < 0 ||
    u > 1 ||
    v < 0 ||
    v > 1 ||
    depth <= photo.near ||
    depth >= photo.far
  )
    throw new RangeError('特写焦点无效')
  const width = 1 / Math.min(6, Math.max(1.4, zoom))
  const height = width * photo.aspect
  const centre = (pos, span) => Math.min(1 - span / 2, Math.max(span / 2, pos))
  const x = 2 * centre(u, width) - 1
  const y = 1 - 2 * centre(v, height)
  const detail = photo.clone()
  detail.aspect = 1
  const crop = new Matrix4().makeScale(1 / width, 1 / height, 1)
  crop.setPosition(-x / width, -y / height, 0)
  detail.projectionMatrix.premultiply(crop)
  detail.projectionMatrixInverse.copy(detail.projectionMatrix).invert()
  detail.fov =
    (360 / Math.PI) * Math.atan(1 / detail.projectionMatrix.elements[5])
  return detail
}
