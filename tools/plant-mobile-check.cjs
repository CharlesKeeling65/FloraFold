// Real touch targets in an isolated browser context. This simulates a phone
// viewport, not iOS memory limits or an iPhone GPU. Only local files may load.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const atelier = process.argv.includes('--atelier')
const mixed = atelier || process.argv.includes('--mixed')
const dense = process.argv.includes('--dense')
const input =
  process.argv.slice(2).find((a) => !a.startsWith('--')) ||
  pathToFileURL('docs/studio.html').href
const standalone = input.endsWith('FloraFold.html')
const dir =
  'dist/nursery-touch/' +
  (standalone ? 'offline/' : '') +
  (dense ? 'dense/' : atelier ? 'atelier/' : mixed ? 'mixed/' : '')
fs.mkdirSync(dir, { recursive: true })
const origin = new URL(input)
assert(origin.protocol === 'file:' || origin.hostname === '127.0.0.1')
;(async () => {
  const { newPlants, packs } = await import('../studio/src/plant-list.js')
  const { check } = await import('../studio/src/state.js')
  const { formats } = await import('../studio/src/arrangements.js')
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: [
      '--disable-background-networking',
      '--disable-sync',
      ...(process.env.VK_ICD_FILENAMES
        ? [
            '--enable-gpu',
            '--use-gl=angle',
            '--use-angle=vulkan',
            '--enable-features=Vulkan',
            '--use-vulkan=native',
            '--disable-software-rasterizer',
          ]
        : []),
    ],
  })
  const errors = [],
    packsLoaded = [],
    requests = [],
    visits = [],
    actions = []
  let step = 'boot'
  const p = await b.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    colorScheme: 'dark',
    acceptDownloads: true,
  })
  const cdp = await p.context().newCDPSession(p)
  const memory = []
  // Compare idle, post-collection heap at the same empty editing state.
  // The JS heap and backing stores are not the GPU or total process RSS.
  async function snapshot(tag) {
    await cdp.send('HeapProfiler.collectGarbage')
    const { usedSize, backingStorageSize } = await cdp.send(
      'Runtime.getHeapUsage',
    )
    memory.push({ tag, usedSize, backingStorageSize })
  }
  p.setDefaultTimeout(20000)
  await p.route(/^https?:/, (r) => {
    const dest = new URL(r.request().url())
    if (dest.origin === origin.origin) return r.continue()
    errors.push(dest.hostname)
    return r.abort()
  })
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400)
      errors.push(r.status() + ' ' + new URL(r.url()).pathname)
  })
  p.on('request', (r) => {
    const src = new URL(r.url()).pathname
    if (src.includes('/botany/')) {
      const leaf = src.split('/').pop()
      requests.push(leaf)
      if (leaf.endsWith('.js')) packsLoaded.push(leaf.slice(0, -3))
    }
  })
  p.on('dialog', (d) => {
    if (!/放弃|确定|覆盖|当前|继续/.test(d.message())) errors.push(d.message())
    d.accept()
  })
  const visible = (k) => p.locator('[data-act="' + k + '"]:visible').first()
  const tap = async (k) => {
    step = k
    await visible(k).tap()
  }
  const wait = async (count) => {
    await p.waitForFunction(
      (n) =>
        !document.querySelector('#boot') &&
        document.querySelector('#lighting')?.dataset.state === 'ready' &&
        !document.querySelector('#stage[aria-busy=true]') &&
        Number(document.querySelector('#tabs b')?.textContent) === n,
      count,
    )
    assert.deepEqual(errors, [])
  }
  const save = async () => {
    const event = p.waitForEvent('download')
    await tap('save')
    return check(JSON.parse(fs.readFileSync(await (await event).path())))
  }
  const open = async (doc) => {
    await p.locator('#file').setInputFiles({
      name: 'test.flower.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(doc)),
    })
    await wait(doc.stems.length)
    assert.deepEqual(await save(), doc)
  }
  const shot = (name) => p.screenshot({ path: dir + name + '.png' })
  const photo = async (name, doc) => {
    await tap('export')
    const dims = await p
      .locator('#modal img')
      .first()
      .evaluate(async (img) => {
        await img.decode()
        return [img.naturalWidth, img.naturalHeight]
      })
    assert.deepEqual(dims, formats(doc))
    const src = await p.locator('#modal img').getAttribute('src')
    const image = Buffer.from(src.split(',')[1], 'base64')
    assert(image.length > 35000)
    fs.writeFileSync(dir + name + '.png', image)
    await tap('close')
    return image
  }
  const show = async (mode) => {
    const k = 'mobile:' + mode
    if ((await visible(k).getAttribute('aria-expanded')) !== 'true')
      await tap(k)
  }
  const add = async (d, count) => {
    await show('lib')
    await p.locator('#query').fill(d.code)
    assert.equal(await p.locator('#cards .species').count(), 1, d.code)
    const item = visible('add:' + d.type)
    await item.scrollIntoViewIfNeeded()
    await item.locator('img').evaluate((img) => img.decode())
    if (d.type === 85) await shot('01-search')
    const start = Date.now()
    await tap('add:' + d.type)
    await wait(count)
    const settle = Date.now() - start
    const project = await save()
    assert.equal(project.stems.at(-1).type, d.type)
    assert.equal(await p.locator('[data-range=bloom]').count(), 0)
    assert.equal(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      true,
    )
    if (d.type === 85) await shot('02-first')
    return { project, settle }
  }
  try {
    await p.goto(input + (dense ? '?spacing=auto&guard=1' : '') + '#blank')
    await wait(0)
    const initial = {
      requests: [...requests],
      renderer: await p.locator('#renderer').textContent(),
    }
    console.log('blank', initial)
    assert.deepEqual(packsLoaded, [])
    if (dense) {
      // A foliage-heavy case with overlapping copies, fine needles, crested
      // flowers and red fruit. Test restoration and identity, not aesthetics.
      const find = (type) => newPlants.find((d) => d.type === type)
      await add(find(86), 1)
      await show('trim')
      await tap('leaf:0')
      await wait(1)
      const original = await save()
      const stamps = []
      for (let i = 1; i < 5; i++) {
        await show('adjust')
        const start = Date.now()
        await tap('copy')
        await wait(i + 1)
        stamps.push(Date.now() - start)
        const project = await save()
        assert.deepEqual(project.stems[0], original.stems[0])
        assert.deepEqual(project.stems.at(-1).removed, [0])
        assert.equal(new Set(project.stems.map((b) => b.id)).size, i + 1)
      }
      await tap('undo')
      await wait(4)
      await tap('redo')
      await wait(5)
      for (const [index, type] of [95, 85, 94, 165, 144, 103].entries())
        await add(find(type), 6 + index)
      const base = await save()
      const ids = (d) =>
        d.stems.map(({ id, type, removed }) => [id, type, removed])
      const ready = async (name) => {
        await wait(base.stems.length)
        const doc = await save()
        assert.deepEqual(ids(doc), ids(base))
        const image = await photo(name, doc)
        await open(doc)
        assert((await photo(name + '-reopened', doc)).equals(image), name)
        console.log(name, doc.vessel, doc.hand, doc.wrapShape, doc.stems.length)
        return doc
      }
      await tap('basket')
      await tap('vessel:small')
      const basket = await ready('basket')
      assert.equal(basket.vessel, 'small')
      await show('wrap')
      await tap('toBouquet')
      await wait(11)
      const folded = await ready('fold')
      assert(folded.hand)
      assert.equal(folded.wrapShape, 'fold')
      await show('wrap')
      await tap('shape:1')
      await wait(11)
      const roll = await ready('roll')
      assert.equal(roll.wrapShape, 'roll')
      assert.deepEqual(errors, [])
      fs.writeFileSync(
        dir + 'cedar.json',
        JSON.stringify({ initial, stamps, errors, packsLoaded }, null, 2),
      )
      console.log('dense copy-to-ready intervals in ms', stamps)
      return
    }
    if (!mixed) {
      await snapshot('blank')
      let switched = false
      for (const [batch] of packs) {
        const before = packsLoaded.length
        for (const d of newPlants.filter((d) => d.batch === batch)) {
          const { project, settle } = await add(d, 1)
          const info = { type: d.type, settle }
          if (d.leaves) {
            await show('trim')
            await tap('leaf:0')
            await wait(1)
            const cut = await save()
            assert.deepEqual(cut.stems[0].removed, [0])
            info.trim = true
            if (d.type === 86) await shot('03-trim')
          }
          if (d.type === 86) {
            await show('adjust')
            await tap('variant')
            await tap('change:87')
            await wait(1)
            const doc = await save()
            assert.deepEqual(doc.stems[0], {
              ...project.stems[0],
              type: 87,
              removed: [0],
            })
            await tap('undo')
            await wait(1)
            assert.equal((await save()).stems[0].type, 86)
            await tap('redo')
            await wait(1)
            assert.deepEqual(await save(), doc)
            switched = true
          }
          await show('adjust')
          await tap('delete')
          await wait(0)
          visits.push(info)
        }
        const expect =
          batch === 'c2' ? ['c2', 'd1'] : batch === 'd1' ? [] : [batch]
        if (!standalone) assert.deepEqual(packsLoaded.slice(before), expect)
        console.log(
          'tested',
          batch,
          visits.length,
          'new packs',
          packsLoaded.slice(before),
        )
        await shot('blank-' + batch)
        await snapshot(batch)
      }
      assert.equal(visits.length, newPlants.length)
      assert(switched)
      assert.deepEqual(packsLoaded, standalone ? [] : packs.map((r) => r[0]))
      fs.writeFileSync(
        dir + 'cuttings.json',
        JSON.stringify(
          { initial, visits, packsLoaded, memory, errors },
          null,
          2,
        ),
      )
      for (const [i, type] of [85, 58, 95, 86].entries()) {
        const d = newPlants.find((d) => d.type === type) || {
          code: 'B58',
          type: 58,
        }
        await add(d, i + 1)
      }
      await show('wrap')
      await tap('toBouquet')
      await wait(4)
      await tap('shape:1')
      await wait(4)
      const wrapped = await save()
      assert.equal(wrapped.hand, true)
      await photo('04-hand', wrapped)
      await tap('undo')
      await wait(4)
      await open(wrapped)
      console.log('wrapped, restored', wrapped.wrapShape)
      await p.setViewportSize({ width: 390, height: 844 })
    }
    for (const [i, n] of [1, 2, 3, 4, 5, 6, 7].entries()) {
      const d = newPlants.find(
        (d) =>
          d.type ===
          (atelier
            ? [187, 224, 207, 204, 176, 226, 200]
            : [85, 168, 91, 86, 155, 149, 166])[i],
      )
      await p.goto(input + '?mix=' + n + '#' + n)
      const size = [22, 25, 10, 7, 15, 25, 17][i]
      await wait(size)
      const orig = await save()
      const { project } = await add(d, size + 1)
      assert.deepEqual(project.stems.slice(0, size), orig.stems)
      const image = await photo('mix-' + n, project)
      await tap('undo')
      await wait(size)
      assert.deepEqual((await save()).stems, orig.stems)
      await open(project)
      assert(
        image.equals(await photo('reopened-' + n, project)),
        'Mixed composition pixels changed on reopen ' + n,
      )
      console.log('sample', n, d.code, 'saved, rendered, undo, imported')
      actions.push([n, d.code])
    }
    fs.writeFileSync(
      dir + 'operations.json',
      JSON.stringify({ initial, visits, actions, memory, errors }, null, 2),
    )
    assert.deepEqual(errors, [])
  } catch (e) {
    console.log('last', step, visits.at(-1), packsLoaded, errors)
    await shot('failure').catch(() => {})
    throw e
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 820))
  process.exitCode = 1
})
