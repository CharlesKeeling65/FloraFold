// Independent world-space mesh audit of the exact projects saved by
// hydrangea-review.cjs. No contact samples or proxy spheres are used to
// decide intersections. --fixture uses the earlier drag trial for development
// only, and writes a separate report.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { Vector3 } from 'three'
import { cut } from '../studio/src/arrangements.js'
import { sprig } from '../studio/src/garden.js'
import { createHydrangeas } from '../studio/src/hydrangea.js'
import { arrangeStem } from '../studio/src/placement.js'
import { check } from '../studio/src/state.js'
import { measure, traceCrossings } from './collision-study.mjs'

const {
  values: { fixture, scene: filter },
} = parseArgs({
  options: { fixture: { type: 'boolean' }, scene: { type: 'string' } },
})
const dir = 'dist/hydrangea/'
const read = (name) => JSON.parse(readFileSync(name + '.json', 'utf8'))
const round = (x) => +x.toFixed(4)
const position = (m) => m.geometry.attributes.position
function arrange(p, meshes) {
  for (const b of p.stems) {
    const m = meshes.get(b.id)
    arrangeStem(b, m, p)
    m.updateMatrixWorld(true)
  }
}
function sceneMeshes(p) {
  const map = new Map(p.stems.map((b) => [b.id, sprig(b)]))
  arrange(p, map)
  return map
}

// Preserve authored mixed-tag slices. Only the first hydrangea slice
// contains the florets. All other slices, including the stalk, must stay put.
function vertices(p, meshes, base, id) {
  const a = new Vector3(),
    b = new Vector3(),
    n = new Vector3()
  let normalMin = Infinity,
    normalMax = 0,
    max = 0,
    held = 0,
    moved = 0,
    fixed = 0
  const changed = []
  for (const stem of p.stems) {
    const src = cut(stem.type),
      m = meshes.get(stem.id),
      rest = base.get(stem.id)
    const extent = src.name.includes('绣球')
      ? src.doc.chunks[src.slot].slices[0][1]
      : 0
    const normal = m.geometry.attributes.normal
    assert.equal(position(m).count, position(rest).count)
    assert.equal(normal.count, position(m).count)
    assert.ok(
      m.matrixWorld.equals(rest.matrixWorld),
      'A rigid transform changed',
    )
    let peak = 0,
      count = 0
    for (let i = 0; i < normal.count; i++) {
      a.fromBufferAttribute(position(m), i).applyMatrix4(m.matrixWorld)
      b.fromBufferAttribute(position(rest), i).applyMatrix4(rest.matrixWorld)
      const d = a.distanceToSquared(b)
      if (i >= extent) {
        assert.equal(d, 0, 'Non-corolla vertex moved on stem ' + stem.id)
        fixed++
      } else if (d > 1e-12) count++
      peak = Math.max(peak, d)
      const length = n.fromBufferAttribute(normal, i).length()
      normalMin = Math.min(normalMin, length)
      normalMax = Math.max(normalMax, length)
    }
    max = Math.max(max, peak)
    moved += count
    if (stem.id === id) held = peak
    if (count)
      changed.push({ id: stem.id, count, mm: round(10 * Math.sqrt(peak)) })
  }
  // The supplied normals are 8-bit signed normalized values.
  assert(normalMin >= 0.98 && normalMax <= 1.02, 'Invalid normal length')
  assert(max <= 1.25001 ** 2, 'More than 12.5 mm of displacement')
  return {
    maxVertexMm: round(10 * Math.sqrt(max)),
    heldMaxMm: round(10 * Math.sqrt(held)),
    normalMin: round(normalMin),
    normalMax: round(normalMax),
    moved,
    fixed,
    changed,
  }
}

function intersections(p, meshes, id) {
  const refs = p.stems.map((b) => measure(p, b, meshes.get(b.id), true))
  const pairs = [],
    ids = []
  let cm = 0,
    allCm = 0
  for (let i = 0; i < refs.length; i++)
    for (let j = i + 1; j < refs.length; j++) {
      const a = refs[i],
        b = refs[j]
      const lines = traceCrossings(a, b)
      if (!lines.length) continue
      const length = lines.reduce((n, [u, v]) => n + u.distanceTo(v), 0)
      pairs.push({ ids: [a.b.id, b.b.id], lineCm: round(length) })
      allCm += length
      if (a.b.id === id || b.b.id === id) {
        cm += length
        ids.push(a.b.id === id ? b.b.id : a.b.id)
      }
    }
  return { ids, lineCm: round(cm), allCm: round(allCm), pairs }
}
function audit(project, id) {
  const p = structuredClone(project)
  const rest = sceneMeshes(p),
    meshes = sceneMeshes(p)
  const rigid = intersections(p, rest, id)
  const session = createHydrangeas()
  const status = session.update(p, meshes, true)
  assert(!status.active, 'A snap must resolve directly to its final state')
  const stats = vertices(p, meshes, rest, id)
  const elastic = stats.moved ? intersections(p, meshes, id) : rigid
  session.update(p, meshes, false)
  assert.equal(
    vertices(p, meshes, rest, id).moved,
    0,
    'Disabling left a deformed mesh',
  )
  assert.deepEqual(project, p, 'The simulation modified saved data')
  return { rigid, elastic, ...stats, reportedMm: round(status.mm) }
}

// Sudden removal of a neighbour is an especially hard release case. Keep
// the same mesh instances, move the held stem away in one step and observe
// the decay to the independently reconstructed relaxed pose.
function rebound(press, away, id, expected) {
  const model = createHydrangeas(),
    meshes = sceneMeshes(press)
  model.update(press, meshes, true)
  arrange(away, meshes)
  const rest = sceneMeshes(away)
  const target = sceneMeshes(away)
  createHydrangeas().update(away, target, true)
  const sample = () => {
    const u = new Vector3(),
      v = new Vector3()
    let max = 0
    for (const [key, m] of meshes) {
      const ref = target.get(key)
      if (!cut(away.stems.find((b) => b.id === key).type).name.includes('绣球'))
        continue
      for (let i = 0; i < position(m).count; i++) {
        u.fromBufferAttribute(position(m), i).applyMatrix4(m.matrixWorld)
        v.fromBufferAttribute(position(ref), i).applyMatrix4(ref.matrixWorld)
        max = Math.max(max, u.distanceToSquared(v))
      }
    }
    return round(Math.sqrt(max) * 10)
  }
  const residual = [[0, sample()]]
  const step = 1000 / 60
  let finished
  for (let i = 1; i <= 240; i++) {
    const status = model.update(away, meshes, true, step)
    if (i === 1 || i % 4 === 0 || !status.active)
      residual.push([round(i * step), sample()])
    if (!status.active) {
      finished = round(i * step)
      break
    }
  }
  assert(finished, 'Not settled after four seconds')
  assert(
    residual.at(-1)[1] < 0.05,
    'Release left a different mesh from reopening',
  )
  const stats = vertices(away, meshes, rest, id)
  const relaxed = intersections(away, meshes, id)
  assert.deepEqual(
    relaxed.ids,
    expected.elastic.ids,
    'Unexpected residual intersections',
  )
  return {
    settledMs: finished,
    residualMm: residual,
    relaxed,
    maxVertexMm: stats.maxVertexMm,
  }
}

function review(scene) {
  const id = scene === 4 ? 1 : 3
  const readProject = (tag) =>
    check(read((fixture ? 'dist/drag/' : dir) + scene + '-' + tag + '.flower'))
  const p = readProject(fixture ? 'new-before' : 'start')
  const name = cut(p.stems.find((b) => b.id === id).type).name
  const held = readProject('new'),
    guard = readProject('guard')
  // The earlier 'new' was rigid automatic placement, i.e. this trial's old.
  const prior = fixture ? held : readProject('old')
  const away = fixture ? structuredClone(p) : readProject('away')
  if (fixture) {
    const stem = away.stems.find((b) => b.id === id)
    Object.assign(stem, { tilt: scene === 4 ? 12 : 34, az: -72 })
  } else {
    for (const [name, doc] of [
      ['new', held],
      ['guard', guard],
    ]) {
      assert.deepEqual(readProject(name + '-rigid'), doc, 'Pair changed pose')
    }
    const logs = ['old', 'new', 'guard'].map((tag) =>
      read(dir + scene + '-' + tag),
    )
    for (const r of logs) {
      assert.equal(r.id, id)
      assert.equal(r.scene, scene)
      assert.deepEqual(r.from, logs[0].from)
      assert.deepEqual(r.to, logs[0].to)
    }
  }
  const stable = (doc) => ({
    ...doc,
    stems: doc.stems.filter((b) => b.id !== id),
  })
  const cache = new Map()
  function checkPose(doc) {
    assert.deepEqual(stable(doc), stable(p), 'The camera or a neighbour moved')
    const key = JSON.stringify(doc)
    if (!cache.has(key)) cache.set(key, audit(doc, id))
    return cache.get(key)
  }
  const result = {
    scene,
    id,
    name,
    initial: checkPose(p),
    old: checkPose(prior),
    new: checkPose(held),
    guard: checkPose(guard),
    away: checkPose(away),
  }
  result.rebound = rebound(held, away, id, result.away)
  for (const key of ['initial', 'old', 'new', 'guard', 'away']) {
    const v = result[key]
    console.log(
      scene,
      key,
      v.rigid.ids.length,
      v.rigid.lineCm,
      '->',
      v.elastic.ids.length,
      v.elastic.lineCm,
      'cm',
      v.maxVertexMm,
      'mm',
    )
  }
  console.log(
    'release',
    scene,
    result.rebound.settledMs,
    'ms',
    result.rebound.residualMm.at(-1),
  )
  return result
}
const rows = [4, 'blank']
  .filter((s) => !filter || String(s) === filter)
  .map(review)
assert(rows.length > 0, 'Use --scene=4 or --scene=blank')
mkdirSync(dir, { recursive: true })
const path =
  dir +
  'geometry' +
  (fixture ? '-fixture' : '') +
  (filter ? '-' + filter : '') +
  '.json'
writeFileSync(path, JSON.stringify(rows, null, 2) + '\n')
console.log(path)
