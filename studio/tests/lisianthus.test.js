import test from 'node:test'
import assert from 'node:assert/strict'
import { Triangle, Vector3 } from 'three'
import { lisianthus, meshLisianthus } from '../src/lisianthus.js'

function geometry(t, branch = {}) {
  const m = meshLisianthus(branch)
  t.after(() => {
    m.geometry.dispose()
    m.material.dispose()
  })
  return m.geometry
}

test('B82 carries two distinct cups and two developing buds on joined pedicels', (t) => {
  const g = geometry(t)
  const { focusHeads, focusRadii, petalRanges } = g.userData
  const { position, color, thickness, organ } = g.attributes
  assert.equal(focusHeads.length, 4)
  assert.equal(focusRadii.filter((r) => r > 1).length, 2)
  assert.ok(g.index.array instanceof Uint16Array)
  assert.ok(g.index.count / 3 < 47000)
  assert.ok(color.array.every((c) => c >= 0 && c <= 1))
  assert.ok(thickness.array.every((c) => c > 0 && c <= 1))

  const bases = []
  const point = (i) => new Vector3().fromBufferAttribute(position, i)
  for (let i = 1; i < organ.count; i++) {
    if (organ.getX(i - 1) === 3 && organ.getX(i) === 5) bases.push(i)
  }
  assert.equal(bases.length, 4)
  for (const [i, base] of bases.entries()) {
    const end = point(base - 1)
    let gap = Infinity,
      centre = Infinity
    for (let j = base; j < (bases[i + 1] ?? petalRanges[0][0]); j++) {
      if (organ.getX(j) === 5) gap = Math.min(gap, point(j).distanceTo(end))
      if (organ.getX(j) === 4)
        centre = Math.min(centre, point(j).distanceTo(focusHeads[i]))
    }
    assert.ok(gap < 0.12)
    assert.ok(centre < focusRadii[i])
    for (let j = 0; j < i; j++) {
      assert.ok(
        focusHeads[i].distanceTo(focusHeads[j]) > focusRadii[i] + focusRadii[j],
      )
    }
  }
})

test('B82 opens both whorled cups in place without folding the thin lips inside out', (t) => {
  const rest = geometry(t)
  const [[offset, n]] = rest.userData.petalRanges
  const uv = rest.attributes.uv
  const stride = Math.round(1 / uv.getX(offset + 1)) + 1
  const rows = Math.round(1 / uv.getY(offset + stride))
  const size = stride * (rows + 1)
  assert.equal(n, 23 * size)
  const tri = new Triangle(),
    face = new Vector3(),
    normal = new Vector3()
  const previous = [0, 0]
  for (const bloom of [0, 0.21, 0.53, 0.78, 1, 1.3]) {
    const g = geometry(t, { bloom })
    const p = g.attributes.position
    const reference = rest.attributes.position.array
    assert.deepEqual(g.userData.focusHeads, rest.userData.focusHeads)
    assert.deepEqual(g.index.array, rest.index.array)
    assert.deepEqual(
      p.array.subarray(0, offset * 3),
      reference.subarray(0, offset * 3),
    )
    const diameters = [0, 0]
    // Five outer lobes and five inner ones on both flowers. The main
    // flower has an extra innermost tier of three short petals.
    for (let j = 0; j < 23; j++) {
      const base = offset + size * j
      assert.deepEqual(
        p.array.subarray(base * 3, (base + stride) * 3),
        reference.subarray(base * 3, (base + stride) * 3),
      )
      if ((j >= 5 && j < 13) || j >= 18) continue
      const a = base + rows * stride + Math.floor(stride / 2)
      const b = a + size * (j % 13 < 3 ? 2 : -3)
      diameters[Number(j >= 13)] +=
        tri.a
          .fromBufferAttribute(p, a)
          .distanceTo(tri.b.fromBufferAttribute(p, b)) / 5
    }
    for (let i = 0; i < 2; i++) {
      assert.ok(diameters[i] > previous[i])
      previous[i] = diameters[i]
    }
    if (bloom === 1) assert.ok(diameters[0] > diameters[1] + 1)
    const faces = g.index.array
    for (let i = 0; i < faces.length; i += 3) {
      if (faces[i] < offset) continue
      tri.a.fromBufferAttribute(p, faces[i])
      tri.b.fromBufferAttribute(p, faces[i + 1])
      tri.c.fromBufferAttribute(p, faces[i + 2])
      assert.ok(tri.getArea() > 1e-6)
      tri.getNormal(face)
      for (let j = 0; j < 3; j++)
        assert.ok(
          face.dot(
            normal.fromBufferAttribute(g.attributes.normal, faces[i + j]),
          ) > 0,
        )
    }
  }
})

test('B82 prunes each leaf independently and shortening preserves all four flowering shoots', (t) => {
  const rest = geometry(t)
  const removed = []
  let count = rest.attributes.position.count
  assert.equal(lisianthus.leaves, 6)
  for (let i = 0; i < lisianthus.leaves; i++) {
    removed.push(i)
    const bare = geometry(t, { removed })
    assert.ok(bare.attributes.position.count < count)
    count = bare.attributes.position.count
    assert.deepEqual(bare.userData.focusHeads, rest.userData.focusHeads)
    if (i === lisianthus.leaves - 1)
      assert.ok(!bare.attributes.organ.array.includes(2))
  }
  const short = geometry(t, { removed, cut: 8 })
  const p = new Vector3(),
    q = new Vector3()
  let j = 0,
    shaft = true
  for (let i = 0; i < rest.attributes.position.count; i++) {
    if (rest.attributes.organ.getX(i) === 2) {
      shaft = false
      continue
    }
    if (!shaft) {
      p.fromBufferAttribute(rest.attributes.position, i)
      q.fromBufferAttribute(short.attributes.position, j)
      q.y += 8
      assert.ok(p.distanceTo(q) < 5e-6)
    }
    j++
  }
  assert.equal(j, short.attributes.position.count)
})
