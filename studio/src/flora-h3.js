import {
  V,
  Y,
  PI,
  TAU,
  gold,
  sin,
  cos,
  sqrt,
  abs,
  exp,
  clamp,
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
  leaf,
} from './plant-kit.js'
import { face, along, offset, toward, sky } from './plant-axis.js'
import { tepal, calyx, bud } from './plant-blooms.js'
import { stock, shoot, leaved, nerves } from './plant-cut.js'

// Sample the actual tepal triangles including the diagonal used by surface().
// This keeps each tiny fleck anchored even on the recurved part of a lip.
function stipple(s, points, d, k) {
  const point = (x, t) => {
    const u = (x + 1) * 23,
      v = t * 78,
      i = Math.floor(u),
      j = Math.floor(v),
      a = u - i,
      b = v - j
    const start = j * 47 + i
    const out = points[start].clone().multiplyScalar(1 - Math.max(a, b))
    out.addScaledVector(points[start + (a > b ? 1 : 47)], abs(a - b))
    return out.addScaledVector(points[start + 48], Math.min(a, b))
  }
  const marked = []
  for (let i = 0; i < 85 && marked.length < 56; i++) {
    const key = 197 * k + 13 * i
    const t = 0.218 + 0.47 * noise(key + 3) ** 1.24
    const x =
      (i % 2 ? 1 : -1) *
      (0.044 + (0.543 + 0.057 * sin(39 * t)) * noise(key + 7))
    if (
      marked.some(([u, v]) => ((x - u) * 16.2) ** 2 + ((t - v) * 45) ** 2 < 1)
    )
      continue
    marked.push([x, t])
    const across = point(x + 0.006, t).sub(point(x - 0.006, t))
    const along = point(x, t + 0.003).sub(point(x, t - 0.003))
    const normal = V().crossVectors(across, along).normalize()
    if (normal.dot(d) < 0) normal.negate()
    const length = 0.024 + 0.072 * noise(key + 8) ** 1.57
    const width = length * (0.345 + 0.337 * noise(key + 15))
    const lift = (0.164 + 0.239 * noise(key + 1)) * length
    const dx = (width * 0.012) / across.length(),
      dt = (length * 0.006) / along.length()
    const haze = gradient('#61062d', '#af254d', 0.144 + 0.592 * noise(key + 9))
    s.patch(
      8,
      5,
      (q, v) => {
        const a = q * TAU,
          r = 0.022 + 0.958 * bell(v) ** 0.57
        const p = point(
          x + dx * r * (cos(a) + 0.197 * sin(a + k)),
          t + dt * r * sin(a),
        )
        // The root is just inside the surface, the dark ridge above it.
        p.addScaledVector(normal, lift * (v - 0.305))
        return [p, gradient(haze, '#da5780', 0.063 + 0.121 * (1 - v)), 0.711]
      },
      4,
      true,
    )
  }
}

// Two whorls of three tepals, six filaments and one style.
function lily(b, def) {
  const trumpet = b.type === 185,
    oriental = b.type === 186
  const { s, at, end, line } = stock(
    b,
    trumpet ? 37.879 : oriental ? 37.61 : 38.714,
    trumpet ? 0.237 : 0.213,
    oriental ? -0.741 : 1.34,
    trumpet ? 0.761 : 1.435,
    {
      dark: '#38512b',
      fresh: '#80a052',
      taper: 0.691,
      wave: 0.257,
      bend: 0.438,
    },
  )
  const d = V(
    oriental ? -0.346 : trumpet ? 0.62 : 0.184,
    trumpet ? 0.531 : oriental ? 0.879 : 1,
    trumpet ? 0.865 : oriental ? 0.74 : 0.422,
  ).normalize()
  const f = frame(end, d, oriental ? 0.912 : trumpet ? 0.566 : 1.186)
  const tint = trumpet ? '#fffdf3' : oriental ? '#bc144f' : '#f57515'
  const pale = trumpet ? '#fffffc' : oriental ? '#fff1f8' : '#ffbd46'
  const throat = trumpet ? '#a5b54e' : oriental ? '#eeaa4e' : '#d2380f'
  const R = def.radius
  oval(s, end, d, 0.451, 0.771, '#577331', '#8d9a42', 3, 21, 14)
  for (let k = 0; k < 6; k++) {
    const outer = k % 2 === 0,
      a = (PI * k) / 3 + 0.024 * sin(k)
    const size = R * (0.952 + 0.113 * noise(3 + 7 * k))
    const w =
      (outer ? 0.288 : 0.362) * (oriental ? 1.074 : trumpet ? 1.03 : 0.935)
    const petal = (x, t) => {
      const v = bell(t),
        y = abs(x)
      const ribbon = (0.5 + 0.5 * cos((13 * x + 0.42 * sin(5 * t)) * PI)) ** 6
      const crimp = sin(t * 46 + 2 * x + k) * y ** 5
      const r = trumpet
        ? 0.239 + size * (0.285 * t + 0.714 * t ** 3) + 0.083 * sin(3 * t)
        : 0.239 +
          size * (0.851 * t + 0.169 * sin(t * PI * 0.516)) -
          (oriental ? 0.826 : 0.511) * t ** 8
      const h = trumpet
        ? 10.36 * t +
          0.717 * v -
          (1.52 + 0.283 * sin(4 * k) + 0.147 * y) * t ** 8
        : (oriental ? 5.417 : 4.699) * t +
          (oriental ? 1.126 : 0.918) * v -
          (oriental ? 3.152 : 1.882) * t ** 6
      const width = trumpet
        ? (0.19 + (outer ? 0.728 : 0.785) * r) * (0.98 - 0.894 * t ** 7)
        : 0.119 + size * w * v ** 0.731 * (0.683 + 0.626 * t)
      const span = trumpet ? width / r : Math.atan2(width, r)
      const folded =
        (oriental ? 0.338 : 0.213) * y ** 2 +
        0.092 * x * sin(k * 13) +
        0.033 * ribbon +
        0.053 * crimp
      const angle =
        a + x * span + 0.046 * v * sin(k * 5) + 0.086 * t * sin(2 * k)
      const lift =
        width * folded + 0.286 * t * t * cos(k * 9) - 0.368 * y * t ** 4
      const point = f.point(
        angle,
        r - 0.36 * width * y ** 2 * v + (outer ? 0 : -0.138 * v),
        h + lift + (outer ? -0.091 : 0.164) * v,
      )
      const stripe = (1 - y) ** 11
      const edge = oriental
        ? clamp(
            (y -
              0.617 +
              0.049 * cos(t * 27 + k * 1.2) +
              0.037 * sin(8 * t - 1.32 * k) +
              0.039 * x +
              0.34 * t ** 4) *
              3.022,
          )
        : 0.68 * y ** 2 + 0.172 * t
      const tissue = gradient(
        tint,
        pale,
        edge +
          (oriental
            ? 0.032 * ribbon +
              0.176 * stripe +
              0.064 * bell(t) * y +
              0.036 * (0.5 + 0.5 * sin(x * 53 + k + 2 * t))
            : 0.057 * ribbon + 0.114 * stripe),
        (trumpet ? 0.869 : 0.944) + 0.096 * ribbon + 0.069 * crimp,
      )
      const base = gradient(
        throat,
        tissue,
        clamp((t - 0.032) * (trumpet ? 1.661 : 3.74)),
      )
      const colour = gradient(
        base,
        outer ? '#83a139' : '#e8d784',
        stripe * (1 - t) ** 2 * (trumpet ? 0.734 : 0.382),
      )
      return [point, colour, 0.823 - 0.084 * t - 0.226 * y]
    }
    const skin = []
    s.patch(
      46,
      78,
      (u, t) => {
        const vertex = petal(2 * u - 1, t)
        if (oriental) skin.push(vertex[0])
        return vertex
      },
      1,
    )
    if (oriental) stipple(s, skin, d, k)
    else if (!trumpet) {
      const n = 25
      for (let i = 0; i < n; i++) {
        const seed = 531 * k + 17 * i
        const x = (i % 2 ? 1 : -1) * (0.07 + 0.56 * noise(seed + 3))
        const t = 0.246 + 0.427 * noise(seed + 1),
          scale = 0.658 + 0.66 * noise(seed + 13)
        const pigment = gradient('#661432', '#923914', noise(seed + 7))
        // Low raised papilla, rooted below the tepal and closed above.
        s.patch(
          8,
          5,
          (u, v) => {
            const wedge = TAU * u,
              r = (0.015 + 0.976 * bell(v) ** 0.562) * scale
            const p = petal(
              x + 0.036 * r * cos(wedge),
              t + 0.0154 * r * sin(wedge),
            )[0]
            p.addScaledVector(d, -0.041 + v * 0.105 * scale)
            return [p, gradient(pigment, '#ffaf5a', 0.309 * v), 0.746]
          },
          4,
          true,
        )
      }
    }
  }
  const H = trumpet ? 9.07 : oriental ? 6.76 : 5.61
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) * PI) / 3,
      r =
        (trumpet ? 1.57 : oriental ? 2.534 : 2.082) * (0.714 + 0.32 * noise(i))
    const o = f.point(a, 0.19, 0.163)
    const tip = f.point(a, r, H * (0.793 + 0.158 * noise(i + 4)))
    const side = f.ray(a + PI / 2, 1, 0.284 * sin(i * 7.1)).normalize()
    const mid = f.point(a, r * (trumpet ? 0.312 : 0.557), H * 0.58)
    wood(
      s,
      [o, mid, tip],
      0.094,
      0.047,
      '#aabb55',
      trumpet ? '#efedc4' : '#f7de9c',
      7,
      18,
      4,
    )
    const g = frame(tip, side, i)
    for (const sign of [-1, 1]) {
      const p = g.at(sign * 0.063)
      oval(
        s,
        p,
        side,
        0.091,
        (trumpet ? 0.744 : 0.576) * (0.87 + 0.21 * noise(i + 15)),
        '#52231a',
        trumpet ? '#dd701f' : '#a54c1a',
        4,
        13,
        14,
        0.916,
        a,
        (v, t) => 1 + 0.064 * sin(t * 17 + v * 4),
      )
      for (let k = 0; k < 19; k++) {
        const a = k * gold,
          h = (k / 19 - 0.5) * 0.989
        const p = g.at(
          sign * 0.063 + 0.083 * sqrt(1 - h * h * 3.76) * cos(a),
          h,
          0.081 * sin(a),
        )
        oval(s, p, side, 0.031, 0.054, '#843817', '#d6862b', 4, 4, 3)
      }
    }
  }
  const top = f.at(0.117, H * 1.063, 0.163)
  wood(
    s,
    [end, f.at(0.151, H * 0.432, -0.153), top],
    0.152,
    0.092,
    '#82a14d',
    '#cfcc71',
    9,
    21,
    4,
  )
  for (let i = 0; i < 3; i++)
    oval(
      s,
      frame(top, d).point((i * TAU) / 3, 0.112),
      d,
      0.151,
      0.095,
      '#7b622c',
      oriental ? '#843651' : '#b29249',
      4,
      12,
      7,
    )
  s.focus(f.at(0, trumpet ? 6.46 : 3.342), R * 0.95)
  const tips = trumpet
    ? [[0.586, -4.75, 40.521, -1.192, -0.621, 0.8, -0.143, 7.13]]
    : oriental
      ? [
          [0.568, 4.78, 41.524, -2.873, 0.62, 0.944, -0.244, 6.736],
          [0.377, -4.281, 34.152, -3.49, -0.778, 0.573, -0.291, 5.51],
        ]
      : [
          [0.537, -4.868, 40.412, -1.63, -0.376, 0.923, -0.263, 5.78],
          [0.373, 4.891, 34.87, -1.88, 0.843, 0.737, -0.254, 4.37],
        ]
  tips.forEach(([t, x, y, z, ax, ay, az, len], i) => {
    const o = at(x, y, z)
    shoot(s, line.getPoint(t), o, 0.137, {
      x: x * 0.14,
      rise: -0.948,
      z: 0.139,
      taper: 0.6,
      m: 17,
    })
    const dir = V(ax, ay, az).normalize(),
      g = frame(o, dir, i + 0.37)
    s.patch(
      40,
      33,
      (u, t) => {
        const a = -TAU * u + 0.574 * t,
          rib = 0.5 + 0.5 * cos(TAU * u * 6),
          v = bell(t)
        const r =
          0.038 +
          len * 0.156 * v ** 0.768 * (1.11 - 0.267 * t) * (0.951 + 0.065 * rib)
        const colour = gradient(
          '#647e3c',
          trumpet ? '#f9f3cf' : oriental ? '#fdb3c9' : '#ffae3c',
          0.178 + 0.711 * t + 0.114 * rib,
        )
        return [
          g.point(a, r, t * len, 0.263 * v),
          gradient(colour, '#779744', (1 - rib) ** 6 * (1 - 0.286 * t)),
          0.862,
        ]
      },
      1,
      true,
    )
    s.focus(g.at(0, len * 0.51), len * 0.365)
  })
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) => {
      const dir = polar(a, 1, 0.461 + 0.867 * t),
        lens =
          (trumpet ? 11.21 : oriental ? 10.37 : 8.461) *
          (1 - 0.412 * t) *
          (0.843 + 0.263 * noise(i + 21))
      leaf(
        s,
        o,
        dir,
        lens,
        lens * (oriental ? 0.157 : 0.111),
        '#193e25',
        '#75a44a',
        {
          roll: face(dir, V(0.02, 1, 0.363)),
          handle: 0.047,
          curve: 0.138,
          fall: 0.23,
          twist: 0.359 * sin(i * 5),
          sway: 0.068,
          fold: 0.169,
          shape: 0.866,
          skew: -0.166,
          n: 19,
          m: 36,
          texture: (x, t, y, rib) =>
            gradient(
              '#193b2a',
              '#76a23b',
              0.122 +
                0.362 * t +
                0.173 * y +
                0.23 * (1 - y) ** 12 +
                0.064 * cos(8 * PI * x),
            ),
        },
      )
    },
    0.05,
    0.598,
    trumpet ? -0.243 : oriental ? 2.74 : 3.161,
  )
  return s.finish()
}

// A corymb is wide without having a single shared centre. Each flower
// carries a pair of alternate whorls and a green keel underneath.
function star(b) {
  const { s, line, at, end } = stock(b, 38.3, 0.171, 0.314, -0.335, {
    dark: '#395d32',
    fresh: '#849d44',
    taper: 0.531,
    bend: 0.256,
  })
  const blooms = [
    [1, 0.314, 38.3, -0.335, -0.077, 0.946, 0.362],
    [0.308, -5.366, 33.56, 2.151, -0.621, 0.627, 0.511],
    [0.397, 4.888, 32.167, 1.016, 0.503, 0.751, 0.583],
    [0.491, 1.127, 34.664, -4.813, 0.255, 0.842, -0.571],
    [0.568, -3.612, 35.766, -3.643, -0.437, 0.788, -0.419],
    [0.607, -0.551, 34.886, 4.498, -0.137, 0.543, 0.823],
    [0.703, 4.339, 36.959, -0.876, 0.584, 0.788, 0.02],
    [0.741, -3.936, 37.167, 0.676, -0.574, 0.877, 0.342],
    [0.574, -1.978, 34.602, -5.211, -0.294, 0.9, -0.53],
    [0.636, 4.042, 35.315, 3.258, 0.481, 0.82, 0.393],
    [0.681, 3.69, 37.053, -3.67, 0.38, 0.939, -0.407],
    [0.769, 1.614, 37.74, 2.113, 0.296, 0.833, 0.338],
  ]
  blooms.forEach(([u, x, h, z, dx, dy, dz], k) => {
    const origin = line.getPoint(u),
      o = k ? at(x, h, z) : end
    const d = V(dx, dy, dz).normalize(),
      f = frame(o, d, k * gold)
    if (k) {
      const dir = toward(origin, o)
      shoot(s, origin, o, 0.081, {
        x: x * 0.17,
        z: z * 0.24,
        rise: -0.749,
        n: 7,
        m: 16,
        taper: 0.684,
        baseColor: '#567231',
        tipColor: '#91a749',
      })
      const e = frame(origin, dir)
      tepal(
        s,
        e,
        face(dir, V(x, 0, z)) + PI / 2,
        (t, x, y, v) => [
          0.074 + 0.74 * t,
          0.009 + t * 3.62,
          0.024 + 0.254 * v ** 0.63 * (1.45 - t),
        ],
        '#50792b',
        '#acb854',
        { m: 11, n: 7, cup: 0.43, kind: 5 },
      )
    }
    if (k > 7) {
      const R = 0.376 + 0.184 * noise(k + 3)
      s.patch(
        30,
        20,
        (u, t) => {
          const a = TAU * u,
            y = cos(3 * a - 0.583 * t),
            r = R * (0.044 + bell(t) ** 0.698) * (0.967 + 0.043 * y)
          const c = gradient('#63853d', '#f7fae7', 0.346 + 0.611 * t)
          return [
            f.point(-a, r, t * 1.814),
            gradient(c, '#5a8531', (0.5 + 0.5 * y) ** 2.1 * (1 - 0.352 * t)),
            0.874,
          ]
        },
        1,
        true,
      )
      s.focus(f.at(0, 0.785), 0.688)
      return
    }
    const R = 2.262 * (0.884 + 0.142 * noise(k + 54))
    oval(s, o, d, 0.297, 0.261, '#527e33', '#bbcf50', 5, 10, 6)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3 + 0.039 * sin(k + i)
      const top = i % 2,
        L = R * (top ? 0.887 : 1.004)
      const petal = (x, t, under) => {
        const v = bell(t),
          width =
            (0.024 + v ** 0.77 * (0.52 + 0.053 * top)) * (0.944 + 0.189 * t)
        const r = 0.066 + L * t,
          h =
            0.107 +
            t * (0.281 + top * 0.343 + 0.227 * noise(i + k * 7)) +
            0.164 * x * x * v -
            0.167 * v +
            0.023 * sin(6 * x + 3 * t) * v
        return f.point(
          a + 0.071 * t,
          r,
          h - (under ? 0.046 * v + 0.009 : 0),
          x * width,
        )
      }
      s.patch(12, 20, (u, t) => {
        const x = u * 2 - 1,
          y = abs(x)
        const c = gradient(
          '#849b31',
          '#fffef8',
          0.303 + 0.691 * Math.pow(t, 0.451) + 0.121 * y + 0.109 * bell(t),
        )
        return [
          petal(x, t, false),
          gradient(c, '#b8c17e', (0.5 + 0.5 * cos(11 * x)) * 0.072),
          0.539,
        ]
      })
      s.patch(
        5,
        14,
        (u, t) => {
          const x = (1 - 2 * u) * 0.302
          return [
            petal(x, t, true),
            gradient('#38632f', '#b9c969', 0.146 + t * 0.459 + abs(x) * 1.15),
            0.781,
          ]
        },
        5,
      )
      const sh = i % 2 ? 0.548 : 0.416
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => [
          0.211 + 0.161 * t + 0.129 * v,
          0.147 + t * sh,
          0.039 + 0.079 * v + 0.062 * (1 - t),
        ],
        '#d1c85a',
        '#fff8df',
        { n: 5, m: 8, kind: 4 },
      )
      oval(
        s,
        f.point(a, 0.374, 0.139 + sh),
        d,
        0.049,
        0.123,
        '#aca532',
        '#faca33',
        4,
        6,
        4,
      )
    }
    oval(
      s,
      f.at(0, 0.373),
      d,
      0.233,
      0.243,
      '#6d8c22',
      '#bed137',
      4,
      17,
      9,
      1,
      0,
      (q) => 1 + 0.071 * cos(q * 6),
    )
    stalk(s, f.at(0, 0.479), f.at(0, 0.817), 0.064, 0.029, '#a5b328', '#efdf89')
    s.focus(f.at(0, 0.313), R)
  })
  leaved(
    s,
    line,
    2,
    (o, i, t, a) => {
      const dir = V(i ? 0.514 : -0.728, 1, i ? 0.271 : -0.156)
      leaf(s, o, dir, 13.81 - t * 5.789, 0.583, '#35552e', '#74994b', {
        roll: face(dir, sky),
        curve: 0.143,
        fall: 0.254,
        twist: 0.529,
        handle: 0.151,
        fold: 0.246,
        n: 17,
        m: 39,
        texture: (x, t, y) =>
          gradient(
            '#234934',
            '#92b347',
            0.153 +
              0.354 * t +
              0.281 * y +
              0.091 * cos(x * PI * 4) +
              0.46 * (1 - y) ** 11,
          ),
      })
    },
    0.031,
    0.247,
  )
  return s.finish()
}

// Personate corolla. The tubular throat runs into a divided dorsal hood
// and a three-lobed lower lip, including the raised yellow palate.
function dragon(b, def) {
  const { s, end, at, line } = stock(b, 49.95, 0.183, 0.924, -0.071, {
    dark: '#415b28',
    fresh: '#a8aa4d',
    taper: 0.267,
    bend: 0.239,
    wave: 0.343,
  })
  for (let i = 0; i < 21; i++) {
    const u = 0.407 + 0.593 * (i / 20) ** 0.93
    const a = 1.195 + i * gold + 0.212 * sin(i * 4)
    const p = line.getPoint(u),
      ray = polar(a)
    const scale = 0.998 - 0.757 * (i / 20) ** 2 + 0.039 * sin(i * 5),
      d = polar(a, 1, 0.236 + 0.043 * i)
    const origin = along(p, polar(a, 1, 0.456 + 0.069 * i), 0.476 * scale)
    shoot(s, p, origin, 0.072 * scale, { n: 5, m: 3 })
    const dir = d.normalize(),
      fr = frame(origin, dir, face(dir, Y))
    calyx(s, origin, dir, 0.396 * scale, 0.645 * scale, 5, {
      out: 1.57,
      tip: '#839b3f',
    })
    const top = offset(
      p,
      ray.x * 1.48 * scale,
      0.429 + scale * 0.68,
      ray.z * 1.48 * scale,
    )
    sliver(
      s,
      p,
      top,
      fr.x,
      0.284 * scale,
      '#547135',
      '#91b537',
      V(0, -0.12, 0),
      5,
      8,
      0.04,
      4,
    )
    if (i >= 12) {
      bud(
        s,
        origin,
        dir,
        scale * 0.818,
        scale * 2.261,
        '#b24428',
        '#ffd2ad',
        a,
        { count: 5, over: 0.258 + (i - 12) * 0.074, n: 15, m: 13 },
      )
      continue
    }
    // One continuous lip and throat. Both dorsal lobes meet at the same
    // seam as the lower palate. The two raised pads are part of the skin.
    const low = gradient('#983037', '#d4573e', noise(i + 3)),
      high = gradient('#ff8e79', '#ffba8e', noise(i + 9))
    s.patch(
      58,
      51,
      (b, t) => {
        const q = b === 1 ? 0 : -TAU * b,
          x = cos(q),
          z = sin(q),
          y = abs(x),
          up = z >= 0
        const v = bell(t)
        const a = clamp((t - 0.441) / 0.559)
        const rim = a * a * (3 - 2 * a)
        const lobe = up
          ? (sin(q * 2) ** 2 + 0.017) ** 0.43
          : (sin(q * 3) ** 2 + 0.022) ** 0.4
        const section = up ? 1.039 : 0.949
        const tube = sin(PI * clamp(t / 0.737)) ** 1.271
        const lip = sin(a * PI * 0.83) ** 2
        const puff = exp(-16 * (t - 0.731) ** 2) * exp(-5.8 * x * x)
        const fold =
          0.023 * sin(19 * q + 4 * t + 0.424 * i) + 0.041 * cos(q * 5 + 3 * t)
        const depth =
          3.537 * t +
          0.064 * v +
          0.362 * tube +
          rim *
            (section * lobe +
              0.31 * (z * z + 0.011) ** 0.5 -
              0.368 * y ** 4 +
              fold)
        const w =
          0.192 +
          0.714 * t +
          0.365 * tube +
          (0.367 + 0.493 * lobe) * rim +
          0.094 * v * fold
        const shield = 0.197 + 0.67 * t + 0.472 * tube - 0.153 * lip
        const pad = up ? 0 : puff * z * z * (0.701 + 0.166 * cos(4 * PI * x))
        const mouth = up
          ? -0.44 * lip + 0.683 * t ** 8
          : 0.347 * lip - 0.766 * t ** 7
        const height =
          z * (shield + rim * (0.37 * lobe + 0.35 * fold)) -
          0.298 * tube +
          0.471 * t * t +
          mouth * abs(z) ** 1.69 +
          pad
        const edge = fr.at(scale * w * x, scale * depth, scale * height)
        const c = gradient(
          low,
          high,
          0.123 +
            0.488 * t +
            0.142 * tube +
            0.187 * rim +
            0.066 * sin(10 * q + 1.579 * t) +
            0.111 * abs(x),
        )
        const pale = gradient(
          c,
          '#ffdfb2',
          0.287 * t ** 4 + 0.153 * lobe * rim + fold,
        )
        return [
          edge,
          gradient(pale, '#ffd14c', pad * 1.38),
          0.687 - 0.165 * rim,
        ]
      },
      1,
      true,
    )
    s.focus(fr.at(0, 2.24 * scale), 2.03 * scale)
  }
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) => {
      const dir = polar(a, 0.92, 0.674 + t * 0.61)
      leaf(
        s,
        o,
        dir,
        8.38 - t * 3.872,
        1.161 - 0.34 * t,
        '#2f5426',
        '#81a836',
        {
          handle: 0.186,
          roll: face(dir, sky),
          curve: 0.046,
          fall: 0.141,
          twist: 0.413,
          fold: 0.151,
          shape: 0.81,
          n: 19,
          m: 34,
          texture: nerves('#254722', '#79a334', 9, 0.423, 0.086),
        },
      )
    },
    0.022,
    0.347,
    0.592,
  )
  return s.finish()
}
export function grow(b, def) {
  if (b.type === 187) return star(b)
  if (b.type === 188) return dragon(b, def)
  return lily(b, def)
}
