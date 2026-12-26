// A second opinion on a proposed drag correction. Spheres can miss the
// tips of open petals or suggest moving a spike into another bloom. Keep
// a low resolution surface mask per mesh for quick local lookups.
import { Matrix4, Vector3 } from 'three'
import { cut } from './arrangements.js'
import { specimen } from './models.js'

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
  const start = tag || model ? 0 : g.userData.petalStart
  const stride = Math.max(1, Math.ceil((count - start) / 1024))
  let skip = 0
  for (let i = start; i < count; i++) {
    if (
      tag &&
      tag.getX(i) !== 1 &&
      !(b.type >= 53 && g.userData.focusRadii?.length && tag.getX(i) === 4)
    )
      continue
    const x = (position.getX(i) - min.x) / step,
      y = (position.getY(i) - min.y) / step,
      z = (position.getZ(i) - min.z) / step
    cells[Math.floor(x) + nx * (Math.floor(y) + ny * Math.floor(z))] = 1
    if (skip++ % stride === 0)
      samples.push(position.getX(i), position.getY(i), position.getZ(i))
  }
  if (!samples.length) return
  const toGrid = new Matrix4().makeScale(1 / step, 1 / step, 1 / step)
  toGrid.setPosition(new Vector3().copy(min).multiplyScalar(-1 / step))
  return { toGrid, samples: new Float32Array(samples), cells, nx, ny, nz }
}

const toCells = new Matrix4()
export function hits(samples, pose, grid, { cells, nx, ny, nz }, stride = 3) {
  const e = toCells.multiplyMatrices(grid, pose).elements
  let n = 0
  for (let i = 0; i < samples.length; i += stride) {
    const x = samples[i],
      y = samples[i + 1],
      z = samples[i + 2]
    const u = Math.floor(x * e[0] + y * e[4] + z * e[8] + e[12])
    if (u < 0 || u >= nx) continue
    const v = Math.floor(x * e[1] + y * e[5] + z * e[9] + e[13])
    if (v < 0 || v >= ny) continue
    const w = Math.floor(x * e[2] + y * e[6] + z * e[10] + e[14])
    if (w >= 0 && w < nz) n += cells[u + nx * (v + ny * w)]
  }
  return n
}
