import {
  BufferGeometry,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshStandardMaterial,
} from 'three'
import { collar } from './arrangements.js'

// Rim heights in centimetres measured around the florist's folded pattern.
// The low left notch lets the spray pass over the rim instead of cutting a
// hole through the paper. The liner peeks above the low front lap.
const folds = [
  [-180, 12, 11, 16],
  [-175, 15, 12, 16.8],
  [-169, 23.5, 12, 18.5],
  [-154, 22.9, 11, 15.7],
  [-149, 32.9, 11, 13.9],
  [-126, 32.8, 11, 14.4],
  [-111, 31.8, 11, 13.8],
  [-109, 31.7, 11, 12.9],
  [-89, 30.1, 12, 11.5],
  [-60, 28.4, 14, 11.3],
  [-34, 25.1, 15, 13.3],
  [-12, 22.6, 17, 16.8],
  [3, 17.6, 11, 14.1],
  [24, 8, 7, 13.4],
  [54, 5, 5.4, 10.5],
  [97, 5.4, 5.8, 8.95],
  [134, 4.1, 5.7, 10.9],
  [167, 5.9, 6.6, 15],
  [174, 7.6, 7.5, 16],
  [180, 12, 11, 16],
]
const { sin, cos, PI, tanh } = Math
const rad = PI / 180
function rim(deg, column) {
  let i = 1
  while (folds[i][0] < deg) i++
  const a = folds[i - 1],
    b = folds[i]
  return a[column] + (b[column] - a[column]) * ((deg - a[0]) / (b[0] - a[0]))
}

export const tieRadius = (n) => 3.9 + 0.26 * (n - 1)
export const sleeveWidth = (scene) =>
  ({ 1: 1.03, 4: 1.42, 5: 1.28 })[scene] || 1

export const sleeveHeight = (scene) =>
  ({ 1: 1.38, 4: 1.4, 5: 1.67 })[scene] || 1

// The fitter and the mesh generator share the same pattern for each layer.
export function sleeveColumn(p, i, angle) {
  const rolled = p.wrapShape === 'roll'
  const lining = i < p.layers.length - 1
  const a = rad * angle
  const cut = rolled
    ? 16.3 - 9.6 * sin(a) + 2.45 * cos(3 * a - 2.4 * i) + 1.85 * sin(2 * a + i)
    : rim(angle, lining ? 2 : 1) - (lining ? i * 0.45 * sin(3 * a + i) : 0)
  const crease = (1 - Math.abs(sin(2 * a + 0.8))) ** 2
  const flare = rolled
    ? 11.2 + 4.8 * cos(a) ** 2 + 1.1 * crease + 0.52 * cos(5 * a)
    : rim(angle, 3) + 0.28 * crease
  return { cut, flare }
}

// A wider bend protects the long faces of the original hydrangea sleeve.
export const flareRun = (scene) => (scene === 4 ? 20 : 12)

export function sleeveRadius(i, rolled, y, flare, flute) {
  return (
    tieRadius(i + 1) +
    0.07 * flute +
    (y < 0
      ? (rolled ? -0.36 : 0.1) * Math.min(0, y + 2.4)
      : tanh(y / 14) * (flare + (rolled ? 0.41 : 0.07) * flute))
  )
}

// A common pattern measured at *height* keeps the layer ordering intact
// even where two edges have different heights or paper spread changes.
// Close the seam with a shared column so the normal is continuous there.
export function paperSleeve(p, i) {
  const { color, mat } = p.layers[i]
  const pigment = new Color(color).multiplyScalar(mat === 2 ? 0.74 : 1)
  const rolled = p.wrapShape === 'roll'
  const width = sleeveWidth(p.scene)
  const height = sleeveHeight(p.scene)
  const neck = collar(p.scene)
  const columns = 180,
    rows = 40
  const pos = [],
    rgb = [],
    faces = []
  for (let k = 0; k < columns; k++) {
    const angle = (360 * k) / columns - 180
    const a = rad * angle
    const { cut, flare } = sleeveColumn(p, i, angle)
    const start = k * (rows + 6)
    const next = ((k + 1) % columns) * (rows + 6)
    for (let j = -5; j <= rows; j++) {
      const y = j < 0 ? j * 1.77 : (j / rows) * cut
      const t = tanh(Math.max(0, y) / 14)
      const flute = sin(11 * a + 0.07 * y)
      const r = sleeveRadius(i, rolled, y, flare, flute)
      pos.push(width * r * cos(a), height * y + neck, width * r * sin(a))
      const value = 0.97 + 0.02 * flute + 0.015 * t
      rgb.push(pigment.r * value, pigment.g * value, pigment.b * value)
      if (j < rows) {
        const left = start + j + 5
        const right = next + j + 5
        faces.push(left, left + 1, right + 1, left, right + 1, right)
      }
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(rgb, 3))
  g.setIndex(faces)
  g.computeVertexNormals()
  const mesh = new Mesh(
    g,
    new MeshStandardMaterial({
      vertexColors: true,
      side: DoubleSide,
      transparent: mat === 1,
      opacity: mat === 1 ? 0.64 : 1,
      roughness: mat === 2 ? 0.95 : 0.73,
    }),
  )
  mesh.castShadow = mesh.receiveShadow = true
  mesh.renderOrder = i
  return mesh
}
