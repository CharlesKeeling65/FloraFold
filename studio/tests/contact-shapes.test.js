import { newPlants } from '../src/plant-list.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { leafIds } from '../src/arrangements.js'
import { contactShape } from '../src/contact-shapes.js'
import { pose, sprig } from '../src/garden.js'
import { starter } from '../src/shelf.js'
import { branch, flowers, initial } from '../src/state.js'

function shape(type, overrides) {
  const b = { ...branch(1, type), ...overrides }
  return contactShape(b, sprig(b))
}

test('every studio stem has a bounded local proxy, independent of removable foliage', () => {
  for (const [type, [name]] of flowers.entries()) {
    const b = branch(1, type)
    const m = sprig(b)
    const local = contactShape(b, m)
    const { heads, stems } = local
    assert.ok(stems.length > 0 && stems.length <= 8, name)
    assert.equal(
      heads.length === 0,
      [
        5,
        58,
        64,
        65,
        67,
        68,
        69,
        75,
        77,
        78,
        ...newPlants
          .filter(
            (d) =>
              d.role === 'leaf' && ![103, 115, 117, 121, 123].includes(d.type),
          )
          .map((d) => d.type),
      ].includes(type),
      name,
    )
    assert.ok(heads.length <= 64, name)
    for (const { x, y, z, r } of heads)
      assert.ok(Number.isFinite(x + y + z + r) && r > 0, name)
    for (const { a, b, r } of stems)
      assert.ok(r > 0 && a.distanceTo(b) > 0 && a.y > 0 && b.y > 0, name)
    pose({ ...b, tilt: 35, az: -90 }, m, true, 0)
    assert.equal(contactShape(b, m), local)
    const removed = leafIds(type, 0)
    if (removed.length) assert.deepEqual(shape(type, { removed }), local, name)
  }
})

test('the original bouquet hydrangea excludes its stem, small sprays retain distinct florets', () => {
  for (const type of [16, 31, 32, 33, 34]) {
    const { heads } = shape(type)
    assert.ok(heads[0].r > 6)
    assert.ok(heads.every((h) => h.y > (type === 16 ? 12 : 30)))
  }
  assert.equal(shape(21).heads.length, 12)
  assert.ok(shape(48).heads.length >= 25)
  const willow = shape(40)
  assert.ok(willow.heads.length > 20 && willow.heads.every((h) => h.r <= 1))
  // Original file 1 stores the whole stalk in leaf slice 0.
  assert.deepEqual(shape(12, { removed: [0] }).stems, [])
})

test('procedural heads respect actual receptacles, trimming and custom sizes', () => {
  for (const [type, count] of [
    [3, 6],
    [4, 15],
  ]) {
    const normal = shape(type)
    const large = shape(type, {
      cut: 5,
      petals: { scale: 1.5, color: '#daa88c' },
    })
    assert.equal(normal.heads.length, count)
    for (let i = 0; i < count; i++) {
      assert.equal(normal.heads[i].r * 1.5, large.heads[i].r)
      assert.ok(Math.abs(normal.heads[i].y - 5 - large.heads[i].y) < 1e-6)
    }
    assert.ok(
      Math.abs(large.stems.at(-1).b.y - normal.stems.at(-1).b.y + 5) < 1e-5,
    )
  }
})

test('starter rose spheres separate the measured 64 and 66 degree cases', () => {
  const rose = starter(initial(true))[0]
  const m = sprig(rose)
  const local = contactShape(rose, m)
  const world = (turn) => {
    pose({ ...rose, az: rose.az + turn }, m, false, 0)
    return local.heads.map((h) => ({
      centre: m.localToWorld(new Vector3().copy(h)),
      r: h.r * m.scale.x,
    }))
  }
  const original = world(0)
  function contact(degrees) {
    const copy = world(degrees)
    return original.some((a) =>
      copy.some((b) => a.centre.distanceTo(b.centre) < 0.93 * (a.r + b.r)),
    )
  }
  assert.ok(contact(26))
  assert.ok(contact(64))
  assert.ok(!contact(66))
  assert.ok(!contact(90))
})
