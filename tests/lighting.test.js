import { test } from 'node:test'
import assert from 'node:assert/strict'
import { runInNewContext } from 'node:vm'
import { BufferAttribute, ShaderLib } from 'three'
import { makeTransport } from '../src/transport.js'
import { transmission } from '../src/botanical.js'
import { liveLight } from '../src/live.js'
import { prepare, target, lightController } from '../src/lighting.js'
import { rig } from '../src/rig.js'
import { initial, branch, flowers } from '../src/state.js'
import { sprig, pose, wrapper } from '../src/garden.js'

const overhead = {
  ambient: [0.15, 0.15, 0.15],
  lights: [{ position: [0, 22, 0], radius: 2, flux: [3, 3, 3] }],
}
const translate = (x, y) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1]
function square(key, side, red = 1, green = 1) {
  return {
    key,
    part: 3,
    opacity: 1,
    position: new Float32Array([
      -side,
      0,
      -side,
      side,
      0,
      -side,
      side,
      0,
      side,
      -side,
      0,
      side,
    ]),
    normal: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
    color: new Float32Array(Array(4).fill([red, green, green]).flat()),
    index: new Uint16Array([0, 2, 1, 0, 3, 2]),
  }
}
const objects = [
  { key: 'paper', matrix: translate(0, 0) },
  { key: 'rose', matrix: translate(0, 4) },
]
const samples = [square('paper', 0.45), square('rose', 6, 1, 0.02)]

test('occluder casts a coloured shadow, then moves away and leaves no residual after removal', () => {
  const run = makeTransport(overhead)
  const [open] = run({ sources: [samples[0]], objects: objects.slice(0, 1) })
  const [dim] = run({ sources: [samples[1]], objects })
  assert.ok(dim[0] < open[0])
  assert.ok(dim[0] > dim[1])
  const [moved] = run({
    sources: [],
    objects: [objects[0], { key: 'rose', matrix: translate(18, 4) }],
  })
  assert.ok(moved[0] > dim[0])
  const [cleared] = run({ sources: [], objects: objects.slice(0, 1) })
  assert.deepEqual(cleared, open)
})

test('cached shadows match fresh lighting after translation, clipping and adding a duplicate', () => {
  const sources = [...samples, square('leaf', 1, 0.1, 0.8)]
  const parallel = [0, 1].map((lane) => makeTransport(rig, lane, 2))
  let first = true
  for (const [x, clip] of [[0], [12], [12], [0, 10], [2, 10], [-5], [0]]) {
    const pose = [
      objects[0],
      { key: 'rose', matrix: translate(x, 4), clip },
      { key: 'leaf', matrix: translate(-3, 7) },
    ]
    if (x === -5) pose.push({ key: 'rose', matrix: translate(4, 2) })
    const reference = makeTransport(rig)({ sources, objects: pose })
    const combined = []
    for (const solve of parallel) {
      solve({ sources: first ? sources : [], objects: pose }).forEach(
        (bytes, i) => {
          assert.equal(combined[i], undefined)
          combined[i] = bytes
        },
      )
    }
    first = false
    assert.deepEqual(combined, reference)
    assert.notEqual(combined[0][0], combined[0][3])
  }
})

test('all trimmed stems receive two-sided light, and pending results never overwrite a newer composition', async () => {
  const targets = flowers.map((_, type) => {
    const stem = branch(type + 1, type)
    stem.cut = 3
    stem.removed = [0]
    const mesh = sprig(stem)
    pose(stem, mesh, false)
    return target(mesh, prepare(mesh, 1))
  })
  const states = []
  const controller = lightController(
    () => {},
    (status) => states.push(status),
  )
  controller.update('first', [targets[0]], false)
  controller.update('moving', [], true)
  controller.update('arranged', targets, false)
  await controller.settle()
  assert.deepEqual(states, ['pending', 'ready'])
  const reference = makeTransport(rig)({
    sources: targets.map((t) => t.source),
    objects: targets.map(({ matrix, source }) => ({ key: source.key, matrix })),
  })
  targets.forEach(({ mesh }, i) => {
    const a = mesh.geometry.attributes
    for (const [name, side] of [
      ['frontLight', 0],
      ['rearLight', 3],
    ]) {
      const attr = a[name]
      assert.equal(attr.count, a.position.count)
      assert.ok(attr.array.some((v) => v > 0))
      assert.ok(
        attr.array.every(
          (value, j) =>
            value === reference[i][6 * Math.floor(j / 3) + side + (j % 3)],
        ),
      )
    }
  })
})

test('paper layers, translucent stock and both ribbon types provide indexed shading surfaces', () => {
  const p = initial(true)
  p.hand = true
  for (const n of [0, 1, 2, 3, 6]) {
    p.layers = Array.from({ length: n }, (_, i) => ({
      color: '#98b5d2',
      mat: i % 3,
    }))
    p.ribbon = n === 0 ? 0 : n === 3 ? 2 : 1
    const group = wrapper(p)
    assert.equal(group.children.length, n + Number(!!p.ribbon))
    group.children.forEach((mesh, i) => {
      const g = prepare(mesh, i < n ? 3 : 4)
      assert.equal(g.opacity, mesh.material.opacity)
      assert.ok(g.index.every((j) => j < g.position.length / 3))
      if (i < n && p.layers[i].mat === 1) assert.ok(g.opacity < 1)
    })
  }
})

test('backlighting follows petal thickness and flips with the real surface', () => {
  // Evaluate the same isolated function that runs in the offline Blob worker.
  const create = runInNewContext('(' + makeTransport.toString() + ')')
  const solve = create(overhead)
  function shade(kind, thickness, flip = false) {
    const face = square('flower', 0.4)
    face.part = 1
    const constant = (value) =>
      new BufferAttribute(new Float32Array(4).fill(value), 1)
    face.transmission = transmission({
      attributes: { organ: constant(kind), thickness: constant(thickness) },
    })
    const matrix = translate(0, 0)
    if (flip) {
      // Rotate around the face diagonal. The measured corner and the
      // triangulation stay in place relative to the sampled hemisphere.
      matrix[0] = matrix[10] = 0
      matrix[2] = matrix[8] = 1
      matrix[5] = -1
    }
    const input = { sources: [face], objects: [{ key: face.key, matrix }] }
    const [bytes] = solve(input)
    assert.deepEqual([...bytes], [...makeTransport(overhead)(input)[0]])
    return [bytes[0], bytes[3]]
  }
  const edge = shade(1, 0.22),
    base = shade(1, 0.62)
  const leaf = shade(2, 0.58),
    stem = shade(3, 1)
  assert.ok(edge[1] > base[1] && base[1] > leaf[1] && leaf[1] > stem[1])
  assert.ok(edge[0] < base[0] && edge[0] > edge[1])
  assert.deepEqual(shade(1, 0.22, true), [edge[1], edge[0]])
})

test('only the three detailed sprigs share the tissue program and texture across live and settled lighting', () => {
  const live = liveLight()
  const programs = new Map()
  let shared
  for (let type = 0; type < flowers.length; type++) {
    const mesh = sprig(branch(1, type))
    const data = prepare(mesh, 1)
    const enabled = [0, 2, 5].includes(type)
    if (enabled) {
      assert.equal(
        data.transmission.length,
        mesh.geometry.attributes.position.count,
      )
      assert.ok(data.transmission.every((v) => v > 0 && v < 128))
    } else assert.equal(data.transmission, undefined)
    for (const moving of [false, true]) {
      if (moving) live.attach(mesh)
      const shader = { ...ShaderLib.standard, uniforms: {} }
      mesh.material.onBeforeCompile(shader)
      const key = mesh.material.customProgramCacheKey()
      const variant = String(enabled) + '/' + moving
      if (programs.has(key)) assert.equal(programs.get(key), variant)
      programs.set(key, variant)
      assert.equal(Boolean(shader.uniforms.tissueMap), enabled)
      assert.equal(Boolean(shader.uniforms.litMix), moving)
      if (enabled) {
        assert.equal(shader.uniforms.species.value, type)
        shared ??= shader.uniforms.tissueMap.value
        assert.equal(shader.uniforms.tissueMap.value, shared)
        assert.ok(shared.generateMipmaps)
      }
    }
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  assert.equal(programs.size, 4)
})
