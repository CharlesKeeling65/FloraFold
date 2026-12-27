import { furl } from './custom.js'
import { variety, grow } from './varieties.js'
import { paperSleeve, sleeveWidth, tieRadius } from './sleeve.js'
import { sprig as botanical, gripPoint as stemGrip } from '../../src/garden.js'
import { cut, collar } from './arrangements.js'
import { portraitMesh, place, placeFree, stemPoint } from './portrait.js'
import { specimen, modelMesh } from './models.js'
import * as T from 'three'
import { flowers, clamp } from './state.js'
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
  function tube(points, r, c) {
    const line = new T.CatmullRomCurve3(points)
    const geo = new T.TubeGeometry(line, points.length * 3, r, 6, false)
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
  return { mesh, patch, tube, vertexCount: () => pos.length / 3 }
}
function polar(r, a, y) {
  return V(r * cos(a), y, r * sin(a))
}
function bloom(s, o, axis, type, scale, seed, petals) {
  scale *= petals?.scale ?? 1
  const q = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), axis.normalize())
  const map = (v) => v.multiplyScalar(scale).applyQuaternion(q).add(o)
  const color = petals?.color || flowers[type][4]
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
        petals
          ? C(color).multiplyScalar(0.62)
          : C(
              rose
                ? type
                  ? '#ffae43'
                  : '#c72b58'
                : tulip
                  ? '#e63833'
                  : '#bba5ce',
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
export function sprig(b, thumb = false, mounted = false) {
  return furl(rawSprig(b, thumb, mounted), b, thumb)
}
function rawSprig(b, thumb, mounted) {
  if (variety(b.type)) return grow(b)
  const authored = cut(b.type)
  if (authored) return portraitMesh(authored.doc, authored.slot, b.removed, mounted)
  if (specimen(b.type)) return modelMesh(b)
  // Older tinted projects have a custom petal radius and pigment.
  if (!b.petals && detailed(b.type)) return botanical(b, thumb)
  const s = surface(),
    t = b.type,
    H = flowers[t][2] - b.cut
  const bend = [1.4, -1.5, 3.2, 1, -2.3, 2.6][t]
  const point = (y) => V(bend * (y / H) ** 2, y, 0.7 * sin((y / H) * 3))
  const leaves = t === 5 ? 12 : 3
  s.tube(
    [point(0), point(H * 0.42), point(H * 0.8), point(H)],
    t < 3 ? 0.21 : 0.13,
    '#648249',
  )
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
  const petalStart = s.vertexCount()
  const focusHeads = t < 3 ? [point(H)] : []
  if (t < 3)
    bloom(
      s,
      point(H),
      V(0.1, 1, thumb ? 1.35 : t === 2 ? 0.25 : 0.63),
      t,
      1,
      1 + b.id * 0.37,
      b.petals,
    )
  if (t === 3 || t === 4) {
    const m = t === 3 ? 6 : 15
    for (let i = 0; i < m; i++) {
      const az = gold * i,
        h = t === 3 ? H - 4 + sin(i * 7.5) * 2.6 : H - i * 0.92
      const p = point(h).add(polar(t === 3 ? 3.1 : 1.2, az, i ? 0 : 2))
      focusHeads.push(p.clone())
      s.tube([point(h - 6), p], 0.075, '#688443')
      bloom(
        s,
        p,
        polar(0.6, az, 1).add(V(0, 0, 0.58)),
        t,
        t === 3 ? 0.9 : 0.54 + i * 0.045,
        i,
        b.petals,
      )
    }
  }
  const mesh = s.mesh()
  // Use the very same receptacles when metering a procedural branch.
  mesh.geometry.userData.focusHeads = focusHeads
  mesh.geometry.userData.petalStart = petalStart
  return mesh
}
const detailed = (t) => t === 0 || t === 2 || t === 5
export function gripPoint(type, cm, scene, b) {
  // Keep both eucalyptus forms on the very same curved insertion axis.
  if (type === 77) return stemGrip(5, cm - (b?.cut || 0), b?.cut || 0)
  if (detailed(type) && !b?.petals)
    return stemGrip(type, cm - (b?.cut || 0), b?.cut || 0)
  if (scene === 0 && cut(type)) return stemPoint(type, cm)
  const sample = specimen(type)
  if (!sample) return
  const y = clamp(cm, 0, 24),
    i = Math.floor(y)
  const [x, z] = sample.spine[i].map(
    (v, j) => v + (sample.spine[Math.min(i + 1, 24)][j] - v) * (y - i),
  )
  return V(x, cm, z)
}

export function pose(b, obj, hand, scene, radius) {
  const a = b.az * rad,
    k = b.tilt * rad
  const dir = V(sin(k) * sin(a), cos(k), sin(k) * cos(a))
  obj.quaternion.setFromUnitVectors(V(0, 1, 0), dir)
  obj.rotateY(rad * b.spin)
  const authored = cut(b.type)
  if (authored && scene !== 0) {
    obj.scale.setScalar(1)
    return place(b, obj, dir, hand)
  }
  const R = radius ?? (hand ? 1.5 : 4.8),
    h = Math.max(1, Math.hypot(b.x, b.z) / R)
  const pivot = V(b.x / h, 0, b.z / h)
  if (authored) {
    placeFree(b, obj, pivot)
    return pivot
  }
  const grip = gripPoint(b.type, b.cut + b.depth, scene, b)
  if (grip) obj.position.copy(pivot).sub(grip.applyQuaternion(obj.quaternion))
  else obj.position.copy(pivot).addScaledVector(dir, -b.depth)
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
      C(v > 0.65 ? '#bdae9c' : '#fff6e7').multiplyScalar(
        (0.9 + 0.1 * flute) * (0.52 + 0.48 * clamp((p.y + 17) / 3.4, 0, 1)),
      ),
    ]
  })
  return s.mesh({ roughness: 0.38 })
}
export function wrapper(p) {
  const g = new T.Group()
  p.layers.forEach((_, i) => g.add(paperSleeve(p, i)))
  if (p.ribbon) g.add(tieRibbon(p))
  return g
}

// The band circles the narrow, unflared tie, below the moving paper.
// Use the same band with the sculpted satin bow or the cotton tails.
export function tieRibbon(p, bandOnly = false) {
  const width = sleeveWidth(p.scene)
  const s = surface(),
    r = p.layers.length ? tieRadius(p.layers.length) + 0.14 : 2.15
  const columns = 90,
    rows = 5
  s.patch(columns, rows, (u, v) => [
    polar(r + 0.03 * sin(pi * v), turn * u, v * 1.47 - 1.58),
    C(p.silk),
  ])
  if (!bandOnly) {
    for (const k of [-1, 1]) {
      if (p.ribbon === 1)
        s.patch(9, 32, (u, v) => [
          V(
            k * (6 * sin(v * pi) + 0.4),
            1.45 * sin(v * turn) +
              (2 * u - 1) * (0.63 + sin(v * pi)) +
              0.95 * sin(v * pi) - 0.8,
            r + 1.22 + 1.5 * sin(v * pi) + sin(u * pi) + cos(v * pi) * u,
          ),
          C(p.silk),
        ])
      s.patch(5, 25, (u, v) => [
        V(
          k * (0.22 + v * 3 + u * 1.35 + sin(v * 5)),
          -v * (12 + k * 2) + u - 1.3,
          r + 0.22 + v * 4 + sin(v * 6),
        ),
        C(p.silk),
      ])
    }
    s.patch(24, 16, (u, v) => [
      V(
        1.28 * cos(turn * u) * sin(pi * v),
        0.91 * cos(pi * v) - 0.84,
        r + 0.86 + 0.87 * sin(turn * u) * sin(pi * v),
      ),
      C(p.silk).multiplyScalar(0.9 + 0.1 * cos(turn * u * 6)),
    ])
  }
  const ribbon = s.mesh({ roughness: p.ribbon === 1 ? 0.35 : 0.62 })
  ribbon.userData.ribbon = true
  // The band follows the cuff. The bow and both tails stay rigid.
  ribbon.userData.bandCount = (columns + 1) * (rows + 1)
  ribbon.geometry.scale(width, width, width)
  ribbon.geometry.translate(0, collar(p.scene), 0)
  return ribbon
}
