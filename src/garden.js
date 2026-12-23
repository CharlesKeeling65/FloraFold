import * as T from 'three'
import { flowers } from './state.js'
const pi = Math.PI,
  turn = 2 * pi,
  rad = pi / 180,
  sin = Math.sin,
  cos = Math.cos,
  V = (...a) => new T.Vector3(...a),
  C = (c) => new T.Color(c)
const gold = 2.39996
// Accumulate a branch in one indexed mesh, with per-vertex petal and leaf shading.
function surface() {
  const pos = [],
    rgb = [],
    idx = []
  function patch(n, m, fun) {
    const start = pos.length / 3
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const [v, c] = fun(i / n, j / m)
        pos.push(v.x, v.y, v.z)
        rgb.push(c.r, c.g, c.b)
        if (i * j) {
          const k = start + j * (n + 1) + i
          idx.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1)
        }
      }
  }
  function tube(line, r, c) {
    const geo = new T.TubeGeometry(line, line.points.length * 3, r, 6, false)
    const a = geo.attributes.position,
      b = geo.index.array,
      off = pos.length / 3,
      col = C(c)
    for (let i = 0; i < a.count; i++) {
      pos.push(a.getX(i), a.getY(i), a.getZ(i))
      rgb.push(col.r, col.g, col.b)
    }
    for (let i = 0; i < b.length; i++) idx.push(off + b[i])
    geo.dispose()
  }
  function mesh(params = {}) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    g.setIndex(idx)
    g.computeVertexNormals()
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
  const rose = type <= 1,
    tulip = type === 2,
    daisy = type === 3
  const n = [38, 53, 6, 16, 6][type],
    R = [5.4, 4.8, 3.1, 2, 1.55][type]
  for (let i = 0; i < n; i++) {
    const a = seed + (rose ? i * gold : (i * turn) / n),
      f = rose ? Math.pow((i + 1) / n, 0.7) : 1
    const size = R * (rose ? 0.08 + 0.92 * f : 1) * (0.96 + 0.05 * sin(i * 72))
    const base = C(color)
      .lerp(
        C(
          rose ? (type ? '#ffae43' : '#c72b58') : tulip ? '#e63833' : '#bba5ce',
        ),
        rose ? 0.65 * (1 - f) : 0.04,
      )
      .multiplyScalar(0.92 + 0.09 * cos(i * 3.3))
    s.patch(rose ? 13 : 10, rose ? 8 : 7, (u, v) => {
      const x = u * 2 - 1,
        h = Math.pow(1 - x * x, 0.58),
        w = x * (0.36 + 0.64 * sin(pi * 0.72 * v))
      let y, r, b, tip
      if (rose) {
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
      } else if (tulip) {
        b = a + 0.84 * w
        tip = v * (0.78 + 0.22 * h)
        r =
          size *
          (0.15 +
            0.75 * sin(tip * 2.48) +
            (0.13 * i) / 6 +
            0.17 * Math.pow(v, 6) * h)
        y = 7.4 * tip - 1 + 0.18 * cos(4 * x + i) * v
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
          C(tulip ? '#ffe7b0' : '#fffdf5'),
          (rose ? 0.12 + 0.42 * f : tulip ? 0.46 : daisy ? 0.12 : 0.35) * v * v,
        )
      return [
        map(polar(r, b, y)),
        tint.multiplyScalar(
          (rose ? 0.42 + 0.58 * v : 0.63 + 0.37 * v) *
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
function stem(type, cut) {
  const key = type + '/' + cut
  if (stems.has(key)) return stems.get(key)
  const H = flowers[type][2] - cut
  const bend = [1.4, -1.5, 3.2, 1, -2.3, 2.6][type]
  const point = (y) => V(bend * (y / H) ** 2, y, 0.7 * sin((y / H) * 3))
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

export function sprig(b, thumb = false) {
  const s = surface(),
    t = b.type,
    { H, point, line } = stem(t, b.cut)
  const leaves = t === 5 ? 12 : 3
  s.tube(line, t < 3 ? 0.21 : 0.13, '#648249')
  for (let j = 0; j < leaves; j++) {
    if (b.removed.includes(j)) continue
    const round = t === 5,
      a = round ? j * 2.98 : j * gold + t
    const y =
      flowers[t][2] * (round ? 0.37 + 0.053 * j : 0.34 + 0.155 * j) - b.cut
    const o = point(y),
      L = (round ? 6 - 0.24 * j : t === 2 ? 17 : 8) + sin(j * 41),
      W = round ? L * 0.49 : t === 2 ? 2 : 2.1
    if (thumb && !round) continue
    s.patch(8, 12, (u, v) => {
      const side = 2 * u - 1,
        edge = Math.pow(Math.max(0, sin(pi * v)), round ? 0.54 : 0.86)
      const p = polar(
        (t === 2 ? 0.45 : 0.84) * L * v,
        a,
        L * (t === 2 ? 1.15 * v - 0.31 * v * v : 0.86 * v - 0.73 * v * v) +
          0.5 * side * side * edge,
      )
      p.add(polar(W * side * edge, a + pi / 2, 0.72 * side * edge)).add(o)
      const tint = C(round ? '#719584' : '#4d7a42').lerp(
        C(round ? '#c5cfac' : '#a4b75e'),
        0.22 * v + 0.14 * (j % 3) + (u === 0.5 ? 0.22 : 0),
      )
      return [p, tint]
    })
  }
  if (t < 3)
    bloom(
      s,
      point(H),
      V(0.1, 1, thumb ? 1.35 : t === 2 ? 0.25 : 0.63),
      t,
      1,
      1 + b.id * 0.37,
    )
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
