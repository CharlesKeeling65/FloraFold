// Called by works-check in its disposable profile before any works exist.
// Browser persistence, migration, simultaneous writers, and quota failures
// are tested with native IndexedDB rather than a memory shim.
const assert = require('node:assert/strict')
module.exports = async function checkAlbum({
  a,
  b,
  call,
  err,
  old,
  fitted,
  cover,
}) {
  const id = '1234567890abcde0'.repeat(2)
  const original = JSON.parse(old)
  const card = {
    id,
    revision: 4,
    title: original.title,
    updated: 1700000000000,
    count: original.stems.length,
    hand: false,
    cover,
    favorite: true,
  }
  await a.evaluate(
    ({ card, old }) =>
      new Promise((resolve, reject) => {
        const r = indexedDB.open('flora.studio.works', 1)
        r.onupgradeneeded = () => {
          const cards = r.result.createObjectStore('cards', { keyPath: 'id' })
          cards.createIndex('updated', 'updated')
          cards.add(card)
          r.result.createObjectStore('projects').add(old, card.id)
        }
        r.onerror = () => reject(r.error)
        r.onsuccess = () => {
          r.result.close()
          resolve()
        }
      }),
    { card, old },
  )
  const stats = () =>
    b.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const r = indexedDB.open('flora.studio.works')
          r.onerror = () => reject(r.error)
          r.onsuccess = () => {
            const db = r.result
            const keys = [
              'cards',
              'projects',
              'moments',
              'portraits',
              'versions',
            ]
            const t = db.transaction(keys, 'readonly')
            const counts = keys.map((key) => t.objectStore(key).count())
            t.oncomplete = () => {
              resolve([db.version, ...counts.map((c) => c.result)])
              db.close()
            }
            t.onabort = () => reject(t.error)
          }
        }),
    )
  const album = () => call(b, 'albumFor', id)
  const read = () => call(a, 'getWork', id)
  assert.deepEqual(await album(), { card, rows: [] })
  assert.deepEqual(await read(), { ...card, project: old })
  assert.deepEqual(await stats(), [3, 1, 1, 0, 0, 0])
  const journal = { day: '2024-12-31', mood: '想念', note: '只在花房里保存' }
  const next = await call(b, 'saveWork', {
    id,
    revision: 4,
    project: fitted,
    cover,
    journal,
  })
  let { rows, card: saved } = await album()
  assert.equal(saved.createdDay, '')
  assert.equal(saved.favorite, true)
  assert.equal(rows.length, 2)
  assert.equal(rows.at(-1).day, '')
  assert.equal(rows.at(-1).count, 1)
  assert.equal(rows[0].count, 2)
  assert.equal(rows[0].note, journal.note)
  assert.ok(!JSON.stringify(saved).includes(journal.note))
  assert.ok(!next.project.includes(journal.mood))
  assert.deepEqual(await call(b, 'portraitsFor', id, [1, 2, 7]), {
    1: cover,
    2: cover,
  })
  assert.equal(await err(a, 'portraitsFor', id, Array(17).fill(1)), 'invalid')
  for (const invalid of [
    { day: '2100-02-29' },
    { day: '1999-11-31' },
    { mood: 'other' },
    { note: 'x'.repeat(161) },
    { day: {} },
  ]) {
    assert.equal(
      await err(a, 'recordMoment', id, next.revision, {
        ...journal,
        ...invalid,
      }),
      'invalid',
    )
  }
  assert.deepEqual(await stats(), [3, 1, 1, 2, 2, 2])
  const amended = { ...journal, day: '2024-01-01' }
  const races = await Promise.all([
    err(a, 'editMoment', id, 1, 0, amended),
    err(b, 'editMoment', id, 1, 0, amended),
  ])
  assert.equal(races.filter((e) => e === 'conflict').length, 1)
  assert.equal(await err(b, 'deleteMoment', id, 1, 0), 'conflict')
  assert.equal(await err(b, 'copyMoment', id, 1, 0), 'conflict')
  assert.equal(
    await err(b, 'setCreationDay', id, amended.day, '2024-01-02'),
    'conflict',
  )
  assert.deepEqual(await read(), { ...next, createdDay: amended.day })
  let active = await call(a, 'saveWork', next)
  active = await call(b, 'renameWork', id, active.revision, '新标题')
  active = await call(a, 'toggleFavorite', id, active.revision)
  assert.equal((await album()).rows.length, 2)
  const copy = await call(b, 'copyMoment', id, 1, 1)
  assert.notEqual(copy.id, id)
  assert.equal(copy.count, 1)
  assert.equal(copy.entries, 1)
  assert.equal((await call(a, 'albumFor', copy.id)).rows[0].note, '')
  await call(b, 'deleteWork', copy.id, copy.revision)
  const before = await album()
  for (const name of ['moments', 'portraits', 'versions']) {
    const code = await b.evaluate(
      async ({ name, input }) => {
        const proto = IDBObjectStore.prototype,
          real = proto.add
        proto.add = function (...args) {
          if (this.name === name)
            throw new DOMException('Simulated quota', 'QuotaExceededError')
          return real.apply(this, args)
        }
        try {
          await library.saveWork(input)
        } catch (e) {
          return e.code
        } finally {
          proto.add = real
        }
      },
      { name, input: { ...active, project: old, cover, journal } },
    )
    assert.equal(code, 'quota')
    assert.deepEqual(await read(), active)
    assert.deepEqual(await album(), before)
    assert.deepEqual(await stats(), [3, 1, 1, 2, 2, 2])
  }
  await call(b, 'deleteMoment', id, 1, 1)
  await call(a, 'setCreationDay', id, amended.day, '2024-01-02')
  assert.equal(
    await err(b, 'setCreationDay', id, amended.day, journal.day),
    'conflict',
  )
  await call(a, 'deleteMoment', id, 2, 0)
  assert.equal((await read()).createdDay, '2024-01-02')
  assert.equal((await read()).lastEntry, 0)
  assert.equal(await call(b, 'recordMoment', id, active.revision, journal), 3)
  await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      call(i % 2 ? a : b, 'recordMoment', id, active.revision, {
        ...journal,
        note: String(i),
      }),
    ),
  )
  const records = (await album()).rows
  assert.equal(records.length, 21)
  assert.equal(new Set(records.map((r) => r.number)).size, records.length)
  assert.equal(records[0].number, 23)
  assert.equal((await read()).revision, active.revision)
  assert.deepEqual(await stats(), [3, 1, 1, 21, 21, 21])
  await call(b, 'deleteWork', id, active.revision)
  assert.equal(await err(a, 'albumFor', id), 'missing')
  assert.deepEqual(await stats(), [3, 0, 0, 0, 0, 0])
  console.log(
    'PASS v1 migration, private dates, snapshot copies, 2 tabs, 20 concurrent notes, 3 quota aborts and complete deletion',
  )
}
