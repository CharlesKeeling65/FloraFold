import { Color, Quaternion, Vector3 } from 'three'

const { sin, cos, PI } = Math
const turn = 2 * PI
const up = new Vector3(0, 1, 0)

// Work in centimetres about the receptacle. Rotation, scale and translation
// apply to every filament and petal together, without changing the stem.
function frame(origin, axis, scale) {
  const rotation = new Quaternion().setFromUnitVectors(
    up,
    axis.clone().normalize(),
  )
  return (r, a, y, x = 0, z = 0) =>
    new Vector3(x + r * cos(a), y, z + r * sin(a))
      .multiplyScalar(scale)
      .applyQuaternion(rotation)
      .add(origin)
}

const carmine = new Color('#b53258')
const blush = new Color('#ffede4')
export function gardenRose(s, origin, axis, scale, seed, color) {
  const point = frame(origin, axis, scale)
  // An inward fold caps the narrow aperture underneath the spiral.
  s.patch(
    8,
    6,
    (u, v) => {
      const a = (u - 0.5) * 2.94
      return [
        point(
          0,
          0,
          3.12 + 0.62 * v + 0.085 * cos(a),
          0.126 * sin(a),
          0.23 * (0.4 - v) + 0.064 * cos(a),
        ),
        carmine,
        0.52,
      ]
    },
    1,
  )
  const count = 36
  let angle = seed
  // Gradually widen the spiral from a furled heart to the broad guard petals.
  // Advancing one shoulder and tucking the other under gives a handed overlap.
  for (let i = 0; i < count; i++) {
    const f = (i + 0.5) / count
    const phase = 8.63 * i + seed * 1.63
    angle += 2.24 / (1 + 1.78 * f) + 0.12 * sin(phase)
    const facing = angle
    const opening = f * f
    const span = 1.62 / (1 + 0.88 * f) + 1.13 * Math.exp(-i * 0.58)
    const height =
      4.07 +
      0.12 * sin(PI * 2.41 * f) -
      0.19 * opening +
      (0.2 + 0.19 * f) * cos(phase)
    const pigment = new Color(color).lerp(carmine, 0.53 * (1 - f) ** 2)
    const width = i < 8 ? 18 : i < 24 ? 20 : 26
    s.patch(
      width,
      i < 8 ? 8 : 10,
      (u, v) => {
        // Cosine spacing rounds each shoulder without collapsing the side seam.
        const a = (u - 0.5) * 2.97,
          x = sin(a),
          shoulder = cos(a)
        const t = v * (0.72 + 0.28 * shoulder ** 0.72)
        const turnOut = t ** 6
        const rank = i + 1.13 - x * (1.04 + 0.82 * f)
        const reach = 0.033 + 4.13 * (rank / count) ** 1.075
        const theta =
          facing + span * x * (0.44 + 0.56 * sin(2 * t)) + (0.43 - 0.29 * f) * t
        const ripple =
          sin(5 * x + phase) +
          0.47 * sin(10 * x - phase) +
          0.35 * sin(17 * x + 2 * phase) +
          0.17 * sin(22 * x - phase)
        const lip = turnOut * (0.055 + 0.231 * f)
        const bow = sin((2.43 - 0.52 * f) * t) ** 0.78
        const radius =
          (0.027 + 0.26 * f) * (1 - t) +
          reach *
            (bow + lip) *
            (1 +
              0.022 * cos(3 * theta + seed) +
              0.018 * sin(2 * theta - seed) +
              0.021 * sin(phase) +
              0.041 * sin(3.45 * x + phase) * t +
              (0.026 + 0.014 * f) * ripple * t * t)
        const curl =
          (0.04 + 1.59 * opening) *
          turnOut *
          (0.73 + 0.33 * cos(4 * x + phase + 1.12))
        const y =
          height * t ** (0.94 + 0.24 * opening) -
          curl -
          0.14 * f * (1 - t) -
          opening * 1.67 * sin(PI * t ** 0.55) * (1 - t) ** 1.48 +
          (0.122 + 0.085 * f) * ripple * t ** 3 +
          0.39 * x * t * cos(phase)
        const edge = (0.22 + 0.44 * f) * t ** 3 + 0.045 * x * x * v
        const tint = pigment
          .clone()
          .lerp(blush, edge)
          .multiplyScalar(
            (0.66 + 0.34 * v) *
              (0.977 + 0.023 * cos(phase) + 0.014 * cos(24 * x + phase)),
          )
        return [point(radius, theta, y), tint, 0.62 - 0.33 * v - 0.07 * x * x]
      },
      1,
    )
  }
}

const apricot = new Color('#ffc972')
const ivory = new Color('#fff1d7')
const coral = new Color('#ea433a')
export function tulip(s, origin, axis, scale, seed, color) {
  const point = frame(origin, axis, scale)
  // Two offset whorls. Outer tepals are narrower and flare a little farther.
  for (let i = 0; i < 6; i++) {
    const outer = i % 2 === 0
    const phase = seed * 1.41 + i * 2.28
    const angle = seed + (i * turn) / 6 + 0.068 * cos(phase)
    const height = (outer ? 6.55 : 6.22) + 0.31 * sin(phase)
    const width = (outer ? 2.74 : 2.46) + 0.045 * cos(phase)
    const flare = (outer ? 0.82 : 0.39) + 0.39 * sin(phase + 0.82)
    const base = new Color(color).lerp(
      coral,
      (outer ? 0.14 : 0.06) + 0.05 * sin(phase),
    )
    s.patch(
      28,
      18,
      (u, v) => {
        const a = (u - 0.5) * 2.94,
          x = sin(a)
        const ridge = Math.exp(-32 * x * x)
        const tip = 0.78 + 0.22 * cos(a) - (outer ? 0.083 : 0.039) * Math.abs(x)
        const t = v * tip
        const arc =
          (outer ? 1.0 : 1.105) * (0.96 + 0.07 * sin(PI * t) - 0.235 * t ** 4)
        const theta = angle + arc * x + 0.084 * sin(phase) * v
        const vein = cos(
          (18 + 1.2 * sin(phase)) * x + 0.38 * sin(4 * x + 2 * v),
        )
        const curve = sin(2.79 * t) ** 0.61
        const radius =
          0.135 +
          width * curve +
          flare * t ** 8 +
          curve *
            (0.09 * ridge -
              0.13 * x * x +
              0.012 * vein +
              0.08 * sin(4 * x + phase) * t * t +
              0.035 * sin(9 * x - phase) * t +
              0.046 * x * cos(phase))
        const y =
          -0.1 +
          (height + 0.1) * t +
          v *
            v *
            (0.19 * sin(5 * x + phase) +
              0.064 * sin(9.2 * x - phase) +
              0.27 * x * cos(phase))
        const tint = base
          .clone()
          .lerp(apricot, 0.69 * (1 - v) ** 3)
          .lerp(ivory, 0.54 * v ** 5 + 0.22 * x * x * v + 0.09 * ridge)
          .multiplyScalar(
            (0.73 + 0.27 * sin(1.83 * v)) * (0.988 + 0.012 * vein),
          )
        return [
          point(radius, theta, y),
          tint,
          0.61 - 0.33 * v + 0.1 * ridge - 0.05 * x * x,
        ]
      },
      1,
    )
  }
  tulipCentre(s, point, seed)
}

function tulipCentre(s, point, seed) {
  const stem = new Color('#eece66')
  const pollen = new Color('#552637')
  const gold = new Color('#efa23e')
  const pistil = new Color('#b8c861')
  // Six curved filaments carry longitudinally split anthers.
  for (let i = 0; i < 6; i++) {
    const a = seed + (i * turn) / 6
    const h = 1.96 + 0.17 * sin(3 * a + 0.63)
    const around = (r, u, y, d) =>
      point(r, a - turn * u, y, d * cos(a), d * sin(a))
    s.patch(
      6,
      5,
      (u, v) => [
        around(0.089 - 0.041 * v, u, h * v, 0.28 + 0.39 * v),
        stem,
        0.65,
      ],
      4,
    )
    s.patch(
      10,
      8,
      (u, v) => {
        const seam = cos(2 * turn * u)
        const r = 0.012 + 0.143 * sin(PI * v) ** 0.57 * (1 - 0.19 * seam)
        return [
          around(r, u, h - 0.08 + 1.02 * v, 0.68 + 0.19 * v),
          pollen.clone().lerp(gold, 0.14 + 0.1 * seam),
          0.81,
        ]
      },
      4,
    )
  }
  // A three-ribbed ovary and a low, three-lobed stigma.
  s.patch(
    15,
    10,
    (u, v) => {
      const a = seed - turn * u
      const r =
        (0.29 + 0.057 * sin(PI * v) - 0.13 * v ** 4) * (1 + 0.13 * cos(3 * a))
      return [point(r, a, 3.07 * v), pistil.clone().lerp(stem, v ** 3), 0.8]
    },
    4,
  )
  for (let i = 0; i < 3; i++) {
    const a = seed + (i * turn) / 3
    s.patch(
      8,
      6,
      (u, v) => [
        point(
          0.012 + 0.14 * sin(PI * v),
          a - turn * u,
          2.92 + 0.26 * v,
          0.19 * cos(a),
          0.19 * sin(a),
        ),
        stem,
        0.67,
      ],
      4,
    )
  }
}
