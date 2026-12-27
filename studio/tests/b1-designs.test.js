import { test } from 'node:test'
import assert from 'node:assert/strict'
import { b1Design } from '../src/b1-designs.js'
import { canBloom } from '../src/custom.js'
import { shelfTypes } from '../src/shelf.js'
import { arrangeStem } from '../src/placement.js'
import { sprig } from '../src/garden.js'
import { localTarget, targetPosition } from '../src/autofocus.js'
import { petalField } from '../src/petal-guard.js'
import { openProject } from '../src/recipe.js'

test('B1 flowers are discoverable in each scene by role, name and catalogue ID', () => {
  for (let scene = 0; scene <= 7; scene++) {
    assert.deepEqual(shelfTypes(scene, 12, 'main', ''), [79])
    assert.deepEqual(shelfTypes(scene, 12, 'filler', ''), [80])
    assert.deepEqual(shelfTypes(scene, 12, 'leaf', ''), [])
    assert.deepEqual(shelfTypes(scene, 0, 'all', 'B79'), [79])
    assert.deepEqual(shelfTypes(scene, 0, 'all', '风铃草'), [80])
  }
  for (const type of [79, 80]) assert.ok(canBloom(type))
  assert.equal(b1Design('blank'), undefined)
})

for (const [prefix, types] of [
  ['sun', [79, 76, 77]],
  ['bell', [80, 7, 75]],
]) {
  test(prefix + ' vase and portrait are independent, editable projects', () => {
    for (const kind of ['trio', 'study']) {
      const key = prefix + '-' + kind
      const p = b1Design(key)
      assert.equal(p.vessel, 'slim')
      assert.deepEqual(
        p.stems.map((b) => b.type),
        kind === 'trio' ? types : [types[0]],
      )
      assert.deepEqual(openProject(JSON.parse(JSON.stringify(p))), p)
      p.stems[0].removed.push(2)
      assert.ok(!b1Design(key).stems[0].removed.includes(2))
    }
  })
  test(prefix + ' focus follows the flower head through stem trimming', () => {
    const p = b1Design(prefix + '-trio')
    const b = p.stems[0]
    const make = () => {
      const m = sprig(b, false, false)
      arrangeStem(b, m, p)
      return m
    }
    const flower = (m) =>
      m.localToWorld(m.geometry.userData.focusHeads[0].clone())
    const m = make()
    const target = localTarget(b, m, flower(m))
    if (b.type === 79) {
      const f = petalField(b, m.geometry)
      const v = m.geometry.userData.focusHeads[0]
        .clone()
        .applyMatrix4(f.toGrid)
        .floor()
      assert.ok(
        f.cells[v.x + f.nx * (v.y + v.z * f.ny)],
        'flower disc must participate in collision checks',
      )
    }
    b.cut = 3.5
    const n = make()
    assert.ok(targetPosition(target, n, b).distanceTo(flower(n)) < 1e-5)
  })
}
