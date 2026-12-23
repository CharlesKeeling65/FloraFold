import test from 'node:test'
import assert from 'node:assert/strict'
import { choose, nearest, initialLetter, linesFor } from '../src/gift-print.js'
import { windowTop, papers } from '../src/gift-print.js'
import { safeJSON, decodeLetter } from '../src/gift-view.js'
test('Demo cards are separate drafts with no example names in a new gift', () => {
  for (const scene of [1, 4, 5]) {
    const demo = initialLetter(scene, '', true),
      own = initialLetter(scene, '')
    assert.ok(demo.to && demo.text && demo.from)
    assert.deepEqual([own.text, own.to, own.from], ['', '', ''])
    demo.to = 'custom'
    assert.notEqual(initialLetter(scene, '', true).to, demo.to)
  }
})
test('pick a visible flower in photo coordinates, with physical aspect ratio and manual focus first', () => {
  const a = { name: '紫铁线莲', u: 0.68, v: 0.5 },
    b = { name: '白绣球', u: 0.5, v: 0.64 }
  assert.equal(nearest([b, a], 0.5, 0.5, 0.75), a)
  assert.equal(nearest([b, a], 0.5, 0.5, 1), b)
  assert.equal(choose([b, a], initialLetter(4, '', true)), a)
  b.tracked = true
  assert.equal(choose([b, a], initialLetter(4, '', true)), b)
  assert.equal(choose([], {}), undefined)
})
test('line breaks and joined flower or family emoji survive wrapping', () => {
  const words = linesFor('蓝花\n\n⛅️家👩‍👧', (s) => [...s].length <= 1)
  assert.deepEqual(words, ['蓝', '花', '', '⛅️', '家', '👩‍👧'])
})
test('text in offline HTML cannot terminate a JSON script element', () => {
  const data = { text: '</script><img src=x> & "花"', name: '花\n束' }
  const encoded = safeJSON(data)
  assert.doesNotMatch(encoded, /[<>&]/)
  assert.deepEqual(JSON.parse(encoded), data)
})

test('the wide print window never cuts off the selected point at the sensor edge', () => {
  for (const aspect of [0.75, 1])
    for (const zoom of [1.4, 3.5, 6]) {
      assert.equal(windowTop(0, zoom, aspect), 0)
      assert.equal(windowTop(1, zoom, aspect), 1 - 681 / 1014)
      assert.equal(windowTop(0.5, zoom, aspect), 0.5 - 681 / 2028)
    }
})

test('each demo starts with its matching stationery and a fresh seal setting', () => {
  const drafts = [1, 4, 5].map((id) => initialLetter(id, '', true))
  assert.deepEqual(
    drafts.map((d) => papers[d.paper].name),
    ['金晷', '藤笺', '雪柳'],
  )
  assert.ok(drafts.every((d) => d.envelope))
  drafts[0].envelope = false
  assert.equal(initialLetter(1, '').envelope, true)
  assert.equal(new Set(papers.map((p) => p.name)).size, 8)
})

test('recipient decoder accepts bare cards and loads only the expected envelope plates', async () => {
  const loaded = []
  const old = globalThis.Image
  globalThis.Image = class {
    async decode() {
      loaded.push(this.src)
    }
  }
  try {
    const layers = (names) => Object.fromEntries(names.map((key) => [key, key]))
    const card = ['front', 'back', 'frontFoil', 'backFoil', 'flowers']
    const wrap = ['pocket', 'flap', 'liner', 'wax']
    await decodeLetter(layers(card))
    assert.deepEqual(loaded, card)
    loaded.length = 0
    const letter = {
      ...layers(card),
      wrap: { ...layers(wrap), extra: 'ignored' },
    }
    await decodeLetter(letter)
    assert.deepEqual(loaded, [...card, ...wrap])
    assert.equal(letter.wrap.wax.src, 'wax')
  } finally {
    if (old === undefined) delete globalThis.Image
    else globalThis.Image = old
  }
})
