import { initial, branch } from './state.js'

// Column order matches the inspector. Every entry is a loose stem.
export const recipe = [
  [33, 10, 21, 116, 7],
  [38, 13, 16, -68, 15],
  [21, 9, 27, -113, 18],
  [40, 9, 40, 103, 5],
  [35, 10, 11, 158, -12],
  [50, 9, 16, -18, 10],
  [12, 5, 20, 5, 18],
  [17, 10, 43, 55, 15],
  [52, 9, 38, -37, -12],
  [22, 8, 44, 69, 6],
  [39, 11, 42, 29, -10],
  [29, 5, 44, -71, -12],
  [36, 11, 43, -53, -36],
]
export function freeExample() {
  const doc = initial(true)
  doc.title = '雾蓝与杏粉'
  doc.hand = true
  doc.stems = recipe.map(([t, depth, tilt, az, spin], i) =>
    branch(i + 1, t, tilt, az, spin, depth),
  )
  doc.layers = [
    { color: '#f5efe6', mat: 0 },
    { color: '#b5c5ce', mat: 0 },
  ]
  doc.silk = '#727f93'
  Object.assign(doc.camera, { pitch: 16, lift: 1.5, ev: -0.2, bg: '#7e7d76' })
  return doc
}

// Matching poses for the studio and the three procedural catalogue entries.
export function april(original = false) {
  const doc = initial(true)
  doc.title = '四月 · 晨光'
  const poses = [
    [5, 36, -113, 43, 7],
    [5, 40, 103, -46, 8],
    [5, 24, 169, 42, 6],
    [2, 23, -86, 22, 10],
    [2, 11, 155, 151, 10.5],
    [2, 31, 115, -32, 10],
    [0, 19, -62, -32, 8.5],
    [0, 21, 59, 19, 9],
    [0, 29, -12, 7, 13.6],
    [5, 43, -64, 18, 13],
    [5, 46, 62, 15, 14],
  ]
  let rose = 12
  doc.stems = poses.map(([t, tilt, az, spin, depth], i) => {
    const angle = (az * Math.PI) / 180
    const type = original ? t : t === 0 ? rose++ : t === 2 ? 6 : t
    const stem = branch(
      i + 1,
      type,
      tilt,
      az,
      spin,
      depth,
      1.45 * Math.sin(angle),
      1.45 * Math.cos(angle),
    )
    if (t === 5) stem.removed = [0, 1, 2]
    return stem
  })
  Object.assign(doc.camera, { pitch: 13, lift: 3.4, bg: '#e7e5df' })
  return doc
}
