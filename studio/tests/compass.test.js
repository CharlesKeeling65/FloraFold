import test from 'node:test'
import assert from 'node:assert/strict'
import { Object3D, PerspectiveCamera, Vector3 } from 'three'
import { dialPoint, dialPose, heading, referencePose } from '../src/compass.js'
import { cut, demos } from '../src/arrangements.js'
import { align } from '../src/capture.js'
import { pose } from '../src/garden.js'
import { initial, branch, check } from '../src/state.js'

test('moving the dial preserves axial spin, insertion and the pole at zero inclination', () => {
  const p = initial(true)
  const b = branch(1, 7, 25, 179.8, -28.3, 8.7)
  p.stems.push(b)
  for (const yaw of [-180, -141.3, 0, 83.6, 179.9]) {
    p.camera.yaw = yaw
    const { x, y } = dialPoint(b, heading(p))
    assert.deepEqual(dialPose(x, y, heading(p), 0), { tilt: 25, az: 179.8 })
    assert.deepEqual(dialPose(0, 0, heading(p), b.az), { tilt: 0, az: b.az })
    Object.assign(b, dialPose(1.3, 0.24, heading(p), b.az))
    assert.equal(b.tilt, 65)
    assert.equal(b.spin, -28.3)
    assert.equal(b.depth, 8.7)
    check(p)
    Object.assign(b, { tilt: 25, az: 179.8 })
  }
})

test('the bottom edge faces the viewer, including at the azimuth seam', () => {
  assert.equal(dialPose(0, 1, 45, 0).az, 45)
  assert.equal(dialPose(1, 0, 145, 0).az, -125)
  assert.equal(dialPose(-1, 0, -145, 0).az, 125)
  assert.equal(dialPose(0, -1, -90, 0).az, 90)
  const ref = branch(2, 9, 14, 6)
  assert.deepEqual(referencePose(branch(1, 7), ref, 0), ref)
})

function authoredDirection(b, scene) {
  const s = cut(b.type)
  const axis = new Vector3()
  for (const h of s.heads) axis.add(new Vector3(...h))
  axis.divideScalar(s.heads.length).sub(new Vector3(...s.base))
  const mesh = new Object3D()
  pose(b, mesh, true, scene)
  return axis.applyQuaternion(mesh.quaternion).normalize()
}

for (const d of demos) {
  test(
    'dial and reference dots follow the actual pose of bouquet ' + d.num,
    () => {
      const p = initial(false, d.num)
      const cam = new PerspectiveCamera()
      p.camera.yaw = 74
      align(cam, d, p.camera, 1)
      const xAxis = new Vector3(1, 0, 0).applyQuaternion(cam.quaternion)
      const along = dialPoint({ tilt: 65, az: heading(p) + 90 }, heading(p))
      assert.ok(Math.abs(along.x - 1) < 1e-7)
      assert.ok(
        Math.abs((Math.atan2(-xAxis.z, xAxis.x) * 180) / Math.PI - heading(p)) <
          1e-4,
      )
      const selected = p.stems[0]
      selected.spin = 28
      for (const other of p.stems.slice(1)) {
        Object.assign(other, { spin: -9, tilt: 14, az: 75 })
        const ref = referencePose(selected, other, p.scene)
        const actual = authoredDirection({ ...selected, ...ref }, p.scene)
        assert.ok(actual.distanceTo(authoredDirection(other, p.scene)) < 1e-6)
        const point = dialPoint(ref, heading(p))
        assert.ok(Math.hypot(point.x, point.y) <= 1.00001)
      }
      assert.equal(selected.tilt, 0)
    },
  )
}
