import { initial, branch, check } from './state.js'

// Angles in degrees, distances in studio cm. The shared vase stays full size.
const scenes = {
  'sun-trio': {
    title: '向日葵与满天星',
    camera: { yaw: 0, pitch: 11, zoom: 1.16, lift: 0, bg: '#92a69a' },
    stems: [
      [79, 11, -79, 11, 12.5, -1.4, 0, []],
      [76, 20.2, 32.7, 11.1, 9.6, 1.2, 1.8, [0, 1]],
      [77, 19, 130, -12, 6, 1.6, -1.3, [0, 1, 2]],
    ],
  },
  'bell-trio': {
    title: '风铃草与奶油黄玫瑰',
    camera: { yaw: 0, pitch: 10, zoom: 1.15, lift: 0.65, bg: '#bcb3b6' },
    stems: [
      [80, 18, 118, -18, 10, 1.6, -1, [0]],
      [7, 22, -46, 22, 11.3, -0.6, 1.5, [0]],
      [75, 32, -102, 140, 10, -1.6, 0, [0, 1, 3]],
    ],
  },
  'sun-study': {
    title: '向日葵 · 金黄单头',
    camera: { yaw: 4, pitch: 18, zoom: 2, lift: 13, lens: 85, bg: '#94a59c' },
    stems: [[79, 0, 0, 0, 14, 0, 0, []]],
  },
  'bell-study': {
    title: '风铃草 · 薰衣草紫',
    camera: {
      yaw: 7,
      pitch: 6,
      zoom: 1.55,
      lift: 13.6,
      lens: 85,
      bg: '#b9b6af',
    },
    stems: [[80, 0, 0, 0, 9, 0, 0, []]],
  },
}
export function b1Design(key) {
  if (!Object.hasOwn(scenes, key)) return
  const { title, camera, stems } = scenes[key]
  const p = initial(true)
  p.title = title
  p.vessel = 'slim'
  Object.assign(p.camera, camera)
  p.stems = stems.map(([type, tilt, az, spin, depth, x, z, removed], i) => ({
    ...branch(i + 1, type, tilt, az, spin, depth, x, z),
    removed: [...removed],
  }))
  return check(p)
}
