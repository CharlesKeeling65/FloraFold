import * as T from 'three'
import { flowers } from './state.js'
import { gardenRose, tulip } from './blooms.js'
import { foliage, receptacle } from './foliage.js'
const pi = Math.PI,
  turn = 2 * pi,
  rad = pi / 180,
  sin = Math.sin,
  cos = Math.cos,
  V = (...a) => new T.Vector3(...a),
  C = (c) => new T.Color(c)
const gold = 2.39996
// Accumulate a branch in one indexed mesh, with per-vertex petal and leaf shading.
export function surface(species) {
  const pos = [],
    rgb = [],
    idx = [],
    uv = [],
    organ = [],
    thickness = [],
    tubes = []
  const botanical = species !== undefined
  const defaults = [1, 0.4, 0.58, 1, 0.7, 0.6]
  function patch(n, m, fun, kind = 1) {
    const start = pos.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [v, c, depth] = fun(i / n, j / m)
        pos.push(v.x, v.y, v.z)
        rgb.push(c.r, c.g, c.b)
        if (botanical) {
          uv.push(i / n, j / m)
          organ.push(kind)
          thickness.push(depth ?? defaults[kind])
        }
        if (i * j) {
          const k = start + j * (n + 1) + i
          idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
        }
      }
  }
  function tube(line, r, c, kind = 3) {
    const base = Array.isArray(r) ? r[0] : r
    const taper = Array.isArray(r) ? r[1] - base : 0
    const geo = new T.TubeGeometry(line, line.points.length * 3, base, 6, false)
    const a = geo.attributes.position,
      normals = geo.attributes.normal,
      tex = geo.attributes.uv,
      b = geo.index.array,
      off = pos.length / 3,
      tint = typeof c === 'function' ? c : null,
      fixed = tint ? null : C(c)
    for (let i = 0; i < a.count; i++) {
      const u = tex.getY(i),
        v = tex.getX(i)
      const d = v * taper
      pos.push(
        a.getX(i) + d * normals.getX(i),
        a.getY(i) + d * normals.getY(i),
        a.getZ(i) + d * normals.getZ(i),
      )
      const col = tint ? tint(u, v) : fixed
      rgb.push(col.r, col.g, col.b)
      if (botanical) {
        uv.push(u, v)
        organ.push(kind)
        thickness.push(defaults[kind])
      }
    }
    for (let i = 0; i < b.length; i++) idx.push(off + b[i])
    // Preserve the analytic radial normals across the duplicate UV seam.
    if (botanical) tubes.push([off, normals.array])
    geo.dispose()
  }
  function mesh(params = {}) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    if (botanical) {
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setAttribute('organ', new T.Float32BufferAttribute(organ, 1))
      g.setAttribute('thickness', new T.Float32BufferAttribute(thickness, 1))
      g.userData.botanical = true
      g.userData.species = species
    }
    g.setIndex(idx)
    g.computeVertexNormals()
    // At a closed pole several UVs can share the same point. A degenerate
    // seam triangle has no normal; use the adjacent sample on its ring.
    const n = g.attributes.normal
    for (const [start, normals] of tubes) n.array.set(normals, start * 3)
    for (let i = 0; i < n.count; i++) {
      if (n.getX(i) || n.getY(i) || n.getZ(i)) continue
      let j = i + 1
      while (j < n.count && !(n.getX(j) || n.getY(j) || n.getZ(j))) j++
      n.copyAt(i, n, j < n.count ? j : i - 1)
    }
    const o = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.79,
        ...params,
      }),
    )
    o.castShadow = o.receiveShadow = true
    return o
  }
  return { mesh, patch, tube }
}
function polar(r, a, y) {
  return V(r * cos(a), y, r * sin(a))
}
function bloom(s, o, axis, type, scale, seed) {
  const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.normalize())
  const map = (v) => v.multiplyScalar(scale).applyQuaternion(q).add(o)
  const color = flowers[type][4]
  const ranunculus = type === 1,
    daisy = type === 3
  const n = ranunculus ? 53 : daisy ? 16 : 6,
    R = ranunculus ? 4.8 : daisy ? 2 : 1.55
  for (let i = 0; i < n; i++) {
    const a = seed + (ranunculus ? i * gold : (i * turn) / n),
      f = ranunculus ? Math.pow((i + 1) / n, 0.7) : 1
    const size =
      R * (ranunculus ? 0.08 + 0.92 * f : 1) * (0.96 + 0.05 * sin(i * 72))
    const base = C(color)
      .lerp(
        C(ranunculus ? '#ffae43' : '#bba5ce'),
        ranunculus ? 0.65 * (1 - f) : 0.04,
      )
      .multiplyScalar(0.92 + 0.09 * cos(i * 3.3))
    s.patch(ranunculus ? 13 : 10, ranunculus ? 8 : 7, (u, v) => {
      const x = u * 2 - 1,
        h = Math.pow(1 - x * x, 0.58),
        w = x * (0.36 + 0.64 * sin(pi * 0.72 * v))
      let y, r, b, tip
      if (ranunculus) {
        b = a + w * (1.31 - 0.5 * f) + 0.42 * v
        tip = v * (0.78 + 0.22 * h)
        y =
          -1.6 +
          tip * (5.7 - 2.85 * f * f + 0.44 * sin(i * 12)) +
          0.12 * sin(x * 12 + i) * v * v
        r =
          size *
            (0.14 +
              0.67 * sin(tip * 1.58) +
              0.23 * Math.pow(v, 5) * h * f +
              0.16 * x -
              0.09 * x * x) +
          0.15 * sin(i + 5 * x) * v
      } else {
        b = a + w * (daisy ? 0.2 : 0.94)
        r = size * (0.12 + 0.88 * v * (0.82 + 0.18 * h))
        y =
          (daisy ? 0.15 : 0.52) * v +
          Math.pow(x, 2) * 0.17 +
          0.17 * sin(i * 45) * v +
          0.28 * v * v
      }
      const tint = base
        .clone()
        .lerp(
          C('#fffdf5'),
          (ranunculus ? 0.12 + 0.42 * f : daisy ? 0.12 : 0.35) * v * v,
        )
      return [
        map(polar(r, b, y)),
        tint.multiplyScalar(
          (ranunculus ? 0.42 + 0.58 * v : 0.63 + 0.37 * v) *
            (0.97 + 0.03 * sin(32 * x + i)),
        ),
      ]
    })
  }
  if (type >= 3) {
    for (let j = 0; j < 25; j++) {
      const p = polar(
        0.43 * Math.sqrt(j / 25),
        gold * j,
        0.33 - (0.12 * j) / 25,
      )
      s.patch(5, 4, (u, v) => [
        map(polar(0.117 * sin(pi * v), turn * u, 0.15 * cos(pi * v)).add(p)),
        C(daisy ? (j % 3 ? '#ffb421' : '#d0800e') : '#fff3cf'),
      ])
    }
  }
}
// TubeGeometry samples the spline at equal arc-length intervals. Keep these
// exact ring centres for both posing and pointer tracking. Trimming rebuilds
// the stem from its new bottom, so insertion depth alone locates the grip.
const stems = new Map()
export function stem(type, cut) {
  const key = type + '/' + cut
  if (stems.has(key)) return stems.get(key)
  const H = flowers[type][2] - cut
  const bend = [1.4, -1.5, 3.2, 1, -2.3, 2.6][type]
  const point = (y) => {
    const t = y / H
    // A tulip leans from the neck, with a slight counter-curve below it.
    const neck = type === 2 ? sin(t * Math.PI) * t : 0
    return V(bend * t ** 2 - 3.7 * neck, y, 0.7 * sin(t * 3) - 1.6 * neck)
  }
  const line = new T.CatmullRomCurve3([
    point(0),
    point(H * 0.42),
    point(H * 0.8),
    point(H),
  ])
  const rings = line.getSpacedPoints(line.points.length * 3)
  const profile = { H, point, line, rings }
  if (stems.size >= 128) stems.delete(stems.keys().next().value)
  stems.set(key, profile)
  return profile
}

export function gripPoint(type, depth, cut = 0) {
  const { rings } = stem(type, cut)
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1],
      b = rings[i]
    if (depth <= b.y) return a.clone().lerp(b, (depth - a.y) / (b.y - a.y))
  }
  return rings.at(-1).clone()
}

// Only the preview mesh is repositioned. Centre on the visible corolla or
// the entire spray of eucalyptus, without including the bare lower stalk.
function frameThumbnail(mesh, type, H) {
  const { position, organ } = mesh.geometry.attributes
  const box = new T.Box3()
  const point = V()
  const spray = type === 5
  for (let i = 0; i < position.count; i++)
    if (organ.getX(i) === (spray ? 2 : 1))
      box.expandByPoint(point.fromBufferAttribute(position, i))
  if (box.isEmpty()) return
  if (spray) mesh.rotateZ(-0.29)
  const scale = spray ? 0.64 : type === 2 ? 1.35 : 1.09
  mesh.scale.setScalar(scale)
  mesh.position
    .set(spray ? 1 : 0, H + (spray ? -7 : type === 2 ? 2 : 0.55), 0)
    .addScaledVector(
      box.getCenter(point).applyQuaternion(mesh.quaternion),
      -scale,
    )
}

export function sprig(b, thumb = false) {
  const t = b.type,
    { H, point, line } = stem(t, b.cut)
  const botanical = t === 0 || t === 2 || t === 5
  const s = surface(botanical ? t : undefined)
  const seed = 1 + b.id * 0.37
  const axis = V(
    t === 2 && !thumb ? 0.37 : 0.1,
    1,
    thumb ? 1.35 : t === 2 ? 0.2 : 0.63,
  )
  if (botanical) {
    const section = (y) => gripPoint(t, y, b.cut)
    foliage(s, b, line, section, H, thumb)
    if (t !== 5) {
      const blossom = t === 0 ? gardenRose : tulip
      receptacle(s, t, section, H, axis, seed)
      blossom(s, point(H), axis, 1, seed, flowers[t][4])
    }
    const mesh = s.mesh()
    mesh.geometry.userData.focusHeads = t === 5 ? [] : [point(H)]
    if (thumb) frameThumbnail(mesh, t, H)
    return mesh
  }
  s.tube(line, t === 1 ? 0.21 : 0.13, '#648249')
  for (let j = 0; !thumb && j < 3; j++) {
    if (b.removed.includes(j)) continue
    const a = j * gold + t
    const y = flowers[t][2] * (0.34 + 0.155 * j) - b.cut
    const o = point(y),
      L = 8 + sin(j * 41)
    s.patch(8, 12, (u, v) => {
      const side = 2 * u - 1,
        edge = Math.pow(Math.max(0, sin(pi * v)), 0.86)
      const p = polar(
        0.84 * L * v,
        a,
        L * (0.86 * v - 0.73 * v * v) + 0.5 * side * side * edge,
      )
      p.add(polar(2.1 * side * edge, a + pi / 2, 0.72 * side * edge)).add(o)
      const tint = C('#4d7a42').lerp(
        C('#a4b75e'),
        0.22 * v + 0.14 * (j % 3) + (u === 0.5 ? 0.22 : 0),
      )
      return [p, tint]
    })
  }
  if (t === 1) bloom(s, point(H), axis, t, 1, seed)
  if (t === 3 || t === 4) {
    const m = t === 3 ? 6 : 15
    for (let i = 0; i < m; i++) {
      const az = gold * i,
        h = t === 3 ? H - 4 + sin(i * 7.5) * 2.6 : H - i * 0.92
      const p = point(h).add(polar(t === 3 ? 3.1 : 1.2, az, i ? 0 : 2))
      s.tube(new T.CatmullRomCurve3([point(h - 6), p]), 0.075, '#688443')
      bloom(
        s,
        p,
        polar(0.6, az, 1).add(V(0, 0, 0.58)),
        t,
        t === 3 ? 0.9 : 0.54 + i * 0.045,
        i,
      )
    }
  }
  return s.mesh()
}
export const gripRadius = (hand) => (hand ? 1.5 : 4)

export function pose(b, obj, hand) {
  const a = b.az * rad,
    k = b.tilt * rad
  const dir = V(sin(k) * sin(a), cos(k), sin(k) * cos(a))
  obj.quaternion.setFromUnitVectors(V(0, 1, 0), dir)
  obj.rotateY(rad * b.spin)
  const h = Math.max(1, Math.hypot(b.x, b.z) / gripRadius(hand))
  const pivot = V(b.x / h, 0, b.z / h)
  const local = gripPoint(b.type, b.depth, b.cut)
  obj.position.copy(pivot).sub(local.applyQuaternion(obj.quaternion))
  return pivot
}
export function vase() {
  const s = surface()
  const profile = new T.SplineCurve(
    [
      [3.9, -17],
      [5, -16.8],
      [6, -15.2],
      [7.15, -10],
      [6.64, -7],
      [4.9, -2],
      [5.1, -0.25],
      [5.2, 0],
      [4.8, 0],
      [4.6, -2],
      [6.1, -8],
      [5.1, -15.5],
      [0, -16],
    ].map((p) => new T.Vector2(...p)),
  )
  s.patch(192, 84, (u, v) => {
    const p = profile.getPoint(v),
      a = turn * u
    const flute = (0.5 + 0.5 * cos(a * 40)) ** 0.5
    return [
      polar(p.x + 0.125 * flute, a, p.y),
      C(v > 0.65 ? '#bdae9c' : '#fff6e7').multiplyScalar(0.9 + 0.1 * flute),
    ]
  })
  return s.mesh({ roughness: 0.38 })
}
export function wrapper(p) {
  const g = new T.Group()
  p.layers.forEach(({ mat, color }, j) => {
    const s = surface(),
      a0 = j * 1.32
    s.patch(132, 19, (u, v) => {
      const a = turn * u + a0,
        r = Math.abs(v - 0.36)
      const flute = sin(11 * a + j)
      return [
        polar(
          2.35 +
            j * 0.48 +
            Math.pow(r, 1.09) * (v < 0.36 ? 17 : 31) +
            flute * (0.1 + r * 0.95),
          a,
          (v - 0.36) * (32 + 3 * cos(5 * a + j) - 10 * sin(a)) - 1.65 * j * v,
        ),
        C(color).multiplyScalar((0.9 + 0.1 * flute) * (mat === 2 ? 0.74 : 1)),
      ]
    })
    const paper = s.mesh({
      transparent: mat === 1,
      opacity: mat === 1 ? 0.6 : 1,
      roughness: mat === 2 ? 1 : 0.71,
    })
    paper.renderOrder = j
    g.add(paper)
  })
  if (p.ribbon) {
    const s = surface(),
      r = 3.25 + 0.45 * p.layers.length
    s.patch(60, 3, (u, v) => [polar(r, turn * u, v * 2.6 - 2), C(p.silk)])
    for (const k of [-1, 1]) {
      if (p.ribbon === 1)
        s.patch(9, 32, (u, v) => [
          V(
            k * (7 * sin(v * pi) + 0.4),
            2 * sin(v * turn) + 2 * u - 1,
            r + 2 * sin(v * pi) + sin(u * pi),
          ),
          C(p.silk),
        ])
      s.patch(5, 25, (u, v) => [
        V(
          k * (1 + v * 3 + u * 1.7 + sin(v * 5)),
          -v * (12 + k * 2) + u - 0.8,
          r + v * 4 + sin(v * 6),
        ),
        C(p.silk),
      ])
    }
    g.add(s.mesh({ roughness: 0.28 }))
  }
  return g
}
