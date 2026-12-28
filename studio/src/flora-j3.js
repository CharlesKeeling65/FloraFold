import {
  V,
  Y,
  PI,
  TAU,
  gold,
  sin,
  cos,
  abs,
  exp,
  min,
  max,
  clamp,
  noise,
  bell,
  gradient,
  frame,
  polar,
  stem,
  blade,
} from './plant-kit.js'
import { stock, leaved } from './plant-cut.js'

// Every vein, ivory streak and spot is drawn in the moving coordinate
// system of its own blade. Nothing floats above the surface or detaches
// when the stem is cut, rotated or exported as a mesh.
function castIron(b) {
  const ivory = b.type === 223,
    spots = b.type === 224
  const foot = spots ? 16.671 : ivory ? 16.985 : 17.278
  const s = stem(b, foot, 0.204, '#344426', '#768846', 0.768)
  const origin = s.y(foot)
  const L = spots ? 27.004 : ivory ? 29.733 : 30.138
  const W = spots ? 4.743 : ivory ? 5.11 : 5.212
  const k = b.type - 222
  const tilt = [0.064, -0.09, 0.141][k],
    bend = [0.87, 0.937, 1.096][k]
  const N = spots ? 128 : ivory ? 142 : 108,
    M = spots ? 348 : 183
  const pin = Array.from({ length: M + 1 }, () => [])
  if (spots) {
    // Index pinpricks by the few rows on the blade that touch their halo.
    for (let i = 0; i < 207; i++) {
      const t = 0.098 + 0.795 * noise(i + 78),
        x = (noise(i + 3.4) * 2 - 1) * 0.951
      const r = (0.049 + 0.133 * noise(153.96 + i) ** 2) * (1 - 0.285 * abs(x))
      const y = M * t,
        shape = 0.822 + 0.838 * noise(i + 0.971),
        h = (2.32 * r * shape * M) / L + 1
      const tint = gradient('#c1ca75', '#ffe898', noise(i + 71.7))
      for (
        let j = max(0, Math.floor(y - h));
        j <= min(M, Math.ceil(y + h));
        j++
      )
        pin[j].push({ x, t, r, shape, tint })
    }
  }
  s.patch(
    N,
    M,
    (u, t) => {
      const x = 2 * u - 1,
        y = abs(x),
        v = bell(t)
      const width =
        W *
        (0.021 +
          (1 - 0.062 * k) *
            v ** (0.594 - 0.042 * k) *
            (0.786 + 0.376 * t + 0.031 * sin(9 * t + k)))
      const yaw = tilt + 0.161 * sin(4.673 * t + 0.57 * k)
      const spine = origin
        .clone()
        .add(
          V(
            L * t * (tilt + 0.073 * v),
            L * (t - 0.068 * bend * t ** 5),
            L * (0.11 * t + 0.27 * bend * t ** 3.18),
          ),
        )
      const dir = V(
        yaw,
        1 - 0.34 * bend * t ** 4,
        0.11 + 0.859 * bend * t ** 2.18,
      ).normalize()
      const f = frame(
        spine,
        dir,
        (k === 1 ? -0.239 : 0.214) +
          (0.612 - 0.237 * k) * (t - 0.5) +
          0.192 * sin(6 * t + 1.19 * k),
      )
      const ribs =
        0.5 +
        0.5 * cos(TAU * (x * 11.983 + 0.144 * sin(5 * t + 3 * x) + 0.096 * t))
      const fine =
        0.5 + 0.5 * cos(TAU * (x * 22.615 + 0.234 * cos(4 * t - 7 * x)))
      const rim = y ** 8
      const vein = exp(-853 * x * x)
      const lift =
        width *
        (0.163 * y ** 1.65 -
          0.073 * vein +
          0.006 * ribs ** 4 +
          0.013 * x * sin(19 * t + 3 * k) +
          0.059 * y ** 3 * sin(15 * t + 5 * x + k))
      const pos = f.at(
        x * width * (1 + 0.018 * rim * sin(19 * t + 7 * x + k)),
        0,
        lift,
      )
      const green = spots ? '#133f29' : ivory ? '#335132' : '#0b3525'
      const edge = spots ? '#668349' : ivory ? '#8eab59' : '#5d833a'
      const light =
        0.883 +
        0.154 * ribs +
        0.061 * fine +
        0.118 * rim +
        0.066 * sin(7 * t - 5 * x + k)
      let c = gradient(
        green,
        edge,
        0.089 +
          0.279 * t +
          0.107 * y +
          0.196 * ribs ** 5 +
          0.074 * fine ** 4 +
          0.128 * rim,
        light,
      )
      if (ivory) {
        const a = x + 0.022 * sin(6 * t + 1.7 * x) + 0.009 * cos(19 * t + 5 * x)
        let streak = 0
        for (const [p, w, phase] of [
          [-0.832, 0.095, 1],
          [-0.467, 0.034, 5],
          [-0.391, 0.014, 3],
          [-0.152, 0.041, 2],
          [0.272, 0.135, 0],
          [0.516, 0.018, 1],
          [0.853, 0.041, 7],
        ]) {
          const spread =
            w * (1 + 0.358 * sin(6 * t + phase) + 0.161 * cos(t * 18 + phase))
          streak = max(streak, clamp((spread - abs(a - p)) * 46 + 0.42))
        }
        c = gradient(
          c,
          gradient('#b6c582', '#fff3c9', 0.414 + 0.383 * ribs + 0.135 * fine),
          streak * (0.759 + 0.194 * fine),
        )
      }
      if (spots) {
        let best = 0,
          pigment
        for (const dot of pin[Math.round(M * t)]) {
          const a = (width * (x - dot.x)) / dot.r,
            h = (L * (t - dot.t)) / (dot.shape * dot.r)
          const bloom = exp(-1.12 * (a * a + h * h))
          if (bloom > best) {
            best = bloom
            pigment = dot.tint
          }
        }
        if (best > 0.015) c = gradient(c, pigment, 1.38 * best ** 0.927)
      }
      c = gradient(c, '#cfd28a', 0.274 * vein + 0.073 * rim + 0.195 * t ** 17)
      return [pos, c, 0.756 - 0.168 * rim + 0.063 * ribs]
    },
    2,
  )
  return s.finish(spots ? 0.655 : ivory ? 0.623 : 0.594)
}

// Sweep a pleated blade through a sequence of measured arc lengths.
// The two axes of each section follow the tangent even past horizontal.
function ribbon(s, origin, params) {
  const { L, W, a, first, last, power, roll, spin, key, n, m, profile, style } =
    params
  const blade = [],
    roots = [origin]
  const arc = (t) => first + (last - first) * t ** power
  for (let i = 0; i <= m; i++) {
    const t = i / m,
      tilt = arc(t)
    const radial = polar(a),
      side = polar(a - PI / 2)
    const normal = radial
      .clone()
      .multiplyScalar(cos(tilt))
      .addScaledVector(Y, -sin(tilt))
    const angle = roll + spin * (t - 0.121 * sin(TAU * t))
    const x = side
      .clone()
      .multiplyScalar(cos(angle))
      .addScaledVector(normal, sin(angle))
    const z = normal
      .clone()
      .multiplyScalar(cos(angle))
      .addScaledVector(side, -sin(angle))
    const p = roots[i]
    const { w, cup, crease, flute, wave } = profile(t)
    const width = max(0.009, W * w)
    blade.push({ x, z, p, width, cup, crease, flute, wave })
    if (i < m) {
      const half = arc((i + 0.5) / m)
      roots.push(
        p
          .clone()
          .addScaledVector(radial, (L / m) * sin(half))
          .addScaledVector(Y, (L / m) * cos(half))
          .addScaledVector(side, (L / m) * 0.036 * sin(TAU * t + key)),
      )
    }
  }
  s.patch(
    n,
    m,
    (u, t) => {
      const row = blade[Math.round(t * m)]
      const q = 2 * u - 1,
        y = abs(q)
      const flutes =
        (0.5 + 0.5 * cos(n * 0.316 * PI * q + 0.418 * sin(4 * t + 1.4 * q))) **
        4
      const center = exp(-194 * q * q)
      const rib = (0.5 + 0.5 * cos(0.729 * n * PI * q + 0.36 * sin(6 * t))) ** 3
      const depth =
        row.cup * y ** 1.74 +
        row.crease * center +
        row.flute * flutes +
        row.wave * q * sin(16 * t + key)
      const p = row.p
        .clone()
        .addScaledVector(row.x, row.width * q)
        .addScaledVector(row.z, row.width * depth)
      const [colour, thickness] = style(q, y, t, flutes, center, rib, key)
      return [p, colour, thickness]
    },
    2,
  )
}
function orchid(b) {
  const s = stem(b, 16.248, 0.213, '#526334', '#81994a', 0.949)
  const blades = [
    // length, half width, direction, initial elevation, total bend and roll
    [27.868, 0.715, 3.668, 0.031, 0.786, 0.912],
    [25.901, 0.631, 0.425, 0.135, 1.618, 1.616],
    [24.194, 0.687, 2.893, 0.187, 1.832, 0.821],
    [22.371, 0.597, 5.996, 0.211, 2.183, 1.052],
    [21.635, 0.522, 2.267, 0.148, 2.187, 1.801],
  ]
  for (let i = 0; i < blades.length; i++) {
    if (i && !s.visible(i - 1)) continue
    const [L, W, a, first, last, roll] = blades[i],
      p = s.y(16.244 - i * 0.412).add(polar(a, 0.138))
    ribbon(s, p, {
      L,
      W,
      a,
      first,
      last,
      roll,
      power: 1.652,
      spin: (i % 2 ? -0.77 : 0.48) + 0.287 * cos(i),
      key: i + 3,
      n: 36,
      m: 143,
      profile: (t) => ({
        w: (0.046 + 0.962 * bell(t ** 0.924) ** 0.831) * (1 - 0.262 * t),
        cup: 0.267,
        crease: -0.132,
        flute: 0.016,
        wave: 0.073 * t,
      }),
      style: (x, y, t, r, c, f, k) => {
        const green = gradient(
          '#143c24',
          '#729139',
          0.176 +
            0.216 * t +
            0.217 * y +
            0.146 * r +
            0.08 * f +
            0.039 * sin(23 * x + k),
          0.836 + 0.138 * r + 0.136 * y,
        )
        return [
          gradient(green, '#abbe67', 0.177 * y ** 11 + 0.233 * c + 0.057 * t),
          0.743 + 0.097 * c,
        ]
      },
    })
  }
  return s.finish(0.618)
}

// Fine bear grass grows in a loose bundle. Keep a small core when
// trimming pairs of long streamers, so the stem still reads as grass.
function bear(b) {
  const s = stem(b, 15.464, 0.176, '#7d7e41', '#a1a45c', 0.913)
  for (let i = 0; i < 6; i++) {
    if (i && !s.visible(i - 1)) continue
    const count = i ? 2 : 3
    for (let j = 0; j < count; j++) {
      const k = i * 3 + j,
        a = i
          ? i * gold + (i === 2 || i === 4 ? 0.524 : 0.312) * j - 0.314
          : 0.553 + 2.11 * j
      const L = i ? 33.31 + 7.917 * noise(71 + k) : 38.56 + 1.5 * cos(j)
      const last = i ? 0.899 + 1.519 * noise(k + 283) : 0.412 + 0.413 * j
      const base = s.y(15.448 - 0.112 * i - 0.131 * j).add(polar(a, 0.134))
      ribbon(s, base, {
        L,
        W: 0.131 + 0.047 * noise(k),
        a,
        first: 0.028 + 0.026 * i,
        last,
        power: 1.547 + 0.515 * noise(k + 24),
        roll: 0.214 * sin(k),
        spin: 0.721 + 0.975 * cos(k + 3.64),
        key: k,
        n: 10,
        m: 121,
        profile: (t) => ({
          w:
            (0.971 - 0.394 * t - 0.536 * t ** 4) *
            (0.069 + 0.931 * clamp(t * 3.72)),
          cup: 0.246,
          crease: -0.146,
          flute: 0.021,
          wave: 0.053,
        }),
        style: (x, y, t, r, c, f, k) => {
          const green = gradient(
            '#415332',
            '#b8c461',
            0.161 +
              0.222 * cos(k) +
              0.243 * t +
              0.117 * r +
              0.133 * y +
              0.197 * c,
          )
          return [
            gradient(green, '#dda962', 0.778 * t ** 19 + 0.083 * f),
            0.721 + 0.119 * c,
          ]
        },
      })
    }
  }
  return s.finish(0.629)
}
function redStar(b, def) {
  const { s, line, end } = stock(b, 26.331, 0.293, -0.927, 0.583, {
    dark: '#522d28',
    fresh: '#954744',
    bend: 0.34,
    wave: 0.176,
    taper: 0.512,
  })
  const wine = (p, a, i) => {
    const L = 18.124 + 3.219 * noise(i + 95) + 1.171 * (i === 7)
    ribbon(s, p, {
      L,
      W: 1.312 + 0.427 * noise(78 + i),
      a,
      first: i === 7 ? 0.041 : 0.596 - 0.047 * i,
      last: i === 7 ? 0.54 : 2.038 - 0.179 * i,
      power: 1.594,
      roll: 0.228 * cos(i),
      spin: 0.686 * sin(i * 2 + 1),
      key: 31 * i + 2,
      n: 48,
      m: 132,
      profile: (t) => ({
        w: 0.044 + 0.942 * bell(t ** 0.693) ** 0.752 * (1.265 - 0.833 * t),
        cup: 0.274 - 0.183 * t,
        crease: -0.069,
        flute: 0.018,
        wave: 0.067 * bell(t),
      }),
      style: (x, y, t, r, c, f, k) => {
        const red = gradient(
          '#361e26',
          '#984553',
          0.083 +
            0.354 * t +
            0.121 * y +
            0.133 * r +
            0.109 * f +
            0.076 * cos(26 * x + k),
          0.917 + 0.156 * r + 0.074 * f + 0.091 * x + 0.068 * sin(11 * t + k),
        )
        const edge = gradient(
          '#cc685f',
          '#f59877',
          0.349 + 0.261 * sin(t * 7 + k),
        )
        return [
          gradient(
            red,
            edge,
            0.717 * y ** 23 +
              0.337 * c +
              0.206 * r ** 3 * y ** 2 +
              0.132 * t ** 11,
          ),
          0.82 - 0.154 * y,
        ]
      },
    })
  }
  wine(end, 1.642, 7)
  leaved(
    s,
    line,
    def.leaves,
    (p, i, t, a) => wine(p, a, i),
    0.309,
    0.893,
    -0.148,
  )
  return s.finish(0.642)
}
function swords(b) {
  const s = stem(b, 16.241, 0.239, '#536745', '#91a16a', 0.946)
  const blades = [
    [33.071, 1.355, 3.317, 0.038, 0.094, 1.203, 0.179],
    [28.616, 1.237, 0.179, 0.208, 0.318, 1.723, -0.228],
    [24.811, 1.247, 2.723, 0.288, 0.434, 1.754, -0.477],
    [21.968, 1.123, -0.394, 0.427, 0.576, 1.456, 0.296],
  ]
  for (let i = 0; i < blades.length; i++) {
    if (i && !s.visible(i - 1)) continue
    const [L, W, a, first, last, roll, spin] = blades[i]
    const p = s.y(16.197 - 0.413 * i).add(polar(a, 0.219))
    ribbon(s, p, {
      L,
      W,
      a,
      first,
      last,
      power: 2.676,
      roll,
      spin,
      key: 5 * i + 3,
      n: 56,
      m: 154,
      profile: (t) => ({
        w:
          0.038 +
          (0.907 + 0.183 * bell(t)) *
            (1 - 0.981 * t ** 5) *
            clamp(3.144 * t) ** 1.278,
        cup: 0.156,
        crease: 0.087,
        flute: 0.018,
        wave: 0.03,
      }),
      style: (x, y, t, r, c, f, k) => {
        const green = gradient(
          '#284c36',
          '#879f7f',
          0.239 +
            0.276 * t +
            0.143 * r +
            0.119 * f +
            0.114 * x +
            0.083 * sin(17 * x + k),
          0.866 + 0.095 * f + 0.067 * r,
        )
        const ridge = gradient(
          green,
          '#bfd5a1',
          0.211 * c + 0.153 * y ** 8 + 0.095 * (1 - t),
        )
        return [
          gradient(ridge, '#c09048', 0.256 * t ** 18),
          0.852 - 0.164 * y + 0.056 * r,
        ]
      },
    })
  }
  return s.finish(0.741)
}
export function grow(b, def) {
  switch (b.type) {
    case 222:
    case 223:
    case 224:
      return castIron(b)
    case 225:
      return orchid(b)
    case 226:
      return bear(b)
    case 227:
      return redStar(b, def)
    case 228:
      return swords(b)
  }
}
