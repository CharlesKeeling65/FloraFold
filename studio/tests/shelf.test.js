import { newPlants } from '../src/plant-list.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { cut } from '../src/arrangements.js'
import { check, flowers, history, initial } from '../src/state.js'
import { shelfTypes, starter, starterTypes, nextStem } from '../src/shelf.js'

const types = (role, source = 0, query = '') =>
  shelfTypes(0, source, role, query)

test('role filters keep distinct authored stems, sources and searchable branch codes', () => {
  const all = types('all')
  assert.equal(all.length, flowers.length)
  assert.equal(new Set(all).size, all.length)
  assert.deepEqual(
    [1, 4, 5, 9].map((source) => types('all', source).length),
    [22, 7, 15, 9],
  )
  assert.deepEqual(types('main', 1, ' ｒ１ '), [9])
  assert.deepEqual(types('main', 5, 'R1'), [38])
  assert.deepEqual(types('all', 0, '花4'), types('all', 4))
  assert.deepEqual(types('leaf'), [
    5,
    58,
    64,
    65,
    67,
    68,
    69,
    75,
    77,
    78,
    ...newPlants.filter((d) => d.role === 'leaf').map((d) => d.type),
  ])
  assert.deepEqual(types('leaf', 1), [])
  for (const role of ['main', 'filler']) {
    assert.equal(types(role, 1, '蝴蝶兰').length, 2)
  }
  for (const type of all)
    assert.ok(
      ['main', 'filler', 'leaf'].some((role) => types(role).includes(type)),
    )
  for (const scene of [1, 4, 5]) {
    const base = shelfTypes(scene, 0, 'all', '')
    assert.deepEqual(base, all)
    assert.ok(base.some((t) => cut(t)))
    assert.deepEqual(starter(initial(false, scene)), [])
  }
})

test('a single edit seeds an empty vase or wrap, preserving camera and binding IDs', () => {
  for (const hand of [false, true]) {
    const p = initial(true)
    p.hand = hand
    p.camera.yaw = -150
    const empty = structuredClone(p)
    const h = history(p)
    p.stems.push(...starter(p))
    assert.equal(p.stems.length, 3)
    assert.deepEqual(
      p.stems.map((s) => s.type),
      starterTypes,
    )
    assert.deepEqual(starter(p), [])
    for (const [i, role] of ['main', 'filler', 'leaf'].entries())
      assert.ok(types(role).includes(p.stems[i].type))
    check(p)
    h.record(p)
    assert.deepEqual(h.step(false, p.camera), empty)
    assert.deepEqual(h.step(true, p.camera), p)
  }
})

test('repeated clicks stagger a single specimen without altering existing poses', () => {
  for (const type of [5, 12, 21]) {
    const p = initial(true)
    p.camera.yaw = 163.4
    for (let i = 0; i < 4; i++) p.stems.push(nextStem(p, i + 1, type))
    for (const field of ['az', 'spin', 'depth']) {
      assert.equal(new Set(p.stems.map((s) => s[field])).size, 4)
    }
    p.stems.splice(1, 1)
    const previous = structuredClone(p.stems)
    const next = nextStem(p, 5, type)
    assert.deepEqual(p.stems, previous)
    assert.ok(!previous.some((s) => s.az === next.az))
    p.stems.push(next)
    check(p)
  }
})
