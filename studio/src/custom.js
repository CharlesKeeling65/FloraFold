import { Vector3 } from 'three'
import { family, variety } from './varieties.js'
import { cut, leafIds } from './arrangements.js'
import { flowers, tenths } from './state.js'
import { specimen } from './models.js'

export function groups(types) {
  const result = new Map()
  for (const i of types) {
    const key = family(flowers[i][0], i)
    if (!result.has(key)) result.set(key, [])
    result.get(key).push(i)
  }
  return result
}
export function canBloom(t) {
  return (
    variety(t)?.bloom ??
    [0, 1, 2, 6, 7, 9, 10, 11, 12, 13, 14, 38, 39, 49, 50].includes(t)
  )
}
export function changeForm(p, b, t) {
  if (
    !flowers[t] ||
    family(flowers[t][0], t) !== family(flowers[b.type][0], b.type)
  )
    throw Error('花种不一致')
  if (p.scene) b.seat ??= cut(b.type) ? b.type : 0
  if (t === b.seat) delete b.seat
  b.type = t
  // A classic tint belongs to the procedural model. Keep it dormant when
  // a photographed cultivar with its own pigment is selected.
  if (t >= 5 && b.petals) {
    b.legacyPetals = b.petals
    delete b.petals
  } else if (t < 5 && b.legacyPetals) {
    b.petals = b.legacyPetals
    delete b.legacyPetals
  }
  const leaves = leafIds(t, b.seat !== undefined ? 0 : p.scene)
  b.removed = b.removed.filter((k) => leaves.includes(k))
  // A focus target stores old mesh coordinates. Reacquire it on the next draw.
  if (p.camera.target?.id === b.id) {
    p.camera.target = null
    p.camera.focusMode = 'single'
  }
}
// Tilt the stem toward/away from the camera while keeping the actual depth
// buffer, shadows and picking consistent from every other angle.
export function reposition(b, c, sign) {
  const rad = Math.PI / 180,
    theta = b.az * rad,
    yaw = c.yaw * rad
  const x = Math.sin(theta) * b.tilt + sign * 6 * Math.sin(yaw)
  const z = Math.cos(theta) * b.tilt + sign * 6 * Math.cos(yaw)
  b.az = tenths(Math.atan2(x, z) / rad)
  b.tilt = Math.min(65, tenths(Math.hypot(x, z)))
  if (c.pitch > 45)
    b.depth = Math.min(24, Math.max(1, tenths(b.depth - sign * 1.8)))
}
// A reversible radial furl for unbranched legacy blooms. Work in the stem's
// local frame and operate on petal vertices only. Original meshes stay intact.
export function furl(m, b) {
  if (!canBloom(b.type) || b.type >= 53 || b.bloom == null || b.bloom === 1)
    return m
  const g = m.geometry,
    { position: a, organ, surfaceKind } = g.attributes
  const src = cut(b.type),
    model = specimen(b.type)
  const center = src
    ? new Vector3(...src.heads[0])
    : model
      ? new Vector3(...model.heads[0])
      : g.userData.focusHeads[0].clone()
  const axis = src
    ? center
        .clone()
        .sub(new Vector3(...src.base))
        .normalize()
    : new Vector3(0.06, 1, b.type === 0 ? 0.63 : 0.22).normalize()
  const end =
    model?.parts
      .filter((x) => x.leaf < 0)
      .slice(0, -1)
      .reduce((n, x) => n + x.position.length / 8, 0) ?? a.count
  const changed = []
  const v = new Vector3(),
    d = new Vector3(),
    amount = 1 - b.bloom
  for (let i = 0; i < end; i++) {
    if ((organ || surfaceKind) && (organ || surfaceKind).getX(i) !== 1) continue
    v.fromBufferAttribute(a, i).sub(center)
    if (!src && !model && !organ && v.y < -1.2) continue
    const y = v.dot(axis)
    d.copy(v).addScaledVector(axis, -y)
    const r = d.length()
    const curl = amount * Math.min(1, r / 4)
    d.multiplyScalar(1 - 0.48 * amount - 0.26 * curl)
      .addScaledVector(axis, y + curl * r * 0.65)
      .add(center)
    changed.push(i)
    a.setXYZ(i, d.x, d.y, d.z)
  }
  // Accumulate triangle normals at float precision before re-quantizing.
  // Tiny petals otherwise round to zero on the int8 meshes.
  const original = g.attributes.normal
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  const rebuilt = g.attributes.normal
  for (const i of changed) {
    v.fromBufferAttribute(rebuilt, i)
    if (v.lengthSq() > 0.01) original.setXYZ(i, v.x, v.y, v.z)
  }
  g.setAttribute('normal', original)
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return m
}
