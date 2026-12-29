import test from 'node:test'
import assert from 'node:assert/strict'
import { Object3D, PerspectiveCamera, Vector3 } from 'three'
import { demos } from '../src/arrangements.js'
import { align } from '../src/capture.js'
import { pose, sprig } from '../src/garden.js'
import { branch, initial } from '../src/state.js'
import {
  dampPose,
  dragThreshold,
  stemGesture,
  touchGrip,
  worldHit,
} from '../src/gesture.js'

const rect = { left: 132, top: 57, width: 850, height: 838 }
const aspect = rect.width / rect.height
function screen(camera, point) {
  const { x, y } = point.clone().project(camera)
  return [
    rect.left + ((1 + x) * rect.width) / 2,
    rect.top + ((1 - y) * rect.height) / 2,
  ]
}
function cameraAt(yaw) {
  const camera = new PerspectiveCamera(27, aspect, 0.5, 500)
  camera.position.set(138 * Math.sin(yaw), 30, 138 * Math.cos(yaw))
  camera.lookAt(0, 8.6, 0)
  camera.updateMatrixWorld()
  return camera
}

function trackingError(camera, stem, localPoint, mode, scene) {
  const obj = scene === 0 ? sprig(stem) : new Object3D()
  const pivot = pose(stem, obj, true, scene)
  const hit = obj.localToWorld(localPoint.clone())
  const [x, y] = screen(camera, hit)
  const depth = -camera.worldToLocal(hit.clone()).z
  const picked = worldHit(camera, rect, x, y, depth)
  assert.ok(picked.distanceTo(hit) < 1e-6)
  const aim = stemGesture({
    camera,
    rect,
    branch: stem,
    pivot,
    hit: picked,
    mode,
    scene,
  })
  return (dx, dy) => {
    const target = aim(dx, dy)
    assert.equal(target.spin, stem.spin)
    if (mode === 'tilt') assert.equal(target.depth, stem.depth)
    pose({ ...stem, ...target }, obj, true, scene)
    const [xx, yy] = screen(camera, obj.localToWorld(localPoint.clone()))
    return Math.hypot(xx - x - dx, yy - y - dy)
  }
}

for (const doc of demos) {
  test(
    'grabbing a real flower follows the pointer in camera ' + doc.num,
    () => {
      const camera = new PerspectiveCamera(26, aspect, 0.5, 500)
      align(camera, doc, doc.camera, aspect, 0.81)
      const i = { 1: 1, 4: 4, 5: 0 }[doc.num]
      const stem = initial(false, doc.num).stems[i]
      const point = new Vector3(...doc.stems[i].heads[0])
      const mode = doc.num === 4 ? 'tilt' : 'move'
      const measure = trackingError(camera, stem, point, mode, doc.num)
      for (const sign of [1, -1]) {
        const error = measure(25 * sign, 15 * sign)
        assert.ok(error < 1.5, 'pointer error ' + error)
      }
    },
  )
}

test('blank work respects the initial tilt, twist and camera yaw', () => {
  const stem = branch(1, 0, 21, -53, -37, 9, 2, -1)
  const point = new Vector3(2, 36, 3)
  for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const error = trackingError(cameraAt(yaw), stem, point, 'move')(30, -16)
    assert.ok(error < 1, 'pointer error ' + error)
  }
})

test('all 44 loose stems track their curved centre lines from a blank work', () => {
  const drags = [
    [21, 36],
    [21, -36],
    [-21, 36],
    [-21, -36],
    [36, 0],
    [0, 36],
  ]
  for (const s of demos.flatMap((doc) => doc.stems)) {
    const stem = branch(1, s.type, 13, -60, 26)
    const point = new Vector3(...s.heads[0])
    const measure = trackingError(cameraAt(0), stem, point, 'move', 0)
    for (const [dx, dy] of drags) {
      const error = measure(dx, dy)
      assert.ok(error < 1, s.key + ' pointer error ' + error)
    }
  }
})

test('tiny grips stay controllable and pointer motion is reversible', () => {
  const stem = branch(1, 0, 0, 127)
  const pivot = new Vector3()
  const aim = stemGesture({
    camera: cameraAt(0),
    rect,
    branch: stem,
    pivot,
    hit: pivot,
  })
  const first = aim(8, 0)
  assert.ok(first.tilt > 0 && first.tilt < 6)
  assert.ok(aim(300, -125).tilt <= 65)
  let tilt = 0
  for (let i = 8; i <= 720; i += 8) {
    const current = aim(i, 0).tilt
    assert.ok(current >= tilt && current <= 65)
    tilt = current
  }
  assert.deepEqual(aim(0, 0), { tilt: 0, az: 127, depth: 10, spin: 0 })
  assert.deepEqual(aim(8, 0), first)
  assert.ok(dragThreshold('mouse') > 3)
  assert.ok(dragThreshold('touch') > dragThreshold('mouse'))
  assert.ok(dragThreshold('pen') < dragThreshold('touch'))
})

test('twist and insertion isolate their axes and preserve legal limits', () => {
  const stem = branch(1, 0, 12, -74, 179, 10)
  const args = { camera: cameraAt(0), rect, branch: stem, pivot: new Vector3() }
  const spin = stemGesture({ ...args, mode: 'spin' })
  const depth = stemGesture({ ...args, mode: 'depth' })
  assert.deepEqual(spin(14, 200), { tilt: 12, az: -74, spin: -172, depth: 10 })
  assert.deepEqual(depth(14, 200), { tilt: 12, az: -74, spin: 179, depth: 24 })
  assert.equal(depth(14, -200).depth, 1)
})

test('damping is time-based and takes the short arc over the ±180 seam', () => {
  const from = { tilt: 16, az: 178, spin: -179, depth: 7 }
  const to = { tilt: 20, az: -179, spin: 179, depth: 11 }
  const whole = dampPose(from, to, 32)
  const halves = dampPose(dampPose(from, to, 16), to, 16)
  for (const k of Object.keys(from))
    assert.ok(Math.abs(whole[k] - halves[k]) < 1e-8)
  assert.ok(Math.abs(whole.az) >= 178 && Math.abs(whole.spin) >= 179)
  assert.ok(whole.depth > from.depth && whole.depth < to.depth)
  assert.deepEqual(dampPose(from, to, 0), from)
  const halfSpin = dampPose(from, { spin: -169 }, 28 * Math.log(2))
  assert.deepEqual(halfSpin, { ...from, spin: -174 })
  const mid = dampPose(from, { az: -2 }, 28 * Math.log(2))
  assert.ok(mid.tilt < 1e-6)
})

test('sliding the insertion point respects the vessel and never twists the flower', () => {
  const b = branch(1, 12, 22, -12, 15)
  for (const hand of [false, true]) {
    const aim = stemGesture({
      camera: cameraAt(0),
      rect,
      branch: b,
      mode: 'anchor',
      pivot: new Vector3(),
      hand,
    })
    const shifted = aim(120, 0)
    assert.deepEqual(shifted, {
      x: hand ? 1.5 : 4,
      z: 0,
      tilt: 22,
      az: -12,
      spin: 15,
      depth: 10,
    })
    const frame = dampPose(b, shifted, 28 * Math.log(2))
    assert.equal(frame.x, shifted.x / 2)
    assert.equal(frame.z, 0)
    assert.ok(aim(0, 30).z > 0)
  }
})

test('touch solves the first point promptly, then only the newest point per paint', () => {
  const solved = [],
    submitted = []
  const grip = touchGrip(
    (x, y) => {
      solved.push([x, y])
      return { x, y }
    },
    (point) => submitted.push(point),
  )
  assert.equal(dragThreshold('touch'), 11)
  grip.move(12, -1, false, false)
  assert.deepEqual(submitted, [{ x: 12, y: -1 }])
  for (let x = 13; x <= 84; x++) grip.move(x, -x, true, false)
  assert.equal(solved.length, 1)
  grip.flush()
  assert.deepEqual(solved, [
    [12, -1],
    [84, -84],
  ])
  grip.move(54, -40, true, false)
  grip.move(0, 0, true, false)
  // A finger can lift before the next scheduled paint.
  grip.flush()
  grip.flush()
  assert.equal(submitted.length, 3)
  assert.deepEqual(submitted.at(-1), { x: 0, y: 0 })
})

test('touch retains contact paths and a cancelled grip cannot affect its successor', () => {
  const path = []
  const create = () =>
    touchGrip(
      (x, y) => [x, y],
      (point) => path.push(point),
    )
  const grip = create()
  grip.move(12, -2, false, false)
  grip.move(88, 4, true, false)
  const next = create()
  next.flush()
  assert.deepEqual(path, [[12, -2]])
  for (const x of [15, 21, 18, 0]) next.move(x, 0, true, true)
  next.flush()
  assert.deepEqual(path.slice(1), [
    [15, 0],
    [21, 0],
    [18, 0],
    [0, 0],
  ])
})

test('touch damping reduces lag at 60 and 120 Hz without overshooting a limit', () => {
  const from = { tilt: 14, az: 22, spin: 179, depth: 10 }
  const limit = { ...from, depth: 15, spin: -179 }
  const frame = 1000 / 60
  const first = dampPose(from, limit, frame, true)
  const half = dampPose(from, limit, frame / 2, true)
  const twice = dampPose(half, limit, frame / 2, true)
  // Between 70% and 75% of a step at 60 Hz, independent of display rate.
  assert.ok(first.depth > 13.5 && first.depth < 13.75)
  assert.ok(first.depth > dampPose(from, limit, frame).depth)
  assert.ok(first.depth < limit.depth && first.depth > half.depth)
  assert.ok(Math.abs(first.spin) >= 179)
  for (const k of Object.keys(from))
    assert.ok(Math.abs(first[k] - twice[k]) < 1e-8)
  let touch = from,
    mouse = from
  for (let i = 1; i <= 24; i++) {
    const moving = { ...from, depth: 10 + i * 0.2 }
    touch = dampPose(touch, moving, frame, true)
    mouse = dampPose(mouse, moving, frame)
    assert.ok(touch.depth > mouse.depth && touch.depth < moving.depth)
  }
})
