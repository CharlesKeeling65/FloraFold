import { test } from 'node:test'
import assert from 'node:assert/strict'
import { meter } from '../src/optics.js'
import {
  check,
  initial,
  history,
  examples,
  branch,
  flowers,
  maxBranches,
} from '../src/state.js'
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
  const original = [...p.stems[0].removed]
  p.stems[0].removed.push(3)
  h.record(p)
  assert.deepEqual(h.step().stems[0].removed, original)
  assert.deepEqual(h.step(true).stems[0].removed, [...original, 3])
  const q = h.step()
  q.hand = true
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

test('each gallery entry opens as a separate editable project', () => {
  assert.equal(new Set(examples.map(({ hash }) => hash)).size, examples.length)
  for (const [index, entry] of examples.entries()) {
    const project = initial(false, index)
    assert.equal(project.title, entry.title)
    assert.equal(project.hand, entry.hand)
    assert.deepEqual(check(JSON.parse(JSON.stringify(project))), project)
    project.stems.length = 0
    assert.equal(initial(false, index).stems.length, entry.poses.length)
  }
})

test('legacy projects gain automatic exposure and rounded pitch', () => {
  const old = initial()
  for (const key of ['manual', 'iso', 'shutter', 'lift']) delete old.camera[key]
  old.camera.pitch = 8.999999
  assert.deepEqual(check(old), initial())
  const c = old.camera
  assert.deepEqual(meter(c), { shutter: 125, gain: 1 })
  c.ev = 1
  assert.equal(meter(c).gain, 2)
  c.manual = true
  c.shutter = 250
  assert.equal(meter(c).gain, 0.5)
  c.iso = 200
  assert.equal(meter(c).gain, 1)
})

test('project limits and catalog references are validated before opening', () => {
  const full = initial(true)
  full.stems = Array.from({ length: maxBranches }, (_, i) =>
    branch(i + 1, i % flowers.length),
  )
  check(full)
  full.stems.push(branch(maxBranches + 1, 1))
  assert.throws(() => check(full))
  for (const change of [
    (p) => (p.stems[0].type = flowers.length),
    (p) => (p.stems[0].removed = [0, 0]),
    (p) => (p.stems[0].removed = [3]),
    (p) => (p.camera.shutter = 0),
    (p) => (p.camera.iso = 99),
    (p) => (p.camera.lift = 100),
    (p) => (p.camera.manual = 'false'),
    (p) => (p.camera.model = 'unsupported'),
  ]) {
    const project = initial()
    change(project)
    assert.throws(() => check(project))
  }
})
