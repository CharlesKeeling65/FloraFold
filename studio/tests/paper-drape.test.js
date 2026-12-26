import test from 'node:test'
import assert from 'node:assert/strict'
import { branch, initial, check } from '../src/state.js'
import { sprig } from '../src/garden.js'
import { holderFor, refitWrap, shapeWrap } from '../src/containers.js'
import { fitPaper } from '../src/paper-fit.js'

function project(vessel = 'vase') {
  const b = branch(6, 55, 29.5, -28.2, 18, 7.5)
  return { ...initial(true), vessel, hand: true, stems: [b] }
}

function sheets(group) {
  const result = []
  group.traverse((m) => {
    if (!m.isMesh) return
    const { position, normal } = m.geometry.attributes
    for (const { array } of [position, normal]) {
      assert.ok(array.every(Number.isFinite))
      result.push(Buffer.from(new Uint8Array(array.buffer)))
    }
  })
  return result
}

test('local paper clearance leaves the rose pose and high edge intact, including on a mini wrap', () => {
  for (const vessel of ['vase', 'mini']) {
    const p = project(vessel)
    const b = p.stems[0]
    const mesh = sprig(b)
    const source = mesh.geometry.attributes.position.array.slice()
    const saved = structuredClone(p)
    const fit = fitPaper(p, () => mesh)
    assert.equal(fit.drape, true)
    assert.equal(fit.blocked, false)
    assert.deepEqual(p, saved)
    const original = { ...p, spread: fit.spread }
    const fitted = { ...original, drape: true }
    const holder = holderFor(original)
    const reference = sheets(holder)
    const sheet =
      holder.children[p.layers.length - 1].geometry.attributes.position
    const before = sheet.array.slice()
    refitWrap(holder, fitted, () => mesh)
    const after = sheets(holder)
    const scale = vessel === 'mini' ? 0.68 : 1
    let displaced = 0
    let high = 0
    for (let i = 0; i < before.length; i += 3) {
      if (before[i + 1] > 18 * scale) {
        high++
        for (let d = 0; d < 3; d++)
          assert.equal(before[i + d], sheet.array[i + d])
      } else if (before[i + 1] - sheet.array[i + 1] > scale) displaced++
    }
    assert.ok(displaced && high)
    const restored = check(JSON.parse(JSON.stringify(fitted)))
    assert.deepEqual(sheets(holderFor(restored)), after)
    shapeWrap(holder, { ...fitted, spread: 1.68 })
    refitWrap(holder, original, () => mesh)
    assert.deepEqual(sheets(holder), reference)
    refitWrap(holder, fitted, () => mesh)
    assert.deepEqual(sheets(holder), after)
    assert.deepEqual(mesh.geometry.attributes.position.array, source)
    assert.deepEqual(p, saved)
  }
})

test('contact uses the uncompressed stem and tolerates no new project payload except the drape flag', () => {
  const p = project()
  const mesh = sprig(p.stems[0])
  const a = mesh.geometry.attributes.position
  const neutral = a.array.slice()
  mesh.geometry.userData.neutral = { position: neutral }
  a.array.fill(0)
  a.needsUpdate = true
  const fit = fitPaper(p, () => mesh)
  assert.equal(fit.drape, true)
  assert.equal(fit.blocked, false)
  assert.ok(a.array.every((v) => v === 0))
  assert.ok(neutral.some((v) => v !== 0))
  assert.throws(() => check({ ...p, drape: [1, 2] }))
  assert.throws(() => check({ ...p, drape: true, layers: [] }))
  assert.throws(() => check({ ...p, drape: true, hand: false }))
  assert.equal(check(p).drape, undefined)
})

test('the cuff follows the folded wrap without shortening the skirt or shearing the bow', () => {
  for (const topology of ['roll', 'fold']) {
    const p = { ...project(), wrapShape: topology }
    const mesh = sprig(p.stems[0])
    const get = () => mesh
    const fit = fitPaper(p, get)
    assert.equal(fit.drape, true)
    p.spread = fit.spread
    const before = holderFor(p, get)
    const after = holderFor({ ...p, drape: true }, get)
    const oldBow = before.children.at(-1),
      bow = after.children.at(-1)
    assert.ok(bow.userData.ribbon)
    const first = (bow.userData.bandCount ?? 0) * 3
    const old = oldBow.geometry.attributes.position.array
    const next = bow.geometry.attributes.position.array
    const shift = Array.from(
      next.subarray(first, first + 3),
      (v, j) => v - old[first + j],
    )
    assert.ok(shift[1] < 0)
    assert.equal(shift[0], 0)
    for (let i = first; i < next.length; i++)
      assert.ok(Math.abs(next[i] - old[i] - shift[i % 3]) < 0.00001)
    assert.deepEqual(
      bow.geometry.attributes.normal.array.slice(first),
      oldBow.geometry.attributes.normal.array.slice(first),
    )
    const base = before.children[0].geometry.boundingBox.min.y
    const end = after.children[0].geometry.boundingBox.min.y
    assert.ok(Math.abs(end - base - shift[1]) < 0.00001)
  }
})
