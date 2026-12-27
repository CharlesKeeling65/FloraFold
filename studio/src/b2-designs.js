import { vaseDesign } from './vase-design.js'

// One new stem and two familiar companions in each arrangement.
const scenes = {
  'carnation-trio': {
    title: '康乃馨与奶杏多头小玫瑰',
    camera: { yaw: 0, pitch: 13, zoom: 1.21, lift: -1.5, bg: '#8c9f96' },
    stems: [
      [81, 15, -61, 19, 15, -1, 1.2, [0]],
      [55, 14, 60, -20, 14, 1.55, 0.3, [0, 1]],
      [69, 21, 158, 60, 10, 0.15, -1.6, [0, 1]],
    ],
  },
  'lisianthus-trio': {
    title: '洋桔梗与浅紫铁线莲',
    camera: { yaw: 0, pitch: 11, zoom: 1.17, lift: 0.36, bg: '#939199' },
    stems: [
      [82, 12, 118, -14, 11, 1.35, -0.68, [0, 1]],
      [59, 22, -53, 3, 16.5, -1.25, 1.28, [0]],
      [67, 21, -121, 38, 9, -0.8, -1.15, []],
    ],
  },
  'carnation-study': {
    title: '康乃馨 · 蜜桃粉重瓣',
    camera: { yaw: 0, pitch: 22, zoom: 2, lift: 14.5, lens: 85, bg: '#a2a9a0' },
    stems: [[81, 0, 0, 0, 14, 0, 0, []]],
  },
  'lisianthus-study': {
    title: '洋桔梗 · 雾白重瓣',
    camera: {
      yaw: 0,
      pitch: 12,
      zoom: 1.78,
      lift: 13.3,
      lens: 85,
      bg: '#8d9c97',
    },
    stems: [[82, 0, 0, 0, 13, 0, 0, []]],
  },
}
export const b2Design = (key) => vaseDesign(scenes, key)
