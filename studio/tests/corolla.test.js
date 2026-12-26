import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { cut, layout, leafIds } from '../src/arrangements.js'
import { branch, initial } from '../src/state.js'
import { canBloom } from '../src/custom.js'
import { flowerFrame } from '../src/corolla.js'
import { sprig } from '../src/garden.js'
import { preset } from '../src/collection.js'
import { arrangeStem } from '../src/placement.js'

const delta = new Vector3()
const old = Array.from({ length: 53 }, (_, i) => i).filter(canBloom)
test('legacy corollas bend about their own receptacles without moving the stem, calyx or core', () => {
  assert.equal(old.length, 17)
  for (const type of old) {
    const b = branch(2, type)
    if (leafIds(type, 0).length) b.removed = leafIds(type, 0).slice(-1)
    if (type < 3) b.cut = 3
    const base = sprig(b).geometry
    const { position, organ, surfaceKind } = base.attributes
    const clematis = type === 36 || type === 37
    const frame = clematis ? null : flowerFrame(base, b)
    const src = cut(type)
    for (const bloom of [0, 0.5, 1.3]) {
      const g = sprig({ ...b, bloom }).geometry
      const v = new Vector3()
      const a = g.attributes.position
      assert.deepEqual(g.index.array, base.index.array)
      let moved = 0
      for (let i = 0; i < a.count; i++) {
        const xyz = i * 3
        if (
          position.getX(i) === a.getX(i) &&
          position.getY(i) === a.getY(i) &&
          position.getZ(i) === a.getZ(i)
        )
          continue
        moved++
        assert.ok(
          Number.isFinite(a.array[xyz] + a.array[xyz + 1] + a.array[xyz + 2]),
        )
        if (clematis) {
          assert.equal(surfaceKind.getX(i), 1)
          continue
        }
        if (organ) assert.equal(organ.getX(i), 1)
        assert.ok(i >= frame.start && i < frame.end)
        const length = delta
          .fromBufferAttribute(position, i)
          .distanceTo(frame.origin)
        assert.ok(length >= frame.reach * 0.31)
        assert.ok(
          Math.abs(
            v.fromBufferAttribute(a, i).distanceTo(frame.origin) - length,
          ) < 0.00001,
        )
      }
      assert.ok(moved > 0, type)
      if (clematis) {
        let start = 0
        for (const [, n] of src.doc.chunks[src.slot].slices.slice(
          0,
          src.heads.length,
        )) {
          assert.deepEqual(
            a.array.subarray(start, start + 3),
            position.array.subarray(start, start + 3),
          )
          assert.notDeepEqual(
            a.array.subarray(start, start + 3 * n),
            position.array.subarray(start, start + 3 * n),
          )
          start += 3 * n
        }
      }
    }
  }
})

test('all seven designs keep the grip and topology through an opening sweep', () => {
  for (let n = 1; n <= 7; n++) {
    const p = layout(n) ? initial(false, n) : preset(n)
    const original = structuredClone(p)
    let count = 0
    for (const b of p.stems) {
      if (!canBloom(b.type)) continue
      count++
      const rest = sprig(b, false, !!p.scene)
      const grip = arrangeStem(b, rest, p)
      rest.updateMatrix()
      for (const bloom of [0, 0.5, 1.3]) {
        const edited = { ...b, bloom }
        const m = sprig(edited, false, !!p.scene)
        assert.deepEqual(arrangeStem(edited, m, p), grip)
        m.updateMatrix()
        assert.deepEqual(m.matrix, rest.matrix)
        assert.equal(
          m.geometry.attributes.position.count,
          rest.geometry.attributes.position.count,
        )
        assert.deepEqual(m.geometry.index.array, rest.geometry.index.array)
        assert.ok(m.geometry.attributes.normal.array.every(Number.isFinite))
        m.geometry.dispose()
        m.material.dispose()
      }
      rest.geometry.dispose()
      rest.material.dispose()
    }
    assert.ok(count > 0, n)
    assert.deepEqual(p, original)
  }
})
