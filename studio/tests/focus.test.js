import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Object3D, PerspectiveCamera, Vector3 } from 'three'
import { localTarget, targetPosition, autofocus } from '../src/autofocus.js'
import { focusRange, focusBand, groupFocus } from '../src/focus.js'
import { initial, branch, check, stops } from '../src/state.js'

const c = { ...initial(true).camera, focus: 120.24, aperture: 1.8 }
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.001, [a, b].join(' vs '))

test('the focus lab 2-pixel criterion is evaluated in real centimetres and at the original scale', () => {
  const range = focusRange(c)
  close(range.near, 117.3197)
  close(range.far, 123.3094)
  assert.equal(focusBand(115, range), 'front')
  assert.equal(focusBand(range.near, range), 'sharp')
  assert.equal(focusBand(range.far, range), 'sharp')
  assert.equal(focusBand(130, range), 'back')
  assert.equal(focusBand(130, focusRange({ ...c, nativeDOF: true })), 'sharp')
  assert.equal(focusRange({ ...c, focus: 0 }), null)
  assert.equal(
    focusRange({ ...c, nativeDOF: true, aperture: 16 }).far,
    Infinity,
  )
})

test('balance the near and far samples and choose the widest adequate stop', () => {
  const samples = [140.03, 120.24, 124.79]
  const setting = groupFocus(samples, c, 24, stops)
  close(setting.focus, 129.3826)
  assert.equal(setting.aperture, 5.6)
  const result = focusRange({ ...c, ...setting })
  assert.ok(samples.every((z) => focusBand(z, result) === 'sharp'))
  assert.ok(
    samples.some(
      (z) =>
        focusBand(z, focusRange({ ...c, ...setting, aperture: 4 })) !== 'sharp',
    ),
  )
  assert.equal(
    groupFocus(samples, { ...c, aperture: 11 }, 24, stops).aperture,
    11,
  )
  assert.equal(groupFocus([], c, 24, stops), null)
  const limit = groupFocus([35, 250], c, 24, stops)
  assert.equal(limit.aperture, 16)
  assert.equal(focusBand(35, focusRange({ ...c, ...limit })), 'front')
})

test('old saves keep their focal distance and invalid target bindings fail before rendering', () => {
  const doc = initial(false, 1)
  delete doc.camera.focusMode
  delete doc.camera.target
  const old = doc.camera.focus
  check(doc)
  assert.equal(doc.camera.focus, old)
  assert.equal(doc.camera.focusMode, 'single')
  const stem = doc.stems[0]
  const t = { id: stem.id, type: stem.type, cut: 0, point: [0, 12, 0] }
  Object.assign(doc.camera, { focusMode: 'track', target: t })
  assert.deepEqual(check(structuredClone(doc)), doc)
  for (const target of [
    null,
    { ...t, id: 999 },
    { ...t, type: -1 },
    { ...t, point: [0, NaN, 0] },
    { ...t, cut: 10 },
    { ...t, point: [1] },
  ])
    assert.throws(() => check({ ...doc, camera: { ...doc.camera, target } }))
  assert.throws(() =>
    check({ ...doc, camera: { ...doc.camera, focusMode: 'group' } }),
  )
  doc.stems.shift()
  assert.throws(() => check(doc))
})

test('a material point follows translation, spin and tilt with scene-dependent trimming', () => {
  const m = new Object3D()
  m.scale.setScalar(0.73)
  m.rotation.set(0.51, -0.3, 1)
  const spot = new Vector3(1.3, 26, 2.7)
  const b = branch(4, 6)
  const first = m.localToWorld(spot.clone())
  const t = localTarget(b, m, first)
  assert.ok(targetPosition(t, m, b).distanceTo(first) < 1e-8)
  m.position.set(1, -3, 5)
  m.rotation.set(0.22, 1.45, 0.1)
  assert.ok(
    targetPosition(t, m, { ...b, cut: 4 }).distanceTo(
      m.localToWorld(spot.clone()),
    ) < 1e-8,
  )
  assert.ok(
    targetPosition({ ...t, type: 2 }, m, { ...b, type: 2, cut: 4 }).distanceTo(
      m.localToWorld(new Vector3(1.3, 22, 2.7)),
    ) < 1e-8,
  )
})

test('the meter deduplicates the same visible pixel and reprojects the tracked point while moving', () => {
  const cam = new PerspectiveCamera(45, 1, 0.5, 500)
  cam.updateMatrixWorld()
  const mesh = new Object3D()
  const width = 101,
    height = 101
  const pixels = new Uint8Array(width * height * 4)
  pixels.set([1, 31, 64, 255], 4 * (50 * width + 50)) // 80.00 cm
  let reads = 0
  const selector = {
    map() {
      reads++
      return { width, height, pixels, ids: [null, 4] }
    },
    pick(_e, depth) {
      return depth ? 80 : 4
    },
  }
  const canvas = {
    width,
    height,
    getBoundingClientRect: () => ({ left: 0, top: 0, width, height }),
  }
  const af = autofocus(canvas, cam, new Map([[4, mesh]]), selector)
  const p = initial(true)
  p.stems = [branch(4, 6)]
  const heads = [80, 85].map((z) => [4, new Vector3(0, 0, -z), 3.2])
  Object.assign(p.camera, { focusMode: 'group', focus: 100 })
  close(af.update(p, heads, 1, null, 'a', false, true).focus, 80)
  assert.equal(af.info.total, 1)
  const hit = af.hit({ clientX: 50, clientY: 50 })
  Object.assign(p.camera, { focusMode: 'track', target: hit.target })
  mesh.position.z = 10
  close(af.update(p, heads, 1, null, 'b', 'camera', true).focus, 70)
  assert.equal(reads, 1)
  p.camera.focusMode = 'single'
  close(af.update(p, heads, 1, null, 'b', false, true).focus, 100)
  assert.equal(af.info.target.visible, false)
})
