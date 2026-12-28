import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { leafIds } from '../src/arrangements.js'
import { canBloom, changeForm, groups } from '../src/custom.js'
import { newPlants, packs } from '../src/plant-list.js'
import { frames } from '../src/plant-frames.js'
import { winterDesign } from '../src/winter-designs.js'
import { catalogue, openProject } from '../src/recipe.js'
import { shelfTypes } from '../src/shelf.js'
import { grow } from '../src/varieties.js'

// The compact register deliberately uses Chinese punctuation within fields.
// Any future fields with embedded separators must be read with a CSV parser.
const table = readFileSync(
  new URL('../../planning/plant-library.csv', import.meta.url),
  'utf8',
)
  .trimEnd()
  .split(/\r?\n/)
  .slice(1)
  .map((line) => line.split(','))

test('Botanical register and stable codes agree with filters, aliases and saved works', () => {
  assert.equal(table.length, 144)
  assert.equal(newPlants.length, table.length)
  assert.equal(frames.length, table.length)
  assert.equal(new Set(newPlants.map((x) => x.slug)).size, newPlants.length)
  for (const [key, source, , forms] of packs) {
    const ids = forms.map((row) => row[0])
    for (let scene = 0; scene <= 7; scene++)
      assert.deepEqual(shelfTypes(scene, source, 'all', ''), ids, key)
  }
  for (const [i, d] of newPlants.entries()) {
    const [
      code,
      batch,
      name,
      alias,
      family,
      form,
      role,
      height,
      leaves,
      ,
      ,
      ,
      tip,
    ] = table[i]
    assert.equal(d.type, i + 85)
    assert.equal(table[i].length, 13, code)
    assert.deepEqual(
      [
        d.code,
        d.batch.toUpperCase(),
        d.name,
        d.alias ?? '',
        d.family,
        d.form,
        d.height,
        d.leaves,
      ],
      [code, batch, name, alias, family, form, +height, +leaves],
    )
    assert.equal(catalogue[d.type].asset, code)
    assert.deepEqual(catalogue[d.type].roles, [role])
    assert(tip.length >= 12, code)
    assert.deepEqual(shelfTypes(0, 0, d.role, code), [d.type])
    if (alias) assert(shelfTypes(0, 0, d.role, alias).includes(d.type))
    assert.deepEqual(
      leafIds(d.type, 0),
      Array.from({ length: d.leaves }, (_, j) => j),
    )
    assert.equal(canBloom(d.type), false)
    const study = winterDesign('study-' + d.type)
    assert.deepEqual(
      study.stems.map((s) => s.type),
      [d.type],
    )
    assert.equal(study.camera.lens, 85)
    assert.deepEqual(openProject(JSON.parse(JSON.stringify(study))), study)
  }
  for (const invalid of [
    'study-84',
    'study-229',
    'study-85!',
    'constructor',
    'toString',
    'blank',
  ])
    assert.equal(winterDesign(invalid), undefined)
})

test('each new branch has its own finite indexed surface, removable groups and focus data', () => {
  const signatures = new Set()
  for (const [i, d] of newPlants.entries()) {
    const b = winterDesign('study-' + d.type).stems[0]
    const { geometry: g, material } = grow(b)
    try {
      const { position } = g.attributes
      const [vertices, faces, centres] = table[i].slice(9, 12).map(Number)
      assert.equal(position.count, vertices, d.code)
      assert.equal(g.index.count, faces * 3, d.code)
      assert(
        position.count <= 65535 && g.index.array instanceof Uint16Array,
        d.code,
      )
      assert(
        g.index.array.every((x) => x < vertices),
        d.code,
      )
      for (const attr of Object.values(g.attributes)) {
        assert.equal(attr.count, vertices, d.code)
        assert(attr.array.every(Number.isFinite), d.code)
      }
      signatures.add(createHash('sha256').update(position.array).digest('hex'))
      const { focusHeads, focusRadii } = g.userData
      assert.equal(focusHeads.length, centres, d.code)
      assert.equal(focusRadii.length, centres, d.code)
      assert(
        focusHeads.every((v) => v.toArray().every(Number.isFinite)),
        d.code,
      )
      assert(
        focusRadii.every((r) => r > 0 && Number.isFinite(r)),
        d.code,
      )
      if (d.leaves) {
        const cut = grow({ ...b, removed: leafIds(d.type, 0) })
        assert(cut.geometry.attributes.position.count < vertices, d.code)
        assert(cut.geometry.index.count > 0, d.code)
        cut.geometry.dispose()
        cut.material.dispose()
      }
    } finally {
      g.dispose()
      material.dispose()
    }
  }
  assert.equal(signatures.size, newPlants.length, 'duplicate vertex positions')
})

test('winter and lotus vases preserve their recipes and do not share edits with saved presets', () => {
  for (const [key, ids] of [
    ['cotton-vase', [85, 58, 77, 76, 103]],
    ['winter-vase', [95, 58, 86, 87, 85, 94]],
    ['lotus', [168, 167, 104]],
  ]) {
    const scene = winterDesign(key)
    const initial = structuredClone(scene)
    assert.deepEqual(
      scene.stems.map((s) => s.type),
      ids,
    )
    assert.equal(scene.hand, false)
    assert.equal(scene.vessel, 'slim')
    assert.deepEqual(openProject(JSON.parse(JSON.stringify(scene))), initial)
    scene.stems[0].spin += 3
    scene.stems.at(-1).removed.push(1)
    scene.camera.lens = 24
    assert.deepEqual(winterDesign(key), initial)
  }
})

test('grouped foliage swaps retain pose, cuts and only compatible pruning', () => {
  const leafTypes = groups(shelfTypes(0, 0, 'leaf', ''))
  for (const [key, types] of [
    ['朱蕉', [133, 227]],
    ['圆叶', [217, 218]],
    ['叶兰', [222, 223, 224]],
  ]) {
    assert.deepEqual(leafTypes.get(key), types)
    const p = winterDesign('study-' + types.at(-1))
    const b = p.stems[0]
    b.cut = 3.7
    b.tilt = 19.5
    b.az = 17
    b.spin = 64
    b.removed = leafIds(b.type, 0).filter((i) => i % 2 === 0)
    for (const type of [...types, ...types.toReversed()]) {
      const expected = {
        ...b,
        type,
        removed: b.removed.filter((id) => leafIds(type, 0).includes(id)),
      }
      changeForm(p, b, type)
      assert.deepEqual(b, expected)
      assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
    }
  }
})
