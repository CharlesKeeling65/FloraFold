import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { branch } from '../src/state.js'
import { sprig } from '../src/garden.js'
import { foliage } from '../src/placement-surfaces.js'
import { petalField, hits } from '../src/petal-guard.js'
import { density } from '../src/drag-contact.js'

test('each occupied voxel contributes once to the smoothed contact mask, including its boundary', () => {
  const b = branch(1, 56)
  const mesh = sprig(b)
  const field = petalField(b, mesh.geometry)
  const { nx, ny, nz, cells } = field
  const reference = new Uint8Array(cells.length)
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) continue
    const x = i % nx,
      y = Math.floor(i / nx) % ny,
      z = Math.floor(i / (nx * ny))
    for (let u = Math.max(0, x - 1); u <= Math.min(nx - 1, x + 1); u++)
      for (let v = Math.max(0, y - 1); v <= Math.min(ny - 1, y + 1); v++)
        for (let w = Math.max(0, z - 1); w <= Math.min(nz - 1, z + 1); w++)
          reference[u + nx * (v + ny * w)] +=
            (u === x ? 2 : 1) * (v === y ? 2 : 1) * (w === z ? 2 : 1)
  }
  assert.deepEqual(density(field).cells, reference)
  mesh.geometry.dispose()
  mesh.material.dispose()
})

function scan(samples, pose, field, stride) {
  const { cells, nx, ny, nz, toGrid } = field
  const matrix = new Matrix4().multiplyMatrices(toGrid, pose)
  const point = new Vector3()
  let score = 0
  for (let i = 0; i < samples.length; i += stride) {
    const { x, y, z } = point.fromArray(samples, i).applyMatrix4(matrix).floor()
    if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < ny && z < nz)
      score += cells[x + nx * (y + ny * z)]
  }
  return score
}

test('block rejection matches a full contact scan for tilt, mini, leaf cuts and partial strides', () => {
  const b = branch(1, 55)
  const mesh = sprig(b)
  const raw = petalField(b, mesh.geometry)
  const leaves = foliage(b, mesh.geometry)
  for (const field of [raw, density(raw)])
    for (const samples of [field.samples, leaves, leaves.subarray(3)])
      for (const stride of [3, 6, 9, 15, 18, 27])
        for (const t of [-0.9, -0.13, 0, 0.07, 0.41]) {
          const m = new Matrix4().makeRotationZ(t)
          if (t < 0)
            m.scale(new Vector3().setScalar(0.68)).setPosition(1, 12, -1)
          assert.equal(
            hits(samples, m, field.toGrid, field, stride),
            scan(samples, m, field, stride),
          )
        }
  mesh.geometry.dispose()
  mesh.material.dispose()
})
