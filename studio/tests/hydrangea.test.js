import { test } from 'node:test'
import { Object3D } from 'three'
import assert from 'node:assert/strict'
import { initial, branch } from '../src/state.js'
import { layout, cut } from '../src/arrangements.js'
import { sprig } from '../src/garden.js'
import { arrangeStem } from '../src/placement.js'
import { prepare, sameTargets } from '../src/lighting.js'
import { compression } from '../src/elastic-field.js'
import { createHydrangeas } from '../src/hydrangea.js'

function scene(p) {
  const meshes = new Map(p.stems.map((b) => [b.id, sprig(b)]))
  const spring = createHydrangeas()
  function solve(dt = Infinity, enabled = true, quick = false) {
    for (const b of p.stems) {
      const m = meshes.get(b.id)
      arrangeStem(b, m, p)
      m.updateMatrixWorld(true)
    }
    return spring.update(p, meshes, enabled, dt, undefined, quick)
  }
  return { meshes, solve, spring }
}

test('the original arrangement stays calibrated, including its worker and rest channels', () => {
  const p = initial(false, 4)
  const { meshes, solve } = scene(p)
  const m = meshes.get(1)
  const base = prepare(m, layout(4), 1)
  const { position, normal } = m.geometry.attributes
  const rest = position.array.slice(),
    ns = normal.array.slice()
  assert.equal(solve().mm, 0)
  Object.assign(p.stems[0], { tilt: 8.19, az: 68.62 })
  const saved = structuredClone(p)
  const live = solve(16, true, true)
  assert.ok(live.active && live.mm > 0)
  const result = solve()
  assert.ok(!result.active && result.mm > 5 && result.mm <= 12.21)
  assert.deepEqual(saved, p)
  assert.deepEqual(rest, base.position)
  assert.deepEqual(ns, base.normal)
  assert.notDeepEqual(normal.array, ns)
  const g = m.userData.elasticGrid
  assert.equal(g.count, cut(31).doc.chunks[1].slices[0][1])
  let moved = 0
  for (let i = 0; i < g.count * 3; i += 3) {
    const [x, y, z] = [rest[i], rest[i + 1], rest[i + 2]]
    const k = compression(g, x, y, z)
    if (k > 0) moved++
    assert.ok(Math.abs(position.array[i] - (x - k * (x - g.cx))) < 0.00001)
    assert.ok(Math.abs(position.array[i + 1] - (y - k * (y - g.cy))) < 0.00001)
    assert.ok(Math.abs(position.array[i + 2] - (z - k * (z - g.cz))) < 0.00001)
  }
  assert.ok(moved > 0 && moved < g.count)
  assert.deepEqual(
    position.array.subarray(g.count * 3),
    rest.subarray(g.count * 3),
  )
  assert.deepEqual(normal.array.subarray(g.count * 3), ns.subarray(g.count * 3))
  assert.equal(solve(17, false).mm, 0)
  assert.deepEqual(position.array, rest)
  assert.deepEqual(normal.array, ns)
  assert.equal(m.userData.elasticGrid, null)
  assert.equal(solve().mm, result.mm)
})

test('vase starts clear, relaxes over elapsed time on removal and resets without drift', () => {
  const p = initial(true)
  p.stems = [
    branch(1, 12, 0, 0),
    branch(2, 21, 22, 137.5, 0, 8.4),
    branch(3, 33, 17, -85, 0, 10.2),
    branch(4, 38, 24, 52.5, 0, 11.3),
  ]
  const { meshes, solve } = scene(p)
  const crown = meshes.get(3).geometry.attributes
  const position = crown.position.array.slice(),
    normal = crown.normal.array.slice()
  assert.equal(solve().mm, 0)
  Object.assign(p.stems[2], { tilt: 8.3041, az: -80.825, depth: 12.19295 })
  let old = solve().mm
  assert.ok(old > 6 && old < 12.21)
  assert.deepEqual(
    sprig(p.stems[2]).geometry.attributes.position.array,
    position,
  )
  p.stems = [p.stems[2]]
  for (let i = 0; i < 50; i++) {
    const now = solve(16)
    assert.ok(now.mm <= old)
    if (!i) assert.ok(now.active && now.mm > 0.75 * old && now.mm < old)
    old = now.mm
  }
  assert.equal(old, 0)
  assert.deepEqual(position, crown.position.array)
  assert.deepEqual(normal, crown.normal.array)
  assert.equal(solve(16).changed, false)
})

test('pressure forecast matches every neighbouring crown without moving the displayed petals', () => {
  const p = initial(false, 4)
  const { meshes, solve, spring } = scene(p)
  const b = p.stems[0],
    m = meshes.get(b.id)
  const photo = m.geometry.attributes
  const original = { ...b }
  solve()
  const live = photo.position.array.slice()
  const pose = new Object3D()
  function forecast(end) {
    pose.geometry = m.geometry
    arrangeStem(end, pose, p)
    pose.updateMatrixWorld(true)
    return spring.forecast(m, pose)
  }
  const end = { ...b, tilt: 8.19, az: 68.62 }
  const fields = forecast(end)
  assert.ok(fields.get(m)?.values.some((x) => x > 0))
  assert.ok(fields.size > 1)
  assert.deepEqual(photo.position.array, live)
  assert.equal(m.userData.restingPressure, null)
  assert.equal(solve().mm, 0)
  Object.assign(b, end)
  solve(16, true, true)
  const expected = Array.from(fields, ([mesh, pressure]) => {
    assert.deepEqual(pressure, mesh.userData.restingPressure)
    if (pressure)
      assert.notEqual(pressure.values, mesh.userData.restingPressure.values)
    return { mesh, pressure, matrix: mesh.matrixWorld.toArray() }
  })
  assert.ok(sameTargets(expected, expected))
  const shape = photo.position.array.slice()
  const release = forecast(original)
  assert.equal(release.get(m), null)
  assert.deepEqual(photo.position.array, shape)
  assert.ok(sameTargets(expected, expected))
  const neighbour = expected.find((t) => t.mesh !== m && t.pressure)
  assert.ok(neighbour)
  const actual = neighbour.mesh.userData.restingPressure
  actual.values[0] += 0.1
  assert.equal(sameTargets(expected, expected), false)
  actual.values[0] = neighbour.pressure.values[0]
  assert.ok(sameTargets(expected, expected))
  Object.assign(b, original)
  solve()
  assert.equal(sameTargets(expected, expected), false)
  assert.deepEqual(photo.position.array, live)
})
