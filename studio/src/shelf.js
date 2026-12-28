import { additions, variety, sourceNumber, family } from './varieties.js'
import { cut, cuts } from './arrangements.js'
import { branch, flowers, tenths } from './state.js'

export const roles = [
  ['all', '全部'],
  ['main', '主花'],
  ['filler', '配花'],
  ['leaf', '叶材'],
]
const baseTypes = [6, 7, 8, 0, 1, 2, 3, 4, 5]
// Show representative silhouettes first. Each item retains its own saved type.
const featured = [
  12, 33, 38, 17, 21, 5, 35, 50, 40, 9, 47, 36, 52, 16, 49, 29, 51,
]
const allTypes = [
  ...featured,
  ...additions.map((x) => x.type),
  ...[...cuts.map((s) => s.type), ...baseTypes].filter(
    (t) => !featured.includes(t),
  ),
]

// Roles describe use in a composition. A spray of orchids works both ways.
const rolesFor = (name) => {
  if (name.includes('尤加利')) return ['leaf']
  if (name.includes('蝴蝶兰')) return ['main', 'filler']
  if (/菊|飞燕草|漏斗花|六出花|文心兰|铁线莲|雪柳|紫罗兰/.test(name))
    return ['filler']
  return ['main']
}
const normalize = (s) => s.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
const index = flowers.map(([name, code], t) => ({
  roles: variety(t)?.roles ?? (variety(t) ? [variety(t).role] : rolesFor(name)),
  text: normalize(
    name +
      '·' +
      code +
      (t === 5 ? '·B05' : '') +
      '·' +
      family(name, t) +
      (variety(t)?.form || '') +
      (variety(t)?.alias || '') +
      '#' +
      t,
  ),
}))

export function shelfTypes(scene, source, role, query) {
  const find = normalize(query)
  return allTypes.filter((t) => {
    if (source && source !== (cut(t)?.doc.num ?? sourceNumber(t))) return false
    const entry = index[t]
    return (
      (role === 'all' || entry.roles.includes(role)) &&
      (/^b\d{2,3}$/.test(find) && Number(find.slice(1)) >= 53
        ? t === Number(find.slice(1))
        : entry.text.includes(find))
    )
  })
}

// A compact front bloom, an airy spike behind it, and a leafy right edge.
// Store camera-relative poses, so a rotated empty vase still opens to the viewer.
const trio = [
  [12, 22, -12, 16, 9],
  [21, 16, -122, 10, 10],
  [5, 31, 102, -41, 9],
]
export const starterTypes = trio.map(([type]) => type)
const angle = (a) => tenths(((((a + 180) % 360) + 360) % 360) - 180)

export function starter(p) {
  if (p.scene || p.stems.length) return []
  return trio.map(([type, tilt, az, spin, depth], i) =>
    branch(
      i + 1,
      type,
      tilt,
      angle(az + p.camera.yaw),
      angle(spin + p.camera.yaw),
      depth,
    ),
  )
}

// Keep the first insertion upright. Avoid reusing a direction still occupied
// by an identical stem after a deletion. Never move an existing branch.
export function nextStem(p, id, type) {
  const repeats = p.stems.filter((s) => s.type === type)
  let n = p.stems.length
  if (!n) return branch(id, type, 0, 0)
  let az = angle(137.51 * n + p.camera.yaw)
  while (repeats.some((s) => s.az === az)) {
    az = angle(137.51 * ++n + p.camera.yaw)
  }
  const i = repeats.length % 4
  const eucalyptus = type === 5 || type === 77
  const spin = eucalyptus ? [0, 62, -54, 115][i] : [0, 18, -24, 36][i]
  const tilt = (eucalyptus ? 25 : 15) + ((n * 7) % 12)
  const depth = repeats.length
    ? [10, 7.5, 12.5, 9][i]
    : tenths(10 + 2.2 * Math.cos((az * Math.PI) / 180))
  return branch(id, type, tilt, az, spin, depth)
}
