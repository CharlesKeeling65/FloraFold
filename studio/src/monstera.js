// One mature Monstera leaf. Work in centimetres from the petiole insertion.
// Each interveinal sector has its own outline and, where appropriate, an
// opening between the midrib and a second split leading out to the margin.
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  Float32BufferAttribute,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface } from '../../src/garden.js'

export const monstera = {
  type: 78,
  name: '龟背芋',
  code: 'B78',
  height: 38,
  radius: 4.8,
  color: '#32693e',
  leaves: 0,
  role: 'leaf',
  family: '龟背芋',
  form: '裂叶',
  bloom: false,
}

const { PI, sin, cos, abs, exp } = Math
const V = (...args) => new Vector3(...args)
const columns = 46
// Centre height, half-width, edge height, sweep of the secondary vein.
const ribs = [
  [0, 7.56, -1.29, -3.07],
  [1.06, 8.29, 1.2, -1.49],
  [2.53, 8.9, 3.34, -1.13],
  [4.24, 9.05, 6.07, -0.56],
  [6.14, 8.52, 8.7, -0.32],
  [8.14, 7.3, 10.94, -0.14],
  [10.25, 5.4, 12.74, -0.07],
  [12.29, 3.26, 14.01, -0.012],
  [14, 1.02, 14.71, 0],
  [15.48, 0.086, 15.47, 0],
]
function profile(t, d) {
  const i = Math.min(8, Math.floor(t))
  const a = ribs[Math.max(0, i - 1)][d]
  const b = ribs[i][d],
    c = ribs[i + 1][d]
  const e = ribs[Math.min(9, i + 2)][d]
  const s = t - i
  return (
    b +
    s *
      0.5 *
      (c - a + s * (2 * a - 5 * b + 4 * c - e + s * (3 * (b - c) + e - a)))
  )
}

// For each space between ribs, column where the marginal cleft starts,
// its width at the rim, then the two ends and breadth of an enclosed hole.
const splits = [
  [
    [columns, 0, 15, 29, 0.14],
    [23, 0.24, 7, 17, 0.17],
    [16, 0.13, 6, 12, 0.11],
    [24, 0.26, 9, 19, 0.18],
    [14, 0.19],
    [21, 0.22, 7, 14, 0.12],
    [24, 0.14],
  ],
  [
    [28, 0.18],
    [17, 0.12, 5, 12, 0.11],
    [26, 0.21, 8, 20, 0.17],
    [15, 0.19],
    [19, 0.23, 6, 14, 0.16],
    [28, 0.12, 10, 23, 0.18],
    [34, 0.18],
  ],
]

function gap(col, sector) {
  if (!sector) return 0
  const [notch, flare, start, end, width] = sector
  if (width && col > start && col < end) {
    const x = (2 * (col - start)) / (end - start) - 1
    return width * Math.sqrt(1 - x * x) * (1 - 0.21 * x)
  }
  if (col <= notch) return 0
  const t = (col - notch) / (columns - notch)
  return flare * (0.41 * Math.sqrt(t) + 0.34 * t + 0.12 * t ** 4)
}

function lamina() {
  const position = [],
    color = [],
    uv = [],
    thickness = [],
    indices = []
  const green = new Color('#175339'),
    olive = new Color('#638732')
  const vein = new Color('#b8c87a')
  const tint = new Color()
  // Parameter t travels up the midrib. Integer t values follow a lateral
  // vein to its lobe. Curl narrows the apparent width of alternating lobes.
  function point(sign, col, t) {
    const f = col / columns
    const u = f * (0.29 + 0.71 * Math.sqrt(f))
    const wave = sin(PI * t) ** 2
    const q = Math.min(1, t, 9 - t)
    const lobe = sin(2.57 * t + 0.9 * sign)
    const radius =
      u *
      (1 -
        u ** 5 * ((0.05 + 0.026 * q) * wave * q * q + 0.032 * q * (1 + lobe)))
    const h = profile(t, 0)
    const w = profile(t, 1)
    const x =
      sign *
      w *
      radius *
      (1 + 0.058 * sign * cos(1.52 * t) + 0.034 * q * sin(3.37 * t + sign))
    const y =
      h +
      radius * (profile(t, 2) - h + 0.54 * sign * q * q * sin(1.3 * t)) +
      profile(t, 3) * sin(PI * radius) ** 0.86
    const r = abs(x)
    const mid = exp(-((r / (0.132 - 0.008 * t)) ** 2))
    const span = Math.min(1, w * 0.32)
    const age = 1 - 0.073 * t
    const side =
      exp(-320 * (t - Math.round(t)) ** 2) * span * (1 - u) * Math.min(1, t * 3)
    const pleat = Math.min(1, r * 0.75) * span
    // The shoulders roll backward while the drip tip and the lower two
    // lobes turn forward. Asymmetric torsion makes side views read clearly.
    const z =
      -0.32 * y +
      1.38 * sin((PI * h) / 15.48) -
      0.026 * r * r +
      0.145 * x * sin(0.49 * t - 1.8) +
      0.23 * pleat * wave +
      0.085 * pleat * lobe +
      u ** 3 *
        span *
        (0.33 * cos(5.59 * t + sign) +
          0.49 * sin(3.16 * t) +
          0.081 * sin(17 * t + sign)) +
      1.22 * (h / 15.48) ** 9 +
      0.088 * mid * age +
      0.023 * side
    position.push(x + 0.88 * sin(h * 0.265), y, z)
    const veinlet =
      Math.max(0, cos(2 * PI * (16 * u - 0.68 * t) + 0.3 * sin(1.7 * t))) ** 4
    tint
      .copy(green)
      .lerp(olive, 0.19 + 0.15 * sin(0.52 * x + 0.68 * y) + 0.085 * lobe * u)
      .multiplyScalar(
        0.76 +
          0.12 * wave +
          0.11 * u +
          0.075 * sin(2.1 * x + 1.3 * y) +
          0.038 * cos(15.9 * t + 24 * u),
      )
      .lerp(
        vein,
        0.58 * mid * age +
          0.24 * side * (1 - mid) +
          0.075 * veinlet * (1 - 0.63 * wave) * Math.min(1, r) +
          0.056 * u ** 20,
      )
    color.push(tint.r, tint.g, tint.b)
    uv.push(0.5 + x / 19.2, (y + 4.5) / 20)
    thickness.push(0.69 - 0.15 * u + 0.17 * mid * age + 0.07 * side)
    return thickness.length - 1
  }

  // Share the midrib and adjacent sector boundaries. A hole is a pair
  // of open edges with shared endpoints. No transparent triangles remain
  // to mask a branch behind it in WebGL selection, depth or shadow passes.
  const spine = []
  const steps = [0, 0.055, 0.17, 0.36, 0.58, 0.79, 0.93, 1]
  const last = steps.length - 1
  for (const sign of [-1, 1]) {
    let previousEdge
    for (let j = 0; j < 9; j++) {
      const edge = []
      let previous
      for (let col = 0; col <= columns; col++) {
        const mid =
          0.5 +
          0.094 * sin(j * 1.91 + sign) * sin((PI * col) / columns) +
          0.036 * sin(j * 2.47 + sign) * sin((3 * PI * col) / columns)
        const cut = gap(col, splits[sign < 0 ? 0 : 1][j])
        const row = []
        for (let i = 0; i < 2 * steps.length; i++) {
          const low = i <= last
          const t = low
            ? (mid - cut) * steps[i]
            : 1 - (1 - mid - cut) * steps[2 * last + 1 - i]
          if (i === 0 && previousEdge) row[i] = previousEdge[col]
          else if (!cut && i === last + 1) row[i] = row[last]
          else if (col === 0)
            row[i] = spine[j * steps.length * 2 + i] ??= point(sign, col, j + t)
          else row[i] = point(sign, col, j + t)
          if (!previous || !i || i === last + 1) continue
          const a = previous[i - 1],
            b = row[i - 1],
            c = row[i],
            d = previous[i]
          if (sign > 0) indices.push(a, b, c, a, c, d)
          else indices.push(a, c, b, a, d, c)
        }
        edge.push(row.at(-1))
        previous = row
      }
      previousEdge = edge
    }
  }
  roundRim(position, indices)
  const g = new BufferGeometry()
  for (const [name, attr, size] of [
    ['position', position, 3],
    ['color', color, 3],
    ['uv', uv, 2],
    ['organ', new Float32Array(thickness.length).fill(2), 1],
    ['thickness', thickness, 1],
  ])
    g.setAttribute(name, new Float32BufferAttribute(attr, size))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

function roundRim(position, indices) {
  // Round the lips of openings and the drip tips in the plane of the
  // sheet. Interior vertices stay on the ribs. Reject any move that
  // would flip the local face, including the tiny ones near the apex.
  // A blade uses 16-bit indices, so a pair fits in one integer.
  const halfEdges = new Set()
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j],
        b = indices[i + ((j + 1) % 3)]
      if (!halfEdges.delete(b * 65536 + a)) halfEdges.add(a * 65536 + b)
    }
  }
  const rim = new Map()
  for (const edge of halfEdges)
    rim.set(edge >>> 16, { next: edge & 0xffff, fan: [] })
  for (const [a, { next }] of rim) rim.get(next).prev = a
  for (let i = 0; i < indices.length; i += 3)
    for (let j = 0; j < 3; j++)
      rim
        .get(indices[i + j])
        ?.fan.push([indices[i + ((j + 1) % 3)], indices[i + ((j + 2) % 3)]])
  for (let round = 0; round < 6; round++) {
    const original = position.slice()
    for (const [i, { next, prev, fan }] of rim) {
      const [x, y, z] = [0, 1, 2].map(
        (d) =>
          0.5 * original[3 * i + d] +
          0.25 * (original[3 * next + d] + original[3 * prev + d]),
      )
      if (
        fan.every(
          ([a, b]) =>
            (position[3 * a] - x) * (position[3 * b + 1] - y) -
              (position[3 * b] - x) * (position[3 * a + 1] - y) >
            1e-6,
        )
      ) {
        position[3 * i] = x
        position[3 * i + 1] = y
        position[3 * i + 2] = z
      }
    }
  }
}

let template
export function meshMonstera(b) {
  const s = surface(3)
  const h = 22.75 - (b.cut ?? 0)
  // The placement code reads the first thirteen rings of this petiole.
  const axis = new CatmullRomCurve3([
    V(0, 0, 0),
    V(0, h * 0.42, 0),
    V(0, h * 0.81, 0),
    V(0, h + 0.16, 0),
  ])
  const base = new Color('#42642b'),
    tip = new Color('#94a957')
  s.tube(axis, [0.208, 0.152], (u, v) =>
    base.clone().lerp(tip, 0.24 + 0.28 * v + 0.17 * cos(PI * 2 * u)),
  )
  const mesh = s.mesh({ roughness: 0.56 })
  template ??= lamina()
  const leaf = template.clone().translate(0, h, 0)
  const stem = mesh.geometry
  mesh.geometry = mergeGeometries([stem, leaf])
  Object.assign(mesh.geometry.userData, stem.userData, {
    focusHeads: [],
    focusRadii: [],
    petalRanges: [],
  })
  stem.dispose()
  leaf.dispose()
  return mesh
}
