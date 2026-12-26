import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  check,
  history,
  serializeProject,
  branch,
} from '../src/state.js'

test('paper relief belongs to the gesture, not to every bouquet or the global mode', () => {
  const doc = initial(true)
  const legacy = JSON.stringify(doc)
  assert.equal(serializeProject(check(JSON.parse(legacy))), legacy)
  const before = structuredClone(doc)
  const edits = history(doc)
  doc.hand = true
  doc.stems.push(branch(1, 55))
  doc.drape = true
  edits.record(doc)
  assert.deepEqual(edits.step(), before)
  const restored = edits.step(true)
  assert.deepEqual(check(JSON.parse(serializeProject(restored))), doc)
  for (const state of [
    { drape: 1 },
    { drape: [] },
    { drape: {} },
    { drape: 'true' },
    { hand: false },
    { layers: [] },
    { stems: [] },
    { originalWrap: true, scene: 1 },
  ])
    assert.throws(() => check({ ...doc, ...state }))
})
