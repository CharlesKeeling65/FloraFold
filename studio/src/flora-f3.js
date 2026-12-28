import {
  V,
  Y,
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
  sqrt,
  mix,
} from './plant-kit.js'
import { face, sky, offset, along, held, toward } from './plant-axis.js'
import { tepal } from './plant-blooms.js'

// A head of small flowers is one target for picking and collision, even
// though each cup, scale or filament has a separate three-dimensional tip.
// Spiral spacing is measured on the receptacle, leaving its stem seat bare.
function heads(f, count, start, seed, emit) {
  for (let i = 0; i < count; i++) {
    const k = seed * 1007 + i
    const z = mix(start, 1, (i + 0.39 + 0.22 * noise(k)) / count)
    const a = gold * i + seed * 0.74 + 0.05 * noise(k + 4)
    const lateral = sqrt(1 - z * z)
    const d = f.ray(a, lateral, z)
    const w = f.ray(a + PI / 2)
    emit(d, w, a, z, lateral, k)
  }
}

// Fine lobes grow out of the same tube. Their alternating lengths stay
// legible at card magnification, without a billboard or a cutout texture.
function cup(s, o, d, r, h, a, b, seed, opt = {}) {
  const f = frame(o, d, seed)
  const {
    lobes = 5,
    spread = 0.7,
    depth = 0.23,
    neck = 0.32,
    rings = 4,
    flare = 0.6,
    kind = 1,
  } = opt
  s.patch(
    lobes * 2,
    rings,
    (u, t) => {
      const az = -TAU * u
      const tooth = 0.5 - 0.5 * cos(lobes * az)
      const w =
        r * (neck + spread * t ** 1.34 + flare * t ** 4 * (0.1 + tooth * 0.33))
      const y = h * t * (1 - depth * t ** 4 * (1 - tooth))
      return [
        f.point(az, w, y),
        gradient(a, b, 0.07 + 0.9 * t, 0.93 + 0.149 * tooth),
        0.79 - 0.263 * t,
      ]
    },
    kind,
    true,
  )
}

// Angular, pale-tipped spines along the divided blade, with the side veins
// running towards the lobes. Both Cirsium and Echinops share this leaf plan.
function spined(s, l, sites, base, edge, fine = false) {
  for (const [i, [node, az, rise, len, w]] of sites.entries())
    if (s.visible(i)) {
      const o = l.getPoint(node),
        d = polar(az, 1, rise).normalize()
      const f = frame(o, d, face(d, sky) + 0.37 * cos(3 * i))
      const lobes = fine ? 6 : 4
      const fold = fine ? 0.26 : 0.18
      const skin = (x, t) => {
        const a = abs(x),
          v = bell(t)
        const phase = lobes * t - 0.24 * a + (x < 0 ? 0.094 : 0)
        const wave = 0.5 + 0.5 * cos(TAU * phase)
        const tooth = (0.5 + 0.5 * cos(TAU * phase * 3)) ** 3
        const vein = wave ** 16
        const width =
          w *
          (0.016 +
            v ** 0.791 *
              ((fine ? 0.201 : 0.366) +
                (fine ? 0.735 : 0.57) * wave ** 1.72 +
                0.106 * tooth))
        const pos = f.at(
          x * width + len * 0.045 * v,
          len * (t + 0.048 * v * a * wave),
          len * (0.115 * v - 0.214 * t * t) +
            width * (fold * a * a + 0.135 * wave * a + 0.035 * vein),
        )
        return [
          pos,
          gradient(
            base,
            edge,
            0.142 + 0.262 * t + 0.23 * a + 0.32 * vein + 0.273 * (1 - a) ** 19,
            0.993 + 0.116 * a * tooth,
          ),
          0.766 - 0.139 * a,
        ]
      }
      s.patch(14, lobes * 24, (u, t) => skin(u * 2 - 1, t), 2)
      for (const side of [-1, 1])
        for (let j = 0; j < lobes; j++) {
          const t = (j + 0.24 - (side < 0 ? 0.094 : 0)) / lobes
          const point = skin(side, t)[0]
          const reach = 0.202 + 0.11 * bell(t)
          sliver(
            s,
            point,
            point
              .clone()
              .addScaledVector(f.x, reach * side)
              .addScaledVector(d, 0.238),
            f.z,
            0.034,
            edge,
            '#ded8b0',
            V(),
            2,
            2,
          )
        }
    }
}

function echinops(b) {
  const s = stem(b, 15, 0.194, '#5a6649', '#709984', 0.84),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(15),
      p(0.316, 22.46, 0.156),
      p(-0.37, 28.31, -0.336),
      p(0.42, 33.251, -0.125),
      p(0.94, 36.991, 0.119),
    ],
    0.162,
    0.109,
    '#5e7b66',
    '#829b92',
    9,
    28,
  )
  for (const [k, [t, x, y, z, r, count]] of [
    [1, 0.94, 36.991, 0.119, 1.94, 221],
    [0.382, -4.427, 32.177, 2.27, 1.582, 153],
    [0.463, 4.83, 30.437, -1.24, 1.278, 121],
  ].entries()) {
    const o = l.getPoint(t),
      q = p(x, y, z)
    const arm =
      k === 0
        ? l
        : wood(
            s,
            [
              o,
              o
                .clone()
                .lerp(q, 0.348)
                .add(V(0.127 * x, -0.191, 0.144)),
              o
                .clone()
                .lerp(q, 0.683)
                .add(V(0.133 * x, -0.131, 0.049)),
              q,
            ],
            0.098,
            0.087,
            '#65836d',
            '#74958b',
            7,
            16,
          )
    const axis = arm.getTangent(1),
      c = along(q, axis, 0.601 * r),
      f = frame(c, axis)
    oval(s, c, axis, 0.701 * r, 0.702 * r, '#475d59', '#889c9b', 5, 24, 14)
    heads(f, count, -0.965, k * 5, (d, side, angle, z0, w, key) => {
      const e = along(c, d, 0.663 * r),
        v = side.clone().cross(d)
      const tone = gradient('#50738a', '#97aeaa', noise(key))
      const height = r * (0.328 + 0.155 * noise(key + 52))
      for (const j of [-1, 1]) {
        const end = along(e, d, height * 0.914)
          .addScaledVector(side, 0.155 * j)
          .addScaledVector(v, 0.034)
        sliver(s, e, end, v, 0.099, tone, '#b5c9c8', V(), 5, 3)
      }
      const pale = gradient('#bdd0d4', '#fffdf1', 0.124 + 0.76 * noise(key + 7))
      cup(s, e, d, 0.131, height, tone, pale, key, {
        neck: 0.413,
        spread: 0.324,
        depth: 0.263,
        flare: 1.045,
      })
      if (z0 > 0.12 && noise(key + 31) > 0.34) {
        sliver(
          s,
          along(e, d, 0.737 * height),
          along(e, d, 1.169 * height),
          side,
          0.016,
          '#d5e1df',
          '#fffaf1',
          V(),
          4,
          2,
          0.791,
        )
      }
    })
    s.focus(c, r)
  }
  spined(
    s,
    l,
    [
      [0.076, 3.716, 0.46, 10.23, 1.539],
      [0.219, 0.508, 0.591, 8.048, 1.407],
      [0.328, 4.891, 0.431, 6.177, 1.053],
      [0.561, 2.97, 0.635, 5.034, 0.884],
    ],
    '#214338',
    '#8aada0',
    true,
  )
  return s.finish(0.812)
}

// Blue sea holly. The collar is arranged in two uneven stars, framing
// a narrow tapering cone. Each of the blue bracts has its own edge teeth.
function eryngium(b) {
  const s = stem(b, 15, 0.187, '#5a7457', '#637e79', 0.817),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(15),
      p(-0.392, 20.428, 0.113),
      p(0.338, 26.117, -0.448),
      p(0.052, 32.801, 0.18),
      p(-0.708, 37.821, 0.339),
    ],
    0.152,
    0.083,
    '#65867c',
    '#464f89',
    9,
    27,
  )
  const sites = [
    [1, -0.708, 37.821, 0.339, 1],
    [0.497, 4.58, 33.081, 1.79, 0.943],
    [0.357, -5.249, 30.589, 1.778, 0.823],
    [0.277, 2.199, 29.46, -3.917, 0.791],
    [0.74, -4.716, 35.471, -1.99, 0.643],
  ]
  for (const [i, [t, x, y, z, sc]] of sites.entries()) {
    const o = l.getPoint(t),
      q = p(x, y, z)
    const arm =
      i === 0
        ? l
        : wood(
            s,
            [
              o,
              o
                .clone()
                .lerp(q, 0.51)
                .add(V(0.196 * x, -0.451, 0.119 * z)),
              offset(q, -0.091 * x, -1.738, -0.054 * z),
              q,
            ],
            0.105,
            0.066,
            '#5d7e7d',
            '#475089',
            7,
            15,
          )
    const d = arm.getTangent(1),
      c = along(q, d, 1.058 * sc)
    oval(
      s,
      c,
      d,
      0.851 * sc,
      1.24 * sc,
      '#293463',
      '#7d86ab',
      5,
      18,
      14,
      0.967,
      i,
      (a, t, w, k) => 0.989 - 0.153 * k,
    )
    const f = frame(q, d, i * 1.35)
    for (let j = 0; j < 13; j++) {
      const upper = j > 7
      const a =
        (upper ? ((j - 8) * TAU) / 5 + 0.339 : (j * TAU) / 8) +
        0.084 * cos(j + i)
      const len =
        (upper ? 1.821 : 2.551) * (0.911 + 0.205 * noise(j * 3 + i)) * sc
      // Crescent section, glaucous midrib and four pairs of barbs.
      tepal(
        s,
        f,
        a,
        (t, x, absX, v) => {
          const notch =
            (1 - t) * 0.526 * (0.5 + 0.5 * cos(8 * PI * t)) ** 7 * absX
          const width =
            sc *
            (0.039 + (upper ? 0.356 : 0.543) * v ** 0.81 * (1 - t * 0.612)) *
            (1 + notch)
          return [
            0.041 + len * t + 0.843 * notch * sc,
            0.047 +
              len * ((upper ? 0.439 : 0.13) * t - 0.214 * v + 0.111 * t ** 6),
            width,
          ]
        },
        null,
        null,
        {
          n: 7,
          m: 41,
          kind: 5,
          bank: 0.16 * sin(j),
          cup: 0.43,
          turn: 0.085 * cos(j),
          paint: (x, t, y, rib) =>
            gradient(
              '#333269',
              '#93bbc7',
              0.081 + 0.383 * t + 0.313 * y + 0.33 * (1 - y) ** 6 + 0.089 * rib,
            ),
        },
      )
    }
    const crown = frame(c, d)
    heads(crown, 109, -0.899, i, (axis, side, a, z0, w, k) => {
      const e = crown.point(
        a,
        w * 0.783 * sc * (0.989 - 0.153 * z0),
        z0 * 1.154 * sc * (0.989 - 0.153 * z0),
      )
      const col = gradient('#625394', '#c3caeb', noise(k))
      const tip = along(e, axis, sc * (0.462 + 0.173 * noise(k + 9)))
      sliver(
        s,
        e,
        tip,
        side,
        0.123 * sc,
        '#373b74',
        col,
        axis
          .clone()
          .cross(side)
          .multiplyScalar(0.074 * sc),
        5,
        3,
      )
      cup(s, e, axis, sc * 0.116, 0.366 * sc, '#3c3978', col, k, {
        rings: 3,
        depth: 0.33,
        spread: 0.628,
      })
      if (z0 > 0.11 && noise(k + 4) > 0.52)
        sliver(
          s,
          e,
          along(e, axis, 0.539 * sc),
          side,
          0.012,
          '#6c6692',
          '#d7daf3',
          V(),
          4,
          2,
          0.789,
        )
    })
    s.focus(c, 1.443 * sc)
  }
  for (let i = 0; i < 4; i++)
    if (s.visible(i)) {
      const o = l.getPoint([0.063, 0.197, 0.319, 0.461][i]),
        az = [0.493, 3.209, 4.434, 1.724][i]
      const d = polar(az, 1, 0.469).normalize(),
        q = along(o, d, 1.094)
      stalk(s, o, q, 0.054, 0.047, '#416765', '#58858a', V(0, -0.12, 0), 6, 4)
      const f = frame(q, d, face(d, sky))
      for (let j = -2; j <= 2; j++) {
        const axis = d
          .clone()
          .multiplyScalar(cos(j * 0.473))
          .addScaledVector(f.x, sin(j * 0.473))
        blade(
          s,
          q,
          axis,
          (6.161 - 0.644 * i) * (1 - 0.185 * abs(j)),
          0.434 - 0.03 * i,
          '#264953',
          '#6e99a2',
          {
            curve: 0.139,
            fall: 0.21,
            roll: face(axis, sky) + 0.19 * j,
            twist: 0.348,
            fold: 0.41,
            n: 9,
            m: 42,
            shape: 0.889,
            outline: (t) =>
              0.024 +
              bell(t) ** 0.847 *
                (0.79 + 0.352 * (0.5 + 0.5 * cos(TAU * 6 * t)) ** 6),
          },
        )
      }
    }
  return s.finish(0.796)
}

// Cirsium. Imbricate scales cup the flower and finish in outward-facing
// spines. Magenta tubes split into fine, paler styles above them.
function thistle(b) {
  const s = stem(b, 16, 0.204, '#6f7148', '#6a8158', 0.835),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(16),
      p(-0.51, 22.678, 0.184),
      p(0.294, 28.136, -0.628),
      p(0.236, 33.54, -0.183),
      p(0.518, 37.156, 0.363),
    ],
    0.167,
    0.106,
    '#516742',
    '#7f8952',
    10,
    25,
  )
  for (const [i, [t, x, y, z, size]] of [
    [1, 0.518, 37.156, 0.363, 1],
    [0.431, -4.744, 31.06, 1.517, 0.872],
    [0.54, 4.762, 32.18, -1.114, 0.655],
  ].entries()) {
    const q = p(x, y, z),
      o = l.getPoint(t)
    const arm =
      i === 0
        ? l
        : wood(
            s,
            [
              o,
              o
                .clone()
                .lerp(q, 0.356)
                .add(V(x * 0.146, -0.494, 0.128)),
              o
                .clone()
                .lerp(q, 0.691)
                .add(V(0.165 * x, -0.273, 0.072)),
              q,
            ],
            0.126,
            0.089,
            '#617441',
            '#848651',
            8,
            14,
          )
    const d = arm.getTangent(1),
      f = frame(q, d)
    oval(
      s,
      f.at(0, 1.253 * size),
      d,
      1.409 * size,
      1.376 * size,
      '#32492f',
      '#65314b',
      5,
      26,
      16,
    )
    const dark = gradient('#445239', '#663948', noise(i + 42))
    for (let j = 0; j < 64; j++) {
      const t0 = j / 64,
        az = j * gold,
        level = 0.14 + t0 * 1.623
      const base = gradient('#36422e', '#8a4566', t0 * 0.73)
      tepal(
        s,
        f,
        az,
        (t, x, y, w) => {
          const h = level + t * (1.149 - 0.163 * t0)
          const r =
            1.402 * sqrt(clamp(1 - ((Math.min(2.13, h) - 1.253) / 1.376) ** 2))
          return [
            size * (r - 0.107 + 0.261 * t + 0.463 * t ** 4),
            size * (h - 0.352 * t ** 4),
            size * (0.013 + 0.324 * (1 - t ** 1.32)),
          ]
        },
        base,
        '#c6ae80',
        {
          n: 6,
          m: 10,
          kind: 5,
          turn: 0.087,
          cup: -0.37,
          paint: (x, t, y, rib) =>
            gradient(
              gradient(dark, base, t0),
              '#e5dbab',
              0.072 + 0.31 * y + 0.49 * t ** 4 + 0.068 * rib,
            ),
        },
      )
    }
    const count = i === 2 ? 76 : 206
    const centre = f.at(0, 2.14 * size)
    for (let j = 0; j < count; j++) {
      const k = j + i * 71,
        az = j * gold,
        y = sqrt((j + 0.31) / count)
      const h =
        (i === 2 ? 1.631 : 2.491) *
        size *
        (1 - 0.227 * y * y + 0.126 * noise(k))
      const e = f.point(az, 0.862 * y * size, 2.072 * size)
      const axis = f.ray(az, 0.794 * y, 1.517).normalize(),
        lf = frame(e, axis, az)
      const rose = gradient('#a52970', '#d676bf', noise(7 * k + 2)),
        pale = gradient('#df6db3', '#ffd9f3', noise(k) * 0.739)
      cup(s, e, axis, 0.118 * size, h * 0.819, rose, pale, az, {
        spread: 0.432,
        depth: 0.156,
        neck: 0.412,
        flare: 0.782,
        rings: 5,
      })
      const a = az * 0.352
      sliver(
        s,
        lf.at(0, h * 0.659),
        lf.point(a, 0.106 * size, h),
        lf.ray(a + PI / 2),
        0.023 * size,
        rose,
        pale,
        lf.ray(a, 0.078 * size),
        4,
        3,
        0.704,
      )
    }
    s.focus(centre, 2.051 * size)
  }
  spined(
    s,
    l,
    [
      [0.066, 0.153, 0.646, 10.95, 1.794],
      [0.191, 3.39, 0.568, 9.477, 1.656],
      [0.344, 5.112, 0.693, 7.419, 1.346],
      [0.523, 2.164, 0.467, 6.284, 1.143],
      [0.766, 4.241, 0.887, 4.91, 0.733],
    ],
    '#23432c',
    '#9ba663',
  )
  return s.finish(0.811)
}

// Green Trick. Several uneven tufts fill each part of the cushion. The
// blades lean with their tuft and have a short curl at the very end.
function greenTrick(b) {
  const s = stem(b, 16, 0.208, '#526838', '#759553', 0.904),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(16),
      p(0.129, 20.461, -0.033),
      p(-0.301, 25.674, 0.253),
      p(-0.04, 30.62, 0.289),
      p(0.184, 33.84, 0.547),
    ],
    0.179,
    0.143,
    '#547439',
    '#89a453',
    10,
    21,
  )
  const d = l.getTangent(1),
    o = l.getPoint(1),
    c = along(o, d, 0.775),
    f = frame(c, d)
  const g = frame(o, d)
  for (let j = 0; j < 14; j++) {
    const a = gold * j
    tepal(
      s,
      g,
      a,
      (t, x, y, v) => [
        0.033 + 2.591 * t,
        0.899 * t - 0.953 * v,
        0.014 + 0.348 * v ** 0.869,
      ],
      '#324c19',
      '#6e9c28',
      { n: 6, m: 12, kind: 5, bank: 0.23, turn: 0.132 },
    )
  }
  oval(s, c, d, 2.243, 1.752, '#315416', '#789324', 5, 32, 15)
  heads(f, 214, -0.88, 13, (q, side, az, z, w, k) => {
    const y = q.clone().cross(side)
    const green = gradient('#214425', '#5b802b', noise(k))
    const reach = 3.154 + 0.497 * noise(k + 3)
    const drift = 0.175 * cos(az * 5 + z)
    for (let j = 0; j < 12; j++) {
      const phase = j * gold,
        r = 0.157 * sqrt(j + 0.75)
      const t = q
        .clone()
        .addScaledVector(side, 0.346 * r * cos(phase))
        .addScaledVector(y, 0.346 * r * sin(phase))
        .normalize()
      const a = along(c, t, 1.411).addScaledVector(d, -0.33 * z)
      const b = along(c, t, reach + 0.418 * noise(k * 13 + j))
        .addScaledVector(d, -0.652 * z)
        .addScaledVector(side, drift + 0.19 * cos(phase))
        .addScaledVector(y, 0.188 * sin(phase))
      const bend = side
        .clone()
        .multiplyScalar(0.182 * sin(k + j))
        .addScaledVector(y, 0.172 * cos(k + j * 5))
      const seam = side
        .clone()
        .multiplyScalar(cos(phase))
        .addScaledVector(y, sin(phase))
      const tip = gradient(
        '#628620',
        '#c3d85b',
        clamp(0.127 + 0.197 * z + 0.681 * noise(k + j)),
      )
      sliver(
        s,
        a,
        b,
        seam,
        0.083 + 0.037 * noise(k - j),
        green,
        tip,
        bend,
        5,
        5,
        0.085,
      )
    }
  })
  s.focus(c, 3.461)
  for (let i = 0; i < 5; i++)
    if (s.visible(i)) {
      const q = l.getPoint([0.045, 0.217, 0.391, 0.534, 0.663][i])
      const a = [0.314, 2.174, 0.441, 1.896, 0.171][i]
      for (let j = 0; j < 2; j++) {
        const axis = polar(a + j * PI, 1, 0.627 + 0.054 * i).normalize()
        const len = 8.927 - 0.877 * i + 0.39 * j
        blade(s, q, axis, len, 0.59 - 0.04 * i, '#335a2f', '#789a49', {
          roll: face(axis, sky) + 0.33 * j,
          curve: 0.127,
          fall: 0.299,
          twist: 0.415 - 0.021 * i,
          n: 10,
          m: 26,
          fold: 0.466,
          shape: 0.837,
          skew: -0.086,
        })
      }
    }
  return s.finish(0.846)
}

// Golden drumstick: closely packed capitula sit on a woolly leafless
// scape. Each small floret has a darker pocket and five raised yellow teeth.
function craspedia(b) {
  const s = stem(b, 16, 0.144, '#868242', '#999853', 0.813),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(16),
      p(-0.15, 21.629, -0.023),
      p(-0.078, 27.415, 0.278),
      p(0.31, 32.192, 0.153),
      p(0.572, 35.729, 0.018),
    ],
    0.119,
    0.093,
    '#73814e',
    '#ae9d50',
    11,
    27,
  )
  const o = l.getPoint(1),
    d = l.getTangent(1),
    c = along(o, d, 1.533),
    f = frame(c, d)
  oval(s, c, d, 1.65, 1.606, '#af6322', '#f0ae21', 5, 32, 24)
  for (let i = 0; i < 23; i++) {
    const a = i * gold
    sliver(
      s,
      o,
      f.point(a, 0.642, -1.542 + 0.086 * noise(i)),
      f.ray(a + PI / 2),
      0.098,
      '#87702c',
      '#d2972d',
      f.ray(a, 0.03, -0.12),
      5,
      4,
    )
  }
  heads(f, 572, -0.983, 17, (axis, side, a, z, w, k) => {
    const e = f.point(a, 1.623 * w, 1.567 * z)
    const h = 0.221 + 0.131 * noise(k + 73)
    const tone = gradient('#c8750b', '#e6a019', noise(k * 41))
    const sun = gradient('#efa816', '#ffe45b', noise(k + 3))
    cup(s, e, axis, 0.146, h, tone, sun, k, {
      depth: 0.31,
      spread: 0.644,
      neck: 0.311,
      flare: 0.576,
      rings: 5,
    })
    const anther = along(e, axis, 0.699 * h)
    oval(s, anther, axis, 0.073, 0.091, tone, '#ffc121', 4, 5, 3)
    if (noise(k + 1) > 0.461)
      sliver(
        s,
        anther,
        along(e, axis, h + 0.048),
        side,
        0.022,
        '#df8315',
        '#ffe27b',
        V(),
        4,
        2,
        0.53,
      )
  })
  s.focus(c, 1.894)
  return s.finish(0.851)
}

// Statice bears one-sided combs of papery calyces. Thin green wings run
// down each jointed arm. Only some of the calyces carry a fresh white flower.
function statice(b) {
  const s = stem(b, 15, 0.207, '#59633a', '#84914a', 0.806),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(15),
      p(-0.337, 19.174, 0.317),
      p(0.419, 25.046, -0.08),
      p(-0.659, 30.156, -0.561),
      p(0.12, 33.82, 0.387),
      p(0.438, 38.59, 0.118),
    ],
    0.166,
    0.074,
    '#4a7438',
    '#809454',
    8,
    29,
  )
  function wing(path, a, w, n) {
    s.patch(
      3,
      n,
      (u, t) => {
        const o = path.getPoint(t),
          f = frame(o, path.getTangent(t), a)
        const w1 = w * (0.423 + 0.647 * bell(t) ** 0.527 + 0.098 * cos(19 * t))
        return [
          f.at(w1 * u, 0, w1 * 0.192 * u ** 2),
          gradient('#446726', '#92a052', u * 0.71 + 0.17 * t),
          0.841 - 0.25 * u,
        ]
      },
      5,
    )
  }
  for (let j = 0; j < 3; j++) wing(l, (TAU * j) / 3, 0.387, 38)
  for (const [i, [t, x, y, z]] of [
    [0.261, -6.98, 30.856, 1.506],
    [0.368, 6.107, 32.527, 2.914],
    [0.491, 3.129, 35.283, -4.471],
    [0.602, -4.37, 36.524, -2.11],
    [0.709, 0.128, 36.91, 3.568],
    [0.844, 0.438, 38.59, 0.118],
  ].entries()) {
    const o = l.getPoint(t),
      q = p(x, y, z)
    const arm =
      i === 5
        ? l
        : wood(
            s,
            [
              o,
              o
                .clone()
                .lerp(q, 0.426)
                .add(V(x * 0.147, -0.77, z * 0.152)),
              offset(q, -0.077 * x, -2.211, 0.092),
              q,
            ],
            0.124,
            0.067,
            '#527637',
            '#93914e',
            6,
            15,
          )
    if (i < 5)
      for (let a = 0; a < 2; a++) wing(arm, PI * a + 0.419 * i, 0.211, 16)
    const start = i === 5 ? 0.881 : 0.671
    for (let j = 0; j < 5; j++) {
      const key = i * 41 + j
      const angle = gold * j + i * 1.117
      const node = arm.getPoint(start + ((1 - start) * j) / 4)
      const v = polar(
        angle,
        j === 4 ? 0.912 : 2.381 + 0.583 * noise(key),
        1.659 - 0.077 * j,
      )
      const tip = node.clone().add(v)
      const axis = v.clone().normalize()
      const bend = axis.clone().cross(Y).multiplyScalar(0.341)
      const twig = stalk(
        s,
        node,
        tip,
        0.059,
        0.029,
        '#728536',
        '#886736',
        bend,
        5,
        7,
      )
      const tint = gradient('#572d85', '#7745a1', noise(key + 57))
      for (let k = 0; k < 7; k++) {
        const az =
          angle + (k % 2 === 0 ? 1.327 : -1.182) + 0.319 * noise(key + k)
        const root = twig.getPoint(0.249 + 0.124 * k),
          d = polar(az, 0.451, 1).addScaledVector(axis, 0.317).normalize()
        const e = along(root, d, 0.163)
        const size = 0.915 + 0.194 * noise(key * 13 + k)
        const f = frame(e, d, k)
        oval(s, e, d, 0.163, 0.298, '#506036', '#a07759', 5, 7, 4)
        const lip = gradient('#ac73d6', '#ecccf9', noise(key + 2 * k) * 0.837)
        s.patch(
          20,
          8,
          (u, t) => {
            const a = -u * TAU,
              ridge = 0.5 - 0.5 * cos(5 * a)
            const tooth = 0.5 + 0.5 * cos(10 * a)
            const y =
              size *
              (0.196 +
                0.568 * t +
                0.107 * t ** 3 * ridge +
                0.052 * t ** 3 * tooth)
            const w =
              size *
              (0.093 + 0.112 * t + 0.175 * t ** 3) *
              (0.9 + 0.105 * ridge + 0.073 * tooth)
            return [
              f.point(a, w, y),
              gradient(
                tint,
                lip,
                0.117 + 0.552 * t + 0.232 * ridge + 0.177 * tooth * t,
              ),
              0.735 - 0.34 * t,
            ]
          },
          5,
          true,
        )
        if (noise(17 * key + k) > 0.509) {
          const centre = f.at(0, 0.719 * size)
          cup(s, centre, d, 0.168, 0.281, '#d6c99b', '#fffaf5', az, {
            rings: 4,
            spread: 0.981,
            flare: 0.544,
            neck: 0.235,
            depth: 0.352,
          })
          oval(
            s,
            f.at(0, 0.719 * size + 0.134),
            d,
            0.072,
            0.099,
            '#a88532',
            '#ffdf8f',
            4,
            6,
            4,
          )
        }
      }
      s.focus(twig.getPoint(0.434).add(V(0, 0.751, 0)), 0.687)
      s.focus(twig.getPoint(0.87).add(V(0, 0.714, 0)), 0.684)
    }
  }
  for (let i = 0; i < 2; i++)
    if (s.visible(i)) {
      const d = polar(i ? 3.41 : 0.464, 0.74, 1)
      blade(
        s,
        l.getPoint(i ? 0.186 : 0.051),
        d,
        i ? 5.33 : 7.256,
        0.552,
        '#4e732c',
        '#99a455',
        {
          roll: face(d, sky),
          twist: 0.316,
          curve: 0.078,
          fall: 0.152,
          n: 10,
          m: 22,
          outline: (t) => bell(t) ** 0.831 * (0.819 + 0.253 * sin(19 * t)),
        },
      )
    }
  return s.finish(0.821)
}

// Astilbe. The tapered panicle is built along an inclined rachis, with
// progressively shorter secondary plumes, pale styles and unwinding buds.
function astilbe(b) {
  const s = stem(b, 15, 0.197, '#663f2b', '#8d5c41', 0.802),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(15),
      p(-0.412, 21.066, 0.14),
      p(-0.937, 26.647, -0.22),
      p(-0.423, 32.618, -0.426),
      p(0.972, 37.17, 0.117),
      p(4.677, 41.822, 0.473),
    ],
    0.153,
    0.032,
    '#734332',
    '#c58184',
    9,
    32,
  )
  for (let i = 0; i < 28; i++) {
    const t = i / 27,
      a = i * gold + 0.353
    const node = l.getPoint(0.352 + 0.642 * t)
    const height = 8.257 * (1 - t) ** 0.839 + 0.613
    const dir = polar(a, 0.689 - 0.352 * t, 1)
      .add(V(0.272 * t, 0, -0.061))
      .normalize()
    const q = along(node, dir, height * (0.913 + 0.138 * noise(i)))
    const arc = stalk(
      s,
      node,
      q,
      0.059 - 0.022 * t,
      0.018,
      '#93514e',
      '#d77f91',
      polar(a, 0.294 * (1 - t), -0.379 * (1 - t)),
      5,
      9,
    )
    const f = frame(node, dir)
    const count = Math.round(32 - 21 * t)
    for (let j = 0; j < count; j++) {
      const u = j / (count - 1),
        k = i * 53 + j
      const e = arc.getPoint(0.081 + 0.902 * u)
      const a1 = gold * j + a
      const axis = f.ray(a1, 1.28, 1.097).normalize()
      const len =
        0.218 +
        (0.893 - 0.556 * t) * (1 - 0.761 * u) * (0.537 + 0.713 * noise(k))
      const end = along(e, axis, len)
      sliver(
        s,
        e,
        end,
        f.ray(a1 + PI / 2),
        0.032,
        '#a05853',
        '#d39087',
        V(),
        3,
        2,
        0.691,
      )
      const base = gradient('#8a3149', '#db798c', noise(k + 5))
      const color = gradient('#e47994', '#ffe9dd', 0.132 + 0.774 * noise(k))
      const side = f.ray(a1 + PI / 2)
      const size = 0.147 + 0.095 * noise(k * 21)
      if (i > 23 || j > count - 3)
        oval(s, end, axis, 0.091, 0.169, base, color, 1, 6, 4)
      else {
        cup(s, along(end, axis, -0.087), axis, size, 0.338, base, color, k, {
          spread: 0.87,
          neck: 0.34,
          depth: 0.421,
          rings: 3,
        })
        for (const l of [-1, 1]) {
          const tip = along(end, axis, 0.394).addScaledVector(side, 0.145 * l)
          sliver(s, end, tip, side, 0.022, base, '#fce2d7', V(), 4, 2, 0.57)
          sliver(
            s,
            along(e, axis, 0.523 * len),
            along(end, axis, 0.104).addScaledVector(side, 0.296 * l),
            dir,
            0.093,
            '#ba6273',
            color,
            V(),
            1,
            2,
            0.17,
          )
        }
      }
    }
    s.focus(arc.getPoint(0.463), 0.792 - 0.201 * t)
    if (i < 21) s.focus(arc.getPoint(0.852), 0.518)
  }
  for (let i = 0; i < 3; i++)
    if (s.visible(i)) {
      const node = l.getPoint(0.059 + 0.094 * i),
        az = [0.293, 3.497, 5.239][i]
      const d = polar(az, 1, 0.388 + 0.127 * i).normalize(),
        f = frame(node, d, face(d, sky))
      const e = along(node, d, 6.341 - i * 0.791)
      const axis = stalk(
        s,
        node,
        e,
        0.085,
        0.041,
        '#8c4835',
        '#6a733c',
        V(0, 0.288, 0.066),
        6,
        9,
      )
      for (let j = 0; j < 7; j++) {
        const j0 = Math.floor(j / 2),
          a = j === 6 ? 0 : (j % 2 ? 1 : -1) * (1.031 - j0 * 0.128)
        const ax = d
          .clone()
          .multiplyScalar(cos(a))
          .addScaledVector(f.x, sin(a))
          .normalize()
        leaf(
          s,
          axis.getPoint(j === 6 ? 1 : 0.368 + 0.227 * j0 + 0.029 * (j % 2)),
          ax,
          j === 6 ? 4.261 : 3.572 - j0 * 0.313,
          0.812 - 0.059 * i,
          '#213e21',
          '#6f904c',
          {
            handle: 0.291,
            petiole: 0.035,
            n: 10,
            m: 41,
            edge: 0.124,
            teeth: 10,
            shape: 0.764,
            curve: 0.118,
            fall: 0.143,
            twist: 0.152,
            roll: face(ax, sky) + 0.142 * sin(j),
          },
        )
      }
    }
  return s.finish(0.834)
}

// Florist's silver wattle. Rosettes of filament tips are seated on a gold
// cushion. The five removable sprays are twice pinnate down to leaflet pairs.
function mimosa(b) {
  const s = stem(b, 16, 0.151, '#796047', '#7f7656', 0.813),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(16),
      p(-0.533, 22.091, 0.103),
      p(0.248, 27.536, -0.198),
      p(-0.927, 33.959, -0.623),
      p(0.091, 38.721, -0.15),
      p(2.41, 43.518, 0.56),
    ],
    0.129,
    0.041,
    '#655340',
    '#a5a354',
    8,
    27,
  )
  for (let i = 0; i < 11; i++) {
    const a = gold * i + 0.316,
      t = i / 10
    const node = l.getPoint(0.273 + 0.576 * t)
    const armLength = 10.22 - 5.291 * t
    const d = polar(a, 0.999 - 0.551 * t, 1).normalize()
    const q = along(node, d, armLength)
    const arc = stalk(
      s,
      node,
      q,
      0.063,
      0.022,
      '#727347',
      '#b9a239',
      polar(a, 0.718, -0.714),
      5,
      12,
    )
    const f = frame(q, d, a)
    const bloom = gradient('#ce850a', '#f9c122', noise(i))
    for (let j = 0; j < 12; j++) {
      const k = 41 * i + j,
        az = gold * j + 0.413 * cos(i)
      const o = arc.getPoint(0.327 + j * 0.061)
      const axis = f.ray(az, 1, j === 11 ? 1.94 : 0.762).normalize()
      const c = along(o, axis, 0.593 + 0.741 * noise(k)),
        r = 0.389 + 0.111 * noise(k + 24)
      stalk(s, o, c, 0.029, 0.023, '#84944e', '#b99e31', V(), 4, 3)
      oval(
        s,
        c,
        axis,
        r * 0.87,
        r * 0.865,
        bloom,
        '#ffe17a',
        4,
        11,
        7,
        1,
        az,
        (a, t, v) => 1 + v * 0.126 * sin(21 * t + 5 * a),
      )
      const g = frame(c, axis, k * 0.271)
      heads(g, 27, -0.938, k, (v, w, a, z0, y, key) => {
        const tip = gradient('#f5bf16', '#ffe76a', noise(key))
        const end = along(c, v, r * (0.92 + 0.157 * noise(key + 62)))
        sliver(
          s,
          along(c, v, r * 0.606),
          end,
          w,
          0.058,
          bloom,
          tip,
          V(),
          4,
          2,
          0.324,
        )
      })
      if (j % 3 === 1) s.focus(c, r)
    }
  }
  for (let i = 0; i < 5; i++)
    if (s.visible(i)) {
      const node = l.getPoint([0.049, 0.139, 0.204, 0.377, 0.496][i])
      const az = [0.431, 3.436, 5.047, 2.531, 1.499][i]
      const d = polar(az, 1, 0.631 + 0.137 * i).normalize(),
        f = frame(node, d, face(d, sky) - 0.23)
      const count = 7 - i * 0.516
      const axis = stalk(
        s,
        node,
        along(node, d, 9.758 - i * 0.839),
        0.076,
        0.026,
        '#58805c',
        '#89a569',
        V(0, 0.853, 0.023),
        6,
        10,
      )
      for (let j = 0; j < count; j++)
        for (const side of [-1, 1]) {
          const t = j / count,
            a = side * (1.239 - 0.518 * t)
          const dir = d
            .clone()
            .multiplyScalar(cos(a))
            .addScaledVector(f.x, sin(a))
            .addScaledVector(f.z, 0.069 + 0.262 * sin(i - j))
            .normalize()
          const r = axis.getPoint(0.182 + 0.833 * t + 0.02 * side)
          const tip = along(
            r,
            dir,
            (3.191 - 0.18 * i) * (0.76 + 0.287 * bell(t)),
          )
          const mid = stalk(
            s,
            r,
            tip,
            0.027,
            0.014,
            '#305b44',
            '#779663',
            V(0, 0.09, 0),
            4,
            4,
          )
          const w = dir.clone().cross(f.z).normalize()
          for (let k = 0; k < 10; k++)
            for (const sign of [-1, 1]) {
              const origin = mid.getPoint(0.091 + 0.098 * k + 0.014 * sign)
              const end = along(origin, dir, 0.242).addScaledVector(
                w,
                sign * (0.346 + 0.127 * bell(k / 10)),
              )
              sliver(
                s,
                origin,
                end,
                dir,
                0.072,
                '#345f51',
                '#88ab8a',
                f.z.clone().multiplyScalar(0.072),
                2,
                2,
                0.347,
              )
            }
        }
    }
  return s.finish(0.845)
}

// Cristate celosia. The wide stalk ends in a rounded, convoluted crest.
// Tiny styles follow it all the way over the cap.
function celosia(b) {
  const s = stem(b, 16, 0.334, '#74472f', '#983b39', 0.84),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(16),
      p(-0.369, 22.189, -0.067),
      p(-0.687, 26.194, 0.229),
      p(0.067, 31.683, -0.092),
      p(0.129, 33.314, 0.144),
    ],
    0.279,
    0.464,
    '#75452d',
    '#ae3735',
    15,
    22,
  )
  const o = l.getPoint(1),
    axis = l.getTangent(1),
    f = frame(o, axis, -0.16)
  // Cover the transition from the round open stem ring to the flattened base.
  oval(
    s,
    f.at(0, 0.107),
    axis,
    0.492,
    0.684,
    '#903930',
    '#771936',
    5,
    17,
    12,
    0.913,
    -0.16,
  )
  // The flared stalk fattens into a continuous velvet crown. Around the
  // shoulder the ribs turn through 90 degrees, running across the crown
  // instead of ending in a row of points along a thin upper edge.
  function fabric(u, t) {
    const a = TAU * u,
      ca = cos(a),
      sa = sin(a)
    // A sub-millimetre polar ring keeps every normal well defined on GLB import.
    const base = clamp(t / 0.49),
      arc = clamp((t - 0.49) / 0.51) * PI * 0.4997
    const radial = cos(arc),
      rise = sin(arc)
    const flare = base * base * (2.53 - 1.53 * base)
    const x0 = (0.42 + 4.64 * flare) * radial * ca
    const z0 = (0.32 + 1.79 * flare) * radial * sa
    const y0 = 4.36 * base + 1.82 * rise
    const turn =
      0.78 * sin(1.47 * z0 + 0.48 * x0 + 0.47 * y0) +
      0.26 * cos(1.98 * z0 - 1.13 * x0 + 0.35 * y0)
    const wind = x0 + turn + 0.18 * sin(1.83 * x0 + 1.62 * z0 - 1.33 * y0)
    const phase = 4.06 * wind + 0.68 * sin(2.3 * z0 + 1.1 * x0)
    const groove = 0.5 + 0.5 * cos(phase)
    const cushion = (groove + 0.022) ** 0.39
    const micro =
      sin(11.73 * x0 + 6.58 * z0 + 0.51 * phase + 4.2 * y0) *
      cos(4.18 * x0 + 10.55 * y0 - 7.2 * z0)
    const full = base ** 2.2
    const relief =
      full *
      (0.926 * (cushion - 0.52) + 0.118 * sin(phase * 2.19) + 0.083 * micro)
    // Expand one radius per spoke, then bend the whole profile in
    // two shears. A pinched furrow cannot pass through the next spoke.
    const reach = 1 + (0.369 - 0.208 * (ca * radial) ** 4) * relief
    const x = x0 * reach,
      zFlat = z0 * reach
    const h = y0 + rise * relief
    const y =
      h +
      0.232 * sin(1.19 * x + 0.37 * zFlat) +
      0.154 * (cos(1.51 * zFlat - 0.9 * x) - 1) -
      0.045 * x * x
    const z =
      zFlat +
      clamp(y / 4.5) *
        (0.49 * sin(0.95 * x + 0.34 * y) + 0.21 * sin(2.17 * x + 0.976))
    const q = f.at(x, y, z)
    const warm = 0.5 + 0.5 * cos(9.3 * x0 + 0.7 * phase + 2.4 * y0 + 0.216 * z0)
    const silk = gradient(
      '#a60b39',
      '#fd526d',
      0.05 + 0.5 * cushion + 0.21 * rise + 0.092 * warm,
    )
    const low = gradient('#481529', '#ad1642', 0.14 + 0.46 * base + 0.12 * warm)
    return [
      q,
      gradient(
        low,
        silk,
        0.87 * full + 0.117 * base,
        0.52 + 0.46 * cushion + 0.085 * micro,
      ),
      0.97 - 0.239 * cushion,
    ]
  }
  s.patch(228, 94, fabric, 1, 'dome')

  for (let j = 0; j < 3380; j++) {
    const u = noise(3 * j + 0.127),
      t = 0.285 + 0.688 * noise(3 * j + 3.211)
    const [q, c] = fabric(u, t),
      [a] = fabric(u + 0.0012, t),
      [b] = fabric(u, t + 0.0021)
    const alongEdge = toward(q, a),
      up = toward(q, b),
      normal = alongEdge.clone().cross(up).normalize()
    const r = 0.036 + 0.096 * noise(j * 17)
    const high = along(q, up, r).addScaledVector(normal, -r * 0.797)
    sliver(
      s,
      q,
      high,
      alongEdge,
      0.054,
      c,
      gradient(c, '#ff8197', noise(2 * j) * 0.316),
      V(),
      1,
      2,
      0.431,
    )
  }
  for (let i = 0; i < 151; i++) {
    const a = gold * i,
      t = i / 151
    const c = f.at(
      (0.33 + 1.793 * t) * cos(a),
      2.196 * t,
      (0.237 + 0.558 * t) * sin(a),
    )
    const tip = along(c, axis, 0.648 + 0.351 * noise(i)).addScaledVector(
      f.ray(a),
      0.412 + 0.348 * noise(i * 2),
    )
    sliver(
      s,
      c,
      tip,
      f.ray(a + PI / 2),
      0.163,
      '#782f34',
      gradient('#c22639', '#ed9842', noise(i) * 0.649),
      V(),
      5,
      4,
    )
  }
  s.focus(f.at(0, 2.031), 2.146)
  for (let i = 0; i < 5; i++) {
    const u = (i + 0.426) / 10
    const [q] = fabric(u, 0.717),
      [other] = fabric(1 - u, 0.717)
    s.focus(q.lerp(other, 0.5), 1.821)
  }
  for (let i = 0; i < 5; i++)
    if (s.visible(i)) {
      const t = [0.064, 0.234, 0.407, 0.551, 0.683][i],
        o = l.getPoint(t)
      const d = polar(
        [0.361, 3.294, 4.876, 2.244, 0.813][i],
        1,
        0.827 + 0.11 * i,
      ).normalize()
      oval(s, along(o, d, 0.91), d, 0.074, 0.145, '#734737', '#774c36', 3, 7, 5)
      leaf(s, o, d, 11.397 - 1.187 * i, 1.859 - 0.199 * i, '#734737', null, {
        woodColor: '#78432b',
        petiole: 0.104,
        handle: 0.917,
        roll: face(d, sky) + 0.332 * sin(i),
        curve: 0.174,
        fall: 0.241,
        twist: 0.483,
        n: 24,
        m: 52,
        skew: -0.114,
        shape: 0.814,
        sway: 0.047,
        texture: (x, t, y, rib) => {
          const vein = gradient('#842738', '#b96553', 0.169 + 0.59 * t)
          const skin = gradient(
            '#341c26',
            '#537347',
            0.063 + 0.471 * t + 0.293 * y + 0.162 * rib,
          )
          return gradient(
            skin,
            vein,
            0.49 * (1 - y) ** 18 + 0.275 * y ** 16 + 0.092 * rib,
          )
        },
      })
    }
  return s.finish(0.859)
}

// Goldenrod: separate, curved, one-sided racemes of little daisies. The
// youngest tips stay green and become progressively more tightly closed.
function solidago(b) {
  const s = stem(b, 16, 0.152, '#63643a', '#668343', 0.804),
    p = held(s)
  const l = wood(
    s,
    [
      s.y(16),
      p(-0.216, 22.541, 0.126),
      p(0.364, 29.881, -0.196),
      p(1.691, 36.211, 0.181),
      p(1.217, 40.389, 0.413),
      p(0.319, 44.781, 0.826),
    ],
    0.122,
    0.039,
    '#557030',
    '#9aa247',
    8,
    28,
  )
  for (let i = 0; i < 18; i++) {
    const u = i / 17,
      t = 0.364 + 0.615 * u,
      az = i * gold + 0.341
    const o = l.getPoint(t),
      r = 8.714 * (1 - u) ** 0.817 + 0.497
    const tip = along(o, polar(az, 1, 0.727 + 0.32 * u).normalize(), r)
    const arc = wood(
      s,
      [
        o,
        along(o, polar(az, 0.371, 0.617), r),
        offset(tip, -0.183 * r * cos(az), 0.347 * r, -0.183 * r * sin(az)),
        offset(tip, 0, 0.228 * r),
      ],
      0.053,
      0.021,
      '#547634',
      '#ada321',
      5,
      11,
    )
    const count = Math.round(21 - 10 * u)
    for (let j = 0; j < count; j++) {
      const phase = j / (count - 1),
        k = i * 47 + j
      const angle = az + gold * j
      const node = arc.getPoint(0.159 + 0.839 * phase)
      const d = polar(
        angle,
        0.806 - 0.211 * u,
        0.659 + 0.457 * noise(k),
      ).normalize()
      const c = along(node, d, 0.511 + 0.503 * noise(k + 16))
      const end = along(c, d, -0.181)
      stalk(
        s,
        node,
        end,
        0.028,
        0.022,
        '#74882b',
        '#bca72c',
        V(0, -0.083, 0),
        4,
        3,
      )
      const early = j >= count - 3 || noise(k + 241) > 0.924
      const tone = gradient('#dea115', '#ffe249', 0.168 + 0.67 * noise(k))
      oval(
        s,
        end,
        d,
        early ? 0.122 : 0.166,
        0.196,
        '#607c25',
        early ? '#b5b33a' : '#d5a333',
        5,
        6,
        4,
      )
      if (early) oval(s, c, d, 0.11, 0.147, '#b2a931', tone, 1, 6, 4)
      else {
        const f = frame(c, d)
        const bore = gradient('#da7009', '#f9b519', noise(k + 4))
        oval(
          s,
          c,
          d,
          0.155,
          0.121,
          bore,
          tone,
          4,
          8,
          5,
          1,
          k,
          (a, t, w) => 1 + 0.122 * w * cos(5 * a + 13 * t),
        )
        for (let m = 0; m < 8; m++) {
          const a = (m * TAU) / 8 + k,
            len = 0.286 + 0.175 * noise(k * 37 + m)
          const tip = f.point(a, len, 0.116 + 0.157 * noise(k + m))
          sliver(
            s,
            f.point(a, 0.069, -0.086),
            tip,
            f.ray(a + PI / 2),
            0.082,
            tone,
            '#ffe766',
            f.ray(a, -0.041, 0.053),
            1,
            3,
            0.236,
          )
        }
      }
      if (j === 2 || j === Math.floor(count * 0.495) || j === count - 2)
        s.focus(c, 0.431)
    }
    sliver(
      s,
      o,
      along(o, polar(az, 0.134, 0.316), r),
      polar(az + PI / 2),
      0.115,
      '#486431',
      '#a1ab45',
      V(),
      5,
      5,
    )
  }
  for (let i = 0; i < 6; i++)
    if (s.visible(i)) {
      const az = 0.452 + i * gold,
        d = polar(az, 1, 0.711 + 0.109 * i).normalize()
      blade(
        s,
        l.getPoint(0.023 + 0.053 * i),
        d,
        9.381 - 0.419 * i,
        0.779 - 0.041 * i,
        '#295022',
        '#82a43e',
        {
          roll: face(d, sky) + 0.237 * cos(i),
          curve: 0.11,
          fall: 0.214,
          twist: 0.357,
          shape: 0.849,
          fold: 0.347,
          teeth: 12,
          edge: 0.091,
          n: 11,
          m: 48,
          skew: -0.153,
        },
      )
    }
  return s.finish(0.814)
}

export function grow(b, def) {
  switch (def.slug) {
    case 'echinops':
      return echinops(b)
    case 'statice':
      return statice(b)
    case 'astilbe':
      return astilbe(b)
    case 'eryngium':
      return eryngium(b)
    case 'green':
      return greenTrick(b)
    case 'thistle':
      return thistle(b)
    case 'mimosa':
      return mimosa(b)
    case 'craspedia':
      return craspedia(b)
    case 'celosia':
      return celosia(b)
    case 'solidago':
      return solidago(b)
    default:
      throw Error('Unknown spray ' + def.code)
  }
}
