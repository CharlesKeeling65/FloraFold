// Displacements are derived entirely from the rest meshes and the current
// poses. Each mesh instance owns its live buffers, never the asset library.
import { Box3, Matrix4, Vector3 } from 'three'
import { cut } from './arrangements.js'
import { density } from './drag-contact.js'
import { petalField, hits } from './petal-guard.js'
import { contactShape } from './contact-shapes.js'

const cell = 2.65
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => x * x * (3 - 2 * x)
export const hydrangea = (type) =>
  type === 56 || type === 73 || cut(type)?.name.includes('绣球') === true

function rest(b, mesh) {
  const g = mesh.geometry,
    { position, normal } = g.attributes,
    src = cut(b.type)
  const count = g.userData.florets ?? src.doc.chunks[src.slot].slices[0][1]
  const pos = position.array.slice(),
    norm = normal.array.slice()
  const box = new Box3().setFromArray(pos.subarray(0, count * 3))
  const center = box.getCenter(new Vector3())
  const radius = box.getSize(new Vector3()).length() * 0.5
  const n = 2 * Math.ceil(radius / cell) + 3,
    half = (n - 1) / 2
  const values = new Float32Array(n ** 3),
    response = new Float32Array(n ** 3)
  const grid = {
    cx: center.x,
    cy: center.y,
    cz: center.z,
    step: cell,
    n,
    values,
    count,
  }
  // Nodes near the receptacle and the stem are pinned. The radial bound
  // below also holds between nodes by the triangle inequality.
  for (let i = 0; i < values.length; i++) {
    const r =
      cell *
      Math.hypot(
        (i % n) - half,
        (Math.floor(i / n) % n) - half,
        Math.floor(i / (n * n)) - half,
      )
    response[i] = (smooth(clamp((r - 2.3) / 5)) * 1.22) / (r + 0.87 * cell)
  }
  return {
    count,
    pos,
    norm,
    grid,
    response,
    goal: values.slice(),
    mm: 0,
    ...bind(pos, count, grid),
  }
}

const local = new Matrix4()
// Splat the neighbouring corolla into control nodes, using real petal
// samples, never leaves or the paper. Maximum, rather than sum, prevents
// denser meshes or repeated samples from crushing the same outer florets.
function press(r, peer, weight) {
  const {
      grid: { cx, cy, cz, n, step },
      goal,
    } = r,
    half = (n - 1) / 2
  const m = local.multiplyMatrices(r.inverse, peer.mesh.matrixWorld).elements
  const samples = peer.samples
  const radius = 1.62,
    inv = 1 / (radius * radius)
  for (let j = 0; j < samples.length; j += 3) {
    const x = samples[j],
      y = samples[j + 1],
      z = samples[j + 2]
    const X = (m[0] * x + m[4] * y + m[8] * z + m[12] - cx) / step + half
    const Y = (m[1] * x + m[5] * y + m[9] * z + m[13] - cy) / step + half
    const Z = (m[2] * x + m[6] * y + m[10] * z + m[14] - cz) / step + half
    if (X < 0 || Y < 0 || Z < 0 || X >= n || Y >= n || Z >= n) continue
    for (
      let c = Math.max(0, Math.ceil(Z - radius));
      c < n && c < Z + radius;
      c++
    ) {
      const dz = (Z - c) ** 2
      for (
        let b = Math.max(0, Math.ceil(Y - radius));
        b < n && b < Y + radius;
        b++
      ) {
        const d = dz + (Y - b) ** 2
        if (d >= radius * radius) continue
        let i = n * (b + n * c)
        for (
          let a = Math.max(0, Math.ceil(X - radius));
          a < n && a < X + radius;
          a++
        ) {
          const q = 1 - (d + (X - a) ** 2) * inv
          if (q > 0) goal[i + a] = Math.max(goal[i + a], weight * q * q)
        }
      }
    }
  }
}

// Bind only the flower slice. Vertex order is untouched. A cell with eight
// unchanged corners needs no skinning, even during a neighbour's rebound.
function bind(pos, count, grid) {
  const { n, cx, cy, cz, step } = grid
  const half = (n - 1) * 0.5
  const weights = new Float32Array(count * 3)
  const buckets = new Map()
  for (let i = 0; i < 3 * count; i += 3) {
    const x = (pos[i] - cx) / step + half,
      y = (pos[i + 1] - cy) / step + half,
      z = (pos[i + 2] - cz) / step + half
    const j = Math.floor(x) + n * (Math.floor(y) + n * Math.floor(z))
    weights[i] = x - Math.floor(x)
    weights[i + 1] = y - Math.floor(y)
    weights[i + 2] = z - Math.floor(z)
    if (!buckets.has(j)) buckets.set(j, [])
    buckets.get(j).push(i)
  }
  // Neither air nor the pinned interior can deform a petal. Include the
  // full interpolation stencil of every occupied cell, even across seams.
  const used = new Uint8Array(grid.values.length)
  for (const j of buckets.keys()) {
    for (const left of [j, j + n, j + n * n, j + n * n + n])
      used[left] = used[left + 1] = 1
  }
  const activeNodes = Int32Array.from(used.keys()).filter((i) => used[i])
  return {
    activeNodes,
    displayed: grid.values.slice(),
    weights,
    cells: Array.from(buckets, ([j, items]) => ({
      j,
      items: Int32Array.from(items),
      peak: 0,
    })),
    changes: new Uint8Array(grid.values.length),
  }
}

function skin(r, quick) {
  const { pos, norm, count, mesh, grid, weights, cells, changes } = r
  // The live layer uses cached irradiance. Restore the full normal field
  // before any precise pass, including when the pointer stops abruptly.
  if (!quick && r.deferred) {
    changes.fill(1)
    r.deferred = false
  }
  const { position, normal } = mesh.geometry.attributes
  const p = position.array,
    ns = normal.array
  const { cx, cy, cz, n, step, values: v } = grid
  let peak = 0,
    touched = false
  for (const bucket of cells) {
    const a = bucket.j,
      b = a + n,
      c = a + n * n,
      d = c + n
    if (
      !changes[a] &&
      !changes[b] &&
      !changes[c] &&
      !changes[d] &&
      !changes[a + 1] &&
      !changes[b + 1] &&
      !changes[c + 1] &&
      !changes[d + 1]
    ) {
      peak = Math.max(peak, bucket.peak)
      continue
    }
    touched = true
    const l = v[a],
      m = v[b],
      h = v[c],
      f = v[d]
    const A = v[a + 1] - l,
      B = v[b + 1] - m,
      C = v[c + 1] - h,
      D = v[d + 1] - f
    let max = 0
    const items = bucket.items
    for (let j = 0; j < items.length; j++) {
      const i = items[j]
      const x = pos[i],
        y = pos[i + 1],
        z = pos[i + 2]
      const u = weights[i],
        s = weights[i + 1],
        w = weights[i + 2]
      const l0 = l + u * A,
        l1 = m + u * B,
        h0 = h + u * C,
        h1 = f + u * D
      const lo = l0 + s * (l1 - l0),
        hi = h0 + s * (h1 - h0)
      const k = lo + w * (hi - lo)
      if (!k && !quick) {
        p[i] = x
        p[i + 1] = y
        p[i + 2] = z
        ns[i] = norm[i]
        ns[i + 1] = norm[i + 1]
        ns[i + 2] = norm[i + 2]
        continue
      }
      const X = x - cx,
        Y = y - cy,
        Z = z - cz
      p[i] = x - k * X
      p[i + 1] = y - k * Y
      p[i + 2] = z - k * Z
      max = Math.max(max, k * k * (X * X + Y * Y + Z * Z))
      // Inverse transpose of the radial displacement Jacobian. Retain the
      // decoded, split petal normals exactly when the last contact releases.
      if (quick) continue
      const gx = (1 - w) * (A + s * (B - A)) + w * (C + s * (D - C)),
        gy = (1 - w) * (l1 - l0) + w * (h1 - h0),
        gz = hi - lo
      const dot =
        (norm[i] * X + norm[i + 1] * Y + norm[i + 2] * Z) /
        Math.max(0.32 * step, step * (1 - k) - X * gx - Y * gy - Z * gz)
      const nx = norm[i] + gx * dot,
        ny = norm[i + 1] + gy * dot,
        nz = norm[i + 2] + gz * dot
      const scale =
        (normal.normalized ? 127 : 1) /
        Math.sqrt(nx * nx + ny * ny + nz * nz || 1)
      ns[i] = normal.normalized ? Math.round(nx * scale) : nx * scale
      ns[i + 1] = normal.normalized ? Math.round(ny * scale) : ny * scale
      ns[i + 2] = normal.normalized ? Math.round(nz * scale) : nz * scale
    }
    bucket.peak = max
    peak = Math.max(peak, max)
  }
  if (!touched) return false
  if (quick) r.deferred = true
  for (const attr of quick ? [position] : [position, normal]) {
    attr.clearUpdateRanges()
    attr.addUpdateRange(0, count * 3)
    attr.needsUpdate = true
  }
  r.mm = 10 * mesh.scale.x * Math.sqrt(peak)
  mesh.userData.elasticGrid = peak ? grid : null
  return true
}
function sampleRest(b, mesh, field) {
  const samples = field?.samples
  if (samples) return samples
  // Some procedural flowers have head markers but no per-petal channel.
  const points = []
  for (const h of contactShape(b, mesh).heads)
    for (let a = 0; a < 3; a++)
      for (const sign of [-1, 1])
        points.push(
          h.x + (a === 0 ? sign * h.r : 0),
          h.y + (a === 1 ? sign * h.r : 0),
          h.z + (a === 2 ? sign * h.r : 0),
        )
  return new Float32Array(points)
}

function locate(r) {
  const { mesh } = r
  if (r.field)
    r.toGrid.copy(mesh.matrixWorld).invert().premultiply(r.field.toGrid)
  r.center.copy(r.natural).applyMatrix4(mesh.matrixWorld)
  r.world.copy(r.box).applyMatrix4(mesh.matrixWorld)
}

function pressure(r, records, enabled) {
  r.goal.fill(0)
  if (!enabled) return null
  r.inverse.copy(r.mesh.matrixWorld).invert()
  const bounds = r.world.clone().expandByScalar(1.75 * r.mesh.scale.x)
  for (const peer of records) {
    if (peer === r || !bounds.intersectsBox(peer.world)) continue
    let weight = 1
    if (r.original && peer.original) {
      // The untouched bouquet already contains intentional overlap.
      // Only activate pairs that approach or shear past one another.
      const d = r.center.distanceTo(peer.center)
      const base = r.natural.distanceTo(peer.natural)
      const motion = r.center
        .clone()
        .sub(peer.center)
        .sub(r.natural)
        .add(peer.natural)
        .length()
      weight = smooth(clamp((base - d + 0.32 * motion) / 1.15))
    }
    if (weight <= 0.001) continue
    // A wide contact patch alone can wilt a nearby but separate blossom.
    // Gate it with narrow, bidirectional surface samples first.
    if (r.field && peer.field) {
      const into =
        hits(r.samples, r.mesh.matrixWorld, peer.toGrid, peer.field) / 64
      const back =
        hits(peer.samples, peer.mesh.matrixWorld, r.toGrid, r.field) / 64
      // A small but reciprocal touch can be a real petal crossing.
      // A one-sided fringe of the smoothed mask is weak evidence.
      weight *= Math.max(
        smooth(clamp((into + back - 1) / 5)),
        0.5 * smooth(clamp((Math.min(into, back) - 0.16) / 0.5)),
      )
    }
    if (weight > 0.001) press(r, peer, weight)
  }
  // Only the immutable end pose is sent to the lighting workers.
  // Parallelise exposure with the visible return to that same pose.
  let pressed = false
  for (let i = 0; i < r.goal.length; i++) {
    r.goal[i] = (r.goal[i] * r.response[i]) / r.mesh.scale.x
    if (r.goal[i] > 0) pressed = true
  }
  return pressed ? { ...r.grid, values: r.goal } : null
}

export function createHydrangeas() {
  const cache = new WeakMap()
  function prepare(b, mesh, field) {
    let r = cache.get(mesh)
    if (r) return r
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    field ??= petalField(b, mesh.geometry)
    const samples = sampleRest(b, mesh, field)
    const box = new Box3().setFromArray(samples)
    r = {
      mesh,
      samples,
      box,
      field: density(field),
      toGrid: new Matrix4(),
      world: new Box3(),
      natural: box.getCenter(new Vector3()),
      center: new Vector3(),
    }
    if (hydrangea(b.type)) {
      mesh.userData.elasticCrown = true
      Object.assign(r, rest(b, mesh))
      r.inverse = new Matrix4()
    }
    cache.set(mesh, r)
    return r
  }
  let prior = '',
    records = [],
    version = 0
  function update(
    p,
    meshes,
    enabled,
    dt = Infinity,
    code = JSON.stringify([p.scene, p.hand, p.stems]),
    quick = false,
  ) {
    const stamp = Number(enabled) + code
    if (stamp !== prior || records.some((r) => meshes.get(r.id) !== r.mesh)) {
      prior = stamp
      records = []
      if (p.stems.some((b) => hydrangea(b.type))) {
        for (const b of p.stems) {
          const mesh = meshes.get(b.id)
          if (!mesh || (!enabled && !cache.has(mesh))) continue
          const r = prepare(b, mesh)
          if (!r.samples.length) continue
          r.id = b.id
          const src = cut(b.type)
          r.original =
            p.hand && p.scene && src?.doc.num === p.scene && src.slot === b.id
          locate(r)
          records.push(r)
        }
        for (const r of records)
          if (r.grid) {
            r.mesh.userData.restingPressure = pressure(r, records, enabled)
          }
      }
    }
    let active = false,
      mm = 0,
      changed = false
    const changedMeshes = []
    for (const r of records)
      if (r.grid) {
        const {
          goal,
          grid: { values },
        } = r
        const release = Math.exp(-dt / 104)
        const attack = Math.exp(-dt / 20)
        let dirty = false
        r.changes.fill(0)
        for (let j = 0; j < r.activeNodes.length; j++) {
          const i = r.activeNodes[j]
          const target = enabled ? goal[i] : 0
          const delta = values[i] - target
          if (!delta) continue
          const residual = enabled ? delta * (delta < 0 ? attack : release) : 0
          if (Math.abs(residual) < (target > 0 ? 0.0013 : 0.00045))
            values[i] = target
          else {
            values[i] = target + residual
            active = true
          }
          // Coalesce changes below ~0.1 mm while the fast pass is moving.
          // Always settle exactly, including an immediate pointer-up.
          if (
            quick &&
            values[i] !== target &&
            Math.abs(values[i] - r.displayed[i]) < 0.0008
          )
            continue
          r.displayed[i] = values[i]
          r.changes[i] = 1
          dirty = true
        }
        if ((dirty || (!quick && r.deferred)) && skin(r, quick)) {
          changedMeshes.push(r.mesh)
          changed = true
        }
        mm = Math.max(mm, r.mm)
      }
    if (changed) version++
    return { active, mm, changed, changedMeshes, version }
  }
  // The pointer specifies an exact final transform before the visible glide
  // catches up. Evaluate the same contacts without touching the live simulation.
  // Only control lattices need new storage, never positions or normals.
  function forecast(mesh, pose) {
    const projected = records.map((record) => {
      if (record.mesh !== mesh && !record.grid) return record
      const r = { ...record }
      if (r.grid) {
        r.goal = new Float32Array(record.goal.length)
        r.inverse = new Matrix4()
      }
      if (r.mesh === mesh) {
        r.mesh = pose
        r.toGrid = new Matrix4()
        r.world = new Box3()
        r.center = new Vector3()
        locate(r)
      }
      return r
    })
    const fields = new Map()
    for (const r of projected)
      if (r.grid)
        fields.set(
          r.mesh === pose ? mesh : r.mesh,
          pressure(r, projected, true),
        )
    return fields
  }
  return { prepare, update, forecast, invalidate: (mesh) => cache.delete(mesh) }
}
