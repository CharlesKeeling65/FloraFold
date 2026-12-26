// Drag assistance works in the two components of swing (continuous through
// upright) and insertion, in centimetres at the tip of the bounding box.
// Costs come from intersecting petals, not from screen-space overlap.
import { hits as sample } from './petal-guard.js'
import { leafStride } from './placement-surfaces.js'
import { dragLimit } from './drag-limit.js'
import { Matrix4, Vector3 } from 'three'
// Smooth a binary petal mask once. Continuous density gives adjacent poses
// similar scores even when a spray crosses a voxel boundary.
const fields = new WeakMap()
export function density(field) {
  if (!field || fields.has(field)) return fields.get(field)
  const { cells, nx, ny, nz } = field
  const smooth = new Uint8Array(cells.length)
  for (let i = 0; i < cells.length; i++) {
    if (!cells[i]) continue
    const x = i % nx,
      y = Math.floor(i / nx) % ny,
      z = Math.floor(i / (nx * ny))
    for (let a = x > 0 ? -1 : 0; a <= (x + 1 < nx ? 1 : 0); a++)
      for (let b = y > 0 ? -1 : 0; b <= (y + 1 < ny ? 1 : 0); b++)
        for (let c = z > 0 ? -1 : 0; c <= (z + 1 < nz ? 1 : 0); c++)
          smooth[i + a + nx * (b + ny * c)] +=
            (a ? 1 : 2) * (b ? 1 : 2) * (c ? 1 : 2)
  }
  const result = { ...field, cells: smooth }
  fields.set(field, result)
  return result
}
// Bound each query to ~512 samples. The binomial kernel sums to 64.
function hits(samples, matrix, grid, field) {
  const stride = samples.length > 1500 ? 6 : 3
  return (sample(samples, matrix, grid, field, stride) * stride) / 192
}
const rad = Math.PI / 180
const offsets = Array.from({ length: 8 }, (_, i) => [
  Math.cos((i * Math.PI) / 4),
  Math.sin((i * Math.PI) / 4),
])
function vector(b, arm) {
  const t = b.tilt * rad * arm
  return new Vector3(
    t * Math.sin(b.az * rad),
    b.depth,
    t * Math.cos(b.az * rad),
  )
}
function branchAt(raw, v, arm) {
  const tilt = Math.min(65, Math.hypot(v.x, v.z) / (arm * rad))
  return {
    ...raw,
    tilt,
    az: tilt > 1e-7 ? Math.atan2(v.x, v.z) / rad : raw.az,
    depth: Math.max(1, Math.min(24, v.y)),
  }
}

// Operate on a frozen set of neighbours. Contact costs are evaluated in
// both directions, otherwise a single floret can vanish in a large spray.
export function dragContact({
  b,
  kind,
  field,
  leaves,
  bounds,
  neighbours,
  limit,
  start,
  base,
  pose,
  apart,
  pressure,
}) {
  const initial = pose(b)
  const box = bounds.map((v) => v.clone().applyMatrix4(initial.matrix))
  const arm = Math.max(5, ...box.map((v) => v.distanceTo(initial.pivot)))
  const origin = vector(b, arm)
  const incline = kind === 'incline'
  const tiltOnly = kind === 'tilt' || incline
  // A slider is a single-axis tool. Constrain both the optional brake and
  // the approach to the actual tilt ray, including a return through 0°.
  const ray =
    incline && new Vector3(Math.sin(b.az * rad), 0, Math.cos(b.az * rad))
  function candidate(raw, v) {
    if (!incline) return branchAt(raw, v, arm)
    return { ...raw, tilt: Math.max(0, Math.min(65, v.dot(ray) / (arm * rad))) }
  }
  const sampleStride = leafStride(neighbours.length)
  const large = start.heads.some((h) => h.r > 5)
  const cap = Math.min(limit, large ? 1.85 : 1.45)
  field = density(field)
  for (const n of neighbours) n.field = density(n.field)
  const grid = new Matrix4()
  const pairs = neighbours.map((n) => ({ n, initial: 0, raw: 0 }))
  const rawCorners = box.map(() => new Vector3())
  const point = new Vector3()
  function maxShiftSquared(matrix) {
    let d2 = 0
    for (let j = 0; j < bounds.length; j++)
      d2 = Math.max(
        d2,
        point
          .copy(bounds[j])
          .applyMatrix4(matrix)
          .distanceToSquared(rawCorners[j]),
      )
    return d2
  }
  function count(n, global, world) {
    if (!field || !n.field || apart(world.blooms, n.world.blooms)) return 0
    return (
      hits(field.samples, global, n.grid, n.field) +
      hits(n.field.samples, n.matrix, grid, field)
    )
  }
  // A leaf can graze through a bloom while the two flower heads are
  // nowhere near each other. Use sparse, bidirectional leaf-to-petal
  // coverage as a soft cost only. Never hard-stop a grip on a leaf.
  function brushed(n, global, world) {
    let total = 0
    if (leaves && n.field && !apart(world.leaves, n.world.blooms))
      total +=
        sample(leaves, global, n.grid, n.field, 3 * sampleStride) * sampleStride
    if (n.leaves && field && !apart(world.blooms, n.world.leaves))
      total +=
        sample(n.leaves, n.matrix, grid, field, 3 * sampleStride) * sampleStride
    return total / 64
  }
  function setGrid(m) {
    if (field) grid.copy(m).invert().premultiply(field.toGrid)
  }
  setGrid(initial.matrix)
  for (const pair of pairs) {
    pair.initial = count(pair.n, initial.matrix, start)
    pair.support = brushed(pair.n, initial.matrix, start)
  }

  let last = origin.clone(),
    memo
  const bias = new Vector3()
  // Retain only a short, per-grip trail in pose space. Revisiting the same
  // point from the other direction should recover the same side of a spray.
  const trail = []
  // Pressure is relative to the authored start, so an already nestled
  // hydrangea can always be picked up. Count is a bidirectional sample
  // weight, not a physical strain or a distance.
  const brake = dragLimit(origin, (position) => {
    const { world, matrix } = pose(candidate(b, position))
    setGrid(matrix)
    let worst = 0
    for (let i = 0; i < pairs.length; i++) {
      const { n, initial } = pairs[i]
      if (apart(world, n.world)) continue
      const current = count(n, matrix, world)
      const contact = pressure(world, n.world) - base[i]
      worst = Math.max(
        worst,
        // Start braking before the surface mask saturates the spring.
        // Preserve the authored contact allowance on a dense original.
        (current - initial) /
          (n.soft ? 2.25 + 0.085 * initial : 3 + 0.1 * initial),
        contact / 0.34,
      )
      if (worst >= 1) break
    }
    return worst
  })
  function solve(raw, guard = false) {
    const goal = vector(raw, arm)
    const travel = goal.distanceTo(last)
    if (memo && travel < 1e-8) return memo
    const motion = goal.clone().sub(last)
    last = goal
    const { world, matrix } = pose(raw)
    for (let i = 0; i < bounds.length; i++)
      rawCorners[i].copy(bounds[i]).applyMatrix4(matrix)
    let effort = 0
    function assess(active, m, record) {
      setGrid(m)
      let cost = 0
      for (let i = 0; i < pairs.length; i++) {
        const pair = pairs[i],
          n = pair.n
        if (apart(active, n.world)) {
          if (record) pair.raw = 0
          continue
        }
        const blades = Math.max(0, brushed(n, m, active) - pair.support - 0.1)
        const current = count(n, m, active)
        const extra = Math.max(0, current - pair.initial - 0.3)
        const force = Math.max(0, pressure(active, n.world) - base[i])
        if (record) {
          pair.raw = current
          effort = Math.max(
            effort,
            extra * 0.16,
            blades * 0.65,
            force * 2,
            Math.min(current * 0.05, Math.abs(current - pair.initial) * 0.06),
          )
        }
        cost +=
          0.82 * (Math.sqrt(blades + 0.25) - 0.5) +
          Math.sqrt(extra + 0.35) -
          Math.sqrt(0.35) +
          extra * 0.025 +
          force * 0.9 +
          current * 0.15 +
          0.45 * (Math.sqrt(current + 0.5) - Math.sqrt(0.5))
        if (!record)
          cost +=
            Math.max(0, current - Math.max(pair.raw, pair.initial) - 2) * 0.1
      }
      return cost
    }
    const original = assess(world, matrix, true)
    const range = Math.min(cap * 0.985, 0.56 * goal.distanceTo(origin))
    const speed = Math.min(0.68 * travel, 0.48)
    const delta = goal.clone().sub(origin)
    const candidates = []
    function offer(dx, dy, dz) {
      const change = new Vector3(dx, dy, dz).clampLength(0, range)

      if (
        change.lengthSq() < 1e-9 ||
        candidates.some((c) => c.distanceToSquared(change) < 1e-6)
      )
        return
      candidates.push(change)
    }

    let best = {
      offset: new Vector3(),
      value: original + 0.1 * bias.lengthSq(),
    }
    if (range > 0 && effort > 0.2) {
      offer(bias.x, bias.y, bias.z)

      delta.setLength(-range)
      offer(delta.x, delta.y, delta.z)
      if (incline) {
        for (const d of [-range, -range * 0.5, range * 0.5, range])
          offer(ray.x * d, 0, ray.z * d)
      } else for (const [x, z] of offsets) offer(x * range, 0, z * range)
      if (!tiltOnly) {
        offer(0, range, 0)
        offer(0, -range, 0)
      }
      for (const change of candidates) {
        const branch = candidate(raw, goal.clone().add(change))
        const { world: trial, matrix: m } = pose(branch)
        if (maxShiftSquared(m) > cap * cap + 1e-8) continue
        const score = assess(trial, m, false)
        const offset = vector(branch, arm).sub(goal)
        const value =
          score +
          0.33 * offset.lengthSq() +
          0.12 * offset.length() +
          0.1 * offset.distanceToSquared(bias)
        if (value < best.value) best = { value, offset }
      }
    }

    // Filter only the correction, according to distance travelled (not the
    // event rate). Clamping against the origin clears it on an exact return.
    const step = best.offset
      .clone()
      .sub(bias)
      .multiplyScalar(-Math.expm1(-travel / 0.63))
    let near = 0.32,
      prior
    for (const entry of trail) {
      const d = goal.distanceTo(entry.goal)
      if (d < near && motion.dot(entry.motion) < 0) {
        near = d
        prior = entry
      }
    }
    if (prior) step.lerp(prior.bias.clone().sub(bias), 1 - near / 0.32)
    bias.add(step.clampLength(0, speed)).clampLength(0, range)
    if (bias.lengthSq() < 1e-8) bias.set(0, 0, 0)
    let branch = raw
    // The intended shift is bounded in swing space. Clamp the realised
    // transform too, including mixed depth / swing and off-centre leaves.
    for (let i = 0; bias.lengthSq() && i < 4; i++) {
      const next = candidate(raw, goal.clone().add(bias))
      const { matrix: m } = pose(next)
      const d2 = maxShiftSquared(m)
      if (d2 <= cap * cap + 1e-10) {
        branch = next
        break
      }
      bias.multiplyScalar((0.995 * cap) / Math.sqrt(d2))
    }
    if (
      !guard &&
      (!trail.length || trail.at(-1).goal.distanceTo(goal) > 0.075)
    ) {
      if (trail.length >= 80) trail.shift()
      trail.push({ goal, motion, bias: bias.clone() })
    }
    if (guard && neighbours.length) {
      const target = vector(branch, arm)
      const { point, limited } = brake(target)
      if (point.distanceToSquared(target) > 1e-9) branch = candidate(raw, point)
      return (memo = { branch, limited })
    }
    return (memo = { branch })
  }
  return solve
}
