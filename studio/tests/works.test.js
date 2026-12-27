import test from 'node:test'
import assert from 'node:assert/strict'
import { branch, initial, serializeProject } from '../src/state.js'
import { preset } from '../src/collection.js'
import { listWorks, saveWork } from '../src/works.js'

test('the library accepts old and fitted projects without requiring an active renderer', async (t) => {
  // Deny database access even on future versions of Node with IndexedDB.
  const before = Object.getOwnPropertyDescriptor(globalThis, 'indexedDB')
  t.after(() => {
    if (before) Object.defineProperty(globalThis, 'indexedDB', before)
    else delete globalThis.indexedDB
  })
  Object.defineProperty(globalThis, 'indexedDB', {
    configurable: true,
    get() {
      throw new Error('denied')
    },
  })
  await assert.rejects(listWorks(), { code: 'unavailable' })
  const fitted = initial(true)
  fitted.hand = true
  fitted.drape = true
  fitted.stems = [branch(1, 55)]
  const old = initial(true)
  old.stems = [branch(1, 1)]
  old.stems[0].petals = { color: '#ffbb22', scale: 1 }
  Object.assign(old.camera, {
    focusMode: 'track',
    focus: 100,
    target: { id: 1, type: 1, point: [1, 2, 3], cut: 0 },
  })
  for (const p of [
    old,
    fitted,
    initial(true),
    initial(),
    initial(false, 4),
    initial(false, 5),
    ...[2, 3, 6, 7].map((n) => preset(n)),
  ]) {
    await assert.rejects(saveWork({ project: serializeProject(p) }), {
      code: 'unavailable',
    })
  }
})
test('never pass a draft, letter, stamp, URL or extra nested fields into the database', async () => {
  const doc = initial()
  for (const project of [
    undefined,
    { project: serializeProject(doc) },
    '{',
    '{}',
    JSON.stringify({ ...doc, letter: { text: 'note' } }),
    JSON.stringify({ ...doc, camera: { ...doc.camera, receipt: 'withdraw' } }),
    JSON.stringify({
      ...doc,
      stems: [{ ...doc.stems[0], removed: [{ stamp: 'private' }] }],
    }),
    JSON.stringify({ ...doc, spread: { note: 'private' } }),
    JSON.stringify({
      ...doc,
      layers: [{ ...doc.layers[0], message: 'private' }],
    }),
  ])
    await assert.rejects(saveWork({ project }), { code: 'invalid' })
  for (const cover of [
    'https://example.invalid/cover.jpg',
    'data:image/svg+xml;base64,YQ==',
    'data:image/jpeg;base64,' + 'a'.repeat(500000),
  ]) {
    await assert.rejects(saveWork({ project: serializeProject(doc), cover }), {
      code: 'invalid',
    })
  }
})
