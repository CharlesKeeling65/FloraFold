// Append-only public IDs. The first 53 entries belong to the original studio.
import { newPlants } from './plant-list.js'
import { models } from './plant-models.js'
import { catalog23, mesh23 } from './flora23.js'
import { catalog6, mesh6 } from './flora6.js'
import { catalog7, mesh7 } from './flora7.js'
import { ivy, meshIvy } from './ivy.js'
import { gypsophila, meshGypsophila } from './gypsophila.js'
import { lanceolate, meshLanceolate } from './lanceolate.js'
import { monstera, meshMonstera } from './monstera.js'
import { sunflower, meshSunflower } from './sunflower.js'
import { bellflower, meshBellflower } from './bellflower.js'
import { carnation, meshCarnation } from './carnation.js'
import { lisianthus, meshLisianthus } from './lisianthus.js'
import { calla, meshCalla } from './calla.js'
import { strelitzia, meshStrelitzia } from './strelitzia.js'
export const additions = [
  ...catalog23,
  ...catalog6,
  ...catalog7,
  ivy,
  gypsophila,
  lanceolate,
  monstera,
  sunflower,
  bellflower,
  carnation,
  lisianthus,
  calla,
  strelitzia,
  ...newPlants,
]
export const variety = (t) => additions[t - 53]
export function sourceNumber(t) {
  if (t < 53) return 9
  if (t < 56 || t === 59) return 2
  if (t < 60) return 3
  if (t < 70) return 6
  if (t < 75) return 7
  if (t === ivy.type || t === gypsophila.type) return 10
  if (t === lanceolate.type || t === monstera.type) return 11
  if (t === sunflower.type || t === bellflower.type) return 12
  if (t === carnation.type || t === lisianthus.type) return 13
  if (t === calla.type || t === strelitzia.type) return 14
  return variety(t)?.source
}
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
  if (b.type === ivy.type) return meshIvy(b)
  if (b.type === gypsophila.type) return meshGypsophila(b)
  if (b.type === lanceolate.type) return meshLanceolate(b)
  if (b.type === monstera.type) return meshMonstera(b)
  if (b.type === sunflower.type) return meshSunflower(b)
  if (b.type === bellflower.type) return meshBellflower(b)
  if (b.type === carnation.type) return meshCarnation(b)
  if (b.type === lisianthus.type) return meshLisianthus(b)
  if (b.type === calla.type) return meshCalla(b)
  if (b.type === strelitzia.type) return meshStrelitzia(b)
  const def = variety(b.type)
  if (def?.batch && models[def.batch]) return models[def.batch](b, def)
  if (b.type > 74) throw Error('请先注册花材生成器')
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
