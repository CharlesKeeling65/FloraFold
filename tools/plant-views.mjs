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
  222: [15, 14, '#a5a295', 2.25],
  223: [-18, 15, '#7f908b', 2.29],
  224: [17, 13, '#889591', 2.73],
  225: [5, 16, '#b2b5a5', 1.61],
  226: [14, 14, '#516763', 1.61],
  227: [-14, 19, '#98a59c', 1.76],
  228: [16, 16, '#a1a392', 1.66],
  215: [9, 17, '#819395', 2.39],
  216: [-12, 22, '#829a8a', 2.18],
  217: [11, 17, '#8e9e8f', 1.93],
  218: [-14, 21, '#859491', 2.31],
  219: [11, 22, '#889682', 2.24],
  220: [-9, 14, '#8d978c', 2.42],
  221: [-11, 18, '#8b9985', 2.58],
  207: [12, 12, '#92998b', 1.97],
  208: [7, 11, '#89947b', 2.19],
  209: [-12, 11, '#788b84', 3.82],
  210: [14, 15, '#7b928a', 3.97],
  211: [-9, 14, '#848b7e', 4.04],
  212: [16, 15, '#66796f', 1.67],
  213: [-9, 15, '#768684', 2.63],
  214: [17, 14, '#73807c', 2.55],
  200: [18, 18, '#829087', 2.11],
  201: [-13, 19, '#879383', 2.56],
  202: [-17, 18, '#8a957f', 2.89],
  203: [2, 19, '#899c92', 3.38],
  204: [10, 21, '#809087', 3.58],
  205: [-9, 19, '#90977f', 3.63],
  206: [9, 13, '#85968c', 4.41],
  195: [19, 23, '#87958d', 1.82],
  196: [-11, 23, '#84948c', 1.83],
  197: [-19, 21, '#8d989f', 1.87],
  198: [17, 21, '#89958a', 1.89],
  199: [21, 14, '#839487', 2.53],
  189: [-19, 17, '#829088', 2.34],
  190: [16, 22, '#87968e', 2.31],
  191: [-11, 22, '#7b8b86', 2.65],
  192: [26, 14, '#8f987e', 3.07],
  193: [12, 24, '#828b76', 3.82],
  194: [8, 24, '#85978c', 2.69],
  184: [9, 27, '#7c8d86', 1.99],
  185: [21, 15, '#84948e', 1.87],
  186: [-19, 21, '#809188', 1.79],
  187: [8, 24, '#899385', 3.52],
  188: [9, 11, '#859491', 3.34],
  176: [11, 18, '#8c9992', 1.87],
  177: [14, 14, '#7c908e', 2.18],
  178: [-16, 17, '#7a8888', 1.61],
  179: [7, 21, '#879597', 1.96],
  180: [-8, 16, '#829486', 2.92],
  181: [11, 13, '#839082', 4.22],
  182: [-10, 17, '#8d9586', 4.74],
  183: [17, 15, '#7f8f8f', 4.44],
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
// Measurement controls for comparing edited geometry to the released cuts.
// Front, side and high angle. Each tuple locks zoom, lift and stem placement.
const control = {
  // Preserve the three views from the first local edition.
  186: [
    [1.12, 9.7, 15, 1.2, 0.4],
    [1.11, 8, 15, 0.1, -0.3],
    [1.17, 10.2, 15, 0.7, 0.4],
  ],
  196: [
    [1.06, 4.9, 15, -1.7, -0.3],
    [1.01, 5.8, 15, 0.5, -1.3],
    [1.27, 1.7, 15, -1.6, -0.7],
  ],
  208: [
    [1.5, 4.9, 15, 0.7, -0.1],
    [1.51, 5.1, 15, 0, -0.2],
    [2, 4.2, 15, 0.8, 0.1],
  ],
  85: [
    [1.25, 7.5, 15, 0.5, 0],
    [1.24, 7.3, 15, 0, 0.3],
    [1.66, 9.7, 15, 0.5, 0.1],
  ],
  86: [
    [1.31, 6.6, 15, -0.9, -0.1],
    [1.28, 6.1, 15, 0.4, -1.1],
    [1.4, 3.2, 15, -0.4, -0.1],
  ],
  87: [
    [1.41, 0.6, 13.1, -1.7, 0.2],
    [1.6, 0.8, 13.1, 0.1, -1.1],
    [1.38, -1.7, 13.1, -1.7, -0.2],
  ],
  88: [
    [1.03, 4.4, 15, -0.4, 0],
    [1.54, 4.3, 15, 0.1, -1.7],
    [1.16, -3.3, 15, -0.9, -0.1],
  ],
  89: [
    [1.35, 6.1, 15, 0.5, -0.1],
    [1.33, 5.8, 15, 0.1, -1.1],
    [1.85, 7.6, 15, 0, 0],
  ],
  90: [
    [1.5, 4.9, 15, 1.3, -0.1],
    [1.49, 5.2, 15, 0.1, -1.7],
    [1.79, 2.8, 15, 0.7, 0.1],
  ],
  95: [
    [1.21, 7.6, 15, -0.2, -0.1],
    [1.21, 7.5, 15, -0.3, 0.5],
    [1.81, 8.6, 15, 0, 0],
  ],
  104: [
    [1.31, 7.1, 15, 1.7, -0.3],
    [1.33, 7.4, 15, 0, -1.7],
    [2, 5.4, 15, 1.7, 0],
  ],
  145: [
    [1.22, 7.6, 15, -0.5, -0.1],
    [1.19, 7.8, 15, 0.6, -1.2],
    [1.7, 8, 15, -0.5, -0.3],
  ],
  167: [
    [1.09, 5.9, 15, -0.3, 0],
    [1.11, 5.7, 15, 0.4, -1.7],
    [1.42, 7.6, 15, -1.1, -0.3],
  ],
  168: [
    [1.15, 5.1, 15, 1, 0.2],
    [1.12, 5.2, 15, 0.7, -1.6],
    [1.65, 6.9, 15, 0.4, 0.2],
  ],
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
  const fixed = control[type]?.[['front', 'side', 'top'].indexOf(angle)]
  if (fixed) {
    const [zoom, lift, depth, x, z] = fixed
    Object.assign(view.camera, { zoom, lift })
    Object.assign(view.stems[0], { depth, x, z })
  }
  const radius = Math.max(0.45, ...g.userData.focusRadii)
  const crop =
    macro ||
    snap(
      clamp(
        3312 / lens / view.camera.zoom / Math.max(8, 3.38 * radius),
        1.59,
        4.37,
      ),
    )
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
