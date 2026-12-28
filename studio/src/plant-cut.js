// Shared paths only. All coordinates in cm; a cut shifts the canopy rigidly.
import { V, stem, wood, gradient, sin, cos, TAU, gold } from './plant-kit.js'
import { held } from './plant-axis.js'

export function stock(b, h, thick, dx, dz, options = {}) {
  const {
    start = 16,
    dark = '#40512a',
    fresh = '#92a353',
    taper = 0.6,
    wave = 0.34,
    bend = 0.33,
  } = options
  const s = stem(b, start, thick, dark, fresh, 0.91)
  const at = held(s),
    base = s.y(start),
    end = at(dx, h, dz)
  const part = (t, x, z) =>
    base
      .clone()
      .lerp(end, t)
      .add(V(wave * x, 0, bend * z))
  const line = wood(
    s,
    [
      base,
      part(0.23, -0.74, -0.28),
      part(0.52, 0.69, -1),
      part(0.79, 0.51, -0.57),
      end,
    ],
    thick * 0.91,
    thick * taper,
    dark,
    fresh,
    10,
    31,
  )
  return { s, at, line, end }
}
export function shoot(s, base, tip, w, settings = {}) {
  const {
    rise = -0.32,
    x = 0,
    z = 0,
    taper = 0.54,
    baseColor = '#49592e',
    tipColor = '#94a357',
    n = 7,
    m = 13,
  } = settings
  return wood(
    s,
    [
      base,
      base
        .clone()
        .lerp(tip, 0.34)
        .add(V(x * 0.65, rise, z * 0.56)),
      base
        .clone()
        .lerp(tip, 0.72)
        .add(V(x, 0.71 * rise, z)),
      tip,
    ],
    w,
    w * taper,
    baseColor,
    tipColor,
    n,
    m,
  )
}
export function nerves(base, tip, n = 7, bend = 0.51, extra = 0.06) {
  return (x, t, y, rib) => {
    const vein =
      (0.5 +
        0.5 * cos(TAU * (t * n - bend * y + 0.057 * x) + 0.44 * sin(t * 31))) **
      15
    return gradient(
      base,
      tip,
      0.16 +
        0.417 * t +
        0.093 * y +
        0.1 * rib +
        (0.043 + 0.093 * t) * sin(4 * x + 2 * t) +
        extra * vein +
        0.134 * (1 - y) ** 15,
      0.898 +
        0.139 * vein +
        0.038 * cos(TAU * (t * 8 - y)) +
        0.171 * (1 - y) ** 17,
    )
  }
}
// Disjoint contiguous groups include blade, midrib and petiole. Removing one
// does not renumber the others or affect any random seed in the flower.
export function leaved(
  s,
  line,
  count,
  maker,
  lo = 0.05,
  hi = 0.69,
  phase = 0.5,
) {
  for (let i = 0; i < count; i++) {
    if (!s.visible(i)) continue
    const t = count > 1 ? i / (count - 1) : 0.5,
      a = phase + gold * i + sin(7 * i) * 0.12
    const o = line.getPoint(lo + t * (hi - lo))
    maker(o, i, t, a)
  }
}
