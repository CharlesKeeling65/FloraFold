import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, branch, serializeProject } from '../studio/src/state.js'
import {
  createArchive,
  readArchive,
  verifyLibrary,
  fitsEncryptedBackup,
  totals,
} from '../studio/src/transfer-data.js'
import {
  packageRecords,
  inspectFile,
  fileLimit,
} from '../studio/src/transfer-codec.js'
import { applyRestore, planRestore } from '../studio/src/transfer-store.js'

const day = '2024-02-29'
const title = '晚春的铃兰'
const id = '12'.repeat(16)
const opt = { password: '雨后的湖畔 · 五月' }
const plain = { password: null }
function example() {
  const doc = initial(true)
  doc.title = title
  doc.stems.push(branch(1, 54))
  const project = serializeProject(doc)
  const shared = { revision: 1, title, count: 1, bg: doc.camera.bg }
  const card = {
    id,
    ...shared,
    updated: 1731000200123,
    createdDay: day,
    entries: 2,
    lastEntry: 1731000300000,
    journalSeq: 4,
    hand: false,
    vessel: 'vase',
    cover: '',
    favorite: true,
  }
  return {
    items: [
      {
        card,
        project,
        history: [1, 4].map((number) => ({
          moment: {
            ...shared,
            origin: number === 1,
            edits: 2,
            number,
            time: number === 1 ? card.updated : card.lastEntry,
            day,
            mood: '期待',
            note: '测试文本：<水边> & 🙂',
          },
          project,
          cover: '',
        })),
      },
    ],
    layout: {
      room: { slots: ['lotus', id, null], light: 'night' },
      windows: { style: 'cedar', season: 'winter' },
    },
  }
}
const raw = async (s = example()) => {
  const { card, project, history } = s.items[0]
  return packageRecords(
    [
      {
        format: 'FloraFold/Library/1',
        savedAt: Date.now(),
        layout: s.layout,
        works: 1,
        entries: history.length,
      },
      { card, project },
      ...history,
    ],
    2 + history.length,
    plain,
  )
}
test('library file is private by default, encrypted round trip preserves dates and deleted sequence gaps', async () => {
  const s = example()
  await assert.rejects(createArchive(s, {}), /密码/)
  const a = await createArchive(s, opt)
  const b = await createArchive(s, opt)
  assert.equal((await inspectFile(a)).encrypted, true)
  assert.notDeepEqual(await a.arrayBuffer(), await b.arrayBuffer())
  for (const text of [title, opt.password, '期待', '<水边>', id, day])
    assert(!Buffer.from(await a.arrayBuffer()).includes(text))
  const { savedAt, ...rest } = await readArchive(a, opt)
  assert(savedAt > 0)
  assert.deepEqual(rest, s)
  await assert.rejects(
    readArchive(a, { password: '不同的密码不能打开' }),
    /密码/,
  )
  const damaged = new Uint8Array(await a.arrayBuffer())
  damaged[damaged.length - 1] ^= 16
  await assert.rejects(readArchive(new Blob([damaged]), opt))
})
test('explicit unencrypted archive has frame checks and rejects extra bytes, oversized inputs and broken documents', async () => {
  const s = example(),
    file = await createArchive(s, plain)
  const { savedAt, ...rest } = await readArchive(file, {})
  assert.deepEqual(s, rest)
  const bytes = new Uint8Array(await file.arrayBuffer())
  bytes[bytes.length - 10] ^= 1
  for (const item of [
    new Blob([bytes]),
    file.slice(0, -8),
    new Blob([file, '!']),
    new Blob([s.items[0].project]),
    { size: fileLimit + 1 },
  ])
    await assert.rejects(readArchive(item))
  for (const damage of [
    (s) => (s.items[0].history[1].moment.number = 1),
    (s) => (s.items[0].card.favorite = 7),
    (s) => (s.items[0].card.stamp = 'private'),
    (s) => (s.items[0].card.cover = 'https://invalid.invalid/picture'),
    (s) => (s.items[0].history[1].cover = 'data:image/png;base64,AAAA'),
    (s) => (s.items[0].history[0].moment.day = '2023-02-29'),
    (s) => (s.layout.room.slots[2] = id),
    (s) => (s.layout.room.slots[2] = '34'.repeat(16)),
    (s) => (s.layout.windows.style = 'other'),
    (s) => (s.items[0].history[1].moment.note = 'a'.repeat(161)),
    (s) => (s.items[0].history[1].moment.edits = -1),
    (s) =>
      (s.items[0].history[0].project = s.items[0].project.replace(
        '"type":54',
        '"type":19332',
      )),
    (s) =>
      (s.items[0].project = s.items[0].project.replace(
        '"zoom":1',
        '"zoom":1234',
      )),
  ]) {
    const damaged = example()
    damage(damaged)
    await assert.rejects(readArchive(await raw(damaged)))
  }
})
test('merge or replace keeps coherent IDs and selects the matching version on a repeated import', async () => {
  const src = example(),
    local = example()
  local.items[0].history[0].moment.note = '此处已经编辑'
  local.layout.windows.style = 'veil'
  const p = planRestore(local, src, { useLayout: true })
  assert.equal(p.conflicts, 1)
  assert.deepEqual(p.result, { works: 2, entries: 4 })
  assert.notEqual(p.layout.room.slots[1], id)
  assert.equal(p.layout.room.slots[1], p.append[0].card.id)
  assert.deepEqual(p.remove, [])
  const merged = await verifyLibrary({
    items: [...local.items, ...p.append],
    layout: p.layout,
  })
  const repeated = planRestore(merged, src)
  assert.deepEqual(repeated.append, [])
  assert.equal(repeated.matches, 1)
  assert.equal(repeated.changedLayout, false)
  assert.equal(
    planRestore(local, src, { useLayout: false }).changedLayout,
    false,
  )
  const replace = planRestore(merged, src, { replace: true })
  assert.deepEqual(replace.remove, [id])
  assert.equal(replace.result.works, 1)
  assert.equal(merged.items[0].history[0].moment.note, '此处已经编辑')
})
test('empty, legacy and cancelled transfers do not invent entries', async () => {
  const s = example()
  s.items[0].history = []
  for (const k of [
    'bg',
    'vessel',
    'journalSeq',
    'entries',
    'lastEntry',
    'createdDay',
  ])
    delete s.items[0].card[k]
  assert.equal(
    (await readArchive(await createArchive(s, plain))).items[0].history.length,
    0,
  )
  s.items = []
  s.layout.room.slots = [null, 'lotus', null]
  assert.deepEqual((await readArchive(await createArchive(s, plain))).items, [])
  const controller = new AbortController()
  controller.abort()
  await assert.rejects(
    createArchive(s, { ...plain, signal: controller.signal }),
    { name: 'AbortError' },
  )
})

test('merge accounts for UTF-8, deduplication, redirects and the exact encrypted file boundary', async () => {
  const local = example(),
    incoming = example()
  incoming.items[0].history[0].moment.note = '新的记录 🌷'
  const sizes = new WeakMap()
  await verifyLibrary(local, { sizes })
  await verifyLibrary(incoming, { sizes })
  const plan = planRestore(local, incoming, { sizes })
  assert.equal(plan.exceedsLimit, false)
  assert.equal(plan.conflicts, 1)
  const merged = {
    layout: plan.layout,
    items: [...local.items, ...plan.append],
  }
  const bytes = (await createArchive(merged, opt)).size
  // Model additional complete history frames without allocating a 128 MiB
  // fixture in the unit suite. The integrated test exercises actual photos.
  const history = local.items[0].history
  const original = sizes.get(history)
  sizes.set(history, original + fileLimit - bytes)
  assert.equal(planRestore(local, incoming, { sizes }).exceedsLimit, false)
  sizes.set(history, sizes.get(history) + 1)
  const blocked = planRestore(local, incoming, { sizes })
  assert.equal(blocked.exceedsLimit, true)
  await assert.rejects(applyRestore(blocked), { code: 'large' })
  assert.equal(planRestore(local, local, { sizes }).exceedsLimit, false)
  assert.equal(
    planRestore(local, incoming, { sizes, replace: true }).exceedsLimit,
    false,
  )
  assert.equal(
    fitsEncryptedBackup(merged.layout, merged.items, totals(merged.items)),
    true,
  )
  assert.equal(
    fitsEncryptedBackup(merged.layout, [], { works: 1, entries: 100000 }),
    false,
  )
})
