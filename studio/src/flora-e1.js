import {
  V,
  polar,
  Y,
  frame,
  stem,
  wood,
  stalk,
  sliver,
  oval,
  leaf,
  gradient,
  noise,
  TAU,
  gold,
  sin,
  cos,
  bell,
  abs,
  PI,
  curve,
  mix,
  sqrt,
  min,
  max,
} from './plant-kit.js'
import {
  face,
  sky,
  toward,
  offset,
  along,
  held,
  palmate,
} from './plant-axis.js'
import { fruit } from './plant-fruit.js'

// Long and short shoots bear asymmetrical bud scales along the outside of
// the curve. Nodes are sampled on the same spline as the cambium.
function buds(
  s,
  path,
  count,
  seed,
  w = 0.135,
  h = 0.258,
  bark = '#6d432a',
  tip = '#ae713c',
) {
  for (let i = 0; i < count; i++) {
    const t = (i + 0.68 + 0.087 * noise(i + seed)) / count
    const p = path.getPoint(t),
      axis = path.getTangent(t)
    const f = frame(p, axis, seed + i * gold)
    const d = f.ray(0, 0.56, 0.86).normalize()
    const size = (0.77 + 0.4 * noise(i * 11 + seed)) * (1 - 0.27 * t)
    const o = along(p, d, h * 0.68 * size)
    oval(
      s,
      o,
      d,
      w * size,
      h * size,
      bark,
      tip,
      3,
      7,
      5,
      0.78,
      seed + i,
      (a, v) => 1.27 - 0.58 * v,
    )
    sliver(
      s,
      along(p, f.x, w * 0.25),
      along(o, d, h * 1.16 * size),
      f.z,
      w * 0.86 * size,
      bark,
      tip,
      f.x.clone().multiplyScalar(w * 0.67 * size),
      3,
      5,
    )
  }
}

// Willow switches have genuine torsion and a taper, with separate leafless
// and leaf-bearing habits. Hairline branchlets continue the corkscrew.
function willow(b, bare) {
  const s = stem(
      b,
      16,
      bare ? 0.207 : 0.184,
      '#6d452d',
      bare ? '#96653b' : '#81834b',
      0.84,
    ),
    p = held(s)
  const bark = bare ? '#805333' : '#706139',
    tip = bare ? '#c58e45' : '#a9aa55'
  const trunk = wood(
    s,
    bare
      ? [
          s.y(16),
          p(0.63, 19.6, 0.1),
          p(-1.46, 23, -0.65),
          p(-1.21, 26.82, 0.3),
          p(1.88, 29.29, 0.86),
          p(2.95, 32.31, -0.13),
          p(0.33, 35.82, -1.89),
          p(-0.39, 38.9, -0.52),
          p(2.15, 41.1, 0.89),
          p(2.7, 43.9, -0.17),
          p(1.17, 46.2, -0.76),
          p(1.55, 49.65, -1.7),
          p(3.78, 52, -1.31),
        ]
      : [
          s.y(16),
          p(-0.36, 20.87, -0.42),
          p(0.53, 25.01, -1.27),
          p(-1.74, 28.27, -0.62),
          p(-1.11, 31.51, 0.47),
          p(1.21, 34.39, 1.1),
          p(1.74, 37.3, 0.23),
          p(-0.19, 40.9, -0.16),
          p(0.18, 43.27, -1),
          p(2.13, 46.61, -1.29),
          p(1.82, 48.33, -0.37),
        ],
    0.168,
    0.03,
    bark,
    tip,
    10,
    102,
  )
  const forks = bare
    ? [
        [0.105, -9.5, 36.1, 1.6, -0.9],
        [0.36, 9.61, 45.45, -0.92, 1.36],
        [0.47, -5.44, 46.8, -4.63, -1.63],
        [0.595, -4.95, 43.51, 3.21, 1.08],
        [0.7, 7.88, 49.1, 1.19, 0.78],
        [0.835, -1.47, 52.71, -0.31, -0.83],
      ]
    : [
        [0.153, -8.1, 32.81, 2.25, -1],
        [0.238, 7.66, 36.54, -3.62, 0.91],
        [0.377, -6.3, 40.26, -3, -1.38],
        [0.576, 6.99, 43.4, 3.28, 0.78],
        [0.695, -4.51, 47.7, 1.58, -0.89],
      ]
  const lines = [trunk]
  function curl(o, q, amp, k, n) {
    const d = toward(o, q),
      a = frame(o, d, k * 0.34)
    const pts = Array.from({ length: 15 }, (_, j) => {
      const t = j / 14
      return o
        .clone()
        .lerp(q, t)
        .addScaledVector(
          a.x,
          amp *
            (sin((3.87 * t - 0.31) * PI) + 0.84) *
            (0.4 + 0.6 * bell(t)) *
            bell(t) ** 0.43,
        )
        .addScaledVector(a.z, amp * sin(t * PI * 3.49) * bell(t) ** 0.63 * 0.82)
    })
    const l = wood(s, pts, n, 0.021, bark, tip, 7, 50, 3, k)
    buds(s, l, n > 0.06 ? 9 : 5, k + 1, n * 0.85 + 0.021, 0.195, bark, tip)
    return l
  }
  buds(s, trunk, 17, 9, 0.117, 0.253, bark, tip)
  for (const [i, [t, x, y, z, amp]] of forks.entries()) {
    const a = trunk.getPoint(t)
    const l = curl(a, p(x, y, z), amp, i, 0.102 - t * 0.057)
    lines.push(l)
    if (i < 4) {
      const h = l.getPoint(0.47 + 0.05 * i)
      curl(
        h,
        offset(h, (i % 2 ? 1 : -1) * 3.37, 4.69 - 0.29 * i, i % 2 ? -1.6 : 1.5),
        -0.49 * amp,
        5 + i,
        0.05,
      )
    }
  }
  if (!bare) {
    const groups = [
      [1, 0.54, -1],
      [2, 0.48, 1],
      [0, 0.37, 1],
      [3, 0.68, -1],
      [4, 0.63, 1],
      [5, 0.7, -1],
      [0, 0.79, 1],
      [0, 0.977, -1],
    ]
    for (const [i, [id, t, dir]] of groups.entries())
      if (s.visible(i)) {
        for (let j = 0; j < 3; j++) {
          const l = lines[id],
            v = min(0.999, t + 0.063 * j)
          const a = dir < 0 ? PI - 0.35 - (j - 1) * 0.85 : 0.32 + (j - 1) * 0.87
          const d = polar(a, 1, 0.41 * j - 0.32 + 0.18 * noise(i + 1))
          leaf(
            s,
            l.getPoint(v),
            d,
            6.39 + 1.06 * noise(51 * i + j) - 1.9 * (i === 7),
            0.43 + 0.18 * noise(i * 8 + j),
            '#3d532a',
            j === 1 ? '#b6b953' : '#829b4d',
            {
              handle: 0.34,
              petiole: 0.034,
              roll: face(d, sky) + (j - 1) * 0.57,
              curve: 0.113,
              fall: 0.28 + 0.16 * noise(i * 33 + j),
              twist: 1.37 * dir - 0.7 * j,
              sway: 0.073 * cos(i + j),
              teeth: 17,
              edge: 0.042,
              n: 8,
              m: 35,
              fold: 0.23,
            },
          )
        }
      }
  }
  return s.finish(0.87)
}

// Nandina keeps the branching of a compound leaf. Each removable part is
// one complete secondary rachis. The fruiting cutting carries a separate
// open panicle with shorter pedicels towards the tip.
function nandina(b, red) {
  const s = stem(b, 16, 0.193, '#5f4937', '#944c37', 0.79),
    p = held(s)
  const main = wood(
    s,
    red
      ? [
          s.y(16),
          p(-0.53, 22, 0.6),
          p(-0.76, 27, 0.91),
          p(0.45, 33, 0.31),
          p(0.31, 37.1, -0.79),
          p(1.47, 41.12, -0.1),
        ]
      : [
          s.y(16),
          p(0.51, 22, 0.13),
          p(-0.32, 27, -0.47),
          p(-1.14, 31, 0.61),
          p(-0.18, 37.85, 1.09),
        ],
    0.158,
    0.047,
    '#793f2d',
    '#b0633e',
    8,
    26,
  )
  if (red) {
    const points = []
    for (let j = 0; j < 12; j++) {
      const t = 0.434 + (0.561 * j) / 11,
        a = gold * j + 0.36,
        root = main.getPoint(t),
        r = 4.29 - 0.286 * j
      const tip = root
        .clone()
        .add(polar(a, r, j === 11 ? 0.36 : 1.81 + 0.89 * noise(7 * j)))
      const path = wood(
        s,
        [
          root,
          root
            .clone()
            .lerp(tip, 0.58)
            .add(V(0, 0.31, 0)),
          tip,
        ],
        0.061,
        0.021,
        '#853627',
        '#cc6035',
        6,
        7,
      )
      for (let i = 0; i < (j < 7 ? 5 : j === 11 ? 2 : 4); i++) {
        const u = i === 0 ? 0.99 : 0.32 + 0.15 * i,
          o = path.getPoint(u)
        const f = frame(o, path.getTangent(u), j * 0.8 + i * gold)
        for (let step = 0; step < 8; step++) {
          const d = f
            .ray(
              0.81 * step,
              i === 0 ? 0.21 : 0.97,
              i === 0 ? 1 : 0.38 + 0.16 * noise(i + 44 * j),
            )
            .normalize()
          const length = 0.73 + 0.23 * noise(i * 17 + j) + 0.068 * step
          const size = 0.36 + 0.081 * noise(j * 14 + i)
          const base = along(o, d, length),
            centre = along(base, d, size)
          if (points.some((q) => q.distanceTo(centre) < size + 0.473)) continue
          stalk(
            s,
            o,
            base,
            0.026,
            0.021,
            '#9b3d1b',
            '#d77730',
            V(0, -0.051, 0),
            4,
            3,
          )
          fruit(
            s,
            base,
            d,
            size,
            '#861913',
            noise(i + 8 * j) > 0.34 ? '#f74420' : '#f57428',
            { scar: 0.092, n: 12, m: 9, dimple: 0.024, phase: i + 9 * j },
          )
          points.push(centre)
          break
        }
      }
    }
  }
  const layers = red
    ? [
        [0.123, -6.93, 23.95, 2.7],
        [0.21, 6.71, 25.64, -1.12],
        [0.338, -6.32, 29.1, -3.03],
      ]
    : [
        [0.061, -7.5, 21.21, 2.1],
        [0.142, 7.11, 22.8, -2.59],
        [0.311, -7.32, 28.19, -3.46],
        [0.396, 5.34, 29.01, 3.82],
        [0.62, 5.8, 34.6, -1.83],
        [0.73, -5.8, 35.48, -0.73],
        [0.938, 0.8, 39.79, 1.12],
      ]
  for (const [i, [t, x, y, z]] of layers.entries())
    if (s.visible(i)) {
      const o = main.getPoint(t),
        q = p(x, y, z),
        dir = toward(o, q),
        wing = frame(o, dir, face(dir, sky) + 0.14 * sin(i))
      const mid = o
        .clone()
        .lerp(q, 0.51)
        .add(V(0, 0.34, 0.07))
      const rachis = wood(
        s,
        [o, mid, q],
        0.082,
        0.025,
        '#99472b',
        '#bb7a3f',
        6,
        9,
      )
      for (let j = 0; j < 3; j++) {
        const a = rachis.getPoint(j === 2 ? 1 : 0.41 + j * 0.27)
        const k = (j - 1) * 0.28
        const d = dir
          .clone()
          .addScaledVector(wing.x, j === 2 ? 0.047 : j === 0 ? 1.27 : -1.15)
          .addScaledVector(wing.z, k)
          .normalize()
        const end = along(a, d, j === 2 ? 1.03 : 1.39)
        const l = stalk(
          s,
          a,
          end,
          0.042,
          0.022,
          '#9f5825',
          '#a07336',
          V(0, 0.058, 0.01),
          5,
          4,
        )
        const sub = frame(end, d, face(d, sky) + 0.17 * cos(i + j))
        for (let n = 0; n < 3; n++) {
          const axis = d
            .clone()
            .addScaledVector(sub.x, (n - 1) * 0.89)
            .addScaledVector(sub.z, 0.22 * sin(i + n * 4))
          const tone = red || i >= 5
          const col = tone ? (i % 2 ? '#a3371e' : '#95351c') : '#365832'
          const high = tone
            ? n === 1
              ? '#e2873b'
              : '#be6727'
            : i % 2
              ? '#9caa43'
              : '#7d9945'
          leaf(
            s,
            l.getPoint(n === 1 ? 1 : n === 0 ? 0.31 : 0.51),
            axis,
            (3.04 + 0.57 * noise(n + j * 13 + i)) * (n === 1 ? 1 : 0.88),
            0.619 + 0.107 * noise(i + 8 * j + n),
            col,
            high,
            {
              roll: face(axis, sky) + 0.21 * sin(j + n),
              handle: 0.22,
              petiole: 0.029,
              n: 10,
              m: 19,
              curve: 0.087,
              fall: 0.129,
              fold: 0.21,
              twist: 0.33 * cos(i + j + n * 2),
              sway: 0.057 * sin(i + j),
              skew: -0.19,
            },
          )
        }
      }
    }
  return s.finish(0.745)
}

// Enkianthus leaves form small rosettes round the spur. The pendent bells
// carry darker longitudinal stripes and five tiny reflexed teeth at the rim.
function hangingBell(s, base, axis, r, k) {
  const f = frame(base, axis, k),
    h = r * 2.18
  oval(
    s,
    f.at(0, 0.034),
    axis,
    r * 0.42,
    r * 0.23,
    '#685036',
    '#76803c',
    5,
    8,
    4,
  )
  s.patch(
    30,
    14,
    (u, t) => {
      const a = -TAU * u,
        lobes = cos(5 * a)
      const width =
        r *
        (0.26 +
          0.71 * sin(PI * t) ** 0.74 +
          0.24 * t -
          0.035 * t ** 2 +
          0.31 * t ** 8) *
        (0.962 + 0.037 * lobes)
      const vein = (0.5 + 0.5 * cos(10 * a)) ** 7
      const shade = gradient(
        '#f9e7bd',
        '#be4759',
        0.093 +
          0.71 * t ** 4 +
          0.13 * (1 - t) ** 5 +
          vein * (0.11 + 0.3 * t) +
          0.09 * sin(k),
      )
      return [
        f.point(a, width, h * (t + 0.063 * lobes * t ** 9)),
        shade,
        0.79 - 0.28 * t,
      ]
    },
    1,
    true,
  )
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    sliver(
      s,
      f.at(),
      f.point(a, 0.16 * r, h * 0.84),
      f.ray(a + PI / 2),
      0.027,
      '#dcab56',
      '#dd8d3f',
      V(),
      4,
      2,
      0.56,
    )
    oval(
      s,
      f.point(a, 0.16 * r, h * 0.848),
      axis,
      0.035,
      0.092,
      '#9c3c2b',
      '#c07733',
      4,
      5,
      3,
    )
  }
  s.focus(f.at(0, h * 0.5), r * 1.08)
}
function enkianthus(b, flowering) {
  const s = stem(b, 17, 0.192, '#574233', '#826340', 0.82),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(17),
      p(0.19, 22, 0.23),
      p(-0.77, 28, -0.41),
      p(-0.62, 34, -0.69),
      p(0.87, 39, -0.87),
      p(1.4, flowering ? 44.51 : 47.59, -0.28),
    ],
    0.162,
    0.057,
    '#705338',
    '#a46b38',
    8,
    25,
  )
  const forks = flowering
    ? [
        [0.09, -6.81, 29, 2.24],
        [0.207, 6.86, 31.72, -2.34],
        [0.341, 0.62, 35.02, 4.62],
        [0.39, -5.92, 37.32, -2.03],
        [0.644, 6.6, 40.76, 1.8],
        [0.737, -4.28, 43.81, 1.47],
      ]
    : [
        [0.082, -7.62, 26.3, 1.18],
        [0.176, 6.5, 29, -2.64],
        [0.285, -2.5, 33, 4.8],
        [0.378, -7.4, 36.42, -2.92],
        [0.545, 6.84, 38.17, 1.47],
        [0.69, 6.11, 45.28, -2.35],
        [0.72, -4.35, 43.52, 0.31],
      ]
  const tips = []
  buds(s, main, 9, 7, 0.103, 0.199)
  for (const [i, [t, x, y, z]] of forks.entries()) {
    const root = main.getPoint(t),
      q = p(x, y, z)
    const sp = wood(
      s,
      [
        root,
        root
          .clone()
          .lerp(q, 0.47)
          .add(V(0.69 * Math.sign(x), -0.68, 0.21)),
        q,
      ],
      0.105 - 0.041 * t,
      0.039,
      '#6b4931',
      '#af7737',
      6,
      12,
      3,
      i + 1,
    )
    buds(s, sp, 4, i * 7, 0.071, 0.148)
    tips.push(sp)
  }
  tips.push(main)
  for (const [i, path] of tips.entries()) {
    const o = path.getPoint(1),
      d = path.getTangent(1)
    const f = frame(o, d, i * 1.89)
    if (flowering) {
      const count = i === 2 ? 4 : 5
      for (let j = 0; j < count; j++) {
        const seed = i * 7 + j,
          a = i * 1.57 + (j * TAU) / count
        const size = 0.435 + noise(seed + 48) * 0.132
        const e = o
          .clone()
          .add(
            polar(
              a,
              1.37 + 0.52 * noise(seed + 73),
              -1.32 - 0.98 * noise(seed + 63),
            ),
          )
        const hook = wood(
          s,
          [o, o.clone().add(polar(a, 1.01, -0.26)), e],
          0.041,
          0.022,
          '#a86d47',
          '#e19063',
          5,
          7,
        )
        const axis = hook.getTangent(1)
        hangingBell(s, e, axis, size, seed)
      }
    }
    oval(s, o, d, 0.127, 0.208, '#643823', '#a47735', 3, 8, 5)
    if (s.visible(i))
      for (let j = 0; j < 6; j++) {
        const a = (j * TAU) / 6 + 0.108 * sin(3 * i + j)
        const growth = f
          .ray(a, 1.02, 0.31 + noise(4 * i + j) * 0.76)
          .lerp(Y, 0.21)
          .normalize()
        const normal = face(growth, sky) + 0.53 * cos(j * 4 + i)
        const length =
          (flowering ? 2.63 : 3.21) * (0.84 + 0.31 * noise(i * 19 + j))
        leaf(
          s,
          along(o, d, -0.076 * (5 - j)),
          growth,
          length * (1 + 0.21 * noise(i + j)),
          length * 0.233,
          '#30562a',
          j % 2 ? '#92b34f' : '#aecc56',
          {
            roll: normal,
            curve: 0.073,
            fall: 0.134,
            shape: 0.623,
            skew: 0.31,
            teeth: 11,
            edge: 0.035,
            twist: 0.34 * sin(i + j * 5),
            n: 10,
            m: 25,
            handle: 0.42,
            petiole: 0.039,
          },
        )
      }
  }
  return s.finish()
}

// The forked veins of Ginkgo terminate at a wavy, notched fan edge.
// Both lobes share a petiole but can flex to different depths.
function ginkgoFan(s, o, d, l, turn, i) {
  const f = frame(o, d, turn)
  s.patch(
    74,
    18,
    (u, t) => {
      const k = 2 * u - 1,
        w = abs(k),
        a = k * (1.306 + 0.16 * sin(i))
      const notch =
        (0.196 + 0.12 * sin(i)) * Math.exp(-((k * 14) ** 2)) +
        0.084 * Math.exp(-(((k + 0.57) * 34) ** 2))
      const r =
        (0.003 + 0.997 * t) *
        (1.07 -
          0.14 * w -
          0.104 * w ** 6 -
          0.021 * sin(13 * k + i) -
          notch -
          0.011 * cos(k * 56 + i))
      const rib = 0.5 + 0.5 * cos(2 * PI * (36 * u + 0.09 * sin(8 * u) * t))
      const path = r * sin(a)
      const out = r * cos(a)
      const relief =
        0.13 * bell(r * 0.89) +
        r * w * 0.071 +
        0.19 * path * out +
        0.044 * sin(6 * k + i * 0.79) * r +
        0.127 * r * r * sin(4 * k - 0.67) +
        0.015 * r * rib
      const shade = gradient(
        i < 3 ? '#718128' : '#aa7221',
        i % 2 ? '#ffe94d' : '#ffc336',
        0.19 + 0.57 * t + 0.15 * rib + 0.18 * abs(k),
        0.93 + 0.11 * rib - 0.05 * cos(i + k * 5),
      )
      return [f.at(path * l, out * l, relief * l), shade, 0.74 - 0.23 * t]
    },
    2,
  )
}
function autumn(b, maple) {
  const s = stem(
      b,
      16,
      maple ? 0.171 : 0.215,
      maple ? '#543630' : '#594331',
      maple ? '#823d2e' : '#89673d',
      0.77,
    ),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(16),
      p(0.51, 21, 0.19),
      p(-0.57, 26, -0.21),
      p(-0.29, 31.35, 0.36),
      p(1.08, 35.53, -0.16),
      p(0.36, 39.31, -0.9),
    ],
    0.148,
    0.039,
    maple ? '#692b22' : '#624932',
    maple ? '#bd4a24' : '#b1834d',
    9,
    27,
  )
  buds(s, main, 11, 14, 0.117, 0.21)
  const sites = maple
    ? [
        [0.09, -5.9, 22.18, 1.3, -0.93, -0.07, 0.68],
        [0.19, 5.16, 22.85, -2.24, 0.81, 0.56, 0.11],
        [0.32, -6.01, 28.79, -2.67, -0.83, 0.45, -0.09],
        [0.45, 2.6, 29.78, 2.13, 0.34, 0.06, 0.92],
        [0.54, 6.98, 32.27, -2.15, 0.84, 0.51, -0.29],
        [0.603, -5.52, 34.01, 1.83, -1, 0.44, 0.09],
        [0.745, -2.05, 37.91, -1.38, -0.49, 0.96, -0.43],
        [0.82, 5.09, 37.64, 0.19, 0.74, 0.81, 0.01],
        [0.992, 0.62, 40.45, 0.68, 0.04, 0.88, 0.26],
      ]
    : [
        [0.099, -3.8, 21.23, 1.9, -0.99, 0.16, 0.5],
        [0.199, 3.5, 23.57, -2.7, 0.73, 0.61, -0.32],
        [0.38, -4.98, 28.13, -2.13, -0.54, 0.82, -0.03],
        [0.469, 2.8, 28.72, 1.37, 0.67, 0.28, 0.91],
        [0.56, -3.68, 32.06, 2.11, -0.65, 0.54, 0.61],
        [0.718, 5.05, 34.79, -1.24, 0.74, 0.57, -0.12],
        [0.74, -2.74, 37.2, -0.31, -0.75, 0.71, 0.07],
        [0.99, 0.57, 39.79, 0.45, 0.17, 0.92, 0.24],
      ]
  for (const [i, [t, x, y, z, dx, dy, dz]] of sites.entries()) {
    const a = main.getPoint(t),
      q = p(x, y, z)
    const twig = wood(
      s,
      [
        a,
        a
          .clone()
          .lerp(q, 0.62)
          .add(V(0.31 * Math.sign(x), -0.32, -0.19)),
        q,
      ],
      0.086 - 0.039 * t,
      0.036,
      maple ? '#703328' : '#614331',
      maple ? '#b53921' : '#987542',
      6,
      9,
    )
    buds(s, twig, 2, 7 + i, 0.09, 0.157)
    const d = V(dx, dy, dz).normalize()
    oval(s, q, d, 0.117, 0.221, '#713a28', '#bf6641', 3, 7, 5)
    if (!s.visible(i)) continue
    const len = maple ? 1.47 : 1.77
    const foot = along(q, d, len)
    stalk(
      s,
      q,
      foot,
      0.051,
      0.031,
      maple ? '#aa2919' : '#967128',
      maple ? '#ee6321' : '#cac234',
      V(0, -0.081, 0.04),
    )
    const turn = face(d, V(0.21 * sin(i), 0.54, 0.93)) + 0.31 * sin(i + 17)
    if (maple)
      palmate(
        s,
        foot,
        d,
        3.49 + 0.55 * noise(i + 53),
        [-2.37, -1.59, -0.95, -0.309, 0.309, 0.95, 1.59, 2.37],
        [0.46, 0.763, 0.937, 1.018, 0.909, 0.791, 0.453],
        [0.054, 0.312, 0.463, 0.51, 0.533, 0.436, 0.28, 0.051],
        i % 3 ? '#841b16' : '#a12e14',
        i % 4 ? '#ed5727' : '#f19726',
        {
          turn,
          n: 22,
          m: 16,
          tooth: 0.04,
          bulge: 0.762,
          fold: 0.064,
          fall: 0.155 + 0.106 * noise(i),
          skew: 0.21 * cos(i),
        },
      )
    else ginkgoFan(s, foot, d, 3.61 + 0.45 * noise(7 * i), turn, i)
  }
  return s.finish()
}

// Papery birch bark is laid out in sections along the rail. Each dark
// lenticel occupies a transverse slit; the twig tips retain their bronze
// juvenile colour. The silver cutting has pendulous branchlets and catkins.
function birch(b, white) {
  const base = white ? '#aaa89e' : '#603923',
    top = white ? '#dbd7c7' : '#8d5532'
  const s = stem(b, 15, white ? 0.313 : 0.244, base, top, 0.88),
    p = held(s)
  const stalkLine = curve(
    s.y(15),
    p(-0.38, 23.01, 0.34),
    p(0.37, 29.78, 0.4),
    p(0.16, 36, -0.46),
    p(-0.62, 42.17, -0.76),
    p(white ? -1.43 : -0.2, white ? 47.33 : 50.6, -0.24),
  )
  const n = 28,
    m = 196
  const frames = stalkLine.computeFrenetFrames(m, false),
    points = stalkLine.getPoints(m)
  s.patch(
    n,
    m,
    (u, t) => {
      const a = TAU * u,
        j = Math.round(m * t)
      const q = (j + 1) % 7 === 0,
        mottle = noise(4 * Math.floor(j / 14))
      const scar = q && cos(a - noise(j) * TAU) > 0.64 + 0.21 * noise(j + 2)
      const r =
        mix(white ? 0.278 : 0.217, 0.04, t) *
        (1 +
          0.035 * cos(4 * a + 6 * t) +
          0.047 * sin(55 * t) +
          0.16 * Number(scar))
      const pos = along(
        points[j],
        frames.normals[j],
        -r * cos(a),
      ).addScaledVector(frames.binormals[j], r * sin(a))
      const col = scar
        ? gradient('#483323', '#784134', noise(j + 2))
        : gradient(
            base,
            top,
            0.34 + 0.2 * sin(a * 3 + 3 * t) + 0.36 * mottle,
            0.93 + 0.086 * noise(j + 5),
          )
      return [
        pos,
        white && t > 0.45 ? gradient(col, '#975835', (t - 0.45) * 2) : col,
        0.974,
      ]
    },
    3,
    true,
  )
  const forks = white
    ? [
        [0.16, -6.43, 24.2, 2.7],
        [0.35, 7.9, 30.3, -0.96],
        [0.52, -7.4, 38.31, -0.67],
        [0.62, 4.8, 39.3, 2.7],
      ]
    : [
        [0.15, -5.8, 28.1, 1.15],
        [0.31, 5.07, 32.8, -1.91],
        [0.46, -4.55, 37.6, -2.86],
        [0.64, 4.44, 43.3, 1.35],
        [0.77, -4.37, 47.59, 0.18],
      ]
  buds(s, stalkLine, 17, 1, 0.149, 0.318)
  function catkin(o, i) {
    const dir = V(0.23 * cos(i), -1, 0.195 * sin(2 * i))
    const end = along(o, dir, 0.63)
    stalk(s, o, end, 0.048, 0.031, '#624022', '#89613b', V(0.057, 0, 0.02))
    const f = frame(end, dir, i)
    const h = 1.94 + 0.81 * noise(i)
    s.patch(
      14,
      32,
      (u, t) => {
        const a = -TAU * u,
          k = 0.5 + 0.5 * cos(17 * TAU * t + 3 * a),
          v = 0.5 + 0.5 * cos(7 * a)
        const r =
          0.21 * (0.12 + 0.88 * bell(t) ** 0.37) * (0.91 + 0.2 * k + 0.116 * v)
        const z = f.point(a, r, t * h).addScaledVector(f.x, 0.17 * bell(t))
        return [
          z,
          gradient('#744328', '#d5a853', 0.19 + 0.48 * k + 0.2 * v),
          0.941,
        ]
      },
      4,
      true,
    )
  }
  for (const [i, [t, x, y, z]] of forks.entries()) {
    const a = stalkLine.getPoint(t),
      q = p(x, y, z),
      dx = Math.sign(x)
    const side = wood(
      s,
      [
        a,
        a
          .clone()
          .lerp(q, 0.35)
          .add(V(-0.69 * dx, white ? 1.14 : -0.59, 0.18)),
        a
          .clone()
          .lerp(q, 0.68)
          .add(V(-0.41 * dx, white ? 1.5 : 0.13, -0.44)),
        q,
      ],
      white ? 0.121 : 0.106,
      0.037,
      white ? '#9b8973' : '#663724',
      '#a8753e',
      7,
      17,
      3,
      i,
    )
    buds(s, side, 7, i + 3, 0.099, 0.237)
    for (let j = 0; j < 2; j++) {
      const start = side.getPoint(0.38 + 0.28 * j)
      const end = offset(
        start,
        dx * (0.95 + j),
        white ? 2.25 + j * 0.61 : 4.62 - j * 0.41,
        j % 2 ? 1.75 : -1.56,
      )
      const twig = wood(
        s,
        [start, offset(start, 0.61 * dx, 1.41, j % 2 ? 1.17 : -0.9), end],
        0.072,
        0.021,
        '#64432e',
        '#a67a48',
        6,
        11,
        3,
        j,
      )
      buds(s, twig, 4, j + i * 5, 0.084, 0.268)
      if (white && j === 1) catkin(end, i + 4)
    }
    if (white) catkin(q, i)
    if (s.visible(i)) {
      const branch = white ? side.getPoint(0.5) : q
      for (let j = 0; j < (white ? 2 : 3); j++) {
        const dir = polar(
          (x < 0 ? PI : 0) + 0.77 * (j - 1),
          0.9,
          j * 0.57 - (white ? 0.81 : 0.17),
        )
        leaf(
          s,
          branch,
          dir,
          (white ? 2.41 : 3.08) + 0.49 * noise(8 * i + j),
          white ? 1 : 1.32,
          white ? '#86642e' : '#52642c',
          white ? '#d2ad46' : '#bba338',
          {
            handle: 0.67,
            roll: face(dir, sky) + 0.5 * cos(2 * i + j),
            curve: 0.074,
            fall: 0.14,
            skew: -0.49,
            shape: 0.71,
            teeth: 15,
            edge: 0.105,
            m: 39,
            n: 14,
            twist: 0.32 * cos(i + j),
          },
        )
      }
    }
  }
  return s.finish(0.865)
}

// Five free petals on a coloured hypanthium. Large plum blossoms have a
// distinct cup, a basin of pale pistils and a halo of individual anthers.
// Spiraea carries smaller five-petalled florets in a convex corymb.
function rosaceous(s, o, d, k, size, plum) {
  const f = frame(o, d, k * gold)
  oval(
    s,
    o,
    d,
    size * 0.32,
    size * 0.31,
    plum ? '#721a2b' : '#617832',
    plum ? '#cb4560' : '#b4bb6c',
    5,
    plum ? 10 : 6,
    plum ? 6 : 3,
  )
  for (let j = 0; j < 5; j++) {
    const a = (TAU * j) / 5 + 0.073 * sin(k + j * 3)
    const height = size * (0.54 + 0.12 * noise(7 * k + j))
    const open = 0.88 + 0.1 * noise(k * 2 + j)
    const petal = plum
      ? gradient('#b9163d', '#db2d59', noise(k * 3 + j))
      : '#eee7b7'
    if (plum)
      sliver(
        s,
        f.at(0, -0.11 * size),
        f.point(a + 0.54, 0.45 * size, size * 0.27),
        f.ray(a + PI / 2 + 0.54),
        0.19 * size,
        '#732637',
        '#bd4553',
        V(),
        5,
        4,
      )
    s.patch(
      plum ? 12 : 6,
      plum ? 13 : 5,
      (u, t) => {
        const x = 2 * u - 1,
          w = 0.657 * bell(t) ** 0.49 * (0.69 + 0.53 * t)
        const notch = 0.061 * max(0, 1 - abs(x) * 4) * t ** 8 * bell(t) ** 0.11
        const r = size * (0.047 + open * t - 0.018 * x * x - notch)
        const h =
          size * 0.157 +
          height * (t * 0.56 + t * t * 0.49 + 0.173 * bell(t)) +
          size *
            (w * (0.13 * x * x - 0.144 * x) + 0.029 * t * t * cos(x * 6 + a))
        const shade = gradient(
          petal,
          plum ? '#ffbdc0' : '#fffefa',
          0.24 +
            0.7 * t +
            0.069 * sin(x * 11) * bell(t) +
            0.13 * sin(k + j + 1),
          0.967 + 0.07 * abs(x),
        )
        return [f.point(a, r, h, x * size * w), shade, 0.76 - 0.25 * t]
      },
      1,
    )
  }
  oval(
    s,
    f.at(0, 0.253 * size),
    d,
    size * 0.209,
    size * 0.11,
    '#d29531',
    '#f9d95d',
    4,
    7,
    4,
  )
  const count = plum ? 21 : 5
  for (let j = 0; j < count; j++) {
    const a = gold * j + k,
      r = (plum ? 0.14 + 0.223 * sqrt(j / count) : 0.28) * size
    const h = size * (0.71 + 0.26 * noise(j + 37 * k))
    const end = f.point(a, r, h)
    sliver(
      s,
      f.point(a, r * 0.24, 0.22 * size),
      end,
      f.ray(a + PI / 2),
      0.016 * size,
      '#e19b44',
      '#fff4c0',
      f.ray(a, -r * 0.149),
      4,
      plum ? 3 : 1,
      0.8,
      plum ? 2 : 1,
    )
    oval(
      s,
      end,
      d,
      0.042 * size,
      0.064 * size,
      '#ca7021',
      '#ffda4d',
      4,
      plum ? 5 : 4,
      plum ? 3 : 2,
      0.74,
      a,
    )
  }
  if (plum) s.focus(f.at(0, size * 0.39), size * 0.975)
}

function plum(b) {
  const s = stem(b, 16, 0.291, '#47322e', '#533627', 0.79),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(16),
      p(-0.41, 20.2, 0.43),
      p(0.11, 23.21, 0.17),
      p(-1.58, 27.81, -0.67),
      p(-1.09, 32.32, -0.07),
      p(1.58, 35.96, -0.73),
      p(2.56, 41.05, -0.5),
      p(2.03, 46.4, 0.3),
    ],
    0.237,
    0.039,
    '#472e28',
    '#94644a',
    11,
    42,
  )
  const forks = [
    [0.075, -6.39, 30.12, 2.27],
    [0.19, 6.83, 29.81, -0.7],
    [0.4, -7.71, 39.89, -1.61],
    [0.54, -0.28, 40.37, 3.41],
    [0.69, 7.41, 43.52, -1.7],
  ]
  const shoots = [main],
    heads = []
  for (const [i, [t, x, y, z]] of forks.entries()) {
    const a = main.getPoint(t),
      q = p(x, y, z)
    const l = wood(
      s,
      [
        a,
        a
          .clone()
          .lerp(q, 0.38)
          .add(V(0.79 * Math.sign(x), -1.27, 0.38)),
        a
          .clone()
          .lerp(q, 0.77)
          .add(V(0.69 * Math.sign(x), -0.64, -0.27)),
        q,
      ],
      0.152 - t * 0.062,
      0.033,
      '#522e28',
      '#865335',
      8,
      21,
      3,
      i,
    )
    shoots.push(l)
    const root = l.getPoint(0.53),
      end = offset(root, i % 2 ? -0.86 : 0.93, 4.73, i % 2 ? 1.87 : -1.67)
    const spur = wood(
      s,
      [root, offset(root, 0.045, 2.58, i % 2 ? 0.89 : -1), end],
      0.08,
      0.026,
      '#5c3029',
      '#a26043',
      6,
      8,
    )
    buds(s, spur, 6, 66 + i, 0.094, 0.209, '#673126', '#dd4850')
  }
  for (const [i, path] of shoots.entries()) {
    buds(s, path, i ? 9 : 19, i, 0.136, 0.247, '#532b25', '#bf3b48')
    const sites = i ? [0.293, 0.617, 0.92] : [0.13, 0.351, 0.56, 0.834, 0.972]
    for (const [j, t] of sites.entries()) {
      const k = i * 11 + j,
        o = path.getPoint(t)
      oval(
        s,
        o,
        path.getTangent(t),
        i ? 0.134 : 0.194,
        i ? 0.223 : 0.318,
        '#3e2823',
        '#72422a',
        3,
        8,
        5,
      )
      const bud = (j === 2 && i % 2 !== 0) || t > 0.95 || noise(k + 18) < 0.209
      const r = bud ? 0.369 + 0.15 * noise(k) : 1.33 + 0.381 * noise(k)
      let axis, base
      for (let n = 0; n < 6; n++) {
        const a = 0.97 + 1.44 * sin(i * 7 + j * 13) + n * 2.397
        const d = polar(a, 1, 0.44 + 0.413 * sin(k + 41) + 0.15 * n).normalize()
        const q = along(o, d, 0.49 + 0.081 * n)
        const center = along(q, d, r * 0.39)
        if (heads.some(([p, z]) => p.distanceTo(center) < (z + r) * 1.016))
          continue
        heads.push([center, r])
        axis = d
        base = q
        break
      }
      if (!axis) continue
      stalk(s, o, base, 0.097, 0.068, '#553129', '#862d2b', V(0, -0.052, 0.01))
      if (bud) {
        const mid = along(base, axis, 0.86 * r)
        oval(s, base, axis, r * 0.76, r * 0.484, '#662c23', '#b1163d', 5, 9, 6)
        oval(
          s,
          mid,
          axis,
          r,
          r * 1.071,
          '#a61635',
          '#fa6981',
          1,
          16,
          10,
          1,
          k,
          (a, t) => 1 + 0.034 * cos(a * 5 - 2 * t),
        )
        s.focus(mid, r)
      } else rosaceous(s, base, axis, k, r, true)
    }
  }
  return s.finish()
}

function spirea(b, white) {
  const s = stem(b, 16, 0.158, '#5b462d', '#826136', 0.8),
    p = held(s)
  const main = wood(
    s,
    white
      ? [
          s.y(16),
          p(-0.61, 22),
          p(-1.43, 27, -0.32),
          p(-0.94, 33, -0.83),
          p(1.43, 38, 0.24),
          p(5.1, 42.49, 0.47),
        ]
      : [
          s.y(16),
          p(-0.73, 22, 0.15),
          p(-0.64, 29, -0.73),
          p(0.09, 36.83, -1.06),
          p(3.28, 43.22, -1.59),
          p(8.19, 48.09, -1.87),
        ],
    0.136,
    0.035,
    '#5e402a',
    '#b18249',
    8,
    38,
  )
  const sites = white
    ? [
        [0.105, -6.7, 25.71, 1.9],
        [0.183, 4.57, 28.51, -1.45],
        [0.318, -6.24, 32.6, -1.9],
        [0.46, 0.56, 34.38, 3.41],
        [0.599, -3.94, 38.85, 0.71],
        [0.735, 5.73, 37.92, -2.36],
      ]
    : [
        [0.057, -6.82, 25.06, 1.28],
        [0.13, 3.92, 27.56, -2.17],
        [0.285, -6.31, 33.22, -3.21],
        [0.416, 2.33, 36.15, 3.63],
        [0.513, -4.94, 38.27, 1.87],
        [0.618, 6.86, 40.89, -3.41],
        [0.742, 0.24, 46.18, 0.75],
      ]
  const lines = []
  for (const [i, [t, x, y, z]] of sites.entries()) {
    const a = main.getPoint(t),
      q = p(x, y, z)
    lines.push(
      wood(
        s,
        [
          a,
          a
            .clone()
            .lerp(q, 0.51)
            .add(V(-0.49 * Math.sign(x), 0.81, 0.23)),
          q,
        ],
        0.089,
        0.031,
        '#644832',
        '#96954d',
        6,
        15,
        3,
        i,
      ),
    )
  }
  lines.push(main)
  for (const [i, l] of lines.entries()) {
    const o = l.getPoint(1)
    if (white) {
      const axis = l
        .getTangent(1)
        .add(V(0, 0.27, 0.34))
        .normalize()
      const f = frame(o, axis, i * gold)
      for (let j = 0; j < 14; j++) {
        const k = i * 19 + j
        const a = gold * j
        const d = f.ray(a, sqrt(j / 13), 1.09 - j * 0.073).normalize()
        const end = along(o, d, 1.14 + noise(k + 13) * 0.108)
        stalk(
          s,
          o,
          end,
          0.027,
          0.017,
          '#738134',
          '#a4b95d',
          V(0, -0.091, 0.011),
          4,
          3,
        )
        rosaceous(s, end, d, k, 0.377 + noise(k + 1) * 0.093, false)
      }
      s.focus(along(o, axis, 0.627), 1.417)
    }
    if (s.visible(i)) {
      const count = white ? 6 : 12
      for (let j = 0; j < count; j++) {
        const t =
          (l === main ? 0.724 : 0.09) +
          (l === main ? 0.247 : 0.88) * (j / count)
        const d = frame(
          l.getPoint(t),
          l.getTangent(t),
          i * 0.48 +
            j * gold +
            (white
              ? [0, 0, 0, 0, 0.51, 0.22, -0.39]
              : [0, 0.67, 0, 0, 0, 0, 0, 0.57])[i],
        )
          .ray(0, 1, white ? 0.41 : 0.87)
          .normalize()
        const scale = 0.84 + 0.26 * noise(i * 13 + j)
        leaf(
          s,
          l.getPoint(t),
          d,
          scale * (white ? 2.53 : 3.27),
          scale * (white ? 0.631 : 0.34),
          '#305428',
          white ? '#87a13f' : '#9bbe5b',
          {
            roll: face(d, sky) + 0.34 * sin(i + j),
            shape: 0.806,
            skew: white ? 0.11 : -0.07,
            teeth: 8,
            edge: 0.069,
            curve: 0.107,
            fall: white ? 0.21 : 0.26,
            twist: 0.51 * sin(7 * i + j),
            n: 8,
            m: 18,
            handle: 0.26,
            petiole: 0.035,
          },
        )
      }
    }
  }
  return s.finish()
}

export function grow(b, def) {
  switch (def.slug) {
    case 'corkscrew':
      return willow(b, true)
    case 'willow':
      return willow(b, false)
    case 'nandina':
      return nandina(b, false)
    case 'berries':
      return nandina(b, true)
    case 'enkianthus':
      return enkianthus(b, false)
    case 'bells':
      return enkianthus(b, true)
    case 'maple':
      return autumn(b, true)
    case 'birch':
      return birch(b, false)
    case 'silverBirch':
      return birch(b, true)
    case 'plum':
      return plum(b)
    case 'ginkgo':
      return autumn(b, false)
    case 'spirea':
      return spirea(b, true)
    case 'snowLeaf':
      return spirea(b, false)
    default:
      throw Error('Unknown woody cutting ' + def.code)
  }
}
