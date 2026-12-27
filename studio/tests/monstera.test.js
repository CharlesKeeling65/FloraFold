import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, PlaneGeometry, Raycaster, Vector3 } from 'three'
import { monstera, meshMonstera } from '../src/monstera.js'

function leaf(t, cut = 0) {
  const m = meshMonstera({ cut })
  t.after(() => {
    m.geometry.dispose()
    m.material.dispose()
  })
  assert.ok(m.geometry.index.array instanceof Uint16Array)
  assert.ok(m.geometry.index.count / 3 < 25000)
  return m
}

test('B78 has one intact blade and nine real, pick-through fenestrations', (t) => {
  const m = leaf(t)
  const { position, normal, organ } = m.geometry.attributes
  const index = m.geometry.index.array
  const boundary = new Map()
  // Interior edges are present twice with opposite winding. Every boundary
  // vertex must have just one successor and every walk must close.
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  for (let i = 0; i < index.length; i += 3) {
    if (organ.getX(index[i]) !== 2) continue
    a.fromBufferAttribute(position, index[i])
    b.fromBufferAttribute(position, index[i + 1])
    c.fromBufferAttribute(position, index[i + 2])
    assert.ok(b.sub(a).cross(c.sub(a)).z > 0)
    for (let j = 0; j < 3; j++) {
      const u = index[i + j],
        v = index[i + ((j + 1) % 3)]
      if (!boundary.delete(v + ',' + u)) {
        assert.ok(!boundary.has(u + ',' + v))
        boundary.set(u + ',' + v, [u, v])
      }
    }
  }
  const next = new Map(boundary.values())
  assert.equal(next.size, boundary.size)
  const sheet = new Mesh(new PlaneGeometry(50, 50))
  sheet.position.set(0, 25, -12)
  sheet.updateMatrixWorld()
  t.after(() => {
    sheet.geometry.dispose()
    sheet.material.dispose()
  })
  const ray = new Raycaster()
  const hit = (x, y) => {
    ray.set(new Vector3(x, y, 25), new Vector3(0, 0, -1))
    return ray.intersectObjects([m, sheet])[0]?.object
  }
  let holes = 0,
    outline = 0
  while (next.size) {
    const start = next.keys().next().value
    let v = start,
      count = 0,
      area = 0
    const center = new Vector3()
    do {
      const w = next.get(v)
      assert.ok(next.delete(v))
      a.fromBufferAttribute(position, v)
      b.fromBufferAttribute(position, w)
      center.add(a)
      area += a.x * b.y - b.x * a.y
      v = w
      count++
    } while (v !== start)
    center.divideScalar(count)
    if (area > 0) {
      outline++
      assert.ok(area > 300)
    } else {
      assert.ok(area < -0.1)
      assert.equal(hit(center.x, center.y), sheet)
      holes++
    }
  }
  assert.equal(holes, 9)
  assert.equal(outline, 1)
  assert.equal(hit(0, 29), m)
  assert.equal(m.material.transparent, false)
  for (let i = 0; i < normal.count; i++)
    assert.ok(Math.abs(a.fromBufferAttribute(normal, i).length() - 1) < 1e-5)
})

test('shortening a B78 petiole moves the whole unprunable blade, with no detached roots', (t) => {
  assert.equal(monstera.leaves, 0)
  const whole = leaf(t).geometry,
    short = leaf(t, 8).geometry
  const { position, organ } = whole.attributes
  const first = organ.array.indexOf(2)
  assert.equal(first, 13 * 7)
  assert.deepEqual(whole.index.array, short.index.array)
  assert.deepEqual(whole.userData.focusHeads, [])
  assert.ok(organ.array.subarray(first).every((tag) => tag === 2))
  const end = new Vector3(),
    p = new Vector3()
  for (let i = first - 7; i < first - 1; i++)
    end.add(p.fromBufferAttribute(position, i))
  end.divideScalar(6)
  let root = Infinity
  for (let i = first; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    root = Math.min(root, p.distanceTo(end))
    p.y -= 8
    assert.ok(
      p.distanceTo(
        new Vector3().fromBufferAttribute(short.attributes.position, i),
      ) < 1e-5,
    )
  }
  assert.ok(root < 0.15)
  whole.computeBoundingBox()
  const size = whole.boundingBox.getSize(new Vector3())
  assert.ok(size.x > 16 && size.x < 20 && size.y > 37 && size.y < 39)
  assert.ok(size.z > 4)
})
