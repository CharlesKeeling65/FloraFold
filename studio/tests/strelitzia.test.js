import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Triangle, Vector3 } from 'three'
import { meshStrelitzia, strelitzia } from '../src/strelitzia.js'

function specimen(t, cut = 0) {
  const mesh = meshStrelitzia({ cut })
  t.after(() => {
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
  return mesh
}

test('B84 has a pickable profile from either side with clear air above the beak', (t) => {
  const mesh = specimen(t)
  const { position, organ, color } = mesh.geometry.attributes
  mesh.geometry.computeBoundingBox()
  const size = mesh.geometry.boundingBox.getSize(new Vector3())
  assert.ok(Math.abs(size.y - strelitzia.height) < 0.25)
  assert.ok(size.x > 16 && size.x < 19 && size.z > 4)
  assert.equal(strelitzia.leaves, 0)
  assert.equal(strelitzia.bloom, false)
  assert.equal(organ.count, position.count)
  for (const side of [1, -1]) {
    function pick(x, y) {
      const ray = new Raycaster(
        new Vector3(x, y, 20 * side),
        new Vector3(0, 0, -side),
      )
      return ray.intersectObject(mesh)[0]?.face.a
    }
    for (const [x, y] of [
      [-4.5, 45.1],
      [-0.98, 45.4],
      [1.45, 46.26],
      [5.95, 41.93],
    ]) {
      const i = pick(x, y)
      assert.equal(organ.getX(i), 1)
      assert.ok(color.getX(i) > color.getZ(i))
    }
    const arrow = pick(4.35, 44.33)
    assert.equal(organ.getX(arrow), 1)
    assert.ok(color.getZ(arrow) > color.getX(arrow))
    assert.equal(organ.getX(pick(9.63, 40.28)), 4)
    assert.equal(organ.getX(pick(0, 32)), 3)
    assert.equal(pick(9.74, 42), undefined)
    assert.equal(pick(4, 47), undefined)
    const { focusHeads, focusRadii } = mesh.geometry.userData
    assert.equal(focusHeads.length, focusRadii.length)
    for (const [i, p] of focusHeads.entries()) {
      assert.ok(focusRadii[i] > 0 && focusRadii[i] < 1.6)
      const kind = organ.getX(pick(p.x, p.y))
      assert.ok(kind === 4 || kind === 1)
    }
  }
})

test('B84 encloses the stalk, sepals and blue keel at their attachment points', (t) => {
  const mesh = specimen(t)
  const { position, uv } = mesh.geometry.attributes
  const roots = []
  for (let i = 0; i < position.count; i++) {
    if (uv.getX(i) === 0 && uv.getY(i) === 0) roots.push(i)
  }
  const [stem, bract, base, ...lobes] = roots
  assert.equal(lobes.length, 9) // five orange, two stigma tips, two halves of the keel
  // The first row of each patch must start inside its parent, and the end
  // of the stalk must already have entered the bract before it terminates.
  function enclosed(i, first, end) {
    const p = new Vector3().fromBufferAttribute(position, i)
    for (const side of [-1, 1]) {
      const ray = new Raycaster(p, new Vector3(0, 0, side))
      assert.ok(
        ray
          .intersectObject(mesh)
          .some(({ face }) => face.a >= first && face.a < end),
      )
    }
  }
  const [keelA, keelB] = lobes.slice(-2)
  enclosed(bract, stem, bract)
  enclosed(bract - 1, bract, base)
  enclosed(base, bract, base)
  for (const i of lobes) {
    if (position.getY(i) > 42) enclosed(i, keelA, position.count)
    else enclosed(i, base, lobes[0])
  }
  // No slit or depth discontinuity at either joined edge of the blue pair.
  const edge = new Vector3(),
    other = new Vector3()
  let width = 1
  while (uv.getY(keelA + width) === 0) width++
  for (let i = keelA; i < keelB; i += width) {
    for (const col of [0, width - 1]) {
      edge.fromBufferAttribute(position, i + col)
      other.fromBufferAttribute(position, keelB + (i - keelA) + width - 1 - col)
      assert.ok(edge.distanceTo(other) < 1e-6)
    }
  }
})

test('B84 preserves all joints and focus points after trimming the stem', (t) => {
  const g = specimen(t).geometry
  const cut = specimen(t, 8).geometry
  assert.deepEqual(g.index.array, cut.index.array)
  assert.deepEqual(g.userData.focusRadii, cut.userData.focusRadii)
  const { position, organ } = g.attributes
  const a = new Vector3(),
    b = new Vector3()
  for (let i = 0; i < position.count; i++) {
    if (organ.getX(i) === 3) continue
    a.fromBufferAttribute(position, i)
    b.fromBufferAttribute(cut.attributes.position, i)
    b.y += 8
    assert.ok(a.distanceTo(b) < 1e-5)
  }
  for (const [i, p] of g.userData.focusHeads.entries()) {
    b.copy(cut.userData.focusHeads[i])
    b.y += 8
    assert.ok(b.distanceTo(p) < 1e-5)
  }
})

test('B84 folds have nondegenerate faces, consistent normals and bounded tissue values', (t) => {
  const g = specimen(t).geometry
  const { color, thickness, position, normal, organ } = g.attributes
  assert.ok(g.index.array instanceof Uint16Array)
  assert.ok(g.index.count / 3 < 45000 && position.count < 32000)
  assert.ok(color.array.every((x) => x >= 0 && x <= 1))
  assert.ok(thickness.array.every((x) => x > 0 && x <= 1))
  const f = g.index.array,
    tri = new Triangle(),
    n = new Vector3(),
    v = new Vector3()
  for (let i = 0; i < f.length; i += 3) {
    tri.a.fromBufferAttribute(position, f[i])
    tri.b.fromBufferAttribute(position, f[i + 1])
    tri.c.fromBufferAttribute(position, f[i + 2])
    tri.getNormal(n)
    for (let k = i; k < i + 3; k++) {
      assert.equal(organ.getX(f[k]), organ.getX(f[i]))
      assert.ok(n.dot(v.fromBufferAttribute(normal, f[k])) > 0)
    }
  }
})
