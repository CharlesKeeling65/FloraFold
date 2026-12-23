import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Quaternion, Vector3 } from 'three'
import { gardenRose, tulip } from '../src/blooms.js'
import { flowers } from '../src/state.js'

const up = new Vector3(0, 1, 0)
function surfaces(make, seed, origin = new Vector3(), axis = up, scale = 1) {
  const patches = []
  const surface = {
    patch(n, m, at, kind) {
      patches.push({ n, m, at, kind })
    },
  }
  make(
    surface,
    origin,
    axis,
    scale,
    seed,
    flowers[make === gardenRose ? 0 : 2][4],
  )
  return patches
}
const radius = (p) => Math.hypot(p.x, p.z)
const centre = (patch, v) => patch.at(0.5, v)[0]

test('petal grids stay finite, nondegenerate and within the original stem scale', () => {
  const a = new Vector3(),
    b = new Vector3()
  for (const make of [gardenRose, tulip])
    for (const seed of [1.37, 4.71, 31]) {
      let reach = 0,
        top = -Infinity,
        bottom = Infinity,
        faces = 0
      for (const { n, m, at } of surfaces(make, seed)) {
        faces += n * m * 2
        const points = []
        for (let j = 0; j <= m; j++)
          for (let i = 0; i <= n; i++) {
            const [p, c, depth] = at(i / n, j / m)
            assert.ok(c.toArray().every((v) => v >= 0 && v <= 1))
            assert.ok(depth > 0 && depth <= 1)
            reach = Math.max(reach, radius(p))
            top = Math.max(top, p.y)
            bottom = Math.min(bottom, p.y)
            const k = points.length
            if (i && j) {
              const corner = points[k - n - 2]
              for (const other of [points[k - n - 1], points[k - 1]]) {
                a.subVectors(other, corner)
                b.subVectors(p, corner)
                assert.ok(a.cross(b).lengthSq() > 1e-14)
              }
            }
            points.push(p)
          }
      }
      if (make === gardenRose) {
        assert.ok(
          reach > 4.8 && reach < 6.15 && bottom < -0.5 && top > 4 && top < 5,
        )
        assert.ok(faces < 18000)
      } else {
        assert.ok(
          reach > 2.9 && reach < 3.5 && bottom <= 0 && top > 6 && top < 7,
        )
        assert.ok(faces < 10000)
      }
    }
})

test('inner rose petals tuck inward while the outer petals turn back', () => {
  const petals = surfaces(gardenRose, 1.37).filter((p) => p.kind === 1)
  assert.ok(
    petals.some(
      (p) =>
        radius(centre(p, 1)) < radius(centre(p, 0.5)) && centre(p, 1).y > 3.8,
    ),
  )
  assert.ok(
    petals.some(
      (p) => radius(centre(p, 1)) > 4 && centre(p, 1).y < centre(p, 0.85).y,
    ),
  )
})

test('two alternating whorls enclose the tulip centre', () => {
  const patches = surfaces(tulip, 1.37)
  const tepals = patches.filter((p) => p.kind === 1)
  assert.equal(tepals.length, 6)
  const middle = tepals.map((p) => radius(centre(p, 0.5)))
  for (let i = 0; i < 6; i += 2) assert.ok(middle[i] > middle[i + 1])
  const tips = tepals.map((p) => centre(p, 1).y)
  assert.ok(Math.max(...tips) - Math.min(...tips) > 0.4)
  const core = patches.filter((p) => p.kind === 4)
  assert.ok(core.length > 0 && core.every((p) => radius(centre(p, 0.5)) < 1.2))
})

test('rebuilding a saved pose transforms all petal and centre samples as one flower', () => {
  const axis = new Vector3(0.1, 1, 0.63)
  const origin = new Vector3(-2, 34, 1)
  const rotation = new Quaternion().setFromUnitVectors(
    up,
    axis.clone().normalize(),
  )
  for (const make of [gardenRose, tulip]) {
    const local = surfaces(make, 3.22)
    const placed = surfaces(make, 3.22, origin, axis, 0.8)
    local.forEach(({ at }, i) => {
      const [p, c] = at(0.7, 0.8)
      const [q, tint] = placed[i].at(0.7, 0.8)
      assert.ok(
        p
          .multiplyScalar(0.8)
          .applyQuaternion(rotation)
          .add(origin)
          .distanceTo(q) < 1e-10,
      )
      assert.deepEqual(c, tint)
    })
  }
  assert.deepEqual(axis.toArray(), [0.1, 1, 0.63])
  assert.deepEqual(origin.toArray(), [-2, 34, 1])
})
