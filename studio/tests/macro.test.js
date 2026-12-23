import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { align } from '../src/capture.js'
import { layout } from '../src/arrangements.js'
import { portraitMesh } from '../src/portrait.js'
import { giftHeads, giftSubjects, macroCamera } from '../src/macro.js'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b)

test('the detail shot keeps the original sensor shift, scale and depth', () => {
  const cam = new PerspectiveCamera(30, 1, 0.5, 500)
  const shifted = layout(5)
  for (const doc of [null, shifted]) {
    if (doc) align(cam, doc, doc.camera, 0.75)
    const old = cam.projectionMatrix.clone()
    const target = { u: 0.62, v: 0.28, depth: 120 }
    const detail = macroCamera(cam, target)
    const centre = new Vector3(
      2 * target.u - 1,
      1 - 2 * target.v,
      0.8,
    ).unproject(cam)
    const pt = centre.clone().project(detail)
    close(pt.x, 0)
    close(pt.y, 0)
    close(pt.z, 0.8)
    close(pt.unproject(detail).distanceTo(centre), 0)
    const m = detail.projectionMatrix.elements
    close(m[0], m[5])
    close(m[0], old.elements[0] * 3)
    close(Math.tan((detail.fov * Math.PI) / 360), 1 / m[5])
    assert.ok(cam.projectionMatrix.equals(old))
  }
})

test('close-up framing keeps the crop on the photograph and bounds zoom', () => {
  const cam = new PerspectiveCamera(38, 0.75, 0.5, 500)
  for (const [zoom, bounded] of [
    [0.2, 1.4],
    [2, 2],
    [7, 6],
  ]) {
    const detail = macroCamera(cam, { u: 0, v: 1, depth: 20 }, zoom)
    const topRight = new Vector3(1, 1, 0).unproject(detail).project(cam)
    close(topRight.x, 2 / bounded - 1)
    close(topRight.y, 1.5 / bounded - 1)
    const bottomLeft = new Vector3(-1, -1, 0).unproject(detail).project(cam)
    close(bottomLeft.x, -1)
    close(bottomLeft.y, -1)
  }
  for (const invalid of [{ depth: 0 }, { u: 1.1 }, { v: NaN }]) {
    assert.throws(
      () => macroCamera(cam, { u: 0.5, v: 0.5, depth: 10, ...invalid }),
      RangeError,
    )
  }
})

test('choose the visible focus target first and never leak local mesh points', () => {
  const point = (id, type, u) => ({
    id,
    target: { type, point: [1, 2, 3] },
    name: 'test',
    u,
    v: 0.44,
    depth: 120,
  })
  const rose = point(1, 12, 0.38)
  const spike = point(2, 21, 0.5)
  const leaf = { ...point(3, 5, 0.5), foliage: true }
  const samples = [spike, rose, leaf]
  const hidden = giftSubjects(samples, { ...leaf, visible: false })
  assert.deepEqual(
    hidden.map((p) => p.id),
    [1, 2],
  )
  const shown = giftSubjects(samples, { ...spike, visible: true })
  assert.deepEqual(
    shown.map((p) => p.id),
    [2, 1],
  )
  assert.equal(shown[0].tracked, true)
  assert.equal('target' in shown[0], false)
  assert.ok(giftSubjects([leaf])[0].foliage)
  assert.deepEqual(giftSubjects([]), [])
  assert.deepEqual(samples, [spike, rose, leaf])
})

test('the hydrangea head radius comes from petals without changing the editing meter', () => {
  const doc = layout(4)
  const mesh = portraitMesh(doc, 3)
  const centre = new Vector3(...doc.stems[2].heads[0])
  const heads = [[3, centre, 2.6]]
  const meshes = new Map([[3, mesh]])
  const [measured] = giftHeads(heads, meshes)
  assert.ok(measured[2] > 8 && measured[2] < 13)
  assert.equal(heads[0][2], 2.6)
  mesh.scale.setScalar(0.5)
  mesh.updateMatrixWorld()
  centre.multiplyScalar(0.5)
  close(giftHeads(heads, meshes)[0][2], measured[2] * 0.5)
  assert.equal(giftHeads([...heads, ...heads], meshes)[0][2], 2.6)
})
