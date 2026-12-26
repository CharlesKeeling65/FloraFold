// The reference arrays belong only to the selected cultivar. Never keep a
// project, scene mesh or GPU resource alive after selecting a different stem.
import { BufferAttribute, BufferGeometry } from 'three'
import { bend, bendSamples, flowerFrame } from './corolla.js'
import { focusRadius23, petalPose23 } from './flora23.js'
import { gerberaRadius } from './flora7.js'
import { folded, traceFolds } from './fold-preview.js'
import { canBloom, furl } from './custom.js'
import { sprig } from './garden.js'

export function canPreview(type) {
  return type < 53 || type === 54 || type === 55 || folded(type)
}

export function bloomKey(p, b) {
  return [
    !!p.scene && b.seat === undefined,
    b.type,
    b.id,
    b.cut,
    b.petals?.scale,
    !!b.petals,
    ...b.removed,
  ].join('/')
}

// Sampling order must match the original full mesh, including its static
// centre. Changing the density would change the pressure threshold.
function sampleIndices(b, g) {
  const { position, organ, surfaceKind } = g.attributes
  const tag = organ || surfaceKind
  const { start, end } = tag
    ? { start: 0, end: position.count }
    : flowerFrame(g, b)
  const indices = []
  for (let i = start; i < end; i++)
    if (!tag || tag.getX(i) === 1) indices.push(i)
  const count = Math.min(1400, indices.length)
  for (let i = 0; i < count; i++)
    indices[i] = indices[Math.floor((i * indices.length) / count)]
  indices.length = count
  return indices
}
function gather(position, indices) {
  const points = new Float32Array(indices.length * 3)
  for (let i = 0; i < indices.length; i++) {
    const k = indices[i] * 3
    points[3 * i] = position[k]
    points[3 * i + 1] = position[k + 1]
    points[3 * i + 2] = position[k + 2]
  }
  return points
}
export function samplePetals(b, g) {
  return gather(g.attributes.position.array, sampleIndices(b, g))
}

let current
function profile(p, b, original) {
  const key = bloomKey(p, b)
  if (current?.key === key) return current
  if (folded(b.type)) return (current = { key, folds: traceFolds(b) })
  if (b.type === 54 || b.type === 55)
    return (current = { key, poses: new Map() })
  // Start at rest even after a partial opening, a reversal or an undo.
  const fresh = original
    ? null
    : sprig({ ...b, bloom: 1 }, false, !!p.scene && b.seat === undefined)
  const g = original || fresh.geometry
  const { position, normal } = g.attributes
  const indices = sampleIndices(b, g)
  current = {
    key,
    position: original ? position.array.slice() : position.array,
    normal: original ? normal.array.slice() : normal.array,
    neutral: gather(position.array, indices),
    bends: bendSamples(g, b, indices),
  }
  fresh?.geometry.dispose()
  fresh?.material.dispose()
  return current
}

// B54 and B55 have affine petal positions on either side of 1.0. The
// whorl angles and colours are invariant, only the radii and heights vary.
// The other procedural flowers keep their own nonlinear growth functions.
function coordinates(track, b, bloom) {
  if (track.folds) return track.folds
  const left = b.type === 55 && bloom > 1 ? 1 : 0
  const right = b.type === 55 && bloom <= 1 ? 1 : 1.3
  const at = (t) => {
    if (!track.poses.has(t)) track.poses.set(t, petalPose23(b, t))
    return track.poses.get(t)
  }
  const from = at(bloom === right ? right : left)
  const to = bloom === left || bloom === right ? from : at(right)
  const t = (bloom - left) / (right - left)
  return {
    length: from.length,
    write(dst) {
      for (let i = 0; i < dst.length; i++)
        dst[i] = from[i] + t * (to[i] - from[i])
    },
  }
}

export function contactPose(p, b, bloom, initial) {
  if (b.type >= 53 && canPreview(b.type)) {
    const pose = coordinates(profile(p, b), b, bloom)
    const dst = new Float32Array(pose.length)
    pose.write(dst, bloom)
    const n = dst.length / 3
    const count = Math.min(n, 1400)
    const result = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const k = Math.floor((i * n) / count) * 3
      for (let d = 0; d < 3; d++) result[i * 3 + d] = dst[k + d]
    }
    return result
  }
  if (b.type < 53) {
    const { neutral, bends } = profile(p, b, initial)
    if (bloom === 1) return neutral
    const position = new BufferAttribute(neutral.slice(), 3)
    for (const part of bends) bend({ attributes: { position } }, { bloom }, part)
    return position.array
  }
  const fresh = sprig({ ...b, bloom }, false, !!p.scene && b.seat === undefined)
  const points = samplePetals(b, fresh.geometry)
  fresh.geometry.dispose()
  fresh.material.dispose()
  return points
}

// The index order matters for bitwise-identical accumulated normals. Run
// Three's own routine on just the moving faces, keeping the tube seams intact.
function makePatch(g, length) {
  const map = new Int32Array(g.attributes.position.count).fill(-1)
  const organ = g.attributes.organ.array
  const ranges = []
  let n = 0
  for (let i = 0; i < organ.length; ) {
    if (organ[i] !== 1) {
      i++
      continue
    }
    const first = i
    while (organ[i] === 1) map[i++] = n++
    ranges.push([first, i - first])
  }
  if (n * 3 !== length) return
  const faces = []
  for (const i of g.index.array) if (map[i] >= 0) faces.push(map[i])
  const part = new BufferGeometry()
  part.setIndex(faces)
  part.setAttribute('position', new BufferAttribute(new Float32Array(length), 3))
  return { part, ranges }
}

export function previewPetals(mesh, b, p) {
  if (!canBloom(b.type) || !canPreview(b.type)) return false
  const g = mesh.geometry
  const { position, normal } = g.attributes
  const bloom = b.bloom ?? 1
  if (b.type >= 53) {
    const track = profile(p, b)
    const pose = coordinates(track, b, bloom)
    const patch = (track.patch ??= makePatch(g, pose.length))
    if (!patch) return false
    const { part, ranges } = patch
    const dst = part.attributes.position.array
    pose.write(dst, bloom)
    part.computeVertexNormals()
    if (b.type === 56 || b.type === 57) {
      // surface() fills degenerate pole normals along the next UV ring.
      // Preserve the same seam on the white centre of each outer floret.
      const n = part.attributes.normal
      for (let i = n.count - 1; i >= 0; i--) {
        if (n.getX(i) || n.getY(i) || n.getZ(i)) continue
        n.copyAt(i, n, i + 1 === n.count ? i - 1 : i + 1)
      }
    }
    let k = 0
    for (const [first, count] of ranges) {
      const end = k + count * 3
      position.array.set(dst.subarray(k, end), first * 3)
      normal.array.set(part.attributes.normal.array.subarray(k, end), first * 3)
      k = end
    }
    const radii = g.userData.focusRadii
    if (b.type < 60) {
      for (let i = 0; i < radii.length; i++)
        radii[i] = focusRadius23(b.type, i, bloom)
    } else if (b.type === 70) radii[0] = gerberaRadius(bloom)
    position.clearUpdateRanges()
    normal.clearUpdateRanges()
  } else {
    const rest = profile(p, b)
    position.array.set(rest.position)
    normal.array.set(rest.normal)
    if (bloom !== 1) {
      furl(mesh, b)
      return true
    }
  }
  position.needsUpdate = normal.needsUpdate = true
  g.computeBoundingBox()
  g.computeBoundingSphere()
  return true
}
