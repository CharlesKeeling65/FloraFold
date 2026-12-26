import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { additions, grow } from '../src/varieties.js'

// Follow the central column of each UV patch after hydrangea reindexing.
// The two coordinates in the petal profiles are in centimetres.
function lengths({ position, uv, organ }) {
  const result = []
  const a = new Vector3(),
    b = new Vector3()
  for (let i = 0; i < position.count; i++) {
    if (organ.getX(i) !== 1 || uv.getX(i) || uv.getY(i)) continue
    const stride = Math.round(1 / uv.getX(i + 1)) + 1
    const rows = Math.round(1 / uv.getY(i + stride))
    const start = i + Math.floor(stride / 2)
    a.fromBufferAttribute(position, start)
    let length = 0
    for (let j = 1; j <= rows; j++) {
      b.fromBufferAttribute(position, start + j * stride)
      length += a.distanceTo(b)
      a.copy(b)
    }
    result.push(length)
  }
  return result
}

test('opening preserves every petal root, support and whorl topology', () => {
  const flowering = additions.filter((a) => a.bloom)
  assert.equal(flowering.length, 15)
  for (const { type } of flowering) {
    const stem = { type, id: 4, removed: [0], cut: 3 }
    const rest = grow(stem).geometry
    const ref = rest.attributes
    const natural = lengths(ref)
    assert.ok(natural.length > 0)
    for (const bloom of [0, 0.4, 0.75, 1.3]) {
      const label = 'B' + type + ' at ' + bloom
      const g = grow({ ...stem, bloom }).geometry
      const { position, normal, organ, uv } = g.attributes
      assert.deepEqual(g.index.array, rest.index.array, label)
      assert.deepEqual(organ.array, ref.organ.array, label)
      assert.deepEqual(uv.array, ref.uv.array, label)
      assert.ok(normal.array.every(Number.isFinite), label)
      let moved = 0
      for (let i = 0; i < position.count; i++) {
        const kind = organ.getX(i)
        // Clematis filaments gather around the pistil as the petals close.
        if (kind === 4 && [59, 60, 61].includes(type)) continue
        const diff =
          Math.abs(position.getX(i) - ref.position.getX(i)) +
          Math.abs(position.getY(i) - ref.position.getY(i)) +
          Math.abs(position.getZ(i) - ref.position.getZ(i))
        if (kind !== 1 || uv.getY(i) === 0) assert.equal(diff, 0, label)
        else if (diff > 0.001) moved++
      }
      assert.ok(moved > 0, label)
      const samples = lengths(g.attributes)
      assert.equal(samples.length, natural.length)
      for (const [i, len] of samples.entries()) {
        const ratio = len / natural[i]
        assert.ok(ratio > 0.89 && ratio < 1.11, label + ' patch ' + i)
      }
    }
  }
})
