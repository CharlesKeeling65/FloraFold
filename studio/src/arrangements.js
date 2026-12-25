import { variety } from './varieties.js'
import assets from './assets.js'
const records = assets['scenes']

const design = {
  1: ['飞燕草与奶油玫瑰', '蓝黄花束 · 正面', '#a39e95'],
  4: ['绣球与铁线莲', '浅紫花束 · 俯拍', '#8b8c90'],
  5: ['洋牡丹与雪柳', '杏粉花束 · 正面', '#6c706b'],
}

export const demos = Object.values(records)
export const cuts = []
for (const doc of demos) {
  const [title, subtitle, bg] = design[doc.num]
  const pitch = Math.round((Math.asin(doc.rot[1][2]) * 1800) / Math.PI) / 10
  doc.fstop = Number(doc.fstop.toFixed(2))
  doc.title = title
  doc.subtitle = subtitle
  doc.camera = {
    nativeDOF: true,
    pitch,
    yaw: 0,
    lens: doc.lens,
    focus: doc.focus,
    aperture: doc.fstop,
    lift: 0,
    zoom: 1,
    bg,
    light: 5500,
    iso: 100,
    ev: 0,
    manual: false,
    shutter: 125,
  }
  doc.stems.forEach((s, j) => {
    s.type = 9 + cuts.length
    cuts.push({ ...s, doc, slot: j + 1 })
  })
}
export const layout = (n) => records[n]
export const cut = (t) => cuts[t - 9]

// The files contain world-space measurements. Recover a free branch's length
// from the root to the highest bloom, including the petals above its centre.
// Scale the entire branch uniformly, preserving all forks and flower shapes.
function measure(s) {
  let reach = 0,
    top = -Infinity
  for (const [x, y, z] of s.heads) {
    reach = Math.max(
      reach,
      Math.hypot(x - s.base[0], y - s.base[1], z - s.base[2]),
    )
    top = Math.max(top, y)
  }
  const length = reach + s.height - top
  // Keep room for a 16 cm insertion after an 8 cm trim. The large overhead
  // bouquet has its own scale, shared by its hydrangeas and trailing stems.
  const scale = Math.min(
    46 / length,
    s.doc.num === 4 ? 0.64 : Math.max(1, 28.5 / reach),
  )
  return { scale, length: length * scale }
}
const sizes = cuts.map(measure)
export const stemLength = (type) => sizes[type - 9].length
export const stemScale = (type) => sizes[type - 9].scale

export function leafIds(type, scene) {
  const s = cut(type)
  const count =
    variety(type)?.leaves ?? s?.leaves ?? [3, 3, 3, 3, 3, 12, 3, 2, 0][type]
  if (!count) return []
  // In bouquet 1 the first "leaf veins" slice also contains the main stem.
  // Keep legacy projects' saved slice IDs, but protect it on free branches.
  const first = scene === 0 && s?.doc.num === 1 ? 1 : 0
  return Array.from({ length: count - first }, (_, i) => first + i)
}

export const lenses = (p) =>
  [...new Set([35, 50, 85, layout(p.scene)?.lens].filter(Boolean))].sort(
    (a, b) => a - b,
  )
export const formats = (p) => (p.scene ? [1200, 1600] : [1600, 1600])

// Grip heights from the original bouquets, shared by live and custom sleeves.
export const collar = (number) => ({ 1: 10, 4: 32, 5: 11 })[number] || 0
