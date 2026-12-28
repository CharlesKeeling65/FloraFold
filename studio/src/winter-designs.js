import { frames } from './plant-frames.js'
import { vaseDesign } from './vase-design.js'
import { variety } from './varieties.js'

const scenes = {
  'cotton-vase': {
    title: '棉花与银柳',
    camera: { yaw: 7, pitch: 8, zoom: 0.99, lift: 4.9, bg: '#a89c8e' },
    stems: [
      [85, 6, 31, -4, 9, 0.39, 0.9, []],
      [58, 24, -115, -121, 5, -1.36, -1, []],
      [77, 26.6, 110.2, 22.4, 11.7, 1.6, -0.6, []],
      [76, 36, -61, -18, 15, -1.24, 0.92, []],
      [103, 22, 146, 32, 10, 0.69, -1.41, []],
    ],
  },
  'winter-vase': {
    title: '冬青果与雪松',
    camera: { yaw: 7, pitch: 10, zoom: 1, lift: 4.9, bg: '#89968d' },
    stems: [
      [95, 12.8, 117.4, 17.1, 5.7, 1.2, -0.7, []],
      [58, 28, -121, -115, 5, -1.25, -1, []],
      [86, 17.5, -91.7, 6.7, 11.9, -1.7, 0.1, []],
      [87, 26.8, 76.8, 14.2, 12, 2.1, 0, [1, 3]],
      [85, 10.3, -14, -5.8, 11.8, -0.2, 1.4, []],
      [94, 23, -4, -19, 15, 0.32, 1.74, []],
    ],
  },
  lotus: {
    title: '荷风 · 一花一叶一蓬',
    camera: {
      yaw: 2,
      pitch: 19,
      zoom: 1.012,
      lift: 5.9,
      lens: 50,
      bg: '#6f8080',
    },
    stems: [
      [168, 9.3, 50.9, -23.9, 13.5, 0.8, 1.4, []],
      [167, 20, -138, -4, 5, -1.43, -1.15, []],
      [104, 28, 109, 44, 11, 1.45, -0.97, []],
    ],
  },
}
export function winterDesign(key) {
  const match = /^study-(\d{2,3})$/.exec(key)
  const def = match && variety(Number(match[1]))
  if (!def?.batch) return vaseDesign(scenes, key)
  const [yaw, pitch, zoom, lift, depth, x, z, bg] = frames[def.type - 85]
  return vaseDesign(
    {
      [key]: {
        title: def.name + ' · ' + def.form,
        camera: { yaw, pitch, zoom, lift, lens: 85, bg },
        stems: [[def.type, 0, 0, 0, depth, x, z, []]],
      },
    },
    key,
  )
}
