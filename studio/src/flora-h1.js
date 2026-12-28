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
  min,
  mix,
  clamp,
  noise,
  bell,
  gradient,
  frame,
  polar,
  curve,
  stalk,
  oval,
  blade,
  leaf,
} from './plant-kit.js'
import { face, along } from './plant-axis.js'
import { tepal, calyx } from './plant-blooms.js'
import { stock, shoot, leaved, nerves } from './plant-cut.js'

// Seven cuts, each composed around its own receptacle. Leaves stay with
// their internode, even in the multi-headed button spray.
function foliage(s, line, def, aster = false) {
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) => {
      const k = i + def.type,
        size = (1 - 0.395 * t) * (0.881 + 0.228 * noise(k))
      const d = polar(a, 1, 0.228 + 0.332 * t).normalize()
      const tilt = face(d, V(0.09, 0.82, 0.49))
      if (aster) {
        leaf(s, o, d, 9.28 * size, 1.94 * size, '#234329', '#64934c', {
          handle: 0.74 * size,
          roll: tilt,
          sway: 0.061 * cos(k),
          curve: 0.151,
          fall: 0.091 + 0.166 * noise(k + 16),
          twist: sin(k) * 0.258,
          fold: 0.14,
          n: 14,
          m: 55,
          teeth: 16,
          edge: 0.103,
          skew: 0.086,
          texture: nerves('#28472b', '#73943b', 8, 0.46, 0.116),
        })
        return
      }
      const at = along(o, d, 1.25 * size),
        f = frame(at, d, tilt + 0.22 * sin(k))
      stalk(s, o, at, 0.074, 0.041, '#465738', '#6f8a44', V(0, -0.127, 0), 6, 5)
      s.patch(
        14,
        74,
        (u, v) => {
          const x = 2 * u - 1,
            y = abs(x)
          const q = v + 0.051 * sin(2 * v + 1.85 * k) * x * bell(v)
          const gap =
            0.469 * exp(-(((q - 0.331) / 0.044) ** 2)) +
            0.62 * exp(-(((q - 0.626) / 0.046) ** 2)) +
            0.237 * exp(-(((q - 0.807) / 0.029) ** 2))
          const blade =
            0.78 + 0.129 * sin(q * 5.62 * PI - 0.51) + 0.053 * sin(33 * q)
          const teeth =
            (0.8 + 0.2 * sin(19 * q)) *
            (0.5 + 0.5 * sin(q * TAU * 16 - 0.51 * x + 0.193 * sin(33 * v)))
          const w =
            (0.006 + bell(v) ** 0.55 * (blade - gap * 0.749 + 0.113 * teeth)) *
            3.24 *
            size
          const h =
            7.971 * size * (v + 0.178 * bell(v) ** 0.83 * y ** 1.31) +
            0.19 * y * sin(24 * q)
          const r = 0.201 * sin(k * 7.1) * v
          const z =
            (0.136 * bell(v) - 0.218 * v * v) * 8 * size +
            (0.14 + 0.06 * cos(12 * q)) * w * y ** 2 +
            w * r * x +
            0.087 * teeth * y ** 4
          const p = f.at(w * x + 0.37 * sin(k) * bell(v), h, z)
          const vein =
            (0.5 + 0.5 * cos((q * 3.23 - 0.13 * y + 0.331) * TAU)) ** 19
          const c = gradient(
            '#1c3929',
            '#689644',
            0.071 +
              0.571 * v +
              0.074 * y +
              0.167 * vein +
              0.043 * teeth +
              0.24 * (1 - y) ** 22,
          )
          return [p, c, 0.82 - 0.23 * y]
        },
        2,
      )
    },
    0.041,
    aster ? 0.775 : def.type === 173 ? 0.345 : 0.643,
    def.type === 173 ? 4.39 : 3.02 + 0.161 * sin(def.type),
  )
}
function bed(s, root, d, R, hue, level = 1) {
  const f = frame(root, d)
  calyx(s, root, d, R * 0.31, R * 0.19, 13, {
    base: '#394225',
    tip: '#7b963d',
    out: 1.55,
    steps: 6,
  })
  for (let k = 0; k < 18; k++) {
    const a = k * gold
    tepal(
      s,
      f,
      a,
      (t, x, y, v) => [
        R * (0.08 + 0.481 * t),
        R * (0.029 + 0.109 * t - 0.061 * v),
        R * (0.007 + 0.108 * v ** 0.78),
      ],
      '#475926',
      '#779449',
      { n: 5, m: 7, kind: 5, cup: 0.34, turn: 0.09 },
    )
  }
  oval(
    s,
    f.at(0, R * 0.123),
    d,
    0.401 * R,
    0.196 * R,
    '#737537',
    hue,
    4,
    22,
    13,
  )
  s.focus(f.at(0, R * 0.426), R * level)
  return f
}
// Spoon-like florets emerge below the equator of a spherical head and
// curl towards the crown. The outermost ring folds back over the calyx.
function pompon(s, root, d, R, small = false, phase = 0) {
  const f = frame(root, d, phase)
  const cream = small ? '#f9d545' : '#e4ed91'
  const o = f.at(0, 0.84 * R)
  const crown = frame(o, d, phase)
  calyx(s, root, d, 0.337 * R, 0.26 * R, small ? 8 : 15, { out: 1.13 })
  oval(
    s,
    o,
    d,
    0.606 * R,
    0.636 * R,
    '#62732d',
    cream,
    4,
    small ? 13 : 22,
    small ? 9 : 16,
  )
  s.focus(o, R)
  const count = small ? 92 : 358
  for (let k = 0; k < count; k++) {
    const u = (k + 0.83) / count,
      a = k * gold + phase + 0.068 * sin(k)
    const angle = Math.acos(1 - u * 1.858)
    const bright = gradient(
      small ? '#df8820' : '#85ae3b',
      cream,
      0.171 + 0.74 * bell(0.82 * u) + 0.146 * noise(k + 95),
    )
    const size = R * (0.936 + 0.067 * noise(k) + 0.021 * sin(9 * a))
    const tube = R * (small ? 0.195 : 0.112) * (0.75 + 0.29 * noise(k + 32))
    tepal(
      s,
      crown,
      a,
      (t, x, y, v) => {
        const q = angle + (0.181 + 0.104 * u) * (1 - t) - 0.178 * t * t
        const length =
          size * (0.48 + 0.52 * t + 0.046 * bell(0.65 * t)) -
          0.045 * size * y * y * t
        return [
          length * sin(q),
          length * cos(q),
          tube * (0.106 + 0.817 * v ** 0.637 + 0.24 * t),
          tube * 0.113 * v,
        ]
      },
      null,
      null,
      {
        n: small ? 5 : 8,
        m: small ? 7 : 12,
        cup: 0.481,
        turn: 0.089,
        bank: 0.15,
        ripple: 0.072,
        paint: (x, t, y, vein) =>
          gradient(
            small ? '#a66416' : '#5e7e2c',
            bright,
            0.26 + 0.67 * t + 0.082 * vein + 0.136 * y,
            0.928 + 0.082 * t + 0.073 * y ** 3,
          ),
      },
    )
  }
}
function incurved(s, root, d, R) {
  const f = bed(s, root, d, R, '#bd7d23')
  for (let j = 0; j < 12; j++) {
    const v = j / 11,
      count = 29 - j * 2
    for (let k = 0; k < count; k++) {
      const seed = j * 53 + k,
        a = (k * TAU) / count + j * gold + 0.026 * cos(seed)
      const phi = (1 - v) * 1.895 + 0.072
      const radius = R * (0.936 + 0.086 * noise(seed + 5)) * sin(phi)
      const high = R * (0.367 + 0.831 * cos(phi) + 0.11 * noise(seed + 71))
      const width = R * (0.156 - 0.111 * v)
      tepal(
        s,
        f,
        a,
        (t, x, y, w) => {
          const r = R * (0.351 - 0.29 * v)
          return [
            mix(r, radius, 1 - (1 - t) ** 1.62) +
              R * (0.111 + 0.068 * v) * w ** 1.273 +
              0.17 * sin(8 * t + seed) * w,
            mix(R * 0.257 * v, high, t ** 1.25) -
              0.295 * w -
              0.096 * t ** 4 * y * y +
              0.12 * sin(seed) * w,
            width * (0.076 + 0.79 * w ** 0.714 + 0.274 * t),
            width * (0.111 + 0.097 * sin(seed)) * w,
          ]
        },
        null,
        null,
        {
          n: 10,
          m: 18,
          bank: 0.196,
          cup: 0.432,
          turn: 0.162 + 0.16 * sin(seed),
          ripple: 0.076,
          nick: 0.071,
          paint: (x, t, y, vein) =>
            gradient(
              '#9b4117',
              gradient(
                '#ef8b19',
                '#ffdf8f',
                0.16 + 0.6 * noise(seed) + 0.22 * (1 - v),
              ),
              0.149 + 0.821 * t + 0.084 * vein + 0.109 * y,
              0.923 + 0.09 * vein + 0.083 * y ** 4,
            ),
        },
      )
    }
  }
}
// Zuiunden has thick white straps gathered over a high shoulder. Their
// free ends undulate and curl back inwards, each to a different extent.
function zuiunden(s, root, d, R) {
  const f = bed(s, root, d, R * 0.714, '#f2dcb4', 1 / 0.714)
  // A folded skirt conceals the green involucre from above.
  for (let j = 0; j < 27; j++) {
    const a = ((j + 0.414) * TAU) / 27,
      w = 0.872 + 0.145 * sin(j * 73)
    tepal(
      s,
      f,
      a,
      (t, x, y, v) => [
        1.174 + 5.86 * sin(1.67 * t),
        0.368 + 1.268 * v - (2.498 + 0.82 * noise(j)) * t ** 3.124,
        w * (0.126 + 0.866 * v ** 0.68 + 0.216 * t),
      ],
      '#d2b878',
      '#fffff3',
      {
        n: 9,
        m: 18,
        cup: 0.34,
        turn: 0.157,
        bank: 0.23 * sin(j),
        ripple: 0.12,
      },
    )
  }
  for (let j = 0; j < 10; j++) {
    const u = j / 9,
      n = 26 - 2 * j
    for (let i = 0; i < n; i++) {
      const k = j * 37 + i,
        a = (TAU * i) / n + 0.734 * j + 0.059 * sin(2 * k)
      const flick = noise(k + 78) - 0.5
      const L = R * (0.914 + 0.151 * noise(k + 5))
      const w = (0.696 - 0.325 * u) * (0.847 + 0.315 * noise(k))
      const top = 0.34 + 0.469 * u + 0.135 * flick + 0.073 * bell(u)
      const tail = (0.792 + 0.31 * flick) * (1 - u) ** 2.053
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => {
          const shoulder = sin(
            (0.492 + 0.055 * cos(k) + 0.068 * (1 - u)) * PI * t,
          )
          const r =
            L *
            ((0.233 - 0.171 * u) * (1 - t) +
              (0.894 - 0.862 * u) * shoulder +
              (0.083 - 0.044 * u) * v)
          const z =
            L *
            (0.167 * u * (1 - t) +
              top * (1 - (1 - t) ** 1.439) -
              tail * t ** 3.683)
          return [
            r +
              0.19 * sin(9 * t + 3 * k) * v +
              0.537 * (1 - u) * t ** 8 +
              0.486 * flick * t * t,
            z +
              0.267 * cos(k + 6 * t) * v -
              0.204 * y * y * t +
              0.593 * flick * t ** 5,
            w * (0.12 + 0.92 * v ** 0.616 + 0.131 * t),
            w * (0.311 * flick * sin(2 * PI * t) + 0.32 * flick * t),
          ]
        },
        null,
        null,
        {
          n: 10,
          m: 24,
          cup: 0.361,
          ripple: 0.113,
          turn: 0.304 + 0.333 * sin(k),
          bank: 0.27 * flick,
          ruffle: 0.096,
          paint: (x, t, y, vein) => {
            const shade = gradient(
              '#b29564',
              '#f3eae0',
              0.269 + 0.764 * min(1, t * 1.61) + 0.071 * sin(k),
            )
            return gradient(
              shade,
              '#fffefa',
              0.117 + 0.51 * t + 0.223 * y + 0.078 * vein,
              0.887 + 0.082 * vein + 0.042 * t + 0.032 * y,
            )
          },
        },
      )
    }
  }
}
// Each spider ray is a curled, open-sided channel along its own bent path.
// The tube rolls outwards at the tip, exposing a paler underside.
function spider(s, root, d, R) {
  const f = bed(s, root, d, R * 0.414, '#a0505c', 2.42)
  for (let i = 0; i < 243; i++) {
    const u = (i + 0.41) / 243,
      a = i * gold + 0.071 * cos(i)
    const len = R * (1.025 - 0.376 * u) * (0.858 + 0.206 * noise(i + 5))
    const z = (1.051 * u - 0.121) * 1.414
    const curl = (0.319 + 0.733 * noise(i + 3)) * (1 - 0.527 * u)
    const edge = (noise(i * 8 + 1) - 0.5) * 0.51
    const centre = (t) => {
      const end = clamp((t - 0.715) / 0.285)
      const hook = end * PI * (1.12 + 0.772 * noise(i * 8))
      const dist = len * (0.713 * t + 0.19 * sin(1.82 * t))
      const r =
        R * 0.104 * (1 - u) +
        cos(z) * dist -
        curl * end ** 2 * 0.659 +
        0.497 * curl * sin(hook)
      const h =
        R * 0.116 * u +
        sin(z) * dist +
        bell(t) * (0.281 + 0.62 * u) +
        0.592 * curl * (1 - cos(hook))
      return f.point(
        a + edge * t + 0.053 * sin(6 * t + i),
        r,
        h,
        0.392 * end * sin(i),
      )
    }
    const path = curve(...Array.from({ length: 30 }, (_, j) => centre(j / 29)))
    const n = 23,
      frames = path.computeFrenetFrames(n, false),
      points = path.getSpacedPoints(n)
    const c = gradient('#73205c', '#d473a9', noise(i * 19))
    const breadth = (0.103 + 0.089 * noise(i + 9)) * (1 - 0.267 * u)
    s.patch(
      7,
      n,
      (v, t) => {
        const q = Math.round(t * n)
        const a = (v - 0.5) * 5.31 * (1 - 0.627 * t ** 10) + 0.918 * t + i
        const width = breadth * (0.747 + 0.313 * bell(t) + 0.686 * t ** 7)
        const pt = points[q]
          .clone()
          .addScaledVector(frames.normals[q], cos(a) * width)
          .addScaledVector(frames.binormals[q], sin(a) * width)
        const tissue = gradient(
          '#f6e3bf',
          c,
          0.087 + 0.926 * t + 0.12 * cos(5 * a) * bell(t),
        )
        return [
          pt,
          gradient(
            tissue,
            '#ffe7ef',
            0.421 * t ** 5 + 0.134 * abs(2 * v - 1) ** 9,
          ),
          0.67,
        ]
      },
      1,
    )
  }
  for (let j = 0; j < 142; j++) {
    const a = j * gold,
      r = 2.41 * sqrt((j + 0.51) / 142)
    const h = 4.39 + noise(j) * 1.724 - 0.566 * r
    tepal(
      s,
      f,
      a,
      (t, x, y, v) => [
        r * (0.526 + 0.521 * t + 0.141 * v),
        0.76 + (h - 0.76) * t,
        0.14 * (0.69 + v),
      ],
      '#b87273',
      gradient('#ed9ab4', '#ffe7ca', 1 - r / 2.31),
      { n: 4, m: 9, cup: 0.647, turn: 0.23 },
    )
  }
}
function aster(s, root, d, R, cool) {
  const f = bed(s, root, d, R, cool ? '#b3c767' : '#c07e70')
  if (!cool) {
    for (let i = 0; i < 49; i++) {
      const u = sqrt((i + 0.38) / 49),
        a = gold * i
      const width = 0.164 + 0.141 * u,
        tip = 3.618 + 0.552 * noise(i) - 0.12 * u
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => [
          u * (0.439 + 0.796 * t) + 0.164 * v,
          0.54 + tip * t - 0.235 * y * t * t,
          width * (0.184 + 0.72 * v ** 0.63 + 0.14 * t),
        ],
        '#b05856',
        gradient('#ffb995', '#fbd1dc', u),
        { n: 8, m: 14, bank: 0.17, cup: 0.358, turn: 0.486, ruffle: 0.16 },
      )
    }
  }
  // The pale aster has a compact, pinwheeled centre. The pink one
  // spreads out as broad, imbricated outer rays around a looser bowl.
  for (let j = 0; j < (cool ? 11 : 10); j++) {
    const u = j / (cool ? 10 : 9)
    const count = (cool ? 30 : 28) - Math.round(18 * u)
    for (let k = 0; k < count; k++) {
      const seed = k + j * 71,
        a = (k * TAU) / count + j * gold + 0.067 * sin(seed)
      const slide = 0.27 * sin(seed * 2)
      const w = R * (0.185 - 0.115 * u) * (0.964 + 0.117 * noise(seed))
      const r =
        R *
        (0.98 - (cool ? 0.82 : 0.729) * u) *
        (0.921 + 0.148 * noise(seed + 19))
      const height =
        R *
          ((cool ? 0.193 : 0.086) +
            (cool ? 0.835 : 0.727) * u +
            0.121 * bell(u)) +
        0.43 * noise(seed + 42)
      const tip = cool
        ? gradient('#76bba5', '#f5ffdf', 0.28 + 0.66 * noise(seed + 5))
        : gradient('#bf5082', '#ffdfdb', 0.17 + 0.75 * noise(seed + 11))
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => [
          R * (0.37 - 0.311 * u) * (1 - t) +
            r *
              ((cool ? 0.59 : 0.68) * t +
                (0.59 + 0.47 * u) * sin(PI * 0.72 * t)) -
            0.56 * t ** 5 * (1 - u) -
            0.32 * t ** 2 * u,
          R * 0.29 * u * (1 - t) +
            height * t -
            0.278 * (1 - u) * v +
            (0.15 + slide) * t ** 5 -
            0.165 * y * t ** 3,
          w * (0.063 + 0.83 * v ** 0.608 + (cool ? 0.192 : 0.273) * t),
          w * 0.231 * sin(t * PI),
        ],
        null,
        null,
        {
          n: 10,
          m: 20,
          cup: cool ? 0.368 : 0.332,
          ruffle: cool ? 0.082 : 0.173,
          ripple: 0.14,
          turn: (cool ? 0.628 : 0.24) * (0.5 + 0.64 * u) + 0.11 * sin(seed),
          bank: 0.07 + slide,
          nick: 0.081,
          paint: (x, t, y, vein, wave) => {
            const col = gradient(
              cool ? '#7e9658' : '#88314f',
              tip,
              0.152 + 0.827 * t + 0.121 * y + 0.064 * vein,
            )
            return gradient(
              col,
              cool ? '#f8fff4' : '#fff1e6',
              0.084 * vein +
                0.316 * t ** 2 +
                0.135 * y ** 8 +
                0.083 * wave * t ** 4,
            )
          },
        },
      )
    }
  }
}
function buttons(b, def) {
  const { s, line, end } = stock(b, 40.12, 0.163, -0.83, -0.39)
  const heads = [
    [0.216, -5.87, 29.09, 0.83, 1.69],
    [0.314, 5.36, 31.19, 1.45, 1.71],
    [0.468, -3.16, 33.23, 3.67, 1.6],
    [0.584, 3.64, 36.386, -2.06, 1.54],
    [0.71, -4.62, 37.36, -1.34, 1.44],
    [0.77, 1.09, 36.79, 3.43, 1.66],
  ]
  for (const [i, [t, x, h, z, r]] of heads.entries()) {
    const pt = V(x, h - s.cut, z)
    shoot(s, line.getPoint(t), pt, 0.087, {
      x: x * 0.17,
      rise: -0.97,
      z: z * 0.12,
    })
    pompon(s, pt, V(x * 0.091, 0.88, 0.56 + z * 0.071), r, true, i * gold)
  }
  pompon(s, end, V(0.13, 0.93, 0.58), 1.59, true, 2.91)
  foliage(s, line, def)
  return s.finish()
}
export function grow(b, def) {
  if (b.type === 173) return buttons(b, def)
  const i = b.type - 169
  const [h, w, x, z, ax, az] = [
    [35.47, 0.178, 0.29, 0.31, -0.132, 0.51],
    [36.66, 0.242, -0.56, 0.68, -0.111, 0.563],
    [40.13, 0.26, -0.84, 0.69, -0.26, 0.48],
    [39.61, 0.205, 0.69, 0.82, 0.171, 0.745],
    null,
    [36.12, 0.184, -0.52, 0.12, -0.137, 0.73],
    [37.25, 0.181, 0.57, 0.62, 0.216, 0.551],
  ][i]
  const { s, line, end } = stock(b, h, w, x, z)
  const d = V(ax, 1, az).normalize()
  const R = def.radius
  if (i === 0) pompon(s, end, d, R)
  if (i === 1) incurved(s, end, d, R)
  if (i === 2) zuiunden(s, end, d, R)
  if (i === 3) spider(s, end, d, R)
  if (i >= 5) aster(s, end, d, R, i === 6)
  foliage(s, line, def, i >= 5)
  return s.finish()
}
