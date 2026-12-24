// Offline replay with identical raw poses, auto placement on and brake off.
// Run node tools/drag-motion.mjs from a checkout containing a9c0f5f.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { Object3D, PerspectiveCamera, Vector2, Vector3 } from 'three'
import { cut, layout } from '../studio/src/arrangements.js'
import { align } from '../studio/src/capture.js'
import { pose, sprig } from '../studio/src/garden.js'
import { stemGesture } from '../studio/src/gesture.js'
import { arrangeStem, createPlacement } from '../studio/src/placement.js'
import { initial } from '../studio/src/state.js'

const root = new URL('../', import.meta.url)
const out = new URL('dist/placement/', root)
await mkdir(out, { recursive: true })
const revision = 'a9c0f5ff082d003c4bedb922d8c62ac3f8398761'
const old = new URL('placement-' + revision + '.mjs', out)
const source = execFileSync(
  'git',
  ['show', revision + ':studio/src/placement.js'],
  {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
  },
)
// Keep both solvers on the same assets, transforms and contact geometry.
await writeFile(old, source.replaceAll("from './", "from '../../studio/src/"))
const baseline = await import(old)
const rows = []
const steps = 24

function gesture(p, b, mesh, camera, rect) {
  // Match placement-study.mjs down to the screen-space displacement budget.
  const mode = p.camera.pitch > 47 ? 'tilt' : 'move'
  const pivot = pose(b, mesh, p.hand, p.scene)
  mesh.updateMatrixWorld()
  const hit = mesh.localToWorld(new Vector3(...cut(b.type).heads[0]))
  const g = mesh.geometry
  g.computeBoundingSphere()
  const distance = -g.boundingSphere.center
    .clone()
    .applyMatrix4(mesh.matrixWorld)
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
    pivot,
    hit,
    scene: p.scene,
    hand: p.hand,
    mode,
  })
  const dx = b.id % 2 === 0 ? 42 : -42
  const dy = b.id % 4 < 2 ? 14 : -14
  const path = Array.from({ length: steps * 2 }, (_, i) => {
    const t = (steps - Math.abs(i + 1 - steps)) / steps
    return Object.freeze({ ...b, ...grip(dx * t, dy * t) })
  })
  assert.deepEqual(path.at(-1), b)
  return { mode, limit, path, dx, dy }
}

// For any rigid stem, the maximum over the eight bounding-box corners is
// a conservative upper bound for all its points, including leaves and tips.
function sampler(p, mesh, camera, rect, head) {
  const obj = new Object3D()
  obj.geometry = mesh.geometry
  obj.geometry.computeBoundingBox()
  const { min, max } = obj.geometry.boundingBox
  const corners = Array.from(
    { length: 8 },
    (_, i) =>
      new Vector3(
        i & 1 ? min.x : max.x,
        i & 2 ? min.y : max.y,
        i & 4 ? min.z : max.z,
      ),
  )
  return (b) => {
    arrangeStem(b, obj, p)
    obj.updateMatrix()
    const ndc = new Vector3(...head).applyMatrix4(obj.matrix).project(camera)
    return {
      box: corners.map((v) =>
        v.clone().applyMatrix4(obj.matrix).multiplyScalar(10),
      ),
      grip: new Vector2((ndc.x * rect.width) / 2, (-ndc.y * rect.height) / 2),
    }
  }
}
const difference = (a, b) => a.map((v, i) => v.clone().sub(b[i]))
const largest = (a) => Math.max(...a.map((v) => v.length()))

function replay(engine, p, b, sample, { mode, limit, path }) {
  const action = engine.begin(p, b, mode, limit)
  const start = sample(b)
  const offsets = [difference(start.box, start.box)]
  const grips = [new Vector2()]
  let previousStep
  return path.map((raw, i) => {
    const t = performance.now()
    const result = action.solve(raw, true, false)
    const ms = performance.now() - t
    assert.equal(result.branch.id, b.id)
    assert.ok(!result.limited)
    const actual = sample(result.branch)
    const requested = sample(raw)
    const offset = difference(actual.box, requested.box)
    // Project the actual held bloom, not the branch bounds. Subtract the
    // raw pose to remove the camera and gesture solver's own constraints.
    const grip = actual.grip.sub(requested.grip)
    const gripJumpPx = grip.distanceTo(grips[i])
    grips.push(grip)
    const step = difference(offset, offsets[i])
    const second = i ? largest(difference(step, previousStep)) : undefined
    previousStep = step
    offsets.push(offset)
    const frame = i + 1
    const shift = largest(offset)
    assert.ok(shift <= 10 * limit + 1e-5)
    const retrace =
      frame > steps
        ? largest(difference(offset, offsets[2 * steps - frame]))
        : undefined
    const gripRetracePx =
      frame > steps ? grip.distanceTo(grips[2 * steps - frame]) : undefined
    const drift =
      frame === 2 * steps
        ? largest(difference(actual.box, start.box))
        : undefined
    return {
      pose: result.branch,
      frame,
      shift,
      jump: largest(step),
      second,
      retrace,
      drift,
      gripPx: grip.length(),
      gripJumpPx,
      gripRetracePx,
      ms,
    }
  })
}

for (const n of [1, 4, 5]) {
  const p = initial(false, n)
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
  const meshes = new Map(p.stems.map((b) => [b.id, sprig(b)]))
  const meshFor = (b) => meshes.get(b.id)
  const engines = [
    ['before', baseline.createPlacement(meshFor)],
    ['after', createPlacement(meshFor)],
  ]
  for (const b of p.stems) {
    const { name, heads } = cut(b.type)
    const motion = gesture(p, b, meshFor(b), camera, rect)
    const sample = sampler(p, meshFor(b), camera, rect, heads[0])
    const { mode, dx, dy, limit } = motion
    const row = {
      scene: n,
      id: b.id,
      name,
      heads: heads.length,
      mode,
      dx,
      dy,
      limitMm: 10 * limit,
    }
    // Warm each path first. Alternate the measurement order across stems.
    engines.reverse()
    for (const [, engine] of engines) replay(engine, p, b, sample, motion)
    for (const [key, engine] of engines)
      row[key] = replay(engine, p, b, sample, motion)
    // Separate from the timed normal passes. A deliberate brake can lag
    // beyond the regular compensation bound and is never scored as a jump.
    const guarded = engines
      .find(([key]) => key === 'after')[1]
      .begin(p, b, mode, limit)
    row.guard = motion.path.map((raw) => {
      const { branch, limited } = guarded.solve(raw, true, true)
      return { pose: branch, limited }
    })
    rows.push(row)
  }
  assert.deepEqual(p, initial(false, n))
}
assert.equal(rows.length, 44)

const round = (v) => +v.toFixed(5)
function stats(frames, key) {
  const sorted = frames
    .map((f) => f[key])
    .filter((v) => v !== undefined)
    .sort((a, b) => a - b)
  assert.ok(sorted.length && sorted.every(Number.isFinite))
  const q = (p) => round(sorted[Math.ceil(sorted.length * p) - 1])
  return {
    n: sorted.length,
    median: q(0.5),
    p95: q(0.95),
    p99: q(0.99),
    max: q(1),
  }
}
const summary = {}
for (const [label, group] of Object.entries({
  all: rows,
  hydrangeas: rows.filter((r) => r.name.includes('绣球')),
  multiple: rows.filter((r) => r.heads > 1),
  ...Object.fromEntries(
    [1, 4, 5].map((n) => ['scene' + n, rows.filter((r) => r.scene === n)]),
  ),
})) {
  for (const version of ['before', 'after']) {
    const frames = group.flatMap((r) => r[version])
    const metrics = Object.fromEntries(
      [
        'jump',
        'second',
        'shift',
        'retrace',
        'drift',
        'gripPx',
        'gripJumpPx',
        'gripRetracePx',
        'ms',
      ].map((key) => [key, stats(frames, key)]),
    )
    summary[label + '_' + version] = {
      stems: group.length,
      jumpsAbove2mm: frames.filter((f) => f.jump > 2).length,
      ...metrics,
    }
  }
}
const report = {
  revision,
  node: process.version,
  stepsEachWay: steps,
  auto: true,
  guard: false,
  units:
    'mm, projected grip corrections in CSS pixels at 700x900, solve time in ms. Nearest-rank percentiles.',
  metric:
    'Maximum norm over 8 transformed box corners. Shift is correction relative to raw. Jump and second are first and second vector differences. Retrace compares paired frames. Drift compares the final pose to the original.',
  summary,
  rows,
}
await writeFile(
  new URL('drag-motion.json', out),
  JSON.stringify(report, (_, v) => (typeof v === 'number' ? round(v) : v), 2) +
    '\n',
)
console.table(
  Object.entries(summary).map(([group, m]) => ({
    group,
    frames: m.jump.n,
    jump95: m.jump.p95,
    jump99: m.jump.p99,
    peak: m.jump.max,
    above2: m.jumpsAbove2mm,
    second95: m.second.p95,
    gripJump95: m.gripJumpPx.p95,
    gripRetrace95: m.gripRetracePx.p95,
    driftMax: m.drift.max,
    ms95: m.ms.p95,
  })),
)
console.log('Detailed replay in dist/placement/drag-motion.json')
