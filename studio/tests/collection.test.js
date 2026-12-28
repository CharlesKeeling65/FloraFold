import test from 'node:test'
import assert from 'node:assert/strict'
import { leafIds } from '../src/arrangements.js'
import { preset, seasonal } from '../src/collection.js'
import { holderFor } from '../src/containers.js'
import { canBloom, changeForm, groups } from '../src/custom.js'
import { sprig } from '../src/garden.js'
import { arrangeStem, createPlacement } from '../src/placement.js'
import { shelfTypes } from '../src/shelf.js'
import { branch, check, flowers, history, initial } from '../src/state.js'
import { inspectLeaves } from '../src/trim-contact.js'

const roundTrip = (p) => check(JSON.parse(JSON.stringify(p)))
import { newPlants, packs } from '../src/plant-list.js'
const additions = Array.from(
  { length: 32 + newPlants.length },
  (_, i) => i + 53,
)

test('four florist presets are editable, reproducible and independent', () => {
  assert.deepEqual(
    seasonal.map((s) => s.num),
    [2, 3, 6, 7],
  )
  for (const [n, count] of [
    [2, 25],
    [3, 10],
    [6, 25],
    [7, 17],
  ]) {
    const p = preset(n)
    assert.equal(p.stems.length, count)
    assert.equal(p.vessel, n === 2 ? 'large' : 'vase')
    assert.equal(p.hand, n !== 2)
    const saved = roundTrip(p)
    assert.deepEqual(saved, p)
    p.stems[0].removed.push(11)
    p.layers[0].color = '#000000'
    assert.deepEqual(preset(n), saved)
  }
})

test('a blank work and all original bouquets offer the same complete set of families and forms', () => {
  const ids = flowers.map((_, i) => i)
  assert.equal(ids.length, 85 + newPlants.length)
  for (const scene of [0, 1, 4, 5]) {
    const catalog = groups(shelfTypes(scene, 0, 'all', ''))
    assert.equal(groups(ids.slice(0, 85)).size, 36)
    assert.equal(
      catalog.size,
      new Set([
        ...groups(ids.slice(0, 85)).keys(),
        ...newPlants.map((f) => f.family),
      ]).size,
    )
    assert.deepEqual(
      [...catalog.values()].flat().sort((a, b) => a - b),
      ids,
    )
    assert.deepEqual(
      catalog
        .get('郁金香')
        .slice()
        .sort((a, b) => a - b),
      [2, 6, 50, 54, 66],
    )
  }
  const sources = [
    2,
    3,
    6,
    7,
    10,
    11,
    12,
    13,
    14,
    ...packs.map(([, id]) => id),
  ].flatMap((n) => shelfTypes(0, n, 'all', ''))
  assert.deepEqual(
    sources.sort((a, b) => a - b),
    additions,
  )
})

test('changing hydrangea form in an authored seat preserves all adjustments and can be undone', () => {
  const p = initial(false, 4)
  const b = p.stems[0]
  Object.assign(b, {
    tilt: 12,
    az: -90,
    spin: 67,
    x: 1,
    z: 2,
    depth: 18.5,
    cut: 3,
    bloom: 0.6,
  })
  const original = roundTrip(p)
  const h = history(p)
  changeForm(p, b, 73)
  assert.deepEqual(roundTrip(p).stems[0], {
    ...original.stems[0],
    type: 73,
    seat: 31,
  })
  assert.throws(() => changeForm(p, b, 54))
  h.record(p)
  assert.deepEqual(h.step(), original)
  assert.deepEqual(h.step(true), p)
  changeForm(p, b, 31)
  assert.deepEqual(roundTrip(p), original)
})

test('the extended insertion range moves a vertical stem by 23 cm and rejects outliers', () => {
  const p = initial(true)
  const b = branch(1, 66, 0)
  p.stems.push(b)
  const m = sprig(b)
  function place(depth) {
    b.depth = depth
    arrangeStem(roundTrip(p).stems[0], m, p)
    return m.position.y
  }
  assert.equal(place(1) - place(24), 23)
  assert.throws(() => place(0.9))
  assert.throws(() => place(24.1))
})

test('all additions have indexed geometry and only the 20 flowering forms respond to opening', () => {
  assert.equal(additions.filter(canBloom).length, 20)
  for (const type of additions) {
    const b = branch(1, type)
    const g = sprig({ ...b, bloom: 0 }).geometry
    const opened = sprig({ ...b, bloom: 1.3 }).geometry
    const a = g.attributes.position
    assert.ok(g.index.count > 0 && g.index.count % 3 === 0, type)
    assert.ok(
      g.index.array.every((i) => i < a.count),
      type,
    )
    assert.ok(a.array.every(Number.isFinite), type)
    assert.ok(opened.attributes.position.array.every(Number.isFinite), type)
    assert.equal(
      a.array.some((v, i) => v !== opened.attributes.position.array[i]),
      canBloom(type),
      type,
    )
    const leaves = leafIds(type, 0)
    if (!leaves.length) continue
    const trimmed = sprig({ ...b, bloom: 0, removed: [leaves[0]] }).geometry
    assert.ok(trimmed.attributes.position.count < a.count, type)
  }
})

test('basket openings, mini scale and paper spread are reflected in geometry', () => {
  const p = initial(true)
  const b = branch(1, 66, 0, 0, 0, 10, 12, 0)
  const m = sprig(b)
  p.stems.push(b)
  p.vessel = 'large'
  const big = arrangeStem(b, m, roundTrip(p)).x
  p.vessel = 'small'
  const small = arrangeStem(b, m, roundTrip(p)).x
  assert.ok(big > small && small > 4.8)
  p.hand = true
  p.vessel = 'mini'
  arrangeStem(b, m, roundTrip(p))
  assert.equal(m.scale.x, 0.68)

  const wrap = (spread) => {
    const meshes = []
    holderFor({ ...preset(3), spread }).traverse((m) => {
      if (m.isMesh) meshes.push(m.geometry.attributes.position.array)
    })
    return meshes
  }
  const normal = wrap(1)
  const wide = wrap(1.5)
  assert.ok(normal.length > 1)
  assert.deepEqual(wide.at(-1), normal.at(-1))
  assert.ok(
    normal[0].some(
      (v, i) => i % 3 === 0 && Math.abs(wide[0][i]) > Math.abs(v) + 1,
    ),
  )
})

test('inspection identifies a touching hosta leaf, permits an explicit cut and leaves the original intact', () => {
  const p = initial(true)
  const a = branch(1, 68)
  const b = branch(2, 73)
  p.stems.push(a, b)
  const h = history(p)
  const original = roundTrip(p)
  const meshes = new Map([
    [1, sprig(a)],
    [2, sprig(b)],
  ])
  const { prepare } = createPlacement()
  const inspect = () => inspectLeaves(p, a, meshes, prepare)
  const other = meshes.get(2)
  other.position.set(50, -9, 4)
  other.updateMatrixWorld()
  assert.equal(inspect(), undefined)
  other.position.x = 0
  other.updateMatrixWorld()
  const hit = inspect()
  assert.equal(hit.other, b.id)
  assert.equal(hit.leaf, 0)
  assert.deepEqual(p, original)
  a.removed.push(hit.leaf)
  h.record(roundTrip(p))
  meshes.set(1, sprig(a))
  assert.equal(inspect(), undefined)
  assert.deepEqual(h.step(), original)
})

test('opening old models keeps their fine petal normals and protects the main stem', () => {
  for (const t of [6, 7, 10, 12, 38, 50]) {
    const b = branch(1, t)
    const neutral = sprig(b),
      curled = sprig({ ...b, bloom: 0.3 })
    const zeros = (m) =>
      m.geometry.attributes.normal.array.reduce(
        (sum, v, i, a) =>
          sum + Number(i % 3 === 0 && !(v || a[i + 1] || a[i + 2])),
        0,
      )
    assert.ok(zeros(curled) <= zeros(neutral))
    assert.notDeepEqual(
      neutral.geometry.attributes.position.array,
      curled.geometry.attributes.position.array,
    )
    for (const m of [neutral, curled]) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
  for (const t of [10, 11, 13, 14]) assert.ok(!leafIds(t, 0).includes(0))
})

test('classic petal tint survives switching, saving and returning to the original form', () => {
  const p = initial(true),
    b = branch(1, 0)
  b.petals = { color: '#ffc8ca', scale: 1.24 }
  p.stems.push(b)
  const original = roundTrip(p)
  changeForm(p, b, 12)
  const swapped = roundTrip(p)
  changeForm(swapped, swapped.stems[0], 0)
  assert.deepEqual(roundTrip(swapped), original)
})
