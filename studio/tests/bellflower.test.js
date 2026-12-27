import assert from 'node:assert/strict'
import test from 'node:test'
import { Triangle, Vector3 } from 'three'
import { bellflower, meshBellflower } from '../src/bellflower.js'

function geometry(t, props = {}) {
  const mesh = meshBellflower(props)
  t.after(() => {
    mesh.geometry.dispose()
    mesh.material.dispose()
  })
  return mesh.geometry
}

test('B80 has six separate bells and three metered buds on continuous pedicels', (t) => {
  const g = geometry(t)
  const { position, organ, thickness, color } = g.attributes
  const { focusHeads, focusRadii } = g.userData
  assert.equal(focusHeads.length, 9)
  assert.equal(focusRadii.length, 9)
  assert.equal(focusRadii.filter((r) => r > 1).length, 6)
  assert.ok(g.index.array instanceof Uint16Array)
  assert.ok(g.index.count / 3 < 32000)
  assert.ok(thickness.array.every((x) => x > 0 && x <= 1))
  assert.ok(color.array.every((x) => x >= 0 && x <= 1))
  const point = (i) => new Vector3().fromBufferAttribute(position, i)
  // Starting at each cup, walk back to the tube's last ring. A detached
  // stalk or a visible gap between ovary and flower would fail here.
  const cups = []
  for (let i = 1; i < position.count; i++) {
    if (organ.getX(i) === 5 && organ.getX(i - 1) === 3) cups.push(i)
  }
  assert.equal(cups.length, 9)
  for (const [i, head] of focusHeads.entries()) {
    for (let j = 0; j < i; j++)
      assert.ok(head.distanceTo(focusHeads[j]) > focusRadii[i] + focusRadii[j])
    const stem = point(cups[i] - 1)
    let calyx = Infinity,
      centre = Infinity
    for (let j = cups[i]; j < (cups[i + 1] ?? position.count); j++) {
      if (organ.getX(j) === 5)
        calyx = Math.min(calyx, stem.distanceTo(point(j)))
      if (organ.getX(j) === 4)
        centre = Math.min(centre, head.distanceTo(point(j)))
    }
    assert.ok(calyx < 0.15)
    assert.ok(centre < focusRadii[i])
  }
})

test('B80 openings maintain all six joined bells, closed UV seams and fixed root rings', (t) => {
  const rest = geometry(t)
  const [[offset, n]] = rest.userData.petalRanges
  const { uv } = rest.attributes
  const cols = Math.round(1 / uv.getX(offset + 1)),
    stride = cols + 1
  const rows = Math.round(1 / uv.getY(offset + stride)),
    size = stride * (rows + 1)
  assert.equal(n, 6 * size)
  const widths = Array(6).fill(0)
  const tri = new Triangle(),
    normal = new Vector3(),
    surface = new Vector3()
  for (const bloom of [0, 0.16, 0.53, 1, 1.3]) {
    const g = geometry(t, { bloom })
    const p = g.attributes.position
    const point = (i) => new Vector3().fromBufferAttribute(p, i)
    assert.deepEqual(g.userData.focusHeads, rest.userData.focusHeads)
    assert.deepEqual(g.index.array, rest.index.array)
    assert.deepEqual(
      p.array.subarray(0, offset * 3),
      rest.attributes.position.array.subarray(0, offset * 3),
    )
    for (let i = 0; i < 6; i++) {
      const root = offset + i * size
      assert.deepEqual(
        p.array.subarray(3 * root, 3 * (root + stride)),
        rest.attributes.position.array.subarray(3 * root, 3 * (root + stride)),
      )
      for (let j = root; j < root + size; j += stride) {
        assert.ok(point(j).equals(point(j + cols)))
      }
      const lip = root + rows * stride
      let diameter = 0
      for (let j = 0; j < cols / 2; j++)
        diameter += point(lip + j).distanceTo(point(lip + j + cols / 2))
      diameter /= cols / 2
      assert.ok(diameter > widths[i])
      widths[i] = diameter
    }
    const faces = g.index.array
    for (let i = 0; i < faces.length; i += 3) {
      if (faces[i] < offset) continue
      tri.a.fromBufferAttribute(p, faces[i])
      tri.b.fromBufferAttribute(p, faces[i + 1])
      tri.c.fromBufferAttribute(p, faces[i + 2])
      assert.ok(tri.getArea() > 1e-6)
      tri.getNormal(surface)
      for (let j = 0; j < 3; j++)
        assert.ok(
          surface.dot(
            normal.fromBufferAttribute(g.attributes.normal, faces[i + j]),
          ) > 0,
        )
    }
  }
})

test('B80 cuts and leaf pruning keep every floral wall, style and bud anchored', (t) => {
  assert.equal(bellflower.leaves, 4)
  const rest = geometry(t)
  const removed = [0, 1, 2, 3]
  const bare = geometry(t, { removed })
  const short = geometry(t, { removed, cut: 8 })
  assert.deepEqual(short.index.array, bare.index.array)
  assert.ok(!bare.attributes.organ.array.includes(2))
  const point = new Vector3(),
    cutPoint = new Vector3()
  let j = 0
  for (let i = 0; i < rest.attributes.position.count; i++) {
    if (rest.attributes.organ.getX(i) === 2) continue
    point.fromBufferAttribute(rest.attributes.position, i)
    assert.ok(
      point.equals(cutPoint.fromBufferAttribute(bare.attributes.position, j)),
    )
    if (j >= 13 * 7) {
      cutPoint.fromBufferAttribute(short.attributes.position, j)
      cutPoint.y += 8
      assert.ok(point.distanceTo(cutPoint) < 5e-6)
    }
    j++
  }
  assert.equal(j, bare.attributes.position.count)
})
