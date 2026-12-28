// Offline, non-coplanar triangle intersection audit in world centimetres.
// Measures shared line length, not a count of visible defects. Independent
// stems and panels only. Piping sewn to ribbon, each individual flower's
// own parts and the intended insertion into foam are not clearance failures.
import { atelierDesign, atelierKeys } from '../studio/src/atelier-designs.js'
import { winterDesign } from '../studio/src/winter-designs.js'
import { c1Design } from '../studio/src/c1-designs.js'
import { b2Design } from '../studio/src/b2-designs.js'
import { b1Design } from '../studio/src/b1-designs.js'
import { a2Design } from '../studio/src/a2-designs.js'
import { a1Design } from '../studio/src/a1-designs.js'
import { Vector3 } from 'three'
import { layout } from '../studio/src/arrangements.js'
import { initial } from '../studio/src/state.js'
import { preset } from '../studio/src/collection.js'
import { holderFor } from '../studio/src/containers.js'
import { fitPaper } from '../studio/src/paper-fit.js'
import { arrangeStem } from '../studio/src/placement.js'
import { sprig } from '../studio/src/garden.js'
import { portraitMesh } from '../studio/src/portrait.js'
import { flowerFrame } from '../studio/src/corolla.js'

function bounds(min, max, face, level = 0) {
  const lo = [Infinity, Infinity, Infinity],
    hi = [-Infinity, -Infinity, -Infinity]
  for (const i of face)
    for (let d = 0; d < 3; d++) {
      lo[d] = Math.min(lo[d], min[i * 3 + d])
      hi[d] = Math.max(hi[d], max[i * 3 + d])
    }
  if (face.length <= 8) return { lo, hi, face }
  let d = 0
  for (let k = 1; k < 3; k++) if (hi[k] - lo[k] > hi[d] - lo[d]) d = k
  const mid = (lo[d] + hi[d]) / 2
  let a = [],
    b = []
  for (const i of face)
    ((min[3 * i + d] + max[3 * i + d]) * 0.5 < mid ? a : b).push(i)
  if (!a.length || !b.length || level > 30) {
    a = face.slice(0, face.length >> 1)
    b = face.slice(a.length)
  }
  return {
    lo,
    hi,
    children: [bounds(min, max, a, level + 1), bounds(min, max, b, level + 1)],
  }
}

function meshData(m, tag, first = 0, count = m.geometry.index.count / 3) {
  const g = m.geometry
  const index = g.index.array.subarray(first * 3, 3 * (first + count))
  const pos = g.attributes.position.clone().applyMatrix4(m.matrixWorld)
  const p = pos.array
  const min = new Float32Array(count * 3),
    max = new Float32Array(count * 3)
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j] * 3,
      b = index[j + 1] * 3,
      c = index[j + 2] * 3
    for (let d = 0; d < 3; d++) {
      min[j + d] = Math.min(p[a + d], p[b + d], p[c + d])
      max[j + d] = Math.max(p[a + d], p[b + d], p[c + d])
    }
  }
  return {
    min,
    max,
    pos,
    index,
    tag,
    tree: bounds(
      min,
      max,
      Array.from({ length: count }, (_, i) => i),
    ),
  }
}
const [a, b, c, d, e, f, n, w, x, y, z, u] = Array.from(
  { length: 12 },
  () => new Vector3(),
)
// Intersect a triangle against the other plane. Clip the resulting two
// collinear intervals in world units to avoid counting mere point contact.
function section(a, b, c, d, e, f, start, end) {
  n.subVectors(e, d).cross(w.subVectors(f, d))
  const off = n.dot(d)
  const s = n.dot(a) - off,
    t = n.dot(b) - off,
    v = n.dot(c) - off
  if (s > 0 === t > 0 && s > 0 === v > 0) return false
  if (t > 0 === v > 0) {
    start.lerpVectors(a, b, s / (s - t))
    end.lerpVectors(a, c, s / (s - v))
  } else if (s > 0 === v > 0) {
    start.lerpVectors(b, a, t / (t - s))
    end.lerpVectors(b, c, t / (t - v))
  } else {
    start.lerpVectors(c, a, v / (v - s))
    end.lerpVectors(c, b, v / (v - t))
  }
  return true
}
function disjoint(l, h, j, p, q, k) {
  for (let i = 0; i < 3; i++)
    if (l[j + i] > q[k + i] || p[k + i] > h[j + i]) return true
  return false
}
function audit(A, B, total, clip) {
  function compare(L, R) {
    if (disjoint(L.lo, L.hi, 0, R.lo, R.hi, 0)) return
    if (L.children && (!R.children || L.hi[1] - L.lo[1] > R.hi[1] - R.lo[1])) {
      for (const child of L.children) compare(child, R)
      return
    }
    if (R.children) {
      for (const child of R.children) compare(L, child)
      return
    }
    for (const i of L.face)
      for (const j of R.face) {
        if (disjoint(A.min, A.max, i * 3, B.min, B.max, j * 3)) continue
        a.fromBufferAttribute(A.pos, A.index[3 * i])
        b.fromBufferAttribute(A.pos, A.index[3 * i + 1])
        c.fromBufferAttribute(A.pos, A.index[3 * i + 2])
        d.fromBufferAttribute(B.pos, B.index[3 * j])
        e.fromBufferAttribute(B.pos, B.index[3 * j + 1])
        f.fromBufferAttribute(B.pos, B.index[3 * j + 2])
        if (
          !section(a, b, c, d, e, f, x, y) ||
          !section(d, e, f, a, b, c, z, u)
        )
          continue
        y.sub(x)
        const len = y.length()
        if (len < 1e-6) continue
        y.divideScalar(len)
        const r = z.sub(x).dot(y),
          s = u.sub(x).dot(y)
        let left = Math.max(0, Math.min(r, s)),
          right = Math.min(len, Math.max(r, s))
        if (y.y > 0) left = Math.max(left, (clip - x.y) / y.y)
        else if (y.y < 0) right = Math.min(right, (clip - x.y) / y.y)
        else if (x.y < clip) continue
        if (right - left < 1e-5) continue
        const ta = A.tag(A.index[i * 3]),
          tb = B.tag(B.index[j * 3])
        let pair = [ta, tb].sort().join('-')
        if (ta === 'basket' && x.y + (y.y * (left + right)) / 2 < -1.1)
          pair = 'foam'
        total[pair] = (total[pair] || 0) + right - left
      }
  }
  compare(A.tree, B.tree)
}

function measure(n, wrapped) {
  const doc = layout(n)
  const p =
    wrapped ??
    atelierDesign(n) ??
    winterDesign(n) ??
    c1Design(n) ??
    b2Design(n) ??
    b1Design(n) ??
    a2Design(n) ??
    a1Design(n) ??
    (doc ? initial(false, n) : preset(n))
  // Match the neckClip plane in view.js. The hidden section below the
  // handle of a free bouquet does not participate in rendering or shadows.
  const clip = doc ? (wrapped ? 2 : -Infinity) : -1.5
  const holder = doc && !wrapped ? portraitMesh(doc, 0) : holderFor(p)
  const panels = [],
    stems = [],
    sum = {}
  holder.updateMatrixWorld(true)
  if (doc && !wrapped) {
    let first = 0
    for (const [kind, , count] of doc.chunks[0].slices) {
      panels.push(
        meshData(holder, () => (kind === 3 ? 'paper' : 'ribbon'), first, count),
      )
      first += count
    }
  } else
    holder.traverse((m) => {
      if (m.isMesh)
        panels.push(
          meshData(m, () =>
            !p.hand
              ? 'basket'
              : m.userData.ribbon || m.material.roughness <= 0.4
                ? 'ribbon'
                : 'paper',
          ),
        )
    })
  for (const b of p.stems) {
    const m = sprig(b, false, !!doc)
    arrangeStem(b, m, p)
    m.updateMatrixWorld(true)
    const g = m.geometry,
      kind = g.attributes.surfaceKind || g.attributes.organ
    const frame = !kind && [6, 7].includes(b.type) ? flowerFrame(g, b) : null
    const tag = kind
      ? (i) => ([1, 4].includes(kind.getX(i)) ? 'flower' : 'support')
      : (i) =>
          frame && i >= frame.start && i < frame.end ? 'flower' : 'support'
    stems.push(meshData(m, tag))
  }
  for (const [i, A] of panels.entries()) {
    for (const B of panels.slice(i + 1))
      if (A.tag() === 'paper' || B.tag() === 'paper')
        audit(A, B, sum, -Infinity)
    for (const B of stems) audit(A, B, sum, clip)
  }
  if (!wrapped)
    for (const [i, A] of stems.entries())
      for (const B of stems.slice(i + 1)) audit(A, B, sum, clip)
  return {
    n,
    stems: p.stems.length,
    cm: Object.fromEntries(
      Object.entries(sum).map(([k, d]) => [k, +d.toFixed(3)]),
    ),
  }
}
// A single-stem study can look clear in a vase while a bract or leaflet
// cuts through the flowers of its own spray. Test those actual triangles.
// Calyx contacts, attached petioles and overlapping floral ranks are not
// a leaf/flower collision. This check is for B169 onward in their rest pose.
if (process.argv.includes('--organs')) {
  const { newPlants } = await import('../studio/src/plant-list.js')
  const { grow } = await import('../studio/src/varieties.js')
  let bladePairs = 0,
    plants = 0,
    pairs = 0
  for (const def of newPlants.filter((d) => d.type >= 169)) {
    const mesh = grow({ type: def.type })
    const g = mesh.geometry,
      idx = g.index.array
    const kind = (i) => g.attributes.organ.getX(i)
    const tag = (i) => ['', 'petal', 'leaf', 'stem', 'centre', 'bract'][kind(i)]
    function group(types) {
      const selected = idx.filter((i) => types.includes(kind(i)))
      if (!selected.length) return null
      if (selected.length % 3)
        throw Error('Inconsistent organ topology ' + def.code)
      return meshData(
        {
          geometry: {
            index: { array: selected, count: selected.length },
            attributes: g.attributes,
          },
          matrixWorld: mesh.matrixWorld,
        },
        tag,
      )
    }
    const foliage = group([2]),
      bloom = group([1, 4])
    if (foliage && bloom) {
      pairs++
      const cm = {}
      audit(foliage, bloom, cm, -Infinity)
      if (Object.keys(cm).length) {
        console.log(JSON.stringify({ code: def.code, cm }))
        if (!process.argv.includes('--report')) process.exitCode = 1
      }
    }
    // A trim group may contain several surfaces. In particular a pair of
    // bear-grass blades can cross even when all trim groups clear each
    // other. Partition the actual mesh by shared indices, never by stem
    // number, triangle count or an assumed tessellation.
    const bladeCount = {
      219: 26,
      221: 31,
      222: 1,
      223: 1,
      224: 1,
      225: 5,
      226: 13,
      227: 7,
      228: 4,
    }[def.type]
    if (bladeCount) {
      const parent = Int32Array.from(
        { length: g.attributes.position.count },
        (_, i) => i,
      )
      function root(i) {
        while (i !== parent[i]) {
          parent[i] = parent[parent[i]]
          i = parent[i]
        }
        return i
      }
      const leaves = []
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i],
          b = idx[i + 1],
          c = idx[i + 2]
        if (kind(a) !== 2) continue
        if (kind(b) !== 2 || kind(c) !== 2)
          throw Error('Mixed blade triangle ' + def.code)
        parent[root(b)] = root(a)
        parent[root(c)] = root(a)
        leaves.push(a, b, c)
      }
      const parts = new Map()
      for (const i of leaves) {
        const r = root(i)
        if (!parts.has(r)) parts.set(r, [])
        parts.get(r).push(i)
      }
      if (parts.size !== bladeCount)
        throw Error(
          def.code +
            ' has ' +
            parts.size +
            ' separate blades, expected ' +
            bladeCount,
        )
      const data = []
      for (const indices of parts.values()) {
        const sheet = meshData(
          {
            geometry: {
              index: {
                array: Uint16Array.from(indices),
                count: indices.length,
              },
              attributes: g.attributes,
            },
            matrixWorld: mesh.matrixWorld,
          },
          tag,
        )
        for (const [i, other] of data.entries()) {
          const cm = {}
          audit(sheet, other, cm, -Infinity)
          bladePairs++
          if (Object.keys(cm).length) {
            console.log(
              JSON.stringify({ code: def.code, blades: [i, data.length], cm }),
            )
            if (!process.argv.includes('--report')) process.exitCode = 1
          }
        }
        data.push(sheet)
      }
    }
    plants++
    mesh.material.dispose()
    g.dispose()
  }
  console.log(JSON.stringify({ plants, pairs, bladePairs }))
}
const samples = [1, 2, 3, 4, 5, 6, 7]
if (process.argv.includes('--a1'))
  samples.push('ivy-before', 'ivy-basket', 'star-before', 'star-bouquet')
if (process.argv.includes('--a2'))
  samples.push(
    'round-trio',
    'lance-trio',
    'round-blue',
    'lance-blue',
    'white-before',
    'white-monstera',
    'anthurium-before',
    'anthurium-leaf',
  )
if (process.argv.includes('--b1')) samples.push('sun-trio', 'bell-trio')
if (process.argv.includes('--b2'))
  samples.push('carnation-trio', 'lisianthus-trio')
if (process.argv.includes('--c1')) samples.push('calla-vase', 'bird-vase')
if (process.argv.includes('--c2'))
  samples.push('cotton-vase', 'winter-vase', 'lotus')
if (process.argv.includes('--atelier')) samples.push(...atelierKeys)
if (process.argv.includes('--studies')) {
  const { newPlants } = await import('../studio/src/plant-list.js')
  for (const { type } of newPlants) samples.push('study-' + type)
}
for (const n of samples) {
  const row = measure(n)
  console.log(JSON.stringify(row))
  // With open vase compositions even a branch–branch crossing is unexpected.
  // Older hand-tied samples keep the pre-existing tolerance at the grip.
  const strict =
    n === 'cotton-vase' ||
    n === 'winter-vase' ||
    n === 'lotus' ||
    atelierKeys.includes(n) ||
    String(n).startsWith('study-')
  if (
    !process.argv.includes('--report') &&
    (strict
      ? Object.keys(row.cm).length > 0
      : [
          'flower-flower',
          ...(typeof n === 'string' ? ['flower-support'] : []),
          'flower-paper',
          'paper-paper',
          'paper-support',
          'paper-ribbon',
          'flower-ribbon',
          'ribbon-support',
          'basket-flower',
          'basket-support',
        ].some((k) => row.cm[k]))
  )
    process.exitCode = 1
}

// The folded liner and the long outer hem used to cross at maximum flare.
// Reuse the same independent triangle test even for the sparse original mesh.
for (const spread of [0.74, 1.72]) {
  const p = initial(false, 4)
  Object.assign(p, {
    originalWrap: false,
    wrapShape: 'fold',
    ribbon: 1,
    spread,
    layers: [0, 1].map((mat) => ({ mat, color: '#f8caaa' })),
  })
  const group = holderFor(p)
  group.updateMatrixWorld(true)
  const panels = [],
    sum = {}
  group.traverse((m) => {
    if (m.isMesh)
      panels.push(meshData(m, () => (m.userData.ribbon ? 'ribbon' : 'paper')))
  })
  if (panels.filter((m) => m.tag() === 'paper').length !== 2)
    throw Error('Missing paper')
  for (const [i, A] of panels.entries()) {
    for (const B of panels.slice(i + 1)) {
      if (A.tag() === 'paper' || B.tag() === 'paper')
        audit(A, B, sum, -Infinity)
    }
  }
  if (sum['paper-paper'] || sum['paper-ribbon'])
    throw Error(`Hydrangea paper flare ${spread}: ${JSON.stringify(sum)}`)
}

// Refit seven unchanged compositions. A paper may bend near the grip, but
// neither a layer nor its tie should cut through another surface. Check the
// resulting triangles independently of the runtime probes and warnings.
if (process.argv.includes('--sleeves')) {
  for (let n = 1; n <= 7; n++) {
    const doc = layout(n)
    const p = doc ? initial(false, n) : preset(n)
    Object.assign(p, { hand: true, originalWrap: false, vessel: 'vase' })
    const original = JSON.stringify(p.stems)
    const meshes = new Map(p.stems.map((b) => [b.id, sprig(b, false, !!doc)]))
    const seen = new Map()
    for (const wrapShape of ['fold', 'roll'])
      for (const start of [p.spread, 0.74]) {
        const test = { ...p, wrapShape, spread: start }
        const fit = fitPaper(test, (b) => meshes.get(b.id))
        test.spread = fit.spread
        if (fit.drape) test.drape = true
        if (JSON.stringify(test.stems) !== original)
          throw Error('Refit moved a stem')
        const key = [wrapShape, test.spread, test.drape].join('/')
        if (!seen.has(key)) seen.set(key, measure(n, test).cm)
        const cm = seen.get(key)
        console.log(
          JSON.stringify({
            n,
            wrapShape,
            start,
            width: test.spread,
            drape: !!test.drape,
            cm,
          }),
        )
        if (
          Object.values(cm).some(Boolean) &&
          !process.argv.includes('--report')
        )
          process.exitCode = 1
      }
    for (const m of meshes.values()) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
}
