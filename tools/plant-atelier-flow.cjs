// Touch rehearsal in the real local studio, with all web access denied.
// Open all twenty compositions through the mobile gallery filter.
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const run = require('./botanical-flow.cjs')
run(
  'atelier',
  async ({ page, open, ready, tap, shot, save, reopen, slide, photo }) => {
    const { atelierDesign, atelierKeys } = await import(
      '../studio/src/atelier-designs.js'
    )
    const args = process.argv.slice(2)
    const keys = args.length ? args : atelierKeys
    for (const key of keys) {
      const p = atelierDesign(key)
      await page.goto(pathToFileURL('docs/index.html').href + '?' + key)
      await page.locator('[data-shelf=new]').tap()
      assert.equal(await page.locator('.grid [data-photo]').count(), 20)
      assert.equal(await page.locator('canvas').count(), 0)
      const choice = page.locator('.sample[data-start="' + key + '"]')
      await choice.scrollIntoViewIfNeeded()
      await choice.locator('img[src]').evaluate((i) => i.decode())
      await choice.tap()
      await ready()
      assert.equal(new URL(page.url()).hash, '#' + key)
      assert.deepEqual(await save(), p)
      await shot(key)
      await tap('mobile:list')
      await tap('pick:1')
      const value = Number((p.stems[0].spin + 17).toFixed(1))
      await slide('spin', value)
      assert.equal((await save()).stems[0].spin, value)
      await tap('undo')
      assert.deepEqual(await save(), p)
      await tap('redo')
      await tap('mobile:photo')
      await tap('afMode:track')
      await tap('mobile:trim')
      await slide('cut', 1.5)
      const changed = await save()
      assert.equal(changed.camera.focusMode, 'track')
      assert.equal(changed.camera.target.id, 1)
      assert.equal(changed.stems[0].cut, 1.5)
      assert.equal(changed.stems[0].spin, value)
      const picture = await photo()
      await reopen(key + '-reopen', changed)
      assert.deepEqual(await save(), changed)
      assert(picture.equals(await photo()), key + ' PNG after reopen')
      console.log(
        'PASS',
        key,
        p.stems.length,
        'stems',
        picture.length,
        'bytes',
      )
    }
    for (const [a, b] of [
      [176, 178],
      [133, 227],
      [222, 224],
      [200, 201],
    ]) {
      await open('study-' + a)
      const before = await save()
      await tap('mobile:list')
      await tap('pick:1')
      await tap('variant')
      await tap('change:' + b)
      await ready()
      const after = await save()
      assert.deepEqual(after.stems[0], { ...before.stems[0], type: b })
      await tap('undo')
      assert.deepEqual((await save()).stems, before.stems)
      console.log('PASS switch + undo', a, b)
    }
  },
).catch((e) => {
  console.error(e.stack.slice(0, 1160))
  process.exitCode = 1
})
