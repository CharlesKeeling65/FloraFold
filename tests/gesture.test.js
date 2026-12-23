import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { pose, sprig } from '../src/garden.js'
import { branch, flowers } from '../src/state.js'
import {
  dampPose,
  dragThreshold,
  stemGesture,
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
function cameraAt(yaw, pitch = 9) {
  const camera = new PerspectiveCamera(27, aspect, 0.5, 500)
  const t = pitch * (Math.PI / 180),
    distance = 138
  camera.position.set(
    distance * Math.cos(t) * Math.sin(yaw),
    8.6 + distance * Math.sin(t),
    distance * Math.cos(t) * Math.cos(yaw),
  )
  camera.lookAt(0, 8.6, 0)
  camera.updateMatrixWorld()
  return camera
}

function trackingError(camera, stem, obj, localPoint, mode, hand) {
  const pivot = pose(stem, obj, hand)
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
    hand,
  })
  return (dx, dy) => {
    const target = aim(dx, dy)
    assert.equal(target.spin, stem.spin)
    if (mode === 'tilt') assert.equal(target.depth, stem.depth)
    pose({ ...stem, ...target }, obj, hand)
    const [xx, yy] = screen(camera, obj.localToWorld(localPoint.clone()))
    return Math.hypot(xx - x - dx, yy - y - dy)
  }
}

test('all six stems pass through the mouth or binding after trimming and sliding', () => {
  assert.equal(flowers.length, 6)
  for (let type = 0; type < flowers.length; type++) {
    for (const cut of [0, 4.5, 8]) {
      const b = { ...branch(1, type, 43, 129, -67, 10, 4, -3), cut }
      const mesh = sprig(b)
      const positions = mesh.geometry.attributes.position
      // Each tube ring has six vertices and a repeated seam vertex. Locate
      // the centre from the actual mesh, independent of the gesture solver.
      const rings = Array.from({ length: 13 }, (_, i) => {
        const center = new Vector3()
        for (let j = 0; j < 6; j++)
          center.add(new Vector3().fromBufferAttribute(positions, 7 * i + j))
        return center.multiplyScalar(1 / 6)
      })
      for (const depth of [4, 7.25, 10, 15.5, 16]) {
        b.depth = depth
        const i = rings.findIndex((v) => v.y >= depth)
        const lower = rings[i - 1],
          upper = rings[i]
        const center = lower
          .clone()
          .lerp(upper, (depth - lower.y) / (upper.y - lower.y))
        for (const hand of [false, true]) {
          const pivot = pose(b, mesh, hand)
          assert.ok(Math.abs(pivot.length() - (hand ? 1.5 : 4)) < 1e-8)
          assert.equal(pivot.y, 0)
          assert.ok(mesh.localToWorld(center.clone()).distanceTo(pivot) < 1e-5)
          const ray = new Raycaster(
            pivot,
            new Vector3(1, 0, 0).applyQuaternion(mesh.quaternion),
            0,
            0.3,
          )
          assert.ok(ray.intersectObject(mesh, false).length)
        }
      }
    }
  }
})

test('real petal and leaf positions track front and overhead drags after camera rotation', () => {
  for (let type = 0; type < flowers.length; type++) {
    const stem = { ...branch(1, type, 13, -60, 26, 10, 0.7, -0.1), cut: 4.5 }
    const mesh = sprig(stem)
    const vertices = mesh.geometry.attributes.position
    let high = 0
    for (let i = 1; i < vertices.count; i++)
      if (vertices.getY(i) > vertices.getY(high)) high = i
    const point = new Vector3().fromBufferAttribute(vertices, high)
    for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
      for (const [mode, pitch, hand] of [
        ['move', 9, false],
        ['tilt', 74, true],
      ]) {
        const measure = trackingError(
          cameraAt(yaw, pitch),
          stem,
          mesh,
          point,
          mode,
          hand,
        )
        for (const [dx, dy] of [
          [21, 36],
          [-21, 36],
          [21, -36],
          [-21, -36],
          [36, 0],
          [0, 36],
        ]) {
          const error = measure(dx, dy)
          assert.ok(
            error < 1,
            [type, yaw, mode, dx, dy, 'pointer error', error].join(' '),
          )
        }
      }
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
  assert.deepEqual(depth(14, 200), { tilt: 12, az: -74, spin: 179, depth: 16 })
  assert.equal(depth(14, -200).depth, 4)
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
  const b = branch(1, 2, 22, -12, 15)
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

test('anchor slides use the rotated camera axes and damp each offset independently', () => {
  const b = branch(1, 4, 23, 54, -27, 7, 0.5, 0.25)
  const mesh = sprig(b)
  const aim = stemGesture({
    camera: cameraAt(Math.PI / 2),
    rect,
    branch: b,
    mode: 'anchor',
    pivot: pose(b, mesh, false),
    hand: false,
  })
  const right = aim(13, 0)
  assert.ok(right.z < b.z)
  assert.equal(right.x, b.x)
  const forward = aim(0, 12)
  assert.ok(forward.x > b.x)
  assert.equal(forward.z, b.z)
  assert.deepEqual(aim(0, 0), dampPose(b, right, 0))
  for (const k of ['tilt', 'az', 'depth', 'spin']) {
    assert.equal(right[k], b[k])
    assert.equal(forward[k], b[k])
  }
  const halfway = dampPose(b, { x: 1.5 }, 28 * Math.log(2))
  assert.equal(halfway.x, 1)
  assert.equal(halfway.z, b.z)
})
