// A stem of Campanula. Distances are in centimetres; the bud, calyx,
// filaments and fused corolla all use the pedicel's local coordinate frame.
import {
  CatmullRomCurve3,
  CubicBezierCurve3,
  Color,
  Quaternion,
  Vector3,
} from 'three'
import { surface } from '../../src/garden.js'

export const bellflower = {
  type: 80,
  name: '风铃草',
  code: 'B80',
  height: 42,
  radius: 1.85,
  color: '#9e9ae0',
  leaves: 4,
  role: 'filler',
  family: '风铃草',
  form: '薰衣草紫',
  bloom: true,
}

const { PI, sin, cos, abs } = Math
const tau = 2 * PI
const v = (x, y, z) => new Vector3(x, y, z)
const up = v(0, 1, 0)
const polar = (a, r, y) => v(r * cos(a), y, r * sin(a))
const tint = (a, b, t) => a.clone().lerp(b, t)
const dark = new Color('#305138'),
  green = new Color('#699145'),
  lime = new Color('#aecc73')
const ivory = new Color('#fffce8'),
  butter = new Color('#f6ce7a')
const blue = new Color('#6456b8'),
  lilac = new Color('#aca2ee'),
  mist = new Color('#e1dcff')

// Branch height, base of the bell, direction of the mouth, relative size.
// Lower flowers hang from longer bowed stems. The upper three are buds.
const nodes = [
  [18.9, -2.8, 24.6, 0.77, -0.51, -0.29, 0.82, 1.04],
  [20.6, 2.65, 26.1, -0.96, 0.86, -0.36, 0.38, 1],
  [22.5, 0.12, 28.3, 2.42, 0.19, 0.09, 0.97, 1.03],
  [25.1, -2.22, 30.54, -1.35, -0.87, -0.14, -0.45, 0.94],
  [27.6, 2.18, 32.54, -0.11, 0.52, 0.07, 0.85, 0.94],
  [30.6, -1.49, 34.98, 1.56, -0.54, 0.24, 0.83, 0.83],
  [32.8, 1.82, 35.81, -0.84, 0.65, 0.26, 0.27, 0.94],
  [34.3, -1.38, 37.7, -0.75, -0.43, 0.74, 0.14, 0.72],
  [35.7, 0.36, 39.93, 0.41, 0.24, 1, 0.12, 0.6],
]
function foliage(s, cut, removed) {
  for (const [i, [h, a, L]] of [
    [14.3, 2.98, 9.1],
    [16.4, 0.46, 8.2],
    [18.9, 4.09, 7.2],
    [20.6, 1.53, 6.2],
  ].entries()) {
    if (removed?.includes(i)) continue
    const lateral = polar(a + PI / 2, 1, 0)
    s.patch(
      10,
      24,
      (u, t) => {
        const x = 2 * u - 1
        const rib = x === 0 ? 1 : 0
        const edge = abs(x)
        const serration = (Math.round(t * 24) % 2) * 0.063 * edge ** 4
        const span =
          L *
          0.105 *
          (0.044 + sin(PI * t) ** 1.04 * (1.19 - 0.53 * t)) *
          (1 - serration)
        const height =
          L * t * (1.12 - 0.74 * t) +
          span * (0.33 * edge ** 1.7 + 0.25 * x * cos(5 * t + a))
        const point = polar(
          a,
          L * t * (0.32 + 0.58 * t),
          h - cut + height,
        ).addScaledVector(
          lateral,
          x * span + 0.85 * sin(PI * t) * sin(a + 2 * t),
        )
        const vein = Math.max(0, cos(tau * (7 * t - 0.76 * edge))) ** 4
        const color = tint(
          dark,
          green,
          0.15 + 0.42 * t + 0.23 * edge + 0.09 * sin(5 * t + a),
        ).lerp(lime, 0.32 * rib * (1 - t) + 0.1 * vein + 0.04 * edge)
        return [point, color, 0.61 - 0.16 * edge + 0.18 * rib]
      },
      2,
    )
  }
}
// Smaller, sessile bracts clasp the pedicel nodes above the four
// trimmable leaves. Keep each one attached to its own flowering shoot.
function bract(s, root, angle, i) {
  const a = angle + 0.52 * cos(3 * i)
  const lateral = polar(a + PI / 2, 1, 0)
  const length = 3.36 - 0.27 * i
  s.patch(
    6,
    10,
    (u, t) => {
      const x = 2 * u - 1
      const width = length * (0.035 * (1 - t) + 0.09 * sin(PI * t) + 0.005)
      const reach = length * t * (0.39 + 0.45 * t)
      const height = length * t * (1.06 - 0.42 * t) + width * 0.34 * x * x
      const pt = polar(a, reach, height)
        .add(root)
        .addScaledVector(lateral, width * (x + 0.48 * t))
      return [
        pt,
        tint(dark, green, 0.35 + 0.42 * t + 0.14 * abs(x)).lerp(
          lime,
          x === 0 ? 0.31 : 0.05,
        ),
        0.53,
      ]
    },
    5,
  )
}

function frame(o, axis, size) {
  const q = new Quaternion().setFromUnitVectors(up, axis)
  return (a, r, y, w = 0) =>
    v(r * cos(a) - w * sin(a), y, r * sin(a) + w * cos(a))
      .multiplyScalar(size)
      .applyQuaternion(q)
      .add(o)
}

function calyx(s, place, phase, bud) {
  // A ridged inferior ovary with a closed floor under the throat.
  s.patch(
    20,
    6,
    (u, t) => {
      const a = phase - tau * u
      const lobe = 0.5 + 0.5 * cos(5 * (a - phase))
      const r = (0.36 + 0.045 * lobe) * sin(PI * t) ** 0.65 + 0.015
      const y = -0.56 + 0.68 * t
      return [
        place(a, r, y),
        tint(green, lime, 0.17 + 0.29 * lobe + 0.32 * t),
        0.75,
      ]
    },
    5,
  )
  for (let j = 0; j < 5; j++) {
    const a = phase + (tau * j) / 5
    const length = (bud ? 1.2 : 0.88) + 0.16 * cos(5.2 * j + phase)
    s.patch(
      4,
      7,
      (u, t) => {
        const x = 2 * u - 1
        const h = length * t
        const reach = bud ? 0.73 * h : 1.04 * h
        const radius = 0.32 + reach + 0.089 * x * x * (1 - t)
        const w = x * (0.011 + 0.21 * (1 - t) ** 0.74)
        return [
          place(a + 0.11 * t, radius, -0.115 + h * (1.1 - 0.53 * t), w),
          tint(green, lime, 0.13 + 0.43 * t + 0.16 * (1 - abs(x))),
          0.53,
        ]
      },
      5,
    )
  }
}

function centre(s, place, phase, bud, i) {
  if (bud) {
    // The five sutures spiral around the bud towards one closed tip.
    s.patch(
      30,
      12,
      (u, t) => {
        const a = phase - tau * u
        const ridge = (0.5 + 0.5 * cos(5 * (a - phase))) ** 2
        const r =
          0.008 +
          0.18 * (1 - t) ** 4 +
          (0.6 + 0.089 * ridge) * sin(PI * t) ** 0.67
        const color = tint(
          lime,
          i === 6 ? lilac : mist,
          Math.min(1, 0.02 + 1.48 * t),
        ).lerp(green, (i - 6) * 0.16 * (1 - 0.62 * t) + 0.13 * ridge)
        return [place(a + 0.81 * t, r, 3.03 * t), color, 0.63 - 0.17 * t]
      },
      4,
    )
    return
  }
  // Five pale stamens and a longer, three-part recurved stigma.
  s.patch(
    8,
    6,
    (u, t) => [
      place(tau * u, 0.093 - 0.033 * t, 2.16 * t),
      tint(lime, ivory, t),
      0.7,
    ],
    4,
  )
  for (let j = 0; j < 5; j++) {
    const a = phase + (tau * j) / 5
    s.patch(
      5,
      7,
      (u, t) => {
        const r = t < 0.6 ? 0.035 : 0.018 + 0.064 * sin((PI * (t - 0.6)) / 0.4)
        return [
          place(
            a,
            0.11 + 0.18 * t + r * cos(tau * u),
            t * (1.48 + 0.14 * sin(j + phase)),
            r * sin(tau * u),
          ),
          tint(ivory, butter, t ** 2),
          0.67,
        ]
      },
      4,
    )
  }
  for (let j = 0; j < 3; j++) {
    const a = phase + (tau * j) / 3
    s.patch(
      6,
      7,
      (u, t) => {
        const r = 0.014 + 0.048 * (1 - t ** 5)
        const dr = 0.31 * 1.47 * t ** 0.47,
          dh = 0.29 * 2.27 * cos(2.27 * t)
        const roll = (r * cos(tau * u)) / Math.hypot(dr, dh)
        return [
          place(
            a,
            0.025 + 0.31 * t ** 1.47 + roll * dh,
            2.05 + 0.29 * sin(2.27 * t) - roll * dr,
            r * sin(tau * u),
          ),
          tint(ivory, butter, 0.38 * t),
          0.62,
        ]
      },
      4,
    )
  }
}

const columns = 60,
  rows = 18,
  stride = columns + 1,
  count = stride * (rows + 1)
// One continuous five-lobed tube. Keep each strip's length and root ring
// as the mouth turns outwards. The high points travel further than the
// notches. Closing rolls each meridian back around the stationary pistil.
function bell(writer, flower, opening) {
  const { phase, place, i } = flower
  // Precompute each ray once. The slider updates just the radial and
  // longitudinal distances, without allocating vectors per frame.
  const root = place(0, 0, 0),
    axis = place(0, 0, 1).sub(root)
  const ray = new Float64Array(3 * count)
  const rest = new Float64Array(count),
    closed = new Float64Array(count)
  const step = new Float64Array(count),
    ridge = new Float64Array(stride)
  for (let col = 0; col <= columns; col++) {
    const a = (tau * (col % columns)) / columns
    const valley = (0.5 + 0.5 * cos(5 * a)) ** 1.35
    const length =
      (4.17 + 0.12 * sin(3 * a + phase) + 0.055 * sin(11 * a - phase)) *
      (1 - 0.028 * i)
    ridge[col] =
      0.06 * cos(5 * a) +
      0.035 * sin(2 * a + phase) +
      0.012 * cos(15 * a + phase)
    let prev = 0,
      bud = 0.218
    for (let row = 0; row <= rows; row++) {
      const k = row * stride + col,
        t = row / rows
      const u = t - 0.226 * t ** 3 * valley
      const angle = phase - a + 0.092 * sin(3 * a + phase) * t * t + 0.11 * t
      place(angle, 1, 0)
        .sub(root)
        .toArray(ray, 3 * k)
      if (!row) continue
      const f = 0.5 * (u + prev)
      const curl = Math.max(0, (f - 0.49) / 0.51)
      step[k] = (u - prev) * length
      rest[k] =
        1.16 * Math.exp(-6.5 * f) +
        0.12 +
        0.03 * cos(tau * f) +
        (1.68 - 0.115 * i + 0.08 * sin(3 * a + phase)) * curl ** 1.85
      const radius = 0.218 + 0.53 * sin(PI * u) - 0.12 * u * u
      closed[k] = Math.asin(
        Math.max(-0.98, Math.min(0.98, (radius - bud) / step[k])),
      )
      prev = u
      bud = radius
    }
  }
  const points = new Float64Array(count * 3)
  let cursor
  function pose(value) {
    cursor = 0
    const close = Math.max(0, 1 - value),
      extra = Math.max(0, value - 1)
    for (let col = 0; col <= columns; col++) {
      let radius = 0.218,
        h = 0
      for (let row = 0; row <= rows; row++) {
        const k = row * stride + col,
          t = row / rows
        const slope =
          rest[k] + (closed[k] - rest[k]) * close + extra * t * t * 1.53
        radius += step[k] * sin(slope)
        h += step[k] * cos(slope)
        const ripple = ridge[col] * (1 + 0.65 * close) * sin(PI * t)
        const r = radius * (1 + ripple),
          base = 3 * k
        points[base] = root.x + axis.x * h + ray[base] * r
        points[base + 1] = root.y + axis.y * h + ray[base + 1] * r
        points[base + 2] = root.z + axis.z * h + ray[base + 2] * r
      }
    }
  }
  const color = tint(blue, lilac, 0.38 + 0.24 * sin(phase))
  function sample(u, t) {
    const k = Math.round(t * rows) * stride + Math.round(u * columns)
    const keel = (0.5 + 0.5 * cos(5 * tau * u)) ** 5
    const vein = (0.5 + 0.5 * cos(15 * tau * u + 0.52 * sin(PI * t))) ** 4
    const tinting = tint(
      color,
      mist,
      0.083 +
        0.2 * t +
        0.18 * keel +
        0.072 * vein +
        0.038 * cos(7 * tau * u + phase + 1.2 * t),
    ).lerp(ivory, 0.9 * (1 - t) ** 4 + 0.22 * t ** 8)
    return [
      v().fromArray(points, k * 3),
      tinting,
      0.57 - 0.27 * t + 0.08 * keel,
    ]
  }
  if (writer.trace) {
    pose(1)
    return writer.trace(columns, rows, sample, pose, (p) => {
      p.fromArray(points, cursor)
      cursor += 3
    })
  }
  pose(opening)
  writer(columns, rows, sample)
}

export function meshBellflower(b, blade) {
  const cut = b.cut ?? 0
  const s = blade ? null : surface(3)
  const flowers = [],
    heads = [],
    radii = []
  if (s) {
    const H = 35.7 - cut
    s.tube(
      new CatmullRomCurve3([
        v(),
        v(0, H / 3, 0),
        v(0, (2 * H) / 3, 0),
        v(0, H, 0),
      ]),
      [0.165, 0.077],
      (u, t) =>
        tint(dark, green, 0.48 + 0.24 * t + 0.17 * cos(tau * u)).lerp(
          lime,
          t * t * 0.29,
        ),
    )
    foliage(s, cut, b.removed)
  }
  for (const [i, [node, x, h, z, dx, dy, dz, size]] of nodes.entries()) {
    const origin = v(x, h - cut, z)
    const axis = v(dx, dy, dz).normalize(),
      phase = 2.39996 * (i + 1)
    const place = frame(origin, axis, size)
    const bud = i >= 6
    if (s) {
      const root = v(0, node - cut, 0),
        end = place(0, 0, -0.45)
      // Approach the receptacle along its axis, so hanging bells have a
      // hook-shaped pedicel rather than a stalk poking through the wall.
      const shoulder = root
        .clone()
        .lerp(end, 0.47)
        .add(v(x * 0.08, 0.29, z * 0.09))
      const hook = end.clone().addScaledVector(axis, bud ? -0.87 : -1.23)
      const arc = new CubicBezierCurve3(root, shoulder, hook, end)
      const line = new CatmullRomCurve3(arc.getPoints(7))
      s.tube(line, [0.094 - i * 0.003, 0.052], (u, t) =>
        tint(green, lime, 0.04 + 0.35 * t + 0.068 * cos(tau * u)),
      )
      if (i >= 2) bract(s, root, Math.atan2(z, x), i)
      calyx(s, place, phase, bud)
      centre(s, place, phase, bud, i)
      const mid = place(0, 0, bud ? 1.36 : 1.96)
      heads.push(mid)
      radii.push(size * (bud ? 0.75 : 1.82))
    }
    if (!bud) flowers.push({ i, phase, place })
  }
  for (const flower of flowers) bell(blade || s.patch, flower, b.bloom ?? 1)
  if (blade) return
  const mesh = s.mesh()
  const total = count * flowers.length
  Object.assign(mesh.geometry.userData, {
    focusHeads: heads,
    focusRadii: radii,
    petalRanges: [[mesh.geometry.attributes.position.count - total, total]],
  })
  return mesh
}
