import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, check, branch, flowers } from '../src/state.js'
import { sprig, pose } from '../src/garden.js'
import { specimen } from '../src/models.js'
import { meter } from '../src/optics.js'
import { Vector3 } from 'three'

test('three specimens keep indexed, finite geometry, colors and real flower counts', () => {
  for (const type of [6, 7, 8]) {
    const data = specimen(type)
    assert.equal(data.heads.length, type === 8 ? 5 : 1)
    const mesh = sprig(branch(1, type)),
      g = mesh.geometry
    assert.equal(g.index.count, 3 * data.after)
    assert.ok(data.after < data.before * 0.25)
    for (const attr of Object.values(g.attributes)) {
      assert.ok(attr.array.every(Number.isFinite))
      assert.equal(attr.count, g.attributes.position.count)
    }
    assert.ok(g.index.array.every((i) => i < g.attributes.position.count))
  }
})
test('trim at each pivot and remove complete leaf groups', () => {
  for (const type of [6, 7, 8]) {
    const b = branch(1, type),
      m = sprig(b)
    for (const depth of [4, 11, 16]) {
      b.depth = depth
      b.cut = 8
      const v = pose(b, m, false)
      const [x, z] = specimen(type).spine[depth + 8]
      assert.ok(
        m.localToWorld(new Vector3(x, depth + 8, z)).distanceTo(v) < 1e-6,
      )
    }
    for (const i of new Set(
      specimen(type)
        .parts.map((p) => p.leaf)
        .filter((n) => n >= 0),
    )) {
      b.removed = [i]
      assert.ok(sprig(b).geometry.index.count < m.geometry.index.count)
    }
  }
})
test('legacy camera values migrate, pitch rounds and invalid settings fail', () => {
  const p = initial()
  for (const k of ['manual', 'iso', 'shutter', 'lift']) delete p.camera[k]
  p.camera.pitch = 9.999999999999
  assert.equal(check(p).camera.pitch, 10)
  assert.equal(p.camera.iso, 100)
  for (const [k, v] of [
    ['aperture', 0],
    ['manual', 1],
    ['iso', Infinity],
    ['shutter', 0],
  ]) {
    const q = structuredClone(p)
    q.camera[k] = v
    assert.throws(() => check(q))
  }
  p.stems[0].type = flowers.length
  assert.throws(() => check(p))
})
test('manual exposure obeys shutter, aperture and ISO, A mode meters automatically', () => {
  const c = initial(true).camera
  assert.deepEqual(meter(c), { gain: 1, shutter: 125 })
  c.aperture = 2.8
  assert.deepEqual(meter(c), { gain: 1, shutter: 500 })
  c.manual = true
  assert.equal(meter(c).gain, 4)
  c.shutter = 500
  assert.equal(meter(c).gain, 1)
  c.iso = 200
  assert.equal(meter(c).gain, 2)
})
