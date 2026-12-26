// Sample a few true poses of this cultivar. Vertex order, flower attachments
// and the stem transform are invariant over the slider (see corolla.test).
// Keep only small point clouds, never the temporary mesh or its material.
import { Box3, Object3D, Vector3 } from 'three'
import { canBloom } from './custom.js'
import { flowerFrame } from './corolla.js'
import { sprig } from './garden.js'
import { arrangeStem } from './placement.js'

function sample(b, geometry) {
  const { position, organ, surfaceKind } = geometry.attributes
  const tag = organ || surfaceKind
  const { start, end } = tag
    ? { start: 0, end: position.count }
    : flowerFrame(geometry, b)
  const offsets = []
  for (let i = start; i < end; i++)
    if (!tag || tag.getX(i) === 1) offsets.push(i * 3)
  const count = Math.min(1400, offsets.length)
  const points = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const k = offsets[Math.floor((i * offsets.length) / count)]
    points[3 * i] = position.array[k]
    points[3 * i + 1] = position.array[k + 1]
    points[3 * i + 2] = position.array[k + 2]
  }
  return points
}

const profiles = new WeakMap()
function samplesFor(p, b) {
  const mounted = !!p.scene && b.seat === undefined
  const key = [
    mounted,
    b.type,
    b.id,
    b.cut,
    b.petals?.scale,
    !!b.petals,
    ...b.removed,
  ].join('/')
  let track = profiles.get(b)
  if (track?.key !== key) {
    track = { key, frames: new Map(), mounted }
    profiles.set(b, track)
  }
  return track
}
function frame(track, b, step) {
  if (!track.frames.has(step)) {
    const mesh = sprig({ ...b, bloom: step / 100 }, false, track.mounted)
    track.frames.set(step, sample(b, mesh.geometry))
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  return track.frames.get(step)
}

// Warm only the current selection in idle slices. No background loop, and
// no need to populate any other branch or keep the document alive.
let warming
export function warmBloom(p, b) {
  warming = null
  if (
    !b ||
    !canBloom(b.type) ||
    p.stems.length < 2 ||
    !globalThis.requestIdleCallback
  )
    return
  const track = samplesFor(p, b)
  const keys = [100, 130, 50, 0]
  let retries = 0
  const next = (deadline) => {
    if (warming !== next) return
    warming = null
    if (!canBloom(b.type) || samplesFor(p, b) !== track) return
    while (keys.length && track.frames.has(keys[0])) keys.shift()
    if (!keys.length) return
    if (deadline.timeRemaining() >= 12) frame(track, b, keys.shift())
    else if (++retries > 8) return
    if (keys.length) {
      warming = next
      globalThis.requestIdleCallback(next)
    }
  }
  warming = next
  globalThis.requestIdleCallback(next)
}

function transform(p, b, mesh) {
  const pose = new Object3D()
  pose.geometry = mesh.geometry
  arrangeStem(b, pose, p)
  pose.updateMatrix()
  return pose.matrix
}

// A small world-space texture around the selected head records neighbouring
// petals, leaves and stems. Respect real gaps between the florets of a spray.
// Keep the whole field below 1 MiB even on an unusually long multi-head stem.
function obstacleField(p, b, meshFor, initial, pose) {
  const scale = p.vessel === 'mini' ? 0.68 : 1
  const box = new Box3()
    .setFromArray(initial)
    .applyMatrix4(pose)
    .expandByScalar(7 * scale)
  const span = box.getSize(new Vector3())
  const step = Math.max(0.28 * scale, span.x / 96, span.y / 96, span.z / 96)
  // Anchor the lattice to world coordinates. Grabbing the opening slider
  // again must not reshuffle the occupied voxels at an unchanged contact.
  box.min.divideScalar(step).floor().multiplyScalar(step)
  const nx = Math.ceil(span.x / step) + 3,
    ny = Math.ceil(span.y / step) + 3,
    nz = Math.ceil(span.z / step) + 3
  const layer = nx * ny
  const cells = new Uint8Array(layer * nz)
  let count = 0
  const point = new Vector3()
  for (let j = 0; j < p.stems.length; j++) {
    const n = p.stems[j]
    if (n.id === b.id) continue
    const mesh = meshFor(n, p)
    const matrix = transform(p, n, mesh)
    const g = mesh.geometry
    if (
      g.boundingBox &&
      !g.boundingBox.clone().applyMatrix4(matrix).intersectsBox(box)
    )
      continue
    const vertices = g.attributes.position.array
    const e = matrix.elements
    const lo = box.min,
      hi = box.max
    const stride = 3 * Math.max(1, Math.ceil(vertices.length / (3 * 16000)))
    for (let i = 0; i < vertices.length; i += stride) {
      const u = vertices[i],
        v = vertices[i + 1],
        w = vertices[i + 2]
      const y = e[1] * u + e[5] * v + e[9] * w + e[13]
      if (y < lo.y || y > hi.y) continue
      const x = e[0] * u + e[4] * v + e[8] * w + e[12]
      if (x < lo.x || x > hi.x) continue
      const z = e[2] * u + e[6] * v + e[10] * w + e[14]
      if (z < lo.z || z > hi.z) continue
      cells[
        Math.round((x - lo.x) / step) +
          nx * Math.round((y - lo.y) / step) +
          layer * Math.round((z - lo.z) / step)
      ] = j + 1
      count++
    }
  }
  if (!count) return
  // Trilinear density makes a slow sweep continuous across voxel boundaries.
  const pressure = new Float32Array(p.stems.length + 1)
  const size = 1 / step
  function read(from, to, t) {
    pressure.fill(0)
    for (let k = 0; k < from.length; k += 3) {
      point
        .set(
          from[k] + (to[k] - from[k]) * t,
          from[k + 1] + (to[k + 1] - from[k + 1]) * t,
          from[k + 2] + (to[k + 2] - from[k + 2]) * t,
        )
        .applyMatrix4(pose)
        .sub(box.min)
        .multiplyScalar(size)
      const x = Math.floor(point.x),
        y = Math.floor(point.y),
        z = Math.floor(point.z)
      if (x < 0 || y < 0 || z < 0 || x >= nx - 1 || y >= ny - 1 || z >= nz - 1)
        continue
      const u = point.x - x,
        v = point.y - y,
        w = point.z - z
      const a = x + nx * y + layer * z
      for (let j = 0; j < 2; j++) {
        const base = a + j * layer
        const back = j ? w : 1 - w
        pressure[cells[base]] += (1 - u) * (1 - v) * back
        pressure[cells[base + 1]] += u * (1 - v) * back
        pressure[cells[base + nx]] += (1 - u) * v * back
        pressure[cells[base + nx + 1]] += u * v * back
      }
    }
    return pressure
  }
  return read
}

const free = (value) => ({ value, warning: null, limited: false })
export function beginBloom(p, b, meshFor) {
  warming = null
  if (p.stems.length < 2 || !canBloom(b.type)) return { solve: free }
  const mesh = meshFor(b, p)
  const pose = transform(p, b, mesh)
  const initial = sample(b, mesh.geometry)
  const read = obstacleField(p, b, meshFor, initial, pose)
  if (!read) return { solve: free }
  const original = Math.round((b.bloom ?? 1) * 100)
  const track = samplesFor(p, b)
  const knots = [...new Set([0, 50, 100, 130, original])].sort((a, b) => a - b)
  const points = (s) => (s === original ? initial : frame(track, b, s))
  const baseline = read(initial, initial, 0).slice()
  const scores = []
  function risk(step) {
    if (step === original) return null
    if (scores[step] !== undefined) return scores[step]
    const index = knots.findIndex((k) => k >= step)
    const right = knots[index],
      left = step === right ? right : knots[index - 1]
    const load = read(
      points(left),
      points(right),
      left === right ? 0 : (step - left) / (right - left),
    )
    let warning = null
    for (let i = 1; i < load.length; i++) {
      // Discount pre-existing pressure but retain a little of it so that
      // repeated small gestures do not each get a full new allowance.
      const increase = load[i] - baseline[i]
      if (increase < 0.04) continue
      const level = increase + Math.min(0.95, baseline[i])
      if (level > (warning?.level || 0.16))
        warning = { id: p.stems[i - 1].id, level }
    }
    scores[step] = warning
    return warning
  }
  // Sweep both directions from the frozen grip. Probe intermediate poses
  // even on a coalesced event. Reversing is deterministic, and
  // the original setting is always reachable without altering other stems.
  function solve(value, auto = false, guard = false) {
    if (!Number.isFinite(value)) return free(original / 100)
    value = Math.max(0, Math.min(1.3, value))
    const target = Math.round(value * 100)
    if (target === original) return free(value)
    if (!auto) return { ...free(value), warning: risk(target) }
    const dir = Math.sign(target - original)
    // One fully occupied probe contributes 1. A single edge can brush
    // the surface in normal mode. Stop earlier with the pressure guard.
    const threshold = guard ? 0.32 : 1.25
    let accepted = original
    while (accepted !== target) {
      const next = accepted + dir * Math.min(3, Math.abs(target - accepted))
      const warning = risk(next)
      if (warning?.level > threshold) {
        while (
          accepted + dir !== next &&
          !(risk(accepted + dir)?.level > threshold)
        )
          accepted += dir
        return { value: accepted / 100, warning, limited: true }
      }
      accepted = next
    }
    return { ...free(value), warning: risk(target) }
  }
  return { solve }
}
