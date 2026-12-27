import test from 'node:test'
import assert from 'node:assert/strict'
import { Triangle, Vector3 } from 'three'
import { ivy, meshIvy } from '../src/ivy.js'

function leaves(g) {
  const { organ, position } = g.attributes
  const groups = []
  for (let i = 0; i < organ.count; i++) {
    if (organ.getX(i) !== 2) continue
    if (organ.getX(i - 1) !== 2) groups.push({ start: i })
    groups.at(-1).end = i + 1
  }
  return groups.map(({ start, end }) =>
    position.array.subarray(start * 3, end * 3),
  )
}

test('ivy trails below the arch and pruning leaves does not regrow a different vine', () => {
  const whole = meshIvy({}).geometry
  const blades = leaves(whole)
  assert.equal(blades.length, ivy.leaves)
  const without = [0, 4, 11]
  const trimmed = meshIvy({ removed: without }).geometry
  assert.deepEqual(
    leaves(trimmed),
    blades.filter((_, i) => !without.includes(i)),
  )
  const bare = meshIvy({ removed: blades.map((_, i) => i) }).geometry
  assert.ok(bare.attributes.organ.array.every((kind) => kind === 3))
  // The oblique container clipping plane must never reach a trailing leaf.
  const points = whole.attributes.position
  for (let v = 13 * 7; v < points.count; v++) {
    assert.ok(0.75 * points.getX(v) + points.getY(v) > 15)
  }
  const stalk = bare.attributes.position
  assert.deepEqual(
    stalk.array,
    whole.attributes.position.array.subarray(0, stalk.array.length),
  )
  bare.computeBoundingBox()
  const tip = new Vector3().fromBufferAttribute(stalk, stalk.count - 1)
  assert.ok(tip.x > 10 && bare.boundingBox.max.y - tip.y > 15)
  const shortened = leaves(meshIvy({ cut: 8 }).geometry)
  for (const [i, blade] of blades.entries()) {
    assert.ok(
      blade.every(
        (n, j) => Math.abs(n - shortened[i][j] - (j % 3 === 1 ? 8 : 0)) < 1e-5,
      ),
    )
  }
})

test('every lobe has consistent winding through its petiole, sinus and veins', () => {
  const g = meshIvy({}).geometry
  const { position, normal, organ } = g.attributes
  const normals = []
  const tmp = new Vector3()
  for (let i = 0; i < organ.count; i++) {
    if (organ.getX(i) !== 2) continue
    if (organ.getX(i - 1) !== 2) normals[i] = new Vector3()
    else normals[i] = normals[i - 1]
    normals[i].add(tmp.fromBufferAttribute(normal, i))
  }
  const tri = new Triangle()
  const faces = g.index.array
  for (let i = 0; i < faces.length; i += 3) {
    const mean = normals[faces[i]]
    if (!mean) continue
    tri.a.fromBufferAttribute(position, faces[i])
    tri.b.fromBufferAttribute(position, faces[i + 1])
    tri.c.fromBufferAttribute(position, faces[i + 2])
    assert.ok(
      tri.getNormal(tmp).dot(mean) > 0,
      'reversed or collapsed triangle ' + i / 3,
    )
  }
})
