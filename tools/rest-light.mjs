// Reproject the two-sided shadow field of the three fitted arrangements.
// Run "node tools/rest-light.mjs" after editing studio/src/rest-poses.js.
// Keep only a luminance residual, preserving the source pigments and detail.
import { deflateSync } from 'node:zlib'
import { readFileSync, writeFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { fitOriginal } from '../studio/src/rest-pose.js'
import { splitPack } from './flower-parts.mjs'
import { layout } from '../studio/src/arrangements.js'
import { portraitMesh } from '../studio/src/portrait.js'
import { prepare } from '../studio/src/lighting.js'
import { makeTransport } from '../studio/src/transport.js'

const patches = {}
for (const num of [1, 4, 5]) {
  const doc = layout(num)
  const { world, ev, lights } = doc
  const meshes = doc.chunks.map((_, i) => portraitMesh(doc, i, [], i !== 0))
  const g = meshes[0].geometry
  const weight = new Float32Array(g.attributes.position.count)
  fitOriginal(g, doc, 0, null, weight)
  const sources = meshes.map((m, i) => prepare(m, doc, i, undefined, 1, false))
  const { baked } = sources[0]
  sources[0].solo = undefined
  const illumination = makeTransport()({
    rig: { num, world, ev, lights },
    sources,
    reference: [],
    objects: sources.map(({ key }) => ({ key })),
  })
  const delta = new Int8Array(baked.length / 3)
  const sample = (a, i) => (a[i] + a[i + 1] + a[i + 2]) / 3
  for (let j = 0; j < delta.length; j++) {
    const i = 3 * j,
      vertex = j >> 1
    const paper = g.attributes.surfaceKind.getX(vertex) === 3
    const w = paper ? weight[vertex] : num === 4 ? 0 : 1
    if (!w) continue
    const raw = sample(baked, i)
    const lit = sample(illumination[0], i)
    // The isolated plate also includes the old paper folds. Exposed knots
    // use the new surface normals and occlusion, without that plate.
    const diff = (lit - raw) * w * (paper ? 0.75 : 0.92)
    delta[j] = Math.round(diff / 2)
  }
  patches[num] = deflateSync(delta, { level: 9 }).toString('base64')
  console.log(num, patches[num].length)
}
// Reload the unannotated catalogue, without runtime labels/derived cameras.
// The residual travels only with the corresponding wrapping paper.
const context = {}
runInNewContext(readFileSync('docs/flowers.js', 'utf8'), context)
const pack = context.FloraFoldPack
for (const part of Object.keys(pack.parts))
  runInNewContext(readFileSync('docs/stems/' + part, 'utf8'), context)
for (const [num, fit] of Object.entries(patches))
  pack.sheets[num].single.fit = fit
const { catalog, parts } = splitPack(pack)
writeFileSync('docs/flowers.js', catalog)
for (const name of ['4-0.js', '5-0.js'])
  writeFileSync('docs/stems/' + name, parts[name])
