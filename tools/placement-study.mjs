// Offline A/B replay. Both modes receive the same requested poses. Only
// triangle tests on the final editor meshes decide whether the flowers cross.
// node tools/placement-study.mjs [--json] [--counts-only]
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { collar, cut, layout } from '../studio/src/arrangements.js'
import { align } from '../studio/src/capture.js'
import { pose, sprig } from '../studio/src/garden.js'
import { stemGesture } from '../studio/src/gesture.js'
import { createPlacement } from '../studio/src/placement.js'
import { starter, nextStem } from '../studio/src/shelf.js'
import { branch, check, initial, tenths } from '../studio/src/state.js'
import { measure, compare, traceCrossings } from './collision-study.mjs'

const lines = !process.argv.includes('--counts-only')
const rows = []
const times = { move: [], copy: [], add: [] }
const round = (n) => +n.toFixed(3)

// Untrimmed, unmodified, authored or botanical fixtures only. Supplying
// actual sprigs avoids building a new mesh for every solve() call.
function session() {
  const cache = new Map()
  return createPlacement((b) => {
    const key = b.id + '/' + b.type
    if (!cache.has(key)) cache.set(key, sprig(b))
    return cache.get(key)
  })
}

function reference(p, b) {
  if (cut(b.type)) return measure(p, b, sprig(b), lines)
  // The two procedural additions have an organ=1 petal channel. Bake their
  // real world transforms first (including the sleeve height from view.js).
  // measure() requires an authored mesh, so use an identity pose with a
  // single untrimmed, non-hydrangea slice mask. Replace all marker metadata.
  assert.ok(b.type === 0 || b.type === 2)
  const m = sprig(b)
  pose(b, m, p.hand, p.scene)
  if (p.hand) m.position.y += collar(p.scene)
  m.updateMatrixWorld()
  const g = m.geometry.clone().applyMatrix4(m.matrixWorld)
  g.setAttribute('surfaceKind', g.getAttribute('organ'))
  const heads = m.geometry.userData.focusHeads.map((h) =>
    m.localToWorld(h.clone()),
  )
  m.geometry = g
  const ref = measure(
    { hand: true, scene: 1 },
    branch(b.id, 12, 0, 0),
    m,
    lines,
  )
  assert.ok(m.matrixWorld.equals(new Matrix4()))
  return { ...ref, b, heads }
}

// Count one crossing per unordered pair per operation. Line length measures
// triangle intersection segments, not volume, visibility or penetration depth.
function crossings(a, peers) {
  const ids = []
  let cm = 0
  for (const b of peers) {
    if (a.b.id === b.b.id || !compare(a, b).hit) continue
    ids.push(b.b.id)
    if (lines) {
      for (const [u, v] of traceCrossings(a, b)) cm += u.distanceTo(v)
    }
  }
  return { ids, cm: lines ? round(cm) : undefined }
}

// Verify the actual rigid displacement independently, not just the proxy
// centres reported by the solver. Includes every held leaf or floret.
function vertexShift(a, b) {
  if (a === b) return 0
  const v = new Vector3(),
    w = new Vector3()
  const left = a.mesh.geometry.attributes.position
  const right = b.mesh.geometry.attributes.position
  assert.equal(left.count, right.count)
  let largest = 0
  for (let i = 0; i < left.count; i++) {
    v.fromBufferAttribute(left, i).applyMatrix4(a.mesh.matrixWorld)
    w.fromBufferAttribute(right, i).applyMatrix4(b.mesh.matrixWorld)
    largest = Math.max(largest, v.distanceToSquared(w))
  }
  return Math.sqrt(largest)
}

function attempt(engine, p, start, kind, path, auto, mode, limit) {
  const snapshot = structuredClone(p)
  const action = engine.begin(p, start, mode, limit)
  let result
  for (const raw of path) {
    const expected = structuredClone(raw)
    const t = performance.now()
    result = action.solve(raw, auto)
    if (auto) times[kind].push((performance.now() - t) * 1000)
    assert.deepEqual(raw, expected)
    if (!auto) assert.deepEqual(result.branch, raw)
    assert.equal(result.branch.id, start.id)
    if (kind === 'move') assert.ok(result.shift <= limit + 1e-6)
  }
  assert.deepEqual(p, snapshot)
  const stems = p.stems.filter((b) => b.id !== start.id)
  check(structuredClone({ ...p, stems: [...stems, result.branch] }))
  return result
}

function replay(
  engine,
  p,
  peers,
  start,
  kind,
  {
    path = [start],
    other = p,
    otherPeers = peers,
    label,
    mode = kind,
    limit = 1.85,
  } = {},
) {
  const raw = attempt(engine, p, start, kind, path, false, mode, limit)
  const assist = attempt(engine, other, start, kind, path, true, mode, limit)
  const a = reference(p, raw.branch)
  const b = assist.shift ? reference(other, assist.branch) : a
  const before = crossings(a, peers)
  const after =
    a === b && peers === otherPeers ? before : crossings(b, otherPeers)
  const maxHeadCm = Math.max(...a.heads.map((v, i) => v.distanceTo(b.heads[i])))
  const maxVertexCm = vertexShift(a, b)
  if (kind === 'move') assert.ok(maxVertexCm <= limit + 1e-6)
  rows.push({
    mode,
    scene: p.scene,
    label,
    kind,
    target: raw.branch,
    assisted: assist.branch,
    before,
    after,
    warned: raw.warning?.id,
    residual: assist.warning?.id,
    maxHeadCm: round(maxHeadCm),
    maxVertexCm: round(maxVertexCm),
    shiftCm: round(assist.shift),
  })
  return [a, b]
}

function copy(p, b) {
  return {
    ...structuredClone(b),
    id: p.stems.length + 1,
    tilt: b.tilt || 14,
    az: tenths(b.az > 154 ? b.az - 26 : b.az + 26),
  }
}

function bouquet(n) {
  const p = initial(false, n)
  const engine = session()
  const peers = p.stems.map((b) => reference(p, b))
  const camera = new PerspectiveCamera()
  const rect = { width: 700, height: 900 }
  const [lift, zoom] = { 1: [-6, 0.98], 4: [-1, 0.92], 5: [1, 0.95] }[n]
  align(
    camera,
    layout(n),
    { ...p.camera, lift, zoom },
    rect.width / rect.height,
    1 - 158 / rect.height,
  )

  // Independent poses, always reset to the original between interactions.
  for (const ref of peers) {
    const b = ref.b
    replay(engine, p, peers, copy(p, b), 'copy')
    // Hold the first bloom and move by 42x14 CSS px, alternating directions.
    const mode = p.camera.pitch > 47 ? 'tilt' : 'move'
    const g = ref.mesh.geometry
    g.computeBoundingSphere()
    const distance = -g.boundingSphere.center
      .clone()
      .applyMatrix4(ref.mesh.matrixWorld)
      .applyMatrix4(camera.matrixWorldInverse).z
    const limit = Math.min(
      1.85,
      (28 * Math.max(1, distance)) /
        (rect.height * camera.projectionMatrix.elements[5]),
    )
    const grip = stemGesture({
      camera,
      rect,
      branch: b,
      pivot: pose(b, ref.mesh, p.hand, n),
      hit: ref.heads[0],
      scene: n,
      hand: p.hand,
      mode,
    })
    const dx = b.id % 2 === 0 ? 42 : -42
    const dy = b.id % 4 < 2 ? 14 : -14
    const path = Array.from({ length: 24 }, (_, i) => {
      const t = (i + 1) / 24
      return { ...b, ...grip(dx * t, dy * t) }
    })
    replay(engine, p, peers, b, 'move', { path, mode, limit })
  }
  for (const type of [0, 2])
    replay(engine, p, peers, nextStem(p, p.stems.length + 1, type), 'add')
  assert.deepEqual(p, initial(false, n))
}

function trio() {
  const p = initial(true)
  p.stems = starter(p)
  const engine = session()
  const peers = p.stems.filter((b) => cut(b.type)).map((b) => reference(p, b))
  const rose = p.stems[0]
  const twin = copy(p, rose)
  replay(engine, p, peers, twin, 'copy', { label: 'starter-26' })
  // A separate gentle drag from outside to just inside the measured rim.
  const start = { ...twin, az: rose.az + 72 }
  p.stems.push(start)
  const path = Array.from({ length: 16 }, (_, i) => ({
    ...start,
    az: start.az - (i + 1) * 0.5,
  }))
  replay(engine, p, peers, start, 'move', {
    path,
    mode: 'tilt',
    label: 'starter-64',
  })
}

function free() {
  // Let corrections accumulate independently, as in two real sessions. Both
  // use nextStem, so fail loudly if the requested inputs ever diverge.
  const p = initial(true),
    other = initial(true)
  const peers = [],
    otherPeers = []
  const engine = session()
  for (const type of [12, 21, 33, 38, 17, 35, 12, 40, 9, 47, 36, 12]) {
    const id = p.stems.length + 1
    const b = nextStem(p, id, type)
    assert.deepEqual(nextStem(other, id, type), b)
    const [a, c] = replay(engine, p, peers, b, 'add', {
      other,
      otherPeers,
      label: 'free',
    })
    p.stems.push(a.b)
    other.stems.push(c.b)
    peers.push(a)
    otherPeers.push(c)
  }
}

function summary(samples) {
  const sum = (f) => samples.reduce((s, r) => s + f(r), 0)
  const total = (key) => ({
    pairs: sum((r) => r[key].ids.length),
    lineCm: lines ? round(sum((r) => r[key].cm)) : undefined,
    withCrossing: samples.filter((r) => r[key].ids.length).length,
  })
  return {
    trials: samples.length,
    shifted: samples.filter((r) => r.shiftCm).length,
    maxHeadCm: Math.max(...samples.map((r) => r.maxHeadCm)),
    maxVertexCm: Math.max(...samples.map((r) => r.maxVertexCm)),
    before: total('before'),
    after: total('after'),
    fewerPairs: samples.filter((r) => r.before.ids.length > r.after.ids.length)
      .length,
    morePairs: samples.filter((r) => r.before.ids.length < r.after.ids.length)
      .length,
  }
}

for (const n of [1, 4, 5]) bouquet(n)
trio()
free()
const report = {}
for (const [kind, us] of Object.entries(times)) {
  us.sort((a, b) => a - b)
  for (const scene of [1, 4, 5, 0]) {
    const subset = rows.filter((r) => r.kind === kind && r.scene === scene)
    report[kind + '-' + scene] = summary(subset)
  }
  report[kind] = {
    ...summary(rows.filter((r) => r.kind === kind)),
    // Only solve(), excluding begin(), mesh measurements, lighting and UI.
    samples: us.length,
    p50us: Math.round(us[Math.floor(us.length * 0.5)]),
    p95us: Math.round(us[Math.floor(us.length * 0.95)]),
  }
}
if (process.argv.includes('--json'))
  console.log(JSON.stringify({ report, rows }, null, 2))
else
  for (const [k, v] of Object.entries(report)) console.log(k, JSON.stringify(v))
