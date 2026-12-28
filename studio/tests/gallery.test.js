import test from 'node:test'
import assert from 'node:assert/strict'
import { gallery, featuredSlots, shelfSlots } from '../src/gallery.js'
import { atelierDesign } from '../src/atelier-designs.js'
import { winterDesign } from '../src/winter-designs.js'
import { c1Design } from '../src/c1-designs.js'
import { b2Design } from '../src/b2-designs.js'
import { b1Design } from '../src/b1-designs.js'
import { a1Design } from '../src/a1-designs.js'
import { a2Design } from '../src/a2-designs.js'
import { preset } from '../src/collection.js'
import { initial } from '../src/state.js'

test('home cards and featured photos map to the same editable projects', () => {
  const slots = gallery.map((g) => g.slot)
  for (const order of [featuredSlots, shelfSlots])
    assert.deepEqual(
      [...order].sort((a, b) => a - b),
      slots,
    )
  for (const field of ['photo', 'key'])
    assert.equal(new Set(gallery.map((g) => g[field])).size, gallery.length)
  for (const { key, stems, kind } of gallery) {
    const p =
      atelierDesign(key) ??
      winterDesign(key) ??
      c1Design(key) ??
      b2Design(key) ??
      b1Design(key) ??
      a1Design(key) ??
      a2Design(key) ??
      ([1, 4, 5].includes(key) ? initial(false, key) : preset(key))
    assert.equal(p.stems.length, stems)
    assert.equal(
      p.hand
        ? '手捧花'
        : ['large', 'small'].includes(p.vessel)
          ? '花篮'
          : '瓶插',
      kind,
    )
  }
})

test('the new vase filter offers all twenty published arrangements in stable slots', async () => {
  const { vaseSlots } = await import('../src/gallery.js')
  const { atelierKeys } = await import('../src/atelier-designs.js')
  assert.equal(vaseSlots.length, 20)
  assert.deepEqual(new Set(vaseSlots.map((n) => gallery[n - 1].key)), new Set(atelierKeys))
  assert.deepEqual(gallery.slice(20).map((item) => item.key), atelierKeys)
})
