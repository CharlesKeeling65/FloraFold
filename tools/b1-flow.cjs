const assert = require('node:assert/strict')
const batch = process.argv.includes('--c2')
  ? 'c2'
  : process.argv.includes('--c1')
    ? 'c1'
    : process.argv.includes('--b2')
      ? 'b2'
      : 'b1'
const fixed = batch === 'c1' || batch === 'c2'
const presets = {
  c2: {
    source: '15',
    vases: [
      ['cotton-vase', [85, 58, 77, 76, 103]],
      ['winter-vase', [95, 58, 86, 87, 85, 94]],
      ['lotus', [168, 167, 104]],
    ],
  },
  b1: {
    source: '12',
    vases: [
      ['sun-trio', [79, 76, 77]],
      ['bell-trio', [80, 7, 75]],
    ],
  },
  b2: {
    source: '13',
    vases: [
      ['carnation-trio', [81, 55, 69]],
      ['lisianthus-trio', [82, 59, 67]],
    ],
  },
  c1: {
    source: '14',
    vases: [
      ['calla-vase', [83, 83, 78, 83]],
      ['bird-vase', [84, 78, 64, 71]],
    ],
  },
}
const { source, vases } = presets[batch]
const additions = batch === 'c2' ? [85, 86] : vases.map(([, types]) => types[0])
require('./botanical-flow.cjs')(
  batch,
  async ({
    page,
    action,
    tap,
    ready,
    open,
    reopen,
    shot,
    save,
    photo,
    slide,
  }) => {
    await open('blank')
    for (const type of additions) {
      await tap('mobile:lib')
      if (type === additions[0])
        await page.selectOption('#sourceFilter', source)
      assert.equal(await page.locator('#cards .card').count(), 2)
      if (batch === 'b2' && type === 82) {
        await tap('role:main')
        assert.equal(await page.locator('#cards .card').count(), 2)
        await action('add:82').waitFor()
        await tap('role:filler')
        assert.equal(await page.locator('#cards .card').count(), 1)
      }
      await action('add:' + type)
        .locator('img')
        .evaluate((i) => i.decode())
      await tap('add:' + type)
      await ready()
    }
    const work = await save()
    assert.deepEqual(
      work.stems.map((b) => b.type),
      additions,
    )
    const original = await photo()
    await reopen('blank-reopen', work)
    assert.deepEqual(await save(), work)
    assert(original.equals(await photo()), 'Reopened blank vase differs')
    console.log('PASS', batch, 'from blank, JSON and PNG roundtrip')
    for (const [key, types] of vases) {
      await open(key)
      await shot(key)
      const before = await save()
      assert.deepEqual(
        before.stems.map((b) => b.type),
        types,
      )
      await tap('mobile:list')
      await tap('pick:1')
      const start = before.stems[0]
      const rotated = Number((start.spin + 23).toFixed(1))
      await slide('tilt', start.tilt + 4)
      await shot(key + '-tilt')
      const tilted = (await save()).stems[0]
      assert.equal(tilted.tilt, start.tilt + 4)
      assert.deepEqual(
        [tilted.x, tilted.z, tilted.depth],
        [start.x, start.z, start.depth],
      )
      await tap('undo')
      for (const move of ['forward', 'backward']) {
        await tap(move)
        const changed = await save()
        assert.notEqual(changed.stems[0].az, start.az)
        assert.deepEqual(changed.stems.slice(1), before.stems.slice(1))
        await tap('undo')
        assert.deepEqual(await save(), before)
      }
      if (fixed) {
        assert.equal(await page.locator('[data-range="bloom"]').count(), 0)
        await slide('spin', rotated)
        assert.equal((await save()).stems[0].spin, rotated)
      } else {
        await slide('bloom', 0.73)
        assert.equal((await save()).stems[0].bloom, 0.73)
      }
      await tap('undo')
      assert.deepEqual(await save(), before)
      await tap('redo')
      await tap('mobile:photo')
      await tap('afMode:track')
      const doc = await save()
      assert.equal(doc.camera.target.type, types[0])
      await tap('mobile:trim')
      await slide('cut', 1.5)
      const after = await save()
      assert.equal(after.camera.target.id, 1)
      assert.equal(after.camera.focusMode, 'track')
      assert.equal(after.stems[0].cut, 1.5)
      if (fixed) assert.equal(after.stems[0].spin, rotated)
      else assert.equal(after.stems[0].bloom, 0.73)
      const image = await photo()
      await reopen(key + '-reopen', after)
      assert.deepEqual(await save(), after)
      assert(image.equals(await photo()), 'Reopened ' + key + ' differs')
      console.log(
        'PASS',
        key,
        fixed ? 'rotate' : 'bloom',
        'undo/redo, tracking, trim, JSON and PNG roundtrip',
      )
    }
  },
).catch((e) => {
  console.error(e.stack.slice(0, 1000))
  process.exitCode = 1
})
