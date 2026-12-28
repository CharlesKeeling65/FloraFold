import {
  TAU,
  PI,
  frame,
  gradient,
  oval,
  wood,
  sliver,
  cos,
  sin,
  abs,
  noise,
  clamp,
  bell,
} from './plant-kit.js'
import { toward } from './plant-axis.js'

// A tepal follows an explicit centre line in its flower's own frame.
// radius, rise and half-width are measured in cm. The optional fourth
// ordinate skews one edge forward. The edge stays thin at every scale.
export function tepal(s, f, a, profile, base, tip, opt = {}) {
  const {
    n = 12,
    m = 16,
    kind = 1,
    cup = 0.212,
    bank = 0.139,
    turn = 0,
    ripple = 0.041,
    waves = 4,
    ruffle = 0,
    ribs = 6,
    paint,
    nick = 0,
    thin = 0.05,
  } = opt
  s.patch(
    n,
    m,
    (u, t) => {
      const x = 2 * u - 1,
        y = abs(x),
        v = bell(t)
      const [r, h, w, bias = 0] = profile(t, x, y, v)
      const angle = a + turn * t
      const wave = sin(TAU * waves * t + 0.7 * a + x * 1.97)
      const edge = y ** 3 * wave
      const vein =
        (0.5 + 0.5 * cos((x * ribs + 0.11 * sin(7 * t) + t * 0.15) * PI)) ** 8
      const d =
        w *
        (cup * x * x +
          bank * x +
          ripple * edge +
          0.025 * vein +
          0.027 * (1 - y) ** 9)
      const lip = nick ? (1 - y) ** 7 * t ** 7 * nick : 0
      const point = f.point(
        angle,
        r + bias * x - lip,
        h + d - lip,
        x * w * (1 + ruffle * edge),
      )
      const col = paint
        ? paint(x, t, y, vein, wave)
        : gradient(
            base,
            tip,
            0.108 + 0.682 * t + 0.14 * y + 0.077 * vein + 0.037 * wave * v,
            0.951 + 0.066 * vein + 0.036 * y,
          )
      return [point, col, 0.762 - 0.181 * y - 0.127 * t - thin]
    },
    kind,
  )
}
export function calyx(s, o, d, r, h, count = 5, opt = {}) {
  const {
    phase = 0,
    base = '#385829',
    tip = '#7f943e',
    out = 0.77,
    stem = 0.48,
    kind = 5,
    steps = 5,
  } = opt
  const f = frame(o, d, phase)
  oval(s, f.at(0, h * 0.23), d, r * 0.661, h * stem, base, tip, kind, 8, 5)
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count
    sliver(
      s,
      f.point(a, r * 0.32, -0.067 * h),
      f.point(a, r * out, h * (0.781 + 0.34 * noise(i + phase))),
      f.ray(a + PI / 2),
      r * 0.466,
      base,
      tip,
      f.ray(a, r * 0.193),
      kind,
      steps,
    )
  }
  return f
}
export function filament(s, o, mid, end, r, head, opt = {}) {
  const {
    base = '#b78432',
    tip = '#f4e3a4',
    anther = '#b86d21',
    pollen = '#ffd253',
    axis,
    shape = 1.4,
    n = 5,
    m = 6,
    size = 6,
    phase = 0,
  } = opt
  wood(s, [o, mid, end], r, r * 0.689, base, tip, n, m, 4, phase)
  if (head)
    oval(
      s,
      end,
      axis || toward(mid, end),
      head,
      head * shape,
      anther,
      pollen,
      4,
      size,
      Math.max(3, Math.round(size * 0.6)),
      0.78,
      phase,
    )
}
export function bud(s, base, d, r, h, skin, high, key, opt = {}) {
  const {
    count = 5,
    green = '#52682b',
    over = 0.34,
    n = 20,
    m = 13,
    kind = 1,
    focus = true,
  } = opt
  const f = frame(base, d, key)
  s.patch(
    n,
    m,
    (u, t) => {
      const a = -TAU * u
      const rib = 0.5 + 0.5 * cos(count * a + 1.238 * t)
      const profile =
        r * (0.006 + bell(t) ** 0.568) * (0.96 + 0.059 * rib + 0.083 * t)
      const col = gradient(
        skin,
        high,
        0.127 + 0.75 * t + 0.119 * rib,
        0.971 + 0.054 * rib,
      )
      return [
        f.point(a, profile, h * t),
        gradient(col, green, clamp((over - t + 0.069 * rib) * 7)),
        0.841 - 0.16 * t,
      ]
    },
    kind,
    true,
  )
  if (focus) s.focus(f.at(0, h * 0.52), Math.max(r, h * 0.396))
  return f
}
