import {
  frame,
  V,
  Y,
  Z,
  atan2,
  sin,
  cos,
  abs,
  gradient,
  bell,
  TAU,
  mix,
} from './plant-kit.js'

// Roll the midrib frame to put the upper surface toward a chosen light or
// tangent. Angles remain well defined when the stem tips past horizontal.
export function face(axis, normal = Z) {
  const f = frame(V(), axis)
  return atan2(-normal.dot(f.x), normal.dot(f.z))
}
export const sky = Y.clone().addScaledVector(Z, 0.68).normalize()
export const toward = (a, b) => b.clone().sub(a).normalize()
export const offset = (a, x, y, z = 0) => a.clone().add(V(x, y, z))
export const along = (a, d, t) => a.clone().addScaledVector(d, t)
export const held =
  (s) =>
  (x, y, z = 0) =>
    V(x, y - s.cut, z)

// A continuous fan made of radial sectors. Radial and splayed nerves share
// the same backbone; boundaries coincide all the way to each true sinus.
export function palmate(
  s,
  apex,
  axis,
  radius,
  angles,
  lengths,
  cuts,
  base,
  tip,
  opts = {},
) {
  const {
    turn = 0,
    n = 16,
    m = 18,
    tooth = 0.029,
    fold = 0.046,
    arch = 0.117,
    fall = 0.14,
    skew = 0.18,
    bulge = 0.66,
    rays = 9,
    thin = 0,
  } = opts
  const f = frame(apex, axis, turn)
  for (let l = 0; l < lengths.length; l++) {
    const a0 = angles[l],
      a1 = angles[l + 1]
    s.patch(
      n,
      m,
      (u, t) => {
        const a = mix(a0, a1, u),
          k = 2 * u - 1,
          q = abs(k)
        const wave = bell(u)
        const len = mix(cuts[k > 0 ? l + 1 : l], lengths[l], (1 - q) ** bulge)
        const furrow = 0.5 + 0.5 * cos((rays * t - 0.79 * q + 0.23 * k) * TAU)
        const jag =
          tooth * (0.5 - 0.5 * cos(TAU * u * (n * 0.5))) * wave ** 0.23
        const y = mix(0.021 / radius, len - jag, t),
          x = y * sin(a),
          z = y * cos(a)
        const line = (1 - q) ** 7
        const depth =
          arch * bell(y * 0.91) -
          fall * y * y +
          skew * x * z +
          fold * y * (wave ** 0.78 - 0.62 * line + 0.143 * furrow * wave) +
          0.013 * sin(7 * a + 3 * y) * y * y
        const col = gradient(
          base,
          tip,
          0.075 +
            t * 0.38 +
            0.16 * q +
            0.073 * cos(4 * a) +
            0.16 * line +
            0.19 * t ** 6,
          0.94 + 0.12 * line + 0.076 * furrow ** 5,
        )
        return [
          f.at(radius * x, radius * z, radius * depth),
          col,
          0.78 - 0.153 * t - 0.083 * q - thin,
        ]
      },
      2,
    )
  }
}
