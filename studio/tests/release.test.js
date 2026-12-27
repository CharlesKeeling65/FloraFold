import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import pack from '../src/assets.js'
import { demos } from '../src/arrangements.js'
import { sprig } from '../src/garden.js'
import { branch, check, initial } from '../src/state.js'
import { prepare } from '../src/lighting.js'
import { initial as classic } from '../../src/state.js'
test('the three press arrangements omit tags, printed ink and their lighting geometry', () => {
  const shapes = [
    [1, 22, 32],
    [4, 7, 25],
    [5, 15, 21],
  ]
  assert.deepEqual(Object.keys(pack).sort(), [
    'branch-thumbs',
    'covers',
    'isolated',
    'orchid',
    'parts',
    'rose',
    'scenes',
    'sheets',
    'tulip',
  ])
  assert.deepEqual(
    demos.map((d) => [d.num, d.stems.length, d.chunks[0].slices.length]),
    shapes,
  )
  for (const d of demos) {
    assert.ok(!('ink' in d))
    assert.equal(pack.isolated[d.num].length, d.chunks.length)
    assert.equal(
      d.chunks.flatMap((c) => c.slices).reduce((n, s) => n + s[1], 0),
      d.vertices,
    )
    const p = initial(false, d.num)
    for (let i = 0; i < 10; i++)
      assert.deepEqual(check(JSON.parse(JSON.stringify(p))), p)
  }
})
test('classic projects load with all three detailed procedural specimens', () => {
  for (let i = 0; i < 3; i++) assert.equal(check(classic(false, i)).scene, 0)
  for (const type of [0, 2, 5]) {
    const b = branch(1, type),
      mesh = sprig(b)
    const surface = prepare(mesh, null, undefined, b)
    assert.equal(
      surface.transmission.length,
      mesh.geometry.attributes.position.count,
    )
    assert.ok(
      Math.max(...surface.transmission) > Math.min(...surface.transmission),
    )
  }
})
test('the data file contains a single JSON payload', () => {
  const js = readFileSync(
    new URL('../../docs/flowers.js', import.meta.url),
    'utf8',
  )
  const prefix = 'globalThis.FloraFoldPack='
  assert.ok(js.startsWith(prefix) && js.endsWith(';\n'))
  const data = JSON.parse(js.slice(prefix.length, -2))
  assert.equal(Object.keys(data['branch-thumbs']).length, 53)
  assert.equal(Object.keys(data.parts).length, 48)
  for (const [name, hash] of Object.entries(data.parts)) {
    assert.match(name, /^(?:[145]-[0-9]+|0-[678])[.]js$/)
    assert.match(hash, /^[a-f0-9]{16}$/)
  }
  assert.deepEqual(Object.keys(data.covers), ['1', '4', '5'])
})
