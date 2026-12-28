import {
  V,
  PI,
  TAU,
  gold,
  sin,
  cos,
  sqrt,
  abs,
  exp,
  noise,
  bell,
  gradient,
  frame,
  polar,
  curve,
  wood,
  stalk,
  oval,
  sliver,
  blade,
  leaf,
} from './plant-kit.js'
import { face, along, sky } from './plant-axis.js'
import { stock, shoot, leaved, nerves } from './plant-cut.js'

// A petiole, raised midrib and forked veins share one analytic surface.
// Holly spines and camellia serrations use different edge frequencies.
function evergreen(s, o, dir, L, W, k, holly) {
  const d = dir.clone().normalize(),
    p = along(o, d, holly ? 0.783 : 0.91)
  stalk(
    s,
    o,
    p,
    0.079,
    0.05,
    holly ? '#586128' : '#73572d',
    '#718637',
    V(0.016, 0.06, 0.019),
    8,
    8,
  )
  const f = frame(p, d, face(d, sky) + 0.331 * sin(k * 7))
  const phase = 0.214 * sin(k)
  const base = holly ? '#102f24' : '#0b3222',
    tip = holly ? '#629136' : '#588246'
  const blade = (x, t) => {
    const y = abs(x),
      v = bell(t)
    const tilt = sin(9 * k)
    const ridge =
      (0.5 +
        0.5 *
          cos(
            TAU *
              ((holly ? 4.42 : 6.44) * t +
                phase -
                0.579 * y +
                0.05 * x +
                0.081 * sin(6 * t - y)),
          )) **
      9
    const fork =
      (0.5 +
        0.5 *
          cos(
            TAU *
              ((holly ? 11 : 16) * t -
                0.449 * y +
                0.189 * x +
                0.121 * sin(21 * t + y)),
          )) **
      9
    const gap = holly
      ? (0.5 + 0.5 * cos(TAU * (t * 5.37 - 0.179 * x + phase))) ** 7.28
      : (0.5 + 0.5 * cos(TAU * (t * 21 + 0.143 * x))) ** 2
    const w = holly
      ? (0.031 + v ** 0.78 * (1.145 - 0.391 * t)) *
        (0.798 + gap * 0.433 * y ** 4)
      : (0.015 + v ** 0.82 * (0.877 + 0.26 * t)) * (1 - 0.061 * gap * y ** 3)
    const u = x * W * w
    const rib = exp(-163 * x * x)
    const wave = sin(7.21 * t + 2.132 * k)
    const bow = holly ? 0.113 : 0.146
    const z =
      L * (bow * v - (holly ? 0.133 : 0.197) * t * t) +
      W *
        v *
        (0.129 * y ** 1.61 +
          0.048 * rib +
          0.016 * ridge +
          0.009 * fork +
          0.223 * x * t * tilt +
          (holly ? 0.183 : 0.076) * y * y * wave +
          (holly ? 0.221 : 0.018) * gap * y ** 4 * (wave + 0.236))
    const spike = holly ? 0.088 * W * gap * y ** 4 : 0
    const pos = f.at(u + L * 0.039 * v * tilt, L * t + spike, z)
    const c = gradient(
      base,
      tip,
      0.069 +
        0.283 * t +
        0.166 * y +
        0.124 * ridge +
        0.076 * fork +
        0.07 * cos(6 * t + 2 * x + phase) +
        0.134 * wave * x,
      0.863 + 0.159 * ridge + 0.117 * fork + 0.093 * wave + 0.118 * x * x,
    )
    const tone = gradient(
      c,
      holly ? '#a8bf5e' : '#b5bb6c',
      0.283 * rib +
        0.149 * y ** 12 +
        (holly ? 0.633 * gap * y ** 15 : 0.11 * y ** 6),
    )
    return [pos, tone, 0.779 - 0.103 * y + 0.129 * ridge]
  }
  s.patch(32, 103, (q, t) => blade(q * 2 - 1, t), 2)
  // A low-relief petiole continues onto the underside of the blade.
  const mid = Array.from({ length: 13 }, (_, i) => blade(0, i / 13)[0])
  wood(s, mid, 0.041, 0.011, '#719448', '#9ba552', 6, 29, 2)
}
function woody(b, def) {
  const holly = b.type === 215
  const { s, line, end } = stock(
    b,
    holly ? 35.367 : 36.543,
    holly ? 0.165 : 0.207,
    holly ? -0.63 : 1.537,
    0.418,
    {
      wave: 0.493,
      bend: 0.344,
      taper: 0.39,
      dark: holly ? '#4c4e30' : '#54452c',
      fresh: '#879241',
    },
  )
  const axis = V(holly ? 0.39 : -0.617, 1, 0.326)
  evergreen(
    s,
    end,
    axis,
    holly ? 6.612 : 7.143,
    holly ? 1.883 : 2.258,
    534,
    holly,
  )
  for (let i = 0; i < 4; i++) {
    const a = 0.564 + i * gold,
      p = line.getPoint(0.974 + i * 0.006)
    const d = polar(a, 0.581, 1).normalize()
    oval(
      s,
      along(p, d, 0.241),
      d,
      0.127,
      0.349,
      '#4d6128',
      holly ? '#94a542' : '#9a6e35',
      5,
      11,
      7,
    )
  }
  leaved(
    s,
    line,
    def.leaves,
    (p, i, t, a) => {
      const d = polar(a, 1, 0.375 + 0.399 * t + 0.205 * sin(i * 7))
      const size = (1.091 - 0.228 * t) * (0.928 + 0.144 * noise(4 * i))
      evergreen(
        s,
        p,
        d,
        (holly ? 7.977 : 8.65) * size,
        (holly ? 2.29 : 2.666) * size,
        11 * i + 53,
        holly,
      )
    },
    0.036,
    0.867,
    holly ? 0.047 : 3.098,
  )
  return s.finish(holly ? 0.589 : 0.613)
}
// Fine veins branch from the nearest rib. Side shoots are staggered
// and fade before the next sector. The cellular colour mottling varies
// with the local blade position rather than the camera or the lighting.
function venules(a, t, ray, k) {
  const q = ray - TAU * Math.round(ray / TAU),
    d = abs(q) / PI
  const phase = 2.9 * sin(a * 3 + k) + 0.5 * cos(a * 5 - k)
  const x = sin(a) * t,
    z = cos(a) * t
  const main =
    TAU * t * (6.29 + 1.47 * cos(a)) -
    6.32 * d * (1 + 0.33 * t) +
    phase +
    0.71 * sin(11 * t + q * 0.35) +
    (q > 0 ? 0 : 2.917)
  const side =
    (0.5 + 0.5 * cos(main)) ** 7 * (1 - d ** 1.4) * (0.38 + 0.62 * bell(t))
  const grain =
    sin(26 * x + k + 3 * z) * cos(25 * z - x) +
    0.53 * sin(43 * z + 10 * x - k) * sin(37 * x + 14 * z)
  return 0.716 * side + 0.221 + 0.175 * grain
}
// Crenate heart-shaped blades. The radial direction fans out from the
// notch at which the petiole emerges; there is no raised central dome.
function violet(b) {
  const { s, line, at, end } = stock(b, 26.381, 0.132, 0.231, 0.729, {
    wave: 0.268,
    bend: 0.331,
    taper: 0.61,
    dark: '#385538',
    fresh: '#7c974b',
    start: 14.18,
  })
  function heart(p, d, R, k) {
    const f = frame(p, d, face(d, V(0.134, 0.824, 0.861)) + 0.198 * cos(k))
    s.patch(
      210,
      66,
      (u, t) => {
        const a = (u * 2 - 1) * 2.907,
          x = sin(a),
          y = cos(a)
        const arch = abs(a) / 2.907
        const scallop = (0.5 + 0.5 * cos(19.3 * a + 0.53 * sin(3 * a))) ** 0.673
        const ray =
          8.48 * a +
          0.679 * sin(3 * a) * t ** 1.24 +
          0.211 * sin(2 * a + 3 * t) * t
        const fan = (0.5 + 0.5 * cos(ray)) ** 19
        const L =
          1.194 +
          0.794 * y +
          0.094 * x * arch +
          0.212 * exp(-3.9 * (abs(a) - 2.25) ** 2) +
          0.262 * exp(-51 * a * a)
        const r = R * (0.012 + t * L * (0.944 + 0.032 * scallop + 0.027 * fan))
        const vein = venules(a, t, ray, k)
        const depth =
          R *
          (0.093 * bell(t) +
            0.137 * t * x * x -
            0.11 * t * t * y +
            0.112 * x * t * cos(k) +
            0.013 * fan * t +
            0.006 * vein * t +
            0.019 * sin(12 * a + 5 * t + k) * t ** 2)
        const p = f.at(r * x * 0.878, r * y, depth)
        const c = gradient(
          '#18422b',
          '#7ba355',
          0.129 +
            0.272 * t +
            0.11 * vein +
            0.186 * fan +
            0.126 * scallop * t ** 5 +
            0.043 * cos(13 * t - 8 * x),
          0.914 + 0.071 * vein + 0.074 * fan + 0.082 * sin(a * 7 + k),
        )
        return [
          p,
          gradient(
            c,
            '#d0d77b',
            0.177 * fan * (1 - 0.729 * t * t) + 0.033 * vein + 0.186 * t ** 18,
          ),
          0.728 + 0.117 * fan,
        ]
      },
      2,
    )
    oval(s, p, d, 0.121, 0.139, '#385632', '#81953c', 2)
  }
  heart(end, V(0.169, 0.871, 0.365), 2.99, 0)
  const sites = [
    [-4.713, 23.389, -0.741, -0.709, 0.742, 0.212, 2.491],
    [5.184, 23.087, 0.969, 0.674, 0.615, 0.417, 2.611],
    [-0.613, 20.338, 4.411, -0.317, 0.534, 0.921, 2.297],
  ]
  for (const [i, [x, h, z, a, b, c, r]] of sites.entries()) {
    if (!s.visible(i)) continue
    const p = at(x, h, z)
    shoot(s, line.getPoint(0.218 - i * 0.071), p, 0.076, {
      rise: -0.841,
      x: 0.126 * x,
      z: 0.144 * z,
      taper: 0.847,
      m: 26,
    })
    heart(p, V(a, b, c), r, 11 * i + 9)
  }
  return s.finish(0.827)
}
// Trade names 'large round' and 'small round' describe the habit. One
// is a small handful of cupped blades, the other an alternating spray.
function roundBlade(s, p, d, R, k, small) {
  const f = frame(p, d, face(d, sky) + 0.193 * cos(k))
  const dark = small ? '#32573d' : '#214834'
  const high = small ? '#9bbf88' : '#6ba166'
  s.patch(
    small ? 93 : 182,
    small ? 41 : 71,
    (u, t) => {
      const a = -TAU * u,
        y = cos(a),
        x = sin(a)
      const base = small ? 0.842 : 0.678
      const r =
        R *
        (0.011 + 0.981 * t) *
        (sqrt(1 - base * base * x * x) + base * y) *
        (0.981 + 0.014 * cos(a * 4 + 0.645 * k) + 0.009 * sin(9 * a + 2))
      const half = abs(x)
      const ray =
        (small ? 8 : 10) * a +
        0.871 * sin(2 * a) * t +
        0.213 * cos(k) * sin(4 * t) * x
      const fan = (0.5 + 0.5 * cos(ray)) ** (small ? 9 : 19)
      const veins = venules(a, t, ray, k)
      const z =
        R *
        (0.083 * bell(t) +
          0.129 * half * t +
          0.084 * t * y -
          0.114 * y * t * t +
          0.136 * x * t * cos(k) +
          0.029 * t ** 2 * sin(4 * a + k) +
          0.009 * fan * t +
          0.004 * t * veins)
      const pos = f.at(r * x * (small ? 1 : 1.061), r * y, z)
      const tone = gradient(
        dark,
        high,
        0.172 +
          0.143 * fan +
          0.104 * veins +
          0.297 * t +
          0.156 * t ** 8 +
          0.041 * cos(12 * x - 2 * t + k),
        0.943 + 0.066 * fan + 0.064 * veins + 0.047 * sin(14 * a),
      )
      return [
        pos,
        gradient(
          tone,
          '#d1dd99',
          0.083 * fan * (1 - 0.703 * t * t) + 0.021 * veins + 0.079 * t ** 18,
        ),
        0.756 + 0.084 * fan,
      ]
    },
    2,
    true,
  )
  oval(s, p, d, 0.14, 0.167, dark, high, 2)
}
function round(b, def) {
  const small = b.type === 218
  const { s, line, end, at } = stock(
    b,
    small ? 33.091 : 31.879,
    0.176,
    small ? 1.316 : -1.518,
    0.538,
    {
      wave: 0.543,
      bend: 0.473,
      taper: 0.459,
      dark: '#47522a',
      fresh: '#7a9852',
    },
  )
  if (!small) {
    roundBlade(s, end, V(0.227, 1, 0.126), 5.391, 11, false)
    const rows = [
      [-6.433, 26.484, -0.843, -0.894, 0.712, 0.077, 4.421, 0.647],
      [5.317, 25.271, -0.911, 0.816, 0.692, 0.133, 4.654, 0.479],
      [-2.487, 22.397, 5.42, -0.256, 0.61, 0.84, 3.731, 0.239],
    ]
    for (let i = 0; i < rows.length; i++) {
      if (!s.visible(i)) continue
      const [x, h, z, a, b, c, r, t] = rows[i],
        p = at(x, h, z)
      shoot(s, line.getPoint(t), p, 0.093, {
        rise: 0.446,
        x: 0.131 * x,
        taper: 0.782,
        m: 23,
      })
      roundBlade(s, p, V(a, b, c), r, 23 + i, false)
    }
  } else {
    roundBlade(s, end, V(0.441, 1, 0.294), 2.154, 8, true)
    leaved(
      s,
      line,
      def.leaves,
      (root, i, t, a) => {
        const d = polar(a, 1, 0.533 + 0.314 * t).normalize()
        const tip = along(root, d, 1.36)
        stalk(s, root, tip, 0.061, 0.038, '#436944', '#60854b')
        roundBlade(s, tip, d, 2.29 - 0.437 * t, 7 * i + 3, true)
        const side = polar(a + PI + 0.165, 1, 0.583 + 0.337 * t).normalize()
        const second = along(root, side, 1.23)
        stalk(s, root, second, 0.057, 0.036, '#51603b', '#6c8748')
        roundBlade(s, second, side, 1.827 - 0.331 * t, 13 * i + 6, true)
      },
      0.092,
      0.877,
      0.271,
    )
  }
  return s.finish(small ? 0.764 : 0.746)
}

// Obovate leaves cluster at the ends of Pittosporum shoots. Each leaf
// turns on its short petiole, with a shallow trough along the midrib.
function tobira(b) {
  const { s, line, end, at } = stock(b, 35.633, 0.217, 0.261, 0.773, {
    wave: 0.376,
    bend: 0.367,
    dark: '#59432b',
    fresh: '#748345',
    taper: 0.471,
  })
  function fan(path, id, top) {
    const k = id * 23
    const count = top ? 6 : 4
    for (let j = 0; j < count; j++) {
      const t = 0.773 + (0.221 * j) / (count - 1)
      const p = path.getPoint(t),
        axis = path.getTangent(t)
      const a = gold * j + 0.771 * k
      const dir = frame(p, axis)
        .ray(a, 1, 0.283 + (0.761 * j) / count)
        .normalize()
      const length =
        (top ? 7.341 : 5.264) *
        (0.949 + 0.167 * noise(k + j)) *
        (1 - (0.186 * j) / count)
      const width = length * 0.318
      leaf(s, p, dir, length, width, '#143922', '#789847', {
        handle: 0.561,
        petiole: 0.066,
        roll: face(dir, sky),
        fold: 0.146,
        twist: 0.276 * sin(k + j),
        fall: 0.061,
        curve: 0.073,
        skew: 0.23,
        shape: 0.68,
        n: 21,
        m: 36,
        outline: (t) => bell(t) ** 0.451 * (0.334 + 1.169 * t),
        texture: nerves(
          '#153924',
          j === count - 1 ? '#aac35f' : '#659346',
          7,
          0.643,
          0.054,
        ),
      })
    }
    const p = path.getPoint(1)
    oval(s, p, path.getTangent(1), 0.133, 0.367, '#55752f', '#8c9d3f', 5, 9, 7)
  }
  fan(line, 2, true)
  const rows = [
    [0.114, -6.816, 24.413, 2.048],
    [0.227, 6.347, 24.463, -2.67],
    [0.31, -4.834, 28.987, -6.193],
    [0.433, 1.213, 27.674, 5.246],
    [0.532, 6.822, 30.574, 0.752],
  ]
  for (let i = 0; i < rows.length; i++) {
    if (!s.visible(i)) continue
    const [t, x, y, z] = rows[i],
      tip = at(x, y, z)
    const path = shoot(s, line.getPoint(t), tip, 0.124, {
      n: 9,
      m: 21,
      rise: -1.387,
      x: x * 0.197,
      z: z * 0.208,
      taper: 0.542,
      baseColor: '#514528',
      tipColor: '#6a7d37',
    })
    fan(path, i + 13, false)
  }
  return s.finish(0.674)
}
// A cladode is borne directly at the node. Flush joins and the parallel
// pale ribs distinguish it from a detached leaflet on a long petiole.
function ruscus(b, def) {
  const { s, line, end, at } = stock(b, 38.449, 0.122, -0.411, 1.123, {
    wave: 0.671,
    bend: 0.311,
    taper: 0.463,
    dark: '#31502f',
    fresh: '#6e953d',
  })
  function cladode(o, d, L, key) {
    const dir = d.clone().normalize(),
      f = frame(o, dir, face(dir, sky) + 0.218 * sin(key))
    const width = L * (0.192 + 0.052 * noise(key + 11))
    s.patch(
      22,
      34,
      (u, t) => {
        const x = 2 * u - 1,
          y = abs(x),
          v = bell(t)
        const rib = (0.5 + 0.5 * cos(x * PI * 6 + 0.268 * sin(t * TAU))) ** 7
        const rise =
          width * (0.153 * y * y + 0.015 * rib - 0.046 * (1 - y) ** 7)
        const span = width * (0.012 + v ** 0.79 * (1.092 - 0.521 * t))
        const p = f.at(
          x * span + L * 0.04 * v * cos(key),
          L * t,
          L * (0.073 * v - 0.113 * t * t) +
            rise * v +
            x * span * t * 0.343 * sin(key + 7),
        )
        const tone = gradient(
          '#1a421e',
          '#709739',
          0.241 +
            0.31 * t +
            0.119 * y +
            0.096 * rib +
            0.211 * (1 - y) ** 13 +
            0.094 * sin(5 * t + key),
        )
        return [
          p,
          gradient(tone, '#ccd77e', 0.238 * y ** 13 + 0.394 * t ** 12),
          0.734 - 0.117 * t,
        ]
      },
      2,
    )
    const q = f.at(0, 0.418, -0.081)
    sliver(s, o, q, f.x, 0.069, '#42552a', '#a79e4c', V(), 5, 5, 0.094)
  }
  cladode(end, V(0.487, 1, 0.261), 5.981, 22)
  const rows = [
    [0.137, -3.488, 24.583, -1.08],
    [0.239, 4.56, 26.423, 0.699],
    [0.361, -2.247, 28.344, 2.812],
    [0.501, 3.156, 31.568, -2.511],
    [0.637, -3.71, 34.511, 0.342],
    [0.765, 2.63, 36.331, 1.673],
  ]
  for (let i = 0; i < rows.length; i++) {
    if (!s.visible(i)) continue
    const [t, x, y, z] = rows[i],
      p = at(x, y, z)
    const path = shoot(s, line.getPoint(t), p, 0.068, {
      rise: -0.613,
      x: x * 0.116,
      z: z * 0.086,
      n: 7,
      m: 16,
      taper: 0.487,
    })
    const left = x < 0 ? -1 : 1
    for (let j = 0; j < 5; j++) {
      const q = 0.263 + j * 0.184,
        o = path.getPoint(q)
      const side = j % 2 ? 1 : -1
      const dir =
        j === 4
          ? V(left * 0.68, 0.898, 0.163)
          : V(
              left * (0.551 + 0.509 * side),
              0.413 + 0.057 * j,
              side * 0.557 * cos(3 * i) + 0.244,
            )
      cladode(
        o,
        dir,
        (j === 4 ? 5.346 : 4.481) * (0.858 + 0.193 * noise(i * 7 + j)),
        14 * i + j,
      )
    }
  }
  return s.finish(0.719)
}
export function grow(b, def) {
  switch (b.type) {
    case 215:
    case 220:
      return woody(b, def)
    case 216:
      return violet(b)
    case 217:
    case 218:
      return round(b, def)
    case 219:
      return tobira(b)
    case 221:
      return ruscus(b, def)
  }
}
