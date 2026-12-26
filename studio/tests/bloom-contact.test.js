import test from 'node:test'
import assert from 'node:assert/strict'
import { beginBloom, warmBloom } from '../src/bloom-contact.js'
import { sprig } from '../src/garden.js'
import { initial, branch } from '../src/state.js'

function pair(type = 54, x = 2.5, bloom = 0) {
  const p = initial(true)
  p.stems = [
    { ...branch(1, type, 0, 0, 0, 10, -2, 0), bloom },
    branch(2, type, 0, 0, 0, 10, x, 0),
  ]
  return p
}

function trial(p, check) {
  const before = structuredClone(p)
  const meshes = p.stems.map((b) => sprig(b))
  const pos = meshes.map((m) => m.geometry.attributes.position.array.slice())
  const get = (b) => meshes[p.stems.indexOf(b)]
  try {
    check(beginBloom(p, p.stems[0], get))
    assert.deepEqual(p, before)
    meshes.forEach((m, i) => {
      assert.deepEqual(m.geometry.attributes.position.array, pos[i])
      assert.deepEqual(m.position.toArray(), [0, 0, 0])
    })
  } finally {
    for (const m of meshes) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
}

test('opening a close tulip respects warning, soft contact and guard without moving the grip', () => {
  for (const [type, x] of [
    [2, 3.5],
    [54, 2.5],
  ]) {
    trial(pair(type, x), ({ solve }) => {
      const warn = solve(1.3, false, true)
      assert.equal(warn.value, 1.3)
      assert.equal(warn.warning.id, 2)
      assert.equal(warn.limited, false)
      const auto = solve(1.3, true)
      const guard = solve(1.3, true, true)
      assert.ok(guard.limited && auto.limited)
      assert.ok(
        guard.value > 0 && guard.value <= auto.value && auto.value < 1.3,
      )
      assert.equal(guard.warning.id, 2)
      assert.equal(solve(1.3, true, true).value, guard.value)
      assert.equal(solve(0.1, true, true).value, 0.1)
      assert.deepEqual(solve(0, true, true), {
        value: 0,
        limited: false,
        warning: null,
      })
    })
  }
})

test('starting in contact does not lock a flower shut or alter the initial pose', () => {
  trial(pair(54, 2.5, 1.3), ({ solve }) => {
    assert.equal(solve(1.3, true, true).limited, false)
    assert.equal(solve(0, true, true).value, 0)
  })
})

test('unobstructed petals and a single stem keep the whole slider range', () => {
  const p = pair()
  p.stems[1].tilt = 50
  p.stems[1].az = 90
  trial(p, ({ solve }) => {
    for (const value of [1.3, 0.53, 0.01, 1])
      assert.deepEqual(solve(value, true, true), {
        value,
        limited: false,
        warning: null,
      })
  })
  p.stems.pop()
  const unused = () =>
    assert.fail('a single stem must not need any collision meshes')
  assert.equal(
    beginBloom(p, p.stems[0], unused).solve(1.3, true, true).value,
    1.3,
  )
})

test('a gesture can reuse idle samples, with one result for a jump or many events', () => {
  const p = pair()
  const queue = []
  const previous = globalThis.requestIdleCallback
  try {
    globalThis.requestIdleCallback = (fn) => queue.push(fn)
    warmBloom(p, p.stems[0])
    while (queue.length) queue.shift()({ timeRemaining: () => 30 })
  } finally {
    if (previous) globalThis.requestIdleCallback = previous
    else delete globalThis.requestIdleCallback
  }
  trial(p, ({ solve }) => {
    const end = solve(1.3, true, true)
    let last = 0
    for (let i = 0; i <= 130; i++) {
      const result = solve(i / 100, true, true)
      assert.ok(result.value >= last)
      last = result.value
    }
    assert.equal(last, end.value)
  })
})
