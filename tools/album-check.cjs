// Full save / album / compare / non-destructive return, using a disposable
// browser profile and no external services. Runs on the site or single file.
const { chromium } = require('playwright')
const fs = require('node:fs')
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const input = process.argv[2] || pathToFileURL('docs/index.html').href
const root = new URL(input)
assert(root.protocol === 'file:' || root.hostname === '127.0.0.1')
const out = 'dist/album-check/'
fs.mkdirSync(out, { recursive: true })
;(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--disable-background-networking',
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-gpu',
          '--use-vulkan=native',
          '--enable-features=Vulkan',
          '--disable-software-rasterizer',
        ]
      : ['--enable-unsafe-swiftshader'],
  })
  const p = await browser.newPage({
    locale: 'zh-CN',
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    acceptDownloads: true,
    serviceWorkers: 'block',
  })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message.slice(0, 154))
  })
  await p.route(/^https?:/, (r) =>
    new URL(r.request().url()).origin === root.origin
      ? r.continue()
      : r.abort(),
  )
  const loc = (q) => p.locator(q).first()
  const tap = (q) => loc(q).tap()
  const act = (a) => tap('[data-act="' + a + '"]:visible')
  const desktop = () => p.setViewportSize({ width: 1320, height: 940 })
  const phone = () => p.setViewportSize({ width: 390, height: 844 })
  const ready = () =>
    p.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy=true]') &&
        document.querySelector('#lighting')?.dataset.state === 'ready',
    )
  async function shot(name) {
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.querySelectorAll('img[src]')]
          .filter(
            (i) => i.getBoundingClientRect().top < innerHeight && i.clientWidth,
          )
          .map((i) => i.decode().catch(() => {})),
      )
    })
    await p.waitForTimeout(320)
    await p.screenshot({
      path: out + name + '.png',
      animations: 'disabled',
      scale: 'css',
    })
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      name + ' viewport width',
    )
  }
  const journal = async (day, mood, note) => {
    await loc('#memoryDay').fill(day)
    await tap('[data-feeling="' + mood + '"]')
    await loc('#memoryNote').fill(note)
  }
  const title = '南风过荷塘'
  const save = async (first) => {
    await act('store')
    await loc('#storeName').fill(title)
    await loc('#storePreview img').waitFor()
    await tap('#storeMemory summary')
    await journal(
      first ? '2025-06-08' : '2025-06-21',
      first ? '平静' : '期待',
      first
        ? '傍晚的湖边，只留一朵花和一枚莲蓬。'
        : '添了一片荷叶。让花从叶子的影里探出来。',
    )
    if (first) await shot('04-date')
    await act('write')
    await loc('dialog[open] [data-act=album]').waitFor()
    if (first) await shot('05-saved')
  }
  const memory = () =>
    p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('flora.studio.works')
          req.onsuccess = () => {
            const db = req.result
            const keys = [
              'cards',
              'projects',
              'moments',
              'portraits',
              'versions',
            ]
            const t = db.transaction(keys, 'readonly')
            const requests = keys.map((key) => t.objectStore(key).getAll())
            t.oncomplete = () => {
              resolve(
                Object.fromEntries(
                  keys.map((key, i) => [key, requests[i].result]),
                ),
              )
              db.close()
            }
            t.onabort = () => reject(t.error)
          }
          req.onerror = () => reject(req.error)
        }),
    )
  p.setDefaultTimeout(22000)
  try {
    await p.goto(input + '#room')
    await loc('#roomName').waitFor()
    await tap('#roomAlbum')
    await loc('.empty').waitFor()
    await shot('empty')
    await tap('nav a[href="#room"]')
    await tap('#windowToggle')
    await tap('button[data-season=summer]')
    await tap('button[data-interior=arches]')
    await tap('[data-room-light=day]')
    await tap('[data-place="1"]')
    await shot('01-views')
    await tap('#windowDone')
    await tap('#roomEdit')
    await ready()
    await shot('02-editor')
    await act('mobile:list')
    await p.locator('button[data-act^="pick:"]').nth(1).tap()
    await act('delete')
    await ready()
    assert.equal(await loc('#tabs b').textContent(), '2')
    await shot('03-compose')
    await save(true)
    await act('close')
    for (
      let n = 0;
      n < 2 && (await loc('#tabs b').textContent()) === '2';
      n++
    ) {
      await act('undo')
      await ready()
    }
    assert.equal(await loc('#tabs b').textContent(), '3')
    await save(false)
    await act('exhibit')
    await tap('[data-spot="1"]')
    await p.waitForFunction(
      () => document.querySelector('#roomName')?.textContent === '南风过荷塘',
    )
    await shot('06-room')
    await p.reload()
    await loc('#roomStage[data-season=summer][data-interior=arches]').waitFor()
    await loc('#roomAlbum[href^="#album-"]').waitFor()
    const initial = await memory()
    if (process.env.FLORA_ALBUM_FIXTURE === '1') {
      assert.equal(initial.cards.length, 1)
      fs.writeFileSync(
        out + 'demo.json',
        JSON.stringify(
          initial.versions.map((project, i) => {
            const { day, mood, note } = initial.moments[i]
            return {
              project,
              cover: initial.portraits[i],
              journal: { day, mood, note },
            }
          }),
        ),
      )
    }
    assert.equal(initial.cards[0].createdDay, '2025-06-08')
    assert.equal(initial.moments.length, 2)
    assert.deepEqual(
      initial.versions.map((s) => JSON.parse(s).stems.length),
      [2, 3],
    )
    assert.equal(initial.cards[0].entries, 2)
    assert(!initial.projects[0].includes('期待'))
    await tap('#roomAlbum')
    await loc('[data-album=edit]').waitFor()
    await shot('07-album')
    assert.match(await loc('.memory-copy').innerText(), /添了一片/)
    await tap('[data-album=compare]')
    await loc('.paired figure:nth-child(2)').waitFor()
    await shot('08-compare')
    await desktop()
    await shot('compare-wide')
    await phone()
    await tap('[data-select="1"]')
    await loc('[data-select="1"][aria-pressed=true]').waitFor()
    await tap('[data-album=edit]')
    await journal('2025-06-07', '愉悦', '那天有风，水面映着一朵粉荷。')
    await shot('09-edit')
    await tap('[data-confirm-album=edit]')
    await p.waitForFunction(() =>
      document.querySelector('.memory-copy')?.textContent.includes('那天有风'),
    )
    await p.reload()
    await loc('[data-select="1"]').waitFor()
    await tap('[data-select="1"]')
    await p.waitForFunction(() =>
      document.querySelector('.memory-copy')?.textContent.includes('那天有风'),
    )
    let actual = await memory()
    assert.equal(actual.cards[0].createdDay, '2025-06-07')
    assert.deepEqual(initial.projects, actual.projects)
    assert.equal(initial.cards[0].updated, actual.cards[0].updated)
    await p.emulateMedia({ colorScheme: 'dark' })
    await shot('10-dark')
    for (const [width, height] of [
      [320, 568],
      [844, 390],
      [820, 1120],
    ]) {
      await p.setViewportSize({ width, height })
      await shot('album-' + width)
    }
    await phone()
    await p.emulateMedia({ colorScheme: 'light' })
    await tap('[data-album=copy]')
    await shot('11-copy')
    await tap('[data-confirm-album=copy]')
    await ready()
    assert.equal(await loc('#tabs b').textContent(), '2')
    await shot('12-reopened')
    await act('export')
    await p.waitForFunction(
      () => document.querySelector('#modal img')?.naturalWidth > 500,
    )
    await shot('13-photo')
    await act('close')
    await act('home')
    await loc('#feature').waitFor()
    await tap('nav a[href="#works"]')
    await loc('article [data-more]').waitFor()
    await shot('14-works')
    await tap('a[href="#album"]')
    await loc('.album-book').waitFor()
    await shot('15-books')
    assert.equal(await p.locator('.album-book').count(), 2)
    const original = initial.cards[0].id
    await tap('[href="#album-' + original + '"]')
    await tap('[data-album=add]')
    await journal(
      '2025-06-24',
      '想念',
      '<script>nope()</' + 'script> & 只在本机',
    )
    await tap('[data-confirm-album=add]')
    await p.waitForFunction(() =>
      document.querySelector('.memory-copy')?.textContent.includes('nope()'),
    )
    assert.equal(await p.locator('.memory-copy script').count(), 0)
    await tap('[data-album=remove]')
    await tap('[data-confirm-album=remove]')
    await p.waitForFunction(
      () => document.querySelectorAll('.history-list button').length === 2,
    )
    actual = await memory()
    assert.equal(actual.cards.length, 2)
    assert.equal(actual.moments.length, 3)
    assert(actual.projects.includes(initial.projects[0]))
    assert(!JSON.stringify(actual.projects).includes('那天有风'))
    await tap('[data-album=birth]')
    await loc('#memoryDay').fill('2025-06-03')
    await tap('[data-confirm-album=birth]')
    await p.waitForFunction(() =>
      document.querySelector('.created')?.textContent.includes('6 月 3 日'),
    )
    const corrected = await memory()
    const first = corrected.moments.find((r) => r.note.includes('那天有风'))
    assert.equal(first.day, '2025-06-03')
    assert.equal(first.mood, '愉悦')
    assert.deepEqual(corrected.projects, actual.projects)
    // Check real paging and a comparison that spans two calendar years.
    for (let i = 0; i < 8; i++) {
      await tap('[data-album=add]')
      await journal('2024-12-29', '平静', '冬末的记录 ' + i)
      await tap('[data-confirm-album=add]')
      await p.waitForFunction(
        (n) =>
          document.querySelector('.memory-copy')?.textContent ===
          '冬末的记录 ' + n,
        i,
      )
    }
    await p.setViewportSize({ width: 320, height: 640 })
    assert.equal(await p.locator('.history-list button').count(), 8)
    await tap('[data-album=compare]')
    await loc('.paired').waitFor()
    assert.match(
      await loc('.paired figure:first-child figcaption').innerText(),
      /2025\.06\.03/,
    )
    assert.match(
      await loc('.paired figure:nth-child(2) figcaption').innerText(),
      /2024\.12\.29/,
    )
    await shot('album-paged')
    await tap('.history-heading [data-select="8"]')
    await p.waitForFunction(
      () => document.querySelectorAll('.history-list button').length === 2,
    )
    assert.match(await loc('.memory-copy').innerText(), /添了一片/)
    await tap('.history-heading [data-select="7"]')
    await p.waitForFunction(
      () => document.querySelectorAll('.history-list button').length === 8,
    )
    await phone()
    await tap('nav a[href="#works"]')
    await tap('[data-more="' + original + '"]')
    const pending = p.waitForEvent('download')
    await tap('[data-op=backup]')
    const download = await pending
    const backup = fs.readFileSync(await download.path(), 'utf8')
    assert.equal(backup, initial.projects[0])
    assert(!/冬末的记录|那天有风|心情|2025-06|2024-12/.test(backup))
    console.log(
      'PASS paged selection, cross-year comparison, private notes excluded from real backup download',
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS two real edits, save and place, compare, amend mood, restart, restore a copy, photo and delete only a record',
    )
  } catch (e) {
    console.log(
      'stopped at',
      p.url(),
      (await p.locator('body').innerText()).slice(0, 151),
    )
    await p.screenshot({ path: out + 'error.png', scale: 'css' })
    throw e
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.log(e.stack)
  process.exitCode = 1
})
