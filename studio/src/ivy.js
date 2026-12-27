// Juvenile Hedera, a single cut vine. Coordinates are centimetres from
// the cut. Only the woody length below the first node changes on trimming.
import { CatmullRomCurve3, Color, Vector3 } from 'three'
import { surface } from '../../src/garden.js'

export const ivy = {
  type: 75,
  name: '常春藤',
  code: 'B75',
  height: 32,
  radius: 2.5,
  color: '#3d6741',
  leaves: 12,
  role: 'leaf',
  family: '常春藤',
  form: '垂藤',
  bloom: false,
}
const { sin, cos, PI, abs } = Math
const V = (...args) => new Vector3(...args)
const color = (a, b, t) => new Color(a).lerp(new Color(b), t)

// Half of the lamina, traced clockwise from the terminal lobe to the
// petiole sinus. The denser samples on either side of each point carry
// a thin, light palmate vein all the way to the tip.
const margin = [
  [0, 1],
  [0.019, 0.956],
  [0.097, 0.805],
  [0.16, 0.713],
  [0.21, 0.614],
  [0.25, 0.527],
  [0.294, 0.483],
  [0.36, 0.473],
  [0.49, 0.512],
  [0.654, 0.598],
  [0.716, 0.614],
  [0.696, 0.575],
  [0.593, 0.411],
  [0.543, 0.304],
  [0.496, 0.212],
  [0.49, 0.166],
  [0.512, 0.123],
  [0.566, 0.074],
  [0.656, 0.009],
  [0.686, -0.008],
  [0.644, -0.029],
  [0.482, -0.121],
  [0.357, -0.167],
  [0.236, -0.178],
  [0.135, -0.146],
  [0.075, -0.095],
  [0.04, -0.056],
  [0.014, -0.023],
  [0, 0],
]

// Shallow sinuses and round basal lobes on the less divided leaves.
// Corresponding landmarks keep each vein aimed at the same lobe as the
// shape varies between the two silhouettes along the runner.
const rounded = [
  [0, 1],
  [0.022, 0.972],
  [0.094, 0.903],
  [0.161, 0.824],
  [0.225, 0.757],
  [0.283, 0.704],
  [0.33, 0.638],
  [0.38, 0.586],
  [0.445, 0.546],
  [0.564, 0.531],
  [0.603, 0.54],
  [0.59, 0.513],
  [0.541, 0.408],
  [0.527, 0.321],
  [0.53, 0.242],
  [0.547, 0.179],
  [0.562, 0.12],
  [0.565, 0.069],
  [0.556, 0.022],
  [0.539, -0.009],
  [0.512, -0.052],
  [0.456, -0.113],
  [0.371, -0.158],
  [0.257, -0.169],
  [0.147, -0.135],
  [0.077, -0.094],
  [0.038, -0.053],
  [0.016, -0.022],
  [0, 0],
]
const roundness = [
  0.72, 0.41, 0.24, 0.92, 0.08, 0.62, 0.83, 0.3, 0.59, 0.13, 0.68, 0.92,
]
const breadth = [
  0.96, 0.76, 1.02, 0.88, 0.87, 0.89, 1, 0.95, 0.74, 1.02, 0.84, 0.67,
]

// Nodes follow the bend, alternately exposing the upper and lower sides
// of the vine. Each node owns one petiole and blade, in basal-to-apical
// order. Negative distances refer to the straight stem below the bend.
// distance, petiole offset, midrib direction, blade length, roll in radians.
const nodes = [
  [-2.6, [-2.08, 1.9, 2.32], [-0.72, 0.4, 0.36], 5.26, -0.32],
  [-0.35, [1.13, -0.46, 1.84], [0.08, -0.85, 0.51], 4.38, 0.55],
  [0.133, [-0.6, 1.87, -0.54], [-0.18, 0.87, -0.34], 4.84, 0.37],
  [0.248, [0.46, -0.67, 2.11], [0.04, -0.95, 0.52], 4.82, -0.19],
  [0.365, [1.02, 1.4, -1.32], [0.75, 0.57, -0.1], 4.65, 0.33],
  [0.466, [-1.16, -1, 1.24], [-0.48, -0.8, 0.25], 4.34, -0.39],
  [0.539, [1.4, 0.72, -0.45], [0.94, -0.32, 0.08], 4.1, -0.83],
  [0.627, [0.36, -0.53, 1.9], [0.29, -0.9, 0.06], 3.86, 0.3],
  [0.715, [-1.27, -0.68, 0.43], [-0.91, -0.42, -0.24], 3.57, -0.33],
  [0.803, [1.15, -0.14, 0.31], [0.64, -0.79, 0.08], 3.18, -0.16],
  [0.889, [-1.07, -0.51, 0.77], [-0.56, -0.82, 0.03], 2.77, 0.52],
  [0.969, [0.51, -0.45, 0.27], [0.32, -0.88, -0.47], 2.23, -0.75],
]

function blade(s, node, i) {
  const [, offset, dir, length, roll] = nodes[i]
  const end = node.clone().add(V(...offset))
  const along = V(...dir).normalize()
  const across = along
    .clone()
    .cross(V(0, 0, 1))
    .normalize()
    .applyAxisAngle(along, roll)
  const face = across.clone().cross(along)
  const age = i / (nodes.length - 1)
  const petiole = new CatmullRomCurve3([
    node,
    node
      .clone()
      .lerp(end, 0.55)
      .addScaledVector(face, -0.24)
      .addScaledVector(across, 0.17 * sin(3.7 * i)),
    end.clone().addScaledVector(face, -0.17),
    end,
  ])
  s.tube(petiole, [0.066 - 0.023 * age, 0.043 - 0.012 * age], (u, v) =>
    color(
      '#975c48',
      '#9ca955',
      0.07 + 0.65 * v + 0.17 * age + 0.06 * cos(2 * PI * u),
    ),
  )
  const green = color(
    '#173f27',
    '#638932',
    0.17 + 0.11 * sin(4.17 * i) + 0.63 * age ** 2,
  )
  const vein = color('#bdd1a0', '#d9d398', age)
  const width = breadth[i]
  const phase = i * 2.399963
  const twist = 0.17 * sin(phase + 0.8)
  const half = margin.length - 1
  // Radial patches radiate from the petiole junction. UV v runs uphill
  // along a primary vein. At the base the short inner edge ends inside
  // the petiole, so the fan needs no zero-area triangles.
  s.patch(
    2 * half,
    i < 8 ? 13 : 10,
    (u, v) => {
      const k = Math.round((2 * u - 1) * half),
        j = abs(k),
        sign = k < 0 ? -1 : 1
      const fraction = roundness[i] + 0.08 * sign * sin(phase + j * 0.17)
      const mx = margin[j][0] + fraction * (rounded[j][0] - margin[j][0])
      const my = margin[j][1] + fraction * (rounded[j][1] - margin[j][1])
      const t = 0.01 + 0.99 * v
      const a = sin(PI * t)
      const rib = j === 0 ? 1 : j === 10 ? 0.84 : j === 19 ? 0.69 : 0
      const pleat = cos((j < 10 ? j / 10 : 1 + (j - 10) / 9) * 2 * PI)
      // Different lengths and angles on the two sides, shorter lateral
      // lobes on younger leaves, and a gentle swing of the leading tip.
      const x =
        sign *
          mx *
          width *
          t *
          (1 + 0.09 * sign * sin(phase) + 0.08 * cos(phase + 0.24 * j)) +
        0.046 * sin(phase) * t * t * my
      const y = (my - 0.065) * t + sign * mx * t * 0.11 * cos(phase + 0.7)
      const fold =
        (0.082 + 0.04 * age) * x * x +
        0.046 * x * sin(2 * y + phase) +
        twist * x * y
      // The radial distance is just a few millimetres near the basal
      // cleft. Scale the relief there, or its normals would turn sideways.
      const span = Math.hypot(mx, my - 0.065)
      const camber =
        (0.073 + 0.026 * sin(phase)) * a * span -
        (0.12 + 0.055 * cos(phase)) * t ** 3 * my ** 2
      const rim =
        t ** 3 *
        span *
        (0.013 * cos((k * PI * 9) / half + phase) +
          0.009 * sin((k * PI * 6) / half + phase))
      const relief = a * span * (0.013 * pleat - 0.003 * rib)
      const p = end
        .clone()
        .addScaledVector(along, y * length)
        .addScaledVector(across, x * length)
        .addScaledVector(face, length * (fold + camber + rim + relief))
      const d = Math.min(j, abs(j - 10), abs(j - 19))
      // Stagger the lateral veinlets on either side of the raised ribs.
      // Taper their pigment towards the edge as the tissue gets thinner.
      const lateral = 3.55 * v - 0.205 * d + 0.07 * sin(0.9 * k + phase)
      const branch = Math.max(0, cos(2 * PI * lateral)) ** 4
      const secondary = (1 - rib) * branch * (1 - 0.8 * t) * 0.13
      const tint = green
        .clone()
        .multiplyScalar(
          0.92 +
            0.1 * pleat +
            0.091 * sin(phase + 2.4 * j + 3 * t) +
            0.075 * cos(j * 2.77 - 10 * t),
        )
        .lerp(
          vein,
          rib * (0.67 - 0.41 * t) +
            secondary +
            0.054 * (1 - v) ** 2 +
            0.055 * v ** 7,
        )
      return [p, tint, 0.68 - 0.21 * t + 0.18 * rib]
    },
    2,
  )
}

export function meshIvy(b) {
  const s = surface(3)
  const h = 22 - (b.cut ?? 0)
  const root = V(0, h, 0)
  // Contact capsules follow the first 13 rings. The basal part stays on
  // the insertion axis even when a user removes every leaf and petiole.
  const stem = new CatmullRomCurve3([
    V(),
    V(0, h * 0.35, 0),
    V(0, h * 0.72, 0),
    root,
  ])
  s.tube(stem, [0.129, 0.095], (u, v) =>
    color('#75513a', '#697a35', 0.21 + 0.48 * v + 0.12 * sin(6 * PI * u)),
  )
  const trail = new CatmullRomCurve3([
    V(0, h - 0.04, 0),
    V(0.15, h + 1.45, 0.14),
    V(1.32, h + 3.26, 0.49),
    V(3.62, h + 4.39, 1.15),
    V(6.2, h + 4.1, 1.16),
    V(9.12, h + 2.08, 1.93),
    V(10.59, h - 0.75, 3.2),
    V(10.41, h - 3.89, 3.89),
    V(11.15, h - 6.4, 3.85),
    V(12.37, h - 9.7, 4.5),
    V(12.6, h - 12.23, 4.14),
    V(12.03, h - 14.4, 4.2),
  ])
  s.tube(trail, [0.096, 0.039], (u, v) =>
    color('#794c36', '#a5b457', 0.21 + 0.62 * v + 0.1 * sin(4 * PI * u + v)),
  )
  for (const [i, [distance]] of nodes.entries()) {
    if (b.removed?.includes(i)) continue
    const node =
      distance < 0 ? V(0, h + distance, 0) : trail.getPointAt(distance)
    blade(s, node, i)
  }
  const mesh = s.mesh()
  Object.assign(mesh.geometry.userData, {
    focusHeads: [],
    focusRadii: [],
    petalRanges: [],
  })
  return mesh
}

// A horizontal neck plane would cut off the hanging shoot outside the rim.
// Use the gap between the basal axis and the pendulous tips, in stem space.
// The 3:4 slope clears every leaf as the cut, axial roll and vessel change.
export function clipIvyRoot(b, mesh, plane) {
  plane.normal.set(0.6, 0.8, 0).applyQuaternion(mesh.quaternion)
  plane.constant =
    -plane.normal.dot(mesh.position) -
    0.8 * Math.min(b.depth - 1.5, 15 - b.cut) * mesh.scale.x
  return plane
}
