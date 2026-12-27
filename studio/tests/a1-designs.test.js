import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Plane, Vector3 } from 'three'
import { a1Design } from '../src/a1-designs.js'
import { shelfTypes } from '../src/shelf.js'
import { clipIvyRoot, meshIvy } from '../src/ivy.js'
import { arrangeStem } from '../src/placement.js'
import { openProject } from '../src/recipe.js'

test('A1 follows the source and role filters in every studio', () => {
  for (const scene of [0, 1, 2, 3, 4, 5, 6, 7]) {
    assert.deepEqual(shelfTypes(scene, 10, 'leaf', '常春藤'), [75])
    assert.deepEqual(shelfTypes(scene, 10, 'filler', '满天星'), [76])
    assert.deepEqual(shelfTypes(scene, 10, 'main', ''), [])
  }
  assert.equal(a1Design('blank'), undefined)
})

test('A1 comparison preserves the camera, container and every rose in the original', () => {
  for (const [key, slug, type] of [
    ['ivy', 'ivy-basket', 75],
    ['star', 'star-bouquet', 76],
  ]) {
    const before = a1Design(key + '-before')
    const after = a1Design(slug)
    assert.ok(before.stems.every((b) => b.type === 7))
    assert.ok(after.stems.length > before.stems.length)
    const other = after.stems.slice(before.stems.length)
    assert.ok(other.every((b) => b.type === type))
    assert.deepEqual(
      {
        ...after,
        title: before.title,
        stems: after.stems.slice(0, before.stems.length),
      },
      before,
    )
    for (const p of [before, after, a1Design(key + '-study')]) {
      assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
    }
    other[0].removed.push(9)
    assert.notDeepEqual(a1Design(slug), after)
  }
})

test('the ivy clipping plane keeps the arch and trailing leaves attached across cuts and rotations', () => {
  const p = a1Design('ivy-basket')
  const point = new Vector3()
  for (const cut of [0, 3, 8]) {
    const mesh = meshIvy({ cut })
    const pos = mesh.geometry.attributes.position
    for (const vessel of ['large', 'mini', 'vase']) {
      for (const spin of [-170, 0, 105]) {
        const b = { ...p.stems.at(-1), depth: 24, cut, tilt: 51, spin }
        arrangeStem(b, mesh, { ...p, vessel, hand: vessel === 'mini' })
        mesh.updateMatrix()
        const plane = clipIvyRoot(b, mesh, new Plane())
        assert.ok(plane.distanceToPoint(mesh.position) < 0)
        for (let i = 13 * 7; i < pos.count; i++)
          assert.ok(
            plane.distanceToPoint(
              point.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrix),
            ) > 0,
          )
      }
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
