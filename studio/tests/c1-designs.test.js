import { test } from 'node:test'
import assert from 'node:assert/strict'
import { c1Design } from '../src/c1-designs.js'
import { canBloom } from '../src/custom.js'
import { leafIds } from '../src/arrangements.js'
import { shelfTypes } from '../src/shelf.js'
import { arrangeStem } from '../src/placement.js'
import { sprig } from '../src/garden.js'
import { localTarget, targetPosition } from '../src/autofocus.js'
import { catalogue, openProject } from '../src/recipe.js'

test('C1 is available from a blank vase and each original arrangement', () => {
  for (let scene = 0; scene <= 7; scene++) {
    const by = (role, query = '') => shelfTypes(scene, 14, role, query)
    assert.deepEqual(by('all'), [83, 84])
    assert.deepEqual(by('main'), [83, 84])
    assert.deepEqual(by('filler'), [])
    assert.deepEqual(by('leaf'), [])
    assert.deepEqual(by('main', '海芋'), [83])
    assert.deepEqual(by('main', '鹤望兰'), [84])
    assert.deepEqual(by('main', 'B84'), [84])
  }
  for (const type of [83, 84]) {
    assert.deepEqual(catalogue[type].roles, ['主花'])
    assert.deepEqual(leafIds(type, 0), [])
    assert.equal(canBloom(type), false)
  }
  assert.equal(c1Design('blank'), undefined)
  assert.equal(c1Design('constructor'), undefined)
})
for (const [key, types] of [
  ['calla', [83, 83, 78, 83]],
  ['bird', [84, 78, 64, 71]],
]) {
  test(
    key + ' keeps its study and four-stem vase independent of saved edits',
    () => {
      for (const kind of ['vase', 'study']) {
        const slug = key + '-' + kind
        const p = c1Design(slug)
        const original = structuredClone(p)
        assert.deepEqual(
          p.stems.map((b) => b.type),
          kind === 'vase' ? types : [types[0]],
        )
        assert.equal(p.vessel, 'slim')
        assert.equal(p.hand, false)
        assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
        p.stems[0].cut = 1.5
        p.stems[0].spin -= 30
        p.camera.lift = 4
        assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
        assert.deepEqual(c1Design(slug), original)
      }
    },
  )
  test(
    key + ' retains the tracked point through tilt, rotation and trimming',
    (t) => {
      const p = c1Design(key + '-vase')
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
      assert.ok(targets.length)
      stem.spin += 28
      stem.tilt += 5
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
