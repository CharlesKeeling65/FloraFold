import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Mesh, Plane, PlaneGeometry, Raycaster, Vector3 } from 'three'
import { cuts, leafIds, stemLength } from '../src/arrangements.js'
import { gripPoint, pose, sprig } from '../src/garden.js'
import { prepare, target } from '../src/lighting.js'
import { trimPlane } from '../src/portrait.js'
import { branch, check, history, initial } from '../src/state.js'
import { makeTransport } from '../src/transport.js'

test('free arrangements mix, duplicate and restore branches from all presets', () => {
  const p = initial(true)
  const h = history(p)
  assert.equal(p.wrapShape, 'fold')
  // All three branches have the same source slot but different meshes.
  for (const s of cuts.filter((s) => s.slot === 1)) {
    const b = branch(s.type, s.type)
    b.removed = leafIds(s.type, p.scene)
    b.cut = 4.5
    p.stems.push(b)
    h.record(p)
  }
  assert.equal(p.stems.length, 3)
  p.stems.push({ ...p.stems[0], id: 101, spin: 112 })
  p.hand = true
  h.record(p)
  const saved = JSON.stringify(p)
  p.stems.splice(1, 1)
  p.layers.pop()
  h.record(p)
  assert.deepEqual(check(h.step()), check(JSON.parse(saved)))
  assert.deepEqual(check(h.step(true)), p)

  // A legacy leaf index in the first file includes the main stem.
  p.stems[0].removed = [0]
  assert.throws(() => check(p))
  const legacy = initial()
  legacy.stems[0].removed = [0]
  assert.deepEqual(check(structuredClone(legacy)), legacy)
})

test('every free branch pivots inside its real stem even after removing foliage', () => {
  assert.equal(cuts.length, 44)
  for (const s of cuts) {
    const b = branch(1, s.type, 0, 0)
    b.removed = leafIds(s.type, 0)
    const snapshot = structuredClone(b)
    assert.deepEqual(check({ ...initial(true), stems: [b] }).stems[0], snapshot)
    const mesh = sprig(b)
    const pivot = pose(b, mesh, false, 0)
    mesh.updateMatrixWorld()
    assert.deepEqual(b, snapshot)
    const length = stemLength(b.type)
    assert.ok(length > 28 && length < 46.01)
    for (const x of [-1, 1]) {
      const ray = new Raycaster(pivot, new Vector3(x, 0, 0), 0, 1)
      assert.ok(ray.intersectObject(mesh, false).length, s.name + s.key)
    }
    const world = (pos) => mesh.localToWorld(new Vector3(...pos))
    const root = world(s.base)
    assert.ok(
      root
        .clone()
        .add(gripPoint(s.type, b.depth, 0))
        .length() < 1e-6,
    )
    const reach = world(s.heads[0]).distanceTo(root)
    if (b.removed.length) {
      const full = { ...b, removed: [] }
      const restored = sprig(full)
      assert.ok(restored.geometry.index.count > mesh.geometry.index.count)
      pose(full, restored, false, 0)
      assert.ok(mesh.position.equals(restored.position))
    }
    Object.assign(b, { x: 4, z: 4, tilt: 37, az: -91, spin: 155 })
    for (const [hand, depth, trim] of [
      [false, 4, 0],
      [true, 10.25, 3.5],
      [true, 16, 8],
    ]) {
      Object.assign(b, { depth, cut: trim })
      const grip = pose(b, mesh, hand, 0)
      const plane = trimPlane(b, mesh)
      mesh.material.clippingPlanes = [plane]
      assert.deepEqual(target(mesh).clip, [
        ...plane.normal.toArray(),
        plane.constant,
      ])
      assert.ok(Math.abs(grip.length() - (hand ? 1.5 : 4.8)) < 1e-6)
      assert.ok(Math.abs(plane.distanceToPoint(grip) - depth) < 1e-6)
      const base = world(s.base)
      assert.ok(Math.abs(plane.distanceToPoint(base) + trim) < 1e-6)
      assert.ok(Math.abs(world(s.heads[0]).distanceTo(base) - reach) < 1e-6)
    }

    // A preset reopened after free placement must still use its exact matrix.
    pose(branch(1, s.type, 0, 0), mesh, true, s.doc.num)
    mesh.updateMatrix()
    assert.ok(mesh.matrix.equals(new Matrix4()))
  }
})

test('a tilted trim and the collar clip the same shadows in fresh and cached solves', () => {
  const rig = {
    num: 0,
    world: [0.15, 0.15, 0.15],
    ev: 0,
    lights: [
      {
        shape: 'DISK',
        size: 4,
        pos: [0, 22, 0],
        power: 76,
        color: [1, 1, 1],
        rot: [
          [1, 0, 0],
          [0, 0, 1],
          [0, -1, 0],
        ],
      },
    ],
  }
  const meshes = [0.9, 8].map((size) => {
    const mesh = new Mesh(new PlaneGeometry(size, size).rotateX(-Math.PI / 2))
    const color = mesh.geometry.attributes.normal.clone()
    color.array.fill(1)
    mesh.geometry.setAttribute('color', color)
    return mesh
  })
  const [, blocker] = meshes
  blocker.position.y = 4
  const sources = meshes.map((m) => prepare(m, null, undefined, null, 3))
  const [part] = makeTransport()({ rig, sources, split: 1 })
  const worker = makeTransport(0)
  worker({ rig, sources: part })
  const uncached = makeTransport()
  uncached({ rig, sources })
  const cut = (d) => new Plane(new Vector3(1, 1, 0).normalize(), -d)
  const collar = (y) => new Plane(new Vector3(0, 1, 0), -y)
  function illumination(...planes) {
    blocker.material.clippingPlanes = planes
    const objects = meshes.map((m, i) => {
      const { matrix, clip } = target(m, sources[i])
      return { key: sources[i].key, matrix, clip }
    })
    const [expected] = uncached({ sources: [], objects })
    const [actual] = worker({ sources: [], objects: structuredClone(objects) })
    assert.deepEqual(actual, expected)
    return actual
  }
  const shaded = illumination()
  const clear = illumination(collar(6))
  assert.equal(target(blocker).clip, 6)
  assert.ok(shaded[0] < clear[0])
  assert.deepEqual(illumination(cut(7)), clear)
  assert.deepEqual(illumination(collar(0), cut(7)), clear)
  assert.deepEqual(illumination(collar(0), cut(0)), shaded)
  assert.deepEqual(illumination(collar(6), cut(0)), clear)
  assert.deepEqual(illumination(collar(6), cut(0)), clear)
  const partial = illumination(collar(0), cut(2.8))
  assert.notDeepEqual(partial, clear)
  assert.notDeepEqual(partial, shaded)
})

test('a blank arrangement always starts each loose stem from its own isolated two-sided light', () => {
  const keys = new Set()
  for (const item of cuts.filter((c) => c.slot === 1)) {
    const b = branch(1, item.type)
    const mesh = sprig(b)
    const data = prepare(mesh, null, item.slot, b)
    assert.equal(data.baked, undefined)
    keys.add(data.key)
    const { frontLight, rearLight } = mesh.geometry.attributes
    assert.equal(frontLight.count * 6, data.solo.length)
    assert.deepEqual(frontLight.array.subarray(0, 3), data.solo.subarray(0, 3))
    assert.deepEqual(rearLight.array.subarray(0, 3), data.solo.subarray(3, 6))
  }
  assert.equal(keys.size, 3)
})
