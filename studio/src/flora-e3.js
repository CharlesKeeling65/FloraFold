import {
  V,
  frame,
  stem,
  wood,
  stalk,
  sliver,
  blade,
  gradient,
  noise,
  TAU,
  sin,
  cos,
  bell,
  abs,
  PI,
  clamp,
  curve,
} from './plant-kit.js'
import { face, sky, along, held } from './plant-axis.js'

// Interpolate an orientation along a frond in a rotation-minimising frame.
// A pendant apex can point back down without making its pinnae invert.
function frond(path, count, bank = 0) {
  const frames = path.computeFrenetFrames(count, false)
  const spin = Math.atan2(frames.binormals[0].x, frames.normals[0].x) + bank
  return Array.from({ length: count + 1 }, (_, j) => {
    const o = path.getPointAt(j / count),
      d = path.getTangentAt(j / count)
    const n = frames.normals[j],
      l = frames.binormals[j]
    const wing = n
      .clone()
      .multiplyScalar(cos(spin))
      .addScaledVector(l, sin(spin))
    const up = wing.clone().cross(d).normalize()
    return { o, d, wing, up }
  })
}

// Asplenium has alternating short striae running out from the midrib.
// The fishtail form branches at the tip, each fork subdividing once more.
function asplenium(b, forked) {
  const s = stem(b, 14, 0.156, '#635221', '#81943d', 0.92),
    p = held(s)
  const path = curve(
    ...(forked
      ? [
          s.y(14),
          p(0.17, 19, -0.46),
          p(-0.36, 26, -1.36),
          p(-1.21, 32.83, 0.54),
          p(0.31, 38.76, 3.22),
          p(1.78, 42.15, 6.91),
        ]
      : [
          s.y(14),
          p(-0.54, 20, -0.21),
          p(-1.61, 26.4, 0.58),
          p(-1.78, 33.4, 2.24),
          p(0.18, 39.78, 4.32),
          p(3.1, 42.26, 7.19),
        ]),
  )
  const rows = frond(path, 152, forked ? 0.06 : -0.199)
  const parts = forked ? 4 : 1
  for (let i = 0; i < parts; i++) {
    const dir = i < 2 ? -1 : 1,
      inner = i === 1 || i === 2
    const l = dir * (inner ? -1 : 1)
    s.patch(
      forked ? 24 : 86,
      152,
      (u, v) => {
        const k = ((i + u) * 2) / parts - 1,
          r = abs(k)
        const { o, d, wing, up } = rows[Math.round(v * 152)]
        const q = clamp((v - 0.733) / 0.267),
          tip = clamp((v - 0.867) / 0.133)
        const w =
          (forked ? 3.26 : 3.07) *
          (0.017 + bell(v) ** (forked ? 0.66 : 0.84) * (0.81 + 0.43 * v))
        const spine =
          TAU * (31 * v - 0.69 * r + 0.23 * r * r + 0.017 * sin(29 * v))
        const vein = (0.5 + 0.5 * cos(spine)) ** 11
        const extra = forked
          ? dir * (3.88 * q ** 1.56 + 0.49 * q) +
            l * tip ** 1.36 * (0.83 + 0.16 * cos(i * 4))
          : 0
        const roll = 1.08 * v - 0.23 * sin(7 * v)
        const x = k * w * (1 + 0.081 * sin(33 * v + 1.74 * k) * r ** 3) + extra
        const ripple = sin(34 * v + 3.78 * k) + 0.39 * sin(59 * v + 1.23 * k)
        const z =
          w *
            (0.27 * r ** 1.52 -
              0.077 * (1 - r) ** 16 +
              0.015 * vein +
              0.194 * ripple * r ** 3) +
          0.15 * sin(6 * v) * x
        const turn = forked ? roll * 0.37 : roll
        const point = along(
          o,
          wing,
          x * cos(turn) - z * sin(turn),
        ).addScaledVector(up, x * sin(turn) + z * cos(turn))
        point.addScaledVector(
          d,
          w * (0.082 * sin(29 * v) * r * r + 0.146 * r * r) -
            (forked ? tip ** 2 * (inner ? 0.21 : 1.61) : 0),
        )
        const shade = gradient(
          '#2f5920',
          forked ? '#a6bd53' : '#9cc44e',
          0.212 +
            0.23 * v +
            0.19 * r +
            0.126 * vein +
            0.163 * (1 - r) ** 12 +
            0.123 * tip,
          1 + 0.088 * vein + 0.036 * ripple,
        )
        return [point, shade, 0.844 - 0.17 * r - 0.069 * v]
      },
      2,
    )
  }
  const mid = curve(
    ...rows
      .filter((_, j) => j % 4 === 0 && (!forked || j < 115))
      .map((r) => r.o),
  )
  wood(s, mid, 0.156, 0.016, '#695229', '#8e9e39', 8, 51, 2)
  return s.finish(0.659)
}

// Single pinnate sword fern and a trailing Nephrolepis. The rachis of
// the latter forms a long arch with shorter, close-set pendant blades.
function sword(b, hanging) {
  const s = stem(b, 15, hanging ? 0.118 : 0.132, '#3b4822', '#55622a', 0.91),
    p = held(s)
  const path = curve(
    ...(hanging
      ? [
          s.y(15),
          p(-0.15, 20.04, 0.33),
          p(0.51, 25.82, 0.93),
          p(3.48, 30.66, 1.3),
          p(7.92, 31.13, 1.87),
          p(12.09, 28.51, 2.68),
          p(14.56, 23.72, 3.51),
          p(15.87, 16.16, 4.52),
          p(15.57, 10.39, 5.73),
        ]
      : [
          s.y(15),
          p(0.49, 21, 0.37),
          p(0.49, 27, -0.23),
          p(-0.21, 34, 0.82),
          p(-2.41, 39.31, 2.88),
          p(-4.16, 41.04, 5.72),
        ]),
  )
  wood(s, path, 0.11, 0.017, '#4b5726', '#768a35', 7, 68, 2)
  const count = hanging ? 42 : 23
  const rows = frond(path, count * 4, hanging ? 1.17 : -0.24)
  for (const side of [-1, 1])
    for (let i = 0; i < count; i++) {
      const j = i * 4 + (side === -1 ? 1 : 3),
        { o, d, wing, up } = rows[j],
        t = j / (count * 4),
        k = i + 43 * side
      const amp = hanging
        ? 0.41 + 0.66 * bell(t * 0.936 + 0.053) ** 0.82
        : 0.38 + 0.72 * bell(t ** 0.779) ** 0.74
      const size = amp * (0.923 + 0.11 * noise(k))
      const axis = wing
        .clone()
        .multiplyScalar(side)
        .addScaledVector(d, 0.215 + 0.42 * t ** 3 + 0.053 * sin(7 * i))
        .addScaledVector(up, 0.095 * sin(6 * t) + 0.052 * noise(k))
        .normalize()
      const roll =
        face(axis, up) + 0.22 * sin(9 * t + side) + (hanging ? -0.34 : 0)
      const length = (hanging ? 3.36 : 5.24) * size
      const width = (hanging ? 0.439 : 0.516) * (0.624 + 0.355 * size)
      blade(
        s,
        o,
        axis,
        length,
        width,
        hanging ? '#385c24' : '#1b4828',
        i % 5 === 0 ? '#90b049' : hanging ? '#809f42' : '#57873c',
        {
          roll,
          twist: 0.21 * sin(5 * t + i),
          curve: 0.049,
          fall: hanging ? 0.19 : 0.094,
          fold: 0.186,
          shape: hanging ? 0.48 : 0.56,
          skew: hanging ? -0.03 : -0.223,
          teeth: hanging ? 6 : 10,
          edge: hanging ? 0.081 : 0.135,
          sway: 0.04 * side,
          n: 9,
          m: hanging ? 17 : 24,
          veins: 7,
        },
      )
    }
  const { o, d, up } = rows.at(-1)
  blade(s, o, d, hanging ? 1.32 : 2.28, 0.363, '#476a28', '#87b547', {
    roll: face(d, up),
    curve: 0.07,
    fall: 0.16,
    shape: 0.75,
    teeth: 9,
    edge: 0.096,
  })
  return s.finish()
}

// The alpine cutting is triangular and twice divided. Each pinna has its
// own rachilla and an unequal pair of decurrent pinnules at every node.
function alpine(b) {
  const s = stem(b, 15, 0.143, '#694b29', '#827036', 0.86),
    p = held(s)
  const path = curve(
    s.y(15),
    p(0.22, 21, -0.38),
    p(-0.59, 27.81, -1.04),
    p(-0.17, 34.15, 0.55),
    p(0.98, 39.77, 3.24),
    p(2.51, 42.02, 5.67),
  )
  wood(s, path, 0.12, 0.024, '#685e30', '#7c883d', 7, 48, 2)
  const rows = frond(path, 100, -0.1)
  for (let i = 0; i < 11; i++)
    for (const side of [-1, 1]) {
      const j = 8 + i * 8 + (side > 0 ? 2 : 0)
      const { o, d, wing, up } = rows[j]
      const angle = 0.17 + 0.44 * (j / 100) + 0.04 * sin(3 * i + 4 * side)
      const dir = wing
        .clone()
        .multiplyScalar(side)
        .addScaledVector(d, angle)
        .addScaledVector(up, 0.124 * cos(6 * i + side))
        .normalize()
      const extent = (10.68 - 0.829 * i) * (0.96 + 0.081 * noise(i + side * 33))
      const end = along(o, dir, extent)
        .addScaledVector(d, 0.071 * extent)
        .addScaledVector(up, -0.091 * extent)
      const axis = wood(
        s,
        [
          o,
          o
            .clone()
            .lerp(end, 0.482)
            .addScaledVector(up, 0.11 * extent),
          end,
        ],
        0.058 - i * 0.0024,
        0.015,
        '#59562a',
        '#839142',
        5,
        13,
        2,
      )
      const n = 11 - Math.floor(i * 0.78)
      for (let a = 0; a < n; a++)
        for (const polarity of [-1, 1]) {
          const t = (a + (polarity === 1 ? 0.541 : 0.213)) / n
          const start = axis.getPoint(t),
            u = axis.getTangent(t)
          const vector = d
            .clone()
            .multiplyScalar(polarity)
            .addScaledVector(
              u,
              0.59 + 0.061 * i + 0.47 * t * t + polarity * 0.18,
            )
            .addScaledVector(up, 0.17 * sin(a + side))
            .normalize()
          const size =
            (0.77 + 0.26 * bell(t + 0.121) - 0.11 * t) * (0.99 - i * 0.047)
          blade(
            s,
            start,
            vector,
            size * (1.23 + 0.22 * noise(i * 11 + a)),
            0.35 * size,
            '#2a4925',
            a % 3 ? '#7b9f43' : '#8aa645',
            {
              roll: face(vector, up),
              curve: 0.071,
              fall: 0.113,
              twist: 0.113 * sin(i * 5 + a),
              shape: 0.556,
              skew: -0.21,
              teeth: 5,
              edge: 0.168,
              veins: 4,
              n: 6,
              m: 11,
              fold: 0.16,
            },
          )
        }
      blade(s, end, dir, 0.87 - 0.027 * i, 0.28, '#54732c', '#92a046', {
        roll: face(dir, up),
        teeth: 5,
        edge: 0.116,
        n: 6,
        m: 11,
        fall: 0.141,
      })
    }
  const { o, d, up } = rows.at(-1)
  blade(s, o, d, 1.67, 0.49, '#385829', '#91b234', {
    roll: face(d, up),
    teeth: 7,
    edge: 0.138,
    fall: 0.094,
    twist: 0.21,
  })
  return s.finish(0.782)
}

// Dark, wiry branchlets with divided cuneate pinnules. A broad, lobed
// margin with forked vein traces distinguishes them from Ginkgo fans.
function maidenLeaf(s, o, d, size, normal, k) {
  const f = frame(o, d, face(d, normal) + 0.27 * sin(6 * k))
  s.patch(
    32,
    12,
    (u, t) => {
      const x = 2 * u - 1,
        a = (1.044 + 0.074 * sin(k)) * x
      const fold = 0.5 + 0.5 * cos(4 * TAU * u + 0.2 * sin(4 * u))
      const notch =
        0.19 * (1 - fold) ** 8 + 0.027 * (0.5 + 0.5 * sin(31 * PI * u))
      const r =
        (0.009 + 0.991 * t) *
        (1 - 0.153 * abs(x) + 0.031 * sin(k + 8 * x) - notch)
      const vein = (0.5 + 0.5 * cos(15 * TAU * u)) ** 5
      const p = f.at(
        size * r * sin(a),
        size * r * cos(a),
        size *
          (0.099 * bell(r) +
            0.097 * abs(x) * r +
            0.128 * r * r * sin(5 * x + k) +
            0.024 * fold * r +
            0.055 * x * r),
      )
      return [
        p,
        gradient(
          '#395f2e',
          k % 2 ? '#9abb47' : '#91c656',
          0.132 + 0.39 * t + 0.16 * vein + 0.11 * fold + 0.13 * x * x,
        ),
        0.72 - 0.22 * t,
      ]
    },
    2,
  )
}
function maiden(b) {
  const s = stem(b, 15, 0.082, '#291f1c', '#3b2920', 0.88),
    p = held(s)
  const line = wood(
    s,
    [
      s.y(15),
      p(0.35, 20, 0.14),
      p(-0.37, 25, 0.23),
      p(-0.48, 30, 0.71),
      p(1.16, 34.78, 0.87),
    ],
    0.076,
    0.022,
    '#291d18',
    '#553527',
    7,
    28,
  )
  const forks = [
    [0.074, -7.89, 19.57, 1.77],
    [0.164, 7.77, 21.63, -1.38],
    [0.33, -7.59, 25.8, -2.71],
    [0.441, 7.03, 27.89, 2.47],
    [0.581, -6.51, 31.14, 1.48],
    [0.677, 5.73, 32.32, -2.61],
    [1, 1.31, 36.18, 1.38],
  ]
  for (const [i, [t, x, y, z]] of forks.entries())
    if (s.visible(i)) {
      const root = line.getPoint(t),
        end = p(x, y, z)
      const l = wood(
        s,
        [
          root,
          root
            .clone()
            .lerp(end, 0.528)
            .add(V(-0.38 * Math.sign(x), 0.73, 0.27)),
          end,
        ],
        0.048,
        0.014,
        '#392422',
        '#533224',
        5,
        12,
      )
      for (let j = 0; j < 5; j++) {
        const v = 0.28 + 0.18 * j,
          base = l.getPoint(v),
          dir = l.getTangent(v)
        const f = frame(base, dir, face(dir, sky))
        const tangent = f
          .ray(j % 2 ? 0 : PI, j === 4 ? 0.14 : 0.89, j === 4 ? 1 : 0.6)
          .normalize()
        const tip = along(base, tangent, 1.12 + 0.535 * noise(i * 13 + j))
        const wire = stalk(
          s,
          base,
          tip,
          0.022,
          0.014,
          '#2a171a',
          '#382721',
          V(0, 0.119, -0.03),
          4,
          4,
        )
        for (let m = 0; m < (j < 4 ? 2 : 3); m++) {
          const k = i * 53 + j * 9 + m
          const o = wire.getPoint(m === 0 ? 0.316 : m === 1 ? 1 : 0.64)
          const split = frame(o, tangent, face(tangent, sky))
          const d = tangent
            .clone()
            .addScaledVector(
              split.x,
              m === 0 ? 0.892 : m === 1 ? (j < 4 ? -0.42 : 0.061) : -0.956,
            )
            .addScaledVector(split.z, 0.22 * sin(k))
            .normalize()
          const q = along(o, d, 0.47 + 0.07 * cos(i + j))
          stalk(
            s,
            o,
            q,
            0.014,
            0.009,
            '#302219',
            '#503820',
            V(0, 0.031, 0),
            3,
            3,
          )
          maidenLeaf(s, q, d, 0.852 + 0.305 * noise(k), sky, k)
        }
      }
    }
  return s.finish(0.808)
}

// The crozier is one tapering spiral, stalk first, then folded pinnules
// that close progressively towards the centre. Fine bronze scales sit on
// its convex side. Only the lower fanlets can be pruned separately.
function crozier(b) {
  const s = stem(b, 16, 0.186, '#485225', '#6d7836', 0.89),
    p = held(s)
  const a = wood(
    s,
    [s.y(16), p(0.18, 24, 0.3), p(-0.69, 31, 0.01), p(-1.43, 36.99, 0.34)],
    0.171,
    0.202,
    '#455923',
    '#869847',
    10,
    24,
    2,
  )
  const root = a.getPoint(1)
  const f = frame(root, V(-0.171, 0.997, 0.13), -0.31)
  const points = Array.from({ length: 81 }, (_, i) => {
    const t = i / 80,
      z = t * TAU * 1.618,
      r = 4.21 * (1 - t) ** 1.24 + 0.387
    return f.at(4.597 - r * cos(z), r * sin(z), 0.204 * sin(1.47 * z))
  })
  const coil = wood(s, points, 0.201, 0.126, '#617333', '#94ad48', 10, 114, 2)
  for (let j = 0; j < 37; j++) {
    const t = (j + 0.081) / 37,
      root = coil.getPoint(t),
      tangent = coil.getTangent(t)
    const dir = f.z
      .clone()
      .multiplyScalar(j % 2 ? 1 : -1)
      .addScaledVector(tangent, 0.63)
    const k = 0.98 - t * 0.59
    blade(s, root, dir, 0.86 * k, 0.36 * k, '#435421', '#b8c751', {
      curve: 0.179,
      roll: face(dir, tangent),
      shape: 0.58,
      twist: 0.52 * sin(j),
      teeth: 4,
      edge: 0.102,
      fall: 0.16,
      fold: 0.46,
      n: 8,
      m: 11,
    })
  }
  for (let j = 0; j < 306; j++) {
    const t = noise(5 * j + 13),
      line = j < 69 ? a : coil,
      o = line.getPoint(t),
      v = line.getTangent(t)
    const f = frame(o, v, TAU * noise(3 * j))
    const r = line === a ? 0.184 : 0.189 - 0.069 * t
    const start = f.point(0, r * 0.86)
    sliver(
      s,
      start,
      f.point(0, r + 0.114 * noise(j) + 0.052, 0.19 + 0.24 * noise(j + 84)),
      f.z,
      0.026 + 0.026 * noise(j + 74),
      '#8a5d2c',
      '#d0ab5e',
      f.ray(0, 0.041),
      5,
      3,
    )
  }
  for (let i = 0; i < 4; i++)
    if (s.visible(i)) {
      const t = 0.176 + 0.191 * i,
        o = a.getPoint(t)
      const d = V(
        i % 2 ? 0.95 : -0.94,
        0.637 + 0.147 * i,
        0.26 * sin(i * 5),
      ).normalize()
      const end = along(o, d, 4.13 - 0.39 * i)
      const spiral = stalk(
        s,
        o,
        end,
        0.077,
        0.039,
        '#536224',
        '#8d9c34',
        V(0, 0.45, 0.04),
        6,
        9,
      )
      const h = frame(o, d, face(d, sky))
      for (let j = 0; j < 11; j++) {
        const k = 0.301 + 0.068 * j,
          ax = spiral
            .getTangent(k)
            .multiplyScalar(0.671 + 0.17 * k)
            .addScaledVector(h.x, j % 2 ? 1 : -1)
            .normalize()
        blade(
          s,
          spiral.getPoint(k),
          ax,
          1.077 - 0.22 * k,
          0.269,
          '#42612c',
          '#99b44d',
          {
            roll: face(ax, sky),
            twist: 0.26,
            fold: 0.317,
            curve: 0.157,
            fall: 0.174,
            teeth: 6,
            edge: 0.115,
            m: 15,
            n: 8,
          },
        )
      }
    }
  return s.finish(0.862)
}

// Silver ragwort: continuous deeply indented blades with rounded lobules
// and a pale tomentose surface. An actual rolled rim catches the key light.
function dusty(b) {
  const s = stem(b, 16, 0.206, '#748066', '#a5ac96', 0.84),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(16),
      p(-0.54, 21, 0.1),
      p(-0.42, 25.2, 0.75),
      p(0.28, 28.7, 0.22),
      p(0.71, 32.31, -0.06),
    ],
    0.179,
    0.056,
    '#84917e',
    '#b0b69d',
    8,
    29,
  )
  const dirs = [
    [-0.94, 0.5, 0.24],
    [0.86, 0.63, -0.45],
    [-0.51, 0.59, -0.9],
    [0.29, 0.55, 0.91],
    [-0.93, 0.6, 0.15],
    [0.94, 0.73, 0.08],
    [-0.52, 0.98, 0.02],
    [0.36, 1, 0.35],
  ]
  for (const [i, vec] of dirs.entries())
    if (s.visible(i)) {
      const o = main.getPoint(0.068 + 0.131 * i),
        d = V(...vec).normalize()
      const base = along(o, d, 1.54 - i * 0.121)
      stalk(
        s,
        o,
        base,
        0.092,
        0.063,
        '#96a38b',
        '#b9baa6',
        V(0, -0.118, 0.036),
        6,
        5,
      )
      const f = frame(base, d, face(d, V(0.06, 0.404, 1)) + 0.36 * sin(5 * i)),
        len = 7.72 - i * 0.412
      s.patch(
        21,
        154,
        (u, t) => {
          const k = u * 2 - 1,
            x = abs(k),
            v = bell(t)
          const vein = TAU * (6.21 * t - 0.109 * k + 0.33 * t * t)
          const lobe = (0.5 + 0.5 * cos(vein)) ** 0.288
          const floret = 0.5 + 0.5 * cos(vein * 3.21 - 0.44)
          const w =
            (0.019 + v ** 0.546 * (0.341 + 0.569 * lobe + 0.127 * floret)) *
            (1 + 0.18 * t) *
            len *
            0.232
          const y = len * t + 0.135 * w * x
          const arch = len * (0.112 * v - (0.063 + 0.108 * noise(i)) * t * t)
          const relief =
            arch +
            w *
              (0.202 * k * k +
                0.095 * cos(vein * 0.43) * x ** 4 +
                0.217 * k * (t - 0.36))
          const pos = f.at(k * w + 0.22 * v * sin(i), y, relief)
          const shade = gradient(
            '#6f8276',
            '#e3e3d6',
            0.233 +
              0.36 * t +
              0.2 * x ** 3 +
              0.07 * floret +
              0.171 * (1 - x) ** 7 +
              0.16 * lobe,
            0.954 + 0.056 * sin(14 * u + 29 * t),
          )
          return [pos, shade, 0.79 - 0.18 * x - 0.036 * t]
        },
        2,
      )
    }
  return s.finish(0.951)
}

export function grow(b, def) {
  switch (def.slug) {
    case 'birdnest':
    case 'fishtail':
      return asplenium(b, def.slug === 'fishtail')
    case 'fern':
    case 'hanging':
      return sword(b, def.slug === 'hanging')
    case 'alpine':
      return alpine(b)
    case 'maiden':
      return maiden(b)
    case 'crozier':
      return crozier(b)
    case 'dusty':
      return dusty(b)
    default:
      throw Error('Unknown fern ' + def.code)
  }
}
