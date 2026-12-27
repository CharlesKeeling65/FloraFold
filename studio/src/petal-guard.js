// A second opinion on a proposed drag correction. Spheres can miss the
// tips of open petals or suggest moving a spike into another bloom. Keep
// a low resolution surface mask per mesh for quick local lookups.
import { Matrix4, Vector3 } from 'three'
import { cut } from './arrangements.js'
import { specimen } from './models.js'

// Consecutive vertices often belong to a single leaf or petal. Reject
// whole blocks if their transformed box misses occupied cells. Keep the
// original order so every stride visits exactly the same surviving points.
const block = 36 * 3
const bounds = new WeakMap()
// Only immutable collision samples are registered. Raw vertex slices from
// a mesh (e.g. the pruning tool) go through the ordinary per-point loop.
export function contactSamples(values) {
  const samples = new Float32Array(values)
  const boxes = new Float64Array(6 * Math.ceil(samples.length / block))
  for (let i = 0, j = 0; i < samples.length; i += block, j += 6) {
    const end = Math.min(i + block, samples.length)
    for (let axis = 0; axis < 3; axis++) {
      let lo = Infinity,
        hi = -Infinity
      for (let k = i + axis; k < end; k += 3) {
        lo = Math.min(lo, samples[k])
        hi = Math.max(hi, samples[k])
      }
      boxes[j + axis] = (lo + hi) * 0.5
      boxes[j + axis + 3] = (hi - lo) * 0.5
    }
  }
  bounds.set(samples, boxes)
  return samples
}

export function petalField(b, g) {
  const { position, surfaceKind, organ } = g.attributes
  const source = cut(b.type),
    model = specimen(b.type)
  if (!source && !model && !organ && !g.userData.petalStart) return
  const tag = surfaceKind || organ
  let count = position.count
  if (source?.name.includes('绣球'))
    count = source.doc.chunks[source.slot].slices[0][1]
  if (model)
    count = model.parts
      .slice(0, -1)
      .reduce((n, p) => (p.leaf < 0 ? n + p.position.length / 8 : n), 0)
  if (!g.boundingBox) g.computeBoundingBox()
  const { min, max } = g.boundingBox
  const step = Math.max(
    0.38,
    (max.x - min.x) / 80,
    (max.y - min.y) / 128,
    (max.z - min.z) / 80,
  )
  const nx = Math.ceil((max.x - min.x) / step) + 1,
    ny = Math.ceil((max.y - min.y) / step) + 1,
    nz = Math.ceil((max.z - min.z) / step) + 1
  const cells = new Uint8Array(nx * ny * nz)
  const samples = []
  let x0 = nx,
    y0 = ny,
    z0 = nz,
    x1 = 0,
    y1 = 0,
    z1 = 0
  const smooth = new Uint8Array(cells.length)
  const start = tag || model ? 0 : g.userData.petalStart
  const stride = Math.max(1, Math.ceil((count - start) / 1024))
  const includeCentres = b.type >= 53 && g.userData.focusHeads?.length
  let skip = 0
  for (let i = start; i < count; i++) {
    const kind = tag && tag.getX(i)
    if (tag && kind !== 1 && !(includeCentres && kind === 4)) continue
    const px = position.getX(i),
      py = position.getY(i),
      pz = position.getZ(i)
    const x = Math.floor((px - min.x) / step),
      y = Math.floor((py - min.y) / step),
      z = Math.floor((pz - min.z) / step)
    const cell = x + nx * (y + ny * z)
    if (!cells[cell]) {
      cells[cell] = 1
      // Accumulate a [1,2,1] kernel just once per occupied cell. The
      // petals can occupy a tiny fraction of a long stem's bounding box.
      for (let c = z > 0 ? -1 : 0; c <= (z + 1 < nz ? 1 : 0); c++) {
        for (let a = y > 0 ? -1 : 0; a <= (y + 1 < ny ? 1 : 0); a++) {
          const row = cell + nx * (a + ny * c)
          const weight = (c ? 1 : 2) * (a ? 1 : 2)
          if (x > 0) smooth[row - 1] += weight
          smooth[row] += weight * 2
          if (x + 1 < nx) smooth[row + 1] += weight
        }
      }
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      z0 = Math.min(z0, z)
      x1 = Math.max(x1, x + 1)
      y1 = Math.max(y1, y + 1)
      z1 = Math.max(z1, z + 1)
    }
    if (skip++ % stride === 0) samples.push(px, py, pz)
  }
  if (!samples.length) return
  const toGrid = new Matrix4().makeScale(1 / step, 1 / step, 1 / step)
  toGrid.setPosition(new Vector3().copy(min).multiplyScalar(-1 / step))
  const grid = { toGrid, samples: contactSamples(samples), nx, ny, nz }
  const mask = {
    ...grid,
    cells: smooth,
    x0: Math.max(0, x0 - 1),
    y0: Math.max(0, y0 - 1),
    z0: Math.max(0, z0 - 1),
    x1: Math.min(nx, x1 + 1),
    y1: Math.min(ny, y1 + 1),
    z1: Math.min(nz, z1 + 1),
  }
  return { ...grid, cells, x0, y0, z0, x1, y1, z1, mask }
}

const toCells = new Matrix4()
export function hits(samples, pose, grid, field, stride = 3) {
  const { cells, nx, ny, x0, y0, z0, x1, y1, z1 } = field
  const e = toCells.multiplyMatrices(grid, pose).elements
  const boxes = block % stride === 0 && bounds.get(samples)
  const width = boxes ? block : samples.length
  let n = 0
  for (let i = 0, j = 0; i < samples.length; i += width, j += 6) {
    if (boxes) {
      // Test height first to skip the entire lower stem. The tolerance
      // keeps grazing samples on voxel boundaries for an exact lookup.
      const x = boxes[j],
        y = boxes[j + 1],
        z = boxes[j + 2],
        rx = boxes[j + 3],
        ry = boxes[j + 4],
        rz = boxes[j + 5]
      const v = x * e[1] + y * e[5] + z * e[9] + e[13],
        dv = rx * Math.abs(e[1]) + ry * Math.abs(e[5]) + rz * Math.abs(e[9])
      if (v + dv < y0 - 1e-6 || v - dv > y1 + 1e-6) continue
      const u = x * e[0] + y * e[4] + z * e[8] + e[12],
        du = rx * Math.abs(e[0]) + ry * Math.abs(e[4]) + rz * Math.abs(e[8])
      if (u + du < x0 - 1e-6 || u - du > x1 + 1e-6) continue
      const w = x * e[2] + y * e[6] + z * e[10] + e[14],
        dw = rx * Math.abs(e[2]) + ry * Math.abs(e[6]) + rz * Math.abs(e[10])
      if (w + dw < z0 - 1e-6 || w - dw > z1 + 1e-6) continue
    }
    const end = Math.min(i + width, samples.length)
    for (let k = i; k < end; k += stride) {
      const x = samples[k],
        y = samples[k + 1],
        z = samples[k + 2]
      const v = Math.floor(x * e[1] + y * e[5] + z * e[9] + e[13])
      if (v < y0 || v >= y1) continue
      const u = Math.floor(x * e[0] + y * e[4] + z * e[8] + e[12])
      if (u < x0 || u >= x1) continue
      const w = Math.floor(x * e[2] + y * e[6] + z * e[10] + e[14])
      if (w >= z0 && w < z1) n += cells[u + nx * (v + ny * w)]
    }
  }
  return n
}
