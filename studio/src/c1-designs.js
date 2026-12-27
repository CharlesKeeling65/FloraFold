import { vaseDesign } from './vase-design.js'
const scenes = {
  'calla-vase': {
    title: '白色海芋与龟背芋',
    camera: { yaw: 0, pitch: 10, zoom: 1.01, lift: 3, bg: '#829695' },
    stems: [
      [83, 5, -92, 35, 6, -0.7, -0.82, []],
      [83, 26, -65, -18, 12, -1.51, 0.65, []],
      [78, 23, 131, -13, 10, 1.32, -0.8, []],
      [83, 15, 37, 4, 18, 0.5, 1.5, []],
    ],
  },
  'bird-vase': {
    title: '天堂鸟与白花烛',
    camera: { yaw: 0, pitch: 8, zoom: 0.94, lift: 4.2, bg: '#c4b6a6' },
    stems: [
      [84, 3, 80, -9, 8, 0.57, -0.92, []],
      [78, 25, -120, 7, 12, -1.21, -0.98, []],
      [64, 23, 112, 48, 14, 1.56, 0.45, []],
      [71, 16, -23, -5, 15, -0.5, 1.35, []],
    ],
  },
  'calla-study': {
    title: '海芋 · 白色卷苞',
    camera: { yaw: 12, pitch: 18, zoom: 2, lift: 15, lens: 85, bg: '#859898' },
    stems: [[83, 0, 0, 0, 15, 0, 0, []]],
  },
  'bird-study': {
    title: '天堂鸟 · 橙蓝鹤望兰',
    camera: {
      yaw: -8,
      pitch: 9,
      zoom: 1.42,
      lift: 15.8,
      lens: 85,
      bg: '#a4aba9',
    },
    stems: [[84, 2.8, -90, 0, 18, -0.8, 0, []]],
  },
}
export const c1Design = (key) => vaseDesign(scenes, key)
