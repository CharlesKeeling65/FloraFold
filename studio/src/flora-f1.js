import {
  V,
  frame,
  stem,
  wood,
  stalk,
  oval,
  sliver,
  leaf,
  blade,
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
  mix,
  sqrt,
  max,
  exp,
} from './plant-kit.js'
import { face, sky, along, held, toward } from './plant-axis.js'
import { tepal, filament, bud } from './plant-blooms.js'

// Euphorbia: a loose whorl of cyathia with one curved nectar gland each,
// surrounded by three levels of pointed, red, leaf-veined bracts.
function poinsettia(b) {
  const s = stem(b, 15, 0.236, '#5b6a2b', '#80422e', 0.86),
    p = held(s)
  const o = p(0.39, 37.78, 1.57)
  const main = wood(
    s,
    [s.y(15), p(-0.56, 21, 0.46), p(0.38, 28, -0.52), p(0.87, 34.76, -0.03), o],
    0.207,
    0.134,
    '#585c2a',
    '#b5322e',
    9,
    24,
  )
  const d = V(-0.14, 0.749, 0.673).normalize(),
    f = frame(o, d, 0.315)
  const tiers = [
    [7, 8.134, 2.11, -1.32, -2.019],
    [6, 6.12, 1.726, -0.36, -0.138],
    [5, 4.187, 1.21, 0.141, 1.028],
  ]
  for (const [level, [n, len, rise, baseY, bend]] of tiers.entries()) {
    for (let j = 0; j < n; j++) {
      const a = ((j + 0.398 * level) * TAU) / n + 0.063 * sin(1.96 * j + 0.36)
      const key = level * 16 + j,
        amp = 0.864 + 0.245 * noise(key + 47)
      const base = main.getPoint(0.959 + 0.019 * level)
      const q = f.point(
        a,
        0.55 + 0.423 * noise(key + 13) - 0.181 * level,
        baseY - 0.123,
      )
      stalk(
        s,
        base,
        q,
        0.082,
        0.053,
        '#78231f',
        '#cb1a25',
        V(0, -0.107, 0.028),
        6,
        4,
      )
      const dir = f.ray(a, 1, (bend + 0.232 * sin(key * 3)) / len)
      blade(
        s,
        q,
        dir,
        len * amp,
        rise * (0.89 + 0.211 * noise(key)),
        null,
        null,
        {
          roll: face(dir, d) + 0.17 * sin(key + 9) - 0.095,
          curve: 0.092 + 0.048 * noise(j + 4),
          fall: 0.213 - 0.087 * level + 0.047 * cos(key * 9),
          twist: 0.218 * cos(j + level) - 0.186,
          sway: 0.026 * cos(key),
          fold: 0.224,
          n: 22,
          m: 37,
          kind: 1,
          veins: 7,
          outline: (t) =>
            bell(t) ** 0.69 *
            (1.311 - 0.781 * t) *
            (0.984 + 0.091 * sin(6.81 * PI * t + key * 0.078) * bell(t)),
          texture: (x, t, y, rib) => {
            const vein = (1 - y) ** 22 + 0.33 * rib
            const shade = gradient(
              level ? '#ab091b' : '#7a101d',
              level ? '#fa2335' : '#e0232c',
              0.29 +
                0.322 * t +
                0.186 * y +
                0.124 * sin(j * 8) +
                0.097 * sin(7 * t + x * 5),
              0.994 + 0.091 * rib,
            )
            return gradient(shade, '#ff8a66', 0.141 * vein + 0.05 * y ** 6)
          },
        },
      )
    }
  }
  for (let j = 0; j < 12; j++) {
    const a = j * gold,
      r = 0.196 * sqrt(j + 0.33),
      q = f.point(a, r, 0.302 + 0.58 * (1 - r) + 0.086 * noise(15 + j))
    const axis = f.ray(a, r * 0.414, 1).normalize()
    stalk(s, o, q, 0.069, 0.053, '#971b23', '#8b942d', V(0, -0.023, 0), 5, 4)
    const cup = oval(
      s,
      q,
      axis,
      0.194,
      0.236,
      '#5f6415',
      '#b3bd33',
      4,
      12,
      8,
      0.926,
      a,
    )
    oval(
      s,
      cup.at(0.126, 0.148, 0.036),
      cup.y,
      0.096,
      0.081,
      '#df700d',
      '#ffc824',
      4,
      9,
      6,
      0.67,
      j,
    )
    for (let k = 0; k < 4; k++) {
      const v = (k * TAU) / 4
      sliver(
        s,
        cup.point(v, 0.09, 0.14),
        cup.point(v, 0.114, 0.306),
        cup.ray(v + PI / 2),
        0.06,
        '#831522',
        '#cb2311',
        V(),
        5,
        3,
      )
      const tip = cup.point(v, 0.102, 0.33 + 0.079 * noise(9 * j + k))
      oval(s, tip, axis, 0.028, 0.073, '#e0990a', '#ffe054', 4, 6, 4)
    }
  }
  for (let i = 0; i < 7; i++)
    if (s.visible(i)) {
      const t = 0.078 + i * 0.084,
        a = i * gold + 0.37 + (i === 6 ? 0.67 : 0)
      const dir = polar(a, 1, 0.47 + 0.14 * sin(i * 7) - (i === 6 ? 0.395 : 0))
      leaf(
        s,
        main.getPoint(t),
        dir,
        6.73 + 0.92 * noise(4 * i + 85),
        2.057 + 0.41 * noise(i),
        '#153920',
        i > 4 ? '#7e732d' : '#50813b',
        {
          roll: face(dir, sky) + 0.37 * sin(5 * i),
          curve: 0.12,
          fall: 0.231,
          handle: 1.73,
          petiole: 0.077,
          woodColor: '#8f3c28',
          twist: 0.37 * sin(7 * i),
          sway: 0.056 * sin(i + 4),
          n: 19,
          m: 35,
          skew: -0.22,
          fold: 0.26,
          outline: (t) =>
            bell(t) ** 0.615 *
            (1.14 - 0.57 * t) *
            (0.92 + 0.104 * cos(7 * PI * t) * bell(t)),
        },
      )
    }
  s.focus(f.at(0, 0.433), 6.97)
  return s.finish(0.797)
}

function leathery(s, path, n, last, king) {
  for (let i = 0; i < n; i++)
    if (s.visible(i)) {
      const t = 0.071 + ((last - 0.071) * i) / (n - 1),
        u = i * gold + (king ? 0.61 : 1.304)
      const d = polar(u, 1, 0.63 + 0.17 * cos(i + 17) + 0.477 * t)
      const length = king ? 7.31 - 0.92 * t : 5.86 - 0.576 * t
      leaf(
        s,
        path.getPoint(t),
        d,
        length * (0.91 + 0.144 * noise(i + 42)),
        king ? 1.923 : 1.667,
        king ? '#32453b' : '#273f26',
        king ? '#79905b' : '#729048',
        {
          roll: face(d, sky) + 0.398 * sin(8 * i),
          handle: king ? 0.633 : 0.408,
          petiole: king ? 0.086 : 0.073,
          skew: king ? 0.316 : 0.355,
          shape: king ? 0.55 : 0.592,
          curve: 0.088,
          fall: 0.103 + 0.068 * noise(i + 91),
          twist: 0.367 * cos(i * 4),
          sway: 0.049 * sin(i * 9),
          fold: 0.235,
          veins: 8,
          n: 17,
          m: 31,
          texture: (x, t, y, lateral) => {
            const green = gradient(
              king ? '#31473a' : '#314429',
              king ? '#81956c' : '#879f4d',
              0.135 +
                0.399 * t +
                0.16 * y +
                0.094 * lateral +
                0.133 * (1 - y) ** 13,
            )
            return gradient(
              green,
              king ? '#b9805b' : '#ab9c54',
              0.494 * y ** 22 + 0.176 * (1 - y) ** 11 + 0.078 * t ** 3,
            )
          },
        },
      )
    }
}

// The broad showy scales are involucral bracts, in five ranks. Within
// them the inflorescence is a cushion of hundreds of upright florets.
function king(b) {
  const s = stem(b, 16, 0.308, '#675235', '#85693d', 0.899),
    p = held(s)
  const o = p(0.07, 37.08, 0.96),
    d = V(-0.104, 0.857, 0.544).normalize(),
    f = frame(o, d, 0.037)
  const path = wood(
    s,
    [
      s.y(16),
      p(-0.412, 23, 0.32),
      p(0.387, 29, -0.58),
      p(0.61, 34.51, -0.03),
      o,
    ],
    0.286,
    0.356,
    '#59452e',
    '#806338',
    11,
    27,
  )
  oval(s, f.at(0, 0.64), d, 2.32, 1.306, '#486035', '#aa8451', 5, 32, 13)
  const tiers = [
    [12, 0.927, 0.041, 3.85, 1.81, 1.184],
    [14, 1.66, 0.336, 5.73, 2.585, 1.206],
    [17, 1.467, 0.774, 6.31, 4.201, 1.228],
    [19, 1.318, 0.961, 5.84, 5.851, 1.072],
    [21, 1.273, 0.976, 4.833, 6.608, 0.869],
  ]
  for (const [j, [count, r0, h0, r1, h1, w]] of tiers.entries()) {
    for (let k = 0; k < count; k++) {
      const a = (TAU * k) / count + j * 0.67 + 0.027 * sin(k * 6 + j * 4)
      const seed = k + 34 * j,
        scale = 0.948 + 0.095 * noise(seed + 21)
      const tip = gradient(
        j < 2 ? '#884331' : '#9c3459',
        j < 2 ? '#d69b77' : '#ff89a5',
        noise(seed + 2),
      )
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => {
          const width = 0.017 + w * scale * v ** 0.822 * (1.224 - 0.631 * t)
          return [
            r0 +
              (r1 * scale - r0) * (1 - (1 - t) ** 1.51) +
              0.399 * v +
              0.17 * t ** 7,
            mix(h0, h1 * scale, t) - 0.59 * v + 0.23 * t ** 8,
            width,
            -width * 0.108,
          ]
        },
        null,
        null,
        {
          n: 12,
          m: 18,
          kind: j ? 1 : 5,
          bank: 0.102,
          cup: 0.27,
          ripple: 0.042,
          turn: 0.132,
          paint: (x, t, y, vein) => {
            const lower = gradient(
              j < 2 ? '#55603a' : '#c5a87d',
              j < 2 ? '#a08a4f' : '#fff1c9',
              0.134 + 0.71 * t + 0.19 * vein + 0.13 * y,
            )
            const flesh = gradient(
              lower,
              tip,
              clamp(
                (t - (0.257 + j * 0.056)) * 1.79 + 0.193 * y + 0.052 * vein,
              ),
            )
            return gradient(
              flesh,
              '#fff4e1',
              0.359 * y ** 9 +
                0.108 * t ** 9 +
                0.073 * vein +
                0.055 * sin(22 * x + 1.9 * t + seed) * t,
            )
          },
        },
      )
      if (j >= 2) {
        for (let i = 0; i < 5; i++) {
          const u = 0.81 + 0.036 * i,
            side = i % 2 ? 1 : -1
          const r =
            r0 +
            (r1 * scale - r0) * (1 - (1 - u) ** 1.51) +
            0.399 * bell(u) +
            0.17 * u ** 7
          const h = mix(h0, h1 * scale, u) - 0.59 * bell(u) + 0.23 * u ** 8
          const width = w * scale * bell(u) ** 0.822 * (1.224 - 0.631 * u)
          const e = f.point(
            a + 0.132 * u,
            r - width * side * 0.108,
            h + width * (0.27 + 0.102 * side),
            width * side * 0.952,
          )
          sliver(
            s,
            e,
            along(e, d, 0.159 + 0.087 * noise(i + seed)),
            f.ray(a + PI / 2),
            0.016,
            '#f3d4d2',
            '#fff6df',
            V(),
            1,
            2,
          )
        }
      }
    }
  }
  oval(s, f.at(0, 2.991), d, 3.618, 1.899, '#bb8879', '#f6e5b4', 4, 44, 18)
  for (let k = 0; k < 337; k++) {
    const u = sqrt((k + 0.46) / 337),
      a = k * gold
    const q = f.point(a, 3.318 * u, 3.011 + 1.561 * sqrt(1 - u * u))
    const r = 3.745 * u + 0.095 * sin(k * 13)
    const h = 5.279 - 0.768 * u * u + 0.332 * noise(k * 7 + 4) + 0.313 * (1 - u)
    const end = f.point(a + 0.018, r, h)
    const side = f.ray(a + PI / 2)
    const warm = gradient(
      '#a76060',
      '#ffdea1',
      0.89 - u * 0.87 + 0.238 * noise(k + 187),
    )
    // Fine styles continue from the floret tips. Older outer flowers
    // lean out and have pinker tips, with shorter down in the centre.
    const style = end
      .clone()
      .addScaledVector(d, 0.206 + 0.244 * noise(41 + k))
      .addScaledVector(side, 0.081 * sin(16 * k))
      .addScaledVector(f.ray(a), u * 0.122)
    sliver(
      s,
      end,
      style,
      side,
      0.035,
      warm,
      gradient('#b96264', '#fff3c7', 1 - u ** 2 + 0.082 * sin(k)),
      f.ray(a, 0.042 * u),
      1,
      3,
      0.46,
    )
    if (k % 2 === 0)
      sliver(
        s,
        end,
        along(style, side, -0.067),
        f.ray(a),
        0.022,
        '#a97258',
        '#f9eac4',
        V(),
        1,
        2,
        0.27,
      )
    sliver(
      s,
      q,
      end,
      side,
      0.128,
      warm,
      '#fff5cc',
      f.ray(a, -0.166 * u),
      1,
      4,
      0.39,
    )
    sliver(
      s,
      q,
      f.point(a - 0.017, r + 0.077, h - 0.113),
      f.ray(a),
      0.094,
      '#c89677',
      '#fae1ad',
      V(),
      4,
      3,
      0.232,
    )
    oval(
      s,
      end,
      d,
      0.048 + 0.016 * noise(k + 3),
      0.098 + 0.113 * noise(k),
      u > 0.76 ? '#a6564d' : '#ddb77f',
      '#fef1d4',
      4,
      5,
      3,
      0.81,
      a,
    )
  }
  leathery(s, path, 9, 0.566, true)
  s.focus(f.at(0, 3.47), 6.392)
  return s.finish(0.806)
}

// Gloriosa presentation: the stalk enters from above. Stamens spread
// below the ovary while the six very wavy tepals fold sharply upwards.
function flame(s, o, d, k, scale) {
  const f = frame(o, d, k)
  oval(s, o, d, 0.267 * scale, 0.436 * scale, '#74902a', '#e6ae1a', 4, 11, 8)
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6 + 0.158
    const height = scale * (4.94 + 0.733 * sin(j * 3 + 4 * k))
    const width = scale * (0.847 + 0.173 * noise(k * 13 + j))
    const r = scale * (2.353 + 0.634 * noise(j + 49 * k))
    const phase = j * 0.722 + k * 0.47
    s.patch(
      22,
      47,
      (u, t) => {
        const x = u * 2 - 1,
          y = abs(x),
          w = width * (0.014 + bell(t) ** 0.65 * (1.19 - 0.31 * t))
        const waves = sin(
          (5.191 * t + 0.18 * x + 0.06 * sin(9 * t)) * TAU + phase,
        )
        const edge = y ** 2.24 * waves
        const away =
          0.163 +
          r * (1 - exp(-6 * t)) * (1 - 0.46 * t ** 1.56) +
          0.23 * scale * bell(t) * sin(t * 9 + phase)
        const lift =
          height * (0.079 + 1.19 * t * t - 0.28 * t ** 5) -
          scale * 0.4 * bell(t)
        const curl = a + 0.19 * bell(t) * sin(j + 0.51) + 0.14 * t
        const pt = f.point(
          curl,
          away + w * (0.26 * x * x + 0.24 * edge + 0.146 * x),
          lift + 0.24 * w * edge,
          w * x * (1 + 0.076 * edge),
        )
        const amber = gradient(
          '#c8a22a',
          '#fae54f',
          0.27 + 0.74 * t + 0.246 * y,
        )
        const red = gradient(
          '#a40922',
          '#fc2b18',
          0.38 + 0.32 * y + 0.232 * t + 0.081 * waves,
        )
        const rim = clamp(0.991 - 0.426 * t - 2.77 * (1 - y))
        const col = gradient(
          amber,
          red,
          clamp(5.61 * (t - 0.13) - 0.209 * waves - 0.133 * y),
        )
        return [
          pt,
          gradient(col, '#ffbf19', rim ** 1.81),
          0.769 - 0.24 * y - 0.049 * t,
        ]
      },
      1,
    )
    const end = f.point(a, 3.99 * scale, -0.54 * scale + 0.28 * cos(a * 4))
    filament(
      s,
      f.at(0, -0.089),
      f.point(a, 2.04 * scale, -0.856 * scale),
      end,
      0.056 * scale,
      0.112 * scale,
      {
        axis: f.ray(a + PI / 2, 1, 0.146),
        shape: 4.17,
        base: '#ad9627',
        tip: '#f1c248',
        anther: '#713c18',
        pollen: '#e69819',
        n: 7,
        m: 10,
        size: 10,
        phase: j,
      },
    )
  }
  const end = f.point(0.83, 3.38 * scale, -1.21 * scale)
  wood(
    s,
    [
      o,
      f.at(0, -0.84 * scale),
      f.point(0.83, 1.46 * scale, -1.46 * scale),
      end,
    ],
    0.089 * scale,
    0.046 * scale,
    '#869533',
    '#eac534',
    7,
    15,
    4,
  )
  for (let j = 0; j < 3; j++)
    sliver(
      s,
      end,
      f.point(0.83, 3.72 * scale, -1.41 * scale + 0.195 * j),
      f.ray(0.83 + PI / 2),
      0.063,
      '#dcb423',
      '#fbdd6b',
      V(),
      4,
      3,
      0.811,
    )
  s.focus(f.at(0, 1.65 * scale), 3.631 * scale)
}
function gloriosa(b) {
  const s = stem(b, 16, 0.161, '#4c6327', '#7f8f33', 0.83),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(16),
      p(0.48, 20.91, 0.3),
      p(-0.38, 25.72, 0.17),
      p(-1.21, 30.6, -0.81),
      p(0.41, 36.27, -1.61),
      p(0.86, 40.34, -1.13),
    ],
    0.138,
    0.067,
    '#475b21',
    '#779338',
    8,
    25,
  )
  const sites = [
    [
      0.472,
      [-3.36, 33.73, 1.071],
      [-5.48, 32.22, 2.307],
      [-0.231, 1, -0.091],
      0.21,
      0.86,
    ],
    [
      0.718,
      [3.91, 39.37, 0.791],
      [5.24, 37.94, 1.35],
      [0.19, 1, -0.096],
      0.853,
      1,
    ],
  ]
  for (const [t, v, w, dir, phase, scale] of sites) {
    const o = main.getPoint(t),
      q = p(...w),
      up = V(...dir).normalize()
    wood(
      s,
      [o, p(...v), along(q, up, 0.76), q],
      0.101,
      0.068,
      '#536627',
      '#859b35',
      7,
      19,
    )
    flame(s, q, up, phase, scale)
  }
  const budBase = p(-0.94, 42.933, -2.14),
    axis = V(-0.324, 0.812, 0.3).normalize()
  wood(
    s,
    [main.getPoint(1), p(0.29, 42.145, -1.7), budBase],
    0.073,
    0.048,
    '#5a6823',
    '#a29d32',
    7,
    8,
  )
  bud(s, budBase, axis, 0.589, 2.356, '#a6a129', '#dc431c', 0.762, {
    green: '#7e9937',
    count: 6,
    n: 24,
  })
  const blades = [
    [0.083, 2.983, 0.518],
    [0.177, 0.48, 0.45],
    [0.308, -1.61, 0.41],
    [0.362, 2.39, 0.717],
    [0.477, 0.37, 0.477],
    [0.752, 3.91, 0.892],
  ]
  for (const [i, [t, a, h]] of blades.entries())
    if (s.visible(i)) {
      const o = main.getPoint(t),
        d = polar(a, 1, h).normalize()
      const length = 6.16 + 0.77 * noise(i + 22)
      const tip = blade(s, o, d, length, 1.082, '#224922', '#83a43c', {
        roll: face(d, sky) + 0.28 * sin(i + 13),
        curve: 0.146,
        fall: 0.078,
        twist: 0.47 * sin(i),
        skew: -0.121,
        shape: 0.849,
        n: 16,
        m: 31,
      })
      const f = frame(tip, d, face(d, sky))
      const line = Array.from({ length: 18 }, (_, j) => {
        const z = j / 17,
          a = z * 1.43 * PI
        return f.at(
          0.19 * sin(3 * z),
          0.61 * sin(a) + 0.289 * z,
          0.61 * (1 - cos(a)),
        )
      })
      wood(s, line, 0.048, 0.019, '#789138', '#99bb47', 5, 18, 2)
    }
  return s.finish(0.798)
}

// A hemispherical Agapanthus umbel, each pedicel ending in either a flared
// six-lobed trumpet or a ribbed bud. Higher flowers face the sky.
function agapanthus(b) {
  const s = stem(b, 17, 0.246, '#536532', '#647c39', 0.972),
    p = held(s)
  const o = p(-0.56, 39.81, 0.57),
    d = V(-0.07, 0.92, 0.362).normalize(),
    f = frame(o, d, 0.23)
  wood(
    s,
    [s.y(17), p(0.47, 25.73, 0.43), p(0.339, 33.46, 0.17), o],
    0.241,
    0.217,
    '#556533',
    '#8d9e4b',
    11,
    31,
  )
  oval(s, o, d, 0.562, 0.483, '#4f5e24', '#88913f', 5, 12, 8)
  for (let j = 0; j < 3; j++)
    tepal(
      s,
      f,
      1.63 + j * 2.34,
      (t, x, y, v) => [
        0.19 + 1.459 * t,
        -0.123 - 2.1 * t + 0.38 * v,
        0.819 * v ** 0.69 + 0.03,
      ],
      '#616b31',
      '#bdac6d',
      { n: 10, m: 11, kind: 5, cup: 0.39, ripple: 0.133 },
    )
  for (let i = 0; i < 35; i++) {
    const z = (i + 0.5) / 35,
      k = 0.988 - 1.23 * z,
      a = i * gold
    const dir = f.ray(a, sqrt(max(0, 1 - k * k)), k).normalize()
    const elongate = i < 3 || i === 7 || i === 14 || i === 18 || i === 23
    const len = 3.641 + 0.964 * noise(i + 54)
    const q = along(o, dir, len)
    const hook = q
      .clone()
      .lerp(o, 0.58)
      .addScaledVector(d, 0.248 + 0.314 * z)
      .addScaledVector(f.ray(a + PI / 2), 0.21 * sin(i))
    const g = wood(s, [o, hook, q], 0.067, 0.051, '#697036', '#7f8b49', 5, 8)
    const axis = g.getTangent(1)
    if (elongate) {
      bud(s, q, axis, 0.374, 1.966, '#6266ad', '#aeb3f3', a, {
        count: 6,
        over: 0.196,
        green: '#59703a',
        n: 13,
        m: 9,
      })
      continue
    }
    const f2 = frame(q, axis, a * 0.435)
    const size = 0.912 + 0.146 * noise(i * 2 + 34)
    const c = gradient('#6064ad', '#8792e9', noise(i + 11))
    oval(s, q, axis, 0.213, 0.278, '#52602b', '#937fa8', 5, 8, 4)
    // The perianth tube has a continuous throat. Petal margins separate
    // only at the flare, so neighbouring tepals don't cross at the neck.
    s.patch(
      48,
      6,
      (u, t) => {
        const angle = -TAU * u
        const v = 0.5 + 0.5 * cos(angle * 6)
        return [
          f2.point(angle, size * (0.132 + 0.126 * t ** 2), size * 1.01 * t),
          gradient(c, '#b4b7f5', 0.122 + 0.235 * t + 0.135 * v),
          0.722 - 0.094 * t,
        ]
      },
      1,
      true,
    )
    for (let j = 0; j < 6; j++) {
      const theta = (j * TAU) / 6
      s.patch(
        8,
        11,
        (u, t) => {
          const x = u * 2 - 1,
            y = abs(x)
          const ang =
            theta + x * (PI / 6) * (1 - 0.105 * t - 0.828 * t ** 4) + 0.129 * t
          const h =
            size *
            (1.01 + 1.29 * t - 0.219 * t ** 6 + 0.154 * t * y * y * bell(t))
          const r =
            size *
            (0.258 +
              0.831 * t ** 1.8 +
              0.029 * t * sin(6 * t + j) +
              0.028 * (j % 2) * t)
          const colour = gradient(
            c,
            '#c5ceff',
            0.19 + 0.51 * t + 0.197 * y - 0.231 * (1 - y) ** 4,
          )
          return [f2.point(ang, r, h), colour, 0.673 - 0.226 * t]
        },
        1,
      )
      const end = f2.point(
        theta,
        0.416 * size,
        size * (1.911 + 0.33 * noise(i + j)),
      )
      sliver(
        s,
        f2.at(0, 0.149),
        end,
        f2.ray(theta + PI / 2),
        0.026,
        '#9180ac',
        '#f2e2cb',
        f2.ray(theta, -0.149),
        4,
        4,
        0.68,
      )
      oval(s, end, axis, 0.044, 0.108, '#605441', '#ad8954', 4, 5, 3, 0.91, a)
    }
    s.focus(f2.at(0, 1.47 * size), size * 1.16)
  }
  return s.finish(0.796)
}

// Pincushion protea. A rigid scale at the base of each floral tube curls
// out of the way as its long style unfurls to expose the pollen presenter.
function pincushion(b) {
  const s = stem(b, 16, 0.228, '#615437', '#755128', 0.86),
    p = held(s)
  const o = p(-0.57, 35.36, 1.12),
    axis = V(-0.234, 0.936, 0.44).normalize(),
    f = frame(o, axis, 0.17)
  const line = wood(
    s,
    [s.y(16), p(0.63, 23, 0.29), p(0.39, 29, 0.23), p(0.039, 33.61, 0.42), o],
    0.198,
    0.226,
    '#554422',
    '#815436',
    9,
    28,
  )
  oval(s, o, axis, 2.019, 1.492, '#675425', '#cf5e18', 5, 26, 12)
  for (let j = 0; j < 19; j++) {
    tepal(
      s,
      f,
      (j * TAU) / 19,
      (t, x, y, v) => [
        0.376 + 2.107 * t,
        -0.862 + 1.333 * t - 0.413 * v,
        0.021 + 0.517 * v ** 0.72,
      ],
      '#4a5424',
      '#c98722',
      {
        n: 7,
        m: 9,
        kind: 5,
        ripple: 0.061,
        cup: 0.28,
        bank: 0.179,
        turn: 0.09,
      },
    )
  }
  for (let i = 0; i < 194; i++) {
    const z = (i + 0.5) / 194,
      a = i * gold,
      phi = 0.998 - 1.255 * z
    const r = sqrt(max(0, 1 - phi * phi)),
      k = 1 + 0.057 * sin(i * 6.38)
    const q = f.point(a, 1.681 * r, 1.214 * phi)
    const axis = f.ray(a, r, phi).normalize()
    const mid = along(q, axis, 1.031)
    const end = f.point(
      a + 0.129,
      5.039 * r * k,
      4.372 * phi + 0.621 + noise(i) * 0.346,
    )
    const amber = gradient('#e7410a', '#ff9521', noise(i + 14))
    const spathe = frame(q, axis, a * 3)
    for (let j = 0; j < 2; j++) {
      const angle = j * PI
      s.patch(
        4,
        7,
        (u, t) => {
          const x = 2 * u - 1
          const amount = t ** 1.94
          const w = 0.081 * (0.082 + 0.691 * bell(t) ** 0.31)
          const pt = spathe.point(
            angle,
            0.049 + 0.174 * amount,
            0.053 + 1.694 * t - 0.896 * t ** 4 + x * x * w * 0.37,
            w * x,
          )
          return [pt, gradient('#aa3313', amber, t + 0.135 * abs(x)), 0.72]
        },
        1,
      )
    }
    const bend = along(mid, axis, 1.239)
      .addScaledVector(f.ray(a + PI / 2), 0.361)
      .addScaledVector(f.y, 0.415)
    const pollen = toward(bend, end)
    filament(s, q, bend, end, 0.043, 0.082, {
      axis: pollen,
      base: '#c34b13',
      tip: '#ffab2c',
      anther: '#f29d21',
      pollen: '#ffe592',
      shape: 1.88,
      phase: a,
      n: 4,
      m: 7,
      size: 5,
    })
  }
  leathery(s, line, 8, 0.587, false)
  s.focus(f.at(0, 1.819), 4.942)
  return s.finish(0.749)
}

// African tulip tree. A deep asymmetric cup with a continuous orange-red
// corolla, thin golden frill and dark boat-shaped calyx. The tuft of
// curved, closed buds remains separate from the showy open flowers.
function african(b) {
  const s = stem(b, 16, 0.258, '#624327', '#926333', 0.86),
    p = held(s)
  const main = wood(
    s,
    [
      s.y(16),
      p(0.23, 22.46, -0.343),
      p(-0.43, 27.85, -0.739),
      p(0.441, 32.368, 0.128),
      p(-0.381, 35.09, -0.037),
    ],
    0.213,
    0.163,
    '#53452a',
    '#856031',
    8,
    23,
  )
  const flowers = [
    [0.739, p(-4.996, 33.567, 1.732), V(-0.487, 0.81, 0.571), 0.94, 0.712],
    [0.803, p(4.36, 34.193, 0.773), V(0.377, 0.716, 0.841), 1.019, -0.79],
    [1, p(-0.439, 37.564, -1.516), V(-0.047, 1, 0.247), 0.896, 0.47],
  ]
  for (const [t, o, d, k, bank] of flowers) {
    const q = main.getPoint(t)
    const v = d.normalize()
    wood(
      s,
      [
        q,
        q
          .clone()
          .lerp(o, 0.51)
          .add(V(0, -0.791, 0)),
        along(o, v, -0.791),
        o,
      ],
      0.139,
      0.11,
      '#79582c',
      '#7d5936',
      7,
      13,
    )
    const f = frame(o, v, bank)
    oval(
      s,
      f.at(0, -0.573 * k),
      v,
      0.88 * k,
      0.993 * k,
      '#563925',
      '#d78b3d',
      5,
      16,
      12,
      0.81,
      bank,
    )
    tepal(
      s,
      f,
      3.6,
      (t, x, y, bell) => [
        (0.561 + 2.17 * t + 0.221 * bell) * k,
        (-0.73 + 3.01 * t) * k,
        0.049 + 0.714 * bell ** 0.59,
      ],
      '#654426',
      '#995324',
      { n: 12, m: 13, cup: 0.483, kind: 5, ripple: 0.077 },
    )
    s.patch(
      98,
      39,
      (u, t) => {
        const a = -TAU * u
        const wave = 0.5 + 0.5 * cos(5 * a + bank)
        const ruffle =
          sin(24 * a + 4.17 * t + bank) + 0.43 * sin(34 * a - 3.41 * t)
        const height =
          5.3 * t +
          0.337 * sin(2 * a) * t ** 2 +
          1.106 * (wave - 0.45) * t ** 8 +
          0.172 * ruffle * t ** 11
        const r =
          0.351 +
          2.029 * sin(PI * t * 0.61) ** 1.27 +
          (0.47 + 0.639 * wave) * t ** 7 +
          0.147 * ruffle * t ** 8
        const point = f
          .point(a, k * r, k * height)
          .addScaledVector(f.x, -0.784 * t * t)
        const streak = (0.5 + 0.5 * cos(17 * a + bank)) ** 5
        const red = gradient(
          '#b5230a',
          '#fd5721',
          0.196 + 0.719 * t + 0.136 * streak + 0.133 * sin(5 * a + bank),
        )
        const col = gradient(
          red,
          '#ffbd3e',
          clamp((t - 0.942) * 18 + 0.147 * streak),
        )
        return [point, col, 0.847 - 0.32 * t]
      },
      1,
      true,
    )
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      const end = f.point(a, 1.37 * k, (4.07 + 0.98 * noise(8 * i + k)) * k)
      filament(
        s,
        f.point(a, 0.267, 0.239),
        f.point(a, 0.931, 2.644 * k),
        end,
        0.067,
        0.132,
        {
          base: '#bc3e12',
          tip: '#f89836',
          anther: '#713212',
          pollen: '#e5bc42',
          shape: 1.96,
          phase: a,
          n: 6,
          m: 9,
          size: 9,
        },
      )
    }
    s.focus(f.at(0, 3.43 * k), 3.24 * k)
  }
  for (let i = 0; i < 5; i++) {
    const o = main.getPoint(0.876 + i * 0.024),
      a = i * 1.513
    const q = along(o, polar(a, 1.421, 1.231), 1)
    stalk(s, o, q, 0.106, 0.076, '#634629', '#76442b', V(0, -0.23, 0))
    bud(s, q, polar(a, 0.721, 1), 0.652, 2.78, '#693d25', '#ab582c', i, {
      green: '#714926',
      kind: 5,
      n: 15,
      m: 11,
    })
  }
  const shoots = [
    [0.062, 3.153, 0.451],
    [0.124, 0, 0.42],
    [0.31, 2.31, 0.52],
    [0.423, -0.55, 0.618],
    [0.51, 3.633, 0.588],
  ]
  for (const [i, [t, a, h]] of shoots.entries())
    if (s.visible(i)) {
      const o = main.getPoint(t),
        d = polar(a, 1, h).normalize()
      const q = along(o, d, 6.162 - 0.31 * i)
      const rachilla = stalk(
        s,
        o,
        q,
        0.092,
        0.035,
        '#585127',
        '#817c37',
        V(0.06, 0.34, 0),
        7,
        11,
      )
      const f = frame(o, d, face(d, sky))
      for (let j = 0; j < 5; j++) {
        const axis = d
          .clone()
          .addScaledVector(f.x, (j === 4 ? 0 : j % 2 ? 1 : -1) * 1.371)
          .addScaledVector(f.z, 0.061 * cos(i + j))
        leaf(
          s,
          rachilla.getPoint(j === 4 ? 1 : 0.213 + 0.217 * j),
          axis,
          3.83 + 0.442 * noise(5 * i + j),
          1.297,
          '#193c23',
          '#65823c',
          {
            roll: face(axis, sky) + 0.14 * sin(j),
            curve: 0.087,
            fall: 0.161,
            skew: -0.108,
            shape: 0.631,
            twist: 0.174,
            handle: 0.327,
            n: 13,
            m: 22,
          },
        )
      }
    }
  return s.finish(0.716)
}
export function grow(b, def) {
  switch (def.slug) {
    case 'poinsettia':
      return poinsettia(b)
    case 'protea':
      return king(b)
    case 'gloriosa':
      return gloriosa(b)
    case 'agapanthus':
      return agapanthus(b)
    case 'pincushion':
      return pincushion(b)
    case 'african':
      return african(b)
    default:
      throw Error('Unknown focal flower ' + def.code)
  }
}
