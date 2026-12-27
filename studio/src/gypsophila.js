// Gypsophila paniculata. Coordinates and organ dimensions are in cm.
// One real stem, its opposite leaves and the terminal cymes share one draw.
import { CatmullRomCurve3, Color, Quaternion, Vector3 } from 'three'
import { surface } from '../../src/garden.js'
import { petals } from './petal-motion.js'

export const gypsophila = {
  type: 76,
  name: '满天星',
  code: 'B76',
  height: 33,
  radius: 0.55,
  color: '#fffcf6',
  leaves: 3,
  role: 'filler',
  family: '满天星',
  form: '白色重瓣',
  bloom: true,
}

const { sin, cos, PI, abs } = Math
const turn = 2 * PI
const vec = (x, y, z) => new Vector3(x, y, z)
const up = vec(0, 1, 0)
const polar = (a, r, y) => vec(r * cos(a), y, r * sin(a))
const tint = (a, b, t) => a.clone().lerp(b, t)
const moss = new Color('#536b3e'),
  sage = new Color('#97a364')
const calyx = new Color('#748942'),
  ivory = new Color('#fffff9')
const throat = new Color('#dfd397'),
  pollen = new Color('#f3c766')
const base = new Color('#436045'),
  edge = new Color('#8c9f6a')

// Distance to the floral forks is independent of cutting or pruning.
// Pairs leave the same node, with unequal extension and a changing plane.
// Each row is [node height, fork x/y/z, orientation of the terminal spray].
const sprays = [
  [18.7, -5.45, 23.6, 1.41, 1.1],
  [18.7, 4.85, 24.6, -2.02, 0.72],
  [21.5, 1.55, 25.3, 4.82, -0.17],
  [21.5, -1.32, 26.1, -4.67, 2.67],
  [24.1, 4.42, 27.2, 1.47, 1.37],
  [24.1, -4.28, 27.6, -1.98, -1.43],
  [26.7, -1.91, 28.52, 3.52, 0.37],
  [26.7, 2.19, 28.24, -2.87, 0.05],
  [28.7, 0.23, 30.09, 0.44, 1.57],
]

// Local radial, tangential and axial distances in the flower's own frame.
function frame(origin, axis) {
  const q = new Quaternion().setFromUnitVectors(up, axis)
  return (a, r, w, h) =>
    vec(r * cos(a) - w * sin(a), h, r * sin(a) + w * cos(a))
      .applyQuaternion(q)
      .add(origin)
}
function branch(s, root, tip, wide, narrow, segments) {
  const d = tip.clone().sub(root)
  const len = d.length()
  const axis = d.normalize()
  const place = frame(root, axis)
  const sag = up
    .clone()
    .addScaledVector(axis, -axis.y)
    .multiplyScalar(-0.065 * len)
  s.patch(
    4,
    segments,
    (u, t) => {
      const r = wide + (narrow - wide) * t
      return [
        place(-turn * u, r, 0, t * len).addScaledVector(sag, sin(PI * t)),
        tint(moss, sage, 0.19 + 0.48 * t + 0.1 * cos(turn * u)),
        0.84,
      ]
    },
    3,
  )
}
function leafPair(s, y, a, length) {
  for (const side of [0, 1]) {
    const angle = a + PI * side
    const L = length * (1 - 0.16 * side)
    s.patch(
      4,
      8,
      (u, t) => {
        const x = 2 * u - 1
        const rib = 1 - abs(x)
        const w = 0.081 * L * x * (0.04 + sin(PI * t) ** 0.78)
        const point = polar(
          angle,
          L * t * (0.43 + 0.49 * t),
          y + L * t * (1.12 - 0.59 * t) + 0.23 * abs(w),
        )
        point.add(polar(angle + PI / 2, w, 0.33 * w * t))
        return [
          point,
          tint(base, edge, 0.2 + 0.23 * t + 0.29 * abs(x) + 0.18 * rib ** 4),
          0.68 - 0.2 * abs(x),
        ]
      },
      2,
    )
  }
}

// The five green ribs form a continuous cup around the base of the petals.
// The unopened flowers retain a folded, ivory bud above the same cup.
function sepals(s, place, size, bud) {
  s.patch(
    10,
    4,
    (u, v) => {
      const a = -turn * u
      // Turn the rim inward over the root ring. Filaments and petal claws
      // emerge from the same receptacle rather than hanging in a hollow cup.
      if (v === 1) return [place(a, 0.003, 0, size * 0.019), throat, 0.65]
      const t = v / 0.75
      const lobe = 0.5 + 0.5 * cos(a * 5)
      const r = 0.019 + size * (0.105 + 0.017 * lobe) * sin(1.5 * t)
      const y = size * (-0.159 + 0.173 * t + 0.074 * lobe * t ** 3)
      return [
        place(a, r, 0, y),
        tint(moss, calyx, 0.18 + 0.56 * t + 0.15 * lobe),
        0.55,
      ]
    },
    5,
  )
  if (bud) {
    s.patch(
      10,
      5,
      (u, t) => {
        const a = -turn * u
        const seam = 0.5 + 0.5 * cos(a * 5)
        const r = size * (0.006 + (0.166 - 0.017 * seam) * sin(PI * t) ** 0.67)
        return [
          place(a + 0.48 * t, r, 0, size * (0.385 * t - 0.052)),
          tint(sage, ivory, Math.min(1, 0.07 + 0.96 * t + 0.16 * seam)),
          0.52,
        ]
      },
      4,
    )
    return
  }
  // Four filaments, flaring to their pollen tips. Keep them stationary when
  // folding the white whorls so that the flower centre is a stable AF target.
  for (let i = 0; i < 4; i++) {
    const a = (i * turn) / 4
    s.patch(
      3,
      3,
      (u, t) => {
        const r = t > 0.5 && t < 1 ? 0.026 : 0.01
        const h = (0.178 + 0.026 * sin(i * 7)) * t
        const ring = -turn * u
        const p = place(
          a,
          size * (0.021 + 0.046 * t + r * cos(ring)),
          size * r * sin(ring),
          size * h,
        )
        return [p, tint(throat, pollen, t), 0.62]
      },
      4,
    )
  }
}

function corolla(patch, flower, opening) {
  const { origin, axis, place, size, phase } = flower
  const blade = petals(patch, origin, axis, opening)
  const mature = 0.81 + 0.19 * sin(phase * 2.7)
  // A short, twisted inner whorl and two overlapping five-petal whorls.
  // Only alter the natural rest pose here. petals() holds the insertion
  // line fixed and preserves the sampled midrib lengths during adjustment.
  for (let i = 0; i < 14; i++) {
    const rank = Math.floor(i / 5)
    const seed = phase + i * 2.4
    const a =
      phase +
      rank * 0.58 +
      (turn * (i % 5)) / (rank === 2 ? 4 : 5) +
      0.086 * sin(9 * seed)
    const length = size * (1 + 0.075 * cos(5 * seed))
    const width = length * (0.29 - 0.049 * rank) * (0.77 + 0.23 * mature)
    const reach = length * (0.49 - 0.143 * rank) * mature
    const height = length * (0.12 + 0.123 * rank + 0.34 * (1 - mature))
    const root = size * (0.071 - 0.019 * rank)
    const color = ivory.clone().multiplyScalar(0.975 + 0.024 * sin(3 * seed))
    blade(
      rank === 0 ? 8 : 4,
      3,
      size * (0.113 - 0.018 * rank),
      size * (0.056 - 0.012 * rank),
      0.18,
      (u, t) => {
        const x = 2 * u - 1
        const lip = t ** 3
        const tip = t - lip * (0.25 * x ** 4 + 0.082 * (1 - x * x) ** 7)
        const w = x * width * (0.069 + 0.931 * sin(1.93 * t) ** 1.33)
        const fold =
          0.061 * x * x * t +
          0.033 * x * sin(seed) * t +
          0.029 * lip * cos(PI * x * 2 + seed)
        const y = height * tip + size * (fold + 0.069 * sin(PI * tip))
        const r = root + reach * tip * (0.79 + 0.21 * tip)
        return [
          place(a + 0.16 * t, r, w, y),
          tint(throat, color, 1 - 0.83 * (1 - t) ** 3),
          0.51 - 0.24 * t + 0.027 * cos(PI * x),
        ]
      },
    )
  }
}

// The optional blade writer records only the moving patches for interactive
// preview. Every mode uses identical flower positions, colours and UV order.
export function meshGypsophila(b, blade) {
  const cut = b.cut ?? 0
  const s = blade ? null : surface(3)
  const flowers = []
  const heads = [],
    radii = []
  if (s) {
    const h = 28.7 - cut
    const line = new CatmullRomCurve3([
      vec(),
      vec(0, h / 3, 0),
      vec(0, (h * 2) / 3, 0),
      vec(0, h, 0),
    ])
    // Contact follows thirteen six-sided rings at the start of this mesh.
    s.tube(line, [0.129, 0.052], (u, v) =>
      tint(moss, sage, 0.16 + 0.44 * v + 0.12 * cos(turn * u)),
    )
    for (const [i, y] of [15.4, 18.7, 21.5].entries()) {
      if (!b.removed?.includes(i))
        leafPair(s, y - cut, 0.68 + i * 1.68, 4.7 - i * 0.87)
    }
  }
  function floret(node, tip, seed, bud = false) {
    const axis = tip.clone().sub(node).normalize()
    const size = 0.924 + 0.138 * sin(seed * 73.5)
    const place = frame(tip, axis)
    if (s) {
      const foot = tip.clone().addScaledVector(axis, -0.145 * size)
      branch(s, node, foot, 0.029, 0.016, 2)
      sepals(s, place, size, bud)
    }
    if (bud) return
    flowers.push({ origin: tip, axis, place, size, phase: seed })
    heads.push(place(0, 0, 0, 0.158 * size))
    radii.push(0.48 * size)
  }
  for (const [i, [y, x, h, z, a]] of sprays.entries()) {
    const fork = vec(x, h - cut, z)
    if (s) branch(s, vec(0, y - cut, 0), fork, 0.069 - 0.003 * i, 0.037, 4)
    // The terminal flower opens first; two shorter cymes spread out from
    // the fork. Rotate neighbouring pairs out of plane for an airy outline.
    const phase = 2.39996 * (i + 1)
    const crown = fork.clone().add(polar(phase, 0.52, 2.74 + 0.19 * cos(phase)))
    floret(fork, crown, phase)
    for (const side of [0, 1]) {
      const az = a + side * PI + 0.21 * sin(phase + side)
      const node = fork
        .clone()
        .add(
          polar(az, 1.15 + 0.22 * cos(phase), 1.11 + 0.27 * sin(phase + side)),
        )
      if (s) branch(s, fork, node, 0.039, 0.026, 3)
      for (const k of [-1, 0, 1]) {
        const seed = phase + side * 7.16 + k * 1.932
        const direction =
          az + k * (1.26 + 0.22 * cos(3 * seed)) + 0.19 * sin(phase * 3)
        const bud = k !== 0 && (k === 1 || (i + side) % 4 === 0)
        const rise =
          k === 0 ? 1.31 + 0.23 * cos(seed) : 0.6 + 0.38 * sin(seed * 5)
        const radius = k === 0 ? 0.75 : 0.98 + 0.27 * cos(seed * 7)
        const tip = node.clone().add(polar(direction, radius, rise))
        floret(node, tip, seed, bud)
      }
    }
  }
  let count = 0
  const petal = (n, m, sample) => {
    count += (n + 1) * (m + 1)
    s.patch(n, m, sample)
  }
  for (const flower of flowers) corolla(blade || petal, flower, b.bloom ?? 1)
  if (!s) return
  const mesh = s.mesh()
  Object.assign(mesh.geometry.userData, {
    focusHeads: heads,
    focusRadii: radii,
    petalRanges: [[mesh.geometry.attributes.position.count - count, count]],
  })
  return mesh
}
