import {
  V,
  Z,
  frame,
  stem,
  wood,
  stalk,
  oval,
  sliver,
  blade,
  leaf,
  gradient,
  noise,
  polar,
  TAU,
  gold,
  sin,
  cos,
  bell,
  abs,
  PI,
  clamp,
  exp,
} from './plant-kit.js'
import { face, sky, offset, along, held } from './plant-axis.js'
import { tepal, calyx, filament, bud } from './plant-blooms.js'

// A Vanda raceme. Face each bloom along its own pedicel, then restore the
// hanging lip relative to gravity. The violet net follows the curved tissue.
function orchid(s, o, d, k, scale) {
  const roll = face(d, V(0, -1, 0)) + 0.195 * sin(k * 8)
  const f = frame(o, d, roll)
  oval(s, f.at(0, -0.052), d, 0.296, 0.31, '#645144', '#b379ac', 5, 12, 6)
  const petals = [
    [-PI / 2, 2.576, 1.102, -0.109],
    [0.823, 2.694, 1.071, -0.139],
    [PI - 0.823, 2.694, 1.091, -0.144],
    [-0.302, 2.624, 1.279, 0.174],
    [PI + 0.302, 2.658, 1.247, 0.189],
  ]
  const violet = gradient('#752786', '#a43e8b', noise(k + 14))
  for (const [i, [a, h, w, level]] of petals.entries()) {
    const key = k * 17 + i
    s.patch(
      34,
      40,
      (u, t) => {
        const x = u * 2 - 1,
          y = abs(x),
          amp = bell(t)
        const width =
          w *
          (0.017 + amp ** 0.48 * (0.561 + 0.778 * t)) *
          (1 + 0.047 * y ** 4 * cos(23 * t + i + 3 * x))
        const h1 = h * t * (0.977 + 0.063 * noise(key))
        const curl =
          level * (1 + 0.87 * t) +
          0.259 * sin(PI * (t - 0.029)) +
          0.345 * width * y * y -
          0.095 * x * width +
          0.146 * t * t * cos(4 * i)
        const r = f.point(
          a + 0.073 * amp * sin(key),
          scale * (0.093 + h1),
          scale * (curl + 0.084 * sin(29 * t + 3 * x) * y ** 3),
          scale * width * x,
        )
        const fade = clamp((t - 0.076) * 5.179) * clamp((1 - y) * 5.66)
        const grid =
          0.5 +
          0.5 *
            sin((x * 6.93 + 0.411 * sin(t * 8) + 0.21 * t) * PI) *
            sin((t * 13.21 + 0.387 * cos(9 * x) + i) * PI)
        const line = clamp((grid - 0.393) * 2.31)
        const hue = gradient('#e1b3de', '#ffe8ef', 0.21 + 0.41 * y + 0.251 * t)
        const color = gradient(
          hue,
          violet,
          (0.178 + 0.66 * fade + 0.151 * amp) * (0.392 + 0.61 * line),
        )
        return [r, color, 0.732 - 0.257 * y - 0.041 * t]
      },
      1,
    )
  }
  for (const side of [-1, 1]) {
    tepal(
      s,
      f,
      PI * 0.5 + 0.81 * side,
      (t, x, y, v) => [
        0.138 + 0.465 * t,
        0.221 + 0.636 * t,
        0.021 + 0.271 * v ** 0.68,
      ],
      '#670a61',
      '#b3449a',
      { n: 11, m: 12, cup: 0.521, bank: 0.094 * side },
    )
  }
  // A keeled tongue with paired auricles, two bright pollinia and a
  // recurved, darker landing platform below the column.
  s.patch(
    20,
    21,
    (u, t) => {
      const x = u * 2 - 1,
        w = 0.041 + 0.31 * bell(t) ** 0.57 * (0.876 + 0.27 * cos(t * 7))
      const y = 0.032 + 0.264 * t + 1.046 * t * t
      const z =
        0.321 + 0.811 * bell(t * 0.789) + 0.081 * x * x + 0.051 * cos(8 * x)
      const pt = f.at(x * w, z, y)
      const col = gradient(
        '#681155',
        '#c42d94',
        0.215 + 0.36 * t + 0.25 * x * x + 0.138 * cos(11 * x),
      )
      return [
        pt,
        gradient(
          col,
          '#f9ae46',
          clamp((0.462 - t) * 4.1) * clamp(2 - abs(x) * 4),
        ),
        0.729 - 0.128 * t,
      ]
    },
    1,
  )
  oval(
    s,
    f.at(0, 0.433, -0.085),
    d,
    0.203,
    0.43,
    '#913284',
    '#f5d4ea',
    4,
    14,
    9,
    0.779,
    roll,
  )
  for (const side of [-1, 1])
    oval(
      s,
      f.at(0.077 * side, 0.807, -0.105),
      d,
      0.073,
      0.087,
      '#d69a28',
      '#fff8cf',
      4,
      9,
      6,
    )
  s.focus(f.at(0, 0.217), 2.651 * scale)
}
function vanda(b) {
  const s = stem(b, 16, 0.162, '#4f552d', '#69743b', 0.856),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(16),
      p(-0.178, 22, -0.169),
      p(0.85, 28, 0.04),
      p(0.641, 34.67, 0.113),
      p(-0.39, 39.67, 0.538),
      p(-1.74, 43.3, 0.557),
    ],
    0.148,
    0.05,
    '#4a6533',
    '#858b41',
    9,
    38,
  )
  const row = [
    [0.158, -2.786, 21.16, 1.98, -0.539, 0.106, 1, 1.05],
    [0.287, 3.161, 24.22, 1.72, 0.42, 0.163, 1, 1.036],
    [0.438, -1.572, 28.11, 2.29, -0.239, 0.151, 1, 1.011],
    [0.582, 3.49, 31.652, 1.43, 0.762, 0.168, 1, 0.99],
    [0.717, -2.44, 34.317, 2.273, -0.638, 0.275, 1, 0.94],
    [0.821, 1.951, 37.84, 1.23, 0.57, 0.264, 1, 0.801],
  ]
  for (const [i, [t, x, y, z, dx, dy, dz, scale]] of row.entries()) {
    const a = main.getPoint(t),
      q = p(x, y, z),
      d = V(dx, dy, dz).normalize()
    wood(
      s,
      [
        a,
        a
          .clone()
          .lerp(q, 0.493)
          .add(V(0.053, -0.267, -0.731)),
        along(q, d, -0.72),
        q,
      ],
      0.086,
      0.094,
      '#667a37',
      '#c291b9',
      7,
      13,
    )
    sliver(
      s,
      a,
      offset(a, Math.sign(x) * 0.32, 0.87, 0.1),
      Z,
      0.166,
      '#485928',
      '#819444',
      V(),
      5,
      4,
    )
    orchid(s, q, d, i + 1, scale)
  }
  for (let j = 0; j < 3; j++) {
    const a = main.getPoint(0.881 + 0.059 * j),
      dir = V(j === 1 ? 0.603 : -0.598, 0.516 + 0.253 * j, 0.489).normalize()
    const q = along(a, dir, 0.79 + 0.63 * (2 - j))
    stalk(s, a, q, 0.068, 0.056, '#425326', '#8b8253')
    bud(
      s,
      q,
      dir,
      0.713 - 0.164 * j,
      1.737 - 0.401 * j,
      '#885384',
      '#e3b6dd',
      j,
      { count: 3, green: '#777952', n: 16, m: 11 },
    )
  }
  return s.finish(0.779)
}

// Sandersonia's inflated six-keeled perianth is suspended on a hairpin
// pedicel. A short constricted neck opens again at the bottom of each lamp.
function lanterns(b) {
  const s = stem(b, 16, 0.143, '#627533', '#819638', 0.883),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(16),
      p(-0.422, 22.57, 0.737),
      p(0.42, 28.43, 0.531),
      p(0.74, 33.49, -0.193),
      p(-0.721, 39.04, 0.029),
      p(-1.54, 43, 0.84),
    ],
    0.124,
    0.041,
    '#587633',
    '#a0ad45',
    8,
    27,
  )
  const lamps = [
    [0.129, -4.94, 23.83, 0.221, 1.08],
    [0.245, 4.19, 27.11, 0.97, 1.071],
    [0.398, -3.38, 30.71, 2.52, 1.011],
    [0.496, 4.64, 33.315, -1.461, 0.911],
    [0.635, -4.53, 36.131, -0.213, 0.77],
    [0.751, 2.35, 39.119, 2.677, 0.654],
    [0.889, -3.536, 41.91, 1.58, 0.46],
  ]
  for (const [i, [t, x, y, z, k]] of lamps.entries()) {
    const root = main.getPoint(t),
      o = p(x, y, z)
    const mid = root
      .clone()
      .lerp(o, 0.691)
      .add(V(0, 1.189 + 0.411 * k, 0.319))
    const hook = wood(
      s,
      [root, mid, offset(o, -0.177 * Math.sign(x), 1.06, 0.202), o],
      0.061,
      0.042,
      '#6c7731',
      '#9b9f4b',
      6,
      16,
    )
    const d = hook.getTangent(1),
      f = frame(o, d, i * 0.41)
    oval(s, o, d, k * 0.218, 0.171, '#738029', '#95a630', 5, 8, 5)
    const tip = gradient('#f6840f', '#c9ca39', clamp((i - 3) * 0.327))
    const size = k * 3.159
    s.patch(
      48,
      35,
      (u, t) => {
        const a = -TAU * u,
          ridge = 0.5 + 0.5 * cos(a * 6),
          flair = clamp((t - 0.83) / 0.17)
        const neck = 1 - 0.388 * exp(-(((t - 0.891) * 9.691) ** 2))
        const span =
          k * (0.152 + 1.216 * bell(t * 0.916) ** 0.56) * (1 - 0.113 * t) * neck
        const r =
          span * (0.939 + 0.084 * ridge + 0.036 * sin(a * 3 + 0.32)) +
          k * 0.218 * flair ** 2
        const depth = size * (t + 0.048 * flair ** 3 * (ridge - 0.5))
        const col = gradient(
          '#ffd74d',
          tip,
          0.071 + 0.788 * bell(0.827 * t) ** 0.749 + 0.137 * t,
          0.923 + 0.084 * ridge,
        )
        const edge = gradient(col, '#b55a1a', flair ** 9 * 0.513)
        return [
          f.point(a, r, depth),
          gradient(edge, '#91a033', clamp((0.159 - t) * 6.53)),
          0.776 - 0.262 * t,
        ]
      },
      1,
      true,
    )
    for (let j = 0; j < 6; j++) {
      const a = (TAU * j) / 6
      sliver(
        s,
        o,
        f.point(a, 0.21 * k, size * 0.931),
        f.ray(a + PI / 2),
        0.046 * k,
        '#9c5b19',
        '#bb6415',
        V(),
        4,
        3,
        0.723,
      )
    }
    s.focus(f.at(0, size * 0.501), k * 1.379)
  }
  const leaves = [
    [0.17, -0.759, 0.483],
    [0.255, 3.533, 0.956],
    [0.37, 1.231, 0.464],
    [0.556, -0.794, 0.493],
    [0.623, 2.008, 1.229],
    [0.81, 4.169, 1.079],
    [0.999, 0.168, 1.291],
  ]
  for (const [i, [t, a, y]] of leaves.entries())
    if (s.visible(i)) {
      const o = main.getPoint(t),
        dir = polar(a, 1, y).normalize()
      blade(
        s,
        o,
        dir,
        6.123 - 0.29 * i,
        0.771 - 0.046 * i,
        '#39812d',
        '#aac759',
        {
          roll: face(dir, sky) + 0.246 * cos(i * 5),
          curve: 0.149,
          fall: 0.235,
          twist: 0.632 * sin(i * 5),
          skew: -0.174,
          shape: 0.87,
          sway: 0.084 * sin(i),
          m: 31,
          n: 14,
        },
      )
    }
  return s.finish(0.721)
}

// Freesia has a bent, one-sided spike. The lowermost buds open first.
// Every trumpet starts at a curved tube and ends in unequal rounded lobes.
function freesia(b) {
  const s = stem(b, 16, 0.163, '#446126', '#729132', 0.934),
    p = held(s)
  const path = wood(
    s,
    [
      s.y(16),
      p(-0.51, 22.33, -0.018),
      p(-0.49, 29.32, 0.591),
      p(0.64, 33.51, 0.46),
      p(3.34, 36.51, -0.537),
      p(7.38, 37.568, -1.382),
      p(11.269, 37.56, -1.99),
    ],
    0.154,
    0.037,
    '#607724',
    '#98a846',
    8,
    36,
  )
  const row = [
    [0.37, [-3.31, 31.618, 2.013], [-0.456, 0.68, 0.884], 1.061],
    [0.46, [2.677, 33.248, 2.654], [0.61, 0.674, 0.828], 0.981],
    [0.558, [0.49, 36.55, -1.348], [-0.31, 0.926, 0.474], 1.003],
    [0.647, [4.06, 37.53, 1.188], [0.23, 0.895, 0.683], 0.827],
    [0.726, [6.92, 38.428, 0.966], [0.432, 0.852, 0.327], 0.759],
  ]
  for (const [i, [t, pt, vector, sz]] of row.entries()) {
    const o = path.getPoint(t),
      q = p(...pt),
      d = V(...vector).normalize(),
      f = frame(q, d, face(d, sky) + 0.169 * sin(i))
    const g = wood(
      s,
      [
        o,
        o
          .clone()
          .lerp(q, 0.44)
          .add(V(-0.16, -0.212, -0.038)),
        q,
      ],
      0.103,
      0.136,
      '#637a25',
      '#b9b947',
      7,
      9,
    )
    calyx(s, q, d, 0.492 * sz, 0.831 * sz, 3, {
      phase: i,
      base: '#59762e',
      tip: '#bfbd4c',
    })
    const base = g.getPoint(0.12)
    sliver(
      s,
      base,
      offset(o, 0.71, 1.748, -0.147),
      Z,
      0.317,
      '#547923',
      '#96a445',
      V(0.22, 0.14, 0),
      5,
      7,
    )
    s.patch(
      60,
      17,
      (u, t) => {
        const a = -TAU * u,
          v = 0.5 + 0.5 * cos(6 * a)
        const r = 0.171 + 0.767 * t ** 1.89
        const tint = gradient(
          '#efd643',
          '#fff2a9',
          0.096 + 0.515 * t + 0.17 * v,
        )
        return [
          f.point(a, sz * r, sz * t * 1.95),
          gradient(tint, '#a2ae35', clamp(1.099 - 4.42 * t)),
          0.754 - 0.156 * t,
        ]
      },
      1,
      true,
    )
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6
      const k = 1 + 0.087 * cos(3 * a) + 0.063 * sin(i * 4 + j)
      s.patch(
        16,
        17,
        (u, t) => {
          const x = 2 * u - 1,
            y = abs(x)
          const arc =
            a +
            x * (PI / 6) * (0.994 - 0.004 * bell(t) - 0.828 * t ** 6) +
            0.096 * t
          const r = sz * (0.938 + 1.105 * k * t ** 1.57 + 0.101 * bell(t))
          const h =
            sz *
            (1.95 +
              1.323 * k * t -
              0.337 * t ** 3 +
              0.191 * t * y * y +
              0.059 * t * sin(13 * x + j) * y ** 4)
          const edge = gradient(
            '#ffe15a',
            '#fff4a9',
            0.089 + 0.667 * t + 0.101 * y,
          )
          return [
            f.point(arc, r, h),
            gradient(
              edge,
              '#eba01e',
              clamp((0.815 - t) * 1.224) *
                clamp(1 - abs(x) * 2.87) *
                (j < 3 ? 0.856 : 0.255),
            ),
            0.624 - 0.19 * t - 0.053 * y,
          ]
        },
        1,
      )
    }
    for (let j = 0; j < 3; j++) {
      const a = (TAU * j) / 3
      filament(
        s,
        f.at(0, 0.657),
        f.point(a, 0.308, 1.748 * sz),
        f.point(a, 0.494, 2.51 * sz),
        0.04,
        0.081,
        {
          base: '#f6c73e',
          tip: '#fff4c1',
          anther: '#efa029',
          pollen: '#ffe960',
          shape: 2.28,
          size: 9,
        },
      )
    }
    s.focus(f.at(0, sz * 2.123), 1.97 * sz)
  }
  for (let i = 0; i < 5; i++) {
    const t = 0.791 + i * 0.0514,
      o = path.getPoint(t),
      d = V(
        0.616 + i * 0.159,
        1.104 - 0.211 * i,
        0.429 * cos(i * 4),
      ).normalize()
    const q = along(o, d, 0.43)
    stalk(s, o, q, 0.089, 0.056, '#597624', '#828b35')
    bud(
      s,
      q,
      d,
      0.547 - 0.083 * i,
      2.367 - 0.324 * i,
      '#ddcb4a',
      '#ffe579',
      i,
      { over: 0.196 + i * 0.158, green: '#7e9835', count: 6 },
    )
  }
  for (const [i, [t, x, z]] of [
    [0.021, -0.71, -0.378],
    [0.049, 0.37, -0.71],
    [0.122, 0.024, 0.761],
  ].entries())
    if (s.visible(i)) {
      const d = V(x, 1, z)
      blade(
        s,
        path.getPoint(t),
        d,
        16.266 - 2.119 * i,
        0.745,
        '#305a27',
        '#85a539',
        {
          roll: face(d, sky),
          curve: 0.073,
          fall: 0.077,
          twist: 0.463,
          fold: 0.492,
          shape: 0.747,
          n: 15,
          m: 44,
        },
      )
    }
  return s.finish(0.765)
}

// The floristry name 深山樱 denotes a fine pink in the carnation family.
// Thin bifurcated stalks end in pink-edged, five-petalled flowers.
function dianthus(b) {
  const s = stem(b, 15, 0.116, '#57713a', '#739351', 0.871),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(15),
      p(0.26, 20.31, -0.37),
      p(-0.26, 24.34, 0.21),
      p(0.01, 28.8, -0.21),
      p(-0.59, 34.76, 0.31),
    ],
    0.096,
    0.04,
    '#587744',
    '#86a163',
    7,
    19,
  )
  const sites = [
    [0.128, -5.21, 26.67, 1.628],
    [0.234, 4.51, 27.931, -1.645],
    [0.373, -3.68, 30.96, -1.599],
    [0.467, 1.143, 30.149, 3.386],
    [0.637, 4.021, 33.91, -0.208],
    [0.971, -0.489, 35.694, 0.871],
  ]
  for (const [i, [t, x, y, z]] of sites.entries()) {
    const root = main.getPoint(t),
      q = p(x, y, z)
    const l = wood(
      s,
      [
        root,
        root
          .clone()
          .lerp(q, 0.52)
          .add(V(x * 0.123, 0.024, 0.11)),
        q,
      ],
      0.067,
      0.03,
      '#52713b',
      '#82a059',
      6,
      12,
    )
    for (let j = 0; j < 4; j++) {
      const a = i * 1.143 + j * gold
      const d = polar(a, j ? 0.67 : 0.228, 0.77)
        .add(V(0, 0.03, 0.407))
        .normalize()
      const o = l.getPoint(j === 0 ? 1 : 0.484 + 0.099 * j)
      const base = j
        ? q
            .clone()
            .add(polar(a, 2.103 + 0.261 * noise(i * 3 + j), -0.836 - 0.339 * j))
        : q
      const seed = i * 13 + j
      if (j)
        wood(
          s,
          [
            o,
            o
              .clone()
              .lerp(base, 0.54)
              .add(V(0.039, -0.316, -0.082)),
            base,
          ],
          0.036,
          0.022,
          '#638244',
          '#74914b',
          5,
          6,
        )
      const size = 0.844 + 0.22 * noise(seed + 14)
      const f = calyx(s, base, d, 0.34, 0.721, 5, {
        phase: a,
        base: '#3d692c',
        tip: '#8fa451',
        out: 0.733,
      })
      if (j === 3 || (j === 2 && i % 2 === 0)) {
        bud(s, f.at(0, 0.341), d, 0.236, 0.771, '#d99bae', '#fff4ed', a, {
          over: 0.357,
          n: 12,
          m: 8,
        })
        continue
      }
      oval(s, f.at(0, 0.468), d, 0.203, 0.096, '#9e4864', '#efd48c', 4, 11, 6)
      for (let m = 0; m < 5; m++) {
        const aa = (TAU * m) / 5
        s.patch(
          24,
          11,
          (u, t) => {
            const x = u * 2 - 1,
              r = abs(x)
            const edge =
              0.064 * (0.5 + 0.5 * cos(11 * PI * u)) + 0.194 * (1 - r) ** 9
            const radius =
              size *
              (0.077 + 1.132 * t - 0.167 * r * r * t ** 5 - edge * t ** 5)
            const h =
              0.39 +
              size *
                (0.618 * t - 0.271 * t ** 3 + 0.091 * r * r * t - 0.053 * x * t)
            const angle =
              aa + x * (PI / 5) * (1.002 + 0.024 * bell(t) - 0.217 * t ** 5)
            const blush = gradient(
              '#b74173',
              '#f3c6ce',
              0.29 + 0.693 * t + 0.116 * r,
            )
            const color = gradient(
              blush,
              '#fffefa',
              clamp((t - 0.11) * 2.481 + 0.173 * cos(u * 16)),
            )
            return [f.point(angle, radius, h), color, 0.684 - 0.197 * t]
          },
          1,
        )
      }
      for (let n = 0; n < 8; n++) {
        const a = n * gold
        const tip = f.point(a, 0.258, 0.984 + 0.179 * noise(seed + n))
        sliver(
          s,
          f.at(0, 0.493),
          tip,
          f.ray(a + PI / 2),
          0.021,
          '#b14c71',
          '#fff6e4',
          V(),
          4,
          3,
          0.776,
        )
        oval(s, tip, d, 0.033, 0.054, '#733645', '#b69572', 4, 5, 3, 0.7, n)
      }
      s.focus(f.at(0, 0.738), size * 1.093)
    }
  }
  for (let i = 0; i < 4; i++)
    if (s.visible(i)) {
      const o = main.getPoint(0.091 + i * 0.156)
      for (let j = 0; j < 2; j++) {
        const d = polar(PI * j + i * 0.811, 1, 0.813)
        blade(s, o, d, 4.214 - i * 0.289, 0.381, '#30542a', '#789456', {
          roll: face(d, sky),
          shape: 0.706,
          curve: 0.167,
          twist: 0.34,
          fold: 0.397,
          fall: 0.118,
          n: 10,
          m: 18,
        })
      }
    }
  return s.finish(0.789)
}

// Double jasmine. Three staggered whorls cup inward around the tightly
// folded centre. A few young buds retain a green, star-shaped calyx.
function jasmineFlower(s, o, d, size, k) {
  const f = calyx(s, o, d, 0.44 * size, 0.733 * size, 8, {
    phase: k,
    base: '#3b5923',
    tip: '#8d9c48',
    out: 1.439,
  })
  oval(
    s,
    f.at(0, 0.459 * size),
    d,
    0.421 * size,
    0.412 * size,
    '#c7bf73',
    '#fff7df',
    4,
    12,
    8,
  )
  const layers = [
    [7, 1.458, 0.766, 0.517],
    [6, 1.167, 1.219, 0.489],
    [5, 0.701, 1.546, 0.368],
    [4, 0.323, 1.611, 0.218],
  ]
  for (const [level, [count, r, h, w]] of layers.entries()) {
    for (let j = 0; j < count; j++) {
      const a = (TAU * j) / count + 1.73 * level + 0.029 * sin(k * 3 + j),
        seed = k * 41 + j + level * 9
      const scale = size * (0.943 + 0.103 * noise(seed))
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => {
          const width = scale * (0.018 + w * v ** 0.479 * (0.56 + 0.957 * t))
          return [
            scale * (0.094 + r * (1 - (1 - t) ** 1.33) + v * level * 0.044),
            scale *
              (0.193 +
                0.049 * level +
                (h - 0.243) * t +
                0.151 * v -
                0.058 * x * x),
            width,
            -width * 0.089,
          ]
        },
        '#d9cda1',
        '#fffdf1',
        {
          n: 11,
          m: 14,
          bank: 0.242,
          turn: 0.259,
          cup: 0.168,
          ripple: 0.095,
          thin: 0.017,
          paint: (x, t, y, v) =>
            gradient(
              '#d8c99f',
              level > 1 ? '#fff8e2' : '#fffefa',
              0.421 + 0.473 * t + 0.126 * y + 0.071 * v,
              0.943 + 0.076 * t,
            ),
        },
      )
    }
  }
  s.focus(f.at(0, 0.884 * size), size * 1.382)
}
function jasmine(b) {
  const s = stem(b, 15, 0.157, '#5b5231', '#65683b', 0.81),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(15),
      p(0.07, 20, 0.61),
      p(-0.39, 25.78, 0.247),
      p(0.219, 30.15, -0.577),
      p(0.419, 35.224, 0.082),
    ],
    0.131,
    0.051,
    '#5b512b',
    '#7f9034',
    8,
    21,
  )
  const tips = [
    [0.31, -4.77, 27.782, 1.86, -0.63, 0.61, 0.831],
    [0.437, 4.662, 28.873, -0.483, 0.67, 0.539, 0.711],
    [0.561, -2.697, 32.037, -2.153, -0.317, 0.731, 0.241],
    [0.691, 2.14, 32.869, 1.629, 0.308, 0.431, 1],
    [0.956, 0.071, 35.194, 0.119, -0.17, 0.86, 0.68],
  ]
  for (const [i, [t, x, y, z, dx, dy, dz]] of tips.entries()) {
    const o = l.getPoint(t),
      q = p(x, y, z),
      d = V(dx, dy, dz).normalize()
    const sub = wood(
      s,
      [
        o,
        o
          .clone()
          .lerp(q, 0.5)
          .add(V(x * 0.161, -0.118, 0.151)),
        q,
      ],
      0.074,
      0.048,
      '#50652c',
      '#8fa749',
      6,
      12,
    )
    const f = frame(q, d, i * 0.527)
    jasmineFlower(
      s,
      q,
      d,
      i === 4 ? 1.171 : 0.931 + 0.123 * noise(i * 13 + 3),
      i,
    )
    for (let j = 0; j < 2; j++) {
      const a = gold * j + 0.76
      const ax = f.ray(a, 1, 0.45).normalize()
      const base = sub.getPoint(0.62 + 0.213 * j),
        e = f.point(a, 1.284 + 0.17 * noise(i + j), -0.213)
      stalk(
        s,
        base,
        e,
        0.041,
        0.032,
        '#54742c',
        '#9caa4b',
        V(0, -0.215, 0.04),
        5,
        6,
      )
      calyx(s, e, ax, 0.301, 0.424, 5, { phase: a, out: 1.11 })
      bud(
        s,
        e,
        ax,
        0.326 + 0.051 * j,
        0.962 + 0.214 * noise(i * 3 + j),
        '#cacc87',
        '#fffde5',
        a,
        { over: 0.181, green: '#5b792b', n: 14, m: 11 },
      )
    }
  }
  const leaves = [
    [0.092, 2.957, 0.521],
    [0.11, 0.027, 0.472],
    [0.234, -1.743, 0.564],
    [0.263, 1.023, 0.383],
    [0.489, 3.46, 0.738],
    [0.561, -0.735, 0.659],
  ]
  for (const [i, [t, a, h]] of leaves.entries())
    if (s.visible(i)) {
      const d = polar(a, 1, h)
      leaf(
        s,
        l.getPoint(t),
        d,
        5.371 - 0.229 * i,
        1.913 - 0.085 * i,
        '#1a3f1e',
        '#568141',
        {
          roll: face(d, sky) + 0.231 * cos(i),
          handle: 0.631,
          shape: 0.608,
          curve: 0.121,
          fall: 0.168,
          skew: -0.126,
          twist: 0.293 * cos(i),
          n: 20,
          m: 32,
          fold: 0.174,
          power: 0.109,
        },
      )
    }
  return s.finish(0.715)
}

function lilyOfValley(b) {
  const s = stem(b, 13, 0.121, '#657930', '#86a03d', 0.891),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(13),
      p(-0.071, 18.71, 0.424),
      p(-0.37, 23.27, 0.547),
      p(0.217, 27.317, 0.863),
      p(1.934, 30.47, 1.13),
      p(5.24, 31.78, 1.438),
    ],
    0.109,
    0.029,
    '#618136',
    '#aec46b',
    8,
    31,
  )
  // Alternate the length and offset of the pedicels, keeping the flowers
  // on the same side of the arch instead of making a radial spray.
  for (let i = 0; i < 11; i++) {
    const t = 0.232 + 0.0763 * i,
      o = l.getPoint(t),
      axis = l.getTangent(t)
    const lateral = V(axis.y, -axis.x, 0).normalize()
    const length = 2.869 - 0.117 * i + 0.211 * sin(i * 1.73)
    const seed = i * 7 + 1
    const base = along(o, lateral, length).add(
      V(
        0.081 + (i === 8 ? 0.102 : 0),
        -0.147 - 0.392 * noise(seed),
        (i === 8 ? 1.955 : 1.393) + (i % 2 ? -0.548 : 0.847),
      ),
    )
    const high = o
      .clone()
      .lerp(base, 0.61)
      .add(V(0.147, 0.743 + 0.074 * noise(i), 0.032))
    const hook = wood(
      s,
      [o, high, offset(base, -0.083, 0.489, 0.011), base],
      0.038,
      0.023,
      '#7d9b42',
      '#a8bd6a',
      5,
      11,
    )
    const d = hook.getTangent(1),
      f = frame(base, d, i * 0.39),
      scale = 1.049 - 0.0371 * i
    sliver(
      s,
      o,
      offset(o, 0.371, 0.482, 0.217),
      Z,
      0.134,
      '#5d7e39',
      '#93aa55',
      V(),
      5,
      4,
    )
    if (i > 8) {
      bud(s, base, d, 0.437 * scale, 1.091 * scale, '#d3deab', '#fffef1', i, {
        count: 6,
        green: '#95ae51',
        n: 18,
        m: 14,
      })
      continue
    }
    oval(s, base, d, 0.161, 0.106, '#728b46', '#cad391', 5, 8, 5)
    s.patch(
      48,
      24,
      (u, t) => {
        const a = -TAU * u,
          ridge = 0.5 + 0.5 * cos(a * 6),
          rim = clamp((t - 0.784) / 0.216)
        const w =
          0.163 +
          0.539 * bell(t * 0.933) ** 0.741 -
          0.155 * exp(-(((t - 0.813) * 7.046) ** 2)) +
          0.389 * rim ** 1.512
        const h = t * 1.311 + 0.143 * rim ** 3 * (ridge - 0.41)
        const color = gradient(
          '#b9c395',
          '#fffdf5',
          0.219 + 0.73 * bell(t * 0.514) ** 0.672 + 0.085 * ridge,
        )
        return [
          f.point(a, w * scale * (0.979 + 0.041 * ridge), h * scale),
          color,
          0.864 - 0.359 * t,
        ]
      },
      1,
      true,
    )
    for (let j = 0; j < 6; j++) {
      const a = (j * TAU) / 6
      const end = f.point(a, 0.251 * scale, scale * 0.973)
      sliver(
        s,
        base,
        end,
        f.ray(a + PI / 2),
        0.024,
        '#c4ac52',
        '#ffeab0',
        V(),
        4,
        3,
        0.81,
      )
      oval(s, end, d, 0.053, 0.112, '#b07b1a', '#f5ce4c', 4, 5, 3)
    }
    s.focus(f.at(0, scale * 0.654), scale * 0.703)
  }
  for (let i = 0; i < 2; i++)
    if (s.visible(i)) {
      const d = i === 0 ? V(-0.573, 0.983, -0.411) : V(0.347, 0.983, -0.748)
      const base = l.getPoint(i === 0 ? 0.013 : 0.068)
      blade(
        s,
        base,
        d,
        i === 0 ? 17.66 : 15.561,
        i === 0 ? 2.634 : 2.417,
        null,
        null,
        {
          roll: face(d, Z) + (i ? 0.25 : -0.23),
          curve: i ? 0.071 : 0.039,
          fall: i ? 0.23 : 0.253,
          twist: i ? 0.198 : -0.39,
          n: 46,
          m: 72,
          shape: 0.89,
          skew: 0.12,
          fold: 0.313,
          sway: i ? 0.065 : -0.041,
          texture: (x, t, y) =>
            gradient(
              '#204828',
              '#719b3b',
              0.133 +
                0.427 * t +
                0.172 * y +
                0.139 * cos(13 * PI * x) +
                0.117 * (1 - y) ** 21,
            ),
        },
      )
    }
  return s.finish(0.766)
}

// Papilionaceous sweet pea. The broad banner rises behind paired wings,
// with a pale keel enclosing the centre. Its margin ripples independently.
function wingFlower(s, o, d, size, k) {
  const f = calyx(s, o, d, 0.482 * size, 0.748 * size, 5, {
    phase: face(d, V(0, -1, 0)) + 0.22 * cos(k),
    out: 1.224,
  })
  const pigment = gradient('#cc6e9a', '#a266a6', noise(k + 8)),
    rim = gradient('#ffccd9', '#f9def5', noise(k))
  s.patch(
    52,
    32,
    (u, t) => {
      const x = 2 * u - 1,
        y = abs(x),
        v = bell(t)
      const w =
        (0.086 + 2.187 * v ** 0.493 * (0.711 + 0.582 * t)) *
        (1 + 0.039 * sin(7.11 * PI * t + 3.8 * x) * y * y)
      const crinkle =
        sin(20 * x + 3 * t + k) * 0.101 + sin(32 * t + 2 * x) * 0.089 * y * y
      const h =
        0.164 +
        2.351 * t -
        0.17 * t ** 3 * (1 - y) ** 3 * v +
        0.09 * sin(x * 6 + t) * t * v
      const z =
        0.309 +
        0.714 * v +
        0.927 * t -
        0.911 * t ** 2 -
        0.517 * t ** 4 +
        0.511 * y * y * v +
        0.161 * x * v +
        crinkle * v
      const color = gradient(
        pigment,
        rim,
        0.053 + 0.471 * t + 0.348 * y + 0.135 * sin(x * 28) * v,
        0.967 + 0.047 * sin(52 * x),
      )
      return [
        f.at(size * w * x, size * z, -size * h),
        color,
        0.73 - 0.253 * t - 0.112 * y,
      ]
    },
    1,
  )
  for (const side of [-1, 1]) {
    s.patch(
      25,
      28,
      (u, t) => {
        const x = 2 * u - 1,
          v = bell(t)
        const z = 0.086 + 2.314 * t - 0.418 * t ** 5 + 0.173 * v * x
        const along =
          0.112 + 0.531 * t + 0.746 * v + 0.168 * x * x * v - 0.277 * x * v
        const down =
          0.16 +
          0.58 * t +
          0.775 * x * (0.038 + v ** 0.524) +
          0.093 * sin(24 * t + k) * x * x * v
        const shade = gradient(
          pigment,
          '#ffbfd9',
          0.143 + 0.631 * t + 0.24 * x * x,
        )
        return [
          f.at(size * side * along, size * z, size * down),
          shade,
          0.739 - 0.21 * t,
        ]
      },
      1,
    )
    // Each side of the keel wraps around the same style. The two seams
    // meet below the style, with a narrow opening above the beak.
    s.patch(
      19,
      27,
      (u, t) => {
        const a = PI * (0.015 + 0.965 * u),
          v = bell(t)
        const r = (0.018 + 0.506 * v ** 0.761) * (0.93 - 0.15 * cos(a))
        const sidewall = 0.011 + r * sin(a)
        const down = 0.114 + 0.416 * t + 0.537 * v - 0.196 * t ** 4 + r * cos(a)
        const z = 0.218 + 2.047 * t + 0.027 * sin(11 * t) * cos(a)
        const hue = gradient(
          '#a23274',
          '#fad6ef',
          0.021 + 0.626 * t + 0.317 * u,
        )
        return [
          f.at(size * side * sidewall, size * z, size * down),
          hue,
          0.67 - 0.154 * u,
        ]
      },
      1,
    )
  }
  oval(
    s,
    f.at(0, 0.611 * size, 0.059 * size),
    d,
    0.331 * size,
    0.43 * size,
    '#a53967',
    '#f5b8c7',
    4,
    13,
    10,
  )
  s.focus(f.at(0, 0.893), 2.25 * size)
}
function sweetpea(b) {
  const s = stem(b, 15, 0.166, '#657833', '#799644', 0.836),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(15),
      p(0.467, 20.79, 0.18),
      p(0.16, 25.13, -0.073),
      p(-0.772, 31.867, -0.631),
      p(0.141, 36.41, -0.441),
      p(-0.91, 40.09, 0.054),
    ],
    0.147,
    0.053,
    '#497131',
    '#8e9d46',
    8,
    32,
  )
  const sites = [
    [0.257, -3.631, 25.67, 1.36, -0.44, 0.297, 0.892, 1.079],
    [0.381, 3.573, 28.599, 2.42, 0.539, 0.229, 0.831, 0.95],
    [0.547, -3.461, 31.79, 0.848, -0.641, 0.299, 0.81, 1.058],
    [0.696, 2.311, 34.726, 0.81, 0.219, 0.336, 0.891, 0.976],
    [0.82, -2.35, 37.495, 0.183, -0.238, 0.617, 0.718, 0.837],
  ]
  for (const [i, [t, x, y, z, dx, dy, dz, k]] of sites.entries()) {
    const o = l.getPoint(t),
      q = p(x, y, z),
      axis = V(dx, dy, dz).normalize()
    wood(
      s,
      [
        o,
        o
          .clone()
          .lerp(q, 0.571)
          .add(V(-0.12 * x, 0.27, -0.35)),
        along(q, axis, -0.629),
        q,
      ],
      0.061,
      0.052,
      '#669440',
      '#8eac5e',
      7,
      13,
    )
    wingFlower(s, q, axis, k, i)
  }
  const tip = l.getPoint(1)
  bud(
    s,
    tip,
    V(0.811, 0.869, 0.691),
    0.531,
    1.824,
    '#999075',
    '#f7cfe2',
    0.41,
    { count: 3, green: '#75903d', over: 0.472 },
  )
  for (let i = 0; i < 3; i++)
    if (s.visible(i)) {
      const dir = polar([0.12, 3.618, 4.21][i], 1, 0.946).normalize()
      const o = l.getPoint(0.053 + i * 0.178),
        q = along(o, dir, 4.328)
      const pet = stalk(
        s,
        o,
        q,
        0.063,
        0.028,
        '#5e7028',
        '#8ba952',
        V(0, 0.173, 0.01),
        6,
        8,
      )
      const f = frame(q, dir, face(dir, sky))
      for (let j = 0; j < 2; j++) {
        const ax = dir
          .clone()
          .addScaledVector(f.x, j ? 0.876 : -0.876)
          .normalize()
        leaf(
          s,
          pet.getPoint(0.473 + j * 0.127),
          ax,
          3.28,
          0.991,
          '#416532',
          '#84a34d',
          {
            roll: face(ax, sky) + 0.46 * sin(j + 2 * i),
            shape: 0.591,
            skew: 0.042,
            handle: 0.219,
            petiole: 0.034,
            fall: 0.17,
            curve: 0.108,
            n: 15,
            m: 24,
          },
        )
      }
      const curl = Array.from({ length: 28 }, (_, j) => {
        const v = j / 27
        return f.at(
          0.384 * sin(3.47 * PI * v),
          2.687 * v,
          0.371 * (1 - cos(v * PI * 3.47)),
        )
      })
      wood(s, curl, 0.034, 0.013, '#799b46', '#b5c85a', 5, 32, 2)
    }
  return s.finish(0.774)
}
export function grow(b, def) {
  switch (def.slug) {
    case 'vanda':
      return vanda(b)
    case 'sandersonia':
      return lanterns(b)
    case 'freesia':
      return freesia(b)
    case 'dianthus':
      return dianthus(b)
    case 'jasmine':
      return jasmine(b)
    case 'convallaria':
      return lilyOfValley(b)
    case 'sweetpea':
      return sweetpea(b)
    default:
      throw Error('Unknown flower ' + def.code)
  }
}
