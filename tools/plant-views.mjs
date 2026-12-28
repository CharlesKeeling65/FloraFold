// Fit the actual indexed surfaces rather than a nominal flower radius.
// Works in studio centimetres, using the 24 mm vertical sensor gate.
import { Vector3, PerspectiveCamera, Box3 } from 'three'
import { newPlants } from '../studio/src/plant-list.js'
import { grow } from '../studio/src/varieties.js'
import { vaseDesign } from '../studio/src/vase-design.js'
import { writeFile } from 'node:fs/promises'

const rad = Math.PI / 180
const snap = (x) => Math.round(x * 10) / 10 || 0
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const settings = {
  167: [-2, 17, '#aba698', 1.92],
  168: [-14, 22, '#738881', 2.19],
  157: [7, 15, '#88857b', 4.2],
  158: [6, 26, '#81948c', 4.7],
  159: [-9, 12, '#80908b', 4.2],
  160: [-11, 23, '#9c9b91', 3.61],
  161: [-12, 19, '#8e837b', 2.65],
  162: [-2, 15, '#86928a', 3.94],
  163: [4, 12, '#77897e', 4.3],
  164: [6, 14, '#728880', 4.4],
  165: [-4, 31, '#9c9b91', 1.66],
  166: [14, 19, '#76867f', 4.2],
  150: [-5, 9, '#8b9a90', 3.81],
  151: [6, 12, '#81928b', 4.16],
  152: [-22, 17, '#858c86', 3.4],
  153: [4, 22, '#7f8f86', 4.33],
  154: [-14, 19, '#83908b', 4.16],
  155: [-11, 11, '#71837f', 4.77],
  156: [4, 11, '#89998c', 3.57],
  144: [12, 27, '#81938d', 2.39],
  145: [-17, 21, '#808a81', 2.16],
  146: [8, 13, '#959f94', 2.69],
  147: [-8, 16, '#9a9e8e', 3.39],
  148: [-9, 18, '#737f80', 2.23],
  149: [-17, 26, '#9c9a8c', 2.57],
  136: [-17, 14, '#acaf9f', 2.76],
  137: [16, 17, '#a3ac93', 2.53],
  138: [-7, 10, '#b1ad9c', 3.36],
  139: [14, 13, '#b7b5a7', 3.2],
  140: [24, 13, '#afa994', 3.17],
  141: [11, 16, '#b2b1a1', 3.42],
  142: [2, 10, '#a6a697', 2.63],
  143: [6, 11, '#778584', 3.64],
  125: [-8, 18, '#b3ad98', 2.18],
  126: [12, 20, '#a2a897', 2.37],
  127: [-11, 12, '#a8ae9c', 2.47],
  128: [21, 15, '#b8b198', 2.96],
  129: [-3, 21, '#aba491', 2.32],
  130: [-13, 21, '#aea794', 2.39],
  131: [4, 17, '#938e84', 2.41],
  132: [31, 13, '#8d9284', 3.63],
  133: [-16, 15, '#b4b097', 2.96],
  134: [-9, 17, '#a19b8b', 3.4],
  135: [-32, 16, '#a4ab99', 4.26],

  112: [-11, 7, '#b7b5a7', 2.76],
  113: [-14, 14, '#acae9d', 3.17],
  114: [-12, 12, '#a3ab9d', 3.3],
  115: [-12, 13, '#a3ab9d', 3.72],
  116: [3, 16, '#b6b09c', 3.98],
  117: [-13, 5, '#8f9c8f', 4.22],
  118: [-14, 14, '#a1a99e', 3.55],
  119: [17, 9, '#b8ae96', 3.42],
  120: [-12, 9, '#909790', 2.92],
  121: [-12, 11, '#879997', 4.35],
  122: [-24, 14, '#818f91', 3.71],
  123: [-3, 12, '#74817f', 5.35],
  124: [-17, 15, '#b5b19e', 3.67],
  104: [11, 8, '#a8aa95', 2.88],
  105: [-24, 10, '#838e8b', 3.1],
  106: [-19, 9, '#9ca394', 2.71],
  107: [-9, 13, '#767976', 3.2],
  108: [-14, 12, '#8b948c', 2.13],
  109: [5, 13, '#b2aba0', 2.73],
  110: [12, 9, '#777c75', 3.38],
  111: [-14, 13, '#bbb7a7', 3.2],
  95: [-21, 10, '#a4aba1', 3.35],
  96: [-16, 11, '#a6a698', 3.4],
  97: [6, 9, '#867d73', 4.5],
  99: [-24, 13, '#939988', 3.6],
  100: [11, 11, '#909c94', 3.4],
  102: [4, 8, '#758586', 3.6],
  103: [-12, 8, '#77807f', 5.3],
  93: [11, 18, '#9aa39c', 1.87],
  94: [4, 17, '#9ba39d', 2.9],
  85: [5, 11, '#75827f', 3.5],
  86: [-8, 14, '#b9af9f', 2.9],
}
export function framing(def, angle = 'front') {
  const { type } = def
  const [az, el, bg, macro] = settings[type] || [
    6,
    11,
    def.role === 'leaf'
      ? '#bcb7ab'
      : def.role === 'main'
        ? '#8d9998'
        : '#8a9692',
    0,
  ]
  const [yaw, pitch] =
    angle === 'side' ? [az + 80, 9] : angle === 'top' ? [az - 12, 58] : [az, el]
  const stem = grow({ type, cut: 0, removed: [], id: 1 }),
    g = stem.geometry
  const { position } = g.attributes
  g.computeBoundingBox()
  const maxY = g.boundingBox.max.y
  const depth = snap(clamp(0.39 * maxY, 10, 15))
  const low = Math.min(16.8, 0.42 * maxY)
  const point = new Vector3(),
    box = new Box3()
  const camera = new PerspectiveCamera()
  const vector = new Vector3(
    Math.sin(yaw * rad) * Math.cos(pitch * rad),
    Math.sin(pitch * rad),
    Math.cos(yaw * rad) * Math.cos(pitch * rad),
  )
  camera.position.copy(vector)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
  const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    if (point.y < low && g.attributes.organ.getX(i) === 3) continue
    point.y -= depth
    box.expandByPoint(
      new Vector3(right.dot(point), up.dot(point), vector.dot(point)),
    )
  }
  const mid = box.getCenter(point)
  const delta = snap(clamp(-mid.x, -1.67, 1.67))
  const x = snap(right.x * delta),
    z = snap(right.z * delta)
  const lift = snap(clamp(mid.y / Math.cos(pitch * rad) - 8.6, -12, 22))
  const p = new Vector3(x, -depth - 8.6 - lift, z)
  const lens = 85
  let dist = 69
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    if (point.y < low && g.attributes.organ.getX(i) === 3) continue
    point.add(p)
    const half = Math.max(Math.abs(point.dot(right)), Math.abs(point.dot(up)))
    dist = Math.max(dist, vector.dot(point) + (half * lens) / (0.884 * 12))
  }
  const zoom = Math.max(0.55, Math.floor(13800 / dist) / 100)
  const view = vaseDesign(
    {
      plant: {
        title: def.name + ' · ' + def.form,
        camera: { yaw, pitch, zoom, lens, lift, bg },
        stems: [[type, 0, 0, 0, depth, x, z, []]],
      },
    },
    'plant',
  )
  const radius = Math.max(0.45, ...g.userData.focusRadii)
  const crop =
    macro ||
    snap(clamp(3312 / lens / zoom / Math.max(8, 3.38 * radius), 1.59, 4.37))
  stem.geometry.dispose()
  stem.material.dispose()
  return { view, crop }
}
if (process.argv.includes('--frames')) {
  const lines = newPlants.map((d) => {
    const { view } = framing(d)
    const [{ depth, x, z }] = view.stems
    const { yaw, pitch, zoom, lift, bg } = view.camera
    return (
      '  [' +
      [yaw, pitch, zoom, lift, depth, x, z, "'" + bg + "'"].join(', ') +
      '], // ' +
      d.code
    )
  })
  await writeFile(
    'studio/src/plant-frames.js',
    [
      '// Generated with node tools/plant-views.mjs --frames. Front studies use 85 mm.',
      '// yaw, pitch, zoom, lift, depth, offset X, offset Z, backdrop',
      '// prettier-ignore',
      'export const frames = [',
      ...lines,
      ']',
      '',
    ].join('\n'),
  )
}
