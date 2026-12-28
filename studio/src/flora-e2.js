import {
  V,
  frame,
  stem,
  wood,
  oval,
  gradient,
  noise,
  TAU,
  sin,
  cos,
  bell,
  abs,
  PI,
  clamp,
  curve,
  mix,
  min,
  max,
  exp,
} from './plant-kit.js'
import { along, held, palmate } from './plant-axis.js'

// The petiole and geniculum are not detached blades. The hinge remains at
// the base of the midrib, even after the user shortens the cutting.
function petiole(b, top, x, z, r, axis, base, tip, roll, bulb = true) {
  const s = stem(b, 13, r, base, tip, 0.93),
    p = held(s),
    o = p(x, top, z)
  const d = axis.clone().normalize()
  const mid = p(0.27 * x - 0.21, 13 + 0.52 * (top - 13), z * 0.43)
  const q = along(o, d, -min(1.22, (top - 13) * 0.22))
  const l = wood(s, [s.y(13), mid, q, o], r * 0.94, r * 0.61, base, tip, 11, 27)
  if (bulb)
    oval(
      s,
      along(o, d, -0.141),
      l.getTangent(1),
      r * 0.79,
      r * 1.77,
      base,
      tip,
      3,
      13,
      9,
      0.88,
    )
  const f = frame(o, d, roll)
  return { s, p, o, d, f }
}

function fatsia(b) {
  const { s, o, d } = petiole(
    b,
    28.48,
    1.21,
    -0.39,
    0.225,
    V(-0.052, 0.94, 0.71),
    '#6e7537',
    '#99a944',
    -0.13,
  )
  // Nine sectors. The terminal lobe is longer, the basal ones curl back
  // towards the petiole. Serrations are cut into the edge of each sector.
  palmate(
    s,
    o,
    d,
    13.24,
    [-2.85, -2.02, -1.43, -0.869, -0.288, 0.288, 0.869, 1.43, 2.02, 2.85],
    [0.43, 0.723, 0.907, 0.983, 1.046, 0.948, 0.885, 0.731, 0.411],
    [0.014, 0.257, 0.431, 0.522, 0.57, 0.588, 0.553, 0.442, 0.286, 0.018],
    '#223f28',
    '#719853',
    {
      turn: -0.13,
      n: 48,
      m: 41,
      tooth: 0.019,
      bulge: 0.61,
      fold: 0.048,
      arch: 0.118,
      fall: 0.132,
      skew: -0.109,
      rays: 12,
    },
  )
  return s.finish(0.633)
}

// A single, continuous pinnatifid blade. Two margins are cut back to
// different depths following the branching secondaries of the midrib.
// Individual lobes vary in pitch and flare rather than sharing a flat fan.
function split(b) {
  const { s, f } = petiole(
    b,
    23.58,
    -0.74,
    0.43,
    0.225,
    V(-0.107, 0.79, 0.58),
    '#61703c',
    '#8b9b44',
    0.145,
  )
  const margins = [
    -0.17, -0.04, 0.076, 0.19, 0.309, 0.436, 0.557, 0.681, 0.794, 0.889, 0.952,
    1,
  ]
  const tips = [
    0.518, 0.767, 0.898, 0.964, 0.98, 0.923, 0.781, 0.689, 0.546, 0.358, 0.163,
  ]
  const notches = [
    0.012, 0.164, 0.311, 0.365, 0.304, 0.283, 0.231, 0.209, 0.162, 0.132, 0.087,
    0.013,
  ]
  const L = 18.23
  const core = (t) =>
    f.at(
      0.73 * sin(t * 4.23),
      L * t,
      2.63 * bell(max(0, t)) + 0.74 * max(0, -t) - 3.79 * t * t,
    )
  for (const side of [-1, 1])
    for (let i = 0; i < tips.length; i++) {
      const a = margins[i],
        e = margins[i + 1],
        seed = i + (side > 0 ? 91 : 0)
      s.patch(
        26,
        28,
        (u, t) => {
          const spine = max(0, a + (e - a) * u)
          const k = 2 * u - 1,
            amp = bell(u) ** 0.59,
            z = a + (e - a) * u
          const sinuous = 0.012 * sin(6 * PI * u + 0.52 * i) * amp
          const profile =
            mix(
              mix(notches[i], notches[i + 1], u),
              tips[i] * (0.985 + 0.061 * sin(4 * i + side)),
              amp,
            ) + sinuous
          const w = profile * t
          const x = side * w * 9.48
          const offset =
            (4.6 * z - 0.27) * w + 0.69 * amp * t ** 2 * sin(seed + 7)
          const rise =
            1.22 * abs(w) ** 1.4 +
            1.41 * w * w * sin(9.7 * z + side) +
            0.477 * w * amp * sin(i * 7 + 1) +
            0.3 * amp * w * sin(t * 15 + seed) -
            0.31 * w * w
          const pos = core(z)
            .addScaledVector(f.x, x)
            .addScaledVector(f.y, offset)
            .addScaledVector(f.z, rise)
          const rib = (1 - abs(k)) ** 8
          const secondary =
            (0.5 + 0.5 * cos(TAU * (8 * t - 0.68 * abs(k)))) ** 7
          const col = gradient(
            '#133f20',
            '#6b9749',
            0.132 +
              0.21 * w +
              0.17 * spine +
              0.15 * t ** 7 +
              0.266 * rib +
              0.116 * secondary +
              0.34 * (1 - t) ** 18,
            0.96 + 0.091 * cos(t * 6.12 + k),
          )
          return [pos, col, 0.86 - 0.28 * t - 0.05 * amp]
        },
        2,
      )
    }
  wood(
    s,
    Array.from({ length: 17 }, (_, i) => core(i / 16)),
    0.122,
    0.019,
    '#9eae50',
    '#63893b',
    8,
    31,
    2,
  )
  return s.finish(0.662)
}

// A sectional surface for a panduriform Philodendron and a fiddle fig.
// Distinct shoulder, waist and apex profiles. The lateral veins raise the
// blade itself; the wavy silhouette deepens towards the tip on the fig.
function violin(b, fig) {
  const { s, f } = petiole(
    b,
    fig ? 20.44 : 23.12,
    fig ? 0.42 : -0.39,
    -0.56,
    fig ? 0.182 : 0.214,
    fig ? V(0.18, 0.99, 0.49) : V(-0.121, 0.89, 0.714),
    fig ? '#74522d' : '#5e6536',
    fig ? '#9d874a' : '#899e47',
    fig ? 0.163 : -0.178,
  )
  const L = fig ? 20.36 : 17.46
  const W = fig ? 6.49 : 7.36
  const curveAt = (t) =>
    f.at(
      0.49 * sin(5 * t),
      L * t,
      (fig ? 1.6 : 2.46) * bell(t) - (fig ? 1.35 : 4.6) * t * t,
    )
  s.patch(
    72,
    148,
    (u, t) => {
      const k = 2 * u - 1,
        a = abs(k)
      const neck = fig
        ? 1 - 0.29 * exp(-(((t - 0.39) * 6.72) ** 2))
        : 0.557 +
          0.657 * exp(-(((t - 0.144) * 7.15) ** 2)) +
          0.348 * exp(-(((t - 0.631) * 6.26) ** 2))
      const outline = fig
        ? bell(t) ** 0.32 * (0.845 + 0.29 * t)
        : bell(t) ** 0.673 * (1.38 - 0.63 * t)
      const w = W * (0.005 + neck * outline)
      const swell = fig ? 0.06 : 0.027
      const vein =
        TAU * ((fig ? 8 : 6) * t - 0.82 * a + 0.217 * a * a + k * 0.14)
      const rib = (0.5 + 0.5 * cos(vein)) ** 8
      const sub = (0.5 + 0.5 * cos(4.1 * vein + 6.32 * a)) ** 7
      const x = k * w * (1 + swell * a ** 3 * sin(t * 31 + 1.13 * k))
      const basal =
        (fig ? 1.51 : 3.14) * exp(-(((t - 0.074) * (fig ? 9 : 6)) ** 2))
      const z =
        abs(x) * 0.21 * t - a ** 1.8 * basal - (fig ? 1.2 : 0) * t ** 6 * a
      const depth =
        w *
        ((fig ? 0.193 : 0.233) * a ** 1.4 +
          0.039 * rib * a +
          0.012 * sub +
          0.025 * (1 - a) ** 20 +
          (0.135 * sin(21 * t + 4 * k) + 0.061 * cos(34 * t - 6 * k)) * a ** 3 +
          0.17 * k * (t - 0.44))
      const pt = curveAt(t)
        .addScaledVector(f.x, x)
        .addScaledVector(f.y, z)
        .addScaledVector(f.z, depth)
      const glow = (1 - a) ** 25 + 0.78 * rib + 0.107 * sub
      const col = gradient(
        fig ? '#153a22' : '#1d472c',
        fig ? '#719151' : '#659349',
        0.129 + 0.31 * t + 0.128 * a + 0.32 * a ** 6 + 0.37 * glow,
        0.93 + 0.24 * glow + 0.044 * cos(17 * t + 8 * k),
      )
      return [pt, col, 0.841 - 0.154 * a - 0.076 * t]
    },
    2,
  )
  wood(
    s,
    Array.from({ length: 25 }, (_, i) => curveAt(i / 24)),
    0.118,
    0.015,
    fig ? '#b4a565' : '#96a755',
    fig ? '#6c8651' : '#86a349',
    9,
    41,
    2,
  )
  return s.finish(fig ? 0.64 : 0.626)
}

// The rock fan spreads either side of the petiole. A real open heart at
// the base separates both sides without alpha masking or intersecting cards.
function rockFan(b) {
  const { s, f } = petiole(
    b,
    27.18,
    0.96,
    0.21,
    0.171,
    V(0.08, 0.87, 0.69),
    '#665331',
    '#919541',
    -0.153,
  )
  s.patch(
    216,
    55,
    (u, t) => {
      const k = 2 * u - 1,
        q = abs(k),
        a = k * 2.69
      const l = 1 - 0.24 * q * q - 0.56 * q ** 6
      const teeth = (0.5 + 0.5 * cos(u * TAU * 43)) ** 0.61
      const waves =
        0.057 * abs(sin(4.92 * a)) + 0.027 * cos(13 * a) + 0.018 * teeth
      const r = mix(0.006, l * (1 + waves), t)
      const ribs = (0.5 + 0.5 * cos(10 * a)) ** 23
      const fork = (0.5 + 0.5 * cos(29 * a + 3.91 * t)) ** 10
      const x = 11.018 * r * sin(a),
        y = 10.051 * r * cos(a)
      const depth =
        1.34 * bell(r * 0.814) -
        1.016 * r ** 2 +
        0.16 * ribs * r +
        0.29 * r * r * sin(7 * a + 1.5) +
        0.082 * r * fork +
        0.011 * x * y
      const shade = gradient(
        '#29452c',
        '#8ca759',
        0.117 +
          0.31 * r +
          0.147 * q +
          0.21 * ribs +
          0.074 * fork +
          0.22 * r ** 6,
        0.991 + 0.081 * ribs,
      )
      return [f.at(x, y, depth), shade, 0.825 - 0.191 * t]
    },
    2,
  )
  return s.finish(0.674)
}

// Each fan segment shares a pleated base with its neighbours. Above the
// split the two sides slowly part, with a second notch near the apex.
// The supple Livistona tips hang under their own weight, Bismarckia is
// much stiffer with a waxy silver blade and a shallow central costa.
function palm(b, silver) {
  const { s, f, o, d } = petiole(
    b,
    silver ? 25.31 : 26.63,
    silver ? -0.53 : 0.72,
    0.37,
    silver ? 0.25 : 0.236,
    V(silver ? 0.11 : -0.13, 0.95, silver ? 0.32 : 0.56),
    '#526037',
    silver ? '#809781' : '#8c9e49',
    silver ? 0.03 : -0.081,
    false,
  )
  const n = silver ? 35 : 29,
    mid = (n - 1) * 0.5,
    arc = silver ? 2.079 : 1.935
  const lo = silver ? '#4c6e69' : '#3b5424',
    hi = silver ? '#b1c6b3' : '#9fab52'
  for (let i = 0; i < n; i++) {
    const q = (i - mid) / mid
    const az = ((2 * (i + 0.5)) / n - 1) * arc
    const len =
      (silver ? 18.74 : 16.91) * (1 - 0.23 * abs(q) ** 1.5 - 0.071 * q * q)
    const end = len * (0.901 + 0.177 * noise(i + 68))
    const fall = silver
      ? 0.042 + 0.091 * noise(i)
      : (0.25 + 0.53 * noise(i * 3 + 8)) * (0.84 + 0.24 * abs(q))
    const bend = (silver ? 0.46 : 0.839) * sin(i * 2.36)
    s.patch(
      14,
      38,
      (u, t) => {
        const k = 2 * u - 1,
          a = abs(k),
          split = clamp((t - (silver ? 0.44 : 0.549)) / 0.37)
        const last = clamp((t - 0.805) / 0.195),
          fold = bell(u)
        const w =
          (1 - split * (0.061 + 0.133 * noise(i))) *
          (1 - last ** 1.77 * (silver ? 0.63 : 0.959))
        const angle = az + k * (arc / n) * w
        const depth = t + 0.0021
        const full =
          (silver ? 18.74 : 16.91) *
          (1 - 0.23 * abs(angle / arc) ** 1.5 - 0.071 * (angle / arc) ** 2)
        const span = mix(full, end, split)
        const cleft =
          last ** 1.84 *
          ((silver ? 0.044 : 0.013) * (1 - a) ** 4 +
            (silver ? 0.042 : 0.007) * a ** 3)
        const r = (depth - cleft) * span
        const turn = clamp(
          (t - (silver ? 0.622 : 0.664)) / (silver ? 0.378 : 0.336),
        )
        const lift = (0.41 + 0.13 * cos(2 * angle)) * r * 0.044
        const droop = fall * turn ** 2.09
        const cx = sin(angle) * r * (1 - 0.143 * droop) + turn ** 2.33 * bend
        const cy =
          cos(angle) * r - 6.99 * droop * max(0.55, 0.82 - 0.18 * abs(q))
        const keel = 0.86 - 0.45 * abs(k)
        const pleat = (keel - 0.263 + fold * 0.14) * t * w
        const cz =
          0.057 * r * sin(3.08 * angle) +
          0.079 * r * cos(angle) +
          lift +
          pleat +
          span * turn ** 1.55 * fall * 0.267 +
          0.34 * split * bend
        const rib = (0.5 + 0.5 * cos(TAU * (5 * u + 0.18))) ** 5
        const wax = gradient(
          lo,
          hi,
          0.14 +
            0.27 * t +
            0.16 * fold +
            0.084 * rib +
            0.179 * (1 - a) ** 9 +
            0.137 * cos(angle) +
            0.056 * noise(i),
          0.96 + 0.073 * fold + 0.072 * rib,
        )
        return [
          f.at(cx, cy, cz),
          gradient(
            wax,
            silver ? '#c0ba93' : '#c4ad5a',
            (0.08 + 0.55 * noise(i * 17)) * last ** 8,
          ),
          0.81 - 0.18 * t - 0.08 * fold,
        ]
      },
      2,
    )
  }
  const tip = f.at(0, silver ? 5.83 : 3.75, 0.73)
  wood(
    s,
    [o, along(o, d, 2.11), tip],
    0.227,
    0.021,
    silver ? '#9da285' : '#93a252',
    silver ? '#92a684' : '#667e37',
    8,
    15,
    2,
  )
  return s.finish(silver ? 0.756 : 0.673)
}

// Long parallel venation follows a transported frame round the entire
// curved leaf. The basal sheath wraps around the stalk; the blade opens,
// its edges roll at different rates and the tip tapers to a thread.
function straps(b, mode) {
  const cane = mode === 'brazil',
    red = mode === 'cordyline'
  const s = stem(
      b,
      14,
      cane ? 0.201 : 0.148,
      '#516331',
      cane ? '#a6af44' : '#818d49',
      0.9,
    ),
    p = held(s)
  const path = curve(
    ...(cane
      ? [
          s.y(14),
          p(0.16, 20.5, -0.39),
          p(-0.37, 27.74, -1.29),
          p(-1.81, 34.03, -0.26),
          p(-4.38, 39.51, 2.45),
          p(-8.14, 41.68, 6.61),
          p(-12.89, 41.27, 11.78),
        ]
      : red
        ? [
            s.y(14),
            p(-0.24, 19, -1.05),
            p(0.63, 25.1, -1.19),
            p(2.24, 31.25, 0.13),
            p(5.04, 36.79, 3.08),
            p(9.28, 39.22, 5.33),
            p(13.21, 38.27, 6.48),
            p(16.18, 34.67, 7.13),
          ]
        : [
            s.y(14),
            p(-0.22, 21.13, 0.28),
            p(0.59, 29.74, 1.43),
            p(0.57, 36.26, 2.51),
            p(-1.48, 41.85, 3.69),
            p(-5.14, 46.27, 4.43),
          ]),
  )
  const at = path.getSpacedPoints(128),
    basis = path.computeFrenetFrames(128, false)
  const n = basis.normals[0],
    l = basis.binormals[0]
  const turn = Math.atan2(l.x, n.x)
  const W = cane ? 3.07 : red ? 3.54 : 1.353
  s.patch(
    58,
    128,
    (u, t) => {
      const j = Math.round(128 * t),
        k = 2 * u - 1,
        r = abs(k)
      const blade = cane
        ? bell(t) ** 0.631 * (0.83 + 0.31 * t)
        : red
          ? bell(t) ** 0.918 * (0.77 + 0.56 * t)
          : bell(t) ** 0.544 * (1.13 - 0.44 * t)
      const span = W * blade * (1 - 0.47 * t ** 8) + 0.14 * (1 - t) + 0.019
      const corrugation =
        0.5 +
        0.28 * cos(21 * u * TAU + 0.77 * t) +
        0.22 * sin(13 * TAU * u + 0.88 * t)
      const twist =
        turn +
        (red
          ? -0.91 * t - 0.61 * sin(6.2 * t)
          : cane
            ? 0.717 * t + 0.42 * sin(t * 8)
            : 1.66 * t + 0.067 * sin(t * 18))
      const x =
        k * span * (1 + 0.063 * k * sin(18 * t)) * (1 - 0.42 * (1 - t) ** 14)
      const z =
        span *
        (0.196 * r * r +
          0.137 * r ** 5 * sin(17 * t + 3 * k) +
          0.009 * corrugation -
          0.065 * (1 - r) ** 12 +
          0.32 * r * r * (1 - t) ** 7)
      const foot = along(
        at[j],
        basis.normals[j],
        x * cos(twist) - z * sin(twist),
      ).addScaledVector(basis.binormals[j], x * sin(twist) + z * cos(twist))
      const band = cane
        ? clamp(
            7 *
              (0.414 -
                r +
                0.045 * sin(k * 21 + t * 4) +
                0.057 * sin(u * 183 + 2 * t) +
                0.043 * k),
          )
        : red
          ? 0.067 + 0.216 * t
          : clamp(19 * (r - 0.795)) * 0.94 + 0.21 * (1 - r) ** 8
      const pigment = gradient(
        cane ? '#2c551d' : red ? '#184527' : '#284f27',
        cane ? '#7a9737' : red ? '#71a142' : '#698340',
        0.15 + 0.36 * t + 0.21 * r + 0.24 * corrugation,
      )
      const shade = gradient(
        pigment,
        cane ? '#c1c852' : red ? '#98ab44' : '#d1d487',
        band * (0.524 + 0.193 * t + 0.211 * corrugation),
        0.93 + 0.119 * corrugation + 0.107 * (1 - r) ** 11,
      )
      return [foot, shade, 0.876 - 0.28 * r - 0.089 * t]
    },
    2,
  )
  wood(
    s,
    path,
    cane ? 0.153 : 0.136,
    0.015,
    '#849247',
    cane ? '#cdcc53' : '#769341',
    7,
    54,
    2,
  )
  return s.finish(red ? 0.643 : 0.72)
}

// A hollow segmented culm, with fluting following the axis and a small
// toothed sheath above every dark node. The cut end has an inner wall.
function horsetail(b) {
  const s = stem(b, 13, 0.22, '#3b5421', '#5b7434', 1),
    p = held(s)
  const path = curve(
    s.y(13),
    p(0.04, 23, 0.06),
    p(0.267, 31, 0.39),
    p(0.06, 42, 0.71),
    p(-0.543, 50.32, 0.58),
  )
  const cuts = [0, 0.156, 0.335, 0.512, 0.673, 0.819, 0.934, 1]
  for (let j = 0; j < cuts.length - 1; j++) {
    const start = cuts[j],
      end = cuts[j + 1],
      axis = path.getTangent(start),
      o = path.getPoint(start)
    const w = 0.223 - 0.065 * start
    s.patch(
      40,
      24,
      (u, t) => {
        const a = -TAU * u,
          ridge = 0.5 + 0.5 * cos(18 * a)
        const q = mix(start, end, t),
          radius =
            (0.223 - 0.065 * q) * (0.963 + 0.061 * ridge + 0.052 * cos(TAU * t))
        const f = frame(path.getPoint(q), path.getTangent(q))
        const shade = gradient(
          '#354a20',
          '#93ac50',
          0.14 + ridge * 0.284 + 0.21 * t + 0.171 * q,
          0.88 + 0.16 * ridge,
        )
        return [f.point(a, radius), shade, 0.91]
      },
      3,
      true,
    )
    const f = frame(o, axis)
    s.patch(
      54,
      15,
      (u, t) => {
        const a = -TAU * u,
          peak = (0.5 + 0.5 * cos(18 * a)) ** 1.7
        const h = -0.171 + t * 0.64 + 0.192 * peak * t ** 9
        const r = w * (1.12 + 0.055 * peak + 0.091 * t ** 6)
        const sheath = gradient(
          '#181d11',
          '#9b9753',
          0.032 + 0.38 * peak + 0.138 * t + 0.51 * clamp((t - 0.724) * 7),
        )
        return [
          f.point(a, r, h),
          gradient(sheath, '#cfc598', clamp((0.193 - abs(t - 0.24)) * 11)),
          0.88,
        ]
      },
      5,
      true,
    )
  }
  const f = frame(path.getPoint(1), path.getTangent(1))
  s.patch(
    40,
    3,
    (u, t) => [
      f.point(-TAU * u, mix(0.157, 0.094, t), 0.001),
      gradient('#adc875', '#bac785', t),
      0.97,
    ],
    3,
    true,
  )
  s.patch(
    40,
    4,
    (u, t) => [
      f.point(-TAU * u, 0.094, -t * 0.357),
      gradient('#527829', '#11220f', t),
      0.983,
    ],
    3,
    true,
  )
  return s.finish(0.77)
}

export function grow(b, def) {
  switch (def.slug) {
    case 'fatsia':
      return fatsia(b)
    case 'xanadu':
      return split(b)
    case 'pandura':
    case 'fiddle':
      return violin(b, def.slug === 'fiddle')
    case 'fan':
      return rockFan(b)
    case 'livistona':
    case 'bismarck':
      return palm(b, def.slug === 'bismarck')
    case 'brazil':
    case 'cordyline':
    case 'striped':
      return straps(b, def.slug)
    case 'horsetail':
      return horsetail(b)
    default:
      throw Error('Unknown blade ' + def.code)
  }
}
