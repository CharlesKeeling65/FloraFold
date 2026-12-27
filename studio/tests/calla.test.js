import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Triangle, Vector3 } from 'three'
import { calla, meshCalla } from '../src/calla.js'

function stem(t, branch = {}) {
  const m = meshCalla(branch)
  t.after(() => {
    m.geometry.dispose()
    m.material.dispose()
  })
  return m
}

test('B83 has a continuous rolled spathe with two distinct layers at the overlap', (t) => {
  const mesh = stem(t)
  const { attributes, userData } = mesh.geometry
  const { position, organ } = attributes
  const [head] = userData.focusHeads
  const neck = new Vector3().fromBufferAttribute(
    position,
    organ.array.indexOf(4) - 1,
  )
  const axis = head.clone().sub(neck).normalize()
  const origin = neck.clone().addScaledVector(axis, 0.87)
  let doubled = 0
  // Every outward ray must leave the spike before meeting the cup. Only
  // some rays should cross both of the free wings of the rolled sheet.
  for (let i = 0; i < 36; i++) {
    const dir = new Vector3(1, 0, 0).applyAxisAngle(axis, (i * Math.PI) / 18)
    const hits = new Raycaster(origin, dir).intersectObject(mesh)
    const parts = hits.map((hit) => organ.getX(hit.face.a))
    assert.deepEqual(parts, hits.length === 3 ? [4, 1, 1] : [4, 1])
    assert.ok(hits[1].distance - hits[0].distance > 0.08)
    if (hits.length === 3) {
      doubled++
      assert.ok(hits[2].distance - hits[1].distance > 0.04)
    }
  }
  assert.ok(doubled >= 4 && doubled < 18)
  for (const side of [1, -1]) {
    const [hit] = new Raycaster(
      head.clone().add(new Vector3(0, 0, side * 20)),
      new Vector3(0, 0, -side),
    ).intersectObject(mesh)
    assert.equal(organ.getX(hit.face.a), side > 0 ? 4 : 1)
  }
})

test('B83 has stable face normals, optical attributes and a full-size mouth', (t) => {
  const g = stem(t).geometry
  const { position, color, organ, thickness, normal } = g.attributes
  assert.ok(position.count < 32000 && g.index.count / 3 < 44000)
  assert.ok(g.index.array instanceof Uint16Array)
  assert.ok(color.array.every((v) => v >= 0 && v <= 1))
  assert.ok(thickness.array.every((v) => v > 0 && v <= 1))
  assert.deepEqual(new Set(organ.array), new Set([3, 4, 1]))
  g.computeBoundingBox()
  const size = g.boundingBox.getSize(new Vector3())
  assert.ok(size.x > 8 && size.x < 10)
  assert.ok(Math.abs(calla.height - size.y) < 1)
  const tri = new Triangle(),
    n = new Vector3(),
    face = new Vector3()
  const a = g.index.array
  for (let i = 0; i < a.length; i += 3) {
    tri.a.fromBufferAttribute(position, a[i])
    tri.b.fromBufferAttribute(position, a[i + 1])
    tri.c.fromBufferAttribute(position, a[i + 2])
    assert.ok(tri.getArea() > 1e-6)
    tri.getNormal(face)
    for (let j = i; j < i + 3; j++) {
      assert.equal(organ.getX(a[j]), organ.getX(a[i]))
      assert.ok(n.fromBufferAttribute(normal, a[j]).dot(face) > 0)
    }
  }
})

test('B83 trims below the neck without displacing either floral surface or focus', (t) => {
  const g = stem(t).geometry
  const short = stem(t, { cut: 8, bloom: 0 }).geometry
  assert.equal(calla.bloom, false)
  assert.equal(calla.leaves, 0)
  const { position, organ, uv } = g.attributes
  const spike = organ.array.indexOf(4)
  const [[spathe, count]] = g.userData.petalRanges
  assert.equal(spathe + count, position.count)
  const p = new Vector3(),
    q = new Vector3()
  const lift = new Vector3(0, 8, 0)
  const neck = new Vector3().fromBufferAttribute(position, spike - 1)
  assert.equal(short.attributes.position.getY(0), 0)
  for (let i = spike; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    q.fromBufferAttribute(short.attributes.position, i).add(lift)
    assert.ok(p.distanceTo(q) < 5e-6)
    if (uv.getY(i) === 0) assert.ok(p.distanceTo(neck) < 0.47)
  }
  assert.ok(
    short.userData.focusHeads[0]
      .clone()
      .add(lift)
      .distanceTo(g.userData.focusHeads[0]) < 1e-6,
  )
  assert.deepEqual(short.userData.focusRadii, [calla.radius])
})
