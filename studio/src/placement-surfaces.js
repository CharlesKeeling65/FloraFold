// Sparse samples for thin leaves, spent flowers, twigs and side shoots.
// Test them against petal masks only. Foliage may overlap other foliage.
// Sampling by support vertex count keeps dense flower heads from starving
// tiny leaf meshes. A branch with only foliage needs no voxel grid.
import { contactSamples } from './petal-guard.js'
import { specimen } from './models.js'
import { cut } from './arrangements.js'
import { Vector3 } from 'three'

// Thin the test grid uniformly for large bunches, without dropping any
// nearby stem. Both insertion and drag use the same sample spacing.
export const leafStride = (n) => (n > 23 ? 3 : n > 15 ? 2 : 1)

export function foliage(b, g) {
  const { position: p, organ, surfaceKind } = g.attributes
  const tags = organ || surfaceKind
  const src = cut(b.type)
  const end = src?.name.includes('绣球')
    ? src.doc.chunks[src.slot].slices[0][1]
    : 0
  const model = specimen(b.type)
  const flowerEnd = model?.parts
    .slice(0, -1)
    .reduce((n, part) => n + (part.leaf < 0 ? part.position.length / 8 : 0), 0)
  const limit = g.userData.petalStart ?? p.count
  // Model stems and hydrangeas have a contiguous support interval. For
  // mixed vertex labels inspect the tag only, not the entire position.
  const mixed = tags && !end
  const first = tags ? end : flowerEnd || 0
  let count = limit - first
  if (mixed) {
    count = 0
    for (let i = first; i < limit; i++) {
      const kind = tags.getX(i)
      if (kind === 2 || kind === 3) count++
    }
  }
  if (count <= 0) return
  const stride = Math.max(1, count / 256)
  const samples = []
  let skip = 0
  for (let i = first; i < limit; i++) {
    if (mixed) {
      const kind = tags.getX(i)
      if (kind !== 2 && kind !== 3) continue
    }
    if (--skip > 0) continue
    skip += stride
    samples.push(p.getX(i), p.getY(i), p.getZ(i))
  }
  return contactSamples(samples)
}

// Compute the exact axis-aligned extent of the transformed local support
// box with a centre and three absolute basis vectors. No per-frame scans.
export function supportBox(samples) {
  if (!samples) return
  const min = new Vector3(Infinity, Infinity, Infinity)
  const max = new Vector3(-Infinity, -Infinity, -Infinity)
  const point = new Vector3()
  for (let i = 0; i < samples.length; i += 3) {
    point.fromArray(samples, i)
    min.min(point)
    max.max(point)
  }
  return {
    centre: min.clone().lerp(max, 0.5),
    half: max.sub(min).multiplyScalar(0.5),
  }
}
export function projectSupport(out, { centre, half }, matrix) {
  const { x, y, z } = out.copy(centre).applyMatrix4(matrix)
  const e = matrix.elements
  const u =
    Math.abs(e[0]) * half.x + Math.abs(e[4]) * half.y + Math.abs(e[8]) * half.z
  const v =
    Math.abs(e[1]) * half.x + Math.abs(e[5]) * half.y + Math.abs(e[9]) * half.z
  const w =
    Math.abs(e[2]) * half.x + Math.abs(e[6]) * half.y + Math.abs(e[10]) * half.z
  out.x0 = x - u
  out.x1 = x + u
  out.y0 = y - v
  out.y1 = y + v
  out.z0 = z - w
  out.z1 = z + w
}
