// Self contained so the same solver runs in an offline Blob worker and in tests.
// All distances are in centimetres. The grid only stores light blockers, never
// the mesh used for drawing or picking.
export function makeTransport(rig, lane = 0, workers = 1) {
  const floor = Math.floor,
    min = Math.min,
    max = Math.max,
    sqrt = Math.sqrt
  // 8 MiB at 0.84 cm per voxel covers every tilt of a 44 cm stem.
  const size = 128,
    step = 0.84,
    center = size / 2,
    baseY = 40
  const stride = size * size,
    tiles = size / 4
  const cells = new Int32Array(stride * size)
  const coarse = new Uint8Array(tiles ** 3)
  let loX, hiX, loY, hiY, loZ, hiZ
  const cache = new Map()
  const touched = []
  const clamp = (x) => min(1, max(0, x))

  // One lighting probe per occupied cell in object space. Triangles larger
  // than a cell are sampled over their surface, including sheets of paper.
  function cluster(g) {
    const p = g.position,
      tri = g.index,
      color = g.color,
      tissue = g.transmission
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
      // Less extinction on the thin lip of a petal than on a rib or stem.
      // Keep the original sample count and probe locations on untagged meshes.
      const coverage = tissue
        ? area * (1 - (tissue[ia] + tissue[ib] + tissue[ic]) / (3 * 255))
        : area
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
            coverage / m,
            color[a],
            color[a + 1],
            color[a + 2],
          )
        }
      } else {
        const w = coverage / 3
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
    // Discard source positions and pigment once the blocker cloud exists.
    const { normal, index, opacity, part } = g
    return {
      normal,
      index,
      opacity,
      part,
      tissue,
      cloud: Float32Array.from(data),
      ids,
    }
  }

  const world = rig.ambient
  const lamps = rig.lights.map(({ position: pos, radius, flux }) => {
    // An orthonormal frame around the direction from the bouquet to the lamp.
    const [x, y, z] = [pos[0], pos[1] - 12, pos[2]]
    const d = Math.hypot(x, y, z),
      span = Math.hypot(x, z)
    const normal = [x / d, y / d, z / d]
    const u = span ? [z / span, 0, -x / span] : [1, 0, 0]
    const v = span
      ? [(-x * y) / (d * span), span / d, (-z * y) / (d * span)]
      : [0, 0, -Math.sign(y)]
    const samples = []
    for (let i = 0; i < 8; i++) {
      const angle = i * 2.399963,
        r = radius * sqrt((i + 0.5) / 8)
      for (let j = 0; j < 3; j++)
        samples.push(
          pos[j] + r * (Math.cos(angle) * u[j] + Math.sin(angle) * v[j]),
        )
    }
    const soft = 0.48 * radius ** 2
    return {
      pos,
      z: normal,
      samples,
      soft,
      energy: flux.map((c) => c * (d * d + soft)),
    }
  })

  function clear() {
    for (let i = 0; i < touched.length; i++) cells[touched[i]] = 0
    touched.length = 0
    coarse.fill(0)
    loX = loY = loZ = size
    hiX = hiY = hiZ = 0
  }
  // One byte of extinction and three bytes of diffuse pigment per cell.
  function fill(key, pigment, alpha) {
    const prior = cells[key],
      previous = prior & 255
    if (!prior) touched.push(key)
    const ext = min(251, previous + alpha * (1 - previous / 255))
    cells[key] = (previous > alpha ? prior & ~255 : pigment) | ext
  }
  function splat(q, m, minY) {
    const C = q.cloud
    const box = [size, size, size, 0, 0, 0]
    for (let j = 0; j < C.length; j += 7) {
      const a = C[j],
        b = C[j + 1],
        c = C[j + 2]
      const wx = m[0] * a + m[4] * b + m[8] * c + m[12]
      const wy = m[1] * a + m[5] * b + m[9] * c + m[13]
      const wz = m[2] * a + m[6] * b + m[10] * c + m[14]
      if (wy < minY) continue
      const x = wx / step + center,
        y = wy / step + baseY,
        z = wz / step + center
      const X = floor(x),
        Y = floor(y),
        Z = floor(z)
      if (
        X < 0 ||
        X >= size - 1 ||
        Y < 0 ||
        Y >= size - 1 ||
        Z < 0 ||
        Z >= size - 1
      )
        continue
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
        ((clamp(C[j + 4]) * 255) << 8) |
        ((clamp(C[j + 5]) * 255) << 16) |
        ((clamp(C[j + 6]) * 255) << 24)
      for (let k = 0; k < 8; k++) {
        const i = X + (k & 1),
          h = Y + ((k >> 1) & 1),
          l = Z + (k >> 2)
        const amount =
          C[j + 3] *
          q.opacity *
          (1 - Math.abs(i - x)) *
          (1 - Math.abs(h - y)) *
          (1 - Math.abs(l - z))
        if (amount < 0.009) continue
        const key = i + h * size + l * stride
        const alpha = min(249, 255 * (1 - Math.exp(-amount * 1.93)))
        const tile = (i >> 2) + tiles * (h >> 2) + tiles * tiles * (l >> 2)
        coarse[tile] = 1
        fill(key, pigment, alpha)
      }
    }
    return box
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
  function ray(x, y, z, u, v, w, bound) {
    if (!memo) return walk(x, y, z, u, v, w, bound)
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
    const tr = walk(x, y, z, u, v, w, bound)
    memo[i] = tr
    memo[i + 1] = red - r
    memo[i + 2] = green - g
    memo[i + 3] = blue - b
    return tr
  }
  function walk(x, y, z, u, v, w, bound) {
    let tr = 1
    for (let d = 0.85; d < bound; ) {
      const X = floor(x + 0.5 + u * d),
        Y = floor(y + 0.5 + v * d),
        Z = floor(z + 0.5 + w * d)
      if (X < loX || X > hiX || Y < loY || Y > hiY || Z < loZ || Z > hiZ) break
      if (!coarse[(X >> 2) + tiles * (Y >> 2) + tiles * tiles * (Z >> 2)]) {
        d +=
          1 +
          min(
            u > 0 ? 3 - (X & 3) : X & 3,
            v > 0 ? 3 - (Y & 3) : Y & 3,
            w > 0 ? 3 - (Z & 3) : Z & 3,
          )
        continue
      }
      const packed = cells[X + Y * size + Z * stride]
      if (packed) {
        const e = (tr * (packed & 255)) / 255
        const k = e / (255 * (1 + 0.024 * d))
        red += k * ((packed >>> 8) & 255)
        green += k * ((packed >>> 16) & 255)
        blue += k * (packed >>> 24)
        tr -= e
        if (tr < 0.045) break
      }
      d += 1
    }
    return tr
  }

  // Each surface probe receives area lights plus a low-frequency hemisphere
  // for coloured fill. Missing a light is independent of missing the sky.
  const envIndex = lamps.length * 5,
    width = envIndex + 4
  function observe(g, m) {
    const C = g.cloud
    const field = new Float32Array((C.length / 7) * width)
    for (let i = 0, o = 0; i < C.length; i += 7, o += width) {
      const a = C[i],
        b = C[i + 1],
        c = C[i + 2]
      const X = m[0] * a + m[4] * b + m[8] * c + m[12],
        Y = m[1] * a + m[5] * b + m[9] * c + m[13],
        Z = m[2] * a + m[6] * b + m[10] * c + m[14]
      const x = X / step + center,
        y = Y / step + baseY,
        z = Z / step + center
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
          vis += ray(x, y, z, dx * inv, dy * inv, dz * inv, min(97, d / step))
        }
        const dx = lamp.pos[0] - X,
          dy = lamp.pos[1] - Y,
          dz = lamp.pos[2] - Z
        const d2 = dx * dx + dy * dy + dz * dz,
          inv = 1 / sqrt(max(d2, 0.1))
        field[k] = dx * inv
        field[k + 1] = dy * inv
        field[k + 2] = dz * inv
        field[k + 3] =
          max(0, (dx * lamp.z[0] + dy * lamp.z[1] + dz * lamp.z[2]) * inv) /
          (d2 + lamp.soft)
        field[k + 4] = 1 - vis / 8
        blocked += 8 - vis
      }
      let env = 0
      for (let j = 0; j < sky.length; j += 3)
        env += ray(x, y, z, sky[j], sky[j + 1], sky[j + 2], 75)
      field[o + envIndex] = 1 - env / 16
      const denom = max(1, 16 - env + blocked)
      field[o + envIndex + 1] = red / denom
      field[o + envIndex + 2] = green / denom
      field[o + envIndex + 3] = blue / denom
    }
    return field
  }

  const A = new Float32Array(6)
  function incident(out, field, o, x, y, z, thin) {
    const ambient = field[o + envIndex]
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

  function relight(g, F, m) {
    const P = g.ids.length,
      n = g.normal
    const flux = new Float32Array(P * 6)
    const output = new Uint8Array(P * 6)
    // Petals transmit more light than paper, glazed ceramic and ribbon.
    const defaultThin = g.part === 1 ? 0.25 : g.part === 3 ? 0.105 : 0.034
    for (let i = 0; i < P; i++) {
      const thin = g.tissue ? g.tissue[i] / 255 : defaultThin
      const o = g.ids[i] * width,
        j = i * 3
      const a = n[j],
        b = n[j + 1],
        c = n[j + 2]
      const x = m[0] * a + m[4] * b + m[8] * c,
        y = m[1] * a + m[5] * b + m[9] * c,
        z = m[2] * a + m[6] * b + m[10] * c
      for (let side = 0; side < 2; side++) {
        const sign = side ? -1 : 1
        incident(A, F, o, sign * x, sign * y, sign * z, thin)
        for (let h = 0; h < 3; h++) {
          const blocked = A[h + 3]
          const bounce = F[o + envIndex + 1 + h]
          // Bright petals still occlude one another in a tightly folded
          // blossom. Limit colour bleed there to retain the inner folds.
          const loss =
            blocked *
            (g.tissue
              ? 0.88 - (0.42 + 0.24 * thin) * sqrt(bounce)
              : 0.91 - 0.8 * sqrt(bounce))
          flux[6 * i + side * 3 + h] = (0.105 + 0.91 * A[h]) * (1 - loss)
        }
      }
    }
    // Smooth incident light, leaving the original pigment untouched.
    const sum = new Float32Array(flux.length),
      degree = new Uint16Array(P)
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
        sum[x] += flux[y] + flux[z]
        sum[y] += flux[x] + flux[z]
        sum[z] += flux[x] + flux[y]
      }
    }
    for (let i = 0; i < output.length / 6; i++) {
      const inv = 1 / (2 + degree[i])
      for (let k = 6 * i; k < 6 * i + 6; k++) {
        const energy = (sum[k] + 2 * flux[k]) * inv
        output[k] = min(255, Math.round(255 * sqrt(max(0, energy / 3))))
      }
    }
    return output
  }

  let previous = []
  return ({ sources, objects }) => {
    const keep = new Set(objects.map((o) => o.key))
    for (const key of cache.keys()) if (!keep.has(key)) cache.delete(key)
    for (const source of sources) cache.set(source.key, cluster(source))
    clear()
    const sameOrder =
      previous.length === objects.length &&
      objects.every((o, i) => previous[i].g === cache.get(o.key))
    const current = []
    bounds = [size, size, size, 0, 0, 0]
    // Every lane sees all blockers, but each mesh is shaded on one lane only.
    const work = new Array(workers).fill(0)
    for (const [i, obj] of objects.entries()) {
      const g = cache.get(obj.key),
        prior = previous[i],
        m = obj.matrix
      const assigned = work.indexOf(min(...work))
      work[assigned] += g.ids.length + 8 * g.cloud.length
      const steady =
        sameOrder &&
        obj.clip === prior.clip &&
        m.every((v, j) => v === prior.matrix[j])
      const box = splat(g, m, obj.clip ?? -Infinity)
      if (sameOrder && !steady) {
        for (let j = 0; j < 3; j++) {
          bounds[j] = min(bounds[j], box[j], prior.box[j])
          bounds[j + 3] = max(bounds[j + 3], box[j + 3], prior.box[j + 3])
        }
      }
      current.push({ g, box, matrix: m, clip: obj.clip, steady, assigned })
    }
    const result = []
    // Bound the incremental ray cache to 2 MiB per worker.
    let budget = 524288
    for (const [i, item] of current.entries()) {
      const { g, matrix, assigned } = item
      if (assigned !== lane) continue
      memo = null
      const length = (g.cloud.length / 7) * (lamps.length * 8 + 16) * 4
      if (length <= budget) {
        budget -= length
        reuse = item.steady && !!previous[i].rays
        memo = item.rays =
          (sameOrder && previous[i].rays) || new Float32Array(length)
        cursor = 0
      }
      result[i] = relight(g, observe(g, matrix), matrix)
    }
    previous = current
    memo = null
    return result
  }
}
