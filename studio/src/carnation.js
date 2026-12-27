// A double Dianthus. Each frilled limb grows from a narrow claw inside
// one tubular, five-toothed calyx. All distances are studio centimetres.
import { CatmullRomCurve3, Color, Vector3 } from 'three'
import { surface } from '../../src/garden.js'
import { petals } from './petal-motion.js'

export const carnation = {
  type: 81,
  name: '康乃馨',
  code: 'B81',
  height: 39,
  radius: 4.4,
  color: '#f5a69f',
  leaves: 4,
  role: 'main',
  family: '康乃馨',
  form: '蜜桃粉重瓣',
  bloom: true,
}

const { abs, PI, cos, sin, sqrt } = Math
const tau = 2 * PI
const golden = PI * (3 - sqrt(5))
const v = (x, y, z) => new Vector3(x, y, z)
const axis = v(0.037, 0.54, 1).normalize()
const across = v(0, 1, 0).cross(axis).normalize()
const up = axis.clone().cross(across)
const mix = (a, b, t) => a.clone().lerp(b, Math.min(1, Math.max(0, t)))
const stem = new Color('#548064')
const green = new Color('#416c59')
const chalk = new Color('#95aa8b')
const rib = new Color('#c1cb8e')
const scale = new Color('#638448')
const heart = new Color('#bc4856')
const coral = new Color('#ef7f81')
const peach = new Color('#f9b4a0')
const shell = new Color('#fff1df')

function frame(origin) {
  return (a, r, w, h) =>
    origin
      .clone()
      .addScaledVector(across, r * cos(a) - w * sin(a))
      .addScaledVector(up, r * sin(a) + w * cos(a))
      .addScaledVector(axis, h)
}

// Slender opposite blades alternate by a quarter turn up the stem.
// A nodal swelling remains after removing the pair of clasping leaves.
function node(s, level, i, removed) {
  s.patch(
    12,
    6,
    (u, t) => {
      const swell = sin(PI * t) ** 1.2
      const r = 0.139 - 0.009 * i + 0.072 * swell
      return [
        v(r * cos(tau * u), level + 0.48 * t - 0.24, -r * sin(tau * u)),
        mix(stem, chalk, 0.51 * swell),
        0.89,
      ]
    },
    3,
  )
  if (removed) return
  for (const k of [0, 1]) {
    const a = 0.18 + i * 1.46 + PI * k
    const length = 9.1 - 1.05 * i + 0.49 * cos(7 * a)
    const slope = 0.67 + 0.24 * sin(3 * a) - 0.083 * i
    const arc = 1.32 + 0.78 * cos(2.48 * a)
    s.patch(
      10,
      21,
      (u, t) => {
        const x = 2 * u - 1
        const d = abs(x)
        const vein = (1 - d) ** 8
        const width =
          (0.434 - 0.032 * i) *
          (0.53 + 0.57 * sin(PI * t)) *
          (1 - 0.986 * t ** 1.5)
        const roll = 0.94 * t * sin(a * 5) + 0.21 * sin(7 * t + a)
        const w = x * width
        const h = width * (0.43 * d ** 1.46 + 0.118 * vein)
        const b = slope + arc * t
        const r =
          0.09 +
          (length / arc) * (cos(slope) - cos(b)) -
          cos(b) * (h + w * sin(roll))
        const y =
          level +
          (length / arc) * (sin(b) - sin(slope)) +
          sin(b) * (h + w * sin(roll))
        const z = w * cos(roll) + 0.75 * sin(3.73 * a) * t ** 2
        const p = v(r * cos(a) - z * sin(a), y, r * sin(a) + z * cos(a))
        const tint = mix(
          green,
          chalk,
          0.18 + 0.22 * t + 0.13 * d ** 5 + 0.07 * sin(3 * t + a),
        ).lerp(rib, 0.24 * vein * (1 - t))
        return [p, tint, 0.68 + 0.1 * vein - 0.22 * t]
      },
      2,
    )
  }
}

function stalk(s, cut, place, removed) {
  const h = 32.2 - cut
  const colour = (u, t) =>
    mix(stem, chalk, 0.16 + 0.12 * t + 0.093 * cos(3 * tau * u))
  // Thirteen rings at the base are sampled as the stem capsules.
  s.tube(
    new CatmullRomCurve3([
      v(),
      v(0, h / 3, 0),
      v(0, (h * 2) / 3, 0),
      v(0, h, 0),
    ]),
    [0.17, 0.114],
    colour,
  )
  s.tube(
    new CatmullRomCurve3([
      v(0, h, 0),
      v(0, h + 0.87, 0),
      v(0, h + 1.7, 0),
      v(0.023, h + 2.46, 0.014),
      v(0.047, h + 3.11, 0.177),
      v(0.077, h + 3.66, 0.55),
      place(0, 0, 0, -2.77),
      place(0, 0, 0, -2.45),
    ]),
    [0.114, 0.209],
    (u, t) => colour(u, 1 - t * 0.43),
  )
  for (const [i, y] of [13.1, 19.6, 25.3, 30.1].entries())
    node(s, y - cut, i, removed.includes(i))
}

function calyx(s, place) {
  s.patch(
    50,
    14,
    (u, t) => {
      const a = tau * u
      const vein = cos(20 * a)
      const r = 0.143 + 0.82 * sin(PI * 0.5 * t) ** 1.34 + 0.012 * t * vein
      const h = -2.71 + 2.5 * t
      const tint = mix(
        scale,
        rib,
        0.09 + 0.31 * t + 0.05 * vein + 0.081 * cos(5 * a),
      )
      return [place(a, r, 0, h), tint, 0.81 - 0.19 * t]
    },
    5,
  )
  // The scales overlap the base of the calyx. Its five long teeth flare
  // beneath the outermost petal claws as they leave the green tube.
  for (let i = 0; i < 9; i++) {
    const tooth = i < 5
    const a = tooth ? (i * tau) / 5 : (i * tau) / 4 + 0.27
    s.patch(
      10,
      10,
      (u, t) => {
        const x = 2 * u - 1
        const width = (tooth ? 0.63 : 0.98) * (1 - 0.967 * t ** 1.45)
        const h =
          (tooth ? -0.93 : -2.68) +
          t * (tooth ? 1.27 : 1.43 + 0.25 * cos(a * 3))
        const r = tooth
          ? 0.81 + 0.18 * sin(PI * t * 0.58) + 0.38 * t ** 3
          : 0.14 + 0.78 * t
        const vein = (1 - abs(x)) ** 5
        const p = place(
          a + width * x,
          r + (0.032 * vein - 0.041 * x * x) * (1 - t ** 2),
          0,
          h,
        )
        return [
          p,
          mix(scale, rib, 0.18 + 0.23 * t + 0.15 * vein + 0.25 * x ** 6),
          0.7 - 0.28 * t,
        ]
      },
      5,
    )
  }
  s.patch(
    40,
    4,
    (u, t) => [
      place(-tau * u, 0.003 + 0.93 * t, 0, -0.25 - 0.05 * t * t),
      mix(heart, peach, 0.51 * t),
      0.78,
    ],
    4,
  )
}

// Pitch and curvature are independent. The first few narrow petals stand
// almost upright, while long guard petals sweep outwards and curl back.
// Sample the actual rippled edge, including the short incisions between
// the lobes, so the same outline is visible in shadows and in profile.
function corolla(patch, origin, place, opening) {
  const moving = petals(patch, origin, axis, opening)
  const count = 59
  for (let i = 0; i < count; i++) {
    const f = (i / (count - 1)) ** 0.74
    const seed = 0.46 + 9.973 * i
    const a = golden * i + 0.136 * sin(seed)
    const root = 0.047 + 0.645 * f
    const pitch = -0.0084 + 0.42 * f + 0.064 * f * cos(seed * 3.4)
    const turn = 0.036 + 1.91 * f + 0.21 * f * sin(seed * 0.69)
    const length =
      3.67 + 0.59 * f + 0.19 * sin(seed * 2.12) + 0.145 * cos(seed * 1.513)
    const curve = length / turn
    const span = (0.39 + 1.14 * f ** 0.62) * (1 + 0.11 * sin(seed * 1.67))
    const twist = 0.073 + 0.256 * cos(seed * 2.44)
    const base = mix(heart, coral, 0.19 + 0.44 * f + 0.1 * sin(seed * 1.17))
    const tip = mix(coral, peach, 0.09 + 0.72 * f + 0.224 * cos(1.96 * seed))
    // The narrow central petal stays rolled across the axis of the flower.
    // It anchors focus while its neighbours move away from the centre.
    const petal = i
      ? moving
      : (n, m, bulge, lip, flare, draw) => patch(n, m, draw)
    petal(
      30,
      11,
      0.125 + 0.632 * f,
      0.415 + 1.18 * f,
      0.042 + 0.22 * f,
      (u, t) => {
        const x = 1 - 2 * u
        const d = abs(x)
        const scallop = cos((2.31 + 0.61 * sin(seed)) * PI * x + seed)
        const notch = cos(u * 30 * PI + 0.46 * sin(13 * x + seed))
        const tooth = notch * (0.009 + 0.005 * cos(14 * x + seed))
        const s =
          t +
          t ** 4 * (-0.117 * d ** 3 + 0.02 * scallop + 0.013 * x * cos(seed)) +
          tooth * t ** 9
        const b = pitch + turn * s
        const wide = span * (0.086 + sin(1.78 * t) ** 2.07)
        const w = wide * x
        const wave = sin(
          (2.2 + 0.36 * cos(1.89 * seed)) * PI * x +
            seed +
            0.66 * t +
            0.36 * cos(4 * x + seed),
        )
        const ripple = cos(
          (4.89 + 0.57 * sin(2.64 * seed)) * PI * x + 1.63 * seed + 0.51 * t,
        )
        const frill =
          wide *
          (0.202 * wave * t ** 1.87 + 0.058 * ripple * t ** 3) *
          (1 - 0.34 * d ** 3)
        const fold = frill + wide * (0.054 * x * x + twist * x) * t
        const r = root + curve * (cos(pitch) - cos(b)) - cos(b) * fold
        const h = -0.385 + curve * (sin(b) - sin(pitch)) + sin(b) * fold
        const p = place(a + 0.075 * sin(seed * 2.76) * t * t, r, w, h)
        const tint = mix(base, tip, 1 - (1 - t) ** 2.18)
          .lerp(
            shell,
            (0.31 + 0.103 * f + 0.081 * sin(seed + 6 * x) + 0.051 * ripple) *
              t ** 6 +
              0.086 * d ** 3,
          )
          .multiplyScalar(0.946 + 0.037 * wave + 0.017 * ripple)
        return [p, tint, 0.55 - 0.37 * t + 0.045 * wave]
      },
    )
  }
}

export function meshCarnation(b, blade) {
  const cut = b.cut ?? 0
  const origin = v(0.19, 37.47 - cut, 3.33)
  const place = frame(origin)
  if (blade) return corolla(blade, origin, place, b.bloom ?? 1)
  const s = surface(3)
  stalk(s, cut, place, b.removed ?? [])
  calyx(s, place)
  let count = 0
  const patch = (cols, rows, sample) => {
    count += (cols + 1) * (rows + 1)
    s.patch(cols, rows, sample)
  }
  corolla(patch, origin, place, b.bloom ?? 1)
  const m = s.mesh()
  Object.assign(m.geometry.userData, {
    focusHeads: [place(0, 0, 0, 2.939)],
    petalRanges: [[m.geometry.attributes.position.count - count, count]],
  })
  return m
}
