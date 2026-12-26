import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeTransport } from '../src/transport.js'
import { prepare, fittedWrap } from '../src/lighting.js'
import { initial, check, branch } from '../src/state.js'
import { demos } from '../src/arrangements.js'
import { sprig } from '../src/garden.js'
import { examples, editExample } from '../src/edits.js'

const rig = {
  num: 0,
  world: [0.15, 0.15, 0.15],
  ev: 0,
  lights: [
    {
      shape: 'DISK',
      size: 4,
      pos: [0, 22, 0],
      power: 76,
      color: [1, 1, 1],
      rot: [
        [1, 0, 0],
        [0, 0, 1],
        [0, -1, 0],
      ],
    },
  ],
}
const translate = (x, y) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, 0, 1]
function square(key, lane, side, red = 1, green = 1) {
  return {
    key,
    lane,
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
    norm: 1,
    color: new Float32Array(Array(4).fill([red, green, green]).flat()),
    index: new Uint16Array([0, 2, 1, 0, 3, 2]),
  }
}
const objects = [
  { key: 'paper', matrix: translate(0, 0) },
  { key: 'rose', matrix: translate(0, 4) },
]
const samples = [square('paper', 0, 0.45), square('rose', 1, 6, 1, 0.02)]

test('occluder casts a coloured shadow, then moves away and leaves no residual after removal', () => {
  const run = makeTransport()
  const [open] = run({ rig, sources: samples, objects: objects.slice(0, 1) })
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

test('worker partition and a single worker give identical light on both sides', () => {
  const job = { rig, sources: samples, objects }
  const expected = makeTransport()(job)
  for (const lane of [0, 1]) {
    const actual = makeTransport(lane)(job)
    assert.deepEqual(actual[lane], expected[lane])
    assert.equal(actual[1 - lane], undefined)
  }
  assert.ok(expected[0][0] !== expected[0][3])
})

test('each archived pose has a matching independent light field, including trimmed leaf groups', () => {
  for (const doc of demos) {
    const p = initial(false, doc.num)
    for (const [i, b] of p.stems.entries()) {
      if (doc.stems[i].leaves) b.removed = [0]
      const mesh = sprig(b)
      const g = prepare(mesh, doc, i + 1, b)
      assert.equal(g.solo.length, 6 * mesh.geometry.attributes.position.count)
      assert.equal(g.solo.length, g.baked.length)
      assert.notDeepEqual(g.solo, g.baked)
    }
  }
  for (const t of [6, 7, 8]) {
    const b = branch(1, t)
    if (t !== 8) b.removed = [0]
    const m = sprig(b)
    assert.equal(
      prepare(m, null, undefined, b).solo.length,
      6 * m.geometry.attributes.position.count,
    )
  }
})

test('all patterns accept one to six sheets, no paper, translucent sheets and both types of ribbons', () => {
  for (const doc of demos) {
    const p = initial(false, doc.num)
    p.originalWrap = false
    for (const n of [0, 1, 2, 3, 6]) {
      p.layers = Array.from({ length: n }, (_, i) => ({
        color: '#98b5d2',
        mat: i % 3,
      }))
      p.ribbon = n === 0 ? 0 : n === 3 ? 2 : 1
      const group = fittedWrap(p, doc)
      assert.equal(group.children.length, n + Number(!!p.ribbon))
      group.traverse((m) => {
        if (!m.isMesh) return
        const g = prepare(m, doc, undefined, null, 3)
        if (g.solo) assert.equal(g.solo.length, 2 * g.position.length)
        assert.ok(g.index.every((i) => i < g.position.length / 3))
      })
      assert.deepEqual(check(structuredClone(p)), p)
    }
  }
})
test('all comparison presets are editable. Old custom sleeves open with the rolled paper selected', () => {
  for (const { key } of examples) {
    const state = editExample(key)
    assert.deepEqual(check(JSON.parse(JSON.stringify(state))), state)
  }
  const p = editExample('wrap')
  delete p.wrapShape
  assert.equal(check(p).wrapShape, 'roll')
})

test('distributed lighting matches unsplit rendering across shared triangles, moved and duplicate stems', () => {
  const sources = samples.map((g, i) => ({
    ...g,
    normal: Int8Array.from(g.normal, (x) => x * 127),
    norm: 1 / 127,
    solo: new Uint8Array(24).fill(140 + i),
    baked: new Uint8Array(24).fill(132 + i),
  }))
  const reference = objects.map(({ key }) => ({ key }))
  const whole = makeTransport()
  const next = [
    objects[0],
    { key: 'rose', matrix: translate(4, 4) },
    { key: 'rose', matrix: translate(1, 2) },
  ]
  const full = whole({ rig, sources, reference, objects })
  const edited = whole({ sources: [], objects: next })
  // One copy of the same source bends, its sibling retains the rest field.
  const elastic = {
    cx: 0,
    cy: 0,
    cz: 0,
    n: 5,
    step: 4,
    count: 4,
    values: Float32Array.from({ length: 125 }, (_, i) => 0.22 + 0.05 * (i % 5)),
  }
  const pressed = [objects[0], { ...objects[1], elastic }]
  const flexed = whole({ sources: [], objects: pressed })
  assert.notDeepEqual(flexed, full)
  assert.deepEqual(whole({ sources: [], objects }), full)
  for (const lanes of [2, 3, 12]) {
    const jobs = makeTransport()({ rig, sources, split: lanes })
    const workers = jobs.map((sources, i) => {
      const run = makeTransport(i)
      run({ rig, sources, reference })
      return run
    })
    for (const [pose, truth] of [
      [objects, full],
      [next, edited],
      [pressed, flexed],
      [objects, full],
    ]) {
      const combined = truth.map((a) => new Uint8Array(a.length))
      const count = truth.map(() => 0)
      workers.forEach((worker, i) => {
        worker({ sources: [], objects: pose }).forEach((a, j) => {
          const piece = jobs[i].find((part) => part.key === pose[j].key)
          combined[j].set(a, 6 * piece.start)
          count[j] += a.length
        })
      })
      assert.deepEqual(
        count,
        truth.map((a) => a.length),
      )
      assert.deepEqual(combined, truth)
    }
  }
})

test('cached rays and footprint updates agree with uncached lighting through repeated edits', () => {
  const sources = [
    square('paper', 0, 7),
    square('rose', 1, 1, 1, 0.08),
    square('other', 0, 3, 0.12, 1),
  ]
  const jobs = makeTransport()({ rig, sources, split: 3 })
  const workers = jobs.map((part, i) => {
    const run = makeTransport(i)
    run({ rig, sources: part })
    return run
  })
  for (const [x, clip] of [
    [0],
    [1],
    [12],
    [12],
    [-2],
    [0, 10],
    [2, 10],
    [3, 0],
    [-5],
    [0],
  ]) {
    const pose = [
      objects[0],
      { key: 'rose', matrix: translate(x, 2), clip },
      { key: 'other', matrix: translate(-5, 6) },
    ]
    const full = makeTransport()({ rig, sources, objects: pose })
    const combined = full.map((bytes) => new Uint8Array(bytes.length))
    for (const worker of workers) {
      const offsets = []
      worker({ sources: [], objects: pose, offsets }).forEach((bytes, j) =>
        combined[j].set(bytes, offsets[j] * 6),
      )
    }
    assert.deepEqual(combined, full)
  }
})

test('appends, removals and changes of caster slots retain exact per-side bytes', () => {
  const sources = [
    ...samples,
    square('buds', 0, 4, 0.22, 0.42),
    square('leaf', 0, 5, 0.35, 1),
  ]
  const jobs = makeTransport()({ rig, sources, split: 2 })
  const workers = jobs.map((_, i) => makeTransport(i))
  let prev = []
  for (const pose of [
    objects,
    [...objects, { key: 'buds', matrix: translate(3, 1) }],
    [...objects, { key: 'leaf', matrix: translate(1, 2) }],
    [objects[0], { key: 'leaf', matrix: translate(1, 2) }, objects[1]],
    objects.slice(0, 1),
    objects,
  ]) {
    const keys = pose.map((t) => t.key)
    const full = makeTransport()({ rig, sources, objects: pose })
    const combined = full.map((bytes) => new Uint8Array(bytes.length))
    workers.forEach((run, lane) => {
      const offsets = []
      const added = jobs[lane].filter(
        (g) => keys.includes(g.key) && !prev.includes(g.key),
      )
      run({
        rig: prev.length ? undefined : rig,
        sources: added,
        objects: pose,
        offsets,
      }).forEach((bytes, j) => combined[j].set(bytes, offsets[j] * 6))
    })
    assert.deepEqual(combined, full)
    prev = keys
  }
})
