import assert from 'node:assert/strict'
import test from 'node:test'
import { Vector3 } from 'three'
import { gypsophila, meshGypsophila } from '../src/gypsophila.js'

function mesh(t, props) {
  const m = meshGypsophila(props)
  t.after(() => {
    m.geometry.dispose()
    m.material.dispose()
  })
  return m.geometry
}

test('B76 preserves air between florets and positions each focus point inside its own bloom', (t) => {
  const g = mesh(t, {})
  const { focusHeads, focusRadii, petalRanges } = g.userData
  const { position, organ } = g.attributes
  assert.ok(position.count < 25000)
  assert.ok(g.index.array instanceof Uint16Array)
  assert.ok(focusHeads.length >= 36)
  assert.equal(focusHeads.length, focusRadii.length)
  for (let i = 0; i < focusHeads.length; i++) {
    for (let k = 0; k < i; k++)
      assert.ok(
        focusHeads[i].distanceTo(focusHeads[k]) > focusRadii[i] + focusRadii[k],
      )
  }
  const point = new Vector3()
  const covered = new Set()
  const [[offset, count]] = petalRanges
  for (let i = offset; i < offset + count; i++) {
    assert.equal(organ.getX(i), 1)
    point.fromBufferAttribute(position, i)
    const head = focusHeads.findIndex(
      (h) => h.distanceToSquared(point) < 0.7 ** 2,
    )
    assert.notEqual(head, -1)
    covered.add(head)
  }
  assert.equal(covered.size, focusHeads.length)
})

test('B76 keeps its floral sprays intact when pruning leaf pairs and shortening the basal stem', (t) => {
  const ref = mesh(t, {})
  const { position, organ } = ref.attributes
  const clean = mesh(t, { removed: [0, 1, 2] })
  const shortened = mesh(t, { cut: 8, removed: [0, 1, 2] })
  assert.equal(gypsophila.leaves, 3)
  assert.ok(!clean.attributes.organ.array.includes(2))
  assert.deepEqual(shortened.index.array, clean.index.array)
  let index = 0
  for (let i = 0; i < position.count; i++) {
    if (organ.getX(i) === 2) continue
    const point = new Vector3().fromBufferAttribute(position, i)
    const intact = new Vector3().fromBufferAttribute(
      clean.attributes.position,
      index,
    )
    assert.ok(point.equals(intact))
    if (organ.getX(i) !== 3) {
      const clipped = new Vector3().fromBufferAttribute(
        shortened.attributes.position,
        index,
      )
      clipped.y += 8
      assert.ok(clipped.distanceTo(point) < 0.000004)
    }
    index++
  }
  assert.equal(index, clean.attributes.position.count)
})
