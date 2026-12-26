import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
} from 'three'

const { PI, sin, cos } = Math
const turn = 2 * PI

// Wicker follows the mouth of the vessel at y = 0. All dimensions in cm.
// The reed cross-sections and continuous rings share vertices at the seams.
export function basket(big, silk) {
  const scale = big ? 1 : 9 / 14
  const depth = big ? 17 : 12
  const position = [],
    color = [],
    indices = []
  const porcelain = new Color('#faf9f6')
  const willow = new Color('#eceae6')
  const liner = new Color('#9d998d')
  const moss = new Color('#79805f')
  const ribbon = new Color(silk ?? '#d6c5ef')
  function add(x, y, z, pigment, value) {
    position.push(scale * x, y, scale * z)
    color.push(value * pigment.r, value * pigment.g, value * pigment.b)
  }
  function patch(n, m, closedU, closedV, sample) {
    const start = position.length / 3
    const width = closedU ? n : n + 1
    const height = closedV ? m : m + 1
    for (let j = 0; j < height; j++)
      for (let i = 0; i < width; i++) sample(i / n, j / m)
    for (let j = 0; j < m; j++)
      for (let i = 0; i < n; i++) {
        const a = start + j * width
        const b = start + ((j + 1) % height) * width
        const k = (i + 1) % width
        indices.push(a + i, a + k, b + k, a + i, b + k, b + i)
      }
  }
  function polar(a, r, y, pigment, value) {
    add(r * cos(a), y, r * sin(a), pigment, value)
  }
  const radius = (t) => 10.9 + 3.1 * (1 - (1 - t) ** 1.5)
  const bottom = -depth + 0.62 * scale
  const top = -0.17 * scale
  const wallY = (t) => bottom + t * (top - bottom)

  // Each row snakes in front of the even stakes and behind the odd ones.
  // The next row reverses the pattern. An elliptical section gives the
  // wicker broad flat faces with rounded, slightly shadowed edges.
  const uprights = big ? 24 : 20
  const rows = big ? 16 : 14
  for (let k = 0; k < uprights; k++) {
    const a = (turn * k) / uprights
    patch(6, rows, true, false, (u, t) => {
      const angle = turn * u
      const r = radius(t) + 0.23 * cos(angle)
      const w = -0.25 * sin(angle)
      add(
        r * cos(a) - w * sin(a),
        wallY(t),
        r * sin(a) + w * cos(a),
        willow,
        0.8 + 0.115 * cos(angle) + 0.055 * t,
      )
    })
  }
  const step = (top - bottom) / rows
  for (let row = 0; row < rows; row++) {
    const t = (row + 0.5) / rows
    const variation = 0.025 * sin(row * 17.4)
    patch(6, 6 * uprights, true, true, (u, v) => {
      const a = turn * v,
        angle = turn * u
      const bend = cos(0.5 * uprights * a + PI * row)
      const lift =
        0.045 * sin(3 * a + row * 0.45) + 0.035 * cos(6 * a - row * 0.6)
      const r = radius(t) + 0.53 * bend + 0.225 * cos(angle)
      const y = wallY(t) + step * (0.464 * sin(angle) + lift)
      polar(
        a,
        r,
        y,
        porcelain,
        0.8 +
          0.079 * t +
          variation +
          0.075 * bend +
          0.05 * cos(angle) +
          0.025 * sin(angle),
      )
    })
  }
  // A two-ply cord finishes the lip, with a smaller binding at the foot.
  for (const upper of [true, false]) {
    const count = upper ? 19 : 13
    const size = upper ? 0.38 : 0.31
    for (let k = 0; k < 2; k++)
      patch(7, count * 12, true, true, (u, v) => {
        const a = turn * v,
          angle = turn * u
        const twist = count * a + PI * k
        const r =
          radius(+upper) + size * (1.04 * cos(twist) + 0.94 * cos(angle))
        const y =
          (upper ? top : bottom) +
          scale * size * (1.04 * sin(twist) + 0.94 * sin(angle))
        polar(a, r, y, porcelain, 0.915 + 0.06 * cos(angle - twist) - 0.035 * k)
      })
  }

  // A waterproof sleeve hides the ends of the stems through the weave.
  patch(96, 6, true, false, (u, t) =>
    polar(
      turn * u,
      radius(t) - 0.91,
      wallY(t) - 0.89 * t * scale,
      liner,
      0.32 + 0.46 * t,
    ),
  )
  patch(96, 2, true, false, (u, t) =>
    polar(
      turn * u,
      13.07 + 0.58 * t,
      (-1.2 + 1.15 * t) * scale,
      willow,
      0.61 + 0.21 * t,
    ),
  )
  function disc(y, r, pigment, value, direction) {
    const center = position.length / 3
    add(0, y, 0, pigment, value)
    for (let k = 0; k < 96; k++) {
      polar((turn * k) / 96, r, y, pigment, 0.85 * value)
      const a = center + k + 1,
        b = center + ((k + 1) % 96) + 1
      indices.push(center, direction ? b : a, direction ? a : b)
    }
  }
  // The cut plane of a shortened stem is 1.5 cm below the mouth.
  // Keep the damp floral foam above it so no free cut ends are visible.
  patch(96, 9, true, false, (u, t) => {
    const a = turn * u,
      r = 0.45 + 12.69 * t,
      x = r * cos(a),
      z = r * sin(a)
    const fleck =
      sin(1.63 * x + 1.93 * sin(2.6 * z)) *
      cos(0.96 * z - 2.2 * x) *
      Math.min(1, 4 * t)
    polar(
      a,
      r,
      (-1.18 + 0.055 * fleck) * scale,
      moss,
      0.66 - 0.23 * t * t + 0.082 * fleck,
    )
  })
  disc(-1.18 * scale, 0.45, moss, 0.76, true)
  disc(-depth, 10.91, willow, 0.68, false)
  patch(96, 1, true, false, (u, t) =>
    polar(-turn * u, 10.91, -depth + t * scale * 0.65, willow, 0.68 + 0.11 * t),
  )

  // A rounded arch with straight shanks. Use arclength so the twist rate
  // stays constant around the crown and down the two sides.
  // Seat both feet on the same rim but rake the arch towards the rear.
  // The slight turn clears the two overhanging hydrangeas and tall iris.
  // All four cords and both bindings follow the same bent section.
  const rake = -4.47,
    yaw = -0.25,
    foot = Math.sqrt(13.6 ** 2 - rake ** 2),
    archR = 13.6,
    shoulder = 18.17,
    leg = shoulder + 1.8
  function arch(x, y, z, tone, shade) {
    const lift = Math.max(0, y) / (shoulder + archR)
    const lean = rake + z - lift * (12.4 - x * 0.1)
    add(
      x * cos(yaw) - lean * sin(yaw),
      scale * y,
      x * sin(yaw) + lean * cos(yaw),
      tone,
      shade,
    )
  }
  const length = 2 * leg + PI * archR
  for (let k = 0; k < 4; k++)
    patch(7, 112, true, false, (u, t) => {
      const distance = length * t
      const a = Math.max(0, Math.min(PI, (distance - leg) / archR))
      const y = Math.min(leg, distance, length - distance) - 1.8
      const twist = turn * (3.65 * t + k / 4),
        angle = turn * u
      const r = 0.49 * cos(twist) + 0.3 * cos(angle)
      const z = 0.49 * sin(twist) + 0.3 * sin(angle)
      const lift = (y + archR * sin(a)) / (shoulder + archR)
      arch(
        -(foot + 0.62 * lift + r) * cos(a),
        y + (archR + r) * sin(a),
        z,
        porcelain,
        0.87 + 0.1 * cos(angle - twist) + 0.021 * sin(k * 3.4),
      )
    })
  // Wind the two handle attachments independently above the rim.
  for (const sign of [-1, 1])
    patch(6, 70, true, false, (u, t) => {
      const a = 5 * turn * t,
        angle = turn * u
      const r = 0.815 + 0.19 * cos(angle)
      arch(
        sign * foot + r * cos(a),
        0.47 + 1.87 * t + 0.195 * sin(angle),
        r * sin(a),
        willow,
        0.9 + 0.08 * cos(angle),
      )
    })

  // A bias-cut satin bow tied off-centre, with three separately curling
  // ends. Coordinates here are tangent, vertical and radial at the knot.
  const phi = 2.16
  function satin(x, y, z, tone) {
    add(
      (14.8 + z) * cos(phi) + x * sin(phi),
      scale * (y - 0.38),
      (14.8 + z) * sin(phi) - x * cos(phi),
      ribbon,
      tone,
    )
  }
  for (const side of [-1, 1])
    patch(8, 32, false, false, (u, t) => {
      const w = 2 * u - 1,
        p = PI * t
      const spread = sin(p)
      const twist = 0.35 + 1.45 * t
      satin(
        side *
          ((3.35 + 0.55 * side) * spread +
            0.38 * cos(p) +
            0.33 * w * sin(twist)),
        (0.91 + 0.14 * side) * sin(2 * p) -
          spread * 0.88 +
          w * (0.23 + 0.56 * spread) * cos(twist),
        1.18 * spread + 0.42 * sin(2 * p) + 0.64 * w * spread * sin(twist),
        0.92 + 0.065 * cos(4 * w) + 0.075 * sin(p + 0.5 * side),
      )
    })
  for (let k = 0; k < 3; k++)
    patch(8, 36, false, false, (u, t) => {
      const w = 2 * u - 1,
        p = PI * t
      const f = [1.21, 1.61, 1.36][k]
      const twist = (k - 1) * 0.28 + f * sin(p * (1 + 0.25 * k) + k * 0.8)
      const half = 0.34 + 0.47 * Math.min(1, 4 * t)
      const x = (k - 1) * (0.33 + 2 * t) + [-2.65, 1.1, 1.85][k] * sin(p)
      const y = -[12.45, 15.22, 13.77][k] * t + 0.47 * w * t ** 9
      const z =
        0.51 + 0.59 * k + (1.55 - 0.4 * k) * sin(2 * p + 0.35 * k) * sin(p)
      satin(
        x + w * half * cos(twist),
        y,
        z + w * half * sin(twist) + 0.135 * (1 - w * w),
        0.83 + 0.077 * cos(w * 4) + 0.088 * sin(twist) - 0.06 * k,
      )
    })
  patch(20, 8, true, false, (u, t) => {
    const a = turn * u
    const r = (0.86 - 0.16 * sin(PI * t)) * (0.32 + 0.68 * sin(PI * t) ** 0.28)
    satin(
      (t - 0.5) * 1.4,
      r * cos(a),
      0.52 + r * sin(a),
      0.94 - 0.11 * sin(PI * t) + 0.03 * cos(3 * a),
    )
  })

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(color, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const mesh = new Mesh(
    geometry,
    new MeshStandardMaterial({
      vertexColors: true,
      side: DoubleSide,
      roughness: 0.74,
    }),
  )
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
