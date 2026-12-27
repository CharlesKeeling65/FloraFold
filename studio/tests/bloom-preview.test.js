import test from 'node:test'
import assert from 'node:assert/strict'
import { branch, flowers, initial } from '../src/state.js'
import { sprig } from '../src/garden.js'
import { canBloom } from '../src/custom.js'
import { leafIds } from '../src/arrangements.js'
import { beginBloom, warmBloom } from '../src/bloom-contact.js'
import {
  contactPose,
  previewPetals,
  samplePetals,
} from '../src/bloom-preview.js'
import { arrangeStem } from '../src/placement.js'
import { createHydrangeas } from '../src/hydrangea.js'

function dispose(m) {
  m.geometry.dispose()
  m.material.dispose()
}

function same(actual, expected) {
  const g = actual.geometry
  const ref = expected.geometry
  assert.deepEqual(g.index.array, ref.index.array)
  assert.deepEqual(Object.keys(g.attributes), Object.keys(ref.attributes))
  for (const [name, source] of Object.entries(ref.attributes)) {
    const a = g.attributes[name]
    assert.equal(a.itemSize, source.itemSize)
    assert.equal(a.normalized, source.normalized)
    assert.deepEqual(a.array, source.array, name)
  }
  assert.deepEqual(g.userData.focusHeads, ref.userData.focusHeads)
  assert.deepEqual(g.userData.focusRadii, ref.userData.focusRadii)
  ref.computeBoundingBox()
  ref.computeBoundingSphere()
  assert.deepEqual(g.boundingBox, ref.boundingBox)
  assert.deepEqual(g.boundingSphere, ref.boundingSphere)
}

test('petal previews keep full mesh normals, pigment, picking and pressure samples', () => {
  const p = initial(true)
  for (let type = 0; type < flowers.length; type++) {
    if (!canBloom(type)) continue
    const b = branch(8, type, 24, -17)
    b.removed = leafIds(type, 0).slice(-1)
    b.cut = 3
    const m = sprig({ ...b, bloom: 0.37 })
    for (const bloom of [0, 1.3, 0.67, 1]) {
      const pose = { ...b, bloom }
      const original = sprig(pose)
      const active = previewPetals(m, pose, p)
      if (active) same(m, original)
      else assert.ok([59, 60, 61, 62, 66, 71].includes(type))
      assert.deepEqual(
        contactPose(p, b, bloom),
        samplePetals(b, original.geometry),
      )
      dispose(original)
    }
    dispose(m)
  }
})

test('pressure applied before opening a hydrangea never becomes the new rest shape', () => {
  for (const type of [56, 73]) {
    const p = initial(true)
    const b = branch(1, type, 0, 0)
    p.stems = [b, branch(2, type, 8, 90)]
    const stems = new Map(p.stems.map((stem) => [stem.id, sprig(stem)]))
    for (const stem of p.stems) {
      const m = stems.get(stem.id)
      arrangeStem(stem, m, p)
      m.updateMatrixWorld(true)
    }
    const spring = createHydrangeas()
    const mesh = stems.get(b.id)
    assert.ok(spring.update(p, stems, true, Infinity).mm > 0)
    const expected = sprig({ ...b, bloom: 0.44 })
    assert.ok(previewPetals(mesh, { ...b, bloom: 0.44 }, p))
    same(mesh, expected)
    // A release rebuilds a fresh spring for the committed pose.
    stems.set(b.id, expected)
    arrangeStem(b, expected, p)
    expected.updateMatrixWorld(true)
    spring.update(p, stems, true, Infinity)
    p.stems.pop()
    spring.update(p, stems, true, Infinity)
    same(expected, mesh)
    for (const m of stems.values()) dispose(m)
    dispose(mesh)
  }
})

test('a warmed field follows the pose and position revision of each neighbour', () => {
  const p = initial(true)
  const a = { ...branch(1, 54, 0, 0, 0, 10, -2), bloom: 0 }
  const b = branch(2, 54, 0, 0, 0, 10, 2.5)
  p.stems = [a, b]
  const left = sprig(a)
  const right = sprig(b)
  const get = (s) => (s === a ? left : right)
  const opened = () => beginBloom(p, a, get).solve(1.3, true, true)
  const previous = globalThis.requestIdleCallback
  const jobs = []
  try {
    globalThis.requestIdleCallback = (fn) => jobs.push(fn)
    warmBloom(p, a, get)
    while (jobs.length) jobs.shift()({ timeRemaining: () => 30 })
    const limit = opened()
    assert.equal(limit.value, 0.8)
    assert.deepEqual(opened(), limit)
    b.x += 8
    assert.equal(opened().value, 1.3)
    b.x -= 8
    assert.deepEqual(opened(), limit)
    const position = right.geometry.attributes.position
    const snapshot = position.array.slice()
    position.array.fill(0)
    position.needsUpdate = true
    assert.equal(opened().value, 1.3)
    position.array.set(snapshot)
    position.needsUpdate = true
    assert.deepEqual(opened(), limit)
  } finally {
    if (previous) globalThis.requestIdleCallback = previous
    else delete globalThis.requestIdleCallback
    dispose(left)
    dispose(right)
  }
})
