// Strelitzia reginae, cut without a leaf. The local +X axis points along
// the spathe. Dimensions are in studio centimetres from the neck.
import { CatmullRomCurve3, Color, CubicBezierCurve3, Vector3 } from 'three'
import { surface } from '../../src/garden.js'

export const strelitzia = {
  type: 84,
  name: '天堂鸟',
  code: 'B84',
  height: 50,
  radius: 6.1,
  color: '#fa8019',
  leaves: 0,
  role: 'main',
  family: '天堂鸟',
  form: '橙蓝鹤望兰',
  bloom: false,
}

const { PI, sin, cos, abs } = Math
const v = (x, y, z) => new Vector3(x, y, z)
const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)))
const olive = new Color('#486738')
const celadon = new Color('#aebe77')
const jade = new Color('#1b684a')
const patina = new Color('#67968c')
const wine = new Color('#671f36')
const carmine = new Color('#da2633')
const ivory = new Color('#ffe3a5')
const gold = new Color('#ffb904')
const fire = new Color('#fa5404')
const scarlet = new Color('#c32b06')
const indigo = new Color('#2a1761')
const azure = new Color('#4a42c4')
const lilac = new Color('#bcaff7')

// Paired cubic splines describe the lip and keel separately, including
// their continuous turn from the vertical peduncle into the horizontal
// bract. The third coordinates are half the split and the cheek radius.
const profile = (rows) =>
  new CatmullRomCurve3(
    rows.map(([x, y, z]) => v(x, y, z)),
    false,
    'catmullrom',
  )
const lip = profile([
  [-0.29, -5.4, 0],
  [-0.42, -4.08, 0],
  [-0.77, -2.4, 0],
  [-1.36, -0.75, 0.02],
  [-1.58, 0.52, 0.15],
  [-0.38, 0.96, 0.71],
  [1.98, 0.88, 0.81],
  [4.48, 0.72, 0.36],
  [7.12, 0.82, 0.083],
  [9.74, 1.07, 0.02],
  [11.93, 1.51, 0],
])
const keel = profile([
  [0.29, -5.4, 0.29],
  [0.38, -4.08, 0.4],
  [0.52, -3.05, 0.57],
  [0.86, -2.41, 0.73],
  [1.52, -1.99, 0.96],
  [2.67, -1.74, 1.12],
  [4.21, -1.41, 1.08],
  [6.01, -0.91, 0.83],
  [8.15, -0.12, 0.53],
  [10.1, 0.71, 0.24],
  [11.926, 1.498, 0.006],
])

function spathe(s) {
  s.patch(
    64,
    100,
    (u, t) => {
      const p = lip.getPoint(t)
      const q = keel.getPoint(t)
      const x = u * 2 - 1
      const a = x * PI
      const d = abs(x)
      const upper = (1 - cos(a)) / 2
      const opening = Math.max(0, p.z)
      const margin = d ** 9
      const streak = sin(35 * a + 3 * t + 1.6 * sin(4 * a + t))
      const depth = q.z * (1 + 0.006 * streak)
      const bend = 0.57 * t ** 3 + 0.074 * sin(5 * t) * t
      const point = v(
        q.x + (p.x - q.x) * upper,
        q.y +
          (p.y - q.y) * upper +
          opening * margin * (0.093 * x + 0.044 * sin(t * 36)),
        bend - depth * sin(a) - opening * x * upper ** 3,
      )
      const heel = sin(PI * Math.min(1, t / 0.67)) ** 3
      const tint = mix(olive, celadon, 0.41 - 0.24 * cos(a))
        .lerp(jade, Math.min(1, 1.87 * t))
        .lerp(
          patina,
          (0.25 + 0.083 * streak + 0.115 * cos(11 * a + 3 * t)) *
            sin(PI * t) ** 2,
        )
        .lerp(wine, 0.66 * t ** 4 + 0.44 * heel * upper ** 2)
        .lerp(
          carmine,
          (0.21 + 0.65 * sin(PI * t) ** 2) *
            (d ** 5 + 0.73 * heel * upper * (1 - margin)),
        )
        .lerp(ivory, 0.2 * d ** 31 * sin(PI * t) ** 2)
      return [point, tint, 0.96 - 0.28 * margin]
    },
    4,
  )
}

// A basal fold of pale, still enclosed tissue fills the slit beneath the
// flowers. Both the orange claws and the blue keel rise from inside it.
function cradle(s) {
  s.patch(
    32,
    38,
    (u, t) => {
      const a = PI * 2 * u
      const r = 0.01 + sin(PI * t) ** 0.65
      const p = v(
        -1.03 + 6.95 * t,
        0.11 + 0.25 * sin(PI * t) - 0.62 * r * cos(a),
        0.11 + 0.62 * r * sin(a),
      )
      const tint = mix(
        carmine,
        ivory,
        0.28 + 0.43 * t + 0.115 * sin(8 * a + 3 * t),
      )
      return [p, tint, 0.8]
    },
    4,
  )
}

// Each sepal has a different roll about its own moving midrib. Its two
// flanks curl back around the raised vein before tapering into a fine tip.
function sepal(s, curve, span, roll, twist, phase, young = false) {
  s.patch(36, 48, (u, t) => {
    const x = u * 2 - 1
    const d = abs(x)
    const rib = (1 - d) ** 11
    const vein = cos(25 * x + 2 * t + sin(6 * x + phase))
    const wave = sin(14 * t + phase + 3 * x)
    const curl = sin(6.4 * t + phase + 0.73 * sin(9 * t))
    const fibres = cos(
      41 * x + 1.1 * cos(5 * t + phase) + 1.6 * sin(6 * x + phase),
    )
    const lip = 0.53 * sin(18 * t - 2 * phase) + 0.47 * cos(31 * t + 3 * x)
    const theta =
      roll +
      twist * t +
      0.19 * sin(PI * t + phase) +
      0.31 * curl * t +
      0.23 * sin(2 * PI * t + phase) * t
    const width =
      span *
      (0.008 + 0.19 * (1 - t) ** 4 + sin(PI * t) ** 0.94 * (1.3 - 0.58 * t))
    const side =
      width *
      x *
      (1 +
        0.067 * x * cos(phase + 6 * t) +
        (0.036 * wave + 0.024 * lip) * d ** 3)
    const fold =
      width *
      ((0.071 + 0.074 * sin(PI * t)) * rib -
        (young ? 0.78 : 0.51 + 0.2 * curl) * d ** 1.53 +
        0.02 * vein +
        0.006 * fibres -
        0.048 * cos(9 * x + 0.6 * wave) * sin(PI * t) +
        (0.081 * wave + 0.077 * lip) * d ** 3)
    const axis = curve.getTangent(t)
    const across = v(axis.y, -axis.x, 0).normalize().applyAxisAngle(axis, theta)
    const point = curve
      .getPoint(t)
      .addScaledVector(across, side)
      .addScaledVector(across.cross(axis), fold)
    const warm =
      0.33 +
      0.53 * sin(PI * t) +
      0.093 * x +
      0.094 * vein +
      0.073 * fibres +
      0.15 * curl
    const tint = mix(gold, fire, warm)
      .lerp(scarlet, 0.59 * d ** 4 + 0.22 * sin(PI * t) ** 2 * (1 - x))
      .lerp(gold, 0.59 * rib + 0.19 * t ** 4 + 0.085 * (1 + vein))
      .lerp(ivory, 0.66 * (1 - t) ** 7 + 0.023 * (1 + fibres) * t)
    return [point, tint, 0.68 - 0.31 * t - 0.14 * d + 0.12 * rib + 0.029 * vein]
  })
}

// The paired blue petals form one projecting arrow. They share both
// seams, but flare laterally at the base and rise into a sharp dorsal fin.
function arrow(s, curve, scale) {
  // The style emerges from inside the fused petals just before their tip.
  // Lay its pale filament in the groove and fork the exposed stigma.
  for (const fork of [-1, 1]) {
    s.patch(8, 22, (u, t) => {
      const f = 0.59 + 0.41 * t
      const axis = curve.getTangent(f)
      const up = v(-axis.y, axis.x, 0).normalize()
      const r = 0.021 + 0.016 * (1 - t)
      const a = u * 2 * PI
      const point = curve
        .getPoint(f)
        .addScaledVector(axis, 0.31 * t ** 3)
        .addScaledVector(
          up,
          0.83 * (1 - t) ** 1.15 * (1 - 0.44 * (1 - t) ** 4) +
            r * cos(a) +
            0.105 * t ** 11,
        )
        .addScaledVector(
          axis.cross(up),
          r * sin(a) + fork * (r + 0.055 * t ** 10),
        )
      return [point, mix(lilac, ivory, t ** 3), 0.64]
    })
  }
  for (const side of [-1, 1]) {
    s.patch(28, 52, (u, t) => {
      const w = side === 1 ? u : 1 - u
      const a = PI * w
      const ridge = sin(PI * t)
      const wing = sin(PI * Math.min(1, t / 0.7)) ** 3
      const size =
        scale * (0.013 + 0.16 * (1 - t) ** 4 + ridge ** 0.85 * (1.37 - 0.9 * t))
      const rise =
        size *
        (0.55 * cos(a) -
          0.09 * w ** 8 -
          0.15 * sin(2 * a) +
          0.045 * wing * sin(4 * a))
      const breadth =
        size *
        side *
        sin(a) *
        (0.21 + 0.42 * wing + 0.13 * sin(2 * a) + 0.17 * wing * cos(4 * a))
      const axis = curve.getTangent(t)
      const up = v(-axis.y, axis.x, 0).normalize()
      const point = curve
        .getPoint(t)
        .addScaledVector(up, rise)
        .addScaledVector(axis.cross(up), breadth)
      const tint = mix(
        indigo,
        azure,
        0.27 + 0.34 * sin(PI * t) + 0.17 * sin(4 * a + 3 * t),
      )
        .lerp(
          lilac,
          0.33 * w ** 9 + 0.34 * (1 - w) ** 6 + 0.06 * sin(13 * a) ** 2,
        )
        .lerp(ivory, 0.48 * (1 - t) ** 9)
      return [point, tint, 0.69 - 0.25 * t - 0.16 * w]
    })
  }
}

export function meshStrelitzia(b) {
  const h = 39.35 - (b.cut ?? 0)
  const s = surface(2)
  // The first thirteen rings are also the collision spine of the stalk.
  const stem = new CatmullRomCurve3(
    [0, 1, 2, 3].map((i) => v(0, ((h - 4.05) * i) / 3, 0)),
  )
  s.tube(stem, [0.425, 0.355], (u, t) =>
    mix(olive, celadon, 0.38 - 0.18 * t + 0.123 * cos(4 * PI * u + 0.45 * t)),
  )
  const head = {
    patch(n, m, draw, organ) {
      s.patch(
        n,
        m,
        (u, t) => {
          const sample = draw(u, t)
          sample[0].y += h
          return sample
        },
        organ,
      )
    },
  }
  spathe(head)
  cradle(head)
  const arc = (...controls) => new CubicBezierCurve3(...controls)
  const left = arc(
    v(-0.12, 0.31, 0),
    v(-2.3, 4.3, -0.45),
    v(-4.93, 5.11, -1.62),
    v(-6.51, 8.04, -1.84),
  )
  const high = arc(
    v(0.02, 0.31, 0.12),
    v(-0.49, 4.03, 1.03),
    v(-1.99, 6.26, 1.92),
    v(-1.72, 10.71, 1.23),
  )
  const rear = arc(
    v(0.21, 0.31, -0.08),
    v(1.51, 4.95, -1.57),
    v(0.94, 7.08, -2.48),
    v(2.78, 9.48, -2.21),
  )
  const front = arc(
    v(0.21, 0.31, 0.15),
    v(1.32, 3.82, 1.6),
    v(4.77, 4.36, 2.21),
    v(6.45, 6.93, 2.56),
  )
  const bud = arc(
    v(2.68, 0.32, -0.02),
    v(3.27, 2.29, -0.26),
    v(6.05, 2.57, -0.89),
    v(7.43, 4.86, -1.07),
  )
  const guard = arc(
    v(2.42, 0.31, 0.17),
    v(3, 1.97, 0.61),
    v(6.36, 1.86, 0.25),
    v(7.92, 3.77, -0.24),
  )
  sepal(head, guard, 0.54, 0.9, -1.28, 2.51, true)
  sepal(head, left, 0.94, -0.97, 1.43, 0.52)
  sepal(head, high, 1.14, 0.38, -1.91, 1.8)
  sepal(head, rear, 0.95, -0.51, 1.78, 3.64)
  sepal(head, bud, 0.73, -0.39, 0.72, 1.3, true)
  arrow(head, front, 1.31)
  const mesh = s.mesh()
  const g = mesh.geometry
  // Cover the profile with small volumes, leaving the gaps above the bill
  // and between the sepals free for other stems and leaves.
  const focusHeads = [],
    focusRadii = []
  function focus(p, r) {
    p.y += h
    focusHeads.push(p)
    focusRadii.push(r)
  }
  for (const [x, y, z, r] of [
    [0, 0, 0, 1.41],
    [-0.05, -1.76, 0, 0.98],
    [-0.08, -3.13, 0, 0.56],
    [2.13, -0.39, 0.05, 1.54],
    [4.46, -0.24, 0.12, 1.24],
    [6.42, -0.03, 0.22, 0.95],
    [8.23, 0.42, 0.29, 0.68],
    [9.67, 0.84, 0.43, 0.48],
    [10.74, 1.18, 0.53, 0.37],
    [11.53, 1.4, 0.51, 0.19],
  ])
    focus(v(x, y, z), r)
  for (const [curve, r] of [
    [left, 1],
    [high, 1.2],
    [rear, 1],
    [front, 0.86],
    [bud, 0.68],
    [guard, 0.58],
  ]) {
    for (const t of [0.19, 0.38, 0.57, 0.75, 0.92])
      focus(curve.getPoint(t), r * (0.49 + 0.51 * sin(Math.PI * t)))
  }
  const first = g.attributes.organ.array.indexOf(1)
  Object.assign(g.userData, {
    focusHeads,
    focusRadii,
    petalRanges: [[first, g.attributes.position.count - first]],
  })
  return mesh
}
