// All distances are in studio centimetres. Nothing here mutates a document
// or a displayed mesh. A gesture freezes its neighbours until pointerup.
import { hydrangea } from './hydrangea.js'
import { density, dragContact } from './drag-contact.js'
import { hits, petalField } from './petal-guard.js'
import { Object3D, Vector3, Matrix4 } from 'three'
import { collar, cut } from './arrangements.js'
import { pose, sprig } from './garden.js'
import { vaseScale } from './vessels.js'
import { flowers, tenths } from './state.js'
import {
  foliage,
  supportBox,
  projectSupport,
  leafStride,
} from './placement-surfaces.js'
import { contactShape } from './contact-shapes.js'

function localHead(b, obj) {
  const pts =
    cut(b.type)?.heads?.map((h) => new Vector3(...h)) ||
    obj.geometry.userData.focusHeads
  if (!pts?.length) return new Vector3(0, flowers[b.type][2] - b.cut, 0)
  return pts.reduce((v, h) => v.add(h), new Vector3()).divideScalar(pts.length)
}
export function mouth(p) {
  if (p.hand) return 1.5
  if (p.vessel === 'large') return 11.8
  if (p.vessel === 'small') return 7.2
  return 4 * vaseScale(p.vessel)
}
export function arrangeStem(b, obj, p) {
  // A saved slot uses the source bouquet's coordinate system. Free additions
  // borrow only its collar. A changed variety inherits the original axis.
  const mounted = p.scene && cut(b.type) && b.seat === undefined
  obj.scale.setScalar(1)
  const pivot = pose(
    b,
    obj,
    p.hand,
    mounted ? p.scene : 0,
    !p.hand && p.vessel !== 'vase' ? mouth(p) : undefined,
  )
  const neck = p.hand ? collar(p.scene) : 0
  if (!mounted) {
    const seat = cut(b.seat)
    if (seat) {
      const base = new Vector3(...seat.base)
      const top = new Vector3()
      for (const h of seat.heads) top.add(new Vector3(...h))
      top.divideScalar(seat.heads.length)
      const target = top.sub(base)
      const axis = new Vector3(0, 1, 0)
      const rotation = new Object3D()
      rotation.quaternion.setFromUnitVectors(axis, target.clone().normalize())
      const swing = new Object3D()
      pose({ ...b, type: 1, depth: 0, x: 0, z: 0 }, swing, false, 0)
      rotation.quaternion
        .premultiply(swing.quaternion)
        .multiply(swing.quaternion.clone().invert())
      // Map the new branch's reference centre to the original flower.
      const head = localHead(b, obj)
      const original = target
        .applyQuaternion(swing.quaternion)
        .add(base)
        .add(new Vector3(b.x, 10 - b.depth - b.cut, b.z))
      obj.quaternion.premultiply(rotation.quaternion)
      obj.position
        .copy(original)
        .sub(head.multiplyScalar(obj.scale.x).applyQuaternion(obj.quaternion))
      pivot.copy(base)
    } else {
      obj.position.y += neck
      pivot.y += neck
    }
  }
  if (mounted && ['slim', 'wide'].includes(p.vessel)) {
    // Authored stems keep their own base instead of using the free pose.
    // Limit that base to the new mouth without changing the stored pose.
    const factor = Math.max(1, Math.hypot(pivot.x, pivot.z) / mouth(p))
    for (const axis of ['x', 'z']) {
      obj.position[axis] += pivot[axis] / factor - pivot[axis]
      pivot[axis] /= factor
    }
  }
  if (p.vessel === 'mini') {
    const origin = new Vector3(0, neck, 0)
    obj.scale.multiplyScalar(0.68)
    for (const v of [obj.position, pivot])
      v.sub(origin).multiplyScalar(0.68).add(origin)
  }
  return pivot
}

function worldShape(shape) {
  return {
    blooms: {},
    leaves: shape.leaves && new Vector3(),
    tubes: {},
    heads: shape.heads.map(() => new Vector3()),
    stems: shape.stems.map(() => ({
      a: new Vector3(),
      b: new Vector3(),
      axis: new Vector3(),
    })),
  }
}

function transform(out, shape, obj) {
  const matrix = obj.matrix,
    scale = obj.scale.x
  const { blooms, tubes } = out
  blooms.x0 = blooms.y0 = blooms.z0 = tubes.x0 = tubes.y0 = tubes.z0 = Infinity
  blooms.x1 = blooms.y1 = blooms.z1 = tubes.x1 = tubes.y1 = tubes.z1 = -Infinity
  function move(v, local, r, out) {
    v.copy(local).applyMatrix4(matrix)
    out.x0 = Math.min(out.x0, v.x - r)
    out.x1 = Math.max(out.x1, v.x + r)
    out.y0 = Math.min(out.y0, v.y - r)
    out.y1 = Math.max(out.y1, v.y + r)
    out.z0 = Math.min(out.z0, v.z - r)
    out.z1 = Math.max(out.z1, v.z + r)
  }
  for (let i = 0; i < shape.heads.length; i++) {
    const local = shape.heads[i],
      v = out.heads[i]
    v.r = local.r * scale
    move(v, local, v.r * 1.08, blooms)
  }
  for (let i = 0; i < shape.stems.length; i++) {
    const local = shape.stems[i],
      s = out.stems[i]
    s.r = local.r * scale
    move(s.a, local.a, s.r, tubes)
    move(s.b, local.b, s.r, tubes)
    s.axis.subVectors(s.b, s.a)
    s.inv = 1 / Math.max(1e-9, s.axis.lengthSq())
  }
  out.x0 = Math.min(blooms.x0, tubes.x0)
  out.y0 = Math.min(blooms.y0, tubes.y0)
  out.z0 = Math.min(blooms.z0, tubes.z0)
  out.x1 = Math.max(blooms.x1, tubes.x1)
  out.y1 = Math.max(blooms.y1, tubes.y1)
  out.z1 = Math.max(blooms.z1, tubes.z1)
  if (shape.leaves) {
    projectSupport(out.leaves, shape.leaves, matrix)
    out.x0 = Math.min(out.x0, out.leaves.x0)
    out.y0 = Math.min(out.y0, out.leaves.y0)
    out.z0 = Math.min(out.z0, out.leaves.z0)
    out.x1 = Math.max(out.x1, out.leaves.x1)
    out.y1 = Math.max(out.y1, out.leaves.y1)
    out.z1 = Math.max(out.z1, out.leaves.z1)
  }
  return out
}

// A stem inside a bloom is disruptive. We deliberately ignore stem/stem,
// leaf/leaf and the point where stems come together under the paper.
function misses(h, box, r) {
  return (
    h.x + r < box.x0 ||
    h.x - r > box.x1 ||
    h.z + r < box.z0 ||
    h.z - r > box.z1 ||
    h.y + r < box.y0 ||
    h.y - r > box.y1
  )
}
function piercing(heads, { stems, tubes }, floor) {
  let worst = 0
  for (const h of heads) {
    if (h.y < floor || misses(h, tubes, h.r * 0.71)) continue
    for (const s of stems) {
      const x = h.x - s.a.x,
        y = h.y - s.a.y,
        z = h.z - s.a.z,
        d = s.axis
      const t = Math.min(1, Math.max(0, (x * d.x + y * d.y + z * d.z) * s.inv))
      const dist2 = (x - t * d.x) ** 2 + (y - t * d.y) ** 2 + (z - t * d.z) ** 2
      const r = h.r * 0.71 + s.r
      if (dist2 < r * r)
        worst = Math.max(
          worst,
          (r - Math.sqrt(dist2)) / Math.sqrt(Math.max(1, r)),
        )
    }
  }
  return worst
}

function apart(a, b) {
  return (
    a.x0 > b.x1 ||
    b.x0 > a.x1 ||
    a.y0 > b.y1 ||
    b.y0 > a.y1 ||
    a.z0 > b.z1 ||
    b.z0 > a.z1
  )
}
function pressure(a, b, floor, margin) {
  if (apart(a, b)) return 0
  let worst = 0,
    density = 0
  if (!apart(a.blooms, b.blooms))
    for (const h of a.heads) {
      if (misses(h, b.blooms, h.r * margin)) continue
      for (const k of b.heads) {
        const r = (h.r + k.r) * margin
        const d = h.distanceToSquared(k)
        if (d < r * r) {
          const level = (r - Math.sqrt(d)) / Math.sqrt(Math.max(1, r))
          worst = Math.max(worst, level)
          density += level * level
        }
      }
    }
  const stem = Math.max(
    apart(a.blooms, b.tubes) ? 0 : piercing(a.heads, b, floor),
    apart(b.blooms, a.tubes) ? 0 : piercing(b.heads, a, floor),
  )
  // The sign distinguishes the strongest contact without allocating a record
  // for every candidate/branch pair.
  return stem > worst ? -stem : 0.7 * worst + 0.3 * Math.sqrt(density)
}

const rad = Math.PI / 180
const directions = Array.from({ length: 12 }, (_, i) => [
  Math.sin((i * Math.PI) / 6),
  Math.cos((i * Math.PI) / 6),
])
function swing(raw, dx, dz) {
  const x = raw.tilt * Math.sin(raw.az * rad) + dx,
    z = raw.tilt * Math.cos(raw.az * rad) + dz
  const tilt = tenths(Math.min(65, Math.hypot(x, z)))
  return { ...raw, tilt, az: tilt ? tenths(Math.atan2(x, z) / rad) : raw.az }
}

// The difference of two rigid transforms is affine. Bounding it at the
// eight corners also bounds the held leaf, even on a sparse, long spray.
function corners(geometry) {
  if (!geometry.boundingBox) geometry.computeBoundingBox()
  const { min, max } = geometry.boundingBox
  return Array.from(
    { length: 8 },
    (_, i) =>
      new Vector3(
        i & 1 ? min.x : max.x,
        i & 2 ? min.y : max.y,
        i & 4 ? min.z : max.z,
      ),
  )
}

function movement(a, b) {
  let d = 0
  for (let i = 0; i < a.heads.length; i++)
    d = Math.max(d, a.heads[i].distanceToSquared(b.heads[i]))
  for (let i = 0; i < a.stems.length; i++)
    d = Math.max(d, a.stems[i].b.distanceToSquared(b.stems[i].b))
  return Math.sqrt(d)
}

export function createPlacement(meshFor = (b) => sprig(b)) {
  // The editor provides the same mesh used for picking and lighting.
  const cache = new WeakMap()
  function prepare(branch, mesh) {
    let data = cache.get(mesh.geometry)
    if (!data) {
      const leaves = foliage(branch, mesh.geometry)
      data = {
        leaves,
        shape: { ...contactShape(branch, mesh), leaves: supportBox(leaves) },
        bounds: corners(mesh.geometry),
      }
      data.field = petalField(branch, mesh.geometry)
      cache.set(mesh.geometry, data)
    }
    return data
  }

  function begin(p, b, kind, limit = 1.85, elastic = false) {
    const loose = kind === 'copy' || kind === 'add'
    const inserting = loose || kind === 'drop'
    const floor = (p.hand ? collar(p.scene) : 0) + 1.5
    const obj = new Object3D()
    function locate(branch, mesh) {
      obj.geometry = mesh.geometry
      obj.scale.setScalar(1)
      const pivot = arrangeStem(branch, obj, p)
      obj.updateMatrix()
      return pivot
    }
    const neighbours = p.stems
      .filter((n) => n.id !== b.id)
      .map((n) => {
        const mesh = meshFor(n, p),
          { shape, field, leaves } = prepare(n, mesh)
        locate(n, mesh)
        const grid = field?.toGrid.clone().multiply(obj.matrix.clone().invert())
        return {
          id: n.id,
          soft: elastic && (hydrangea(n.type) || hydrangea(b.type)),
          world: transform(worldShape(shape), shape, obj),
          field,
          leaves,
          grid,
          matrix: obj.matrix.clone(),
        }
      })
    const mesh = meshFor(b, p),
      { shape, bounds, field, leaves } = prepare(b, mesh)
    const start = worldShape(shape),
      proposed = worldShape(shape),
      trial = worldShape(shape)
    const rim = 0.935
    const margin = loose ? 1.055 : 0.97
    const base = neighbours.map(() => 0)
    const baseline = neighbours.map(() => 0)
    if (!inserting) {
      locate(b, mesh)
      transform(start, shape, obj)
      neighbours.forEach(({ world }, i) => {
        base[i] = Math.abs(pressure(start, world, floor, margin))
        baseline[i] = Math.abs(pressure(start, world, floor, rim))
      })
    }
    const rawPressures = new Float64Array(neighbours.length)
    const atRaw = bounds.map(() => new Vector3())
    const point = new Vector3()
    const rawMatrix = new Matrix4()
    const grid = new Matrix4(),
      original = new Matrix4()
    // Probe both surfaces. A small blossom inside a much larger hydrangea
    // may have almost no samples in the opposite direction.
    function risky() {
      if (!field) return false
      grid.copy(obj.matrix).invert().premultiply(field.toGrid)
      original.copy(rawMatrix).invert().premultiply(field.toGrid)
      let net = 0,
        previousHits = 0
      for (const n of neighbours) {
        if (
          !n.field ||
          (apart(trial.blooms, n.world.blooms) &&
            apart(proposed.blooms, n.world.blooms))
        )
          continue
        const after =
          hits(field.samples, obj.matrix, n.grid, n.field) +
          hits(n.field.samples, n.matrix, grid, field)
        const before =
          hits(field.samples, rawMatrix, n.grid, n.field) +
          hits(n.field.samples, n.matrix, original, field)
        if (!loose && after >= before + 2 && after > 1.5 * before) return true
        previousHits += before
        net += after - before
      }
      return net > (loose ? Math.max(6, previousHits * 0.2) : 1)
    }
    let previous, warned, steer
    function feedback(final) {
      let warning = null
      for (let i = 0; i < neighbours.length; i++) {
        const { world, id } = neighbours[i]
        const contact = pressure(final, world, floor, rim)
        const delta = Math.abs(contact) - baseline[i]
        if (
          delta > (warned === id ? 0.025 : 0.06) &&
          delta > (warning?.level || 0)
        )
          warning = {
            id,
            level: delta,
            stem: contact < 0,
            otherStem:
              contact < 0 &&
              piercing(final.heads, world, floor) >
                piercing(world.heads, final, floor),
          }
      }
      warned = warning?.id
      return warning
    }
    // Score the visible surfaces on insertion too. An approximate head
    // sphere can clear a gap while a flared petal or an adjacent leaf is
    // still cutting through it. Limit work on dense bouquets by rejecting
    // unrelated support and bloom boxes separately before any sampling.
    const petalMask = density(field)
    for (const n of neighbours) n.mask = density(n.field)
    const activeGrid = new Matrix4()
    const stride = leafStride(neighbours.length)
    // The matrix here is still the initial pose, captured before any
    // solve. Existing foliage contacts in a saved design remain allowed.
    if (!inserting) surfaceCost(start, obj.matrix, 'seed')

    function surfaceCost(active, matrix, mode, ceiling = Infinity) {
      if (petalMask)
        activeGrid.copy(matrix).invert().premultiply(petalMask.toGrid)
      let value = 0,
        warning
      for (const n of neighbours) {
        if (apart(active, n.world)) continue
        const other = n.mask
        let blades = 0,
          shoots = 0,
          petals = 0
        if (other && leaves && !apart(active.leaves, n.world.blooms))
          blades =
            (hits(leaves, matrix, n.grid, other, 3 * stride) * stride) / 64
        if (petalMask && n.leaves && !apart(active.blooms, n.world.leaves))
          shoots =
            (hits(n.leaves, n.matrix, activeGrid, petalMask, 3 * stride) *
              stride) /
            64
        if (mode === 'seed') {
          n.initialFoliage = blades + shoots
          continue
        }
        if (
          inserting &&
          petalMask &&
          other &&
          !apart(active.blooms, n.world.blooms)
        ) {
          petals =
            ((hits(field.samples, matrix, n.grid, other, 9 * stride) +
              hits(
                other.samples,
                n.matrix,
                activeGrid,
                petalMask,
                9 * stride,
              )) *
              3 *
              stride) /
            64
        }
        const level =
          0.45 *
            Math.sqrt(
              Math.max(0, blades + shoots - (n.initialFoliage || 0) - 0.15),
            ) +
          0.72 * Math.sqrt(Math.max(0, petals - 0.5))
        value += level
        if (value >= ceiling) break
        if (
          mode === 'report' &&
          level > 0.36 &&
          level > (warning?.level || 0)
        ) {
          const leaf = blades + shoots > petals
          warning = {
            id: n.id,
            level,
            leaf,
            stem: leaf,
            otherStem: leaf && shoots > blades,
          }
        }
      }
      return mode === 'report' ? warning : value
    }
    function solve(raw, auto = false, guard = false) {
      const pivot = locate(raw, mesh)
      transform(proposed, shape, obj)
      if (auto && (kind === 'move' || kind === 'tilt' || kind === 'incline')) {
        steer ??= dragContact({
          b,
          kind,
          field,
          leaves,
          bounds,
          neighbours,
          limit,
          start,
          base,
          apart,
          pressure: (a, n) => Math.abs(pressure(a, n, floor, margin)),
          pose(candidate) {
            const pivot = locate(candidate, mesh)
            return {
              pivot,
              world: transform(trial, shape, obj),
              matrix: obj.matrix,
            }
          },
        })
        const result = steer(raw, guard)
        locate(result.branch, mesh)
        const final = transform(trial, shape, obj)
        return {
          ...result,
          shift: movement(proposed, final),
          warning:
            feedback(final) || surfaceCost(final, obj.matrix, 'report') || null,
        }
      }
      rawMatrix.copy(obj.matrix)
      // A fresh stem can look for a pocket before it becomes visible. A
      // grabbed stem has a much smaller budget relative to this exact event.
      let arm = 0
      for (let i = 0; i < bounds.length; i++) {
        atRaw[i].copy(bounds[i]).applyMatrix4(obj.matrix)
        arm = Math.max(arm, atRaw[i].distanceTo(pivot))
      }
      const cap = loose
        ? Math.min(8, Math.max(5.8, arm * 0.16))
        : Math.min(0.5, limit)
      let searchCap = cap
      let peak = 0
      function inspect(active, initial = false) {
        let score = 0,
          largest = 0
        for (let i = 0; i < neighbours.length; i++) {
          const level = Math.abs(
            pressure(active, neighbours[i].world, floor, margin),
          )
          if (initial) {
            rawPressures[i] = level
            peak = Math.max(peak, level)
          }
          // A correction may not trade a collision for a deeper one.
          else if (
            level >
              rawPressures[i] + (loose ? Math.max(0.2, 0.42 * peak) : 0.025) &&
            level > 0.045
          )
            return Infinity
          const delta = Math.max(0, level - base[i])
          largest = Math.max(largest, delta)
          score += delta * (0.3 + delta)
        }
        score += largest * 0.5
        // Every term is non-negative. Prune a candidate as soon as
        // it cannot beat the best complete result.
        if (inserting && score < cost)
          score += surfaceCost(active, obj.matrix, 'score', cost - score)
        return score
      }
      let cost = Infinity
      const rawScore = inspect(proposed, true)
      let best = { branch: raw, shift: 0, score: rawScore }
      cost = rawScore
      const moving = kind === 'move' || kind === 'tilt' || kind === 'drop'
      const canHelp = loose || moving || kind === 'depth' || kind === 'anchor'
      function consider(branch, dir) {
        locate(branch, mesh)
        if (!loose) {
          for (let i = 0; i < bounds.length; i++) {
            point.copy(bounds[i]).applyMatrix4(obj.matrix)
            if (point.distanceToSquared(atRaw[i]) > cap * cap + 1e-9) return
          }
        }
        transform(trial, shape, obj)
        const shift = movement(proposed, trial)
        if (shift > searchCap || shift < 0.01) return
        const score = inspect(trial)
        const reverse =
          previous !== undefined && previous !== dir && !loose ? 0.012 : 0
        const value = score + reverse + ((loose ? 0.025 : 0.048) * shift) / cap
        if (value + 0.001 < cost) {
          cost = value
          best = { branch, shift, score, dir }
        }
      }
      if (auto && canHelp && rawScore > 0.025 && cap > 0.04) {
        if (loose || moving) {
          for (const distance of loose
            ? [1.6, 3.2, 5.4, 7.4]
            : [cap * 0.48, cap * 0.9]) {
            const degrees = Math.min(
              20,
              distance / (rad * Math.max(6, arm) * (loose ? 0.78 : 1)),
            )
            for (let i = 0; i < directions.length; i += loose ? 1 : 2) {
              const [x, z] = directions[i]
              consider(swing(raw, x * degrees, z * degrees), i)
            }
            if (loose && best.score === 0) break
          }
        }
        if (kind === 'anchor') {
          const radius = mouth(p)
          for (let i = 0; i < directions.length; i += 2) {
            const [dx, dz] = directions[i],
              x = raw.x + dx * cap * 0.96,
              z = raw.z + dz * cap * 0.96
            if (Math.hypot(x, z) <= radius)
              consider(
                {
                  ...raw,
                  x: Math.round(x * 100) / 100,
                  z: Math.round(z * 100) / 100,
                },
                i,
              )
          }
        } else if (kind !== 'tilt') {
          for (const d of loose ? [0.8, 1.6, 2.4] : [0.2, 0.4]) {
            for (const sign of [-1, 1]) {
              const depth = tenths(raw.depth + d * sign)
              if (depth >= 1 && depth <= 24)
                consider({ ...raw, depth }, sign < 0 ? 12 : 13)
            }
          }
        }
        // Refine an occupied starting point around the best pocket. Only a
        // new, unpositioned stem may change elevation and angle together.
        if (kind === 'add' && best.score > 0) {
          // Try exposing a new, shorter flower above a dense canopy before
          // settling for an opening between heads. Never pull out a held stem.
          for (const lift of [3.6, 4.8]) {
            const depth = Math.max(1, tenths(raw.depth - lift))
            consider({ ...raw, depth }, 12)
            for (let i = 0; i < directions.length; i += 2) {
              const [x, z] = directions[i]
              const step = 2.8 / (rad * Math.max(6, arm))
              consider({ ...swing(raw, x * step, z * step), depth }, i)
            }
          }
        }
        // A palette click has no explicit target. If the first ring
        // remains crowded, try another gap on the same side of the vase
        // before fine-tuning. Never extend this to pointer drops.
        if (kind === 'add' && best.score > 0.35) {
          searchCap = Math.min(11.5, cap * 1.7)
          const step = Math.min(
            22,
            (searchCap * 0.95) / (rad * Math.max(6, arm) * 0.8),
          )
          for (let i = 0; i < directions.length; i++) {
            const [x, z] = directions[i]
            const next = swing(raw, x * step, z * step)
            for (const d of [0, -3.6, 2.2]) {
              const depth = tenths(raw.depth + d)
              if (depth >= 1 && depth <= 24) consider({ ...next, depth }, i)
            }
          }
        }
        if (loose && best.score > 0) {
          for (const size of [2.5, 1.2]) {
            const center = best.branch
            for (let i = 0; i < directions.length; i += 2) {
              const [x, z] = directions[i]
              const step = size / (rad * Math.max(6, arm))
              const shifted = swing(center, x * step, z * step)
              for (const depth of [
                center.depth,
                tenths(center.depth + size * 0.6),
                tenths(center.depth - size * 0.6),
              ]) {
                if (
                  depth >= 1 &&
                  depth <= 24 &&
                  depth - raw.depth <= 2.4 &&
                  raw.depth - depth <= (kind === 'add' ? 4.8 : 2.4)
                )
                  consider({ ...shifted, depth }, i)
              }
            }
          }
        }
      }
      let final = proposed
      if (best.shift) {
        locate(best.branch, mesh)
        final = transform(trial, shape, obj)
        if (risky()) {
          final = proposed
          best = { branch: raw, shift: 0, score: rawScore }
        }
      }
      previous = best.dir
      return {
        ...best,
        warning:
          feedback(final) ||
          surfaceCost(final, best.shift ? obj.matrix : rawMatrix, 'report') ||
          null,
      }
    }
    return { solve }
  }
  return { begin, prepare, invalidate: (mesh) => cache.delete(mesh.geometry) }
}
