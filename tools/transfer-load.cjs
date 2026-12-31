// Optional local load test. Use real save APIs and only the public, bundled
// samples. Never inspect a personal profile. The timings describe this host.
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const full = process.argv.includes('--catalog')
async function clock(p, label, work) {
  await p.evaluate(() => {
    let last = performance.now()
    const ticks = { first: last, last, gap: 0 }
    ticks.timer = setInterval(() => {
      const now = performance.now()
      ticks.gap = Math.max(ticks.gap, now - ticks.last)
      ticks.last = now
    }, 16)
    globalThis.benchmarkLibrary = ticks
  })
  await work()
  const stats = await p.evaluate(() => {
    const ticks = globalThis.benchmarkLibrary
    clearInterval(ticks.timer)
    const now = performance.now()
    delete globalThis.benchmarkLibrary
    return {
      elapsed: Math.round(now - ticks.first),
      maxTimerGap: Math.round(Math.max(ticks.gap, now - ticks.last)),
    }
  })
  console.log('MEASURE', label, 'ms', stats)
}
// Compare each key and value in isolation. Do not send the entire gallery
// through the browser protocol, which could dwarf the cost of the transfer.
async function inventory(p) {
  return p.evaluate(async () => {
    const lib = await import('./test-works.js')
    const result = {}
    for (const store of [
      'cards',
      'projects',
      'moments',
      'portraits',
      'versions',
    ]) {
      const checks = await lib.transact(
        'readonly',
        (tx) => {
          const pending = []
          tx.read(tx[store].openCursor(), (cursor) => {
            if (!cursor) return tx.done(pending)
            const bytes = new TextEncoder().encode(
              JSON.stringify([cursor.key, cursor.value]),
            )
            pending.push(
              crypto.subtle
                .digest('SHA-256', bytes)
                .then((buffer) => Array.from(new Uint8Array(buffer)).join('.')),
            )
            cursor.continue()
          })
        },
        true,
      )
      result[store] = await Promise.all(checks)
    }
    return result
  })
}
module.exports = async ({
  device,
  area,
  docs,
  open,
  see,
  move,
  tap,
  choose,
  read,
  password,
  errors,
}) => {
  if (full) docs = (await import('./transfer-presets.mjs')).fixtures()
  const count = full ? docs.length : 36,
    frames = full ? 3 : 12
  const a = await device(390, 844)
  a.setDefaultTimeout(75000)
  async function fill(page, count) {
    await page.evaluate(
      async ({ docs, count, frames, full }) => {
        const lib = await import('./test-works.js')
        const workIds = []
        for (let i = 0; i < count; i++) {
          const data = docs[full ? i : i % 3]
          const p = JSON.parse(data.project)
          if (!full) p.title = '第 ' + (i + 1) + ' 瓶'
          const journal = (n) => ({
            mood: lib.moods[(i + n) % lib.moods.length],
            day: '2025-03-' + String(n).padStart(2, '0'),
            note: '第 ' + (i + 1) + ' 瓶的第 ' + n + ' 条记录。',
          })
          const saved = await lib.saveWork({
            project: JSON.stringify(p),
            cover: data.cover,
            journal: journal(1),
          })
          workIds.push(saved.id)
          for (let j = 2; j <= frames; j++)
            await lib.recordMoment(saved.id, saved.revision, journal(j))
        }
        localStorage.setItem(
          'flora.studio.room.1',
          JSON.stringify({ slots: workIds.slice(-3), light: 'night' }),
        )
        localStorage.setItem(
          'flora.studio.windows.1',
          JSON.stringify({ season: 'winter', style: 'cedar' }),
        )
      },
      { docs, count, frames, full },
    )
  }
  await fill(a, count)
  const original = await inventory(a)
  assert.equal(original.cards.length, count)
  assert.equal(original.moments.length, count * frames)
  console.log('PASS fixtures', count, 'works', count * frames, 'records')
  await a.reload()
  await see(a, '#matches article')
  await open(a)
  async function setup() {
    await move(a, 'send')
    await a.fill('#newPassword', password)
    await a.fill('#repeatPassword', password)
  }
  await setup()
  await move(a, 'create')
  await move(a, 'cancel')
  await see(a, '[data-move=load]')
  await a.waitForTimeout(250)
  await setup()
  await clock(a, 'export', async () => {
    await move(a, 'create')
    await see(a, '#saveLibrary')
  })
  const [download] = await Promise.all([
    a.waitForEvent('download'),
    tap(a, '#saveLibrary'),
  ])
  const file = path.resolve(
    area,
    full ? 'catalog-test.florafold' : 'load-test.florafold',
  )
  await download.saveAs(file)
  const bytes = fs.statSync(file).size
  console.log('PASS encrypted library size', bytes, 'bytes')
  assert(bytes > (full ? 4 : 20) * 1024 * 1024)
  await tap(a, 'dialog [data-close]')
  assert.deepEqual(await inventory(a), original)
  await a.context().close()
  const b = await device(390, 844, 'dark')
  b.setDefaultTimeout(75000)
  await open(b)
  await choose(b, file)
  await b.fill('#unlock', password)
  await move(b, 'open')
  await move(b, 'cancel')
  await see(b, '[data-move=load]')
  await b.waitForTimeout(250)
  assert.equal((await inventory(b)).cards.length, 0)
  await choose(b, file)
  await clock(b, 'verify', () => read(b))
  assert(
    await b.locator('.move-lines').count(),
    await b.locator('dialog').innerText(),
  )
  assert.equal((await inventory(b)).cards.length, 0)
  if (full) {
    // Trigger a late write error after several success callbacks. The
    // browser must never have committed a prefix of the incoming library.
    await b.evaluate(() => {
      const add = IDBObjectStore.prototype.add
      let n = 0
      IDBObjectStore.prototype.add = function (...args) {
        if (this.name === 'portraits' && ++n === 53) {
          IDBObjectStore.prototype.add = add
          throw new DOMException('Unavailable', 'QuotaExceededError')
        }
        return add.apply(this, args)
      }
    })
    await move(b, 'restore')
    await see(b, '[data-move=return]')
    assert.match(await b.locator('dialog').innerText(), /空间不足/)
    assert(Object.values(await inventory(b)).every((col) => col.length === 0))
    await move(b, 'return')
    await see(b, '[data-move=load]')
    await choose(b, file)
    await read(b)
    console.log(
      'PASS late quota error on portrait 53, all stores clean and ready to retry',
    )
  }
  await clock(b, 'commit', async () => {
    await move(b, 'restore')
    await see(b, '[data-move=room]')
  })
  await move(b, 'room')
  await see(
    b,
    '#roomStage[data-light=night][data-interior=cedar][data-season=winter]',
  )
  await b.reload()
  await see(
    b,
    '#roomStage[data-light=night][data-interior=cedar][data-season=winter] #pieces img',
  )
  assert.deepEqual(await inventory(b), original)
  assert.deepEqual(errors, [])
  console.log(
    'PASS both cancellations and reload, exact match across 5 stores',
    2 * count + 3 * count * frames,
    'records',
  )
  if (!full && process.argv.includes('--capacity')) {
    await b.context().close()
    const c = await device(390, 844)
    c.setDefaultTimeout(90000)
    // Repeat the same three real covers, with distinct IDs and daily notes.
    // Both libraries fit individually. Their union cannot be re-exported.
    const extra = Math.ceil((((129 * 1024 * 1024) / bytes - 1) * count) / 3) * 3
    await fill(c, extra)
    const before = await inventory(c)
    await c.reload()
    await see(c, '#matches article')
    await open(c)
    await move(c, 'send')
    await c.fill('#newPassword', password)
    await c.fill('#repeatPassword', password)
    await move(c, 'create')
    await see(c, '#saveLibrary')
    const [large] = await Promise.all([
      c.waitForEvent('download'),
      tap(c, '#saveLibrary'),
    ])
    const otherBytes = fs.statSync(await large.path()).size
    const limit = 128 * 1024 * 1024
    assert(
      otherBytes < limit && bytes < limit && bytes + otherBytes > limit + 1024,
    )
    await tap(c, 'dialog [data-close]')
    await open(c)
    await choose(c, file)
    await read(c)
    const blocked = async () => {
      const content = await c.locator('dialog').innerText()
      assert.match(content, /无法合并。本机内容没有改变/)
      assert.match(content, /128 MiB 的上限，无法再次整库备份/)
      assert.equal(await c.locator('[data-move=restore]').count(), 0)
    }
    await blocked()
    await tap(c, '#replaceLibrary')
    await see(c, '[data-move=restore]')
    await tap(c, '#mergeLibrary')
    await blocked()
    await c.screenshot({
      path: path.join(area, 'over-limit.png'),
      scale: 'css',
    })
    await tap(c, 'dialog [data-close]')
    assert.deepEqual(await inventory(c), before)
    assert.deepEqual(errors, [])
    console.log(
      'PASS merge limit',
      otherBytes,
      '+',
      bytes,
      'bytes',
      extra + count,
      'works',
      (extra + count) * frames,
      'records; both input libraries intact',
    )
  }
}
