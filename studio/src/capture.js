import * as T from 'three'
const rad = Math.PI / 180
// Reconstruct the Blender vertical sensor gate. fit is the fraction of
// the drawing buffer's height occupied by the final 3:4 photograph.
export function align(cam, doc, c, aspect, fit = 1) {
  const [a, b, d] = doc.rot
  const rot = new T.Matrix4().set(...a, 0, ...b, 0, ...d, 0, 0, 0, 0, 1)
  const q = new T.Quaternion().setFromRotationMatrix(rot)
  const eye = new T.Vector3(...doc.eye)
  const center = eye.addScaledVector(
    new T.Vector3(...[a[2], b[2], d[2]]),
    -doc.focus,
  )
  center.y += c.lift
  const right = new T.Vector3(d[2], 0, -a[2]).normalize()
  const tilt = new T.Quaternion().setFromAxisAngle(
    right,
    -rad * (c.pitch - doc.camera.pitch),
  )
  const pan = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(0, 1, 0),
    c.yaw * rad,
  )
  cam.quaternion.copy(q).premultiply(tilt).premultiply(pan)
  cam.position
    .set(0, 0, doc.focus / c.zoom)
    .applyQuaternion(cam.quaternion)
    .add(center)
  cam.aspect = aspect
  cam.fov = (2 * Math.atan(doc.sensor / (2 * c.lens * fit))) / rad
  cam.updateProjectionMatrix()
  const m = cam.projectionMatrix
  m.elements[8] = (2 * doc.shift[0] * fit) / aspect
  m.elements[9] = 2 * doc.shift[1] * fit
  cam.projectionMatrixInverse.copy(m).invert()
  cam.updateMatrixWorld()
}
