import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Object3D, PerspectiveCamera, Vector3 } from 'three'
import { autofocus } from '../src/autofocus.js'
import { changeForm } from '../src/custom.js'
import { sprig } from '../src/garden.js'
import { arrangeStem } from '../src/placement.js'
import { openProject } from '../src/recipe.js'
import {
  branch,
  flowers,
  history,
  initial,
  serializeProject,
  StaleFocus,
} from '../src/state.js'
import { visibleDepth } from '../src/visibility.js'

test('the closed camera inspector reacquires the new form, never a neighbour', () => {
  const p = initial(true)
  const rose = branch(1, 12)
  p.stems = [rose, branch(2, 7)]
  const cam = new PerspectiveCamera(45, 1, 0.5, 500)
  cam.updateMatrixWorld()
  const meshes = new Map([
    [1, new Object3D()],
    [2, new Object3D()],
  ])
  const pixels = new Uint8Array([1, 31, 64, 255])
  let reads = 0
  const af = autofocus({}, cam, meshes, {
    map() {
      reads++
      return { width: 1, height: 1, pixels, ids: [null, 1, 2] }
    },
  })
  const update = (key, shooting) =>
    af.update(
      p,
      [[1, new Vector3(0, 0, -80), 3]],
      1,
      null,
      key,
      false,
      shooting,
    )
  update('original', true)
  const target = af.best(rose.id).target
  assert.equal(target.type, 12)
  Object.assign(p.camera, { focusMode: 'track', focus: 80, target })
  const stack = history(p)
  changeForm(p, rose, 55)
  update('changed', false)
  assert.equal(reads, 1)
  const found = af.best(rose.id, true)
  assert.equal(found.target.type, 55)
  assert.equal(reads, 2)
  assert.equal(af.best(rose.id, true), found)
  assert.equal(reads, 2)
  Object.assign(p.camera, { focusMode: 'track', target: found.target })
  stack.record(p)
  const read = (doc) => openProject(JSON.parse(serializeProject(doc)))
  assert.deepEqual(read(p), p)
  assert.equal(read(stack.step()).camera.target.type, 12)
  assert.equal(read(stack.step(true)).camera.target.type, 55)
  pixels[0] = 2
  update('occluded', false)
  assert.equal(af.best(rose.id, true), null)
  assert.equal(af.best(rose.id).id, 2)
})

test('repair requires consent and an otherwise valid native file', () => {
  const p = initial(true)
  p.stems = [branch(1, 55)]
  Object.assign(p.camera, {
    focusMode: 'track',
    focus: 123,
    target: { id: 1, type: 12, cut: 0, point: [0, 25, 0] },
  })
  assert.throws(() => serializeProject(p), StaleFocus)
  assert.throws(() => openProject(p), StaleFocus)
  assert.equal(
    openProject(p, () => false),
    null,
  )
  const repaired = openProject(p, () => true)
  assert.notEqual(repaired, p)
  assert.equal(p.camera.target.type, 12)
  assert.deepEqual(repaired.camera, {
    ...p.camera,
    focusMode: 'single',
    target: null,
  })
  assert.deepEqual(
    openProject(JSON.parse(serializeProject(repaired))),
    repaired,
  )
  for (const damage of [
    (d) => d.stems.push(d.stems[0]),
    (d) => (d.camera.target.type = -1),
    (d) => (d.camera.target.point[1] = NaN),
    (d) => (d.camera.pitch = 180),
    (d) => (d.stems[0].depth = 25),
  ]) {
    const broken = structuredClone(p)
    damage(broken)
    let asked = false
    assert.throws(() => openProject(broken, () => (asked = true)))
    assert.equal(asked, false)
    assert.throws(() => serializeProject(broken))
  }
})

test('a deep cut leaves a visible tip on each free stem, including angled and miniature forms', () => {
  const p = initial(true)
  for (const type of flowers.keys()) {
    const b = { ...branch(1, type, 0, 0, 0, 24), cut: 8 }
    const mesh = sprig(b)
    for (const [vessel, tilt] of [
      ['vase', 0],
      ['large', 35],
      ['mini', 65],
    ]) {
      Object.assign(p, { vessel, hand: vessel === 'mini' })
      const pose = { ...b, tilt }
      const depth = visibleDepth(p, pose, mesh.geometry)
      assert.equal(pose.depth, 24)
      assert.ok(depth >= 1 && depth <= 24)
      if (type === 7 && !tilt) {
        assert.equal(depth, 19.2)
        assert.ok(visibleDepth(p, pose, mesh.geometry, 5) < depth)
      }
      if (type === 2 && !tilt) assert.equal(depth, 24)
      arrangeStem({ ...pose, depth }, mesh, p)
      const tip = new Box3().setFromObject(mesh, true).max.y
      assert.ok(tip >= 1.2 * (p.hand ? 0.68 : 1) - 1e-6, [type, vessel, tip])
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
})
