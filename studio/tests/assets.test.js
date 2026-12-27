import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import assets from '../src/assets.js'
import { initial } from '../src/state.js'
import { preset } from '../src/collection.js'
import { starter } from '../src/shelf.js'
import { holderFor, shapeWrap } from '../src/containers.js'
import { splitPack } from '../../tools/flower-parts.mjs'
import { missing } from '../src/load-parts.js'

test('all original slots are retained, independently ordered and complete', () => {
  const { parts, catalog } = splitPack(assets)
  assert.ok(Buffer.byteLength(catalog) < 3300000)
  const context = {}
  runInNewContext(catalog, context)
  for (const [key, code] of Object.entries(parts).reverse()) {
    assert.equal(
      code,
      readFileSync(new URL('../../docs/stems/' + key, import.meta.url), 'utf8'),
    )
    runInNewContext(code, context)
  }
  assert.deepEqual(JSON.parse(JSON.stringify(context.FloraFoldPack)), assets)
  for (let i = 0; i < 9; i++)
    assert.match(assets['branch-thumbs'][i], /^data:image\/png;base64,/)
})
test('free arrangements request only missing branches, authored scenes request full lighting references', () => {
  const p = initial(true)
  p.stems = starter(p)
  const hidden = assets.scenes[4].chunks[1]
  const bytes = hidden.bytes
  try {
    delete hidden.bytes
    assert.deepEqual(missing(p), [])
    const ref = initial(false, 4)
    const bloom = ref.stems.shift()
    assert.deepEqual(missing(ref), ['4-1.js'])
    p.stems.push(bloom, bloom)
    assert.deepEqual(missing(p), ['4-1.js'])
  } finally {
    hidden.bytes = bytes
  }
  for (const n of [2, 3, 6, 7]) assert.deepEqual(missing(preset(n)), [])
})
test('successive sleeve previews have exactly the resting paper positions and crease normals', () => {
  const p = preset(3)
  const reused = holderFor(p)
  const extract = (group) => {
    const a = []
    group.traverse((m) => {
      if (m.isMesh)
        for (const key of ['position', 'normal'])
          a.push(m.geometry.attributes[key].array)
    })
    return a
  }
  for (const spread of [0.74, 1.72, 0.85, 1, 1.31]) {
    p.spread = spread
    shapeWrap(reused, p)
    assert.deepEqual(extract(reused), extract(holderFor(p)))
  }
})

test('catalogue alone keeps preview metadata, fetches detailed flowers once and retries safely', () => {
  const plant = assets.rose,
    old = plant.parts
  try {
    delete plant.parts
    assert.equal(plant.spine.length, 25)
    assert.ok(plant.heads.length)
    assert.deepEqual(missing({ stems: [{ type: 7 }, { type: 7 }] }), ['0-7.js'])
    assert.deepEqual(missing(initial(true)), [])
  } finally {
    plant.parts = old
  }
})
