import { newPlants } from '../src/plant-list.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compose, catalogue, openProject } from '../src/recipe.js'
import { initial, check } from '../src/state.js'
import { starter } from '../src/shelf.js'
const sample = JSON.parse(
  readFileSync(new URL('../../recipes/first-three.json', import.meta.url)),
)
test('source-qualified codes unambiguously select each cutting', () => {
  assert.equal(
    new Set(catalogue.map((x) => x.asset)).size,
    85 + newPlants.length,
  )
  for (const { asset, type } of catalogue) {
    const doc = compose({ ...sample, stems: [{ asset }] })
    assert.equal(doc.stems[0].type, type)
    assert.deepEqual(openProject(JSON.parse(JSON.stringify(doc))), doc)
  }
  assert.deepEqual(compose(sample).stems, starter(initial(true)))
})
test('editable free recipe keeps ordering, papers, trim and lens with independent duplicates', () => {
  const copy = { asset: 'F5-W1', depth: 12, cut: 2 }
  const d = compose({
    ...sample,
    hand: true,
    stems: [copy, copy, { asset: 'F4-H1' }],
    layers: [{ mat: 2, color: '#aaaabb' }],
    camera: { lens: 85 },
  })
  assert.equal(d.camera.lens, 85)
  assert.notEqual(d.stems[0].id, d.stems[1].id)
  assert.notEqual(d.stems[0].az, d.stems[1].az)
  assert.deepEqual(d, check(JSON.parse(JSON.stringify(d))))
})
test('invalid or ambiguous imports fail before editor replacement', () => {
  for (const b of [
    { asset: 'R1' },
    { asset: 'B08', removed: [0] },
    { asset: 'B05', id: 2 },
    { asset: 'B05', tilt: 66 },
    { asset: 'B05', removed: [0, 0] },
  ])
    assert.throws(() => compose({ ...sample, stems: [b] }))
  for (const change of [
    { hand: 1 },
    { stems: [] },
    { stems: Array(33).fill(sample.stems[0]) },
    { camera: { lens: 91 } },
    { photo: 'extra' },
    { camera: { yaw: NaN } },
  ])
    assert.throws(() => compose({ ...sample, ...change }))
})
