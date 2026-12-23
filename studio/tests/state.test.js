import { test } from 'node:test'
import assert from 'node:assert/strict'
import { check, initial, history } from '../src/state.js'
import { sprig, pose, wrapper, vase } from '../src/garden.js'
test('sample and blank project survive a JSON round trip', () => {
  for (const p of [initial(), initial(true)])
    assert.deepEqual(check(JSON.parse(JSON.stringify(p))), p)
})
test('reject broken references and non-finite transforms', () => {
  for (const mutate of [
    (p) => p.stems.push(p.stems[0]),
    (p) => (p.stems[0].tilt = Infinity),
    (p) => (p.layers[1].mat = 4),
    (p) => (p.camera.bg = 'url(bad)'),
    (p) => (p.layers.length = 9),
    (p) => (p.camera.yaw = NaN),
    (p) => (p.extra = 'wrong'),
  ]) {
    const p = initial()
    mutate(p)
    assert.throws(() => check(p))
  }
})
test('undo restores leaves and redo is cleared by edits', () => {
  const p = initial(),
    h = history(p)
  p.stems[0].removed.push(0)
  h.record(p)
  assert.deepEqual(h.step().stems[0].removed, [])
  assert.deepEqual(h.step(true).stems[0].removed, [0])
  const q = h.step()
  q.hand = !q.hand
  h.record(q)
  assert.equal(h.redo.length, 0)
})
test('every flower and container generates finite geometry', () => {
  const p = initial()
  for (const m of [
    vase(),
    ...wrapper(p).children,
    ...p.stems.map((b) => sprig(b)),
  ]) {
    const pos = m.geometry.attributes.position
    assert.ok(pos.count > 30 && pos.array.every(Number.isFinite))
  }
})
test('switching the holder does not mutate a branch or accumulate drift', () => {
  const b = initial().stems[8],
    orig = structuredClone(b),
    m = sprig(b)
  pose(b, m, false)
  const v = m.position.clone()
  for (let i = 0; i < 10; i++) {
    pose(b, m, true)
    pose(b, m, false)
  }
  assert.deepEqual(b, orig)
  assert.equal(m.position.distanceTo(v), 0)
})
