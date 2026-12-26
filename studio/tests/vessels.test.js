import test from 'node:test'
import assert from 'node:assert/strict'
import { holderFor } from '../src/containers.js'
import { sprig } from '../src/garden.js'
import { arrangeStem, mouth } from '../src/placement.js'
import { openProject } from '../src/recipe.js'
import { branch, history, initial, serializeProject } from '../src/state.js'
import {
  chooseVessel,
  vesselCategory,
  vesselSizes,
  vesselVariant,
} from '../src/vessels.js'

test('vase sizes change the lip, body and pivot, preserving the base and edited stem', () => {
  const p = initial(true)
  const b = branch(1, 66, 8, 30, 0, 10, 11, 0)
  p.stems.push(b)
  const m = sprig(b)
  let previous = 0
  for (const key of ['slim', 'vase', 'wide']) {
    chooseVessel(p, key)
    const { geometry } = holderFor(p)
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox
    assert.ok(Math.abs(min.y + 17) < 0.1)
    assert.ok(Math.abs(max.y) < 0.2)
    assert.ok(max.x > previous)
    previous = max.x
    const pos = geometry.attributes.position
    let lip = 100
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(pos.getY(i)) < 0.001)
        lip = Math.min(lip, Math.hypot(pos.getX(i), pos.getZ(i)))
    }
    const pivot = arrangeStem(b, m, p)
    assert.ok(mouth(p) < lip)
    assert.ok(pivot.x < lip + 0.01)
    assert.equal(b.x, 11)
    const file = JSON.parse(serializeProject(p))
    assert.deepEqual(openProject(file), p)
    if (key !== 'vase') assert.throws(() => openProject({ ...file, hand: true }))
  }
})

test('all original and free supports retain wrapping data and undo category + size once', () => {
  for (const scene of [0, 1, 4, 5]) {
    const p = initial(!scene, scene)
    const before = structuredClone(p)
    const undo = history(p)
    chooseVessel(p, 'large')
    undo.record(p)
    chooseVessel(p, 'small')
    undo.record(p, true)
    assert.equal(undo.undo.length, 1)
    assert.deepEqual(undo.step(), before)
    assert.deepEqual(undo.step(true), p)
    for (const category of ['vase', 'basket', 'bouquet']) {
      const items = vesselSizes(category, scene)
      if (category === 'bouquet')
        assert.equal(items.some(([k]) => k === 'original'), !!scene)
      for (const [variant] of items) {
        chooseVessel(p, variant)
        const copy = openProject(JSON.parse(serializeProject(p)))
        assert.equal(vesselVariant(copy), variant)
        assert.equal(vesselCategory(copy), category)
        assert.deepEqual(copy.stems, before.stems)
        assert.deepEqual(copy.layers, before.layers)
        assert.equal(copy.silk, before.silk)
      }
    }
  }
})
