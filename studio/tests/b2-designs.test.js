import { test } from 'node:test'
import assert from 'node:assert/strict'
import { b2Design } from '../src/b2-designs.js'
import { canBloom, groups, changeForm } from '../src/custom.js'
import { shelfTypes } from '../src/shelf.js'
import { arrangeStem } from '../src/placement.js'
import { sprig } from '../src/garden.js'
import { localTarget, targetPosition } from '../src/autofocus.js'
import { catalogue, openProject } from '../src/recipe.js'

test('one B82 works as both a focal and a filler stem in every shelf and in the recipe', () => {
  for (let scene = 0; scene <= 7; scene++) {
    const by = (role, query = '') => shelfTypes(scene, 13, role, query)
    assert.deepEqual(by('all'), [81, 82])
    assert.deepEqual(by('main'), [81, 82])
    assert.deepEqual(by('filler'), [82])
    assert.deepEqual(by('leaf'), [])
    assert.deepEqual(by('main', '蜜桃粉'), [81])
    assert.deepEqual(by('filler', '洋桔梗'), [82])
    assert.deepEqual(by('filler', 'B82'), [82])
    const all = groups(shelfTypes(scene, 0, 'all', ''))
    assert.deepEqual(all.get('洋桔梗'), [82, 200, 201])
    assert.deepEqual(all.get('康乃馨'), [81, 203])
    assert.deepEqual(all.get('桔梗'), [202])
    assert.deepEqual(groups(by('all')).get('洋桔梗'), [82])
  }
  assert.deepEqual(catalogue[82].roles, ['主花', '配花'])
  assert.deepEqual(catalogue[81].roles, ['主花'])
  assert.equal(b2Design('blank'), undefined)
  assert.equal(b2Design('constructor'), undefined)
})
for (const [key, types, headCount] of [
  ['carnation', [81, 55, 69], 1],
  ['lisianthus', [82, 59, 67], 4],
]) {
  test(
    key +
      ' trio and study can be edited and reopened without modifying the originals',
    () => {
      assert.ok(canBloom(types[0]))
      for (const kind of ['trio', 'study']) {
        const slug = key + '-' + kind
        const p = b2Design(slug)
        const original = structuredClone(p)
        assert.deepEqual(
          p.stems.map((b) => b.type),
          kind === 'trio' ? types : [types[0]],
        )
        assert.equal(p.vessel, 'slim')
        assert.equal(p.hand, false)
        assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
        p.stems[0].removed.push(2)
        p.stems[0].bloom = 0.67
        p.camera.lift = 4
        assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
        assert.deepEqual(b2Design(slug), original)
      }
    },
  )
  test(
    key +
      ' every flower and bud stays attached to the tracking frame after cutting',
    (t) => {
      const p = b2Design(key + '-trio')
      const stem = p.stems[0]
      const place = () => {
        const m = sprig(stem, false, false)
        arrangeStem(stem, m, p)
        t.after(() => {
          m.geometry.dispose()
          m.material.dispose()
        })
        return m
      }
      const before = place()
      const points = (m) =>
        m.geometry.userData.focusHeads.map((h) => m.localToWorld(h.clone()))
      const targets = points(before).map((point) =>
        localTarget(stem, before, point),
      )
      assert.equal(targets.length, headCount)
      for (const cut of [1.5, 8]) {
        stem.cut = cut
        const after = place()
        const expected = points(after)
        targets.forEach((target, i) =>
          assert.ok(
            targetPosition(target, after, stem).distanceTo(expected[i]) < 1e-5,
          ),
        )
      }
    },
  )
}

test('switching the new forms preserves old stem edits and never reuses a stale focus target', () => {
  for (const [name, forms, trim, kept] of [
    ['lisianthus-trio', [200, 201, 82], [0, 4, 5], [0, 4]],
    ['carnation-trio', [203, 81], [1, 3], [1, 3]],
  ]) {
    const doc = b2Design(name),
      b = doc.stems[0]
    const original = structuredClone(b)
    b.removed = trim
    b.cut = 3.5
    b.bloom = 0.67
    for (const type of forms) {
      doc.camera.target = { id: b.id, type: b.type }
      changeForm(doc, b, type)
      assert.equal(doc.camera.target, null)
      assert.deepEqual(b, {
        ...original,
        type,
        cut: 3.5,
        bloom: 0.67,
        removed: kept,
      })
      assert.deepEqual(openProject(JSON.parse(JSON.stringify(doc))), doc)
      assert.equal(canBloom(type), type === original.type)
      assert.throws(() => changeForm(doc, b, 202), /花种不一致/)
    }
    assert.deepEqual(b2Design(name).stems[0], original)
  }
})
