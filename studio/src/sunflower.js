// A single cut Helianthus. All distances are centimetres. The receptacle,
// not the distal end of the ray florets, anchors the opening and AF target.
import { CatmullRomCurve3, Color, Vector3 } from 'three'
import { surface } from '../../src/garden.js'
import { petals } from './petal-motion.js'

export const sunflower = {
  type: 79,
  name: '向日葵',
  code: 'B79',
  height: 37,
  radius: 6.4,
  color: '#ffc126',
  leaves: 3,
  role: 'main',
  family: '向日葵',
  form: '金黄单头',
  bloom: true,
}

const { abs, PI, cos, sin, sqrt } = Math
const tau = 2 * PI
const golden = PI * (3 - sqrt(5))
const v = (x, y, z) => new Vector3(x, y, z)
const axis = v(0.055, 0.385, 1).normalize()
const across = v(0, 1, 0).cross(axis).normalize()
const vertical = axis.clone().cross(across)

function frame(o) {
  return (a, r, w, h) =>
    o
      .clone()
      .addScaledVector(across, r * cos(a) - w * sin(a))
      .addScaledVector(vertical, r * sin(a) + w * cos(a))
      .addScaledVector(axis, h)
}
const green = new Color('#315928')
const edge = new Color('#74933d')
const rib = new Color('#b8be6a')
const bark = new Color('#597439')
const gold = new Color('#ffb409')
const lemon = new Color('#ffe460')
const ochre = new Color('#ba5812')
const heart = new Color('#33180f')
const amber = new Color('#884217')
const pollen = new Color('#ffbc2d')
const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)))

// The petiole, blade and the raised serrated edge are one removable group.
// Long basal lobes sweep back on each side of the petiole. The midrib turns
// down towards the point; lateral veins follow the corrugation of the sheet.
const leaves = [
  [15.6, 0.27, 7.2, 2.99, 2.55, -0.46],
  [20.4, 3.24, 7.7, 3.21, 2.4, 0.35],
  [26.8, -0.83, 5.7, 2.28, 1.85, 0.37],
]
function leaf(s, cut, [node, a, length, width, petiole, roll]) {
  const radial = v(cos(a), 0, sin(a))
  const side = v(-sin(a), 0, cos(a))
  const point = (x, y, z) =>
    v(0, node - cut + y, 0)
      .addScaledVector(radial, x)
      .addScaledVector(side, z)
  const base = point(petiole, 1.73, 0)
  s.tube(
    new CatmullRomCurve3([
      point(0, 0, 0),
      point(petiole * 0.28, 0.88, -0.08),
      point(petiole * 0.67, 1.38, -0.11),
      base,
    ]),
    [0.148, 0.085],
    (u, t) => mix(bark, rib, 0.12 + 0.34 * t + 0.04 * cos(tau * u)),
    2,
  )
  s.patch(
    16,
    40,
    (u, t) => {
      const x = u * 2 - 1,
        d = abs(x)
      const edgeTooth =
        (0.035 + 0.008 * cos(a + 35 * t)) * cos(40 * PI * t) * d ** 5
      const wide = width * (0.007 + sin(PI * t) ** 0.7 * (1.41 - 0.97 * t))
      const w = wide * x * (1 + edgeTooth + 0.05 * x * sin(7 * t + a))
      const sweep = length * (t - 0.79 * t * (1 - t) ** 6 * d * d)
      const main = (1 - d) ** 14
      const vein =
        Math.max(0, cos(tau * (4.6 * t - 0.78 * d + 0.054 * x - 0.17))) ** 5
      const rise =
        length * t * (0.34 - 0.81 * t) +
        wide * (0.18 * d * d + 0.088 * main - 0.052 * vein)
      const p = base
        .clone()
        .addScaledVector(radial, sweep)
        .addScaledVector(side, w * cos(roll) + 0.37 * sin(a) * t * t)
      p.y +=
        rise +
        w * sin(roll + 0.2 * sin(t * 4)) +
        0.1 * d ** 3 * sin(PI * t) * sin(32 * t + a)
      const pigment = mix(
        green,
        edge,
        0.06 + 0.19 * d + 0.16 * t + 0.05 * sin(9 * t + 5 * w),
      ).lerp(rib, (0.41 * main + 0.089 * vein * (1 - d)) * (1 - 0.71 * t))
      return [p, pigment, 0.68 + 0.17 * main - 0.18 * d]
    },
    2,
  )
}

function stalk(s, cut, place, removed) {
  const height = 32 - cut
  const stemTint = (u, t) =>
    mix(bark, rib, 0.08 + 0.18 * t + 0.14 * cos(3 * tau * u))
  // Keep the twelve main internode segments first for the stem capsules.
  s.tube(
    new CatmullRomCurve3([
      v(),
      v(0, height / 3, 0),
      v(0, (2 * height) / 3, 0),
      v(0, height, 0),
    ]),
    [0.35, 0.262],
    stemTint,
  )
  s.tube(
    new CatmullRomCurve3([
      v(0, height, 0),
      v(0, height + 1.38, 0),
      v(0, height + 2.73, 0),
      v(0.13, height + 3.68, 0.36),
      place(0, 0, 0, -0.96),
    ]),
    [0.262, 0.339],
    (u, t) => stemTint(u, 1 - 0.48 * t),
  )
  for (const [i, l] of leaves.entries())
    if (!removed.includes(i)) leaf(s, cut, l)
}

// A convex green cup under the disc, with overlapping pointed phyllaries.
// The longer outer bracts turn outwards at the back of the flower.
function involucre(s, place) {
  s.patch(
    54,
    9,
    (u, t) => {
      const a = tau * u
      const r = 0.23 + 2.07 * sin(PI * 0.5 * t)
      const h = -1.34 + 1.34 * t + 0.023 * cos(a * 18) * sin(PI * t)
      return [
        place(a, r, 0, h),
        mix(bark, edge, t * 0.71 + 0.12 * cos(13 * a)),
        0.9,
      ]
    },
    5,
  )
  for (let i = 0; i < 29; i++) {
    const outer = i < 12
    const a = i * golden
    const phase = 4.76 * i
    const w = (outer ? 0.69 : 0.56) + 0.077 * cos(phase)
    const root = outer ? 0.87 : 1.39
    const length = (outer ? 2.2 : 1.99) + 0.25 * cos(1.6 * phase)
    s.patch(
      8,
      10,
      (u, t) => {
        const x = u * 2 - 1
        const spread = 0.04 + 0.96 * sin(PI * t) ** 0.76 * (1.31 - 0.73 * t)
        const z =
          (outer ? -1.24 : -1.05) +
          (outer ? 0.238 : 0.272) * (1 - t) ** 4 +
          (outer ? 0.99 : 1.14) * t -
          (0.99 + 0.3 * sin(phase)) * t ** 3 +
          (outer ? -0.11 : 0.21) * t +
          spread *
            (0.12 * x * x + 0.084 * x * sin(phase) - 0.057 * (1 - abs(x)) ** 4)
        const p = place(
          a + 0.09 * t * sin(phase),
          root + t * length,
          w * x * spread,
          z,
        )
        return [
          p,
          mix(green, edge, 0.25 + 0.33 * t + 0.17 * cos(phase)).lerp(
            rib,
            0.22 * (1 - abs(x)) ** 6 + 0.07 * abs(x) ** 6,
          ),
          0.67 - 0.21 * t,
        ]
      },
      5,
    )
  }
}

// A Fibonacci arrangement gives intersecting parastichies without a polar
// texture seam. The growing centre is tight and olive. Around it the dark
// tubular florets open out into a narrow irregular ring of golden pollen.
const discRadius = 2.3
const discHeight = (f) => 0.37 * (1 - f * f) + 0.055 * sin(PI * f)
function disc(s, place) {
  s.patch(
    54,
    9,
    (u, t) => [
      place(-tau * u, 0.004 + (discRadius - 0.004) * t, 0, discHeight(t)),
      heart,
      0.94,
    ],
    4,
  )
  const count = 449
  for (let i = 0; i < count; i++) {
    const a = i * golden
    const f = sqrt(i / count)
    // Offset the first floret slightly so the geometric axis lands on its
    // lip, even for a single ray through the exact middle of the disc.
    const r = i ? f * 2.195 : 0.03
    const random = 0.5 + 0.5 * sin(i * 182.11)
    const ripe = Math.min(
      1,
      Math.max(0, (f - 0.773) * 6.1 + 0.31 * (random - 0.5)),
    )
    const lift = 0.125 + 0.055 * random + ripe * 0.115
    const base = discHeight(f) - 0.057
    const bulb = mix(heart, amber, 0.19 + 0.51 * random).lerp(
      bark,
      0.85 * (1 - f) ** 7,
    )
    const bloom = mix(bulb, pollen, ripe * (0.39 + 0.51 * random))
    const w = 0.086 + 0.014 * random
    // The inner florets are still domed buds. Spend the saved rings on
    // five distinct lobes at the open rim without increasing draw calls.
    const open = f > 0.854
    const phase = 1.75 * sin(32.22 * i)
    s.patch(
      open ? 10 : 5,
      open ? 3 : 2,
      (u, t) => {
        const az = tau * u + phase
        const tooth = open && Math.round(u * 10) % 2 ? 1 : 0
        const bend = sin(2 * az + a)
        const radius =
          w *
          (t === 0
            ? 0.61
            : t === 1
              ? 0.092 + 0.055 * ripe
              : t > 0.5
                ? 0.81 + 0.19 * tooth + 0.041 * bend
                : 0.91 + 0.05 * bend)
        const y =
          t === 0
            ? 0
            : t === 1
              ? 1 - 0.093 * ripe
              : t > 0.5
                ? 0.919 + 0.089 * tooth + 0.022 * bend
                : 0.61 + 0.036 * bend
        const x = radius * cos(az)
        const p = place(
          a,
          r + x + 0.031 * f * t,
          radius * sin(az) + 0.016 * sin(phase) * t,
          base + lift * y - 0.29 * f * x,
        )
        const tint =
          t === 0
            ? heart
            : t === 1
              ? mix(bloom, heart, 0.18 + 0.58 * ripe)
              : t > 0.5
                ? mix(bloom, lemon, 0.19 * tooth * ripe)
                : mix(heart, bulb, 0.53 + 0.32 * bend)
        return [p, tint, 0.88]
      },
      4,
    )
  }
}

// The two staggered whorls emerge from different rings of the same disc.
// Keeping the claw fixed preserves the joint in both the full and traced mesh.
function rays(patch, origin, place, opening) {
  const ray = petals(patch, origin, axis, opening)
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 21; i++) {
      const seed = (i + row * 17.32) * golden
      const a =
        (tau * (i + 0.5 * row)) / 21 + 0.015 * sin(1.19 * i + 0.33 * row)
      const root = 2.18 - 0.105 * row
      const length =
        4.21 - 0.42 * row + 0.23 * sin(seed * 3.81) + 0.13 * cos(5 * a)
      const width = 0.603 - 0.052 * row + 0.047 * sin(seed + 2.3)
      const curl = 0.285 * sin(seed) + 0.41 * cos(a * 2)
      const twist = 0.419 + 0.056 * sin(7 * seed)
      const bright = mix(gold, lemon, 0.18 + 0.14 * sin(2.3 * seed))
      ray(
        12,
        14,
        1.09 - 0.25 * row,
        2.56 - 0.61 * row,
        0.23 - 0.09 * row,
        (u, t) => {
          const x = 1 - 2 * u
          const d = abs(x)
          const bow = sin(PI * t)
          const lip = t ** 5
          const wide =
            width * (0.103 + bow ** 0.77 * (0.65 + 0.63 * t) - 0.016 * lip)
          const wing = wide * x
          const fluting = cos(3 * PI * x + 0.14 * sin(4 * t + seed))
          const r =
            root +
            t * length -
            0.009 * d * d * lip +
            0.0011 * cos(3 * PI * x) * lip
          const fold =
            wide *
            (0.142 * x * x - 0.049 * fluting + 0.064 * x * sin(t * 6 + seed))
          const z =
            -0.166 +
            0.176 * row +
            t * (0.1 + 1.09 * row) +
            0.47 * bow +
            curl * t * t +
            0.13 * lip * sin(seed + 7 * a) +
            fold +
            wing * twist * (0.78 + 0.22 * t)
          const p = place(a + 0.016 * t * sin(seed * 4), r, wing, z)
          const tint = mix(ochre, bright, 1 - (1 - t) ** 6)
            .lerp(lemon, 0.11 + 0.21 * t ** 3 + 0.06 * fluting + 0.048 * d)
            .multiplyScalar(0.971 + 0.026 * cos(2 * PI * x + seed))
          return [p, tint, 0.51 - 0.24 * t + 0.035 * fluting]
        },
      )
    }
  }
}

export function meshSunflower(b, blade) {
  const cut = b.cut ?? 0
  const origin = v(0.31, 36.8 - cut, 2.24)
  const place = frame(origin)
  if (blade) return rays(blade, origin, place, b.bloom ?? 1)
  const s = surface(3)
  stalk(s, cut, place, b.removed ?? [])
  involucre(s, place)
  disc(s, place)
  let count = 0
  rays(
    (cols, rows, sample) => {
      count += (cols + 1) * (rows + 1)
      s.patch(cols, rows, sample)
    },
    origin,
    place,
    b.bloom ?? 1,
  )
  const m = s.mesh()
  // The guard fits the petal outline of this single, broad flower instead
  // of assigning a spherical collision volume to a nearly flat head.
  Object.assign(m.geometry.userData, {
    focusHeads: [place(0, 0, 0, 0.443)],
    petalRanges: [[m.geometry.attributes.position.count - count, count]],
  })
  return m
}
