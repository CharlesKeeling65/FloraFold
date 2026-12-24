import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { dragLimit } from '../src/drag-limit.js'
import { createPlacement } from '../src/placement.js'
import { starter } from '../src/shelf.js'
import { initial } from '../src/state.js'
import { sprig } from '../src/garden.js'

function cached() {
  const cache = new Map()
  return createPlacement((b) => {
    if (!cache.has(b.type)) cache.set(b.type, sprig(b))
    return cache.get(b.type)
  })
}

test('a fast pass cannot skip a sampled band of pressure, reversal exits and rewinds', () => {
  const p = (x) => new Vector3(x, 0, 0)
  const guard = dragLimit(p(0), (v) => Math.max(0, 2 - Math.abs(v.x - 3) * 2))
  const first = guard(p(6))
  const stop = first.point.x
  assert(first.limited && stop > 1 && stop < 2.5)
  const reverse = guard(p(5.5))
  assert(reverse.point.x < stop && !reverse.limited)
  assert.equal(guard(p(0)).point.length(), 0)
})

test('a crowded rose brakes only when explicitly requested, warning keeps the literal pose', () => {
  const p = initial(true)
  p.stems = starter(p)
  const rose = p.stems[0]
  const start = { ...rose, id: 4, az: rose.az + 72 }
  p.stems.push(start)
  const snapshot = structuredClone(p)
  const engine = cached()
  const run = (auto, guard) => {
    const gesture = engine.begin(p, start, 'tilt')
    let result
    for (let az = 72; az >= 28; az -= 1)
      result = gesture.solve({ ...start, az: rose.az + az }, auto, guard)
    assert.deepEqual(
      gesture.solve({ ...start, az: rose.az + 28 }, auto, guard),
      result,
    )
    for (let az = 29; az <= 72; az++) {
      const r = gesture.solve({ ...start, az: rose.az + az }, auto, guard)
      if (az === 72) assert.deepEqual(r.branch, start)
    }
    return result
  }
  const warn = run(false, true),
    light = run(true, false),
    brake = run(true, true)
  assert.equal(warn.shift, 0)
  assert.equal(warn.branch.az, rose.az + 28)
  assert(light.shift <= 1.45 && !light.limited)
  assert(brake.limited && brake.shift > light.shift)
  assert.equal(brake.branch.depth, start.depth)
  assert.equal(brake.branch.spin, start.spin)
  assert.deepEqual(snapshot, p)
})

test('hydrangea and multi-head paths are stable at rest and reversible over identical input', () => {
  const engine = cached()
  for (const [scene, id, az] of [
    [4, 1, -65],
    [1, 13, 86],
    [5, 11, 90],
  ]) {
    const p = initial(false, scene),
      start = p.stems[id - 1]
    const gesture = engine.begin(p, start, 'tilt', 1.2)
    const path = [start]
    for (let i = 1; i <= 24; i++) {
      const raw = { ...start, tilt: i / 3, az }
      const result = gesture.solve(raw, true)
      assert.equal(result.branch.depth, start.depth)
      assert(result.shift <= 1.200001)
      assert.deepEqual(gesture.solve({ ...raw }, true), result)
      path.push(result.branch)
    }
    for (let i = 23; i >= 0; i--) {
      const raw = i ? { ...start, tilt: i / 3, az } : start
      const { branch } = gesture.solve(raw, true)
      assert(Math.abs(branch.tilt - path[i].tilt) < 1e-6)
      assert(Math.abs(branch.az - path[i].az) < 1e-6)
    }
    assert.deepEqual(p, initial(false, scene))
  }
})

test('an unobstructed coalesced event cannot hit a synthetic stop', () => {
  const guard = dragLimit(new Vector3(), () => 0)
  for (const x of [30, 15, -23, 0]) {
    const result = guard(new Vector3(x, 0, 0))
    assert.equal(result.limited, false)
    assert(Math.abs(result.point.x - x) < 1e-6)
  }
})
