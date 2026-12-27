// Reference pairs share the same rose IDs, poses, vessel, paper and camera.
// Each route returns a fresh, editable native project. No photo is baked in.
import { initial, branch, check } from './state.js'

const basket = [
  // type, tilt, azimuth, axial spin, depth, x, z, opening, cuts
  [7, 10, -122, -32, 14.2, -5.9, -4.3, 0.93, [0]],
  [7, 4, -142, 5.7, 12.9, 0.1, -5.7, 1.08, [0]],
  [7, 12, 107, 18, 13.7, 5.6, -4.6, 0.87, [1]],
  [7, 23, -77, -18, 16.8, -8.9, 0.6, 0.96, [1]],
  [7, 14, -28, 4, 16, -2.85, -0.25, 1.13, [0]],
  [7, 12, 19, -19.8, 17.3, 3.9, -0.6, 0.84, [1]],
  [7, 25, 78, 32, 16.7, 8.1, 0.8, 1.03, [1]],
  [7, 36, -29, -19, 18, -6.1, 5.5, 1.07, [0, 1]],
  [7, 38, 4, 11, 17.8, 0.1, 6.25, 0.94, [1]],
  [7, 36, 26, 18, 17.9, 6.7, 5.4, 1.04, [0, 1]],
]
const vines = [
  [75, 16.6, 72.6, -16.7, 16.4, 8.9, 7.1, undefined, [0, 1, 2]],
  [75, 1.5, -60.8, -159.8, 14.9, -5.9, 8, undefined, [0, 2]],
  [75, 9.5, -75.6, -38.7, 21.8, -5, 9.6, undefined, [0, 1, 2, 3, 4]],
]
const bouquet = [
  [7, 4.1, 1.4, 1.6, 5.3, 0, 0.2, 1.12, [0]],
  [7, 20.6, -178.8, -3.6, 4.7, -0.1, -1, 0.94, [0]],
  [7, 23.2, -114.7, -15.5, 5, -1.2, -0.7, 0.88, [0]],
  [7, 20.2, 115.2, 6.1, 4.3, 0.8, -0.5, 1.02, [1]],
  [7, 23, -57, 7.5, 5.8, -0.9, 0.6, 1.03, [0]],
  [7, 23, 56, 20, 5.8, 0.8, 0.6, 0.86, [1]],
  [7, 22.8, -1.7, 1.5, 5.7, 0.1, 1.2, 1.09, [0]],
]
const stars = [
  [76, 37.9, -139, 52.3, 3.6, -0.5, -1, 0.92, [0, 1]],
  [76, 35.4, 149.3, -154.3, 1.7, 1.2, -1.4, 1, [0, 1]],
  [76, 41.4, -96, -92.7, 6.6, -1.8, 0.7, 0.93, [0, 1]],
  [76, 43.5, 90.1, -129.1, 7.3, 0.3, -0.1, 1, [0, 1]],
  [76, 38, -45.9, 2.4, 6, -0.6, 1.4, 1, [0, 1, 2]],
  [76, 39, 34.9, 2, 7.8, 0.7, 1.3, 1.06, [0, 1]],
]

const scenes = {
  'ivy-before': [basket, false, '奶油黄玫瑰 · 白藤篮'],
  'ivy-basket': [[...basket, ...vines], false, '绿瀑与奶油黄玫瑰'],
  'star-before': [bouquet, true, '奶油黄玫瑰 · 手捧花'],
  'star-bouquet': [[...bouquet, ...stars], true, '星屑与奶油黄玫瑰'],
  'ivy-study': [[[75, 0, 0, 8, 2, -5.6, 0]], false, '常春藤 · 垂藤'],
  'star-study': [[[76, 0, 0, 0, 9, 0, 0]], false, '满天星 · 白色重瓣'],
}
export function a1Design(slug) {
  if (!Object.hasOwn(scenes, slug)) return
  const [arr, hand, title] = scenes[slug]
  const p = initial(true)
  Object.assign(p, {
    hand,
    title,
    vessel: hand ? 'vase' : 'large',
    silk: hand ? '#909676' : '#b1bf9c',
  })
  if (hand)
    Object.assign(p, {
      layers: [
        { color: '#e1e8d8', mat: 0 },
        { color: '#98ac94', mat: 0 },
      ],
      wrapShape: 'roll',
      spread: 1.48,
    })
  p.stems = arr.map(
    ([t, tilt, az, spin, depth, x, z, bloom, removed = []], i) => ({
      ...branch(i + 1, t, tilt, az, spin, depth, x, z),
      removed: [...removed],
      ...(bloom !== undefined ? { bloom } : {}),
    }),
  )
  Object.assign(
    p.camera,
    hand
      ? { pitch: 36, lift: 1.6, zoom: 1.03, yaw: 8, lens: 50, bg: '#a39b93' }
      : { pitch: 18, lift: -2.8, zoom: 0.995, yaw: 5, lens: 50, bg: '#9ca59a' },
  )
  if (slug.endsWith('-study')) {
    const ivy = slug === 'ivy-study'
    p.vessel = ivy ? 'wide' : 'slim'
    Object.assign(p.camera, {
      lens: 85,
      zoom: ivy ? 1.38 : 2,
      pitch: ivy ? 10 : 12,
      yaw: ivy ? 3 : -5,
      lift: ivy ? 8.65 : 10.1,
      bg: ivy ? '#c2c0af' : '#77857d',
    })
  }
  return check(p)
}
