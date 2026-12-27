import { test } from 'node:test'
import assert from 'node:assert/strict'
import { a2Design } from '../src/a2-designs.js'
import { preset } from '../src/collection.js'
import { changeForm, groups, canBloom } from '../src/custom.js'
import { shelfTypes, starter } from '../src/shelf.js'
import { arrangeStem } from '../src/placement.js'
import { sprig } from '../src/garden.js'
import { initial } from '../src/state.js'
import { openProject } from '../src/recipe.js'

test('A2 keeps both eucalyptus forms in the same group, visible by name, code or batch', () => {
  for (let scene = 0; scene <= 7; scene++) {
    const leaves = (query = '', source = 0) =>
      shelfTypes(scene, source, 'leaf', query)
    assert.deepEqual(groups(leaves()).get('尤加利'), [5, 77])
    assert.deepEqual(leaves('', 11), [77, 78])
    assert.deepEqual(leaves('B05'), [5])
    assert.deepEqual(leaves('尖叶'), [77])
    assert.deepEqual(leaves('B78'), [78])
    assert.deepEqual(shelfTypes(scene, 11, 'main', ''), [])
  }
  for (const type of [5, 77, 78]) assert.equal(canBloom(type), false)
  assert.equal(a2Design('blank'), undefined)
})

test('A2 comparisons change only one form or add one supporting leaf', () => {
  const blue = preset(3),
    white = preset(7)
  const base = a2Design('round-blue')
  assert.equal(base.stems.pop().type, 5)
  assert.deepEqual(base, blue)
  assert.deepEqual(a2Design('round-trio').stems, starter(initial(true)))
  for (const key of ['blue', 'trio']) {
    const p = a2Design('round-' + key)
    changeForm(p, p.stems.at(-1), 77)
    assert.deepEqual(p, a2Design('lance-' + key))
    assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
    changeForm(p, p.stems.at(-1), 5)
    assert.deepEqual(p, a2Design('round-' + key))
  }
  assert.deepEqual(a2Design('white-before'), white)
  for (const key of ['white-monstera', 'anthurium-leaf']) {
    const p = a2Design(key)
    assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
    assert.equal(p.stems.pop().type, 78)
    assert.ok(p.stems.some((b) => b.type === 71))
    assert.deepEqual(p, a2Design(key.split('-')[0] + '-before'))
  }
})

test('pruning, cut, mounting and world placement survive round ↔ lance swaps', () => {
  for (const p of [
    a2Design('round-blue'),
    a2Design('round-trio'),
    initial(false, 4),
  ]) {
    if (p.scene)
      p.stems.push({ ...a2Design('round-trio').stems.at(-1), id: 99 })
    const b = p.stems.at(-1)
    Object.assign(b, {
      cut: 4.1,
      removed: [0, 2, 7, 10],
      spin: 55.5,
      tilt: 23.6,
      depth: 10.3,
    })
    function matrix() {
      const m = sprig(b, false, false)
      arrangeStem(b, m, p)
      m.updateMatrixWorld()
      m.material.dispose()
      m.geometry.dispose()
      return m.matrixWorld.elements
    }
    const reference = matrix()
    for (const type of [77, 5]) {
      changeForm(p, b, type)
      assert.deepEqual(matrix(), reference)
      assert.deepEqual(b.removed, [0, 2, 7, 10])
      assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
    }
    assert.throws(() => changeForm(p, b, 78), /不一致/)
  }
})
