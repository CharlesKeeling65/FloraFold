// Two unrelated browser profiles. No real library, uploaded backups or network
// dependencies. The only communication between profiles is the downloaded file.
const fs = require('node:fs')
const assert = require('node:assert/strict')
const path = require('node:path')
const { chromium, webkit } = require('playwright')
const wk = process.argv.includes('--webkit')
const area = 'dist/' + (wk ? 'webkit-' : '') + 'transfer'
const root = 'https://flower.invalid/'
const password = '演示专用-湖畔花房'
const album = '南风过荷塘'
const catalog = JSON.parse(fs.readFileSync('docs/offline.json', 'utf8'))
const allowed = new Set(Object.keys(catalog.files))
const media = {
  html: 'text/html',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  js: 'text/javascript',
  png: 'image/png',
}
async function sample() {
  const { winterDesign } = await import('../studio/src/winter-designs.js')
  const { atelierDesign } = await import('../studio/src/atelier-designs.js')
  const { serializeProject } = await import('../studio/src/state.js')
  const { roomPhotos } = await import('../studio/src/room.js')
  const docs = ['coral-vase', 'lotus', 'freckle-vase'].map((key, i) => {
    const doc = i === 1 ? winterDesign('lotus') : atelierDesign(key)
    doc.title = ['初夏的珊瑚枝', album, '窗边的绛雨'][i]
    const cover =
      'data:image/webp;base64,' +
      fs.readFileSync('docs/gallery/' + roomPhotos[key]).toString('base64')
    return { project: serializeProject(doc), cover }
  })
  const early = JSON.parse(docs[1].project)
  early.stems.splice(1, 1)
  const before = { project: serializeProject(early), cover: '' }
  return [...docs, before]
}
async function seed(p, docs) {
  return p.evaluate(async (data) => {
    const library = await import('./test-works.js')
    const save = (i, day, mood, note) =>
      library.saveWork({ ...data[i], journal: { day, mood, note } })
    const left = await save(0, '2024-02-29', '平静', '二月的最后一天。')
    const right = await save(2, '2025-01-15', '愉悦', '留一点空白。')
    let mid = await save(3, '2025-06-08', '平静', '一朵花，一枚莲蓬。')
    await library.recordMoment(mid.id, mid.revision, { day: '2025-06-09' })
    await library.deleteMoment(mid.id, 2, 0)
    mid = await library.saveWork({
      ...data[1],
      id: mid.id,
      revision: mid.revision,
      journal: { day: '2025-06-21', mood: '期待', note: '多了一片荷叶。' },
    })
    await library.editMoment(mid.id, 3, 0, {
      day: '2025-06-21',
      mood: '期待',
      note: '夏至。添了一片荷叶，花就有了影子。',
    })
    mid = await library.toggleFavorite(mid.id, mid.revision)
    localStorage.setItem(
      'flora.studio.room.1',
      JSON.stringify({ slots: [left.id, mid.id, right.id], light: 'dusk' }),
    )
    localStorage.setItem(
      'flora.studio.windows.1',
      JSON.stringify({ season: 'summer', style: 'arches' }),
    )
    localStorage.setItem('unrelated.gift', 'must-not-leave-this-device')
    localStorage.setItem('flora.studio.draft.1.other', 'private-test-draft')
    return [left.id, mid.id, right.id]
  }, docs)
}
function dump(p) {
  return p.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('flora.studio.works')
        req.onerror = () => reject(req.error)
        req.onsuccess = () => {
          const db = req.result
          const names = [
            'cards',
            'projects',
            'moments',
            'portraits',
            'versions',
          ]
          const tx = db.transaction(names)
          const data = names.map((name) => [
            tx.objectStore(name).getAllKeys(),
            tx.objectStore(name).getAll(),
          ])
          tx.onabort = () => reject(tx.error)
          tx.oncomplete = () => {
            db.close()
            resolve(
              Object.fromEntries(
                names.map((k, i) => [k, data[i].map((v) => v.result)]),
              ),
            )
          }
        }
      }),
  )
}
async function run() {
  fs.mkdirSync(area, { recursive: true })
  const browser = wk
    ? await webkit.launch()
    : await chromium.launch({
        executablePath: process.env.CHROME_BIN,
        chromiumSandbox: true,
        args: [
          '--disable-background-networking',
          '--disable-sync',
          '--enable-unsafe-swiftshader',
        ],
      })
  const errors = []
  const traffic = []
  // With the optional tag available, create the source library through
  // v0.11.0 itself. Both browser engines then exercise the real schema change.
  let previous = process.argv.includes('--upgrade')
  const legacy = new Map()
  if (previous) {
    const { execFileSync } = require('node:child_process')
    for (const [file, src] of [
      ['index.html', 'docs/index.html'],
      ['test-works.js', 'studio/src/works.js'],
    ])
      legacy.set(file, execFileSync('git', ['show', 'v0.11.0:' + src]))
  }
  async function device(width, height, colorScheme = 'light') {
    const ctx = await browser.newContext({
      locale: 'zh-CN',
      viewport: { width, height },
      deviceScaleFactor: 1,
      colorScheme,
      hasTouch: true,
      isMobile: true,
      acceptDownloads: true,
      serviceWorkers: 'block',
      timezoneId:
        colorScheme === 'dark' ? 'America/Los_Angeles' : 'Asia/Shanghai',
    })
    const p = await ctx.newPage()
    p.setDefaultTimeout(17000)
    p.on('pageerror', (e) => errors.push(e.message))
    await ctx.route('**/*', (r) => {
      const u = r.request().url()
      if (!/^https?:/.test(u)) return r.continue()
      const file = u.slice(root.length).split('?')[0] || 'index.html'
      if (
        r.request().method() !== 'GET' ||
        !u.startsWith(root) ||
        (!allowed.has(file) && file !== 'test-works.js')
      ) {
        errors.push('Unexpected request ' + file.slice(0, 50))
        return r.abort()
      }
      traffic.push(file)
      if (previous && legacy.has(file))
        return r.fulfill({
          body: legacy.get(file),
          contentType: media[file.split('.').pop()],
        })
      return r.fulfill({
        path: file === 'test-works.js' ? 'studio/src/works.js' : 'docs/' + file,
        contentType: media[file.split('.').pop()],
      })
    })
    await p.goto(root + '#works')
    await p.waitForSelector(previous ? '#matches' : '[data-transfer]')
    return p
  }
  const file = path.resolve(area, 'test-only.florafold')
  const tap = (p, selector) => p.locator(selector).first().tap()
  const move = (p, name) => tap(p, '[data-move="' + name + '"]')
  const close = (p) => tap(p, 'dialog [data-close]')
  const see = (p, name) => p.waitForSelector(name)
  const shot = async (p, name) => {
    await p.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.querySelectorAll('dialog img')].map((img) => img.decode()),
      )
    })
    await p.waitForTimeout(140)
    await p.screenshot({
      path: area + '/' + name + '.png',
      scale: 'css',
      animations: 'disabled',
    })
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth &&
          [...document.querySelectorAll('dialog[open]')].every(
            (el) => el.scrollWidth <= el.clientWidth + 1,
          ),
      ),
      name + ' width',
    )
  }
  async function open(p) {
    await tap(p, '[data-transfer]')
    await see(p, '[data-move=load]')
  }
  async function choose(p, source = file) {
    const [picker] = await Promise.all([
      p.waitForEvent('filechooser'),
      move(p, 'load'),
    ])
    await picker.setFiles(source)
    await see(p, '[data-move=open]')
  }
  async function read(p, code = password) {
    if (code != null) await p.fill('#unlock', code)
    await move(p, 'open')
    await p.waitForSelector(
      'dialog .move-lines,dialog [role=alert]:not(:empty),dialog [data-move=return]',
    )
  }
  const review = async (p) => {
    await open(p)
    await choose(p)
    await read(p)
    assert(
      await p.locator('.move-lines').count(),
      await p.locator('dialog').innerText(),
    )
  }
  let visible
  try {
    if (process.argv.includes('--bridge')) {
      return await require('./transfer-bridge.cjs')({
        browser,
        wk,
        media,
        area,
        password,
        errors,
      })
    }
    if (
      process.argv.some((arg) =>
        ['--stress', '--catalog', '--capacity'].includes(arg),
      )
    ) {
      assert(!previous, 'Run --upgrade separately')
      return await require('./transfer-load.cjs')({
        device,
        area,
        docs: await sample(),
        open,
        see,
        move,
        tap,
        choose,
        read,
        password,
        errors,
      })
    }
    const a = await device(390, 844)
    visible = a
    const ids = await seed(a, await sample())
    if (previous) {
      const before = await dump(a)
      await a.setViewportSize({ width: 1032, height: 1376 })
      await tap(a, 'nav a[href="#room"]')
      await see(a, '#roomStage[data-season=summer] #pieces img')
      await tap(a, '[data-place="1"]')
      await tap(a, '#roomAlbum')
      await see(a, '.album-page [data-album=copy]')
      await a
        .locator('.album-photo img')
        .first()
        .evaluate((img) => img.decode())
      await shot(a, '00-tablet-v0110')
      await tap(a, 'nav a[href="#works"]')
      await see(a, '#matches article')
      previous = false
      await a.setViewportSize({ width: 390, height: 844 })
      await a.reload()
      await see(a, '[data-transfer]')
      await see(a, '#matches article')
      assert.deepEqual(await dump(a), before)
      console.log(
        'PASS upgrade from v0.11.0, tablet album image and controls, exact v2 -> v3 data preservation',
      )
    }
    await a.reload()
    await see(a, '#matches article')
    assert(!traffic.includes('transfer.js'))
    await shot(a, '01-works')
    await open(a)
    await shot(a, '02-start')
    const original = await dump(a)
    assert.equal(original.moments[0].length, 4)
    await move(a, 'send')
    assert(await a.isChecked('#lockFile'))
    await a.fill('#newPassword', password)
    await a.fill('#repeatPassword', password + 'X')
    await move(a, 'create')
    assert.match(await a.locator('dialog [role=alert]').textContent(), /不一致/)
    await a.fill('#repeatPassword', password)
    await a.locator('#repeatPassword').blur()
    await shot(a, '03-password')
    await move(a, 'create')
    await see(a, '#saveLibrary,dialog [data-move=return]')
    assert(
      await a.locator('#saveLibrary').count(),
      await a.locator('dialog').innerText(),
    )
    await shot(a, '04-export')
    const [download] = await Promise.all([
      a.waitForEvent('download'),
      tap(a, '#saveLibrary'),
    ])
    await download.saveAs(file)
    assert(download.suggestedFilename().endsWith('.florafold'))
    for (const secret of [
      password,
      album,
      '期待',
      '一枚莲蓬',
      'must-not-leave-this-device',
    ])
      assert(!fs.readFileSync(file).includes(secret))
    await close(a)
    assert.deepEqual(await dump(a), original)
    console.log(
      'PASS downloaded an encrypted archive from a real file link, original untouched',
      fs.statSync(file).size,
    )
    const b = await device(390, 844, 'dark')
    visible = b
    await see(b, '#matches .empty')
    await open(b)
    await shot(b, '05-receive')
    await choose(b)
    await read(b, '不正确的密码')
    assert.match(await b.locator('dialog [role=alert]').textContent(), /密码/)
    assert.equal((await dump(b)).cards[1].length, 0)
    await shot(b, '06-wrong')
    await read(b)
    assert(
      await b.locator('.move-lines').count(),
      await b.locator('dialog').innerText(),
    )
    await shot(b, '07-preview')
    await move(b, 'inventory')
    assert.equal(await b.locator('.move-list li').count(), 3)
    assert.match(
      await b.locator('.move-list').textContent(),
      /2025-06-08 · 已收藏/,
    )
    assert(!/夏至/.test(await b.locator('dialog').textContent()))
    await shot(b, '07-list')
    await move(b, 'back')
    assert.deepEqual((await dump(b)).cards[0], [])
    assert(await b.isChecked('#useLayout'))
    await move(b, 'restore')
    await see(b, '[data-move=room]')
    await shot(b, '08-finished')
    assert.deepEqual(await dump(b), original)
    assert.equal(
      await b.evaluate(() => localStorage.getItem('unrelated.gift')),
      null,
    )
    await move(b, 'room')
    await see(
      b,
      '#roomStage[data-season=summer][data-interior=arches][data-light=dusk] #pieces img',
    )
    assert.equal(traffic.filter((f) => f === 'transfer.js').length, 2)
    await b.reload()
    await see(b, '#roomEdit')
    assert.deepEqual(
      await b.evaluate(
        () => JSON.parse(localStorage.getItem('flora.studio.room.1')).slots,
      ),
      ids,
    )
    await tap(b, '[data-place="1"]')
    await shot(b, '09-room')
    await tap(b, '#roomAlbum')
    await tap(b, '[data-album=compare]')
    await see(b, '.paired')
    assert.match(await b.locator('.memory-copy').textContent(), /夏至/)
    await shot(b, '10-history')
    console.log(
      'PASS two isolated profiles, exact IDB keys and contents, dates, notes, favorites and placement after reload',
    )
    await tap(b, 'nav a[href="#works"]')
    await review(b)
    await see(b, '[data-move=noop]')
    await shot(b, '11-repeat')
    await move(b, 'noop')
    assert.deepEqual(await dump(b), original)
    await review(b)
    await b.evaluate(async (id) => {
      const lib = await import('./test-works.js')
      await lib.editMoment(id, 3, 1, {
        day: '2025-06-22',
        mood: '愉悦',
        note: '本机另写的记录',
      })
    }, ids[1])
    await close(b)
    await review(b)
    assert.match(await b.locator('.restore-result').innerText(), /保留双方/)
    await b.locator('#useLayout').check()
    await shot(b, '12-changes')
    await b.evaluate(async (id) => {
      const lib = await import('./test-works.js')
      await lib.editMoment(id, 3, 2, {
        day: '2025-06-22',
        mood: '愉悦',
        note: '另一窗口刚才又改了记录',
      })
    }, ids[1])
    const newer = await dump(b)
    await move(b, 'restore')
    await see(b, '[data-move=return]')
    assert.match(await b.locator('dialog').innerText(), /已有改动/)
    assert.deepEqual(await dump(b), newer)
    await close(b)
    await review(b)
    await b.locator('#useLayout').check()
    await move(b, 'restore')
    await see(b, '[data-move=room]')
    await close(b)
    const merged = await dump(b)
    assert.equal(merged.cards[1].length, 4)
    assert.equal(merged.moments[1].length, 6)
    const mapped = merged.cards[1].find((c) => c.sourceId === ids[1]).id
    assert.equal(
      await b.evaluate(
        () => JSON.parse(localStorage.getItem('flora.studio.room.1')).slots[1],
      ),
      mapped,
    )
    await review(b)
    await see(b, '[data-move=noop]')
    await tap(b, '#replaceLibrary')
    await move(b, 'restore')
    assert(await b.isDisabled('[data-move=replace]'))
    await shot(b, '13-replace')
    await close(b)
    assert.deepEqual(await dump(b), merged)
    console.log(
      'PASS last edit invalidates preview, repeated merges are idempotent, conflicts keep both works, cancel is safe',
    )
    // Simulate a failure at the very last layout write, after all deletes.
    await review(b)
    await tap(b, '#replaceLibrary')
    await move(b, 'restore')
    await b.fill('#typeRestore', '还原')
    await b.evaluate(() => {
      const f = IDBObjectStore.prototype.put
      IDBObjectStore.prototype.put = function (...args) {
        if (this.name === 'settings' && args[1] === 'windows') {
          IDBObjectStore.prototype.put = f
          throw new DOMException('Test failure', 'QuotaExceededError')
        }
        return f.apply(this, args)
      }
    })
    await move(b, 'replace')
    await see(b, '[data-move=return]')
    assert.match(await b.locator('dialog').innerText(), /空间不足/)
    assert.deepEqual(await dump(b), merged)
    await close(b)
    await review(b)
    await tap(b, '#replaceLibrary')
    await move(b, 'restore')
    await b.fill('#typeRestore', '还原')
    await move(b, 'replace')
    await see(b, '[data-move=room]')
    await close(b)
    const restored = await dump(b)
    assert.equal(restored.cards[1].length, 3)
    assert.equal(restored.moments[1].length, 4)
    assert(!JSON.stringify(restored.moments).includes('另一窗口'))
    assert.deepEqual(
      [...restored.projects[1]].sort(),
      [...original.projects[1]].sort(),
    )
    assert.deepEqual(
      [...restored.versions[1]].sort(),
      [...original.versions[1]].sort(),
    )
    await review(b)
    await see(b, '[data-move=noop]')
    await close(b)
    console.log(
      'PASS destructive restore requires explicit confirmation, last-write quota abort leaves library intact',
    )
    await open(b)
    await b.locator('#libraryFile').setInputFiles({
      name: 'bad.florafold',
      mimeType: 'application/octet-stream',
      buffer: fs.readFileSync(file).subarray(0, -2),
    })
    await read(b)
    await see(b, '[data-move=return]')
    await close(b)
    assert.deepEqual(await dump(b), restored)
    await open(a)
    await move(a, 'send')
    await a.uncheck('#lockFile')
    await move(a, 'create')
    assert.match(await a.locator('dialog [role=alert]').textContent(), /风险/)
    await a.check('#acceptPlain')
    await move(a, 'create')
    const [plain] = await Promise.all([
      a.waitForEvent('download'),
      tap(a, '#saveLibrary'),
    ])
    const publicFile = path.resolve(area, 'test-plain.florafold')
    await plain.saveAs(publicFile)
    const raw = fs.readFileSync(publicFile)
    assert(raw.includes(album))
    assert(
      !raw.includes('private-test-draft') &&
        !raw.includes('must-not-leave-this-device'),
    )
    await close(a)
    await open(b)
    await choose(b, publicFile)
    await read(b, null)
    await see(b, '[data-move=noop]')
    await close(b)
    for (const [width, height] of [
      [320, 660],
      [844, 390],
      [820, 1060],
      [1320, 900],
    ]) {
      await b.setViewportSize({ width, height })
      await open(b)
      await shot(b, 'width-' + width)
      await close(b)
    }
    // A partial source must fail visibly, without creating a truncated
    // backup or touching any of its other records. Only the test profile
    // is involved, after successful round-trip checks on all source rows.
    visible = a
    await a.evaluate(async (id) => {
      const library = await import('./test-works.js')
      await library.transact('readwrite', (tx) => tx.versions.delete([id, 1]))
    }, ids[1])
    const broken = await dump(a)
    await open(a)
    await move(a, 'send')
    await a.fill('#newPassword', password)
    await a.fill('#repeatPassword', password)
    await move(a, 'create')
    await see(a, '[data-move=return]')
    assert.match(
      await a.locator('dialog').textContent(),
      /作品与相册记录不一致/,
    )
    assert.equal(await a.locator('#saveLibrary').count(), 0)
    assert.deepEqual(await dump(a), broken)
    await close(a)
    console.log(
      'PASS incomplete source library blocked without writing a partial backup',
    )
    // A first visit, B first visit, B after a full reload. No extra
    // transfer requests during the retries or revisits within each page.
    assert.equal(traffic.filter((f) => f === 'transfer.js').length, 3)
    assert(
      !traffic.some(
        (f) =>
          f === 'flowers.js' ||
          f.startsWith('stems/') ||
          f.startsWith('botany/'),
      ),
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS damaged archive, consent for unencrypted file, unrelated secrets excluded, no model downloads, 5 widths',
    )
  } catch (e) {
    if (visible) {
      console.log(
        'Last step',
        await visible
          .locator('dialog')
          .first()
          .innerText({ timeout: 1500 })
          .catch(() => ''),
        errors.slice(-3),
      )
      await visible
        .screenshot({ path: area + '/failure.png', scale: 'css' })
        .catch(() => {})
    }
    throw e
  } finally {
    await browser.close()
  }
}
run().catch((e) => {
  console.error(e.stack.slice(0, 950))
  process.exitCode = 1
})
