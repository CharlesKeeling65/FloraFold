import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Ray, Triangle, Vector3 } from 'three'
import { grow } from '../src/varieties.js'

// Intersect the actual indexed mesh, independently of the parametric
// surface used to draw the petals. The coordinates are centimetres.
test('each fleck on the oriental lily straddles its own tepal', () => {
  const { geometry: g, material } = grow({ type: 186 })
  try {
    const { position, organ } = g.attributes
    const indices = g.index.array
    const tepals = g.userData.petalRanges.slice(0, 6)
    assert.equal(tepals.length, 6)
    const ray = new Ray(),
      point = new Vector3()
    const vertex = (i) => new Vector3().fromBufferAttribute(position, i)
    for (const [start, count] of tepals) {
      const face = []
      for (let i = 0; i < indices.length; i += 3) {
        if (indices[i] < start || indices[i] >= start + count) continue
        face.push(
          new Triangle(
            vertex(indices[i]),
            vertex(indices[i + 1]),
            vertex(indices[i + 2]),
          ),
        )
      }
      assert(face.length > 0)
      // A fleck consists of six rings with a duplicate closing vertex.
      // Test the segment from its root to its tip against the tepal itself.
      for (let j = 0; j < 56; j++) {
        const base = start + count + 54 * j
        assert.equal(organ.getX(base), 4)
        const a = vertex(base),
          b = vertex(base + 45)
        ray.origin.copy(a)
        ray.direction.subVectors(b, a).normalize()
        assert(a.distanceTo(b) < 0.041, 'raised spot taller than 0.41 mm')
        const hit = face.some(
          ({ a: v0, b: v1, c: v2 }) =>
            ray.intersectTriangle(v0, v1, v2, false, point) &&
            a.distanceToSquared(point) <= a.distanceToSquared(b),
        )
        assert(hit, `detached speck ${j} on tepal ${start}`)
      }
    }
  } finally {
    g.dispose()
    material.dispose()
  }
})

// Limit the most abrupt turn at the rim, measured on actual vertex
// positions. This catches folds doubling back even at fixed vertex counts.
test('both peony tiers keep scalloped rims without sharp reversals', () => {
  const { geometry: g, material } = grow({ type: 196 })
  try {
    const vertex = (i) =>
      new Vector3().fromBufferAttribute(g.attributes.position, i)
    const [guards, crown] = g.userData.petalRanges
    for (const [[start, size], n, m, petals] of [
      [guards, 29, 28, 29],
      [crown, 19, 15, 94],
    ]) {
      assert.equal(size, n * m * petals)
      for (let k = start; k < start + size; k += n * m) {
        const rim = k + n * (m - 1)
        for (let u = 1; u < n - 1; u++) {
          const j = rim + u
          const a = vertex(j).sub(vertex(j - 1))
          const b = vertex(j + 1).sub(vertex(j))
          assert(a.lengthSq() > 1e-8 && b.lengthSq() > 1e-8)
          assert(a.angleTo(b) < Math.PI * 0.4, `abrupt turn at ${j}`)
        }
      }
    }
  } finally {
    g.dispose()
    material.dispose()
  }
})
test('lavender has open flowers and progressively closed buds, all following a cut', () => {
  const fresh = grow({ type: 208 })
  const cut = grow({ type: 208, cut: 5 })
  try {
    const [a, b] = [fresh, cut].map((m) => m.geometry.userData)
    assert.equal(a.focusHeads.length, 22)
    assert.deepEqual(a.focusRadii, b.focusRadii)
    for (const [i, head] of a.focusHeads.entries()) {
      assert(Math.abs(head.y - b.focusHeads[i].y - 5) < 0.02)
    }
    // Open tubes and closed buds have different topology. The top pair
    // of whorls must not become a duplicate of the lower, open flowers.
    const counts = a.petalRanges.map(([, count]) => count)
    const buds = counts.filter((c) => c === 23 * 14).length
    assert(buds >= 10 && buds < counts.length / 2)
    assert(counts.slice(-10).every((c) => c === 23 * 14))
    assert(counts.slice(0, 24).some((c) => c === 37 * 14))
  } finally {
    for (const m of [fresh, cut]) {
      m.geometry.dispose()
      m.material.dispose()
    }
  }
})
