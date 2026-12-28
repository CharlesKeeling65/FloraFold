import {
  frame,
  oval,
  sliver,
  gradient,
  noise,
  cos,
  sin,
  abs,
  TAU,
} from './plant-kit.js'

// The pedicel meets the basal pole. The mark belongs to the apex, pointing
// away from the supporting twig even when the fruit hangs upside down.
export function fruit(s, root, axis, r, base, tip, options = {}) {
  const {
    skin,
    shape = 0.98,
    scar = 0.113,
    phase = 0,
    n = 13,
    m = 9,
    ribs = 0,
    dimple = 0.035,
    focus = true,
    sepals = 0,
    green = '#606128',
  } = options
  const f = frame(root, axis, phase)
  const h = r * shape,
    centre = f.at(0, h)
  const l = frame(centre, axis, phase)
  s.patch(
    n,
    m,
    (u, t) => {
      const a = -TAU * u,
        lat = (0.003 + 0.994 * t) * Math.PI,
        y = -cos(lat),
        w = sin(lat)
      const wr =
        r *
        w *
        (1 +
          ribs * cos(5 * a) * (0.32 + 0.68 * y * y) +
          0.01 * sin(3 * a + phase) * w)
      const dent = dimple * y ** 13
      const col = gradient(
        base,
        tip,
        0.115 + 0.59 * w + 0.22 * t + 0.1 * sin(a + phase) * w,
        0.88 + 0.092 * t + 0.063 * w + 0.028 * sin(a * 5 + 4 * t + phase),
      )
      return [
        l.point(a, wr, h * (y - dent)),
        skin ? skin(col, a, t, w) : col,
        0.98,
      ]
    },
    4,
    true,
  )
  if (scar)
    oval(
      s,
      l.at(0, h * (0.996 - dimple)),
      axis,
      r * scar,
      r * (scar * 0.51),
      '#4f2923',
      '#593429',
      3,
      7,
      4,
      0.88,
      phase,
    )
  if (sepals)
    for (let j = 0; j < sepals; j++) {
      const a = (TAU * j) / sepals
      sliver(
        s,
        f.at(0, r * 0.05),
        f.point(a, r * 0.89, r * (0.44 + 0.31 * noise(phase + j))),
        f.ray(a + TAU / 4),
        r * 0.21,
        green,
        '#929454',
        f.ray(a, r * 0.122, -0.185 * r),
        5,
        5,
        0.03,
        4,
      )
    }
  if (focus) s.focus(centre, r * (shape * 0.21 + 0.79))
  return centre
}
