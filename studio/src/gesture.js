import { Matrix4, Quaternion, Vector3 } from 'three'
import { clamp, tenths } from './state.js'
import { gripPoint } from './garden.js'

const rad = Math.PI / 180
const up = new Vector3(0, 1, 0)
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180
const pose = ({ tilt, az, depth, spin }) => ({ tilt, az, depth, spin })

export function dragThreshold(pointerType) {
  return pointerType === 'touch' ? 11 : pointerType === 'pen' ? 5 : 6
}

// A touch controller may report multiple absolute positions between paints.
// Use the existing damping frame to drain these, never an extra RAF. Automatic
// avoidance must keep every point because it integrates the path of contact.
export function touchGrip(aim, submit) {
  let x,
    y,
    pending = false
  function flush() {
    if (!pending) return
    pending = false
    submit(aim(x, y))
  }
  return {
    move(dx, dy, framePending, automatic) {
      x = dx
      y = dy
      pending = true
      if (!framePending || automatic) flush()
    },
    flush,
  }
}

// Picking outputs positive camera-space depth. Unproject the CSS pixel using
// the real sensor gate, including any off-axis shift in a Blender preset.
export function worldHit(camera, rect, x, y, depth) {
  if (!(depth > 0 && Number.isFinite(depth) && rect.width && rect.height))
    return
  const ray = new Vector3(
    (2 * (x - rect.left)) / rect.width - 1,
    1 - (2 * (y - rect.top)) / rect.height,
    0,
  ).applyMatrix4(camera.projectionMatrixInverse)
  return ray.multiplyScalar(-depth / ray.z).applyMatrix4(camera.matrixWorld)
}

// The two components of the swing are continuous through an upright stem.
// Filtering azimuth directly would make the flower orbit on a side-to-side drag.
function swing({ tilt, az }) {
  return [tilt * Math.sin(az * rad), tilt * Math.cos(az * rad)]
}

export function dampPose(current, target, dtMs, touch = false) {
  const from = pose(current)
  const to = pose({ ...from, ...target })
  if (!(dtMs > 0)) return from
  // Direct manipulation responds in about one 60 Hz frame. The filter stays
  // exponential even at 120 Hz and never predicts past a pressure limit.
  const fraction = -Math.expm1(-dtMs / (touch ? 17 : 28))
  const mix = (a, b) => a + fraction * (b - a)
  const angle = (a, b) => (a === b ? a : wrap(a + fraction * wrap(b - a)))
  const depth = mix(from.depth, to.depth),
    spin = angle(from.spin, to.spin)
  const offset =
    target.x !== undefined && current.x !== undefined
      ? { x: mix(current.x, target.x), z: mix(current.z, target.z) }
      : {}
  if (from.az === to.az)
    return {
      tilt: mix(from.tilt, to.tilt),
      az: from.az,
      depth,
      spin,
      ...offset,
    }
  const [x, z] = swing(from)
  const [tx, tz] = swing(to)
  const sx = mix(x, tx),
    sz = mix(z, tz)
  const tilt = Math.hypot(sx, sz)
  const az = tilt > 1e-6 ? Math.atan2(sx, sz) / rad : angle(from.az, to.az)
  return {
    tilt: Math.min(65, tilt),
    az,
    depth,
    spin,
    ...offset,
  }
}

// Capture one immutable grip and camera at pointerdown. The caller passes
// total CSS-pixel displacement so lost/coalesced events cannot accumulate drift.
export function stemGesture({
  camera,
  rect,
  branch,
  pivot,
  hit,
  scene,
  hand,
  anchorRadius,
  mode = 'tilt',
}) {
  const start = pose(branch)
  const { width, height } = rect
  if (mode === 'spin') {
    const turn = clamp(Math.min(width, height) * 0.68, 280, 560)
    return (dx) => ({
      ...start,
      spin: dx ? tenths(wrap(start.spin + (360 * dx) / turn)) : start.spin,
    })
  }

  const grip = pivot.clone()
  const [initialX, initialZ] = swing(start).map((v) => v * rad)
  const direction = new Vector3()
  const rotation = new Quaternion()
  function orient(x, z) {
    const tilt = Math.hypot(x, z)
    const scale = tilt ? Math.sin(tilt) / tilt : 1
    direction.set(x * scale, Math.cos(tilt), z * scale)
    return rotation.setFromUnitVectors(up, direction)
  }
  // Undo only the existing swing. This retains the actual curved stem, its
  // axial rotation, and the offset of whichever leaf/petal was touched.
  const base = orient(initialX, initialZ)
  const point = hit || grip.clone().addScaledVector(direction, 20)
  const arm = point.clone().sub(grip).applyQuaternion(base.invert())
  const distance = -point.clone().applyMatrix4(camera.matrixWorldInverse).z
  const pxPerCm =
    (height * camera.projectionMatrix.elements[5]) / (2 * Math.max(1, distance))
  const eye = camera.matrixWorld.elements
  if (mode === 'anchor') {
    // Translate in the plane of the mouth. The rear axis follows the
    // current viewing direction and remains usable even at eye level.
    const radius = anchorRadius ?? (hand ? 1.5 : 4)
    return (dx, dy) => {
      const fore = dy / Math.max(0.55, Math.abs(eye[9]))
      const x = grip.x + (eye[0] * dx - eye[2] * fore) / pxPerCm
      const z = grip.z + (eye[2] * dx + eye[0] * fore) / pxPerCm
      const scale = Math.max(1, Math.hypot(x, z) / radius)
      return {
        ...start,
        x: Math.round((100 * x) / scale) / 100,
        z: Math.round((100 * z) / scale) / 100,
      }
    }
  }
  if (mode === 'depth') {
    const scale = pxPerCm * Math.max(0.55, eye[5])
    return (_, dy) => ({
      ...start,
      depth: tenths(clamp(start.depth + dy / scale, 1, 24)),
    })
  }

  // Avoid making a grab close to the binding act as an extremely short lever.
  const lever = Math.max(8, (0.15 * Math.min(width, height)) / pxPerCm, arm.y)
  arm.y = lever
  const pixels = lever * pxPerCm
  const right = new Vector3(eye[0], 0, eye[2]).normalize()
  const projection = new Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    camera.matrixWorldInverse,
  )
  const move = mode === 'move'
  const type = branch.type,
    cm = start.depth + (branch.cut || 0)
  const origin = move && gripPoint(type, cm, scene, branch)
  const twist = new Quaternion().setFromAxisAngle(up, start.spin * rad)
  // From the front, bending towards/away from the camera is ambiguous.
  // Gradually favour a direct vertical control as the projected axis vanishes.
  const frontal = move ? 0 : clamp((0.68 - Math.abs(eye[9])) / 0.5, 0, 1)
  const bias = pixels ** 2 * (0.002 + 3 * frontal ** 2)
  const limit = 65 * rad
  const across = initialX * right.x + initialZ * right.z
  const along = initialZ * right.x - initialX * right.z
  const horizontal = Math.sqrt(Math.max(0, limit ** 2 - along ** 2))
  const minY = move ? (1 - start.depth) / lever : -Math.PI
  const maxY = move ? (24 - start.depth) / lever : Math.PI
  const tip = new Vector3()
  let x, z
  function project(h, v) {
    const forward = move ? 0 : v
    x = initialX + h * right.x - forward * right.z
    z = initialZ + h * right.z + forward * right.x
    tip.copy(arm)
    if (origin) {
      // On a curved stem, sliding the grip also displaces the head sideways.
      const next = gripPoint(type, cm + v * lever, scene, branch)
      tip.sub(next.sub(origin).applyQuaternion(twist))
    } else if (move) tip.y -= v * lever
    tip.applyQuaternion(orient(x, z)).add(grip).applyMatrix4(projection)
    return [(tip.x * width) / 2, (-tip.y * height) / 2]
  }
  const [ox, oy] = project(0, 0)
  return (dx, dy) => {
    if (!dx && !dy) return { ...start }
    const u = dx / pixels,
      v = dy / pixels
    let h = u,
      k = clamp(v, minY, maxY)
    function constrain() {
      if (move) {
        h = clamp(h + across, -horizontal, horizontal) - across
      } else {
        const scale = Math.max(1, Math.hypot(h + across, k + along) / limit)
        h = (h + across) / scale - across
        k = (k + along) / scale - along
      }
    }
    constrain()
    // Damped least squares on the projection of the held point. The small
    // regularizer keeps near-tangent views and axis limits well conditioned.
    const eps = 0.0005
    for (let i = 0; i < 4; i++) {
      const [px, py] = project(h, k)
      const [hx, hy] = project(h + eps, k)
      const [vx, vy] = project(h, k + eps)
      const a = (hx - px) / eps,
        b = (vx - px) / eps
      const c = (hy - py) / eps,
        d = (vy - py) / eps
      const ex = ox + dx - px,
        ey = oy + dy - py
      const damping = 0.002 * pixels ** 2 + 0.65 * (ex ** 2 + ey ** 2)
      const aa = a * a + c * c + damping
      const ab = a * b + c * d
      const bb = b * b + d * d + bias + damping
      const det = aa * bb - ab * ab
      const ah = a * ex + c * ey
      const av = b * ex + d * ey + bias * (v - k)
      const dv = clamp((aa * av - ab * ah) / det, -0.2, 0.2)
      const next = clamp(k + dv, minY, maxY)
      h += clamp((ah - ab * (next - k)) / aa, -0.2, 0.2)
      k = next
      constrain()
    }
    project(h, k)
    const tilt = tenths(Math.min(65, Math.hypot(x, z) / rad))
    return {
      tilt,
      az: tilt ? tenths(Math.atan2(x, z) / rad) : start.az,
      spin: start.spin,
      depth: tenths(start.depth + (move ? k * lever : 0)),
    }
  }
}
