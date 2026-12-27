import { compression } from './elastic-field.js'
// Self contained so the same solver runs in an offline Blob worker and in tests.
// All distances are in centimetres. The grid only stores light blockers, never
// the mesh used for drawing or picking.
export function makeTransport(lane, warp = compression) {
  const floor = Math.floor,
    min = Math.min,
    max = Math.max,
    sqrt = Math.sqrt
  const identity = new Float64Array([
    1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1,
  ])
  // Each worker only materializes occupied 4³ tiles. Keep the same 192³
  // address space, subcell weights and traversal order as the dense grid.
  let cells, coarse, loX, hiX, loY, hiY, loZ, hiZ
  let used = 0
  let step, lamps, world, gain, library, baseline
  const cache = new Map()
  const clamp = (x) => min(1, max(0, x))

  // One lighting probe per occupied cell in object space. Triangles larger
  // than a cell are sampled over their surface, including sheets of paper.
  function cluster(g) {
    const p = g.position,
      tri = g.index,
      color = g.color
    const n = p.length / 3,
      ids = new Uint32Array(n)
    const map = new Map(),
      data = []
    function point(x, y, z, area, r, b, c) {
      const key =
        floor(x / step) + 1024 * floor(y / step) + 1048576 * floor(z / step)
      let id = map.get(key)
      if (id === undefined) {
        id = data.length / 7
        map.set(key, id)
        data.push(0, 0, 0, 0, 0, 0, 0)
      }
      const o = id * 7
      data[o] += area * x
      data[o + 1] += area * y
      data[o + 2] += area * z
      data[o + 3] += area
      data[o + 4] += area * r
      data[o + 5] += area * b
      data[o + 6] += area * c
      return id
    }
    const areas = new Float32Array(n)
    for (let i = 0; i < tri.length; i += 3) {
      const ia = tri[i],
        ib = tri[i + 1],
        ic = tri[i + 2]
      const a = ia * 3,
        b = ib * 3,
        c = ic * 3
      const x = p[a],
        y = p[a + 1],
        z = p[a + 2]
      const u = p[b] - x,
        v = p[b + 1] - y,
        w = p[b + 2] - z
      const s = p[c] - x,
        t = p[c + 1] - y,
        r = p[c + 2] - z
      const X = v * r - w * t,
        Y = w * s - u * r,
        Z = u * t - v * s
      const area = (0.5 * sqrt(X * X + Y * Y + Z * Z)) / (step * step)
      if (area > 0.32) {
        const m = min(160, Math.ceil(area * 5))
        for (let j = 0; j < m; j++) {
          const h = sqrt((j + 0.5) / m),
            f = h * ((j * 0.618034) % 1),
            bary = h - f
          point(
            x + u * f + s * bary,
            y + v * f + t * bary,
            z + w * f + r * bary,
            area / m,
            color[a],
            color[a + 1],
            color[a + 2],
          )
        }
      } else {
        const w = area / 3
        areas[ia] += w
        areas[ib] += w
        areas[ic] += w
      }
    }
    for (let i = 0; i < n; i++) {
      const j = i * 3
      ids[i] = point(
        p[j],
        p[j + 1],
        p[j + 2],
        max(0.00001, areas[i]),
        color[j],
        color[j + 1],
        color[j + 2],
      )
    }
    for (let j = 0; j < data.length; j += 7) {
      const k = 1 / data[j + 3]
      data[j] *= k
      data[j + 1] *= k
      data[j + 2] *= k
      data[j + 4] *= k
      data[j + 5] *= k
      data[j + 6] *= k
      data[j + 3] = min(4, data[j + 3])
    }
    // The blockers now contain all vertex positions and pigments needed
    // by the solver. In particular, a single-lane worker must not retain
    // another full set of these arrays for the duration of the project.
    // Keep the caller's source untouched for the synchronous fallback.
    const { position, color: pigment, ...rest } = g
    return {
      ...rest,
      cloud: Float32Array.from(data),
      ids: data.length / 7 <= 65536 ? new Uint16Array(ids) : ids,
    }
  }

  // Shadow casters are global. Each worker only needs to shade the probes
  // referenced by its own vertices and their one-ring neighbours. Include
  // triangles in source order so the smoothing pass agrees at every seam.
  function piece(g, start, end, owner) {
    const n = end - start
    const indices = g.index
    // Keep original face order and integer vertex IDs. A full stem needs
    // only a transferable copy. Split stems include the complete one-ring.
    const Index = g.ids.length <= 65536 ? Uint16Array : Uint32Array
    let faces
    const halo = new Map()
    function inside(i) {
      return i >= start && i < end
    }
    function local(i) {
      if (inside(i)) return i - start
      if (!halo.has(i)) halo.set(i, n + halo.size)
      return halo.get(i)
    }
    if (n === g.ids.length) faces = new Index(indices)
    else {
      let length = 0
      for (let t = 0; t < indices.length; t += 3)
        if (
          inside(indices[t]) ||
          inside(indices[t + 1]) ||
          inside(indices[t + 2])
        )
          length += 3
      faces = new Index(length)
      let cursor = 0
      for (let t = 0; t < indices.length; t += 3) {
        const i = indices[t],
          j = indices[t + 1],
          k = indices[t + 2]
        if (inside(i) || inside(j) || inside(k)) {
          faces[cursor++] = local(i)
          faces[cursor++] = local(j)
          faces[cursor++] = local(k)
        }
      }
    }
    function gather(a, width) {
      if (!a) return
      const out = new a.constructor((n + halo.size) * width)
      out.set(a.subarray(start * width, end * width))
      for (const [from, to] of halo)
        for (let j = 0; j < width; j++)
          out[to * width + j] = a[from * width + j]
      return out
    }
    const ids = gather(g.ids, 1)
    const map = new Uint32Array(g.cloud.length / 7)
    let size = 0
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i]
      if (!map[id]) map[id] = ++size
      ids[i] = map[id] - 1
    }
    const probes = new Float32Array(size * 7)
    for (let from = 0; from < map.length; from++) {
      if (!map[from]) continue
      const to = map[from] - 1
      for (let j = 0; j < 7; j++) probes[to * 7 + j] = g.cloud[from * 7 + j]
    }
    return {
      key: g.key,
      lane: owner,
      cloud: g.cloud,
      opacity: g.opacity,
      ids,
      probes,
      start,
      length: n,
      halo: Uint32Array.from(halo.keys()),
      index: faces,
      normal: gather(g.normal, 3),
      norm: g.norm,
      part: g.part,
      kind: gather(g.kind, 1),
      transmission: gather(g.transmission, 1),
      solo: gather(g.solo, 6),
      baked: gather(g.baked, 6),
    }
  }

  // A folded paper mesh may contain > half of the probes of an entire
  // bouquet. Balance by probe and vertex work, never by object count.
  function partition(sources, lanes) {
    const meshes = sources.map(cluster)
    const work = meshes.map((g) => {
      const seen = new Uint8Array(g.cloud.length / 7)
      const cost = new Uint32Array(g.ids.length)
      let sum = 0
      for (let i = 0; i < cost.length; i++) {
        const id = g.ids[i]
        sum += seen[id] ? 1 : 53
        seen[id] = 1
        cost[i] = sum
      }
      return cost
    })
    const total = work.reduce((s, c) => s + (c[c.length - 1] || 0), 0)
    let offset = 0
    const pieces = Array.from({ length: lanes }, () => [])
    for (let i = 0; i < meshes.length; i++) {
      const g = meshes[i],
        cost = work[i]
      let start = 0
      for (let l = 0; l < lanes; l++) {
        let end = start
        const limit = ((l + 1) * total) / lanes - offset
        while (end < cost.length && cost[end] <= limit) end++
        pieces[l].push(
          end === start
            ? { key: g.key, cloud: g.cloud, opacity: g.opacity, lane: -1 }
            : piece(g, start, end, l),
        )
        start = end
      }
      offset += cost[cost.length - 1] || 0
    }
    return pieces
  }

  function setup(rig) {
    cache.clear()
    baseline = []
    library = rig.num
    step = { 1: 0.84, 4: 1.12, 5: 0.97 }[library] || 0.82
    gain = 2 ** rig.ev
    world = rig.world.map((x) => x * gain)
    lamps = rig.lights.map((l) => {
      const sun = l.shape === 'SUN',
        sx = 0.5 * (sun ? l.angle : l.size),
        sy = l.shape === 'RECTANGLE' ? l.h * 0.5 : sx
      const z = l.rot.map((v) => v[2]),
        pos = sun ? z.map((n) => n * 100000) : l.pos
      const k = ((l.power * gain) / Math.PI) * (sun ? 1 : 100 / Math.PI)
      const samples = []
      for (let j = 0; j < 8; j++) {
        const a = j * 2.399963,
          r = sqrt((j + 0.5) / 8)
        const u =
          l.shape === 'RECTANGLE' ? (((j * 3) % 8) - 3.5) / 4 : r * Math.cos(a)
        const v = l.shape === 'RECTANGLE' ? (j - 3.5) / 4 : r * Math.sin(a)
        for (let h = 0; h < 3; h++)
          samples.push(
            pos[h] +
              (l.rot[h][0] * sx * u + l.rot[h][1] * sy * v) *
                (sun ? 100000 : 1),
          )
      }
      return {
        pos,
        z,
        energy: l.color.map((c) => k * c),
        sun,
        samples,
        radius: (sx + sy) * 0.5,
      }
    })
  }
  function clear() {
    coarse ??= new Int32Array(48 ** 3)
    coarse.fill(0)
    if (!cells || (cells.length > 131072 && used * 4 < cells.length))
      cells = new Int32Array(Math.max(131072, used * 2))
    else cells.fill(0, 0, used)
    used = 64 // offset 0 denotes an empty tile
    loX = loY = loZ = 192
    hiX = hiY = hiZ = 0
  }
  function localCell(x, y, z) {
    return (x & 3) | ((y & 3) << 2) | ((z & 3) << 4)
  }
  // Packed extinction and diffuse pigment. The owner identifies self-occlusion
  // already included in each independent two-sided bake.
  function fill(tile, offset, tag, alpha) {
    let start = coarse[tile]
    if (!start) {
      if (used === cells.length) {
        const larger = new Int32Array(Math.min(192 ** 3 + 64, used * 2))
        larger.set(cells)
        cells = larger
      }
      coarse[tile] = start = used
      used += 64
    }
    const key = start + offset,
      prior = cells[key],
      previous = (prior >> 6) & 255
    const ext = min(251, previous + alpha * (1 - previous / 255))
    cells[key] = (previous > alpha ? prior & ~(255 << 6) : tag) | (ext << 6)
  }
  function sameClip(a, b) {
    return (
      a === b ||
      (Array.isArray(a) &&
        Array.isArray(b) &&
        a.length === b.length &&
        a.every((v, i) => v === b[i]))
    )
  }
  function splat(q, owner, m, clip, emit) {
    const C = q.cloud
    const planes = Array.isArray(clip) ? clip : null
    const minY = planes ? -Infinity : clip
    // Free stems are uniformly fitted to the vase. Projected area changes
    // quadratically with the scale, while unit normals below do not.
    const area = m[0] ** 2 + m[1] ** 2 + m[2] ** 2
    const coverage = Math.abs(area - 1) < 1e-8 ? 1 : area
    const box = [192, 192, 192, 0, 0, 0]
    probes: for (let j = 0; j < C.length; j += 7) {
      const a = C[j],
        b = C[j + 1],
        c = C[j + 2]
      const wx = m[0] * a + m[4] * b + m[8] * c + m[12]
      const wy = m[1] * a + m[5] * b + m[9] * c + m[13]
      const wz = m[2] * a + m[6] * b + m[10] * c + m[14]
      if (wy < minY) continue
      if (planes) {
        for (let k = 0; k < planes.length; k += 4) {
          const d =
            planes[k] * wx +
            planes[k + 1] * wy +
            planes[k + 2] * wz +
            planes[k + 3]
          if (d < 0) continue probes
        }
      }
      const x = wx / step + 96,
        y = wy / step + 61,
        z = wz / step + 96
      const X = floor(x),
        Y = floor(y),
        Z = floor(z)
      if (X < 0 || X >= 191 || Y < 0 || Y >= 191 || Z < 0 || Z >= 191) continue
      loX = min(X, loX)
      loY = min(Y, loY)
      loZ = min(Z, loZ)
      hiX = max(X + 1, hiX)
      hiY = max(Y + 1, hiY)
      hiZ = max(Z + 1, hiZ)
      box[0] = min(box[0], X - 1)
      box[1] = min(box[1], Y - 1)
      box[2] = min(box[2], Z - 1)
      box[3] = max(box[3], X + 2)
      box[4] = max(box[4], Y + 2)
      box[5] = max(box[5], Z + 2)
      const pigment =
        ((clamp(C[j + 4]) * 63) << 14) |
        ((clamp(C[j + 5]) * 63) << 20) |
        ((clamp(C[j + 6]) * 63) << 26)
      for (let k = 0; k < 8; k++) {
        const i = X + (k & 1),
          h = Y + ((k >> 1) & 1),
          l = Z + (k >> 2)
        const amount =
          C[j + 3] *
          coverage *
          q.opacity *
          (1 - Math.abs(i - x)) *
          (1 - Math.abs(h - y)) *
          (1 - Math.abs(l - z))
        if (amount < 0.009) continue
        const key = localCell(i, h, l)
        const alpha = min(249, 255 * (1 - Math.exp(-amount * 1.93)))
        const tile = (i >> 2) + 48 * (h >> 2) + 2304 * (l >> 2)
        fill(tile, key, pigment | owner, alpha)
        if (emit) {
          const p = emit.end++
          // A tile has 64 cells. Its index and the six-bit local
          // address fit in one 23-bit value even at the far corner.
          emit.entries[p * 2] = (tile << 6) | key
          emit.entries[p * 2 + 1] = pigment | owner
          emit.weight[p] = alpha
        }
      }
    }
    return box
  }
  // Reapply immutable footprint entries in the same order as a fresh splat.
  // Weights stay in double precision to avoid accumulating rounding errors.
  function restore(box, { entries, weight, end }) {
    loX = min(loX, box[0] + 1)
    loY = min(loY, box[1] + 1)
    loZ = min(loZ, box[2] + 1)
    hiX = max(hiX, box[3] - 1)
    hiY = max(hiY, box[4] - 1)
    hiZ = max(hiZ, box[5] - 1)
    for (let i = 0; i < end; i++) {
      const addr = entries[i * 2]
      fill(addr >>> 6, addr & 63, entries[i * 2 + 1], weight[i])
    }
  }
  const sky = []
  for (let j = 0; j < 16; j++) {
    const y = (j + 0.5) / 8 - 1,
      r = sqrt(1 - y * y)
    sky.push(Math.cos(j * 2.39996) * r, y, Math.sin(j * 2.39996) * r)
  }
  let red = 0,
    green = 0,
    blue = 0
  // Between two drags only a small part of the occlusion grid changes.
  // A ray from a stationary probe can reuse its old transmission and bounced
  // colour if its entire segment misses both the old and new caster bounds.
  let memo, cursor, reuse, bounds
  function misses(x, y, z, u, v, w, d) {
    if (bounds[0] > bounds[3]) return true
    const ax = (bounds[0] - x) / u,
      bx = (bounds[3] - x) / u
    const ay = (bounds[1] - y) / v,
      by = (bounds[4] - y) / v
    const az = (bounds[2] - z) / w,
      bz = (bounds[5] - z) / w
    return (
      max(0, min(ax, bx), min(ay, by), min(az, bz)) >
      min(d, max(ax, bx), max(ay, by), max(az, bz))
    )
  }
  function ray(x, y, z, u, v, w, owner, bound) {
    if (!memo) return walk(x, y, z, u, v, w, owner, bound)
    const i = cursor
    cursor += 4
    if (reuse && misses(x, y, z, u, v, w, bound)) {
      red += memo[i + 1]
      green += memo[i + 2]
      blue += memo[i + 3]
      return memo[i]
    }
    const r = red,
      g = green,
      b = blue
    const tr = walk(x, y, z, u, v, w, owner, bound)
    memo[i] = tr
    memo[i + 1] = red - r
    memo[i + 2] = green - g
    memo[i + 3] = blue - b
    return tr
  }
  function walk(x, y, z, u, v, w, owner, bound) {
    let tr = 1
    for (let d = 0.85; d < bound; ) {
      const X = floor(x + 0.5 + u * d),
        Y = floor(y + 0.5 + v * d),
        Z = floor(z + 0.5 + w * d)
      if (X < loX || X > hiX || Y < loY || Y > hiY || Z < loZ || Z > hiZ) break
      const start = coarse[(X >> 2) + 48 * (Y >> 2) + 2304 * (Z >> 2)]
      if (!start) {
        d +=
          1 +
          min(
            u > 0 ? 3 - (X & 3) : X & 3,
            v > 0 ? 3 - (Y & 3) : Y & 3,
            w > 0 ? 3 - (Z & 3) : Z & 3,
          )
        continue
      }
      const packed = cells[start + localCell(X, Y, Z)]
      if (packed && (packed & 63) !== owner) {
        const e = (tr * ((packed >>> 6) & 255)) / 255
        const k = e / (63 * (1 + 0.024 * d))
        red += k * ((packed >>> 14) & 63)
        green += k * ((packed >>> 20) & 63)
        blue += k * (packed >>> 26)
        tr -= e
        if (tr < 0.045) break
      }
      d += 1
    }
    return tr
  }

  // Each surface probe receives area lights plus a low-frequency hemisphere
  // for coloured fill. Missing a light is independent of missing the sky.
  const width = 32
  function observe(g, owner, m) {
    const C = g.probes || g.cloud
    const field = new Float32Array((C.length / 7) * width)
    for (let i = 0, o = 0; i < C.length; i += 7, o += width) {
      const a = C[i],
        b = C[i + 1],
        c = C[i + 2]
      const X = m[0] * a + m[4] * b + m[8] * c + m[12],
        Y = m[1] * a + m[5] * b + m[9] * c + m[13],
        Z = m[2] * a + m[6] * b + m[10] * c + m[14]
      const x = X / step + 96,
        y = Y / step + 61,
        z = Z / step + 96
      red = green = blue = 0
      let blocked = 0
      for (let l = 0; l < lamps.length; l++) {
        const lamp = lamps[l],
          s = lamp.samples
        const k = o + 5 * l
        let vis = 0
        for (let j = 0; j < s.length; j += 3) {
          const dx = s[j] - X,
            dy = s[j + 1] - Y,
            dz = s[j + 2] - Z
          const d = sqrt(dx * dx + dy * dy + dz * dz),
            inv = 1 / max(0.1, d)
          vis += ray(
            x,
            y,
            z,
            dx * inv,
            dy * inv,
            dz * inv,
            owner,
            min(97, d / step),
          )
        }
        const dx = lamp.pos[0] - X,
          dy = lamp.pos[1] - Y,
          dz = lamp.pos[2] - Z
        const d2 = dx * dx + dy * dy + dz * dz,
          inv = 1 / sqrt(max(d2, 0.1))
        field[k] = dx * inv
        field[k + 1] = dy * inv
        field[k + 2] = dz * inv
        field[k + 3] = lamp.sun
          ? 1
          : max(0, (dx * lamp.z[0] + dy * lamp.z[1] + dz * lamp.z[2]) * inv) /
            (d2 + 0.48 * lamp.radius ** 2)
        field[k + 4] = 1 - vis / 8
        blocked += 8 - vis
      }
      let env = 0
      for (let j = 0; j < sky.length; j += 3)
        env += ray(x, y, z, sky[j], sky[j + 1], sky[j + 2], owner, 75)
      field[o + 25] = 1 - env / 16
      const denom = max(1, 16 - env + blocked)
      field[o + 26] = red / denom
      field[o + 27] = green / denom
      field[o + 28] = blue / denom
      field[o + 29] = clamp(
        sqrt((X - a) ** 2 + (Y - b) ** 2 + (Z - c) ** 2) / 4,
      )
    }
    return field
  }

  const A = new Float32Array(8),
    B = new Float32Array(8)
  function incident(out, field, o, x, y, z, thin) {
    const ambient = field[o + 25]
    let r = world[0],
      g = world[1],
      b = world[2],
      ar = r * ambient,
      ag = g * ambient,
      ab = b * ambient
    for (let l = 0; l < lamps.length; l++) {
      const j = o + l * 5,
        d = field[j] * x + field[j + 1] * y + field[j + 2] * z
      const k =
        (0.074 + max(0, d) * (1 - thin) + max(0, -d) * thin) * field[j + 3]
      const E = lamps[l].energy
      r += E[0] * k
      g += E[1] * k
      b += E[2] * k
      const absorbed = k * field[j + 4]
      ar += E[0] * absorbed
      ag += E[1] * absorbed
      ab += E[2] * absorbed
    }
    out[0] = r
    out[1] = g
    out[2] = b
    out[3] = ar / r
    out[4] = ag / g
    out[5] = ab / b
  }

  // Scratch buffers never cross the worker boundary. Reuse them for each
  // stem, and give large buffers back when the arrangement gets smaller.
  let change, sum, degree
  function reserve(vertices) {
    if (degree && degree.length >= vertices && degree.length <= 4 * vertices)
      return
    change = new Float32Array(vertices * 6)
    sum = new Float32Array(vertices * 6)
    degree = new Uint16Array(vertices)
  }
  function relight(g, F, m) {
    const P = g.ids.length,
      prior = g.ref,
      iso = g.solo,
      original = g.baked
    const n = g.normal
    const scale = Math.hypot(m[0], m[1], m[2])
    const unit = Math.abs(scale - 1) < 1e-8 ? g.norm : g.norm / scale
    const output = new Uint8Array((g.length ?? P) * 6)
    // An unchanged probe on an unmoved original has unit exposure ratio,
    // zero visibility delta and full retention, hence zero correction.
    // Its neighbours still participate in the final smoothing pass.
    let unchanged
    if (
      g.probes &&
      !g.restNormal &&
      prior &&
      m !== identity &&
      m.every((v, i) => v === identity[i])
    ) {
      change.fill(0, 0, P * 6)
      unchanged = new Uint8Array(F.length / width)
      probe: for (let i = 0; i < F.length; i += width) {
        for (let j = i; j < i + 30; j++) if (prior[j] !== F[j]) continue probe
        unchanged[i / width] = 1
      }
    }
    for (let i = 0; i < P; i++) {
      if (unchanged && unchanged[g.ids[i]]) continue
      const o = g.ids[i] * width,
        j = 3 * i
      const a = n[j] * unit,
        b = n[j + 1] * unit,
        c = n[j + 2] * unit
      const x = m[0] * a + m[4] * b + m[8] * c,
        y = m[1] * a + m[5] * b + m[9] * c,
        z = m[2] * a + m[6] * b + m[10] * c
      const kind = g.kind ? g.kind[i] : g.part,
        thin = g.transmission
          ? g.transmission[i] / 255
          : kind === 1
            ? 0.25
            : kind === 2
              ? 0.17
              : kind === 3
                ? 0.105
                : 0.034
      for (let side = 0; side < 2; side++) {
        const sign = side ? -1 : 1
        incident(A, F, o, sign * x, sign * y, sign * z, thin)
        if (prior) {
          if (g.restNormal) {
            const f = sign * unit,
              q = g.restNormal
            incident(B, prior, o, f * q[j], f * q[j + 1], f * q[j + 2], thin)
          } else incident(B, prior, o, sign * a, sign * b, sign * c, thin)
        }
        for (let h = 0; h < 3; h++) {
          const idx = 6 * i + side * 3 + h
          const occ = A[h + 3]
          const bounce = F[o + 26 + h]
          // High-albedo neighbours return a significant amount of diffuse fill.
          const loss = occ * (0.91 - 0.8 * sqrt(bounce))
          let value
          if (prior) {
            // Apply differences in visibility to the pristine plate. Fade its
            // residual to zero where a branch moved or its blocker vanished.
            const unlit = 3 * (iso[idx] / 255) ** 2,
              old = 3 * (original[idx] / 255) ** 2
            const baseOcc = B[3 + h],
              loss0 = baseOcc * (0.91 - 0.8 * sqrt(prior[o + 26 + h]))
            const ratio = max(0.4, min(1.9, (0.23 + A[h]) / (0.23 + B[h])))
            const delta = Math.abs(occ - baseOcc)
            const retain =
              (1 - F[o + 29]) *
              max(0, 1 - delta * 2.5) *
              min(1, (occ + 0.005) / (baseOcc + 0.005))
            const correction = old - unlit * (1 - loss0)
            // Opening a gap exposes more of the neighbouring high-albedo
            // surfaces, especially within white inflorescences.
            const returned = max(0, baseOcc - occ) * bounce * 0.54
            const cast = max(0, occ - baseOcc) * 0.28
            value =
              ratio *
              (unlit * max(0.04, 1 - loss + returned - cast) +
                correction * retain)
          } else if (iso) {
            // Library stems have their own self lighting, independent of
            // the example chosen by the user. Use an exposure-normalized fill.
            value =
              3 *
              (iso[idx] / 255) ** 2 *
              (kind >= 3 ? 1 : min(1.5, 0.61 + 0.5 * A[h])) *
              (1 -
                occ * (kind >= 3 ? 0.93 - 0.52 * bounce : 0.93 - 0.65 * bounce))
          } else {
            value = (0.105 + 0.91 * A[h]) * (1 - loss)
          }
          const ref = prior
            ? 3 * (original[idx] / 255) ** 2
            : iso
              ? 3 * (iso[idx] / 255) ** 2
              : 0
          change[idx] = value - ref
        }
      }
    }
    // Smooth the *delta*, keeping the fine detail within each petal intact.
    sum.fill(0, 0, P * 6)
    degree.fill(0, 0, P)
    const faces = g.index
    for (let i = 0; i < faces.length; i += 3) {
      const a = faces[i],
        b = faces[i + 1],
        c = faces[i + 2]
      degree[a] += 2
      degree[b] += 2
      degree[c] += 2
      for (let j = 0; j < 6; j++) {
        const x = a * 6 + j,
          y = b * 6 + j,
          z = c * 6 + j
        sum[x] += change[y] + change[z]
        sum[y] += change[x] + change[z]
        sum[z] += change[x] + change[y]
      }
    }
    const base = prior ? original : iso
    for (let i = 0; i < output.length / 6; i++) {
      const inv = 1 / (2 + degree[i])
      for (let k = 6 * i; k < 6 * i + 6; k++) {
        const energy =
          (sum[k] + 2 * change[k]) * inv + (base ? 3 * (base[k] / 255) ** 2 : 0)
        output[k] = min(255, Math.round(255 * sqrt(max(0, energy / 3))))
      }
    }
    return output
  }

  let previous = []
  // Keep the original sample indices and reference irradiance. Warp only
  // this object's light blockers, and the receiving probes on its own lane.
  function pressed(source, grid) {
    const grad = new Float64Array(3)
    const normal = source.normal?.slice()
    function transform(points, receiver) {
      const result = points.slice()
      const gradients = receiver
        ? new Float32Array((points.length / 7) * 3)
        : null
      for (let i = 0; i < points.length; i += 7) {
        const x = points[i],
          y = points[i + 1],
          z = points[i + 2]
        const k = warp(grid, x, y, z, receiver ? grad : null)
        if (!k) continue
        result[i] -= k * (x - grid.cx)
        result[i + 1] -= k * (y - grid.cy)
        result[i + 2] -= k * (z - grid.cz)
        if (receiver) gradients.set(grad, (i / 7) * 3)
      }
      if (receiver && normal) {
        for (let j = 0; j < source.ids.length; j++) {
          const vertex =
            j >= source.length
              ? source.halo[j - source.length]
              : j + (source.start || 0)
          if (vertex >= grid.count) continue
          const id = source.ids[j],
            at = id * 7,
            h = id * 3,
            i = j * 3
          if (!gradients[h] && !gradients[h + 1] && !gradients[h + 2]) continue
          const dot =
            (points[at] - grid.cx) * normal[i] +
            (points[at + 1] - grid.cy) * normal[i + 1] +
            (points[at + 2] - grid.cz) * normal[i + 2]
          const a = normal[i] + dot * gradients[h],
            b = normal[i + 1] + dot * gradients[h + 1],
            c = normal[i + 2] + dot * gradients[h + 2]
          const s = 1 / (source.norm * sqrt(a * a + b * b + c * c || 1))
          if (source.norm === 1) {
            normal[i] = a * s
            normal[i + 1] = b * s
            normal[i + 2] = c * s
          } else {
            normal[i] = Math.round(a * s)
            normal[i + 1] = Math.round(b * s)
            normal[i + 2] = Math.round(c * s)
          }
        }
      }
      return result
    }
    return {
      ...source,
      normal,
      restNormal: source.normal,
      cloud: transform(source.cloud, !source.probes && !!normal),
      probes: source.probes && transform(source.probes, true),
    }
  }
  function project(objects, reference, offsets) {
    clear()
    // Keep matching caster slots when an unrelated stem was replaced,
    // appended or removed. A changed slot owns a different grid tag, even
    // when the geometry has merely shifted along the list.
    const current = []
    let available = 200000
    bounds = [192, 192, 192, 0, 0, 0]
    function invalidate(box) {
      for (let j = 0; j < 3; j++) {
        bounds[j] = min(bounds[j], box[j])
        bounds[j + 3] = max(bounds[j + 3], box[j + 3])
      }
    }
    for (let i = objects.length; i < previous.length; i++)
      invalidate(previous[i].box)
    for (let i = 0; i < objects.length; i++) {
      const obj = objects[i]
      const source = cache.get(obj.key)
      const g = obj.elastic ? pressed(source, obj.elastic) : source,
        m = obj.matrix ? new Float64Array(obj.matrix) : identity
      const prior = previous[i]
      const matching = !reference && prior && prior.source === source
      const steady =
        matching &&
        g === prior.g &&
        sameClip(obj.clip, prior.clip) &&
        m.every((a, j) => a === prior.matrix[j])
      let footprint, box
      const length = (g.cloud.length / 7) * 8
      if (lane !== undefined && length <= available) {
        available -= length
        footprint = (matching && prior.footprint) || {
          entries: new Int32Array(length * 2),
          weight: new Float64Array(length),
          end: 0,
        }
      }
      if (steady && footprint && footprint === prior.footprint) {
        box = prior.box
        restore(box, footprint)
      } else {
        if (footprint) footprint.end = 0
        box = splat(g, i + 1, m, obj.clip ?? -Infinity, footprint)
      }
      if (!steady) {
        invalidate(box)
        if (prior) invalidate(prior.box)
      }
      current.push({
        g,
        source,
        box,
        matrix: m,
        clip: obj.clip,
        steady,
        footprint,
        rays: matching ? prior.rays : null,
      })
    }
    if (!reference) {
      let maximum = 0
      for (const { g } of current)
        if (lane === undefined || g.lane === lane)
          maximum = max(maximum, g.ids.length)
      reserve(maximum)
    }
    const result = []
    let budget = 1048576
    for (let i = 0; i < objects.length; i++) {
      const { g, matrix } = current[i]
      if (lane !== undefined && g.lane !== lane) continue
      const item = current[i]
      // Bound memory on mobile and on large compositions. Keep the single-
      // thread implementation independent for testing and low-memory fallback.
      memo = null
      if (g.probes) {
        const length = (g.probes.length / 7) * (lamps.length * 8 + 16) * 4
        if (length <= budget) {
          budget -= length
          reuse = item.steady && !!item.rays
          memo = item.rays ??= new Float64Array(length)
          cursor = 0
        } else item.rays = null
      }
      const f = observe(g, g.solo ? i + 1 : 0, matrix)
      if (reference) g.ref = f
      else {
        result[i] = relight(g, f, matrix)
        if (offsets) offsets[i] = g.start || 0
      }
    }
    previous = current
    memo = null
    return result
  }
  return ({ rig, sources, reference, objects, split, offsets }) => {
    if (rig) {
      previous = []
      setup(rig)
    }
    if (split) return partition(sources, split)
    for (const source of sources) {
      const g = source.cloud ? source : cluster(source)
      cache.set(
        source.key,
        lane === undefined || source.lane === lane
          ? g
          : { cloud: g.cloud, opacity: g.opacity, lane: source.lane },
      )
    }
    if (reference) {
      baseline = reference
      project(baseline, true)
      // Warm the incremental path and smoothing kernels on desktop while the
      // pristine photo is already visible, before the first release.
      if (!objects && lane !== undefined && sources.some((s) => s.probes))
        project(baseline, false)
    }
    if (!objects) return []
    const keep = new Set([...baseline, ...objects].map((o) => o.key))
    for (const key of cache.keys()) if (!keep.has(key)) cache.delete(key)
    return project(objects, false, offsets)
  }
}
