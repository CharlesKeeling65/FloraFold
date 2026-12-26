// A focus point may be centimetres away from a flower's attachment and the
// terminal internode can turn almost 90 degrees. Recover the receptacle from
// the calyx slice, in the same coordinate frame as the authored petals.
import { Vector3 } from 'three'
import { cut } from './arrangements.js'
import { specimen } from './models.js'

export function flowerFrame(g, b, thumb = false) {
  const { position, organ } = g.attributes
  const t = b.type
  const tulip = t === 2 || t === 6 || t === 50
  if (t <= 2) {
    const axis = new Vector3(
      organ && tulip && !thumb ? 0.37 : 0.1,
      1,
      thumb ? 1.35 : tulip ? (organ ? 0.2 : 0.25) : 0.63,
    ).normalize()
    const scale = b.petals?.scale ?? 1
    const origin = g.userData.focusHeads[0].clone()
    if (!organ) origin.addScaledVector(axis, -(tulip ? 1 : 1.6) * scale)
    return {
      origin,
      axis,
      tulip,
      start: g.userData.petalStart ?? 0,
      end: position.count,
      reach: (tulip ? 6.6 : 4.3) * scale,
    }
  }
  const src = cut(t),
    model = specimen(t)
  // The storage format defines the order of the slices. The flower organs
  // all precede removable leaves. Do not infer a boundary from leaf count.
  const counts = src
    ? src.doc.chunks[src.slot].slices.map(([, n]) => n)
    : model.parts.map((part) => part.normal.length / 4)
  const cup =
    t === 6 ? 0 : t === 50 ? 7 : [9, 10, 11, 38, 39].includes(t) ? 2 : 1
  const offset = (n) => counts.slice(0, n).reduce((a, b) => a + b, 0)
  const origin = new Vector3(),
    v = new Vector3()
  const from = offset(cup)
  for (let i = from; i < from + counts[cup]; i++)
    origin.add(v.fromBufferAttribute(position, i))
  origin.divideScalar(counts[cup])
  const axis = new Vector3(...(src || model).heads[0]).sub(origin)
  const reach = axis.length() * (tulip ? 2 : 1)
  return {
    origin,
    axis: axis.normalize(),
    reach,
    tulip,
    start: offset(t === 6 ? 2 : t === 50 ? 1 : 0),
    end: offset(t === 6 ? 8 : t === 50 ? 7 : 1),
  }
}

// Bend around the local receptacle in meridian planes. Preserve distance to
// the attachment and azimuth. The outer whorl opens more than the centre.
// The angular map stays monotone even at both ends of the slider.
function frames(g, b, thumb) {
  if (b.type === 36 || b.type === 37) {
    // Each clematis tepal fan is paired with its own filament cluster.
    // The first stamen vertex sits on the pedicel. Open each flower about
    // that local axis, leaving the stamens and every fork in place.
    const src = cut(b.type)
    const slices = src.doc.chunks[src.slot].slices
    const count = src.heads.length
    const { position } = g.attributes
    const parts = []
    let start = 0,
      cup = 0
    for (let i = 0; i < count; i++) cup += slices[i][1]
    for (let i = 0; i < count; i++) {
      const end = start + slices[i][1],
        size = slices[count + i][1]
      const base = new Vector3().fromBufferAttribute(position, cup)
      const axis = new Vector3(),
        v = new Vector3()
      for (let j = cup; j < cup + size; j++)
        axis.add(v.fromBufferAttribute(position, j))
      axis.divideScalar(size).sub(base).normalize()
      const origin = base
        .clone()
        .addScaledVector(
          axis,
          v.fromBufferAttribute(position, start).sub(base).dot(axis),
        )
      let reach = 0
      for (let j = start; j < end; j++)
        reach = Math.max(
          reach,
          v.fromBufferAttribute(position, j).distanceTo(origin),
        )
      parts.push({
        start,
        end,
        origin,
        axis,
        reach: reach * 0.85,
        tulip: false,
      })
      start = end
      cup += size
    }
    return parts
  }
  return [flowerFrame(g, b, thumb)]
}

// A pressure check uses the same meridian bend as the renderer. Remap the
// sorted petal sample indices to each receptacle before taking a sparse pose.
// No normals, leaves, lighting or temporary draw buffers are needed here.
export function bendSamples(g, b, indices) {
  let i = 0
  return frames(g, b).map((f) => {
    while (i < indices.length && indices[i] < f.start) i++
    const start = i
    while (i < indices.length && indices[i] < f.end) i++
    return { ...f, start, end: i }
  })
}

export function bendPetals(g, b, thumb) {
  for (const f of frames(g, b, thumb)) bend(g, b, f)
  g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true
  g.computeBoundingBox()
  g.computeBoundingSphere()
}

export function bend(g, b, { origin, axis, reach, tulip, start, end }) {
  const { position, normal, organ } = g.attributes
  const radius = new Vector3(),
    tangent = new Vector3(),
    n = new Vector3()
  const amount =
    b.bloom < 1
      ? (b.bloom - 1) * (tulip ? 0.69 : 0.53)
      : (b.bloom - 1) * (tulip ? 1.55 : 0.61)
  const lower = reach * (tulip ? 0.32 : 0.31)
  const span = reach * (tulip ? 0.72 : 0.83)
  for (let i = start; i < end; i++) {
    if (organ && organ.getX(i) !== 1) continue
    radius.fromBufferAttribute(position, i).sub(origin)
    const y = radius.dot(axis)
    radius.addScaledVector(axis, -y)
    const r = radius.length(),
      d = Math.hypot(r, y)
    if (d <= lower || r < 1e-6) continue
    radius.divideScalar(r)
    const u = Math.min(1, (d - lower) / span)
    const k = amount * u * u * (3 - 2 * u)
    const sin = r / d,
      cos = y / d
    const angle = k * sin
    const ca = Math.cos(angle),
      sa = Math.sin(angle)
    const s = sin * ca + cos * sa,
      c = cos * ca - sin * sa
    const point = tangent
      .copy(origin)
      .addScaledVector(radius, d * s)
      .addScaledVector(axis, d * c)
    position.setXYZ(i, point.x, point.y, point.z)
    if (!normal) continue
    // Inverse transpose in the radial, polar and azimuthal directions.
    // Retains the artist's split normals even on very thin double surfaces.
    n.fromBufferAttribute(normal, i)
    const nr = n.dot(radius),
      ny = n.dot(axis)
    const polar = (nr * cos - ny * sin) / (1 + k * cos)
    const length =
      nr * sin + ny * cos - (polar * r * amount * 6 * u * (1 - u)) / span
    n.addScaledVector(radius, -nr)
      .addScaledVector(axis, -ny)
      .multiplyScalar(sin / s)
      .addScaledVector(radius, length * s + polar * c)
      .addScaledVector(axis, length * c - polar * s)
      .normalize()
    normal.setXYZ(i, n.x, n.y, n.z)
  }
}
