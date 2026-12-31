// Run after npm run build. Disposable touch contexts and intercepted local
// assets only. No real user data, live site, postage service or iOS hardware.
const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')

const folder = 'dist/room-test/'
const origin = 'http://127.0.0.1'
const start = origin + '/index.html'
const phone = {
  locale: 'zh-CN',
  isMobile: true,
  hasTouch: true,
  deviceScaleFactor: 2,
  viewport: { width: 390, height: 844 },
  serviceWorkers: 'block',
}
const errors = []

async function mobilePage(browser) {
  const p = await browser.newPage(phone)
  p.setDefaultTimeout(30000)
  p.on('pageerror', (error) => errors.push(error.message))
  await p.context().route('**/*', (route) => {
    const { origin: server, pathname } = new URL(route.request().url())
    const file = 'docs' + pathname
    if (
      server === origin &&
      /^\/(?:index\.html|studio\.html|flowers\.js|gallery\/\d+\.jpg|(?:stems|botany)\/[\w-]+\.(?:js|webp)|gallery\/(?:window-(?:coral|lotus|freckle)|season-(?:spring|summer|autumn|winter))\.webp)$/.test(
        pathname,
      ) &&
      fs.existsSync(file) &&
      fs.lstatSync(file).isFile()
    )
      return route.fulfill({ path: file })
    errors.push('Unexpected resource: ' + pathname.slice(0, 90))
    return route.abort()
  })
  return p
}

// Both cards and the full serialized work must be unchanged when decorating.
function library(p) {
  return p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('flora.studio.works')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const tx = db.transaction(['cards', 'projects'], 'readonly')
          const cards = tx.objectStore('cards').getAll()
          const works = tx.objectStore('projects').getAll()
          tx.oncomplete = () =>
            resolve({ cards: cards.result, projects: works.result })
          tx.onabort = () => reject(tx.error)
          db.close()
        }
      }),
  )
}

async function shot(p, name) {
  await p.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(
      [...document.querySelectorAll('#roomStage img[src]')].map((i) =>
        i.decode(),
      ),
    )
  })
  await p.screenshot({
    path: folder + name + '.png',
    scale: 'css',
    animations: 'disabled',
  })
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
    name + ' horizontal overflow',
  )
}

async function run(browser) {
  const p = await mobilePage(browser)
  const { roomKey } = await import('../studio/src/room.js')
  const arrangement = () =>
    p.evaluate((key) => JSON.parse(localStorage.getItem(key)), roomKey)
  const tap = (selector) => p.locator(selector).first().tap()
  const act = (name) => tap('[data-act="' + name + '"]:visible')
  const stage = () => p.locator('#roomSelection .chosen').waitFor()
  const ready = () =>
    p.waitForFunction(
      () =>
        !document.querySelector('#boot,#stage[aria-busy="true"]') &&
        document.querySelector('#lighting')?.dataset.state === 'ready',
    )
  const expectTitle = (text) =>
    p.waitForFunction(
      (t) => document.querySelector('#roomName')?.textContent.includes(t),
      text,
    )
  const light = (value) => '[data-room-light="' + value + '"]'
  const switchLight = async (value) => {
    await tap(light(value))
    await p.locator(light(value) + '[aria-pressed=true]').waitFor()
  }
  const title = '窗边的练习'
  const renamed = '窗边 <第二天> & 风'
  const openRoom = async () => {
    await tap('nav a[href="#room"]')
    await stage()
  }
  const selectSaved = async (name) => {
    await stage()
    if (!(await p.locator('#roomName').innerText()).includes(name))
      await tap('[data-place="0"]')
    await expectTitle(name)
  }
  const save = async () => {
    await act('store')
    await p.locator('#storeName').fill(title)
    await p.locator('#storePreview img').waitFor()
    await act('write')
    await p.locator('[data-act=exhibit]').waitFor()
  }
  try {
    await p.goto(start)
    await openRoom()
    await shot(p, 'window-day')
    assert.equal(await p.locator('[data-place]').count(), 3)
    const samples = []
    for (const n of [1, 2, 0]) {
      await tap('[data-place="' + n + '"]')
      samples.push(await p.getAttribute('#roomEdit', 'data-start'))
    }
    assert.deepEqual(samples.sort(), ['coral-vase', 'freckle-vase', 'lotus'])
    await tap('#roomExpand')
    assert.equal(await p.locator('[data-place]:visible').count(), 1)
    await p.keyboard.press('ArrowRight')
    assert.equal(await p.getAttribute('#roomEdit', 'data-start'), 'lotus')
    await p.keyboard.press('Escape')
    assert.equal(await p.locator('[data-place]:visible').count(), 3)
    await tap('#roomExpand')
    const session = await p.context().newCDPSession(p)
    for (const [type, x] of [
      ['touchStart', 325],
      ['touchMove', 266],
      ['touchMove', 152],
      ['touchMove', 82],
      ['touchEnd', 0],
    ]) {
      await session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: x ? [{ x, y: 290 }] : [],
      })
    }
    await p
      .locator('#roomEdit[data-start="freckle-vase"]')
      .waitFor({ state: 'attached' })
    await tap('#roomExpand')
    await p.locator('#another').waitFor()
    await session.detach()
    await switchLight('dusk')
    await p.reload()
    await stage()
    assert.equal((await arrangement()).light, 'dusk')
    await p.locator(light('dusk') + '[aria-pressed=true]').waitFor()
    await shot(p, 'window-dusk')
    for (const [width, height] of [
      [320, 640],
      [844, 390],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height })
      await shot(p, 'window-' + width)
    }
    console.log('PASS three starters, lighting, reload, 320/390/844 widths')

    const key = await p.getAttribute('#roomStudy', 'data-start')
    assert(key)
    await tap('#roomStudy')
    await ready()
    assert.equal(new URL(p.url()).hash, '#' + key)
    assert.equal(new URL(p.url()).searchParams.get('exercise'), '1')
    await save()
    const initial = await library(p)
    assert.equal(initial.cards.length, 1)
    assert.equal(initial.cards[0].title, title)
    assert.match(initial.cards[0].cover, /^data:image\/(webp|png);base64,/)
    const id = initial.cards[0].id
    await act('exhibit')
    await tap('[data-spot="0"]')
    await p.locator('dialog[open]').waitFor({ state: 'hidden' })
    await selectSaved(title)
    assert(!new URL(p.url()).searchParams.has('exercise'))
    assert.equal((await arrangement()).slots[0], id)
    await switchLight('night')
    await shot(p, 'personal-night')
    await switchLight('day')
    await p.addInitScript(() => {
      window.roomReads = []
      for (const method of ['openCursor', 'get', 'getAll']) {
        const prototype =
          method === 'openCursor'
            ? IDBIndex.prototype
            : IDBObjectStore.prototype
        const original = prototype[method]
        prototype[method] = function (...args) {
          window.roomReads.push(this.name + '.' + method)
          return original.apply(this, args)
        }
      }
    })
    await p.reload()
    await stage()
    // Two small preference lookups, then only the visible saved cover.
    // No scan of other works, projects, albums or their thumbnails.
    assert.deepEqual(await p.evaluate(() => window.roomReads), [
      'settings.get', 'settings.get', 'cards.get',
    ])
    await selectSaved(title)
    assert.equal(await p.getAttribute('#roomEdit', 'data-start'), 'work-' + id)
    assert.deepEqual(await library(p), initial)
    await shot(p, 'personal-day')
    console.log(
      'PASS daily study, save, place, switch lighting without editing',
    )

    await tap('#roomEdit')
    await ready()
    assert.equal(await p.textContent('#title span'), title)
    await act(
      JSON.parse(initial.projects[0]).camera.zoom >= 2 ? 'minus' : 'plus',
    )
    await save()
    const updated = await library(p)
    assert.equal(updated.cards.length, 1)
    assert.equal(updated.cards[0].id, id)
    assert(updated.cards[0].revision > initial.cards[0].revision)
    assert.notEqual(
      JSON.parse(updated.projects[0]).camera.zoom,
      JSON.parse(initial.projects[0]).camera.zoom,
    )
    await act('works')
    const more = '[data-more="' + id + '"]'
    await tap(more)
    await tap('[data-op=rename]')
    await p.locator('#name').fill(renamed)
    await tap('form button')
    await p.getByText(renamed, { exact: true }).first().waitFor()
    await openRoom()
    await selectSaved(renamed)
    assert.equal(await p.getAttribute('#roomEdit', 'data-start'), 'work-' + id)
    await shot(p, 'renamed')
    console.log('PASS editor update and work rename at the same location')

    const beforeRemoval = await library(p)
    await tap('#roomMore')
    await tap('#roomRemove')
    assert.equal((await arrangement()).slots[0], null)
    assert.deepEqual(await library(p), beforeRemoval)
    await tap('#roomChoose')
    await tap('[data-put="' + id + '"]')
    await selectSaved(renamed)
    await tap('#roomMore')
    await tap('#roomRemove')
    await tap('nav a[href="#works"]')
    await tap(more)
    await tap('[data-op=exhibit]')
    await tap('[data-spot="0"]')
    await p.locator('dialog[open]').waitFor({ state: 'hidden' })
    await selectSaved(renamed)
    assert.equal((await arrangement()).slots[0], id)
    assert.deepEqual(await library(p), beforeRemoval)
    console.log('PASS removing from the room preserves the original work')

    await tap('nav a[href="#works"]')
    await tap(more)
    await tap('[data-op=delete]')
    await tap('[data-op=remove]')
    await p.locator(more).waitFor({ state: 'detached' })
    await openRoom()
    await p.reload()
    await stage()
    assert.equal((await library(p)).cards.length, 0)
    assert(!(await p.locator('main').innerText()).includes(renamed))
    assert.equal(await p.locator('[data-start="work-' + id + '"]').count(), 0)
    await shot(p, 'after-delete')
    console.log('PASS deleted work no longer displayed')
    // Simulate a saved card from before isolated covers. Reading and displaying
    // it should neither migrate the card nor modify the saved recipe.
    const old = {
      ...initial.cards[0],
      cover:
        'data:image/jpeg;base64,' +
        fs.readFileSync('docs/gallery/1.jpg').toString('base64'),
    }
    await p.evaluate(
      ({ card, project }) =>
        new Promise((resolve, reject) => {
          const req = indexedDB.open('flora.studio.works')
          req.onsuccess = () => {
            const db = req.result
            const tx = db.transaction(['cards', 'projects'], 'readwrite')
            tx.objectStore('cards').put(card)
            tx.objectStore('projects').put(project, card.id)
            tx.oncomplete = () => resolve()
            tx.onabort = () => reject(tx.error)
            db.close()
          }
        }),
      { card: old, project: initial.projects[0] },
    )
    await tap('#roomChoose')
    await tap('[data-put="' + id + '"]')
    await p.locator('.framed img[src^="data:image/jpeg"]').waitFor()
    await shot(p, 'legacy')
    assert.deepEqual(await library(p), {
      cards: [old],
      projects: initial.projects,
    })
    console.log('PASS JPEG cover from earlier versions, no rewrite')
  } finally {
    await p.close()
  }

  const limited = await mobilePage(browser)
  try {
    await limited.addInitScript(() => {
      for (const key of ['localStorage', 'indexedDB'])
        Object.defineProperty(window, key, {
          configurable: true,
          get() {
            throw new DOMException('Storage disabled for test', 'SecurityError')
          },
        })
    })
    await limited.goto(start + '#room')
    await limited.locator('#roomStage').waitFor()
    await limited.locator(light('night')).tap()
    await limited.locator(light('night') + '[aria-pressed=true]').waitFor()
    await limited.locator('#roomStudy').waitFor()
    await shot(limited, 'no-storage')
    console.log('PASS room usable with unavailable browser storage')
  } finally {
    await limited.close()
  }
  assert.deepEqual(errors, [])
}

async function main() {
  fs.mkdirSync(folder, { recursive: true })
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--enable-gpu',
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-features=Vulkan',
          '--use-vulkan=native',
          '--disable-background-networking',
          '--disable-software-rasterizer',
        ]
      : ['--disable-background-networking'],
  })
  try {
    await run(browser)
  } finally {
    await browser.close()
  }
}
main().catch((e) => {
  console.error(e.stack.slice(0, 1300))
  process.exitCode = 1
})
