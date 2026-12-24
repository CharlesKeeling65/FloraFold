// Independent final-mesh audit of saved browser trials, after placement-check.cjs.
// Intersections here include hidden and gentle petal contacts. They do not
// measure penetration depth, stem warnings, leaf crossings or visual quality.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { BufferAttribute, Matrix4, Vector3 } from 'three'
import { collar, cut } from '../studio/src/arrangements.js'
import { sprig, pose } from '../studio/src/garden.js'
import { specimen } from '../studio/src/models.js'
import { branch, check } from '../studio/src/state.js'
import { measure, traceCrossings } from './collision-study.mjs'

const folder = 'dist/placement/'
const read = (file) => JSON.parse(readFileSync(folder + file, 'utf8'))
const saved = (name) => check(read(name + '.flower.json'))
const report = read('report.json')
assert.equal(report.complete, true, 'Run node tools/placement-check.cjs first')
const round = (n) => +n.toFixed(3)

function ref(p, b) {
  if (b.type === 5) return null // leaf only
  const m = sprig(b)
  if (cut(b.type)) return measure(p, b, m, true)
  // Standalone specimens store petals in non-leaf parts before the final
  // stem. Bake the same world transform as the viewport, then use an
  // identity reference pose with this replacement face mask.
  assert.ok(b.type === 7 || b.type === 8)
  assert.deepEqual(b.removed, [])
  pose(b, m, p.hand, p.scene)
  if (p.hand && p.scene) m.position.y += collar(p.scene)
  m.updateMatrixWorld()
  const g = m.geometry.clone().applyMatrix4(m.matrixWorld)
  const kind = new Uint8Array(g.attributes.position.count)
  let i = 0
  const parts = specimen(b.type).parts
  for (const part of parts.slice(0, -1)) {
    const n = part.position.length / 8 // six packed bytes per vertex
    if (part.leaf < 0) kind.fill(1, i, i + n)
    i += n
  }
  assert.equal(i + parts.at(-1).position.length / 8, kind.length)
  g.setAttribute('surfaceKind', new BufferAttribute(kind, 1))
  m.geometry = g
  const out = measure({ hand: true, scene: 1 }, branch(b.id, 12, 0, 0), m, true)
  assert.ok(m.matrixWorld.equals(new Matrix4()))
  return out
}
function contacts(active, peers) {
  const pairs = []
  let length = 0
  for (const a of active)
    for (const b of peers) {
      if (a.b.id === b.b.id || (active === peers && a.b.id > b.b.id)) continue
      const segments = traceCrossings(a, b)
      if (segments.length) pairs.push([a.b.id, b.b.id])
      for (const [u, v] of segments) length += u.distanceTo(v)
    }
  return { pairs, lineCm: round(length) }
}
function maxShift(a, b) {
  const u = new Vector3(),
    v = new Vector3()
  const p = a.geometry.attributes.position,
    q = b.geometry.attributes.position
  assert.equal(p.count, q.count)
  let max = 0
  for (let i = 0; i < p.count; i++) {
    u.fromBufferAttribute(p, i).applyMatrix4(a.matrixWorld)
    v.fromBufferAttribute(q, i).applyMatrix4(b.matrixWorld)
    max = Math.max(max, u.distanceToSquared(v))
  }
  return Math.sqrt(max)
}

const rows = []
for (const { scene, metrics, drop } of report.runs.filter(
  (r) => r.mode === 'warn',
)) {
  const p = saved(scene + '-warn-before')
  assert.deepEqual(saved(scene + '-auto-before'), p)
  const peers = p.stems.map((b) => ref(p, b)).filter(Boolean)
  const steps = metrics ? ['drag', 'copy', 'add'] : ['copy']
  if (drop) steps.push('drop')
  for (const step of steps) {
    const [warn, auto] = ['warn', 'auto'].map((mode) => {
      const q = saved([scene, mode, step].join('-'))
      assert.deepEqual(q.camera, p.camera)
      const b =
        step === 'drag'
          ? q.stems.find((s) => s.id === metrics.id)
          : q.stems.at(-1)
      return ref(q, b)
    })
    const shift = maxShift(warn.mesh, auto.mesh)
    if (step === 'drag' || step === 'drop')
      assert.ok(
        shift <= (step === 'drop' ? 0.5 : 1.85) + 1e-5,
        'movement budget',
      )
    rows.push({
      scene,
      step,
      maxVertexMm: round(10 * shift),
      warn: contacts([warn], peers),
      auto: contacts([auto], peers),
    })
  }
}
function free(mode) {
  const p = saved('free-' + mode + '-8')
  const refs = p.stems.map((b) => ref(p, b)).filter(Boolean)
  return contacts(refs, refs)
}
rows.push({ scene: 'free', step: '8', warn: free('warn'), auto: free('auto') })
writeFileSync(folder + 'contact-review.json', JSON.stringify(rows, null, 2))
console.table(
  rows.map(({ scene, step, maxVertexMm, warn, auto }) => ({
    scene,
    step,
    maxVertexMm,
    warnPairs: warn.pairs.length,
    autoPairs: auto.pairs.length,
    warnCm: warn.lineCm,
    autoCm: auto.lineCm,
  })),
)
