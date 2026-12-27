import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { carnation, meshCarnation } from '../src/carnation.js'

function sprig(t, props = {}) {
  const m = meshCarnation(props)
  t.after(() => {
    m.geometry.dispose()
    m.material.dispose()
  })
  return m
}

test('B81 opens from the same calyx and keeps the tightly rolled centre in focus', (t) => {
  const ref = sprig(t).geometry
  const [start, count] = ref.userData.petalRanges[0]
  const [focus] = ref.userData.focusHeads
  const axis = new Vector3(0.037, 0.54, 1).normalize()
  const ray = new Raycaster(
    focus.clone().addScaledVector(axis, 10),
    axis.clone().negate(),
  )
  const point = new Vector3()
  const widths = []
  for (const bloom of [0, 0.45, 1, 1.3]) {
    const m = sprig(t, { bloom })
    const { position, uv, organ } = m.geometry.attributes
    const hit = ray.intersectObject(m)[0]
    assert.equal(organ.getX(hit.face.a), 1)
    assert.ok(hit.point.distanceTo(focus) < 0.01)
    assert.deepEqual(m.geometry.userData.focusHeads, [focus])
    assert.deepEqual(
      position.array.subarray(0, start * 3),
      ref.attributes.position.array.subarray(0, start * 3),
    )
    const box = new Box3()
    let petals = 0
    for (let i = start; i < start + count; i++) {
      assert.equal(organ.getX(i), 1)
      box.expandByPoint(point.fromBufferAttribute(position, i))
      if (uv.getY(i) !== 0) continue
      if (uv.getX(i) === 0) petals++
      assert.ok(
        point.equals(
          new Vector3().fromBufferAttribute(ref.attributes.position, i),
        ),
      )
    }
    assert.equal(petals, 59)
    widths.push(box.max.x - box.min.x)
  }
  assert.ok(widths[0] < 4.5 && widths[0] < widths[1] && widths[1] < widths[2])
  assert.ok(widths[2] > 8 && widths[2] < 10 && widths[3] > widths[2])
})

test('B81 ruffled margins, sepals and leaf tips keep a consistent winding', (t) => {
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3()
  for (const bloom of [0, 0.25, 0.8, 1, 1.3]) {
    const g = sprig(t, { bloom }).geometry
    assert.ok(g.index.array instanceof Uint16Array)
    assert.ok(g.index.count / 3 < 47000)
    const { position, normal, color, thickness } = g.attributes
    assert.ok(color.array.every((x) => x >= 0 && x <= 1))
    assert.ok(thickness.array.every((x) => x > 0 && x <= 1))
    const f = g.index.array
    for (let i = 0; i < f.length; i += 3) {
      a.fromBufferAttribute(position, f[i])
      b.fromBufferAttribute(position, f[i + 1]).sub(a)
      c.fromBufferAttribute(position, f[i + 2]).sub(a)
      b.cross(c)
      for (let j = i; j < i + 3; j++)
        assert.ok(b.dot(n.fromBufferAttribute(normal, f[j])) > 0)
    }
  }
})

test('B81 preserves the bent neck, leaf nodes and flower after cutting and de-leafing', (t) => {
  const ref = sprig(t).geometry
  assert.equal(carnation.leaves, 4)
  const removed = [0, 1, 2, 3]
  const bare = sprig(t, { removed }).geometry
  const cut = sprig(t, { removed, cut: 8 }).geometry
  assert.ok(!bare.attributes.organ.array.includes(2))
  assert.deepEqual(bare.index.array, cut.index.array)
  const p = new Vector3(),
    q = new Vector3()
  let j = 0,
    leaves = 0
  for (let i = 0; i < ref.attributes.position.count; i++) {
    if (ref.attributes.organ.getX(i) === 2) {
      if (ref.attributes.uv.getX(i) === 0 && ref.attributes.uv.getY(i) === 0)
        leaves++
      continue
    }
    p.fromBufferAttribute(ref.attributes.position, i)
    assert.ok(p.equals(q.fromBufferAttribute(bare.attributes.position, j)))
    // The first tube changes length. Everything above its join translates intact.
    if (j >= 13 * 7) {
      q.fromBufferAttribute(cut.attributes.position, j)
      q.y += 8
      assert.ok(q.distanceTo(p) < 1e-5)
    }
    j++
  }
  assert.equal(j, bare.attributes.position.count)
  assert.equal(leaves, 2 * carnation.leaves)
})

test('B81 neck bends continuously from stem to calyx', (t) => {
  const { position, normal } = sprig(t).geometry.attributes
  const point = new Vector3()
  // TubeGeometry uses six sides and one repeated UV seam column.
  function ring(i) {
    const centre = new Vector3()
    for (let k = 0; k < 6; k++)
      centre.add(point.fromBufferAttribute(position, 7 * i + k))
    return centre.divideScalar(6)
  }
  for (const attr of [position, normal]) {
    for (let k = 0; k < 7; k++) {
      const lower = new Vector3().fromBufferAttribute(attr, 12 * 7 + k)
      const upper = point.fromBufferAttribute(attr, 13 * 7 + k)
      assert.ok(lower.distanceTo(upper) < 1e-5)
    }
  }
  let previous = new Vector3(0, 1, 0)
  for (let i = 14; i <= 37; i++) {
    const tangent = ring(i).sub(ring(i - 1))
    assert.ok(previous.angleTo(tangent) < Math.PI / 18)
    previous = tangent
  }
  assert.ok(previous.angleTo(new Vector3(0.037, 0.54, 1)) < Math.PI / 36)
})
