import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, branch, check } from '../src/state.js'
import { createPlacement } from '../src/placement.js'
import { nextStem } from '../src/shelf.js'
import { sprig } from '../src/garden.js'

// Advance the absolute gesture, never feeding the solver's correction back.
function sweep(session, start, end, guard = false) {
  let last = start,
    result
  for (let tilt = start.tilt - 1; tilt >= end; tilt--) {
    result = session.solve({ ...start, tilt }, true, guard)
    assert.ok(Math.abs(result.branch.tilt - last.tilt) < 2)
    last = result.branch
  }
  return result
}

test('a large leaf beside a spray is detected, reversible and never cut', () => {
  const p = initial(true)
  const b = branch(2, 55, 41, 90, 0, 10)
  p.stems = [branch(1, 68, 0, 0, 0, 10), b]
  const snapshot = structuredClone(p)
  const e = createPlacement()
  const raw = { ...b, tilt: 8 }
  for (const kind of ['move', 'tilt', 'drop']) {
    const session = e.begin(p, b, kind, 1.2)
    const w = session.solve(raw, false)
    assert.equal(w.warning?.id, 1)
    assert.equal(w.warning.leaf, true)
    assert.equal(w.warning.otherStem, true)
    assert.deepEqual(w.branch, raw)
    const a = kind === 'drop' ? session.solve(raw, true) : sweep(session, b, 8)
    assert.ok(a.shift > 0 && a.shift <= (kind === 'drop' ? 0.5 : 1.2))
    assert.deepEqual(a.branch.removed, [])
    if (kind !== 'drop') assert.deepEqual(session.solve(b, true).branch, b)
  }
  assert.deepEqual(p, snapshot)
})

test('the inclination slider approaches a dense hydrangea along the requested axis only', () => {
  const p = initial(true)
  const b = branch(2, 56, 41, 90, 0, 10)
  p.stems = [branch(1, 55, 0, 0, 0, 10), b]
  for (const guard of [false, true]) {
    const session = createPlacement().begin(p, b, 'incline', 1.2)
    const raw = { ...b, tilt: 16 }
    assert.deepEqual(session.solve(raw, false, guard).branch, raw)
    const a = sweep(session, b, 16, guard)
    assert.ok(a.branch.tilt > raw.tilt)
    assert.deepEqual(a.branch, { ...raw, tilt: a.branch.tilt })
    assert.deepEqual(session.solve(raw, true, guard), a)
    assert.deepEqual(session.solve(b, true, guard).branch, b)
  }
})

test('repeated palette additions can seek a second opening without displacing settled branches', () => {
  const p = initial(true)
  const e = createPlacement()
  for (const type of [73, 73, 73, 72, 72, 72, 73]) {
    const snapshot = structuredClone(p)
    const b = nextStem(p, p.stems.length + 1, type)
    const session = e.begin(p, b, 'add')
    const w = session.solve(b, false)
    const a = session.solve(b, true)
    assert.ok(a.shift <= 11.5)
    assert.ok(a.score <= w.score)
    assert.deepEqual(p, snapshot)
    if (p.stems.length === 6) assert.ok(a.score < w.score * 0.25)
    p.stems.push(a.branch)
  }
  check(p)
})

test('leaf-only cuttings use bounded samples without a petal volume or foliage-on-foliage warnings', () => {
  const p = initial(true)
  const e = createPlacement()
  for (const t of [5, 58, 64, 65, 67, 68, 69]) {
    const b = branch(2, t)
    const prepared = e.prepare(b, sprig(b))
    assert.ok(prepared.leaves.length > 0 && prepared.leaves.length <= 257 * 3)
    assert.equal(prepared.field, undefined)
    p.stems = [{ ...b, id: 1 }]
    const result = e.begin(p, b, 'copy').solve(b, true)
    assert.equal(result.warning, null)
    assert.equal(result.shift, 0)
  }
})
