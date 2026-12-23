import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { gripPoint, pose, sprig, vase, wrapper } from '../src/garden.js'
import { branch, flowers, initial, leafIds } from '../src/state.js'

function centres(geometry, v) {
  const { organ, uv, position } = geometry.attributes
  const points = []
  for (let i = 0; i < organ.count; i++) {
    if (organ.getX(i) === 2 && uv.getX(i) === 0.5 && uv.getY(i) === v)
      points.push(new Vector3().fromBufferAttribute(position, i))
  }
  return points
}

test('plant attributes cover every vertex, including thumbnails and trimmed stems', () => {
  for (const type of [0, 2, 5]) {
    for (const thumb of [false, true]) {
      const b = { ...branch(11, type), cut: 8 }
      const g = sprig(b, thumb).geometry
      const { position, uv, organ, thickness } = g.attributes
      assert.equal(g.userData.botanical, true)
      assert.equal(g.userData.species, type)
      for (const a of Object.values(g.attributes)) {
        assert.equal(a.count, position.count)
        assert.ok(a.array.every(Number.isFinite))
      }
      assert.ok(g.index.array.every((i) => i < position.count))
      assert.ok(uv.array.every((n) => n >= 0 && n <= 1))
      assert.ok(thickness.array.every((n) => n > 0 && n <= 1))
      assert.ok(organ.array.includes(3))
      assert.equal(organ.array.includes(1), type !== 5)
      assert.equal(organ.array.includes(5), type !== 5)
      assert.equal(organ.array.includes(2), !thumb || type === 5)
    }
  }
})

test('only the three detailed plants opt in, and no surface has a zero normal', () => {
  const meshes = [
    ...flowers.map((_, type) => sprig(branch(type + 1, type))),
    vase(),
    ...wrapper(initial()).children,
  ]
  for (const [i, m] of meshes.entries()) {
    const g = m.geometry
    assert.equal(!!g.attributes.organ, [0, 2, 5].includes(i))
    const n = g.attributes.normal
    for (let j = 0; j < n.count; j++) {
      const length = Math.hypot(n.getX(j), n.getY(j), n.getZ(j))
      assert.ok(Math.abs(length - 1) < 1e-5)
    }
  }
})

test('each trim control removes one intact group without shifting its neighbours', () => {
  for (const type of [0, 2, 5]) {
    const b = { ...branch(3, type), cut: 3.5 }
    const full = centres(sprig(b).geometry, 0.5)
    const size = type === 0 ? 3 : 1
    assert.equal(full.length, size * leafIds(type).length)
    for (const id of leafIds(type)) {
      const reduced = sprig({ ...b, removed: [id] }).geometry
      const expected = full.filter((_, i) => Math.floor(i / size) !== id)
      assert.deepEqual(centres(reduced, 0.5), expected)
    }
    const bare = sprig({ ...b, removed: leafIds(type) }).geometry
    assert.ok(!bare.attributes.organ.array.includes(2))
    assert.ok(bare.attributes.organ.array.includes(3))
    assert.deepEqual(centres(sprig(b).geometry, 0.5), full)
  }
})

test('eucalyptus leaves stay in opposing pairs with alternating node orientation', () => {
  for (const cut of [0, 8]) {
    const g = sprig({ ...branch(7, 5), cut }).geometry
    const bases = centres(g, 0)
    const axes = bases.map((base, i) => {
      const y = flowers[5][2] * (0.37 + 0.12 * Math.floor(i / 2)) - cut
      return base
        .sub(gripPoint(5, y, cut))
        .setY(0)
        .normalize()
    })
    assert.equal(axes.length, 12)
    for (let i = 0; i < axes.length; i += 2) {
      assert.ok(axes[i].dot(axes[i + 1]) < -0.9)
      if (i) assert.ok(Math.abs(axes[i].dot(axes[i - 2])) < 0.36)
    }
  }
})

test('shortened bare stems still intersect both grips at every insertion setting', () => {
  for (const type of [0, 2, 5]) {
    const b = {
      ...branch(11, type, 37, -47, 120, 10, 4, -1),
      cut: 8,
      removed: leafIds(type),
    }
    const mesh = sprig(b)
    for (const hand of [false, true]) {
      for (let depth = 4; depth <= 16; depth += 0.5) {
        const pivot = pose({ ...b, depth }, mesh, hand)
        mesh.updateMatrixWorld()
        const dir = new Vector3(1, 0, 0).applyQuaternion(mesh.quaternion)
        assert.ok(
          new Raycaster(pivot, dir, 0, 0.3).intersectObject(mesh, false).length,
        )
      }
    }
  }
})

test('library camera includes the entire flower head or eucalyptus spray', () => {
  for (const [type, lift, fov] of [
    [0, 0, 20],
    [2, 2, 18],
    [5, -7, 27],
  ]) {
    const mesh = sprig(branch(2, type), true)
    const height = flowers[type][2] + lift
    const camera = new PerspectiveCamera(fov, 1.24, 0.5, 500)
    camera.position.set(0, height + 8, 38)
    camera.lookAt(type === 5 ? 1 : 0, height, 0)
    camera.updateMatrixWorld()
    mesh.updateMatrixWorld()
    const { organ, position } = mesh.geometry.attributes
    const point = new Vector3()
    for (let i = 0; i < organ.count; i++) {
      if (organ.getX(i) !== (type === 5 ? 2 : 1)) continue
      point
        .fromBufferAttribute(position, i)
        .applyMatrix4(mesh.matrixWorld)
        .project(camera)
      assert.ok(Math.abs(point.x) < 1 && Math.abs(point.y) < 1)
    }
  }
})
