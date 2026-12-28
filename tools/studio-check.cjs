// Optional, local browser regression. No remote requests, credentials or live account.
const { chromium } = require('playwright')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const folder = 'dist/qa'
fs.mkdirSync(folder, { recursive: true })
;(async () => {
  const { groups } = await import('../studio/src/custom.js')
  const { shelfTypes } = await import('../studio/src/shelf.js')
  const types = shelfTypes(0, 0, 'all', '')
  const familyCount = groups(types).size
  const args = [
    '--no-first-run',
    '--disable-background-networking',
    '--disable-sync',
    '--enable-gpu',
  ]
  if (process.env.VK_ICD_FILENAMES)
    args.push(
      '--use-gl=angle',
      '--use-angle=vulkan',
      '--enable-features=Vulkan',
      '--use-vulkan=native',
      '--disable-software-rasterizer',
    )
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    args,
  })
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 940 },
      acceptDownloads: true,
      locale: 'zh-CN',
    })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message.slice(0, 160))
      console.error(errors.at(-1))
    })
    p.on('console', (e) => {
      if (e.type() === 'error') {
        errors.push(e.text().slice(0, 240))
        console.error(errors.at(-1))
      }
    })
    p.on('dialog', (d) => d.accept())
    await p.route(/^https?:/, (r) => r.abort())
    const click = async (a) => {
      await p
        .locator('[data-act="' + a + '"]:visible')
        .first()
        .click()
      await p.waitForFunction(
        () => !document.querySelector('#stage[aria-busy=true]'),
      )
    }
    const count = async (n) =>
      assert.equal(await p.locator('#tabs b').textContent(), String(n))
    const settle = async () => {
      await p.waitForFunction(
        () =>
          !document.querySelector('#boot') &&
          !document.querySelector('#stage[aria-busy=true]') &&
          document.querySelector('#lighting')?.dataset.state === 'ready',
      )
      await p.waitForTimeout(250)
    }
    const shot = async (name) => {
      await settle()
      await p.screenshot({ path: folder + '/' + name + '.png' })
    }
    const base = pathToFileURL(
      path.resolve(
        process.argv.includes('--split')
          ? 'dist/platform-size/studio.html'
          : 'docs/studio.html',
      ),
    ).href
    await p.goto(base + '#1')
    await shot('studio')
    assert(await p.locator('header [data-act=store]').isVisible())
    console.log('renderer', await p.locator('#renderer').textContent())
    for (const [num, n] of [
      [1, 22],
      [4, 7],
      [5, 15],
    ]) {
      if (num !== 1) await click('sample:' + num)
      await count(n)
      await shot('sample' + num)
      await click('export')
      await p.waitForFunction(
        () => document.querySelector('#modal img')?.naturalWidth === 1200,
      )
      const image = await p.locator('#modal img').getAttribute('src')
      fs.writeFileSync(
        folder + '/portrait-' + num + '.png',
        Buffer.from(image.split(',')[1], 'base64'),
      )
      await click('close')
      console.log('photo', num, n)
    }
    await click('freeStart')
    await count(0)
    await shot('blank')
    assert.equal(await p.locator('#cards button.card').count(), familyCount)
    const thumbs = await p
      .locator('#cards button.card')
      .evaluateAll((cs) =>
        Object.fromEntries(
          cs.map((c) => [
            c.dataset.act.split(':')[1],
            c.querySelector('img').src,
          ]),
        ),
      )
    fs.writeFileSync(folder + '/portraits.json', JSON.stringify(thumbs))
    await click('role:leaf')
    assert.equal(
      await p.locator('#cards button.card').count(),
      groups(shelfTypes(0, 0, 'leaf', '')).size,
    )
    await click('role:all')
    await click('starter')
    await count(3)
    await click('undo')
    await count(0)
    await click('redo')
    await count(3)
    await click('list')
    await click('pick:1')
    await p.locator('#compass summary').click()
    await shot('dial')
    const pad = await p.locator('.dialPad').boundingBox()
    await p.mouse.move(pad.x + pad.width / 2, pad.y + pad.height / 2)
    await p.mouse.down()
    await p.mouse.move(pad.x + pad.width * 0.74, pad.y + pad.height * 0.64, {
      steps: 8,
    })
    await p.mouse.up()
    await settle()
    assert.ok(+(await p.locator('[data-range=tilt]').inputValue()) > 35)
    await click('undo')
    await click('lib')
    for (const type of [33, 40]) await click('add:' + type)
    for (const [main, type] of [
      [50, 2],
      [12, 0],
    ]) {
      await click('forms:' + main)
      await click('chooseAdd:' + type)
    }
    await count(7)
    await click('delete')
    await count(6)
    await click('bouquet')
    await click('wrap')
    await click('shape:1')
    await shot('wrap')
    await click('photo')
    await click('afMode:group')
    await shot('focus')
    assert.match(await p.locator('#afSubject').textContent(), /测距点/)
    const pending = p.waitForEvent('download')
    await click('save')
    const download = await pending
    const f = await download.path()
    assert.equal(JSON.parse(fs.readFileSync(f)).stems.length, 6)
    await click('new')
    await click('blank')
    await click('new')
    const chooser = p.waitForEvent('filechooser')
    await click('open')
    await (await chooser).setFiles(f)
    await p.waitForSelector('dialog[open]', { state: 'detached' })
    await p.waitForFunction(
      () => document.querySelector('#tabs b').textContent === '6',
    )
    await settle()
    console.log('saved, reopened, full metering')
    await p.locator('#file').setInputFiles('recipes/first-three.json')
    await p.waitForFunction(
      () => document.querySelector('#tabs b').textContent === '3',
    )
    await settle()
    await click('photo')
    await click('afMode:track')
    assert.match(await p.locator('#afSubject').textContent(), /追焦/)
    await p.locator('#file').setInputFiles({
      name: 'invalid.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{}'),
    })
    await p.waitForSelector('#notice.show')
    await count(3)
    console.log('recipe, tracking, rejected bad file')
    await p.emulateMedia({ colorScheme: 'dark' })
    await p.setViewportSize({ width: 390, height: 844 })
    await p.goto(
      pathToFileURL(path.resolve('dist/FloraFold.html')).href + '#blank',
    )
    await settle()
    await click('mobile:lib')
    await shot('mobile')
    await click('starter')
    await count(3)
    await shot('mobile-trio')
    await p.goto(base + '#spring')
    await p.waitForURL('**/classic.html#spring')
    await p.waitForSelector('#tabs b', { state: 'attached' })
    assert.deepEqual(errors, [])
    console.log('mobile, offline, classic, no errors')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 480))
  process.exitCode = 1
})
