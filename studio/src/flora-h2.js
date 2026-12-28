import {
  V,
  PI,
  TAU,
  gold,
  sin,
  cos,
  sqrt,
  abs,
  max,
  mix,
  noise,
  bell,
  gradient,
  frame,
  polar,
  curve,
  stalk,
  oval,
  sliver,
  leaf,
} from './plant-kit.js'
import { face, along, offset, toward } from './plant-axis.js'
import { tepal, calyx } from './plant-blooms.js'
import { stock, shoot, leaved, nerves } from './plant-cut.js'

// Interlocking rolls, flat dinnerplate rays and finely split gerbera
// rays use separate transverse sections. The capitula share no mesh.
function pinnate(s, path, plate) {
  leaved(
    s,
    path,
    3,
    (o, k, t, a) => {
      const size = 1.14 - 0.208 * t
      const reach = polar(a, 1, 0.426 + 0.284 * t).normalize()
      const f = frame(o, reach, face(reach, V(0, 1, 0.41)))
      const joint = f.at(0, 2.081 * size, -0.138)
      stalk(
        s,
        o,
        joint,
        0.107,
        0.074,
        '#504629',
        '#6a7e3a',
        f.at(0, 0, 0.107).sub(o),
      )
      for (const j of [-1, 0, 1]) {
        const d = f
          .at(j * 0.672, j === 0 ? 1 : 0.683, 0.075)
          .sub(o)
          .normalize()
        const hue = plate ? '#6d9345' : '#628346'
        const length =
          size * (j === 0 ? 6.56 : 4.48) * (0.917 + 0.117 * noise(k + j * 3))
        leaf(s, joint, d, length, length * 0.316, '#203c28', hue, {
          handle: j === 0 ? 0.84 : 0.59,
          roll: face(d, f.z),
          curve: 0.116,
          fall: 0.124,
          twist: 0.178 * sin(k + j * 3),
          sway: 0.027 * j,
          fold: 0.17,
          shape: 0.71,
          skew: -0.27,
          teeth: 15,
          edge: 0.096,
          n: 13,
          m: 43,
          texture: nerves('#1c3426', hue, 9, 0.795, 0.102),
        })
      }
    },
    0.036,
    plate ? 0.563 : 0.445,
    plate ? 0.031 : 2.95,
  )
}
function ball(s, o, d, R) {
  const centre = along(o, d, R * 0.84)
  const f = frame(centre, d)
  oval(s, centre, d, R * 0.59, R * 0.64, '#893821', '#f8af68', 4, 39, 21)
  const N = 224
  for (let k = 0; k < N; k++) {
    const q = (k + 0.675) / N
    const a = k * gold + 0.016 * cos(k),
      angle = Math.acos(1 - 1.856 * q)
    const tangential = f.ray(a + PI / 2)
    const rad = f.ray(a, sin(angle), cos(angle))
    const up = f.ray(a, -cos(angle), sin(angle))
    const bright = gradient(
      '#eb814f',
      '#ffe4a7',
      0.16 + 0.571 * noise(k + 7) + 0.17 * bell(q),
    )
    const size = R * (0.969 + 0.038 * noise(k))
    const w = R * (0.124 + 0.014 * noise(k + 173))
    s.patch(
      13,
      14,
      (v, t) => {
        const x = v * 2 - 1,
          y = abs(x),
          flare = bell(t)
        const arc = x * (2.835 - 0.509 * t + 0.232 * sin(4 * t + k))
        const breadth = w * (0.358 + 0.63 * t + 0.291 * flare)
        const p = centre
          .clone()
          .addScaledVector(
            rad,
            size * (0.422 + 0.584 * t) - 0.45 * breadth * y * y * t ** 5,
          )
          .addScaledVector(tangential, breadth * sin(arc) + 0.15 * w * flare)
          .addScaledVector(
            up,
            breadth * (0.7 - cos(arc)) - 0.442 * w * (1 - t) + 0.93 * w * t * t,
          )
        const tissue = gradient(
          '#942e26',
          bright,
          0.092 + 0.849 * t + 0.069 * cos(6 * arc) * t + 0.046 * y,
        )
        return [
          p,
          gradient(tissue, '#fff1cc', 0.249 * t ** 7 + 0.116 * y ** 11),
          0.721 - 0.142 * t,
        ]
      },
      1,
    )
  }
  s.focus(centre, 0.978 * R)
}
function dahlia(b, def) {
  const plate = b.type === 178,
    rounded = b.type === 177
  const { s, end, line } = stock(
    b,
    plate ? 43.58 : rounded ? 34.21 : 39.365,
    plate ? 0.261 : 0.219,
    plate ? -0.826 : 0.615,
    plate ? 1.621 : 0.928,
    { dark: '#49402d', fresh: '#5c733a', taper: 0.79 },
  )
  const d = V(
    plate ? -0.39 : 0.18,
    0.878,
    plate ? 0.83 : rounded ? 0.547 : 0.814,
  ).normalize()
  const R = def.radius,
    f = frame(end, d)
  calyx(s, end, d, 0.23 * R, 0.139 * R, 11, { out: 1.739, tip: '#779245' })
  if (rounded) ball(s, end, d, R)
  else {
    oval(
      s,
      f.at(0, 0.097 * R),
      d,
      R * 0.438,
      R * 0.197,
      '#425528',
      plate ? '#d49977' : '#913526',
      4,
      28,
      16,
    )
    const tiers = plate ? 10 : 11
    for (let j = 0; j < tiers; j++) {
      const u = j / (tiers - 1),
        n = (plate ? 21 : 24) - Math.floor(14 * u)
      for (let k = 0; k < n; k++) {
        const seed = k + j * 37,
          a = (k * TAU) / n + j * gold + 0.035 * (noise(seed) - 0.5)
        const roll = sin(seed * 0.594)
        const radius = R * (1 - 0.894 * u) * (0.906 + noise(seed + 7) * 0.144)
        const width =
          R *
          (plate ? 0.188 : 0.151) *
          (1 - 0.713 * u) *
          (0.876 + 0.227 * noise(102 + seed))
        const pink = plate
          ? gradient('#e9a89d', '#fff0cc', 0.49 + 0.42 * noise(seed))
          : gradient('#9c0f32', '#ff6075', 0.171 + 0.622 * noise(seed))
        const high =
          R *
          ((plate ? 0.411 : 0.615) * u +
            (plate ? -0.062 : -0.175) * (1 - u) ** 5 +
            0.1 * bell(u) +
            0.088 * noise(k + j * 38))
        tepal(
          s,
          f,
          a,
          (t, x, y, v) => {
            const root = R * (0.283 - 0.236 * u)
            const rim = plate
              ? 0.247 * (1 - u) * sin(7 * t + seed) * t
              : 0.13 * t ** 4
            const w =
              0.013 + width * v ** (plate ? 0.573 : 0.779) * (0.847 + 0.237 * t)
            return [
              mix(root, radius, 1 - (1 - t) ** 1.266) +
                v * R * (0.079 + 0.117 * u) -
                0.246 * u * t ** 4,
              mix(R * 0.138 * u, high, t ** 1.293) +
                v * R * (0.063 - 0.102 * u) +
                rim +
                0.32 * roll * t ** 5 +
                0.148 * roll * v,
              w,
              w * (0.197 * roll + 0.122 * t),
            ]
          },
          null,
          null,
          {
            n: plate ? 14 : 12,
            m: 18,
            bank: (plate ? 0.241 : 0.135) * roll,
            cup: (plate ? 0.18 : 0.307) + 0.204 * u,
            ripple: plate ? 0.119 : 0.061,
            ruffle: plate ? 0.133 : 0.055,
            turn: (plate ? 0.199 : 0.303) * u + 0.107 * roll,
            waves: 3,
            paint: (x, t, y, vein, wave) => {
              const colour = gradient(
                plate ? '#a75f3d' : '#530d22',
                pink,
                0.132 +
                  0.873 * t ** 0.74 +
                  0.09 * vein -
                  0.07 * wave * y ** 3 +
                  0.116 * y,
              )
              return gradient(
                colour,
                plate ? '#fff7eb' : '#ffb2b7',
                0.276 * t ** 5 + 0.194 * y ** 12 + 0.04 * vein,
              )
            },
          },
        )
      }
    }
    // Unexpanded rays occupy the centre down to the receptacle. A second
    // decreasing radius curls their tips over the growing point.
    if (plate)
      for (let j = 0; j < 27; j++) {
        const u = j / 26,
          a = gold * j + 0.314
        tepal(
          s,
          f,
          a,
          (t, x, y, v) => [
            R *
              (0.13 +
                0.242 * t +
                0.071 * v -
                0.096 * u * t -
                0.051 * t ** 4 -
                0.068 * y * y * v),
            R *
              (0.082 +
                0.312 * t +
                0.084 * sin(2 * t + 0.73 * j) * v +
                0.058 * u * t +
                0.037 * v),
            R * (0.011 + 0.126 * bell(t * 0.88) ** 0.644),
            0.347 * v,
          ],
          '#d18964',
          gradient('#f5c597', '#fff6e4', noise(j + 173)),
          {
            n: 11,
            m: 16,
            bank: 0.33 * sin(4 * j),
            cup: 0.281,
            turn: 0.542,
            ruffle: 0.103,
            ripple: 0.12,
          },
        )
      }
    const n = plate ? 56 : 44
    for (let j = 0; j < n; j++) {
      const a = j * gold + 0.215,
        u = sqrt((j + 0.117) / n)
      const rim =
        R *
        (plate ? 0.473 : 0.663) *
        (0.911 + 0.099 * noise(j + 777) - 0.063 * u ** 3)
      const c = plate
        ? gradient('#efa375', '#fff2d7', 0.27 + 0.62 * u + 0.082 * sin(a))
        : gradient('#b01236', '#f8627e', 0.354 + 0.373 * u + 0.127 * sin(a))
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => {
          const w = R * (0.004 + (0.066 + 0.048 * u) * bell(0.953 * t) ** 0.836)
          return [
            R *
              (0.008 +
                u * (0.115 + 0.138 * t) +
                v * (0.064 + 0.035 * u) -
                0.041 * t ** 3 -
                0.033 * y ** 2 * v),
            mix(R * 0.148, rim, t) + R * 0.017 * v,
            w,
            0.43 * w,
          ]
        },
        plate ? '#ad513a' : '#7e1031',
        c,
        {
          n: 9,
          m: 16,
          cup: 0.334,
          bank: 0.22 * sin(j * 7),
          turn: 0.795,
          ripple: plate ? 0.186 : 0.072,
          ruffle: 0.089,
        },
      )
    }
    s.focus(f.at(0, R * 0.257), R * 0.997)
  }
  pinnate(s, line, plate)
  return s.finish()
}
// A pollen disc follows the curvature of the flower. Each small tubular
// floret sits on its own patch of that disc, including the far side.
function pollen(s, f, r, h, n, c1, c2, large = false) {
  const level = r * 0.113
  oval(s, f.at(0, level), f.y, r, h, c1, c2, 4, large ? 30 : 12, large ? 16 : 8)
  for (let j = 0; j < n; j++) {
    const u = sqrt((j + 0.5) / n),
      a = j * gold
    const base = f.point(a, r * u * 0.978, level + h * sqrt(1 - u * u) * 0.863)
    const d = f.ray(a, 0.881 * u, 1 - 0.43 * u).normalize()
    const size = (r / sqrt(n)) * (0.719 + 0.29 * noise(j + 29))
    const c = gradient(
      c1,
      c2,
      0.152 + 0.66 * bell(0.822 * u) + 0.241 * noise(j + 104),
    )
    if (large) {
      const cone = frame(base, d, a)
      s.patch(
        6,
        5,
        (b, t) => {
          const q = -TAU * b,
            w = size * (0.471 + 0.544 * t)
          const lip = (0.5 + 0.5 * cos(3 * q)) ** 2
          return [
            cone.point(q, w, size * (2.026 * t + 0.467 * lip * t ** 4)),
            gradient(c, c2, 0.23 + t * 0.418 + 0.17 * lip),
            0.768,
          ]
        },
        4,
        true,
      )
      if (j % 2)
        sliver(
          s,
          base,
          along(base, d, size * 2.91),
          f.ray(a + PI / 2),
          size * 0.259,
          c2,
          '#ffe997',
          V(),
          4,
          3,
          0.47,
        )
    } else
      oval(
        s,
        along(base, d, size * 0.617),
        d,
        size * 0.746,
        size * 1.39,
        c1,
        c,
        4,
        5,
        3,
      )
  }
}

// Split gerbera rays form narrow ribbons joined at the base, on a leafless scape.
function feather(b) {
  const { s, line, end } = stock(b, 39.1, 0.264, 0.653, 0.883, {
    dark: '#59713b',
    fresh: '#87a354',
    taper: 0.961,
    wave: 0.534,
  })
  const d = V(0.13, 0.757, 0.83).normalize(),
    f = frame(end, d)
  calyx(s, end, d, 1.453, 1.094, 26, { tip: '#98b564', out: 1.735, steps: 8 })
  pollen(
    s,
    frame(f.at(0, 0.823), d),
    1.549,
    0.466,
    181,
    '#532721',
    '#b25724',
    true,
  )
  const colours = ['#97302f', '#c24024', '#fe7952', '#ffda91']
  for (let j = 0; j < 5; j++) {
    const n = 31 + 2 * j
    for (let i = 0; i < n; i++) {
      const k = j * 53 + i,
        a = (i * TAU) / n + j * gold + 0.069 * sin(3 * k)
      const len = (5.701 - 0.558 * j) * (0.91 + 0.176 * noise(k + 19))
      const width = 0.287 + 0.116 * noise(k + 41)
      const h = 1.13 + 0.334 * j + 0.662 * noise(k * 3) - 0.6 * (j === 0)
      const slices = j < 3 ? 2 : 1
      for (let ray = 0; ray < slices; ray++) {
        const side = slices === 1 ? 0 : ray * 2 - 1
        const z = cos(4 * k + side * 6)
        s.patch(
          5,
          17,
          (u, t) => {
            const v = bell(t),
              x = u * 2 - 1,
              y = abs(x),
              part = max(0, (t - 0.45) / 0.55)
            const span = (0.018 + v ** 0.79) * width
            const delta = slices === 1 ? x : (side + x) * 0.5
            const r = 0.507 + len * t + 0.158 * v + 0.318 * z * part ** 2
            const slope =
              delta * span +
              0.237 * side * part +
              0.244 * v * sin(k) +
              0.191 * sin(9 * t + 3 * k) * t * t
            const pos = f.point(
              a + 0.107 * sin(k + 2) * t + 0.131 * t * t,
              r,
              0.114 * j +
                t * h -
                0.531 * v +
                0.234 * cos(7 * t + k) * v +
                0.408 * z * part ** 1.58 +
                0.332 * cos(12 * t + k) * t ** 3 +
                0.11 * delta ** 2 * v,
              slope,
            )
            const col = gradient(
              colours[j >= 3 ? 1 : 0],
              gradient(colours[2], colours[3], noise(k * 8)),
              0.046 +
                0.817 * t ** 1.22 +
                0.091 * delta ** 2 +
                0.069 * cos(12 * delta + 0.481 * t),
            )
            return [pos, col, 0.691 - 0.21 * t]
          },
          1,
        )
      }
    }
  }
  for (let i = 0; i < 144; i++) {
    const a = i * gold,
      r = 1.32 + 0.567 * noise(i)
    sliver(
      s,
      f.point(a, 0.816, 0.339),
      f.point(a + 0.036, r, 1.316 + 0.468 * noise(i + 7)),
      f.ray(a + PI / 2),
      0.108,
      '#b3431d',
      '#ffcb4e',
      f.ray(a, 0.416),
      1,
      5,
      0.37,
    )
  }
  s.focus(f.at(0, 1.489), 6.54)
  return s.finish()
}
// Divided, hairlike foliage. Both ranks emerge directly from the curved
// midrib and come off together when trimming a single group.
function filigree(s, o, d, size, key, slender) {
  const f = frame(o, d, face(d, V(0.19, 0.927, 0.29)))
  const line = shoot(s, o, f.at(0, size, 0.38), 0.052, {
    rise: 0.213,
    x: 0.143 * sin(key),
    taper: 0.46,
    n: 5,
    m: 11,
  })
  for (let j = 0; j < 9; j++) {
    const t = 0.149 + j * 0.096,
      p = line.getPoint(t),
      side = j % 2 ? 1 : -1
    const len = size * (0.33 + 0.192 * noise(key + j)) * (1 - 0.33 * t)
    const end = p
      .clone()
      .addScaledVector(f.x, len * side * 0.612)
      .addScaledVector(f.y, len * 0.819)
      .addScaledVector(f.z, 0.427 * sin(j))
    const c = slender ? '#527139' : '#497333'
    if (slender) {
      const l = shoot(s, p, end, 0.031, {
        n: 4,
        m: 4,
        baseColor: '#456933',
        tipColor: '#82a04b',
      })
      for (let k = 0; k < 4; k++) {
        const base = l.getPoint(0.214 + k * 0.142)
        const tip = base
          .clone()
          .lerp(end, 0.784)
          .addScaledVector(f.x, (k % 2 ? 1 : -1) * len * 0.313)
          .addScaledVector(f.z, 0.147 * sin(k + 3))
        sliver(
          s,
          base,
          tip,
          f.x,
          0.058,
          c,
          '#8ba551',
          V(0, 0.101, 0),
          2,
          4,
          0.061,
        )
      }
    } else {
      const a = toward(p, end)
      leaf(s, p, a, len, len * 0.176, c, '#83a63f', {
        handle: 0.12,
        n: 5,
        m: 11,
        roll: face(a, f.z),
        curve: 0.04,
        fall: 0.06,
        teeth: 5,
        edge: 0.223,
        twist: 0.17,
      })
    }
  }
}
function cosmos(b) {
  const { s, at, line, end } = stock(b, 41.225, 0.116, -0.747, 1.316, {
    dark: '#49682c',
    fresh: '#85a044',
    taper: 0.57,
    wave: 0.673,
  })
  function flower(o, d, R, seed) {
    const f = frame(o, d, seed)
    calyx(s, o, d, 0.166 * R, 0.039 * R, 8, { out: 1.449 })
    for (let i = 0; i < 8; i++) {
      const k = seed + 8 * i,
        a = (i * PI) / 4 + 0.04 * sin(k)
      const w = R * (0.372 + 0.082 * noise(k))
      const tip = R * (0.962 + 0.086 * noise(k + 51))
      const depth = 0.31 + 0.133 * cos(k * 7)
      const colour = gradient('#cc3466', '#ed98af', 0.174 + 0.597 * noise(k))
      s.patch(
        28,
        24,
        (u, t) => {
          const x = u * 2 - 1,
            y = abs(x),
            v = bell(t),
            tooth = 0.5 + 0.5 * cos(x * 3.12 * PI + 0.16 * sin(k))
          const fold = cos(11 * x + sin(t * 3) + 0.665 * k)
          const width = w * (0.163 + 0.854 * bell(0.736 * t) ** 0.856)
          const r =
            mix(0.116 * R, tip, t) -
            R * (0.137 * y ** 2 + 0.046 * tooth) * t ** 6
          const h =
            R *
            (0.059 +
              depth * t -
              0.142 * v +
              0.071 * y * y * v +
              0.031 * fold * v +
              0.032 * x * t +
              0.043 * cos(5 * x + k) * t * t)
          const tissue = gradient(
            '#881243',
            colour,
            0.016 + 0.857 * t ** 0.684 + 0.176 * y + 0.061 * fold,
          )
          return [
            f.point(a + 0.078 * t, r, h, width * x),
            gradient(tissue, '#fff1eb', 0.204 * t + 0.1 * tooth * t ** 6),
            0.673 - 0.201 * t,
          ]
        },
        1,
      )
    }
    const c = frame(f.at(0, R * 0.073), d)
    pollen(
      s,
      c,
      R * 0.203,
      0.103 * R,
      seed ? 69 : 119,
      '#862e19',
      '#ffce36',
      true,
    )
    s.focus(f.at(0, R * 0.161), R)
  }
  flower(end, V(-0.277, 0.838, 0.751), 3.825, 0)
  const small = at(5.83, 34.253, -0.481)
  shoot(s, line.getPoint(0.397), small, 0.084, { rise: -1.84, x: 1.117 })
  flower(small, V(0.762, 0.621, 0.637), 2.978, 3.21)
  const tip = at(-5.726, 36.929, -0.904)
  shoot(s, line.getPoint(0.589), tip, 0.071, { rise: 0.747, x: -0.38 })
  const d = V(-0.394, 0.927, -0.036).normalize()
  oval(
    s,
    along(tip, d, 0.638),
    d,
    0.631,
    0.782,
    '#73903f',
    '#d05073',
    1,
    22,
    14,
  )
  calyx(s, tip, d, 0.581, 0.917, 8, { out: 0.995 })
  leaved(
    s,
    line,
    4,
    (o, i, t, a) =>
      filigree(s, o, polar(a, 1, 0.481), 7.596 - 2.17 * t, i * 61, true),
    0.02,
    0.516,
    2.78,
  )
  return s.finish()
}
// A ray on a chamomile folds down below the cone. Feverfew has shorter
// overlapping rays and cream centre florets. Brachyscome has a lilac fringe.
function spray(b, def) {
  const brachy = b.type === 181,
    double = b.type === 182
  const crown = brachy ? 33.814 : double ? 38.999 : 41.4
  const { s, line, end, at } = stock(
    b,
    crown,
    brachy ? 0.084 : 0.121,
    brachy ? 1.67 : double ? -0.462 : 0.572,
    0.227,
    { wave: 0.511, bend: 0.497, dark: '#456531', fresh: '#a0ab45' },
  )
  const nodes = brachy
    ? [
        [0.145, -5.646, 26.338, 1.11],
        [0.24, 5.92, 25.39, -1.32],
        [0.36, 1.165, 28.241, 3.79],
        [0.515, -3.536, 30.883, -2.64],
        [0.683, 5.432, 31.951, 0.611],
      ]
    : double
      ? [
          [0.174, -5.168, 30.967, 0.266],
          [0.264, 4.67, 31.571, -1.966],
          [0.385, -1.582, 32.636, 3.71],
          [0.53, -4.557, 36.808, -0.291],
          [0.687, 3.721, 37.224, 1.311],
        ]
      : [
          [0.116, -5.677, 29.6, 0.054],
          [0.247, 3.42, 31.412, 3.076],
          [0.332, 6.179, 34.682, -0.538],
          [0.42, -4.396, 35.737, 2.237],
          [0.498, -1.886, 37.097, -3.916],
          [0.693, 4.587, 39.121, 0.858],
          [0.761, -3.947, 40.161, 0.248],
        ]
  const cuts = [[end, V(-0.138, 0.864, 0.643)]]
  for (let i = 0; i < nodes.length; i++) {
    const [t, x, h, z] = nodes[i],
      pt = at(x, h, z)
    const path = shoot(s, line.getPoint(t), pt, 0.054, {
      rise: -0.652,
      x: 1.01 * Math.sign(x),
      z: 0.47 * cos(i),
      n: 5,
      m: 13,
    })
    cuts.push([pt, V(x * 0.087, 0.84 + 0.257 * cos(i), 0.401 + 0.126 * z)])
    if (i % 2 === 0) {
      const root = path.getPoint(0.553),
        tip = offset(root, 2.426 * Math.sign(x), 2.827, 1.861)
      const d = V(x * 0.074, 0.95, 0.07)
      shoot(s, root, tip, 0.037, { x: 0.39, rise: -0.33, n: 4, m: 8 })
      calyx(s, tip, d, 0.417, 0.419, 9, { out: 0.991, steps: 4 })
      oval(
        s,
        along(tip, d, 0.217),
        d,
        0.364,
        0.346,
        '#668039',
        brachy ? '#af82e5' : double ? '#ffe39d' : '#d8bd37',
        4,
        12,
        6,
      )
    }
  }
  cuts.forEach(([root, d], j) => {
    const R = def.radius * (j === 0 ? 1 : 0.737 + 0.261 * noise(j + 21))
    const f = frame(root, d, j * 0.751)
    calyx(s, root, d, 0.29 * R, 0.124 * R, 8, { out: 1.428, steps: 4 })
    const n = brachy ? 31 : double ? 24 : 15
    for (let i = 0; i < n; i++) {
      const a = (TAU * i) / n + j,
        k = 39 * j + i
      const width = R * (brachy ? 0.088 : double ? 0.162 : 0.166)
      const end = R * (0.902 + 0.134 * noise(k + 73))
      const h =
        R * (brachy ? 0.18 : double ? 0.169 : -0.227) + 0.27 * noise(k + 31)
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => [
          mix(0.196 * R, end, t) -
            (0.036 * cos(x * PI * 3) + 0.137 * y * y) * t ** 6,
          R * 0.091 + h * t + 0.099 * v - 0.107 * y * t * t,
          width * (0.136 + 0.73 * bell(0.821 * t) ** 0.808 + 0.119 * t),
          0.031 * v,
        ],
        brachy ? '#563988' : '#eccc68',
        brachy ? gradient('#7751b5', '#dbc0ff', noise(k)) : '#fffdf8',
        {
          n: brachy ? 5 : 7,
          m: brachy ? 9 : 10,
          turn: 0.056 * sin(k),
          cup: 0.197,
          bank: 0.197 * sin(k),
          ripple: 0.083,
          nick: 0.009,
        },
      )
    }
    if (double) {
      const o = f.at(0, R * 0.094),
        cor = frame(o, d, 2.41)
      oval(s, o, d, 0.526 * R, 0.321 * R, '#bba72b', '#f9df63', 4, 14, 9)
      pollen(
        s,
        frame(cor.at(0, 0.396 * R), d),
        0.198 * R,
        0.101 * R,
        37,
        '#aa6e22',
        '#ffe258',
        true,
      )
      for (let i = 0; i < 75; i++) {
        const a = gold * i,
          u = sqrt((i + 0.14) / 75),
          r = u * R * 0.516
        tepal(
          s,
          cor,
          a,
          (t, x, y, v) => [
            r * (0.48 + 0.788 * t),
            R * t * (0.49 - 0.25 * u * u) + 0.063 * v,
            R * (0.024 + 0.052 * t + 0.057 * v),
          ],
          '#c3a52a',
          i < 19 ? '#ffdd4c' : '#fff5cf',
          { n: 4, m: 6, cup: 0.54, turn: 0.115 },
        )
      }
    } else
      pollen(
        s,
        frame(f.at(0, 0.118 * R), d),
        R * (brachy ? 0.286 : 0.375),
        R * (brachy ? 0.162 : 0.358),
        brachy ? 81 : 91,
        '#bf6415',
        '#ffd631',
      )
    s.focus(f.at(0, R * 0.147), R)
  })
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) =>
      filigree(
        s,
        o,
        polar(a, 1, 0.44),
        (brachy ? 4.56 : 6.091) * (1 - 0.293 * t),
        i + 37,
        !double,
      ),
    0.021,
    0.557,
    3.26,
  )
  return s.finish()
}
export function grow(b, def) {
  if (b.type <= 178) return dahlia(b, def)
  if (b.type === 179) return feather(b)
  if (b.type === 180) return cosmos(b)
  return spray(b, def)
}
