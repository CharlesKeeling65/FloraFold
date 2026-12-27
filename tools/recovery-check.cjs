// Run with the existing local browser harness. No accounts or external requests.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const gpu = process.env.VK_ICD_FILENAMES
const pageURL = pathToFileURL('docs/studio.html').href
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    headless: true,
    args: gpu
      ? [
          '--enable-gpu',
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-features=Vulkan',
          '--use-vulkan=native',
          '--disable-software-rasterizer',
        ]
      : [],
  })
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 940 },
      acceptDownloads: true,
    })
    const errors = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('dialog', (d) => d.accept())
    await p.route(/^https?:/, (r) => r.abort())
    p.setDefaultTimeout(16000)
    const ready = () =>
      p.waitForFunction(
        () =>
          !document.querySelector('#boot') &&
          document.querySelector('#lighting')?.dataset.state === 'ready' &&
          !document.querySelector('[aria-busy="true"]#stage'),
      )
    const act = async (k) => {
      await p
        .locator('[data-act="' + k + '"]:visible')
        .first()
        .click()
      await ready()
    }
    const save = async () => {
      const d = p.waitForEvent('download')
      await act('save')
      return JSON.parse(fs.readFileSync(await (await d).path()))
    }
    await p.goto(pageURL + '#blank')
    await ready()
    for (const a of [
      'add:12',
      'photo',
      'afMode:track',
      'adjust',
      'variant',
      'change:55',
    ])
      await act(a)
    const edited = await save()
    assert.equal(edited.camera.target.type, 55)
    await act('copy')
    await p.reload()
    await ready()
    await act('new')
    await p.screenshot({ path: 'dist/recovery.png' })
    await act('resume:0')
    assert.equal((await save()).stems.length, 2)
    await act('new')
    await act('previous:0')
    assert.deepEqual(await save(), edited)
    edited.camera.target.type = 12
    await p
      .locator('#file')
      .setInputFiles({
        name: 'old.flower.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(edited)),
      })
    await p.waitForFunction(() =>
      document.querySelector('#notice').textContent.includes('修复副本'),
    )
    assert.equal((await save()).camera.target, null)
    for (const n of [2, 3, 6, 7]) {
      await act('new')
      await act('sample:' + n)
      const start = await save()
      await act('top')
      await act('reset')
      assert.deepEqual((await save()).camera, start.camera)
    }
    await act('export')
    await act('gift')
    await p.locator('.fg-layout[data-ready=true]').waitFor()
    await p.locator('[data-tab=note]').click()
    const note = 'recovery QA'
    await p.locator('#text').fill(note)
    const stored = () => p.evaluate(() => JSON.stringify(localStorage))
    assert.equal((await stored()).includes(note), false)
    await p.locator('#localNote').check()
    await p.reload()
    await ready()
    await act('new')
    await act('resume:0')
    assert.equal(JSON.stringify(await save()).includes(note), false)
    await act('export')
    await act('gift')
    await p.locator('.fg-layout[data-ready=true]').waitFor()
    await p.locator('[data-tab=note]').click()
    assert.equal(await p.locator('#text').inputValue(), note)
    await p.locator('#localNote').uncheck()
    assert.equal((await stored()).includes(note), false)
    await p.locator('#leave').click()
    assert.deepEqual(errors, [])
    console.log(
      'PASS recovery, previous, note opt-in/out, tracked forms, legacy focus repair, 4 camera resets',
    )
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.stack.slice(0, 600))
  process.exitCode = 1
})
