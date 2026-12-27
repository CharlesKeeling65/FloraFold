import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selection } from '../src/selection.js'
import { makeTransport } from '../src/transport.js'

test('sparse transport grows, replays, shrinks and regrows without altering dense-grid bytes', () => {
  const rig = { num: 0, world: [0.3, 0.4, 0.8], ev: 0, lights: [] }
  const flower = {
    key: 'flower',
    lane: 0,
    part: 1,
    opacity: 1,
    norm: 1,
    position: new Float32Array([-4, 0, -1, 1, 0, 6, 5, 0, -1]),
    index: new Uint16Array([0, 1, 2]),
    color: new Float32Array(9).fill(1),
    normal: new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]),
  }
  const cloud = []
  for (let y = 2; y < 16; y += 4)
    for (let x = -60; x <= 60; x += 4)
      for (let z = -60; z <= 60; z += 4) cloud.push(x, y, z, 2, 1, 0.3, 0.4)
  const shade = {
    key: 'shade',
    lane: 1,
    cloud: new Float32Array(cloud),
    opacity: 1,
  }

  // Over 3,000 occupied tiles force growth beyond the initial 2,047.
  // Golden front and back bytes are from the 0.8.2 dense solver.
  const dim = [
    87, 93, 124, 87, 93, 124, 87, 93, 124, 87, 93, 124, 87, 92, 124, 87, 92,
    124,
  ]
  const clear = Array(6).fill([90, 100, 133]).flat()
  const run = makeTransport(0)
  const objects = [{ key: 'flower' }, { key: 'shade' }]
  const solve = (sources, n, rig) =>
    Array.from(run({ rig, sources, objects: objects.slice(0, n) })[0])
  assert.deepEqual(solve([flower, shade], 2, rig), dim)
  assert.deepEqual(solve([], 2), dim)
  assert.deepEqual(solve([], 1), clear)
  assert.deepEqual(solve([], 1), clear)
  assert.deepEqual(solve([shade], 2), dim)
})

test('selection only recycles completed equal-size reads, invalidating stale GPU work', async () => {
  const canvas = { width: 3, height: 4 }
  let seq = 0,
    finish,
    started,
    reads = 0
  const begin = new Promise((resolve) => (started = resolve))
  const renderer = {
    shadowMap: {},
    render() {},
    setRenderTarget() {},
    setClearColor() {},
    getContext() {
      return { bindBuffer() {} }
    },
    readRenderTargetPixels(t, x, y, w, h, out) {
      out.fill(++seq)
    },
    readRenderTargetPixelsAsync(t, x, y, w, h, out) {
      reads++
      started()
      return new Promise((resolve) => {
        finish = () => {
          out.fill(88)
          resolve(out)
        }
      })
    },
  }
  const pick = selection(renderer, canvas)
  const draw = () =>
    pick.draw({ traverse() {} }, null, new Map(), { visible: true })
  draw()
  const first = pick.map().pixels
  assert.equal(first[0], 1)
  draw()
  assert.equal(pick.map().pixels, first)
  assert.equal(first[0], 2)
  draw()
  pick.cache()
  pick.cache()
  await begin
  pick.invalidate()
  draw()
  pick.cache()
  const current = pick.map().pixels
  finish()
  await Promise.resolve()
  assert.equal(reads, 1)
  assert.notEqual(first, current)
  assert.equal(current[0], 3)
  assert.equal(pick.map().pixels, current)
  canvas.width = 5
  draw()
  assert.equal(pick.map().pixels.length, 5 * 4 * 4)
})

test('lighting partition keeps face order on both sides of the 16-bit index boundary', () => {
  const rig = { num: 0, world: [1, 1, 1], ev: 0, lights: [] }
  for (const count of [65536, 65537]) {
    const index = new Uint32Array([count - 1, 0, 1, 0, 2, count - 1])
    const g = {
      key: 'large',
      index,
      position: new Float32Array(count * 3),
      normal: new Float32Array(count * 3),
      color: new Float32Array(count * 3),
    }
    const [[whole]] = makeTransport()({ rig, sources: [g], split: 1 })
    assert.equal(whole.index.BYTES_PER_ELEMENT, count === 65536 ? 2 : 4)
    assert.deepEqual(Array.from(whole.index), Array.from(index))
    assert.notEqual(whole.index.buffer, index.buffer)
    const pieces = makeTransport()({ rig, sources: [g], split: 2 })
    for (const [part] of pieces) {
      // Both faces cross the worker boundary. Resolve local and halo IDs.
      const real = Array.from(part.index, (id) =>
        id < part.length ? id + part.start : part.halo[id - part.length],
      )
      assert.deepEqual(real, Array.from(index))
    }
  }
})

test('probe IDs compact only when all occupied cells fit, independently of face indices', () => {
  const rig = { num: 0, world: [1, 1, 1], ev: 0, lights: [] }
  for (const count of [65536, 65537]) {
    const position = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      position[i * 3] = (i & 255) - 128
      position[i * 3 + 1] = (i >> 8) - 128
    }
    const source = {
      position,
      color: new Float32Array(position.length),
      normal: new Int8Array(position.length),
      index: new Uint32Array(),
    }
    const [[piece]] = makeTransport()({ rig, sources: [source], split: 1 })
    assert.equal(piece.ids.BYTES_PER_ELEMENT, count === 65536 ? 2 : 4)
    assert.equal(piece.ids.at(-1), count - 1)
    assert.equal(piece.probes.length / 7, count)
    assert.equal(source.position, position)
  }
})

test('parking releases working targets and forces a complete repaint at the original size', async () => {
  const { motion } = await import('../src/motion.js')
  const { optics } = await import('../src/optics.js')
  const canvas = { width: 390, height: 844 }
  const targets = []
  const renderer = {
    extensions: { has: () => true },
    domElement: canvas,
    shadowMap: {},
    getDrawingBufferSize: (v) => v.set(canvas.width, canvas.height),
    setRenderTarget(t) {
      if (t) targets.push(t)
    },
    render() {},
    setScissorTest() {},
    setClearColor() {},
    readRenderTargetPixels() {},
  }
  const pick = selection(renderer, canvas)
  const preview = motion(renderer, false)
  const paint = optics(renderer, pick.texture)
  const camera = { fov: 30 }
  const c = {
    aperture: 5.6,
    lens: 50,
    focus: 0,
    iso: 100,
    ev: 0,
    light: 5500,
    bg: '#ffffff',
  }
  const scene = { traverse() {} }
  function render() {
    pick.draw(scene, camera, new Map(), { visible: true })
    pick.map()
    preview.render(scene, camera, c, null, null, true)
    paint(scene, camera, c, 0, 1, false, true, null)
  }
  render()
  assert.equal(preview.pixels, 2 * canvas.width * canvas.height)
  assert.equal(pick.bytes, 4 * canvas.width * canvas.height)
  assert.equal(targets.length, 3)
  const first = targets.splice(0)
  assert.equal(first[2].samples, 4)
  assert.ok(first[2].depthTexture)
  preview.reset()
  preview.release()
  pick.release()
  paint.release()
  assert.equal(preview.pixels, 0)
  assert.equal(pick.bytes, 0)
  for (const target of first) assert.equal(target.width * target.height, 1)
  render()
  assert.equal(targets.length, 3)
  for (const [i, target] of targets.entries()) {
    assert.equal(target, first[i])
    assert.equal(target.width, canvas.width)
    assert.equal(target.height, canvas.height)
  }
})
