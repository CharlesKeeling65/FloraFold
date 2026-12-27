const assert = require('node:assert/strict')
require('./botanical-flow.cjs')(
  'b1',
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
    for (const type of [79, 80]) {
      await tap('mobile:lib')
      if (type === 79) await page.selectOption('#sourceFilter', '12')
      assert.equal(await page.locator('#cards .card').count(), 2)
      await action('add:' + type)
        .locator('img')
        .evaluate((i) => i.decode())
      await tap('add:' + type)
      await ready()
    }
    const work = await save()
    assert.deepEqual(
      work.stems.map((b) => b.type),
      [79, 80],
    )
    const original = await photo()
    await reopen('blank-reopen', work)
    assert.deepEqual(await save(), work)
    assert(original.equals(await photo()), 'Reopened blank vase differs')
    console.log('PASS B1 from blank, JSON and PNG roundtrip')
    for (const [key, types] of [
      ['sun-trio', [79, 76, 77]],
      ['bell-trio', [80, 7, 75]],
    ]) {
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
      await slide('bloom', 0.73)
      assert.equal((await save()).stems[0].bloom, 0.73)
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
      assert.equal(after.stems[0].bloom, 0.73)
      const image = await photo()
      await reopen(key + '-reopen', after)
      assert.deepEqual(await save(), after)
      assert(image.equals(await photo()), 'Reopened ' + key + ' differs')
      console.log(
        'PASS',
        key,
        'bloom, undo/redo, tracking, trim, JSON and PNG roundtrip',
      )
    }
  },
).catch((e) => {
  console.error(e.stack.slice(0, 1000))
  process.exitCode = 1
})
