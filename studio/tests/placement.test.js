import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { sprig } from '../src/garden.js'
import { starter, nextStem } from '../src/shelf.js'
import { branch, check, initial } from '../src/state.js'
import { arrangeStem, createPlacement } from '../src/placement.js'

function trio() {
  const p = initial(true)
  p.stems = starter(p)
  return p
}

function compareVertices(p, raw, solved, max) {
  const a = sprig(raw),
    b = sprig(solved)
  for (const [m, v] of [
    [a, raw],
    [b, solved],
  ]) {
    arrangeStem(v, m, p)
    m.updateMatrixWorld()
  }
  const u = new Vector3(),
    v = new Vector3()
  for (let i = 0; i < a.geometry.attributes.position.count; i++) {
    u.fromBufferAttribute(a.geometry.attributes.position, i).applyMatrix4(
      a.matrixWorld,
    )
    v.fromBufferAttribute(b.geometry.attributes.position, i).applyMatrix4(
      b.matrixWorld,
    )
    assert.ok(u.distanceTo(v) <= max + 1e-6)
  }
}

test('a copied starter rose can find a pocket before insertion, warn keeps the requested pose', () => {
  const p = trio(),
    before = structuredClone(p)
  const rose = p.stems[0],
    copy = { ...rose, id: 4, az: rose.az + 26 }
  const request = createPlacement().begin(p, copy, 'copy')
  const a = request.solve(copy),
    b = request.solve(copy, true)
  assert.equal(a.warning?.id, 1)
  assert.equal(a.shift, 0)
  assert.deepEqual(a.branch, copy)
  assert.ok(b.score < a.score && b.shift > 0)
  assert.equal(b.warning, null)
  assert.deepEqual(p, before)
  assert.equal(b.branch.spin, rose.spin)
  check({ ...p, stems: [...p.stems, b.branch] })
})

test('a specified drop stays close even if no room is available', () => {
  const p = trio(),
    rose = p.stems[0]
  const copy = { ...rose, id: 4, az: rose.az + 26 }
  for (const limit of [0.5, 0.24]) {
    const result = createPlacement()
      .begin(p, copy, 'drop', limit)
      .solve(copy, true)
    assert.equal(result.warning?.id, 1)
    compareVertices(p, copy, result.branch, limit)
  }
})

test('a grazing drag clears the rim without touching the grip or pushing a second stem', () => {
  const p = trio(),
    rose = p.stems[0],
    start = { ...rose, id: 4, az: rose.az + 72 }
  p.stems.push(start)
  const snapshot = structuredClone(p)
  const attempt = createPlacement().begin(p, start, 'tilt')
  const edge = { ...start, az: rose.az + 64 }
  assert.equal(attempt.solve(edge, false).warning?.id, 1)
  const result = attempt.solve(edge, true)
  assert.ok(result.shift > 0)
  assert.equal(result.warning, null)
  for (const key of ['depth', 'x', 'z', 'spin'])
    assert.equal(result.branch[key], start[key])
  compareVertices(p, edge, result.branch, 0.5)
  for (let i = 0; i < 30; i++)
    assert.deepEqual(attempt.solve(edge, true).branch, result.branch)
  assert.deepEqual(p, snapshot)
  const separated = { ...start, az: rose.az + 66 }
  const clear = attempt.solve(separated, true)
  assert.equal(clear.warning, null)
  // A small reverse step can still be close to the petal fringe. Fade
  // the offset out instead of snapping abruptly to the unassisted pose.
  compareVertices(p, separated, clear.branch, 0.5)
  assert.deepEqual(attempt.solve(start, true).branch, start)
})

test('the authored contacts are the baseline on all three arrangements', () => {
  const meshes = new Map()
  const solver = createPlacement((b) => {
    if (!meshes.has(b.type)) meshes.set(b.type, sprig(b))
    return meshes.get(b.type)
  })
  for (const scene of [1, 4, 5]) {
    const p = initial(false, scene)
    for (const stem of p.stems) {
      const result = solver.begin(p, stem, 'move').solve({ ...stem }, true)
      assert.deepEqual(result.branch, stem)
      assert.equal(result.warning, null)
      assert.equal(result.shift, 0)
    }
    assert.deepEqual(p, initial(false, scene))
  }
})

test('leaves may overlap, a stem through a flower is reported with its owner', () => {
  const p = initial(true)
  p.stems = [branch(1, 5, 0, 0)]
  const engine = createPlacement()
  const leaf = branch(2, 5, 0, 0)
  const a = engine.begin(p, leaf, 'copy').solve(leaf, true)
  assert.equal(a.warning, null)
  assert.equal(a.shift, 0)
  const rose = branch(2, 7, 0, 0)
  const b = engine.begin(p, rose, 'drop').solve(rose, false)
  assert.ok(b.warning.stem && b.warning.otherStem)
  p.stems = [{ ...rose, id: 1 }]
  const c = engine.begin(p, leaf, 'drop').solve(leaf, false)
  assert.ok(c.warning.stem && !c.warning.otherStem)
})

test('fine adjustments and spin are never reinterpreted, depth and anchor stay on their own axes', () => {
  const p = trio()
  const rose = p.stems[0],
    start = { ...rose, id: 4, az: rose.az + 75 }
  p.stems.push(start)
  const engine = createPlacement()
  for (const [mode, fields] of [
    ['spin', []],
    ['fine', []],
    ['depth', ['depth']],
    ['anchor', ['x', 'z']],
  ]) {
    const raw = { ...start, az: rose.az + 26, spin: 30 }
    const result = engine.begin(p, start, mode).solve(raw, true)
    for (const k of Object.keys(raw))
      if (!fields.includes(k)) assert.deepEqual(result.branch[k], raw[k])
    compareVertices(p, raw, result.branch, 0.5)
  }
})

test('32 stems fit without changing their neighbours or stored project format', () => {
  const p = initial(true)
  const meshes = new Map()
  const solver = createPlacement((b) => {
    if (!meshes.has(b.id)) meshes.set(b.id, sprig(b))
    return meshes.get(b.id)
  })
  for (let i = 0; i < 32; i++) {
    const b = nextStem(p, i + 1, [12, 21, 5, 33, 38, 40, 47, 7][i % 8])
    const original = structuredClone(p)
    const result = solver.begin(p, b, 'add').solve(b, true)
    assert.deepEqual(p, original)
    p.stems.push(result.branch)
    check(p)
  }
  const original = structuredClone(p)
  const b = p.stems[31]
  const wanted = { ...b, tilt: 65, az: -179.9 }
  const result = solver.begin(p, b, 'move').solve(wanted, true)
  assert.deepEqual(p, original)
  compareVertices(p, wanted, result.branch, 0.5)
})
