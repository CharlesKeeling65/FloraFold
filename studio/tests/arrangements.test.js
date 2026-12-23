import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { check, initial } from '../src/state.js'
import { demos, formats } from '../src/arrangements.js'
import { align } from '../src/capture.js'
import { portraitMesh } from '../src/portrait.js'
import { pose } from '../src/garden.js'
for (const profile of demos) {
  test('Blender camera, sensor gate and shift for ' + profile.num, () => {
    const cam = new T.PerspectiveCamera(26, 1, 0.5, 500)
    for (const [aspect, fraction] of [
      [0.75, 1],
      [1.9, 0.82],
      [0.55, 0.55 / 0.75],
    ]) {
      align(cam, profile, profile.camera, aspect, fraction)
      for (const [point, [u, v]] of profile.check) {
        const { x, y } = new T.Vector3(...point).project(cam)
        assert.ok(
          Math.hypot(
            600 + (800 * aspect * x) / fraction - u,
            800 - (800 * y) / fraction - v,
          ) < 0.001,
        )
      }
    }
  })
  test('Round-trip and whole-stem alignment for ' + profile.num, () => {
    const p = initial(false, profile.num)
    assert.deepEqual(check(structuredClone(p)), p)
    assert.deepEqual(formats(p), [1200, 1600])
    assert.equal(p.stems.length, { 1: 22, 4: 7, 5: 15 }[profile.num])
    let triangles = 0
    for (let i = 0; i < profile.chunks.length; i++) {
      const m = portraitMesh(profile, i),
        g = m.geometry
      const n = g.attributes.position.count
      assert.ok(g.index.array.every((x) => x < n))
      for (const a of Object.values(g.attributes))
        assert.ok(a.count === n && a.array.every(Number.isFinite))
      triangles += g.index.count / 3
      if (i) {
        pose(p.stems[i - 1], m, true)
        m.updateMatrix()
        assert.ok(m.matrix.equals(new T.Matrix4()))
      }
    }
    assert.equal(triangles, profile.faces)
  })
}
test('Read pre-gallery projects without changing type ids', () => {
  const p = initial(true)
  delete p.scene
  delete p.originalWrap
  assert.deepEqual(check(p), initial(true))
  const q = initial(false, 1)
  q.stems[0].type = initial(false, 4).stems[0].type
  assert.throws(() => check(q))
})
