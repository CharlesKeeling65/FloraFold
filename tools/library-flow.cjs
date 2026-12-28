// Use a disposable browser profile. Only local files or an explicitly supplied
// loopback preview may be opened. Never contact the postage service.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const input = process.argv[2] || pathToFileURL('docs/index.html').href
const root = new URL(input)
assert(root.protocol === 'file:' || root.hostname === '127.0.0.1')
const out = 'dist/flow/'
fs.mkdirSync(out, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-gpu',
          '--use-vulkan=native',
          '--enable-features=Vulkan',
          '--disable-background-networking',
          '--disable-software-rasterizer',
        ]
      : [],
  })
  const p = await browser.newPage({
    locale: 'zh-CN',
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    acceptDownloads: true,
  })
  try {
    const errors = []
    const requests = []
    p.setDefaultTimeout(22000)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log('pageerror', e.message.slice(0, 150))
    })
    p.on('request', (r) => requests.push(r.url()))
    await p.route(/^https?:/, (r) =>
      new URL(r.request().url()).origin === root.origin
        ? r.continue()
        : r.abort(),
    )
    const loc = (s) => p.locator(s).first()
    const tap = (s) => loc(s).tap()
    const act = (k) => tap('[data-act="' + k + '"]:visible')
    const ready = async () =>
      p.waitForFunction(
        () =>
          !document.querySelector('#boot') &&
          document.querySelector('#lighting')?.dataset.state === 'ready' &&
          !document.querySelector('#stage[aria-busy=true]'),
      )
    const shot = async (name) => {
      await p.waitForTimeout(250)
      await p.screenshot({ path: out + name + '.png', scale: 'css' })
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
        name + ' width',
      )
    }
    await p.goto(input)
    await loc('#feature img').evaluate((i) => i.decode())
    await shot('home')
    await tap('[data-shelf=new]')
    assert.equal(new URL(p.url()).hash, '#new-vases')
    assert.equal(await p.locator('#samples [data-photo]').count(), 20)
    assert.equal(await loc('#feature h1').textContent(), '绛雨')
    await tap('[data-turn="-1"]')
    assert.equal(await loc('#feature h1').textContent(), '贝壳粉')
    await tap('[data-shelf=all]')
    assert.equal(await p.locator('#samples [data-photo]').count(), 40)
    assert.equal(new URL(p.url()).hash, '#home')
    for (const slug of [
      'cloth-vase',
      'rime-vase',
      'dusk-vase',
      'rouge-vase',
      'freckle-vase',
      'arc-vase',
      'cotton-vase',
      'winter-vase',
      'lotus',
      'calla-vase',
      'bird-vase',
      'carnation-trio',
      'lisianthus-trio',
      'sun-trio',
      'bell-trio',
      'lance-blue',
      'anthurium-leaf',
      'ivy-basket',
      'star-bouquet',
    ]) {
      const image = loc(`.sample[data-start="${slug}"] img`)
      await image.scrollIntoViewIfNeeded()
      // The observer sets src asynchronously after the tile enters view.
      await loc(`.sample[data-start="${slug}"] img[src]`).waitFor()
      await image.evaluate((i) => i.decode())
    }
    await p.evaluate(() => scrollTo(0, 0))
    assert.equal(await p.locator('canvas').count(), 0)
    assert(
      !requests.some((url) =>
        /\/(flowers\.js|stems\/|botany\/|studio\.html)/.test(url),
      ),
    )
    await tap('[data-turn="1"]')
    assert.equal(await loc('#feature h1').textContent(), '飞燕草与奶油玫瑰')
    await tap('[data-turn="-1"]')
    await p.selectOption('#theme', 'dark')
    await shot('dark')
    await p.selectOption('#theme', 'light')
    await p.setViewportSize({ width: 320, height: 640 })
    await shot('compact')
    await p.setViewportSize({ width: 1440, height: 900 })
    await shot('desktop')
    await p.setViewportSize({ width: 390, height: 844 })
    await tap('nav a[href="#works"]')
    await loc('.empty').waitFor()
    await shot('empty')
    await tap('[data-new]')
    await shot('new')
    await tap('[data-start="starter"]')
    await ready()
    await act('plus')
    await ready()
    assert.equal(await loc('#tabs b').textContent(), '3')
    await shot('starter')
    const save = async (title, key = 'write') => {
      await act('store')
      await loc('#storeName').fill(title)
      await loc('#storePreview img').waitFor()
      if (title === '窗边的三枝') await shot('save')
      await act(key)
      await loc('#modal [data-act=works]').waitFor()
      await act('works')
      await loc('article').waitFor()
    }
    await save('窗边的三枝')
    const title = () => loc('article b').textContent()
    assert.equal(await title(), '窗边的三枝')
    console.log('Saved starter')
    await tap('nav a[href="#home"]')
    await loc('#recent .continue').waitFor()
    await tap('#feature [data-start="5"]')
    await ready()
    await save('雪柳初开')
    await tap('nav a[href="#home"]')
    await tap('.sample[data-start="4"]')
    await ready()
    await save('紫色花园')
    await tap('nav a[href="#home"]')
    await tap('.sample[data-start="1"]')
    await ready()
    await save('蓝调午后')
    assert.equal(await p.locator('article').count(), 4)
    await tap('[data-star]')
    await loc('[data-star][aria-pressed=true]').waitFor()
    await shot('works')
    for (const width of [320, 390, 844]) {
      await p.setViewportSize({ width, height: 844 })
      const { height, width: size } = await loc('[data-star]').boundingBox()
      assert.equal(height, 44)
      assert.equal(size, 44)
      assert.equal(
        await loc('.tabs button').evaluate((el) => el.scrollHeight <= 44),
        true,
      )
      assert.equal(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        true,
      )
    }
    await p.setViewportSize({ width: 390, height: 844 })
    await tap('[data-filter="star"]')
    assert.equal(await p.locator('article').count(), 1)
    await tap('[data-filter="all"]')
    await loc('input[type=search]').fill('蓝调')
    assert.equal(await p.locator('article').count(), 1)
    await tap('[data-more]')
    await shot('manage')
    await tap('[data-op=copy]')
    await p.waitForFunction(
      () => document.querySelectorAll('article').length === 2,
    )
    await tap('[data-more]')
    await tap('[data-op=delete]')
    await tap('[data-op=remove]')
    await p.waitForFunction(
      () => document.querySelectorAll('article').length === 1,
    )
    await tap('[data-more]')
    await tap('[data-op=rename]')
    await loc('#name').fill('蓝调时光')
    await tap('form button')
    await p.waitForFunction(
      () => document.querySelector('article b').textContent === '蓝调时光',
    )
    const download = p.waitForEvent('download')
    await tap('[data-more]')
    await tap('[data-op=backup]')
    const file = await (await download).path()
    const backup = JSON.parse(fs.readFileSync(file))
    assert.equal(backup.title, '蓝调时光')
    await p.reload()
    await tap('article .sample')
    await ready()
    assert.equal(await loc('#title span').textContent(), backup.title)
    const reloaded = p.waitForEvent('download')
    await act('save')
    assert.deepEqual(
      JSON.parse(fs.readFileSync(await (await reloaded).path())),
      backup,
    )
    console.log(
      'Gallery saves, favorite, search, rename, copy, delete, backup, exact reopen',
    )
    await act('export')
    await loc('dialog [data-act=gift]').waitFor()
    await shot('photo')
    await act('gift')
    await loc('dialog.gift #leave').waitFor()
    await shot('gift')
    await tap('#leave')
    await act('plus')
    await save('晨光里的花束', 'write:copy')
    assert.equal(await p.locator('article').count(), 5)
    await tap('article .sample')
    await ready()
    await act('plus')
    await save('晨光里的修改')
    assert.equal(await p.locator('article').count(), 5)
    assert.equal(await title(), '晨光里的修改')
    await tap('[data-start=import]')
    await ready()
    const picker = p.waitForEvent('filechooser')
    await act('open')
    await (
      await picker
    ).setFiles({
      name: 'sample.flower.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(backup)),
    })
    await p.waitForFunction(
      () => document.querySelector('#title span').textContent === '蓝调时光',
    )
    await ready()
    await act('home')
    await loc('#feature').waitFor()
    await tap('nav a[href="#works"]')
    await tap('#drafts .continue')
    await ready()
    console.log('Photo, gift, save copy, update, import, draft restore')
    const open = async (hash) => {
      await p.goto(input + hash)
      await ready()
    }
    await open('#basket')
    assert.equal(
      await loc('[data-act=basket]').getAttribute('aria-pressed'),
      'true',
    )
    assert.equal(await loc('#tabs b').textContent(), '0')
    await open('#bouquet')
    assert.equal(
      await loc('[data-act=bouquet]').getAttribute('aria-pressed'),
      'true',
    )
    assert.equal(await loc('#tabs b').textContent(), '0')
    await open('#blank')
    await open('#starter')
    await act('title')
    await loc('#rename').fill('三枝改名')
    await act('rename')
    await act('home')
    await act('store:home')
    await loc('#storeName').fill('返回首页的修改')
    await act('write')
    await loc('#recent [data-start^="work-"]').waitFor()
    assert.match(await loc('#recent b').textContent(), /返回首页的修改/)
    await tap('#recent button')
    await ready()
    assert.equal(await loc('#title span').textContent(), '返回首页的修改')
    await p.goto(input + '#work-' + '0'.repeat(32))
    await loc('#bootMessage button').tap()
    await loc('article').waitFor()
    await open('#gift-4')
    await loc('dialog.gift').waitFor()
    assert.deepEqual(errors, [])
    console.log('PASS Library flow, local profile, mobile emulation')
  } catch (e) {
    await p
      .screenshot({ path: out + 'failed.png', scale: 'css' })
      .catch(() => {})
    console.log(
      'Failure',
      p.url(),
      (
        await p
          .locator('dialog[open]')
          .allTextContents()
          .catch(() => [])
      )
        .join()
        .slice(0, 300),
    )
    throw e
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 480))
  process.exitCode = 1
})
