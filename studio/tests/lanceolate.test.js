import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Triangle, Vector3 } from 'three'
import { gripPoint, sprig } from '../../src/garden.js'
import { lanceolate, meshLanceolate } from '../src/lanceolate.js'

// A contiguous petiole and blade are removed together by one trim action.
function groups(g) {
  const { position, organ } = g.attributes
  const parts = [0]
  for (let i = 1; i < position.count; i++) {
    if (organ.getX(i) === 2 && organ.getX(i - 1) === 3) {
      let j = i
      while (j > 0 && organ.getX(j - 1) === 3) j--
      // The leading 13 six-sided tube rings are the shared stem.
      parts.push(Math.max(13 * 7, j))
    }
  }
  return parts.map((start, i) =>
    position.array.subarray(start * 3, (parts[i + 1] ?? position.count) * 3),
  )
}

test('B77 and B05 share the same trimmed grip, petiole nodes and branch scale', () => {
  for (const [id, cut] of [
    [1, 0],
    [6, 3.5],
    [29, 8],
  ]) {
    const b = { id, cut, removed: [] }
    const round = sprig({ ...b, type: 5 }).geometry
    const pointed = meshLanceolate(b).geometry
    const [stem, ...blades] = groups(pointed)
    const [reference] = groups(round)
    assert.deepEqual(stem, reference)
    assert.equal(blades.length, 12)
    for (const [i, blade] of blades.entries()) {
      const root = new Vector3()
      for (let j = 0; j < 6; j++)
        root.add(new Vector3().fromArray(blade, j * 3))
      root.divideScalar(6)
      const y = lanceolate.height * (0.37 + 0.12 * (i >> 1)) - cut
      assert.ok(root.distanceTo(gripPoint(5, y, cut)) < 1e-5)
    }
    round.computeBoundingBox()
    pointed.computeBoundingBox()
    const a = round.boundingBox.getSize(new Vector3())
    const b77 = pointed.boundingBox.getSize(new Vector3())
    assert.ok(Math.abs(b77.y - a.y) < 1)
    assert.ok(b77.x < 1.25 * a.x && b77.z < 1.25 * a.z)
  }
})

test('cutting any B77 leaf leaves every other group byte-exact', () => {
  const whole = groups(meshLanceolate({}).geometry)
  const ids = Array.from({ length: lanceolate.leaves }, (_, i) => i)
  for (const removed of [...ids.map((i) => [i]), [1, 2, 9], ids]) {
    const rest = groups(meshLanceolate({ removed }).geometry)
    assert.deepEqual(
      rest,
      whole.filter((_, i) => !removed.includes(i - 1)),
    )
  }
})

test('B77 has a stable two-sided surface across the folded margins and tip', () => {
  const g = meshLanceolate({ id: 3 }).geometry
  assert.deepEqual(g.userData.focusHeads, [])
  assert.ok(g.index.array instanceof Uint16Array)
  assert.ok(g.index.count / 3 < 16000)
  const { position, normal, thickness } = g.attributes
  assert.ok(thickness.array.every((x) => x > 0 && x <= 1))
  const v = new Vector3(),
    n = new Vector3(),
    tri = new Triangle()
  const faces = g.index.array
  for (let i = 0; i < faces.length; i += 3) {
    tri.a.fromBufferAttribute(position, faces[i])
    tri.b.fromBufferAttribute(position, faces[i + 1])
    tri.c.fromBufferAttribute(position, faces[i + 2])
    tri.getNormal(n)
    for (let j = 0; j < 3; j++)
      assert.ok(n.dot(v.fromBufferAttribute(normal, faces[i + j])) > 0)
  }
})

test('the lowest pair droops, the shoot points up and individual blades stay clear', () => {
  for (const id of [1, 8, 19]) {
    const g = meshLanceolate({ id }).geometry
    const { position, organ, uv } = g.attributes
    const boxes = []
    let start
    for (let i = 0; i < organ.count; i++) {
      if (organ.getX(i) !== 2) continue
      if (organ.getX(i - 1) !== 2) start = i
      if (organ.getX(i + 1) === 2) continue
      let cols = 1
      while (uv.getY(start + cols) === 0) cols++
      const middle = Math.floor(cols / 2)
      const dy = position.getY(i - middle) - position.getY(start + middle)
      if (boxes.length < 2) assert.ok(dy < 0)
      if (boxes.length >= 10) assert.ok(dy > 0)
      const blade = new Box3().setFromArray(
        position.array.subarray(3 * start, 3 * (i + 1)),
      )
      assert.ok(boxes.every((other) => !blade.intersectsBox(other)))
      boxes.push(blade)
    }
    assert.equal(boxes.length, 12)
  }
})
