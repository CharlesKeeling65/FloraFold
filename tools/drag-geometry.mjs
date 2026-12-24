// Compare actual downloadable documents, independent of the editor's probes.
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { check } from '../studio/src/state.js'
import { measure, traceCrossings } from './collision-study.mjs'

const file = (name) =>
  JSON.parse(readFileSync('dist/drag/' + name + '.json', 'utf8'))
const old = file('old'),
  latest = file('new')
for (const log of [old, latest, file('guard')]) {
  assert(log.complete)
  assert.deepEqual(log.errors, [])
  assert.deepEqual(log.viewport, old.viewport)
}
const result = latest.runs.map(({ scene, id, name, from, to }, i) => {
  const previous = old.runs[i]
  for (const [k, v] of Object.entries({ scene, id, name, from, to }))
    assert.deepEqual(previous[k], v)
  const saved = (tag) => check(file(scene + '-' + tag + '.flower'))
  const p = saved('old-before')
  assert.deepEqual(p, saved('new-before'))
  assert.deepEqual(p, saved('guard-before'))
  const peers = p.stems
    .filter((b) => b.id !== id)
    .map((b) => measure(p, b, undefined, true))
  const ref = (project) => {
    const b = project.stems.find((b) => b.id === id)
    assert.deepEqual(
      { ...project, stems: project.stems.filter((s) => s.id !== id) },
      { ...p, stems: p.stems.filter((s) => s.id !== id) },
    )
    const a = measure(project, b, undefined, true)
    const ids = []
    let cm = 0
    for (const n of peers) {
      const seg = traceCrossings(a, n)
      if (seg.length) ids.push(n.b.id)
      for (const [u, v] of seg) cm += u.distanceTo(v)
    }
    return { info: { ids, lineCm: +cm.toFixed(3) }, mesh: a.mesh }
  }
  const initial = ref(p).info,
    first = ref(saved('old')),
    second = ref(saved('new'))
  let d = 0
  const { position } = first.mesh.geometry.attributes
  const x = new Vector3(),
    y = new Vector3()
  for (let j = 0; j < position.count; j++) {
    x.fromBufferAttribute(position, j).applyMatrix4(first.mesh.matrixWorld)
    y.fromBufferAttribute(position, j).applyMatrix4(second.mesh.matrixWorld)
    d = Math.max(d, x.distanceToSquared(y))
  }
  const row = {
    scene,
    id,
    name,
    initial,
    old: first.info,
    new: second.info,
    guard: ref(saved('guard')).info,
    maxVertexMm: +(10 * Math.sqrt(d)).toFixed(3),
  }
  console.log(JSON.stringify(row))
  return row
})
writeFileSync('dist/drag/geometry.json', JSON.stringify(result, null, 2))
