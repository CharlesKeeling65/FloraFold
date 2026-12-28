import {
  V,
  PI,
  TAU,
  gold,
  sin,
  cos,
  sqrt,
  abs,
  clamp,
  noise,
  bell,
  gradient,
  frame,
  polar,
  curve,
  stem,
  wood,
  stalk,
  oval,
  sliver,
  leaf,
} from './plant-kit.js'
import { face, along, sky } from './plant-axis.js'
import { tepal, filament, calyx, bud } from './plant-blooms.js'
import { stock, shoot, leaved, nerves } from './plant-cut.js'

// Each scape has its own endpoints. A saved specimen remains one stem
// with an ordered set of removable groups, including paired leaves.
function branch(s, line, t, end, w, bend = 0.683) {
  const p = line.getPoint(t)
  return shoot(s, p, end, w, {
    x: bend * (end.x - p.x) * 0.134,
    z: (end.z - p.z) * 0.207,
    rise: -bend,
    n: 7,
    m: 17,
    taper: 0.642,
    baseColor: '#466837',
    tipColor: '#8aa555',
  })
}
function whorl(s, path, def, style) {
  const blue = style === 1,
    pink = style === 2,
    scab = style === 3,
    globe = style === 4
  leaved(
    s,
    path,
    def.leaves,
    (o, i, t, a) => {
      const d = polar(a, 1, blue ? 0.621 : pink ? 1.31 : 0.512 + 0.323 * t)
      const len = (blue ? 7.76 : pink ? 9.38 : 8.226) * (1 - 0.314 * t)
      const width =
        (blue ? 2.197 : pink ? 0.469 : globe ? 2.286 : 1.51) * (1 - 0.246 * t)
      const base = blue ? '#375946' : pink ? '#395849' : '#28572f'
      const tip = blue ? '#90af78' : pink ? '#789c73' : '#8bb34b'
      leaf(s, o, d, len, width, base, tip, {
        handle: blue ? 0.049 : pink ? 0.062 : 0.328,
        roll: face(d, sky),
        curve: pink ? 0.116 : 0.083,
        fall: pink ? 0.286 : 0.196,
        twist: 0.391 * cos(i * 4),
        fold: blue ? 0.183 : 0.21,
        skew: blue ? -0.276 : -0.066,
        teeth: scab ? 5 : 0,
        edge: scab ? 0.76 : 0.052,
        n: pink ? 13 : 19,
        m: scab ? 54 : 29,
        texture: nerves(base, tip, 6, 0.749, 0.081),
      })
    },
    0.048,
    blue ? 0.538 : pink ? 0.654 : 0.619,
    pink ? 0.642 : 2.991,
  )
}

function eustoma(b, def) {
  const big = b.type === 200
  const { s, line, at, end } = stock(
    b,
    big ? 40.655 : 37.827,
    big ? 0.157 : 0.144,
    big ? 0.873 : -0.928,
    0.868,
    {
      wave: 0.487,
      bend: 0.566,
      taper: 0.636,
      dark: '#416839',
      fresh: '#86a761',
    },
  )
  function cup(o, d, R, shade) {
    const f = frame(o, d, shade)
    calyx(s, f.at(0, -0.148), d, 0.647, 0.348, 5, {
      out: 1.847,
      tip: '#71983e',
    })
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      sliver(
        s,
        f.point(a, 0.233, -0.153),
        f.point(a, 0.602 * R, R * 0.249),
        f.ray(a + PI / 2),
        0.234,
        '#507633',
        '#9cbd65',
        f.ray(a, 0.271),
        5,
        9,
        0.027,
        5,
      )
    }
    const tiers = big ? (shade ? 3 : 5) : 1
    for (let j = 0; j < tiers; j++)
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5 + gold * j + shade * 0.322
        const key = 7 * k + 13 * j + 29 * shade,
          u = j / 4
        const h = R * (0.922 + 0.176 * u + 0.159 * noise(key))
        const end = R * (1 - 0.716 * u) * (0.87 + 0.183 * noise(key + 45))
        const glow = gradient('#9f569b', '#f4c6d7', noise(key + 141))
        s.patch(
          big ? 20 : 29,
          big ? 22 : 35,
          (q, t) => {
            const x = q * 2 - 1,
              y = abs(x),
              v = bell(t)
            const vein =
              (0.5 + 0.5 * cos(x * 13 * PI + 0.711 * cos(3 * t))) ** 6
            const fold =
              sin(8 * x + 6 * t + key) +
              0.329 * cos(14 * t + 19 * x + key) +
              0.209 * sin(29 * x + 13 * t)
            const notch = 0.5 + 0.5 * cos(12 * x + 0.7 * sin(key))
            const span = 0.718 + 0.173 * v - (big ? 0.19 : 0.132) * t ** 4
            const r =
              0.187 +
              end *
                (0.817 * t ** 1.556 +
                  0.174 * v +
                  0.168 * t +
                  (big ? 0.055 : 0.029) * fold * t ** 3 -
                  0.082 * y * y * t ** 4 +
                  0.062 * t * sin(key))
            const h1 =
              h *
              (t -
                0.179 * y * y * t ** 4 -
                0.013 * notch * t ** 7 -
                (big ? 0.053 : 0.031) * fold * t ** 4 +
                0.014 * vein * v +
                0.036 * x * t * sin(2 * k))
            const tint = big
              ? gradient(
                  '#6e2c71',
                  glow,
                  0.153 + 0.867 * t + 0.067 * fold + 0.089 * y + 0.062 * vein,
                )
              : gradient(
                  '#7b863d',
                  '#fffef3',
                  0.312 + t * 1.198 + 0.086 * y + 0.042 * vein,
                )
            const border = clamp(
              (t - 0.847 + 0.034 * fold + 0.049 * y + 0.014 * vein) * 14,
            )
            const colour = big
              ? gradient(
                  tint,
                  '#fff1e4',
                  0.236 * t ** 5 + 0.266 * y ** 6 + 0.033 * vein,
                )
              : gradient(
                  tint,
                  gradient('#6c3799', '#a686e1', t ** 4 * 0.61 + 0.148 * vein),
                  border,
                )
            return [
              f.point(a + span * x + 0.262 * t + 0.042 * v * sin(key), r, h1),
              colour,
              0.631 + 0.072 * v - 0.193 * t,
            ]
          },
          1,
        )
      }
    const shadeTone = big ? '#a63a91' : '#60367d'
    oval(s, f.at(0, 0.511), d, 0.433, 0.514, '#667025', shadeTone, 4, 17, 9)
    const h = R * (big ? 0.737 : 0.648)
    for (let i = 0; i < 5; i++) {
      const a = ((i + 0.5) * TAU) / 5
      filament(
        s,
        f.point(a, 0.563, 0.247),
        f.point(a, 0.742, h * 0.467),
        f.point(a, 0.795, h * 0.817),
        0.046,
        0.084,
        {
          axis: d,
          shape: 3.054,
          base: shadeTone,
          tip: '#c19631',
          pollen: '#f6d344',
          size: 11,
        },
      )
    }
    stalk(s, o, f.at(0, h), 0.211, 0.089, '#7a9d30', '#d4d169')
    for (const j of [-1, 1])
      oval(
        s,
        f.at(j * 0.126, h),
        d,
        0.163,
        0.146,
        '#849347',
        '#f1eca1',
        4,
        12,
        8,
      )
    s.focus(f.at(0, h), R)
  }
  const R = def.radius
  cup(end, V(big ? 0.376 : -0.321, 0.774, 0.937).normalize(), R, 0)
  const q = at(big ? -6.341 : 5.624, big ? 33.013 : 31.615, -0.884)
  branch(s, line, 0.214, q, 0.109, 1.277)
  cup(
    q,
    V(big ? -0.789 : 0.791, 0.838, 0.643).normalize(),
    R * (big ? 0.687 : 0.785),
    1,
  )
  const tips = big
    ? [
        [0.387, 5.124, 38.572, -2.17],
        [0.53, -2.754, 41.488, -2.976],
      ]
    : [
        [0.49, -5.784, 32.727, -0.837],
        [0.594, 3.529, 37.403, -1.249],
      ]
  tips.forEach(([t, x, h, z], k) => {
    const p = at(x, h, z)
    branch(s, line, t, p, 0.091)
    const d = V(x * 0.112, 1, z * 0.061).normalize(),
      f = frame(p, d, 2.416)
    const length = k ? 3.26 : 4.63
    s.patch(
      33,
      27,
      (u, t) => {
        const a = -TAU * u + 0.627 * t,
          v = bell(t),
          peak = (0.5 + 0.5 * cos(5 * a)) ** 6
        const r =
          length *
          (0.008 + 0.184 * v ** 0.721 * (0.63 + 0.776 * t)) *
          (1 - 0.157 * peak)
        const c = gradient(
          '#528031',
          k ? '#b0cc66' : big ? '#d9a1c8' : '#ede8f1',
          0.119 + 0.832 * t,
        )
        return [
          f.point(a, r, t * length),
          gradient(c, '#6e9a42', clamp((1.039 - t) * peak * 0.845)),
          0.719,
        ]
      },
      1,
      true,
    )
    calyx(s, p, d, 0.556, length * 0.461, 5, { out: 1.395, tip: '#9ab955' })
    s.focus(f.at(0, length * 0.54), length * 0.322)
  })
  whorl(s, line, def, 1)
  return s.finish()
}

// Platycodon has a fused five-point bell. The five seams converge at
// the very top of each inflated unopened bud.
function balloon(b, def) {
  const { s, end, line, at } = stock(b, 39.614, 0.149, -0.667, 0.715, {
    dark: '#3f5634',
    fresh: '#769745',
    wave: 0.614,
    bend: 0.411,
  })
  function bellflower(o, d, R, k) {
    const f = frame(o, d, k * 0.85 + 0.862)
    calyx(s, o, d, 0.513, 0.732, 5, { out: 2.347, tip: '#8ea03e' })
    s.patch(
      120,
      44,
      (u, t) => {
        const a = -TAU * u
        const p = (0.5 + 0.5 * cos(5 * a)) ** 0.733
        const nerve = (0.5 + 0.5 * cos(5 * a)) ** 31
        const twig =
          (0.5 + 0.5 * sin(TAU * t * 5 + 11 * abs(sin(2.5 * a)))) ** 9
        const pleat =
          0.136 * cos(7 * a + 0.444 * t) + 0.211 * cos(17 * a - 0.844 * t)
        const rim = t ** 3
        const r =
          R *
          (0.043 +
            0.579 * t ** 1.78 +
            0.118 * bell(t) +
            0.461 * p ** 1.87 * rim +
            0.047 * nerve * bell(t) +
            0.054 * pleat * rim)
        const h =
          R *
          (1.049 * t +
            0.063 * bell(t) -
            0.166 * rim -
            0.161 * t ** 5 * p +
            0.046 * pleat * rim +
            0.02 * cos(15 * a) * bell(t))
        const tint = gradient(
          '#c0b4ee',
          '#6151c6',
          0.163 + 0.831 * t - 0.148 * abs(sin(2.5 * a)),
        )
        const veins = gradient(tint, '#3d389a', 0.294 * nerve + 0.157 * twig)
        return [
          f.point(a + 0.151 * bell(t), r, h),
          gradient(veins, '#e9d9f5', 0.456 * (1 - t) ** 3 + 0.154 * t ** 9),
          0.621 + 0.097 * nerve - 0.096 * t,
        ]
      },
      1,
      true,
    )
    oval(s, f.at(0, R * 0.217), d, 0.46, 0.576, '#827f42', '#bd9fb7', 4, 12, 8)
    const H = R * 0.832
    stalk(s, o, f.at(0, H), 0.197, 0.119, '#826691', '#e9d9d4')
    for (let j = 0; j < 5; j++) {
      const a = (TAU * j) / 5
      const tip = f.point(a, 0.39, H + 0.216)
      wood(
        s,
        [f.at(0, H - 0.159), f.point(a, 0.175, H + 0.226), tip],
        0.102,
        0.066,
        '#d3b9d5',
        '#fcf3ea',
        7,
        9,
        4,
      )
      filament(
        s,
        f.point(a, 0.326, 0.228),
        f.point(a, 0.417, 0.467 * H),
        f.point(a, 0.274, 0.733 * H),
        0.043,
        0.076,
        {
          shape: 2.693,
          axis: d,
          base: '#8163a1',
          tip: '#ac83c2',
          pollen: '#e1b87b',
        },
      )
    }
    s.focus(f.at(0, R * 0.682), R)
  }
  bellflower(end, V(-0.233, 0.802, 0.862).normalize(), 3.651, 0)
  const p = at(5.867, 32.432, -0.481)
  branch(s, line, 0.287, p, 0.103)
  bellflower(p, V(0.798, 0.826, 0.476).normalize(), 3.023, 1)
  for (const [t, x, h, z] of [
    [0.312, -4.416, 32.043, -1.522],
    [0.513, 4.663, 37.467, -1.612],
  ]) {
    const p = at(x, h, z),
      d = V(0.141 * x, 1, 0.16 * z).normalize(),
      f = frame(p, d, 2.6)
    branch(s, line, t, p, 0.084)
    const H = x > 0 ? 3.771 : 3.368
    calyx(s, p, d, 0.447, 0.831, 5, { out: 1.827 })
    s.patch(
      50,
      30,
      (u, t) => {
        const a = -TAU * u,
          fold = (0.5 + 0.5 * cos(a * 5)) ** 5
        const radius =
          H *
          (0.014 + 0.415 * bell(t) ** 0.606) *
          (0.81 + 0.349 * t) *
          (1 - 0.17 * fold)
        const col = gradient(
          '#77a368',
          '#8d8ed3',
          0.183 + 0.691 * t + 0.091 * cos(10 * a),
        )
        return [
          f.point(a, radius, H * t),
          gradient(col, '#5845a3', 0.61 * fold + 0.194 * t ** 7),
          0.839,
        ]
      },
      1,
      true,
    )
    s.focus(f.at(0, 0.53 * H), 0.406 * H)
  }
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) => {
      const d = polar(a, 1, 0.632 + 0.173 * t)
      leaf(
        s,
        o,
        d,
        6.931 - 1.982 * t,
        1.919 - 0.617 * t,
        '#265032',
        '#6c9a39',
        {
          handle: 0.17,
          roll: face(d, sky),
          teeth: 14,
          edge: 0.126,
          fold: 0.193,
          twist: 0.231 * sin(i),
          curve: 0.113,
          fall: 0.192,
          n: 15,
          m: 47,
          texture: nerves('#294937', '#74a642', 8, 0.581, 0.084),
        },
      )
    },
    0.108,
    0.591,
    3.063,
  )
  return s.finish()
}
function dianthus(b, def) {
  const { s, end, line, at } = stock(b, 39.133, 0.146, 0.833, 0.442, {
    wave: 0.455,
    bend: 0.113,
    dark: '#3f6251',
    fresh: '#6a9a6a',
    taper: 0.747,
  })
  const list = [
    [1, end, -0.1, 0.651, 0.766, 2.89],
    [0.176, at(-5.646, 31.151, 1.218), -0.661, 0.667, 0.57, 2.427],
    [0.271, at(5.541, 33.081, -1.238), 0.632, 0.824, 0.11, 2.471],
    [0.441, at(-4.231, 36.717, -2.536), -0.611, 0.932, -0.024, 2.324],
  ]
  for (const [i, [t, o, dx, dy, dz, R]] of list.entries()) {
    if (i) branch(s, line, t, o, 0.102, 0.843)
    const d = V(dx, dy, dz).normalize(),
      f = frame(o, d, 2 * i + 0.36)
    s.patch(
      30,
      16,
      (u, t) => {
        const a = -TAU * u,
          v = 0.5 + 0.5 * cos(5 * a)
        const w = 0.127 + 0.588 * t + 0.286 * bell(t) - 0.159 * t ** 4
        return [
          f.point(a, w, 1.699 * t + 0.521 * v * t ** 4),
          gradient('#376542', '#81994d', 0.153 + 0.46 * t + 0.208 * v),
          0.841,
        ]
      },
      5,
      true,
    )
    oval(s, f.at(0, 1.894), d, 0.66, 0.394, '#8d7642', '#c34d4d', 4, 12, 7)
    for (let j = 0; j < 4; j++) {
      const n = 7 - j
      for (let l = 0; l < n; l++) {
        const a = (l * TAU) / n + j * gold + 0.074 * sin(i + 3 * l)
        const key = i * 47 + 11 * j + l
        const h = R * (0.129 + 0.183 * j + 0.136 * noise(key))
        const len = R * (1 - 0.206 * j) * (0.886 + 0.178 * noise(key + 561))
        s.patch(
          22,
          16,
          (u, t) => {
            const x = 2 * u - 1,
              y = abs(x),
              v = bell(t)
            const edge = (0.5 + 0.5 * cos(11 * PI * x + 0.289 * key)) ** 1.171
            const curl =
              sin(8 * x + 3 * t + key) + 0.48 * cos(6 * t + 16 * x + 3 * key)
            const wave = 0.073 * curl + 0.13 * y ** 2 + 0.047 * edge
            const r =
              0.236 +
              len *
                (0.212 * t +
                  0.772 * t * t -
                  0.146 * y * y * t ** 5 +
                  0.029 * curl * t -
                  0.066 * edge * t ** 7)
            const lift =
              0.583 +
              1.094 * (1 - (1 - t) ** 3) +
              h * t +
              0.27 * v +
              R * wave * t ** 2
            const w =
              R *
              (0.041 + 0.479 * bell(t * 0.646) ** 1.463) *
              (0.947 - 0.112 * j)
            const c = gradient(
              '#ac3045',
              '#f48384',
              0.184 + 0.621 * t + 0.149 * curl,
            )
            return [
              f.point(a + 0.185 * t, r, lift, x * w),
              gradient(
                c,
                i % 2 ? '#ffe8d3' : '#fff0d9',
                0.263 * t + 0.437 * t ** 7 + 0.131 * edge * t ** 3,
              ),
              0.714 - 0.166 * t,
            ]
          },
          1,
        )
      }
    }
    // Tightly folded inner claws leave a small, soft crevice in the centre.
    for (let j = 0; j < 17; j++) {
      const a = j * gold + 0.247 * i,
        u = sqrt((j + 0.316) / 17)
      const z = R * (0.908 - 0.084 * u + 0.096 * sin(j * 7 + 2 * i))
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => {
          const w = R * (0.023 + 0.144 * bell(t * 0.706) ** 0.816)
          const end = (0.5 + 0.5 * cos(8 * PI * x + 0.439 * j)) ** 1.412
          return [
            0.132 + 0.257 * R * u * t + 0.103 * R * v - 0.076 * R * t ** 3,
            1.624 + z * t - 0.052 * R * (end + y * y) * t ** 6,
            w,
            0.338 * w,
          ]
        },
        '#ab183d',
        gradient('#ee7d73', '#ffc5b4', noise(i * 63 + j)),
        {
          n: 14,
          m: 13,
          cup: 0.473,
          bank: 0.31 * sin(j),
          turn: 0.637,
          ripple: 0.15,
          ruffle: 0.158,
        },
      )
    }
    s.focus(f.at(0, 2.644), R)
  }
  for (const [t, x, h, z] of [
    [0.43, -1.88, 33.736, 3.269],
    [0.571, 4.475, 38.213, 1.548],
  ]) {
    const p = at(x, h, z),
      d = V(0.144 * x, 1, 0.137 * z).normalize()
    branch(s, line, t, p, 0.089)
    const g = frame(p, d, x)
    s.patch(
      35,
      23,
      (u, t) => {
        const a = -TAU * u,
          v = bell(t)
        const lobes = (0.5 + 0.5 * cos(5 * a + 0.673 * t)) ** 0.81
        const r = 0.042 + 0.651 * v ** 0.683 + 0.067 * lobes * v
        const petal = gradient(
          '#b94f5d',
          '#ffcbad',
          0.389 * t + 0.323 + 0.128 * cos(13 * a),
        )
        const skin = gradient(
          '#295839',
          '#85a757',
          0.092 + 0.538 * t + 0.194 * lobes,
        )
        return [
          g.point(a, r, t * 2.521),
          gradient(skin, petal, clamp((t - 0.611 - 0.193 * lobes) * 18)),
          0.791,
        ]
      },
      1,
      true,
    )
    s.focus(g.at(0, 1.391), 0.947)
  }
  whorl(s, line, def, 2)
  return s.finish()
}

// Distinct, flared marginal flowers surround a cushion of narrow tubes.
// Each rim is cut into unequal lobes. Individual pins rise above the dome.
function cushion(b, def) {
  const { s, line, end, at } = stock(b, 40.731, 0.116, 0.718, 1.147, {
    wave: 0.987,
    bend: 0.356,
    taper: 0.584,
    dark: '#3f6131',
    fresh: '#789841',
  })
  function head(o, d, R, main) {
    const f = frame(o, d, main ? 0.143 : 1.741)
    calyx(s, o, d, R * 0.407, R * 0.24, 16, { tip: '#73994c', out: 1.57 })
    oval(
      s,
      f.at(0, 0.295 * R),
      d,
      0.534 * R,
      0.241 * R,
      '#345133',
      '#a077ad',
      4,
      22,
      13,
    )
    const n = main ? 124 : 88
    for (let i = 0; i < n; i++) {
      const u = sqrt((i + 0.63) / n),
        a = i * gold + 0.024 * sin(3 * i)
      const p = f.point(a, u * R * 0.488, R * (0.46 - 0.191 * u * u))
      const dir = f.ray(a, 0.214 + 0.561 * u, 1 - 0.381 * u).normalize()
      const g = frame(p, dir, a * 0.371)
      const tint = gradient('#7b4a9c', '#b1a1d8', noise(i + 214))
      s.patch(
        10,
        5,
        (q, t) => {
          const x = -TAU * q,
            lip = 0.5 + 0.5 * sin(5 * x + 0.976)
          const r = R * (0.019 + 0.013 * t + 0.042 * t ** 4)
          const h =
            R * t * (0.147 + 0.043 * noise(i + 38) + 0.067 * t ** 6 * lip)
          return [
            g.point(x, r, h),
            gradient(tint, '#ebdffa', t * 0.347 + 0.232 * t ** 4 + 0.115 * lip),
            0.62,
          ]
        },
        1,
        true,
      )
      if (i % 3 !== 2) {
        const tip = g.point(
          2 * a,
          0.077 * R,
          R * (0.282 + 0.044 * noise(i + 6)),
        )
        sliver(
          s,
          p,
          tip,
          g.ray(a + 2.49),
          0.016,
          '#d2abcc',
          '#eee3f8',
          g.ray(a, 0.041),
          4,
          3,
          0.771,
          1,
        )
        oval(s, tip, dir, 0.037, 0.061, '#ccba84', '#fff6d6', 4, 5, 3)
      }
    }
    for (let j = 0; j < 2; j++) {
      const count = j ? 23 : 21
      for (let i = 0; i < count; i++) {
        const a = (TAU * i) / count + j * gold + 0.031 * sin(i)
        const len = R * ((j ? 0.408 : 0.55) + 0.102 * noise(i + 5)),
          w = R * (0.18 - 0.023 * j)
        const c = gradient('#815899', '#b9a3e0', noise(i + j * 14))
        s.patch(
          13,
          11,
          (u, t) => {
            const x = 2 * u - 1,
              y = abs(x),
              v = bell(t),
              lobe = (0.5 + 0.5 * cos(3 * PI * x + 0.256 * sin(i))) ** 0.547
            const r =
              0.432 * R +
              len * (1 - 0.349 * y * y) * t +
              0.107 * R * (lobe - 0.523) * t ** 5
            const h =
              R *
              (0.231 +
                0.142 * j +
                0.111 * v +
                t * (0.204 - 0.221 * (1 - j)) +
                0.072 * y * t +
                0.04 * sin(7 * x + 3 * i) * t)
            const width = w * (0.176 + 0.944 * t + 0.199 * v)
            const col = gradient('#5b3883', c, 0.159 + 0.82 * t + 0.132 * y)
            return [
              f.point(a + 0.048 * t, r, h, x * width),
              gradient(
                col,
                '#ede0fe',
                0.21 * t ** 3 + 0.21 * lobe * t ** 6 + 0.099 * y,
              ),
              0.698 - 0.143 * t,
            ]
          },
          1,
        )
      }
    }
    s.focus(f.at(0, R * 0.449), R)
  }
  head(end, V(0.216, 0.856, 0.754).normalize(), 3.283, true)
  const p = at(-5.776, 34.676, -1.48)
  branch(s, line, 0.32, p, 0.077, 1.146)
  head(p, V(-0.642, 0.913, 0.327).normalize(), 2.533, false)
  const q = at(5.143, 32.311, 0.786),
    d = V(0.427, 0.925, -0.114).normalize()
  branch(s, line, 0.23, q, 0.091)
  const f = calyx(s, q, d, 0.78, 0.64, 14, { out: 1.519 })
  oval(s, f.at(0, 0.65), d, 0.91, 0.671, '#507631', '#b9bb94', 5, 17, 11)
  for (let i = 0; i < 46; i++) {
    const a = i * gold,
      u = sqrt((i + 0.31) / 46)
    oval(
      s,
      f.point(a, 0.868 * u, 0.688 + 0.628 * sqrt(1 - u * u)),
      f.ray(a, u, 1 - u),
      0.126,
      0.174,
      '#789643',
      '#ab96be',
      1,
      6,
      4,
    )
  }
  s.focus(f.at(0, 0.862), 1.105)
  whorl(s, line, def, 3)
  return s.finish()
}
// An umbel has separate rays springing from one joint. Each five-petalled
// flower meets its own ray, including unopened peripheral buds.
function lace(b, def) {
  const { s, line, at, end } = stock(b, 40.291, 0.118, 0.135, 0.774, {
    wave: 0.607,
    bend: 0.463,
    taper: 0.734,
    dark: '#3b552e',
    fresh: '#83a342',
  })
  function star(o, d, R, k) {
    const f = frame(o, d, 0.357 + k)
    calyx(s, o, d, 0.317, 0.218, 12, { out: 3.71, tip: '#8bb65b' })
    const N = k ? 43 : 69
    for (let i = 0; i < N; i++) {
      const u = sqrt((i + 0.381) / N),
        a = gold * i + 0.025 * cos(i)
      const tip = f.point(
        a,
        u * R * 0.889,
        R * (0.851 - 0.381 * u * u + 0.05 * noise(i + 167)),
      )
      const axis = f.ray(a, 0.771 * u, 1 - 0.38 * u).normalize()
      const g = frame(tip, axis, i * gold)
      const r = R * (k ? 0.14 : 0.119) * (0.86 + 0.234 * noise(i + 56))
      stalk(s, o, tip, 0.028, 0.017, '#436633', '#92a761', f.ray(a, 0.12), 5, 5)
      oval(s, tip, axis, r * 0.387, r * 0.319, '#549145', '#8ba4c1', 5, 6, 4)
      if (i % 13 === 6) {
        oval(
          s,
          g.at(0, r * 0.324),
          axis,
          0.652 * r,
          0.688 * r,
          '#6593b8',
          '#c4d7ef',
          1,
          7,
          6,
        )
        continue
      }
      const tone = gradient('#6786ce', '#dfedff', 0.158 + 0.71 * noise(i * 5))
      for (let l = 0; l < 5; l++) {
        const q = (l * TAU) / 5
        tepal(
          s,
          g,
          q,
          (t, x, y, v) => [
            r * (0.066 + 0.919 * t - 0.106 * y * t ** 4),
            r * (0.234 * t + 0.233 * t ** 3 - 0.107 * v),
            r *
              (0.044 + 0.528 * bell(t * 0.949) ** 0.638) *
              (0.758 + 0.344 * t),
          ],
          '#6473a7',
          tone,
          { n: 5, m: 6, cup: 0.34, ripple: 0.096, bank: 0.194 * sin(l) },
        )
      }
      for (let l = 0; l < 3; l++) {
        const q = (TAU * l) / 3,
          cap = g.point(q, r * 0.352, r * 0.627)
        sliver(
          s,
          tip,
          cap,
          g.ray(q + PI / 2),
          0.013,
          '#9b9dc3',
          '#c7d3f5',
          V(),
          4,
          2,
          0.766,
          1,
        )
        oval(s, cap, axis, 0.033, 0.042, '#8873b4', '#eee3ec', 4, 5, 3)
      }
    }
    s.focus(f.at(0, R * 0.757), R)
  }
  star(end, V(-0.093, 0.754, 0.725).normalize(), 3.367, 0)
  for (const [j, [t, x, h, z]] of [
    [0.195, 5.528, 32.288, 1.648],
    [0.382, -5.479, 35.312, -0.853],
  ].entries()) {
    const p = at(x, h, z)
    branch(s, line, t, p, 0.087, 0.648)
    star(
      p,
      V(0.098 * x, 0.821, 0.197 + 0.214 * z).normalize(),
      j ? 2.143 : 2.294,
      j + 1,
    )
  }
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) => {
      const d = polar(a, 1, 0.442),
        f = frame(o, d, face(d, sky))
      const p = f.at(0, 1.537, 0.136)
      stalk(s, o, p, 0.066, 0.058, '#577a35', '#779540')
      for (const j of [-1, 0, 1]) {
        const axis = f
          .at(j * 0.803, j ? 0.713 : 1, 0.14)
          .sub(o)
          .normalize()
        leaf(
          s,
          p,
          axis,
          (j ? 3.36 : 4.584) * (1 - 0.177 * t),
          j ? 0.88 : 1.114,
          '#284927',
          '#7f9c4a',
          {
            handle: 0.296,
            roll: face(axis, f.z),
            teeth: 6,
            edge: 0.562,
            twist: 0.271 * j,
            shape: 0.71,
            n: 9,
            m: 22,
          },
        )
      }
    },
    0.043,
    0.452,
    3.16,
  )
  return s.finish()
}

// Gomphrena is built as overlapping papery bracts. Small ivory tubular
// flowers emerge between the outer tips, breaking up the purple silhouette.
function globe(b, def) {
  const { s, line, end, at } = stock(b, 36.107, 0.137, -0.138, 0.787, {
    wave: 0.437,
    bend: 0.361,
    taper: 0.737,
    dark: '#563d27',
    fresh: '#7a9343',
  })
  const sites = [
    [1, end, 0.061, 0.946, 0.453, 1.523],
    [0.243, at(-4.846, 29.647, 0.547), -0.487, 0.873, 0.416, 1.196],
    [0.37, at(4.234, 32.394, -0.771), 0.453, 0.895, 0.099, 1.328],
  ]
  for (const [j, [t, o, x, y, z, R]] of sites.entries()) {
    if (j) branch(s, line, t, o, 0.094, 0.867)
    const d = V(x, y, z).normalize(),
      f = frame(o, d, j + 0.381)
    const centre = f.at(0, R * 0.993),
      g = frame(centre, d)
    oval(s, centre, d, R * 0.74, R * 0.93, '#7b2747', '#b02f68', 4, 17, 13)
    for (let k = 0; k < 2; k++) {
      const dir = f.ray(PI * k, 0.931, -0.088)
      leaf(s, along(o, d, -0.071), dir, 2.438, 0.706, '#385628', '#779442', {
        handle: 0.088,
        roll: face(dir, d),
        fall: 0.109,
        curve: 0.022,
        twist: 0.192,
        n: 11,
        m: 18,
      })
    }
    const N = j ? 126 : 163
    for (let i = 0; i < N; i++) {
      const a = gold * i + 0.041 * cos(i)
      const q = Math.acos(1 - (1.886 * (i + 0.316)) / N)
      const normal = g.ray(a, sin(q), cos(q)),
        tangent = g.ray(a + PI / 2)
      const incline = g.ray(a, -cos(q), sin(q))
      const tone = gradient('#8e1454', '#e75992', noise(i + 701))
      const tip = g.point(a, 0.971 * R * sin(q), R * 1.172 * cos(q))
      s.patch(7, 9, (u, t) => {
        const x = 2 * u - 1,
          v = bell(t)
        const p = tip
          .clone()
          .addScaledVector(normal, R * (-0.419 + 0.413 * t + 0.044 * x * x * v))
          .addScaledVector(incline, R * (0.327 * t - 0.162 - 0.143 * v))
          .addScaledVector(tangent, R * x * (0.009 + 0.178 * v ** 0.649))
        const c = gradient('#771541', tone, 0.263 + 0.629 * t + 0.135 * abs(x))
        return [
          p,
          gradient(c, '#ffc1b9', 0.537 * t ** 6 + 0.158 * (1 - abs(x)) ** 6),
          0.621,
        ]
      })
      if (i % 9 === 1) {
        const base = along(tip, normal, -0.21)
        const f = frame(base, normal, a)
        s.patch(
          10,
          6,
          (u, t) => {
            const a = -TAU * u
            return [
              f.point(
                a,
                0.039 + 0.054 * t * t,
                0.349 * t + 0.114 * cos(a * 5) * t ** 5,
              ),
              gradient('#efad8d', '#fff3cd', t),
              0.774,
            ]
          },
          4,
          true,
        )
      }
    }
    s.focus(centre, 1.072 * R)
  }
  whorl(s, line, def, 4)
  return s.finish()
}
export function grow(b, def) {
  switch (b.type) {
    case 200:
    case 201:
      return eustoma(b, def)
    case 202:
      return balloon(b, def)
    case 203:
      return dianthus(b, def)
    case 204:
      return cushion(b, def)
    case 205:
      return lace(b, def)
    case 206:
      return globe(b, def)
  }
}
