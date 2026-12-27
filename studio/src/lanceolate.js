// B77 keeps the cut branch's actual grip curve and six pairs of attachment
// points from B05. Only the petioles, blades and their tissue are different.
import { CatmullRomCurve3, Color, Vector3 } from 'three'
import { gripPoint, stem, surface } from '../../src/garden.js'

export const lanceolate = {
  type: 77,
  name: '尖叶尤加利',
  code: 'B77',
  height: 37,
  radius: 2.5,
  color: '#73958c',
  leaves: 12,
  role: 'leaf',
  family: '尤加利',
  form: '尖叶',
  bloom: false,
}

const { PI, cos, sin, abs } = Math
const up = new Vector3(0, 1, 0)
const radial = (a) => new Vector3(cos(a), 0, sin(a))
const wood = new Color('#795945')
const shoot = new Color('#899771')
const wax = new Color('#92b1ab')
const rib = new Color('#d9d9ac')
// Put more samples at the centre fold and inside the continuous marginal
// vein. Preserve the same [0, 1] UV layout as the silver foliage shader.
const widths = [0, 0.038, 0.14, 0.34, 0.55, 0.76, 0.89, 0.935, 1]

function leaf(s, node, i, seed) {
  const tier = i >> 1
  const young = tier / 5
  const phase = seed + 1.73 * i
  const az = seed + (tier * PI) / 2 + (i % 2) * PI + 0.15 * sin(phase)
  const outward = radial(az)
  const side = radial(az + PI / 2)
  const length = 6.63 - 2.98 * young + 0.33 * sin(phase)
  const breadth = length * (0.145 + 0.014 * sin(phase + 0.5))
  const lift = 0.72 + 0.51 * young + 0.16 * cos(phase)
  const fall = -1.11 + 1.28 * young + 0.14 * sin(phase + 0.35)
  const bend = lift - fall
  const swing = 0.11 * cos(phase * 1.3)
  const base = node
    .clone()
    .addScaledVector(outward, 0.66 - 0.27 * young)
    .addScaledVector(up, 0.46 + 0.11 * sin(phase + 1))
  const handle = new CatmullRomCurve3([
    node,
    node.clone().lerp(base, 0.48).addScaledVector(up, -0.065),
    base
      .clone()
      .addScaledVector(outward, -0.16 * cos(lift))
      .addScaledVector(up, -0.16 * sin(lift)),
    base,
  ])
  const petiole = new Color('#995c48').lerp(shoot, 0.34 + 0.29 * young)
  s.tube(handle, [0.074 - 0.018 * young, 0.037], (u, v) =>
    petiole.clone().lerp(rib, 0.34 * v + 0.04 * cos(4 * PI * u)),
  )

  // Integrate the varying inclination along the midrib. Mature blades bow
  // down while the younger pair opens upwards. Rotate each cross-section
  // around that curved midrib, so even a thin edge-on tip stays attached.
  const roll = 0.64 * sin(phase + 1)
  const twist = 0.7 * cos(phase * 1.3)
  const green = new Color('#305e55').lerp(
    new Color('#849e62'),
    0.64 * young ** 2,
  )
  const bloom = 0.29 + 0.12 * sin(phase * 0.8)
  const n = widths.length - 1
  s.patch(
    2 * n,
    32,
    (u, t) => {
      const col = Math.round((2 * u - 1) * n)
      const d = widths[abs(col)]
      const x = Math.sign(col) * d
      const theta = lift - bend * t
      const turn = roll + twist * t
      const bow = sin(PI * t)
      const width = breadth * (0.007 + bow ** 0.87 * (1.22 - 0.47 * t))
      const offset = x * width * (1 + 0.065 * x * sin(phase + 4 * t))
      const mid = col === 0 ? 1 : 0
      const margin = abs(col) === n - 1 ? 1 : 0
      const branch =
        Math.max(0, cos(2 * PI * (5 * t - 0.52 * d + 0.06 * x - 0.25))) ** 4
      const fold =
        width *
        (0.19 * d ** 2 -
          0.026 * mid +
          0.054 * x * sin(phase + 5 * t) +
          0.039 * d ** 3 * sin(13 * t + phase) +
          0.015 * branch * (1 - d))
      const cross = offset * cos(turn) - fold * sin(turn)
      const relief = fold * cos(turn) + offset * sin(turn)
      const point = base
        .clone()
        .addScaledVector(
          outward,
          (length * (sin(lift) - sin(theta))) / bend - relief * sin(theta),
        )
        .addScaledVector(
          up,
          (length * (cos(theta) - cos(lift))) / bend + relief * cos(theta),
        )
        .addScaledVector(side, cross + length * swing * t * (bow + 0.39 * t))
      const tint = green
        .clone()
        .lerp(
          wax,
          bloom + 0.18 * t + 0.06 * d + 0.035 * sin(phase + 9 * x + 8 * t),
        )
        .lerp(
          rib,
          (0.42 - 0.27 * t) * mid +
            0.093 * branch * (1 - d) +
            0.057 * margin * bow +
            0.085 * t ** 5,
        )
      return [
        point,
        tint,
        0.6 - 0.13 * d - 0.09 * t + 0.23 * mid + 0.06 * branch,
      ]
    },
    2,
  )
}

export function meshLanceolate(b) {
  const cut = b.cut ?? 0
  const s = surface(5)
  const { line } = stem(5, cut)
  s.tube(line, [0.165, 0.065], (u, v) =>
    wood
      .clone()
      .lerp(shoot, v)
      .multiplyScalar(0.96 + 0.055 * cos(PI * 4 * u + 1.3 * v)),
  )
  const seed = 0.47 + 2.39996 * (b.id ?? 1)
  for (let i = 0; i < lanceolate.leaves; i++) {
    if (b.removed?.includes(i)) continue
    const y = lanceolate.height * (0.37 + 0.12 * (i >> 1)) - cut
    leaf(s, gripPoint(5, y, cut), i, seed)
  }
  const mesh = s.mesh()
  Object.assign(mesh.geometry.userData, {
    focusHeads: [],
    focusRadii: [],
    petalRanges: [],
  })
  return mesh
}
