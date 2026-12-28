// Split dried cotton capsules. Each valve cradles a lock of lint. The
// narrow open gaps between adjacent locks expose the dried inner walls.
import {
  V,
  Y,
  frame,
  stem,
  wood,
  oval,
  sliver,
  gradient,
  noise,
  bell,
  sin,
  cos,
  abs,
  PI,
  TAU,
  clamp,
} from './plant-kit.js'
import { cedar } from './plant-conifers.js'

function lint(s, f, a, h, r, k, i) {
  const tilt = f.ray(a, 0.49 + 0.14 * noise(i), 0.89)
  const l = frame(f.point(a, r * 0.45, h * 0.94), tilt, a)
  const dark = gradient('#80644e', '#c5ab82', noise(k))
  const light = gradient('#fffef6', '#f6f2ea', noise(k))
  // Three scales of crimp: the broad lobes, puckered folds and stray fibres.
  const sample = (u, t) => {
    const phi = -u * TAU,
      v = PI * (0.001 + 0.998 * t),
      end = -cos(v),
      edge = sin(v)
    const x = cos(phi) * edge,
      z = sin(phi) * edge
    const ridge =
      sin(4.3 * x + sin(5 * z + end) + k) * sin(4.75 * z + end * 2 + k)
    const groove = sin(10 * x + k - 4 * z + 3 * end) * sin(10 * z + end * 9)
    const fuzz = cos(26 * end + x * 11 + k) * sin(23 * x - 15 * z + k)
    const w = 1 + ridge * 0.071 + groove * 0.046 + fuzz * 0.026
    const p = l.at(
      r * 0.563 * x * w,
      h * (0.95 * end * w + 0.02 * ridge),
      r * 0.552 * z * w,
    )
    const c = gradient(
      dark,
      light,
      clamp(0.23 + 1.56 * t + 0.045 * ridge - 0.075 * groove),
      0.941 + 0.055 * groove + 0.029 * fuzz + 0.031 * ridge,
    )
    return [p, c, 0.87 - 0.3 * t]
  }
  s.patch(40, 26, sample, 1, 'dome')
  for (let j = 0; j < 192; j++) {
    const seed = 310 * i + j + 19
    const u = noise(seed),
      t = 0.32 + 0.57 * noise(seed + 981)
    const [p, c] = sample(u, t)
    const [q] = sample(
      u + 0.012 * (noise(seed + 423) - 0.5),
      t + 0.022 + 0.038 * noise(seed + 426),
    )
    const normal = p.clone().sub(l.o).normalize()
    sliver(
      s,
      p.clone().addScaledVector(normal, -0.071),
      q.clone().addScaledVector(normal, -0.052),
      normal.clone().cross(q.clone().sub(p)).normalize(),
      0.005 + 0.008 * noise(seed + 666),
      c,
      light,
      normal.multiplyScalar(0.087 + 0.119 * noise(seed + 543)),
      1,
      3,
      0.12,
      1,
    )
  }
}
function valve(s, f, a, k, r, n) {
  const curl = 0.11 + 0.17 * noise(k)
  s.patch(
    23,
    21,
    (u, t) => {
      const x = u * 2 - 1,
        y = abs(x)
      const wave = sin(t * 9 + k + 2 * x)
      const rib = (1 - y) ** 12
      const tears = 0.028 * sin(37 * t + 2 * x + k) + 0.018 * sin(63 * t + k)
      const span =
        0.415 +
        0.324 * bell(t) ** 0.79 -
        0.405 * t ** 1.47 +
        tears * bell(t) * y ** 3
      const phi = a + (PI / n) * span * x + 0.09 * wave * t
      const w = 0.883 * bell(t * 0.62) ** 0.95 + curl * t ** 3 + 0.015 * t
      const vein = sin(22 * x + 0.7 * sin(t * 5 + k) + 4 * t)
      const p = f.point(
        phi,
        r *
          (0.092 +
            w +
            0.09 * rib +
            0.023 * vein -
            0.097 * y ** 1.7 +
            0.053 * cos(7 * x + k) * t ** 4),
        r *
          (-0.04 +
            0.975 * t +
            0.053 * wave * y ** 2 -
            0.083 * t ** 6 * y +
            noise(k + 124) * 0.27 * t * t),
      )
      const c = gradient(
        '#412421',
        '#ae794b',
        0.045 +
          0.32 * t +
          0.19 * vein +
          0.14 * y +
          0.21 * rib +
          0.1 * wave +
          0.17 * t ** 7,
      )
      return [p, c, 0.78 - 0.31 * t]
    },
    5,
  )
  // Folded, jagged remnant under each valve.
  s.patch(
    11,
    9,
    (u, t) => {
      const x = u * 2 - 1,
        y = abs(x)
      const phi =
        a + (PI / n) * (0.42 + 0.42 * bell(t) - 0.397 * t) * x - 0.14 * t
      const tooth = (1 + sin(25 * t)) * 0.045 * y ** 3
      const w = (0.11 + 0.58 * t + 0.13 * bell(t) + tooth) * r
      return [
        f.point(
          phi,
          w,
          r *
            (-0.024 -
              0.23 * t +
              0.16 * bell(t) +
              0.07 * y +
              0.06 * sin(k + 7 * x) * t),
        ),
        gradient('#593221', '#805031', 0.19 + 0.42 * t + 0.22 * cos(9 * x)),
        0.7,
      ]
    },
    5,
  )
}
function boll(s, o, axis, r, n, phase) {
  const f = frame(o, axis, phase)
  s.focus(f.at(0, r * 0.52), r * 1.028)
  oval(
    s,
    f.at(0, r * 0.36),
    axis,
    r * 0.49,
    r * 0.45,
    '#583421',
    '#a46f41',
    4,
    16,
    9,
  )
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n,
      k = phase * 78 + j
    valve(s, f, a - PI / n, k, r, n)
    lint(
      s,
      f,
      a,
      r * (0.62 + 0.114 * noise(k + 18)),
      r * (0.942 + 0.104 * noise(k + 32)),
      k,
      Math.floor(phase * 120) + j,
    )
  }
}
function cotton(b) {
  const s = stem(b, 19, 0.205, '#70513b', '#926039', 0.81)
  const p = (x, y, z) => V(x, y - s.cut, z)
  const branch = wood(
    s,
    [
      s.y(19),
      p(0.16, 23, -0.1),
      p(-0.42, 28, -0.54),
      p(0.27, 32.3, -0.8),
      p(-0.39, 36.2, -1.15),
      p(0.71, 39.54, -0.26),
    ],
    0.174,
    0.106,
    '#623c2a',
    '#805737',
    10,
    30,
  )
  const heads = [
    [
      0.155,
      p(1.6, 23.08, 0.8),
      p(4.3, 24.6, 1.54),
      p(5.18, 26.45, 2.4),
      V(0.51, 0.57, 0.74),
      2.86,
      4,
      0.37,
    ],
    [
      0.346,
      p(-2.19, 26.51, 0.4),
      p(-5, 28.13, 1.84),
      p(-6.13, 30.43, 2.12),
      V(-0.63, 0.68, 0.46),
      3.26,
      5,
      1.72,
    ],
    [
      0.606,
      p(1.47, 32.8, -1.83),
      p(4.49, 34.15, -3.09),
      p(5.68, 35.84, -3.43),
      V(0.64, 0.72, -0.33),
      2.67,
      4,
      2.43,
    ],
  ]
  heads.forEach(([u, bend, joint, end, d, r, n, a], i) => {
    const fork = branch.getPoint(u)
    const stalk = wood(
      s,
      [fork, bend, joint, end],
      0.12,
      0.081,
      '#744831',
      '#aa7950',
      8,
      18,
    )
    for (const [path, t] of [
      [branch, u],
      [stalk, 0.667],
    ]) {
      const axis = path.getTangent(t),
        base = path.getPoint(t)
      oval(s, base, axis, 0.199, 0.24, '#563421', '#855436', 3, 9, 5)
      const side = frame(base, axis, a)
      wood(
        s,
        [base, side.at(-0.32, 0.18, 0.06), side.at(-0.54, 0.26, 0.07)],
        0.082,
        0.033,
        '#774c32',
        '#b19764',
        5,
        4,
      )
    }
    boll(s, end, d, r, n, a)
  })
  boll(s, branch.getPoint(1), V(0.25, 0.75, 0.78), 3.43, 4, 0.86)
  return s.finish(0.91)
}
export function grow(b, def) {
  return def.slug === 'cotton' ? cotton(b) : cedar(b, def)
}
