// Append-only public IDs. The first 53 entries belong to the original studio.
import { catalog23, mesh23 } from './flora23.js'
import { catalog6, mesh6 } from './flora6.js'
import { catalog7, mesh7 } from './flora7.js'
export const additions = [...catalog23, ...catalog6, ...catalog7]
export const variety = (t) => additions[t - 53]
export const sourceNumber = (t) =>
  t < 53 ? 9 : t < 56 || t === 59 ? 2 : t < 60 ? 3 : t < 70 ? 6 : 7
const flowers = [
  '洋牡丹',
  '郁金香',
  '玫瑰',
  '蝴蝶兰',
  '绣球',
  '飞燕草',
  '漏斗花',
  '铁线莲',
  '六出花',
  '文心兰',
  '雪柳',
  '尤加利',
  '紫罗兰',
  '小雏菊',
]
export function family(name, t) {
  if (variety(t)) return variety(t).family
  if (name === '白荔枝') return '玫瑰'
  if (name.includes('毛茛')) return '洋牡丹'
  return flowers.find((s) => name.includes(s)) || name
}
// The spring solver binds a contiguous prefix of corolla vertices.
// Remap all attributes and the indices together, preserving winding and UVs.
export function grow(b) {
  const m = (b.type < 60 ? mesh23 : b.type < 70 ? mesh6 : mesh7)(b)
  const g = m.geometry
  if (variety(b.type).family === '绣球') {
    const n = g.attributes.position.count
    const order = [],
      rest = []
    for (let i = 0; i < n; i++)
      (g.attributes.organ.getX(i) === 1 ? order : rest).push(i)
    g.userData.florets = order.length
    g.userData.petalRanges = [[0, order.length]]
    order.push(...rest)
    const map = new Uint32Array(n)
    order.forEach((i, j) => (map[i] = j))
    for (const a of Object.values(g.attributes)) {
      const data = a.array.slice(),
        k = a.itemSize
      for (let i = 0; i < n; i++)
        for (let j = 0; j < k; j++) a.array[i * k + j] = data[order[i] * k + j]
    }
    const idx = g.index.array
    for (let i = 0; i < idx.length; i++) idx[i] = map[idx[i]]
    g.userData.tubeStart = map[0]
  }
  return m
}
