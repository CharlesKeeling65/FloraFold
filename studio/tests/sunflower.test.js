import assert from 'node:assert/strict'
import test from 'node:test'
import { Box3, Raycaster, Vector3 } from 'three'
import { meshSunflower, sunflower } from '../src/sunflower.js'

function branch(t, props = {}) {
  const m = meshSunflower(props)
  t.after(() => {
    m.geometry.dispose()
    m.material.dispose()
  })
  return m
}

test('B79 keeps the disc focusable as the two whorls open from the same receptacle', (t) => {
  const ref = branch(t).geometry
  const [focus] = ref.userData.focusHeads
  const [first, count] = ref.userData.petalRanges[0]
  const axis = new Vector3(0.055, 0.385, 1).normalize()
  const ray = new Raycaster(
    focus.clone().addScaledVector(axis, 8),
    axis.clone().negate(),
  )
  const point = new Vector3(),
    widths = [],
    tips = []
  for (const bloom of [0, 0.5, 1, 1.3]) {
    const m = branch(t, { bloom })
    const { position, organ, uv } = m.geometry.attributes
    assert.deepEqual(m.geometry.userData.focusHeads, [focus])
    const hit = ray.intersectObject(m)[0]
    assert.equal(organ.getX(hit.face.a), 4)
    assert.ok(hit.point.distanceTo(focus) < 0.03)
    assert.deepEqual(
      position.array.subarray(0, first * 3),
      ref.attributes.position.array.subarray(0, first * 3),
    )
    let claws = 0,
      rim = 0,
      n = 0
    const box = new Box3()
    for (let i = first; i < first + count; i++) {
      assert.equal(organ.getX(i), 1)
      point.fromBufferAttribute(position, i)
      box.expandByPoint(point)
      if (uv.getY(i) === 0) {
        assert.ok(point.distanceTo(focus) > 2 && point.distanceTo(focus) < 2.3)
        assert.ok(
          point.equals(
            new Vector3().fromBufferAttribute(ref.attributes.position, i),
          ),
        )
        if (uv.getX(i) === 0) claws++
      }
      if (uv.getY(i) === 1) {
        rim += point.sub(focus).dot(axis)
        n++
      }
    }
    assert.equal(claws, 42)
    widths.push(box.max.x - box.min.x)
    tips.push(rim / n)
  }
  assert.ok(widths[0] < 8 && widths[0] < widths[1] && widths[1] < widths[2])
  assert.ok(widths[2] > 12 && widths[2] < 14)
  assert.ok(tips[0] > tips[1] && tips[1] > tips[2] && tips[2] > tips[3])
})

test('B79 has no flipped triangles on its tips, folded margins or tubular florets', (t) => {
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3(),
    n = new Vector3()
  for (const bloom of [0, 0.4, 1, 1.3]) {
    const g = branch(t, { bloom }).geometry
    const { position, normal, color } = g.attributes
    assert.ok(g.index.array instanceof Uint16Array)
    assert.ok(g.index.count / 3 < 40000)
    assert.ok(color.array.every((x) => x >= 0 && x <= 1))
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

test('B79 keeps a continuous neck and all disc geometry after pruning and shortening', (t) => {
  const full = branch(t).geometry
  assert.equal(sunflower.leaves, 3)
  const removed = [0, 1, 2]
  const bare = branch(t, { removed }).geometry
  const short = branch(t, { removed, cut: 8 }).geometry
  assert.deepEqual(bare.index.array, short.index.array)
  assert.ok(!bare.attributes.organ.array.includes(2))
  const point = new Vector3(),
    other = new Vector3()
  // The main tube ends at ring twelve. The flower neck starts at ring thirteen.
  for (const g of [full, short]) {
    for (const attr of ['position', 'normal', 'color']) {
      for (let i = 0; i < 7; i++) {
        point.fromBufferAttribute(g.attributes[attr], 12 * 7 + i)
        other.fromBufferAttribute(g.attributes[attr], 13 * 7 + i)
        assert.ok(point.distanceTo(other) < 1e-5)
      }
    }
  }
  let j = 0
  for (let i = 0; i < full.attributes.position.count; i++) {
    const organ = full.attributes.organ.getX(i)
    if (organ === 2) continue
    point.fromBufferAttribute(full.attributes.position, i)
    other.fromBufferAttribute(bare.attributes.position, j)
    assert.ok(point.equals(other))
    if (organ !== 3) {
      other.fromBufferAttribute(short.attributes.position, j)
      other.y += 8
      assert.ok(point.distanceTo(other) < 1e-5)
    }
    j++
  }
  assert.equal(j, bare.attributes.position.count)
})
