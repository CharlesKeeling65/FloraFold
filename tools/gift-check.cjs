const { chromium } = require('playwright')
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const dest = path.resolve('dist/gifts')
fs.mkdirSync(dest, { recursive: true })
const names = { 1: '晴日来信', 4: '紫色的午后', 5: '春天的第一枝' }
;(async () => {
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
    headless: true,
    chromiumSandbox: true,
    executablePath: process.env.CHROME_BIN,
    args,
  })
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 940 },
      acceptDownloads: true,
      locale: 'zh-CN',
    })
    p.setDefaultTimeout(19000)
    const errors = []
    p.on('pageerror', (e) => {
      console.log('ERR', e.message.slice(0, 200), e.stack?.slice(0, 190))
      errors.push(e.message)
    })
    p.on('console', (e) => {
      if (
        ['error', 'warning'].includes(e.type()) &&
        !e.text().includes('stall')
      )
        console.log('console', e.text().slice(0, 420))
    })
    p.on('dialog', (d) => d.accept())
    await p.route(/^https?:/, (r) => {
      errors.push('external')
      r.abort()
    })
    const base = pathToFileURL(path.resolve('dist/FloraFold.html')).href
    const shot = async (n) => {
      await p.waitForTimeout(780)
      await p.screenshot({ path: dest + '/' + n + '.png' })
    }
    const query = (s) => p.locator('.fg-layout ' + s)
    const click = async (s) => query(s).click()
    const download = async (k, base) => {
      const a = p.waitForEvent('download', { timeout: 24000 })
      await click('[data-out=' + k + ']')
      const d = await a
      const f = base + path.extname(d.suggestedFilename())
      await d.saveAs(dest + '/' + f)
      console.log('wrote', f, fs.statSync(dest + '/' + f).size)
    }
    if (!process.argv.includes('--mobile-only'))
      for (const n of [1, 4, 5]) {
        await p.goto(base + '?demo=' + n + '#gift-' + n, {
          waitUntil: 'domcontentloaded',
        })
        await p.waitForTimeout(1100)
        console.log('demo', n)
        await p.waitForSelector('.fg-layout[data-ready=true]')
        await shot('studio-' + n)
        assert.ok(await query('.fg-gl').isVisible())
        if (n === 1) {
          await click('#trySeal')
          await p.waitForSelector('.fg-layout .fg-stage[data-mail=sealed]')
          await click('#endPreview')
          await query('#envelope').uncheck()
          await click('#look')
          assert.equal(await query('.fg-stage').getAttribute('data-mail'), null)
          await click('#endPreview')
          await query('#envelope').check()
        }
        await click('[data-tab=macro]')
        console.log(
          'focus',
          await query('#target option:checked').textContent(),
        )
        await shot('macro-' + n)
        await click('[data-tab=note]')
        await shot('note-' + n)
        await click('#share')
        await download('html', names[n])
        await download('pair', names[n])
        if (
          process.argv.includes('--video') &&
          (await query('[data-out=video]').isVisible())
        )
          await download('video', names[n])
        await click('#leave')
        await p.waitForSelector('dialog.gift', { state: 'detached' })
        await p.goto(pathToFileURL(dest + '/' + names[n] + '.html').href)
        await p.waitForSelector('body[data-side=front]')
        await p.waitForSelector('.fg-stage[data-mail=sealed]')
        await shot('sealed-' + n)
        if (n === 4) {
          const b = await p.locator('.fg-stage').boundingBox()
          await p.mouse.move(b.x + b.width / 2, b.y + b.height * 0.5)
          await p.mouse.down()
          await p.mouse.move(b.x + b.width / 2, b.y + b.height * 0.5 - 18, {
            steps: 3,
          })
          await p.mouse.up()
          assert.equal(
            await p.locator('.fg-stage').getAttribute('data-mail'),
            'sealed',
          )
          await p.mouse.down()
          await p.mouse.move(b.x + b.width / 2, b.y + b.height * 0.33, {
            steps: 8,
          })
          await p.mouse.up()
        } else await p.locator('.fg-stage').click()
        await p.waitForSelector('.fg-stage[data-mail=opening]')
        await shot('hinge-' + n)
        await shot('lift-' + n)
        await p.waitForSelector('.fg-stage:not([data-mail])')
        await shot('viewer-' + n)
        await p.locator('.fg-stage').click()
        await p.waitForSelector('body[data-side=back]')
        await shot('view-back-' + n)
        await p.locator('[data-reseal]').click()
        await p.waitForSelector('.fg-stage[data-mail=sealed]')
        await p.locator('.fg-stage').press('Enter')
        await p.waitForSelector('.fg-stage[data-mail=opening]')
        await p.locator('[data-flip]').click()
        await p.waitForSelector(
          'body[data-side=front] .fg-stage:not([data-mail])',
        )
      }
    if (!process.argv.includes('--demos-only')) {
      const mini = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        deviceScaleFactor: 1,
        colorScheme: 'dark',
        reducedMotion: 'reduce',
        acceptDownloads: true,
      })
      mini.on('pageerror', (e) => {
        errors.push(e.message)
        console.log('mobile ERR', e.message.slice(0, 120))
      })
      mini.on('dialog', (d) => d.accept())
      await mini.route(/^https?:/, (r) => {
        errors.push('external')
        r.abort()
      })
      mini.setDefaultTimeout(20000)
      const wait = () => mini.waitForSelector('.fg-layout[data-ready=true]')
      const el = (s) => mini.locator('.fg-layout ' + s)
      const tap = (s) => el(s).tap()
      const mshot = async (key) => {
        await mini.waitForTimeout(300)
        await mini.screenshot({ path: dest + '/mobile-' + key + '.png' })
      }
      await mini.goto(base + '#blank')
      await mini.waitForSelector('#boot', { state: 'detached' })
      await mini.locator('[data-act="mobile:lib"]').tap()
      await mini.locator('[data-act="starter"]').tap()
      await mini.waitForFunction(
        () => document.querySelector('#lighting').dataset.state === 'ready',
      )
      await mini.locator('header [data-act=export]').tap()
      await mini.locator('#modal [data-act=gift]').tap()
      await wait()
      await mshot('front')
      assert.equal(await el('[data-play] span').textContent(), '播放')
      assert.equal(await el('#text').inputValue(), '')
      for (const i of [1, 3, 4]) await tap('[data-color="' + i + '"]')
      await tap('[data-plain="1"]')
      await mshot('photo')
      await el('#title').fill('我的花束')
      await tap('[data-tab=macro]')
      await tap('.picker')
      await el('#target').selectOption({ index: 1 })
      await el('#zoom').focus()
      await mini.keyboard.press('ArrowRight')
      await mini.waitForFunction(
        () =>
          !document
            .querySelector('#modal>div')
            .shadowRoot.querySelector('#share').disabled,
      )
      await mshot('macro')
      await tap('[data-tab=note]')
      await el('#to').fill('小满')
      await el('#text').fill('字\n'.repeat(40))
      assert.ok(await el('#share').isDisabled())
      const message = '你看，花开了。\n</script><b> & 🍀'
      await el('#text').fill(message)
      await el('#from').fill('测试')
      await mshot('note')
      const stage = el('.fg-stage')
      const box = await stage.boundingBox()
      await mini.mouse.move(box.x + 40, box.y + 80)
      await mini.mouse.down()
      await mini.mouse.move(box.x + box.width * 0.76, box.y + 180, { steps: 6 })
      await mini.mouse.up()
      assert.equal(
        await mini.locator('.fg-layout').getAttribute('data-side'),
        'back',
      )
      await stage.tap()
      assert.equal(
        await mini.locator('.fg-layout').getAttribute('data-side'),
        'front',
      )
      await stage.press('Enter')
      assert.equal(
        await mini.locator('.fg-layout').getAttribute('data-side'),
        'back',
      )
      await tap('#look')
      await mshot('preview')
      assert.equal(await stage.getAttribute('data-mail'), 'sealed')
      await stage.tap()
      assert.equal(await stage.getAttribute('data-mail'), null)
      await mini.keyboard.press('Escape')
      assert.ok(await el('#endPreview').isHidden())
      await tap('#share')
      await mshot('share')
      assert.equal(await el('#publish').count(), 0)
      assert.ok(await el('[data-out=pair]').isVisible())
      const dl = mini.waitForEvent('download')
      await tap('[data-out=html]')
      const custom = path.join(dest, 'qa-demo.html')
      await (await dl).saveAs(custom)
      const raw = fs.readFileSync(custom, 'utf8')
      assert.ok(
        !raw.includes('FloraFoldPack') &&
          !raw.includes('FloraFold/1') &&
          !raw.includes('file:/') &&
          !raw.includes(message),
      )
      await tap('#leave')
      await mini.waitForSelector('dialog.gift', { state: 'detached' })
      assert.equal(await mini.locator('#tabs b').textContent(), '3')
      await mini.locator('header [data-act=export]').tap()
      await mini.locator('#modal [data-act=gift]').tap()
      await wait()
      assert.equal(await el('#text').inputValue(), message)
      await mini.keyboard.press('Escape')
      await mini.waitForSelector('dialog.gift', { state: 'detached' })
      await mini.goto(pathToFileURL(custom).href)
      await mini.waitForSelector('body[data-side=front]')
      await mini.locator('.fg-stage[data-mail=sealed]').tap()
      await mini.locator('.fg-stage:not([data-mail])').tap()
      assert.ok(
        (await mini.locator('.fg-stage').getAttribute('aria-label')).includes(
          message,
        ),
      )
      await mshot('custom')
      await mini.emulateMedia({ reducedMotion: 'no-preference' })
      await mini.addInitScript(() => {
        delete CanvasRenderingContext2D.prototype.roundRect
        const original = HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext = function (type, ...args) {
          return type === 'webgl2' ? null : original.call(this, type, ...args)
        }
      })
      await mini.reload()
      await mini.locator('.fg-stage[data-mail=sealed]').tap()
      await mini.waitForSelector('.fg-stage[data-mail=opening]')
      await mini.waitForSelector('.fg-still:visible')
      await mini.locator('[data-flip]').tap()
      await mini.waitForSelector('body[data-side=back]')
      await mshot('static')
      await mini.close()
      console.log(
        'narrow dark / custom letter / refocus / input protection / touch / offline static fallback passed',
      )
    }
    assert.deepEqual(errors, [])
    console.log('All done')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.log(e.stack.slice(0, 480))
  process.exitCode = 1
})
