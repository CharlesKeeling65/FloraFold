// Dedicated, isolated Chromium profile: no network, no access to real projects.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { chromium } = require('playwright')

async function check() {
  const { initial, branch, serializeProject } =
    await import('../studio/src/state.js')
  const doc = initial(true)
  doc.stems.push(branch(1, 55))
  doc.title = '春日'
  const old = serializeProject(doc)
  doc.stems.push(branch(2, 54))
  doc.hand = true
  doc.drape = true
  const fitted = serializeProject(doc)

  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    headless: true,
    args: [
      '--disable-background-networking',
      '--disable-sync',
      '--disable-gpu',
    ],
  })
  try {
    const context = await browser.newContext()
    const root = 'https://works.invalid/'
    const source = fs.readFileSync('studio/src/works.js', 'utf8')
    await context.route('**/*', (route) => {
      const url = route.request().url()
      if (url === root)
        return route.fulfill({
          contentType: 'text/html',
          body: '<!doctype html><title>Library check</title>',
        })
      if (url === root + 'works.js')
        return route.fulfill({ contentType: 'text/javascript', body: source })
      return route.abort()
    })
    const errors = []
    async function tab() {
      const p = await context.newPage()
      p.on('pageerror', (e) => errors.push(e.message))
      await p.goto(root)
      await p.evaluate(async () => {
        window.library = await import('./works.js')
      })
      return p
    }
    const call = (p, api, ...args) =>
      p.evaluate(([api, args]) => library[api](...args), [api, args])
    const err = (p, api, ...args) =>
      p.evaluate(
        async ([api, args]) => {
          try {
            await library[api](...args)
          } catch (e) {
            return e.code
          }
        },
        [api, args],
      )
    const writeTab = await tab()
    const cover = await writeTab.evaluate(() => {
      // Force collisions on timestamps in this tab; a fresh tab must
      // still see the latest explicitly saved project at the top.
      const time = Date.now()
      Date.now = () => time
      localStorage.setItem('flora.studio.draft.1.test', 'old autosave')
      const c = document.createElement('canvas')
      c.width = c.height = 96
      c.getContext('2d').fillRect(0, 0, 96, 96)
      return c.toDataURL('image/jpeg', 0.7)
    })
    const reader = await tab()
    await require('./album-storage.cjs')({
      a: writeTab,
      b: reader,
      call,
      err,
      old,
      fitted,
      cover,
    })
    await reader.close()
    const oldest = await call(writeTab, 'saveWork', {
      project: old,
      cover,
      letter: { text: 'private' },
      receipt: 'withdraw',
    })
    assert.equal(oldest.revision, 1)
    assert.equal(oldest.project, old)
    assert.equal(oldest.favorite, false)
    assert.equal(oldest.cover, cover)
    assert.ok(
      !Object.hasOwn(oldest, 'receipt') && !Object.hasOwn(oldest, 'letter'),
    )
    for (let n = 2; n <= 10; n++)
      await call(writeTab, 'saveWork', {
        project: JSON.stringify({ ...JSON.parse(fitted), title: '花束 ' + n }),
        cover,
      })
    await writeTab.close()
    const a = await tab()
    const b = await tab()
    const items = await call(a, 'listWorks')
    assert.equal(items.length, 10)
    assert.equal(items[0].title, '花束 10')
    assert.equal(items.at(-1).title, '春日')
    assert.ok(
      items.every((w) => !Object.hasOwn(w, 'project') && w.cover === cover),
    )
    assert.deepEqual(await call(a, 'listWorks', 1), items.slice(0, 1))
    assert.deepEqual(await call(a, 'getWork', oldest.id), oldest)
    console.log('PASS ten named works, covers, first work reopened across tabs')

    const { id, revision } = oldest
    const changed = await call(a, 'saveWork', {
      id,
      revision,
      project: fitted,
      cover,
    })
    assert.equal(changed.project, fitted)
    assert.equal(changed.hand, true)
    assert.equal(changed.count, 2)
    assert.equal(
      await err(b, 'saveWork', { id, revision, project: old, cover }),
      'conflict',
    )
    assert.equal(await err(b, 'deleteWork', id, revision), 'conflict')
    const contenders = await Promise.allSettled([
      call(a, 'renameWork', id, changed.revision, '青'),
      call(b, 'renameWork', id, changed.revision, '白'),
    ])
    const wins = contenders.filter((x) => x.status === 'fulfilled')
    assert.equal(wins.length, 1)
    const winner = wins[0].value
    assert.equal(winner.revision, 3)
    assert.equal(
      await err(a, 'renameWork', id, winner.revision, '  '),
      'invalid',
    )
    assert.equal(
      await err(a, 'renameWork', id, winner.revision, 'a'.repeat(49)),
      'invalid',
    )
    const renamed = await call(
      a,
      'renameWork',
      id,
      winner.revision,
      '🌸'.repeat(24),
    )
    const favorite = await call(b, 'toggleFavorite', id, renamed.revision)
    const copy = await call(b, 'duplicateWork', id, favorite.revision)
    assert.notEqual(copy.id, id)
    assert.equal(copy.revision, 1)
    assert.equal(copy.favorite, false)
    assert.equal(copy.title, '🌸'.repeat(22) + ' 副本')
    assert.deepEqual(JSON.parse(copy.project), {
      ...JSON.parse(fitted),
      title: copy.title,
    })
    assert.deepEqual(await call(a, 'getWork', id), favorite)
    await call(a, 'deleteWork', copy.id, copy.revision)
    assert.equal(await err(b, 'getWork', copy.id), 'missing')
    assert.equal(await err(b, 'saveWork', copy), 'missing')
    assert.equal((await call(a, 'listWorks')).length, 10)
    console.log(
      'PASS 0.8.5 and drape projects, conflict protection, rename/duplicate/delete/favorite',
    )

    // Write metadata first, then inject a quota error while writing the
    // project or a read-back mismatch. Both stores must roll back together.
    for (const code of ['quota', 'invalid']) {
      const result = await a.evaluate(
        async ([next, code]) => {
          const proto = IDBObjectStore.prototype,
            real = proto.put
          proto.put = function (value, key) {
            if (this.name === 'projects') {
              if (code === 'quota')
                throw new DOMException(
                  'Test storage limit',
                  'QuotaExceededError',
                )
              return real.call(this, '{}', key)
            }
            return real.apply(this, arguments)
          }
          try {
            await library.saveWork(next)
          } catch (e) {
            return e.code
          } finally {
            proto.put = real
          }
        },
        [{ id, revision: favorite.revision, project: old, cover: '' }, code],
      )
      assert.equal(result, code)
      assert.deepEqual(await call(b, 'getWork', id), favorite)
      assert.equal((await call(b, 'listWorks')).length, 10)
    }
    assert.equal(
      await b.evaluate(() => localStorage.getItem('flora.studio.draft.1.test')),
      'old autosave',
    )
    await a.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const request = indexedDB.open('flora.studio.works', 3)
          request.onupgradeneeded = () =>
            request.result.createObjectStore('future')
          request.onsuccess = () => {
            request.result.close()
            resolve()
          }
          request.onerror = () => reject(request.error)
        }),
    )
    assert.equal(await err(b, 'deleteWork', id, favorite.revision), 'newer')
    assert.equal(await err(b, 'saveWork', favorite), 'newer')
    assert.deepEqual(await call(b, 'getWork', id), favorite)
    console.log(
      'PASS older app can read a newer library without overwriting it',
    )
    assert.deepEqual(errors, [])
    console.log(
      'PASS simulated quota abort and corrupt read-back preserve project, cover, revision and draft',
    )
  } finally {
    await browser.close()
  }
}
check().catch((e) => {
  console.error(e.stack?.slice(0, 600))
  process.exitCode = 1
})
