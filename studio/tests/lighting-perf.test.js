import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sameTargets, warmBudget } from '../src/lighting.js'
import { motionBudget } from '../src/motion.js'

test('only a verified release pose may reuse light from the damping tail', () => {
  const mesh = { userData: {} }
  const t = { mesh, source: {}, matrix: [1, 2, 3], clip: -1.5 }
  assert.equal(sameTargets([t], [{ ...t, matrix: [...t.matrix] }]), true)
  for (const row of [
    [],
    [{ ...t, mesh: { userData: {} } }],
    [{ ...t, source: {} }],
    [{ ...t, clip: 0 }],
    [{ ...t, matrix: [1, 2, 3.1] }],
  ])
    assert.equal(sameTargets([t], row), false)
  mesh.userData.restingPressure = {}
  assert.equal(sameTargets([t], [t]), false)
})

test('the preview budget reacts between gestures only and restores at rest', () => {
  const budget = motionBudget()
  let t = 0
  for (let i = 0; i < 12; i++) assert.equal(budget(true, (t += 36)), 1)
  assert.equal(budget(false, t), 1)
  const ratio = budget(true, (t += 36))
  assert.ok(ratio > 0 && ratio < 1)
  for (let i = 0; i < 12; i++) assert.equal(budget(true, (t += 16)), ratio)
  assert.equal(budget(false, t), 1)
  assert.equal(budget(true, (t += 48)), 1)
})

test('a constrained phone never schedules a speculative second pass', () => {
  assert.equal(warmBudget(1, false), 0)
  assert.equal(warmBudget(6, true), 0)
  assert.ok(warmBudget(2, false) > 0)
  assert.ok(warmBudget(2, false) < warmBudget(16, false))
})
