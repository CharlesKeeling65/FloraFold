import { test } from 'node:test'
import assert from 'node:assert/strict'
import { atelierDesign, atelierKeys } from '../src/atelier-designs.js'
import { newPlants } from '../src/plant-list.js'
import { openProject } from '../src/recipe.js'
import { gallery } from '../src/gallery.js'
import { leafIds } from '../src/arrangements.js'
import { groups } from '../src/custom.js'
import { flowers } from '../src/state.js'

test('the botanical arrangements link every new form to a restorable project', () => {
  const sources = new Set(),
    titles = new Set(),
    types = new Set()
  assert.equal(atelierKeys.length, 20)
  assert.equal(flowers.length, 229)
  assert.equal(groups(flowers.map((_, i) => i)).size, 148)
  for (const key of atelierKeys) {
    assert.match(key, /^[a-z]+-vase$/)
    const p = atelierDesign(key)
    assert.equal(p.hand, false)
    assert.ok(['slim', 'vase'].includes(p.vessel))
    assert.ok(p.stems.length >= 4 && p.stems.length <= 7)
    for (const b of p.stems) {
      types.add(b.type)
      assert.ok(b.removed.every((i) => leafIds(b.type, 0).includes(i)))
    }
    const original = structuredClone(p)
    const q = openProject(JSON.parse(JSON.stringify(p)))
    assert.deepEqual(q, original)
    p.camera.yaw += 10
    p.stems[0].removed.push(0)
    p.stems.pop()
    assert.deepEqual(atelierDesign(key), original)
    const card = gallery.find((x) => x.key === key)
    if (card) {
      sources.add(key)
      assert.equal(card.stems, q.stems.length)
      assert.equal(card.title, q.title)
      assert.equal(card.tone, q.camera.bg)
    }
    titles.add(q.title)
  }
  assert.equal(titles.size, 20)
  assert.equal(sources.size, 20)
  assert.equal(gallery.length, 40)
  const last = newPlants.filter((d) => d.type >= 169)
  assert.equal(last.length, 60)
  for (const d of last) assert(types.has(d.type), d.code)
  for (const x of [
    'toString',
    '__proto__',
    'constructor',
    'blank',
    'cloth-vase?',
    '',
  ])
    assert.equal(atelierDesign(x), undefined)
})
