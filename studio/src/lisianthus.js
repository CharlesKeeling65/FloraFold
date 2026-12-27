// Eustoma, one cut spray. All dimensions are centimetres. The lower flower
// opens first; the second cup and the two green tips stay at younger stages.
import {
  CatmullRomCurve3,
  Color,
  CubicBezierCurve3,
  Quaternion,
  Vector3,
} from 'three'
import { surface } from '../../src/garden.js'

export const lisianthus = {
  type: 82,
  name: '洋桔梗',
  code: 'B82',
  height: 44,
  radius: 4,
  color: '#f6f6e9',
  leaves: 6,
  role: 'main',
  roles: ['main', 'filler'],
  family: '洋桔梗',
  form: '雾白重瓣',
  bloom: true,
}
const { sin, cos, PI, abs } = Math,
  tau = 2 * PI
const v = (x, y, z) => new Vector3(x, y, z)
const up = v(0, 1, 0)
const mix = (a, b, t) => a.clone().lerp(b, t)
const deep = new Color('#33594c'),
  sage = new Color('#759680'),
  stalk = new Color('#699451'),
  lime = new Color('#b6ce77'),
  pollen = new Color('#e6a128')
const throat = new Color('#ceda82'),
  ivory = new Color('#fffbee'),
  mist = new Color('#eeeef1'),
  silk = new Color('#fffef5')

// Fork height, calyx, outward normal, scale. The extra Z separation
// keeps the upper shoots behind the face of the open flower.
const nodes = [
  [21, -1.94, 31.26, 2.46, -0.08, 0.48, 0.92, 1],
  [25.6, 3.64, 35.7, -0.09, 0.61, 0.74, 0.43, 0.84],
  [27.8, -4.58, 37.75, -1.18, -0.57, 0.79, 0.13, 1.03],
  [27.8, 0.26, 40.96, -1.75, 0.32, 0.96, -0.06, 0.82],
]
function foliage(s, cut, removed) {
  for (const [pair, [height, angle, L]] of [
    [15.1, 2.82, 8.7],
    [20.99, 0.79, 7.7],
    [25.58, -0.14, 6.2],
  ].entries()) {
    for (let side = 0; side < 2; side++) {
      if (removed.includes(2 * pair + side)) continue
      const a = angle + side * PI + 0.08 * pair
      const length = L * (1 + 0.054 * cos(2.6 * a))
      // The blue-green, sessile leaves wrap the axis directly, in opposite pairs.
      s.patch(
        12,
        24,
        (u, t) => {
          const x = 2 * u - 1,
            d = abs(x),
            arch = sin(PI * t)
          const rib = x === 0 ? 1 : 0
          const span =
            length *
            (0.029 * (1 - t) ** 4 +
              0.187 * arch ** 0.87 * (1.38 - 0.84 * t) +
              0.003)
          const r =
            length * t * (0.31 + 0.45 * t) - 0.145 * d * d * (1 - t) ** 6
          const w = span * x + 0.1 * length * arch * cos(1.8 * a + t)
          const fold = cos(2.7 * t + a) * x * 0.33 + 0.32 * d ** 1.4
          const vein = (0.5 + 0.5 * cos(PI * (10 * t - 1.36 * d))) ** 7
          const y =
            height -
            cut +
            length * t * (1.02 - (0.66 - 0.1 * sin(a)) * t) +
            span * (fold - 0.054 * rib + 0.026 * vein)
          const p = v(r * cos(a) - w * sin(a), y, r * sin(a) + w * cos(a))
          const color = mix(
            deep,
            sage,
            0.4 + 0.34 * t + 0.13 * d + 0.1 * cos(4 * x + a),
          ).lerp(lime, 0.31 * rib * (1 - t) + 0.075 * vein + 0.035 * d ** 6)
          return [p, color, 0.58 + 0.19 * rib - 0.12 * d]
        },
        2,
      )
    }
  }
}
function frame(o, n, scale) {
  const q = new Quaternion().setFromUnitVectors(up, n)
  return (a, r, h, w = 0) =>
    v(r * cos(a) - w * sin(a), h, r * sin(a) + w * cos(a))
      .multiplyScalar(scale)
      .applyQuaternion(q)
      .add(o)
}
function calyx(s, place, phase, bud) {
  s.patch(
    24,
    7,
    (u, t) => {
      const a = phase - tau * u,
        vein = 0.5 + 0.5 * cos(5 * (a - phase))
      const r = 0.083 + 0.32 * t + (0.12 + 0.04 * vein) * sin(PI * t)
      return [
        place(a, r, -0.64 + 0.7 * t),
        mix(stalk, lime, 0.18 + 0.21 * vein + 0.27 * t),
        0.74,
      ]
    },
    5,
  )
  // Five tapering, free sepals. On the buds they hug the longitudinal sutures.
  for (let i = 0; i < 5; i++) {
    const a = phase + (tau * i) / 5,
      length = (bud ? 2.93 : 2.04) + 0.22 * cos(3 * i + phase)
    s.patch(
      6,
      10,
      (u, t) => {
        const x = 2 * u - 1
        const w = x * (0.014 + 0.24 * (1 - t) ** 0.72)
        const r =
          0.346 +
          0.084 * x * x * (1 - t) +
          (bud
            ? 0.61 * sin(2.44 * t) + 0.051 * t
            : length * t * (0.79 + 0.12 * sin(PI * t)))
        const h = -0.214 + length * t * (bud ? 1 : 0.56 - 0.36 * t)
        const col = mix(deep, stalk, 0.71 + 0.21 * t).lerp(
          lime,
          0.11 + 0.36 * (1 - abs(x)) ** 4 + 0.15 * t,
        )
        return [
          place(a + (bud ? 0.65 : 0.13) * t, r, h, w),
          col,
          0.63 - 0.22 * t,
        ]
      },
      5,
    )
  }
}
function bud(s, place, phase, younger) {
  s.patch(
    40,
    18,
    (u, t) => {
      const a = phase - tau * u
      const f = 5 * (a - phase)
      const ridge = (0.5 + 0.5 * cos(f + 0.36)) ** 4
      const taper = sin(PI * t) ** 0.72 * (1.45 - 0.97 * t)
      const r =
        0.008 +
        0.32 * (1 - t) ** 6 +
        taper * (0.677 + 0.057 * sin(f) + 0.067 * ridge)
      const col = mix(
        lime,
        ivory,
        (younger ? 0.54 : 0.97) * sin(2.14 * t) ** 1.53,
      ).lerp(stalk, 0.21 * ridge + 0.42 * (1 - t) ** 4)
      return [
        place(a + 0.98 * t + 0.23 * t * t, r, 3.89 * t),
        col,
        0.68 - 0.23 * t,
      ]
    },
    4,
  )
}
function centre(s, place, phase) {
  // The spindle ends in a bilobed stigma, above the five separate anthers.
  s.patch(
    12,
    10,
    (u, t) => {
      const r =
        0.063 +
        0.252 * (1 - t) ** 2 +
        0.12 * sin(PI * Math.min(1, t * 1.7)) ** 1.4
      return [place(-tau * u, r, 1.78 * t), mix(lime, ivory, 0.78 * t), 0.71]
    },
    4,
  )
  for (let i = 0; i < 2; i++) {
    const a = phase + i * PI
    s.patch(
      8,
      6,
      (u, t) => {
        const w = 0.026 + 0.069 * sin(PI * t) ** 0.76
        return [
          place(
            a,
            0.039 + 0.18 * t + w * cos(tau * u),
            1.74 + 0.24 * t,
            w * sin(tau * u),
          ),
          mix(throat, ivory, t),
          0.71,
        ]
      },
      4,
    )
  }
  for (let i = 0; i < 5; i++) {
    const a = phase + (tau * i) / 5
    const h = 1.53 + 0.142 * sin(a * 3.2)
    s.patch(
      8,
      12,
      (u, t) => {
        const tip = Math.min(1, Math.max(0, (t - 0.58) / 0.42))
        const anther = sin(PI * tip) ** 0.64
        const w = 0.026 + 0.07 * anther
        const r = 0.304 + 0.255 * t + 0.11 * sin(t * PI)
        const col = mix(throat, ivory, 0.24 + 0.56 * t).lerp(
          pollen,
          tip > 0 ? 0.87 + 0.1 * cos(2 * tau * u) : 0,
        )
        return [
          place(a, r + w * cos(tau * u), t * h, w * sin(tau * u)),
          col,
          0.69,
        ]
      },
      4,
    )
  }
}

// Each sheet follows an inextensible meridian. The wings sample progressively
// shorter lengths of the same curve to round the corners; overlapping petals
// curl in a common direction, including when the cup closes.
const cols = 28,
  rows = 22
function sheet(patch, place, phase, tier, i, half, bloom) {
  const seed = phase + i * 2.39996 + tier * 4.187
  const a =
    phase + (tau * i) / (tier === 2 ? 3 : 5) + tier * 0.637 + 0.061 * cos(seed)
  const root = 0.427 - tier * 0.057
  const length = (5.04 - 0.51 * tier) * (1 + 0.015 * sin(4.8 * seed))
  const step = length / rows
  const rest = [],
    fold = [],
    r = [],
    h = []
  const tilt = 0.014 * sin(seed * 1.74)
  for (let j = 1; j <= rows; j++) {
    const f = (j - 0.5) / rows
    rest[j] =
      1.23 -
      0.19 * tier -
      0.54 * sin(PI * f) +
      (0.92 - 0.13 * tier) * f ** 4 +
      tilt +
      (half ? -0.34 : 0.09) * f
    fold[j] = (0.84 - 0.135 * tier) * cos(PI * f) + 0.068 * (1 - f) - 0.081 * f
  }
  // A tight cup carries less surface ripple. Shift each leading margin
  // radially out and its trailing neighbour in, keeping the overlap order.
  let relief, rolled
  function pose(value) {
    rolled = 1 - Math.min(1, value * 1.5)
    relief = 0.42 + 0.58 * Math.min(1, value * 1.67)
    r[0] = root
    h[0] = 0.041 * tier
    for (let j = 1; j <= rows; j++) {
      const slope =
        rest[j] +
        0.975 * Math.max(0, 1 - value) * (fold[j] - rest[j]) +
        Math.max(0, value - 1) * (0.31 + (0.76 * j) / rows)
      r[j] = r[j - 1] + step * sin(slope)
      h[j] = h[j - 1] + step * cos(slope)
    }
  }
  const data = []
  const origin = place(0, 0, 0)
  const axis = place(0, 0, 1).sub(origin)
  for (let j = 0; j <= rows; j++)
    for (let k = 0; k <= cols; k++) {
      const t = j / rows,
        x = (2 * k) / cols - 1,
        d = abs(x)
      const tip = t ** 4
      const wave =
        0.57 * sin(8 * x + seed) +
        0.3 * cos(13 * x - 2 * seed) +
        0.13 * sin(22 * x - 1.1 * seed)
      const y =
        t -
        t *
          t *
          (0.206 * d ** 4 + 0.031 * (1 - wave) + 0.034 * Math.exp(-23 * x * x))
      const angle =
        a +
        x * (0.552 + 0.339 * sin(PI * y) ** 0.74 + 0.037 * y) +
        0.24 * y +
        0.029 * sin(seed + 6 * y) * y
      const ray = place(angle, 1, 0).sub(origin)
      const pleat = cos(5 * PI * x + 0.82 * sin(4 * y + seed))
      const vein = (0.5 + 0.5 * pleat) ** 5
      const col = mix(throat, ivory, 1 - (1 - y) ** 4)
        .lerp(mist, 0.12 + 0.25 * abs(x) + 0.071 * cos(seed))
        .lerp(silk, 0.13 * t + 0.23 * vein + 0.14 * tip)
        .lerp(lime, 0.036 * tip + 0.029 * (1 - y) * vein)
        .multiplyScalar(0.981 + 0.018 * pleat)
      const b = Math.floor(y * rows)
      const dr =
        (0.143 * x + 0.022 * pleat + 0.042 * sin(4 * x + seed)) * sin(PI * y) +
        0.101 * (1 - 0.64 * d * d) * wave * tip
      const dh = 0.15 * (1 - 0.67 * d * d) * wave * tip + 0.031 * pleat * y
      data.push({
        b,
        f: y * rows - b,
        ray,
        dr,
        rolledRadius: 0.076 * x * sin(PI * y),
        lip: 0.228 * x * y,
        dh,
        col,
        depth: 0.46 - 0.23 * y + 0.063 * vein,
      })
    }
  function point(p, { b, f, ray, dr, dh, rolledRadius, lip }) {
    const radius =
      r[b] + f * (r[b + 1] - r[b]) + relief * dr + rolled * rolledRadius
    const level =
      h[b] + f * (h[b + 1] - h[b]) + relief * dh - lip * (1 - rolled * 1.25)
    p.copy(origin).addScaledVector(ray, radius).addScaledVector(axis, level)
  }
  function sample(u, t) {
    const d = data[Math.round(t * rows) * (cols + 1) + Math.round(u * cols)]
    const p = v()
    point(p, d)
    return [p, d.col, d.depth]
  }
  if (patch.trace) {
    let cursor
    pose(1)
    patch.trace(
      cols,
      rows,
      sample,
      (value) => {
        pose(value)
        cursor = 0
      },
      (p) => point(p, data[cursor++]),
    )
  } else {
    pose(bloom)
    patch(cols, rows, sample)
  }
}

export function meshLisianthus(b, blade) {
  const cut = b.cut ?? 0
  const s = blade ? null : surface(3)
  const heads = [],
    radii = [],
    cups = []
  if (s) {
    const y = 27.8 - cut
    s.tube(
      new CatmullRomCurve3([
        v(),
        v(0, y * 0.35, 0),
        v(0, y * 0.68, 0),
        v(0, y, 0),
      ]),
      [0.176, 0.104],
      (u, t) =>
        mix(deep, stalk, 0.69 + 0.14 * cos(tau * u) + 0.11 * t).lerp(
          lime,
          0.09 * t,
        ),
    )
    foliage(s, cut, b.removed ?? [])
  }
  for (const [i, [fork, x, y, z, dx, dy, dz, scale]] of nodes.entries()) {
    const base = v(x, y - cut, z),
      n = v(dx, dy, dz).normalize(),
      phase = (i + 1) * 2.39996
    const place = frame(base, n, scale),
      closed = i >= 2
    if (!closed) cups.push({ place, phase })
    if (!s) continue
    const start = v(0, fork - cut, 0),
      end = place(0, 0, -0.55)
    const lean = start
      .clone()
      .lerp(end, 0.5)
      .add(v(0.17 * x, 0.7, 0.13 * z))
    const neck = end.clone().addScaledVector(n, closed ? -2.12 : -2.44)
    const arc = new CubicBezierCurve3(start, lean, neck, end)
    s.tube(
      new CatmullRomCurve3(arc.getPoints(7)),
      [i === 3 ? 0.101 : 0.087, 0.063],
      (u, t) => mix(stalk, lime, 0.043 + 0.21 * t + 0.09 * (1 + cos(tau * u))),
    )
    calyx(s, place, phase, closed)
    if (closed) bud(s, place, phase, i === 3)
    else centre(s, place, phase)
    heads.push(place(0, 0, closed ? 1.64 : 1.68))
    radii.push(closed ? 0.91 * scale : i === 1 ? 2.34 : 3.84)
  }
  let count = 0
  for (const [i, { place, phase }] of cups.entries()) {
    for (let tier = 0; tier < (i ? 2 : 3); tier++) {
      for (let k = 0; k < (tier === 2 ? 3 : 5); k++) {
        sheet(blade || s.patch, place, phase, tier, k, i === 1, b.bloom ?? 1)
        count += (cols + 1) * (rows + 1)
      }
    }
  }
  if (blade) return
  const mesh = s.mesh()
  Object.assign(mesh.geometry.userData, {
    focusHeads: heads,
    focusRadii: radii,
    petalRanges: [[mesh.geometry.attributes.position.count - count, count]],
  })
  return mesh
}
