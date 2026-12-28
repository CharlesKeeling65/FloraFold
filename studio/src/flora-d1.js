import {
  V,
  Y,
  frame,
  stem,
  wood,
  sliver,
  oval,
  gradient,
  noise,
  TAU,
  gold,
  sin,
  cos,
  bell,
  abs,
  mix,
  PI,
  clamp,
} from './plant-kit.js'
import { cedar } from './plant-conifers.js'

// Abies procera. Recurved blue needles run in rows, with rounded tips,
// a groove on the top and a pair of paler stomatal bands.
function fir(b) {
  const s = stem(b, 16, 0.201, '#553e31', '#755436', 0.75)
  const trunk = wood(
    s,
    [
      s.y(16),
      V(0.4, 21 - s.cut, -0.12),
      V(0.21, 28 - s.cut, 0.56),
      V(-0.64, 33 - s.cut, 0.83),
      V(-1, 37.8 - s.cut, 1.75),
    ],
    0.16,
    0.069,
    '#583621',
    '#a48052',
    8,
    20,
  )
  function shoot(path, n, k, width) {
    for (let j = 0; j < n; j++) {
      const u = 0.018 + (j * 0.978) / n,
        t = 0.83 * bell(u) ** 0.49 + 0.17
      const f = frame(path.getPoint(u), path.getTangent(u))
      const seed = k * 137 + j
      const row = j % 6,
        side = row % 2 ? 1 : -1
      const theta =
        (row < 2 ? -0.64 : row < 4 ? -0.07 : 0.72) + 0.34 * (noise(seed) - 0.5)
      const ray = f.x
        .clone()
        .multiplyScalar(side * cos(theta))
        .addScaledVector(f.z, sin(theta))
      const lateral = f.y.clone().cross(ray).normalize()
      const l = width * (0.86 + 0.3 * noise(seed + 142)) * (0.74 + 0.26 * t)
      const a = gradient('#25463d', '#54776b', noise(seed + 762) * 0.47)
      const c = gradient('#507568', '#93afa4', 0.35 + 0.46 * noise(seed + 628))
      s.patch(
        4,
        5,
        (x, v) => {
          const h = 2 * x - 1,
            tip = abs(h)
          const breadth = 0.108 * (0.81 + 0.16 * bell(v)) * (1 - 0.46 * v ** 11)
          const p = f.o
            .clone()
            .addScaledVector(
              ray,
              l * (0.16 * bell(v * 0.79) + v * (0.76 - u ** 8 * 0.34)),
            )
            .addScaledVector(
              f.y,
              l *
                (0.56 * v +
                  0.21 * v * v +
                  0.28 * u ** 6 * v * v -
                  0.032 * tip * v ** 5),
            )
            .addScaledVector(lateral, h * breadth)
            .addScaledVector(f.z, 0.06 * v - 0.024 * (1 - tip) + 0.055 * v * v)
          return [
            p,
            gradient(
              a,
              c,
              0.24 + 0.61 * v,
              0.94 + 0.24 * (1 - abs(2 * tip - 1)),
            ),
            0.77,
          ]
        },
        2,
      )
    }
    const axis = path.getTangent(1),
      p = path.getPoint(1)
    oval(s, p, axis, 0.24, 0.39, '#735132', '#a5814d', 3, 10, 6)
    const f = frame(p, axis)
    for (let i = 0; i < 5; i++)
      sliver(
        s,
        f.point(i * gold, 0.15, -0.21),
        f.point(i * gold, 0.1, 0.37),
        f.ray(i * gold + PI / 2),
        0.11,
        '#5f3f25',
        '#be9c61',
        f.ray(i * gold, 0.124),
        3,
        4,
      )
  }
  shoot(trunk, 165, 34, 2.54)
  for (let i = 0; i < 8; i++) {
    if (!s.visible(i)) continue
    const t = 0.09 + 0.098 * i,
      side = i % 2 ? 1 : -1,
      L = (1 - t * 0.65) * (9.6 + 0.94 * sin(i * 7))
    const o = trunk.getPoint(t)
    const v = V(side * L, L * 0.66, L * 0.38 * sin(i * 1.48 + 0.72))
    const sec = wood(
      s,
      [
        o,
        o
          .clone()
          .addScaledVector(v, 0.46)
          .add(V(0, -1, -0.12)),
        o.clone().add(v),
      ],
      0.116,
      0.035,
      '#61412b',
      '#99764b',
      7,
      12,
    )
    shoot(sec, Math.ceil(8 * L) + 18, 6 + i, 2.29)
    if (i < 4) {
      const base = sec.getPoint(0.51)
      const third = wood(
        s,
        [
          base,
          base.clone().add(V(side * 2, 0.23, -0.27)),
          base.clone().add(V(side * 3.46, 0.26, 1.9)),
        ],
        0.077,
        0.031,
        '#705038',
        '#906538',
        6,
        9,
      )
      shoot(third, 39, 17 + i, 1.85)
    }
  }
  return s.finish()
}

// Pinus thunbergii. Each fascicle has a basal sheath and two diverging
// curved needles. White resinous buds sit at the ends of the shoots.
function pine(b) {
  const s = stem(b, 17, 0.254, '#554434', '#5e3e2b', 0.87)
  const spine = wood(
    s,
    [
      s.y(17),
      V(-0.47, 23.6 - s.cut, -0.69),
      V(0.51, 27.5 - s.cut, -0.67),
      V(2.37, 30.1 - s.cut, -1.08),
      V(2.19, 35 - s.cut, -1.12),
    ],
    0.23,
    0.146,
    '#462b1d',
    '#947855',
    11,
    28,
  )
  function crown(line, k, num, scale) {
    const last = line.getPoint(1),
      axis = line.getTangent(1)
    const f = frame(last, axis, k)
    for (let i = 0; i < 4; i++) {
      const angle = (i * TAU) / 3
      const d = f.ray(angle, i ? 0.26 : 0.03, 1)
      oval(
        s,
        f.point(angle, i ? 0.21 : 0, i ? 0.15 : 0.49),
        d,
        i ? 0.135 : 0.229,
        i ? 0.36 : 0.69,
        '#705530',
        '#f6edce',
        3,
        10,
        6,
        1,
        angle,
        (a, t, w) => 1 + (0.039 * sin(6 * a + t * 3) - 0.48 * t ** 4) * w,
      )
    }
    for (let i = 0; i < num; i++) {
      const seed = k * 212 + i,
        t = i / num,
        u = 0.54 + 0.45 * t
      const g = frame(
        line.getPoint(u),
        line.getTangent(u),
        i * gold + 0.23 * sin(k + i),
      )
      const angle = 0.18 + 1.19 * (1 - t) ** 0.77 + 0.23 * noise(seed + 216)
      const len = scale * (5.9 + 3.98 * noise(seed + 588))
      const d = g.x
        .clone()
        .multiplyScalar(sin(angle))
        .addScaledVector(g.y, cos(angle))
      const root = g.o.clone().addScaledVector(d, 0.56)
      wood(
        s,
        [g.o, g.o.clone().addScaledVector(d, 0.32), root],
        0.086,
        0.048,
        '#432d20',
        '#ad9160',
        5,
        3,
      )
      for (let j of [-1, 1]) {
        const blade = d
          .clone()
          .addScaledVector(g.z, j * (0.046 + 0.119 * noise(seed + j + 121)))
        const end = root
          .clone()
          .addScaledVector(blade, len * (0.893 + 0.194 * noise(seed + 3 * j)))
        const bow = g.x
          .clone()
          .multiplyScalar(0.55 * (0.37 + noise(seed + 804)))
          .addScaledVector(g.z, 0.13 * j)
          .addScaledVector(g.y, -0.13)
        sliver(
          s,
          root,
          end,
          g.z,
          0.064,
          '#344424',
          gradient('#324424', '#84915b', noise(seed + j * 3 + 408)),
          bow,
          2,
          8,
          0.022,
        )
      }
    }
  }
  crown(spine, 2, 52, 1)
  for (let i = 0; i < 6; i++) {
    if (!s.visible(i)) continue
    const a = [2.8, 0.1, 1.43, -1.71, 3.78, 0.64][i],
      t = 0.18 + i * 0.103
    const base = spine.getPoint(t)
    const d = V(cos(a) * (7.18 - i * 0.35), 3.99, 4.9 * sin(a))
    const line = wood(
      s,
      [
        base,
        base
          .clone()
          .addScaledVector(d, 0.55)
          .add(V(0, -0.76, 0.44)),
        base.clone().add(d),
        base.clone().add(V(d.x * 1.11, 6.45, d.z * 1.03)),
      ],
      0.152,
      0.102,
      '#4b3025',
      '#765a33',
      9,
      14,
    )
    crown(line, i + 4, 32 + i, 0.87 + 0.08 * noise(i))
  }
  return s.finish()
}
function cone(s, base, axis, r, length, num, k) {
  const f = frame(base, axis, k)
  const heart = f.at(0, 0.45 * length)
  oval(s, heart, axis, r * 0.56, length * 0.5, '#38221b', '#60361f', 4, 18, 12)
  s.focus(heart, r * 0.98)
  // Spiralling rows, widening at the base. Each scale has two sides
  // and a raised woody boss at the outside edge.
  for (let i = 0; i < num; i++) {
    const u = (i + 0.61) / num,
      a = i * gold + 0.06 * noise(i + k)
    const w = 0.12 + 0.91 * bell(0.08 + 0.914 * u) ** 0.59 * (1.11 - 0.39 * u)
    const spread = r * w * (0.87 + 0.135 * noise(i + 7 * k))
    const he = length * (u * 0.851 + 0.039),
      rise = length * (0.073 + 0.114 * u)
    const width = r * (0.216 + 0.118 * w) * (0.8 + 0.3 * noise(i + 342))
    const pale = gradient('#93684b', '#cdac7e', noise(i + k))
    const n = num > 60 ? 18 : 14
    // Fold the two sides into one solid lip. Build the umbo into the
    // scale, so even a raised viewing angle cannot see through its rim.
    s.patch(
      n,
      14,
      (x, t) => {
        const ph = TAU * x,
          cross = cos(ph),
          flank = sin(ph)
        const term = clamp((t - 0.71) / 0.29)
        const growth = t < 0.71 ? t * 1.127 : 0.8 + 0.2 * sin((term * PI) / 2)
        const end = 0.014 + 0.986 * cos((term * PI) / 2)
        const across =
          width *
          cross *
          (0.21 + 0.74 * growth + 0.17 * bell(growth)) *
          (1 - 0.053 * term ** 4)
        const rim = (0.061 + 0.49 * growth ** 5 + 0.19 * bell(growth)) * end
        const spine = exp4(cross) * term ** 3
        const ridge = 0.015 * sin(14 * cross + 2 * i + growth * 1.9)
        const p = f.point(
          a,
          spread * (0.085 + (0.946 - 0.132 * cross * cross) * growth) +
            r * (-0.042 * flank * rim + 0.079 * spine + ridge * growth),
          he +
            rise * (0.74 * growth * growth + 0.27 * growth) +
            r *
              (rim * 0.222 * flank -
                0.074 * cross * cross * growth +
                0.044 * spine +
                ridge * growth),
          across,
        )
        const c = gradient(
          '#473027',
          pale,
          0.1 +
            0.51 * growth ** 2 +
            0.14 * flank +
            0.18 * term +
            3.6 * ridge -
            0.16 * spine,
          0.89 +
            0.099 * cos(11 * cross + t * 2) * t +
            0.119 * flank +
            0.12 * sin(PI * term),
        )
        return [p, c, 0.92 - 0.14 * term]
      },
      5,
      true,
    )
  }
}
const exp4 = (x) => (1 - abs(x)) ** 4
function cones(b, large) {
  const s = stem(b, large ? 23.78 : 19, 0.197, '#4f3022', '#7a5644', 0.74)
  if (large) cone(s, s.y(23.78), V(0.17, 1, 0.24), 3.46, 8.29, 78, 0.36)
  else {
    const spine = wood(
      s,
      [s.y(19), V(0.2, 24.6 - s.cut, 0.21), V(-1.13, 30.49 - s.cut, -0.7)],
      0.154,
      0.084,
      '#543a27',
      '#825535',
      8,
      16,
    )
    cone(s, spine.getPoint(1), V(-0.27, 1, -0.11), 1.72, 4.5, 49, 0.89)
    for (let i = 0; i < 2; i++) {
      const side = i ? -1 : 1
      const p = spine.getPoint(0.21 + 0.16 * i)
      const end = p.clone().add(V(side * 3.67, 2.47, side * 1.84))
      wood(
        s,
        [p, p.clone().add(V(side * 2.2, 0.72, 0.5 * side)), end],
        0.126,
        0.077,
        '#573822',
        '#865738',
        6,
        8,
      )
      cone(
        s,
        end,
        V(0.48 * side, 0.95, i ? 0.47 : 0.83),
        1.62 + 0.14 * i,
        4.28,
        46,
        i * 1.56,
      )
    }
  }
  return s.finish(0.89)
}
export function grow(b, def) {
  switch (def.slug) {
    case 'noble':
      return fir(b)
    case 'blackpine':
      return pine(b)
    case 'cone':
      return cones(b, true)
    case 'cones':
      return cones(b, false)
    default:
      return cedar(b, def)
  }
}
