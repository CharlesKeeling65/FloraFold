// Approximate the rigid parts of each flower in its own mesh coordinates.
// Never bake a grip, camera or model scale into these reusable shapes.
import { Box3, Vector3 } from 'three'
import { cut } from './arrangements.js'
import { specimen } from './models.js'
import { mainTube } from './portrait.js'

const shapes = new WeakMap()
const ball = ({ x, y, z }, r) => ({ x, y, z, r })
function sample(positions, first, count, limit) {
  const points = []
  const stride = Math.ceil(count / limit)
  for (let i = first; i < first + count; i += stride)
    points.push(new Vector3().fromBufferAttribute(positions, i))
  return points
}

// Start with a compact core, then cover the largest gaps along the contour.
// This follows tilted/open flowers without treating their entire bounding
// sphere as solid. Use one small core per floret on dense multi-head sprays.
function corolla(heads, points, compact = false) {
  if (!points.length) return
  const bounds = new Box3().setFromPoints(points)
  const centre = bounds.getCenter(new Vector3())
  const { x, y, z } = bounds.getSize(new Vector3())
  const radius = Math.max(x, y, z) / 2
  if (compact) {
    heads.push(ball(centre, (x + y + z) / 6))
    return
  }
  const core = Math.min(0.8 * radius, 0.5 * Math.min(x, y, z))
  heads.push(ball(centre, core))
  const r = radius * 0.39
  const gaps = new Float32Array(points.length).fill(Infinity)
  let latest = centre
  for (let j = 0; j < 8; j++) {
    let far,
      gap = 0.13 * radius
    const size = j === 0 ? core : r
    for (let i = 0; i < points.length; i++) {
      const d = latest.distanceTo(points[i]) - size
      if (d < gaps[i]) gaps[i] = d
      if (gaps[i] > gap) {
        gap = gaps[i]
        far = points[i]
      }
    }
    if (!far) break
    latest = far.clone().lerp(centre, (0.95 * r) / centre.distanceTo(far))
    heads.push(ball(latest, r))
  }
}

// On the flowering willow a single petal slice includes dozens of distant
// blossoms and the metering points mark only the tips of the spray. Preserve
// the gaps along its twig rather than spanning them with a giant sphere.
function spray(heads, points) {
  const groups = []
  for (const p of points) {
    const g = groups.find((g) => g.centre.distanceToSquared(p) < 1.5 ** 2)
    if (g) g.centre.lerp(p, 1 / ++g.n)
    else groups.push({ centre: p.clone(), n: 1 })
  }
  for (const g of groups) heads.push(ball(g.centre, 0.9))
}

// Only the upper half of the main tube can pierce a neighbouring blossom.
// Veins and side twigs may share its material/slice, but not its connectivity.
function stalk(geometry, base, axis, vertex, count, faces) {
  const onStem = mainTube(count, faces, vertex)
  const positions = geometry.attributes.position
  const point = new Vector3()
  const height = (i) =>
    point.fromBufferAttribute(positions, i).sub(base).dot(axis)
  let top = 0
  for (let i = vertex; i < vertex + count; i++)
    if (onStem(i)) top = Math.max(top, height(i))
  const sections = Array.from({ length: 9 }, () => new Box3())
  for (let i = vertex; i < vertex + count; i++) {
    if (!onStem(i)) continue
    const bin = Math.round((16 * height(i)) / top) - 8
    if (bin >= 0) sections[bin].expandByPoint(point.add(base))
  }
  const line = sections
    .filter((box) => !box.isEmpty())
    .map((box) => box.getCenter(new Vector3()))
  return capsules(line, 0.16)
}

function capsules(points, r) {
  return points.slice(1).map((b, i) => ({ a: points[i], b, r }))
}

function portrait(b, g, src) {
  const positions = g.attributes.position
  const base = new Vector3(...src.base)
  const axis = new Vector3()
  for (const xyz of src.heads) axis.add(new Vector3(...xyz).sub(base))
  axis.normalize()
  const heads = []
  let stems = [],
    vertex = 0,
    face = 0,
    petals = 0
  const compact = src.heads.length > 5 || /飞燕草|文心兰/.test(src.name)
  const hydrangea = src.name.includes('绣球')
  for (const [kind, n, triangles, leaf] of src.doc.chunks[src.slot].slices) {
    if (b.removed.includes(leaf)) continue
    if (
      new Vector3().fromBufferAttribute(positions, vertex).distanceTo(base) < 1
    ) {
      const faces = g.index.array.subarray(face, face + 3 * triangles)
      stems = stalk(g, base, axis, vertex, n, faces)
    } else if (kind === 1 && (!hydrangea || !vertex)) {
      // Hydrangea labels the stem and leaf veins as petals too. On single
      // flowers, combine the leading petal and centre slices into one fit.
      if (src.name.includes('雪柳'))
        spray(heads, sample(positions, vertex, n, 1024))
      else if (src.heads.length === 1) petals += n
      else
        corolla(
          heads,
          sample(positions, vertex, n, compact ? 160 : 384),
          compact,
        )
    }
    vertex += n
    face += triangles * 3
  }
  if (petals) corolla(heads, sample(positions, 0, petals, 768))
  return { heads, stems }
}

// The three standalone specimens have separate part metadata. The last part
// is always the stem, and the orchid has one non-leaf part per flower.
function standalone(b, g, src) {
  const positions = g.attributes.position
  const heads = []
  let vertex = 0,
    face = 0
  const points = []
  for (const part of src.parts) {
    if (b.removed.includes(part.leaf)) continue
    // Six bytes per vertex (three int16s), six per indexed triangle.
    const n = part.position.length / 8
    if (part === src.parts.at(-1)) break
    if (part.leaf < 0) {
      const group = sample(positions, vertex, n, 512)
      if (src.heads.length > 1) corolla(heads, group)
      else points.push(...group)
    }
    vertex += n
    face += (3 * part.index.length) / 8
  }
  if (points.length) corolla(heads, points)
  const stems = stalk(
    g,
    new Vector3(),
    new Vector3(0, 1, 0),
    vertex,
    positions.count - vertex,
    g.index.array.subarray(face),
  )
  return { heads, stems }
}

function procedural(b, g) {
  const { position, organ } = g.attributes
  const heads = []
  // Both generators build their main TubeGeometry first, six faces per
  // ring and a duplicate vertex at the UV seam. Skip the lower six rings.
  const line = []
  const v = new Vector3()
  for (let ring = 6; ring <= 12; ring++) {
    const centre = new Vector3()
    for (let i = 0; i < 6; i++)
      centre.add(
        v.fromBufferAttribute(
          position,
          (g.userData.tubeStart || 0) + ring * 7 + i,
        ),
      )
    line.push(centre.divideScalar(6))
  }
  if (g.userData.focusRadii) {
    for (const [i, p] of g.userData.focusHeads.entries())
      heads.push(ball(p, g.userData.focusRadii[i] || 1))
  } else if (organ) {
    // Botanical petals occupy a contiguous range. Do not let removing
    // leaves change which petal vertices are sampled.
    const first = organ.array.indexOf(1)
    if (first >= 0)
      corolla(
        heads,
        sample(position, first, organ.array.lastIndexOf(1) - first + 1, 768),
      )
  } else {
    const scale = b.petals?.scale ?? 1
    for (const [i, p] of g.userData.focusHeads.entries()) {
      if (b.type < 3) {
        const tulip = b.type === 2
        const axis = new Vector3(0.1, 1, tulip ? 0.25 : 0.63).normalize()
        const centre = p
          .clone()
          .addScaledVector(axis, (tulip ? 2.6 : 1) * scale)
        heads.push(ball(centre, [4.5, 4.1, 3.1][b.type] * scale))
      } else {
        const radius = b.type === 3 ? 1.8 : 1.55 * (0.54 + i * 0.045)
        heads.push(ball(p, radius * scale))
      }
    }
  }
  return { heads, stems: capsules(line, b.type < 3 ? 0.21 : 0.13) }
}

export function contactShape(branch, mesh) {
  const g = mesh.geometry
  if (!shapes.has(g)) {
    const src = cut(branch.type)
    const model = specimen(branch.type)
    const shape = src
      ? portrait(branch, g, src)
      : model
        ? standalone(branch, g, model)
        : procedural(branch, g)
    shapes.set(g, shape)
  }
  return shapes.get(g)
}
