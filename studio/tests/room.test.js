import test from 'node:test'
import assert from 'node:assert/strict'
import { gallery } from '../src/gallery.js'
import {
  dailyStudy,
  placeInRoom,
  readRoom,
  resolveRoom,
  roomKey,
  writeRoom,
} from '../src/room.js'

const a = '0123456789abcdef'.repeat(2)
const b = 'b'.repeat(32)
const c = 'c'.repeat(32)
const initial = { slots: ['coral-vase', 'lotus', 'freckle-vase'], light: 'day' }

function local(raw = null) {
  return {
    getItem(key) {
      assert.equal(key, roomKey)
      return raw
    },
    setItem(key, value) {
      assert.equal(key, roomKey)
      raw = value
    },
  }
}

test('the room stores only three references and one light preference', () => {
  const storage = local()
  const room = readRoom(storage)
  assert.deepEqual(room, initial)
  for (const key of room.slots) assert.ok(gallery.some((g) => g.key === key))
  room.slots[1] = a
  assert.deepEqual(readRoom(storage), initial)
  const saved = { slots: [null, a, 'lotus'], light: 'dusk' }
  writeRoom(
    { ...saved, project: 'draft', message: 'private', cover: 'photo' },
    storage,
  )
  assert.deepEqual(JSON.parse(storage.getItem(roomKey)), saved)
  assert.deepEqual(readRoom(storage), saved)
  const empty = { slots: [null, null, null], light: 'night' }
  writeRoom(empty, storage)
  assert.deepEqual(readRoom(storage), empty)
})

test('bad records cannot inject links, unknown samples or duplicate works', () => {
  for (const broken of ['{', 'null', '[]', '{"slots":[1]}'])
    assert.deepEqual(readRoom(local(broken)), initial)
  const damaged = local(
    JSON.stringify({ slots: ['http://invalid/', a, a], light: 'unknown' }),
  )
  assert.deepEqual(readRoom(damaged), { slots: [null, a, null], light: 'day' })
  writeRoom(
    { slots: [['lotus'], a.toUpperCase(), 'sun-trio'], light: [] },
    damaged,
  )
  assert.deepEqual(readRoom(damaged), {
    slots: [null, null, null],
    light: 'day',
  })
})

test('unavailable storage and failed writes leave the caller in control', () => {
  const blocked = () => {
    throw Error('denied')
  }
  const denied = { getItem: blocked, setItem: blocked }
  assert.deepEqual(readRoom(denied), initial)
  assert.throws(() => writeRoom(initial, denied), /未能保存/)
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  try {
    Object.defineProperty(globalThis, 'localStorage', {
      get: blocked,
      configurable: true,
    })
    assert.deepEqual(readRoom(), initial)
    assert.throws(() => writeRoom(initial), /未能保存/)
  } finally {
    if (descriptor)
      Object.defineProperty(globalThis, 'localStorage', descriptor)
    else delete globalThis.localStorage
  }
})

test('placing, moving and swapping never mutate saved positions or duplicate works', () => {
  const old = Object.freeze({
    slots: Object.freeze([a, b, null]),
    light: 'night',
  })
  const swapped = placeInRoom(old, 1, a)
  assert.deepEqual(swapped, { slots: [b, a, null], light: 'night' })
  assert.deepEqual(placeInRoom(swapped, 1, b), old)
  assert.deepEqual(placeInRoom(old, 2, b).slots, [a, null, b])
  assert.deepEqual(placeInRoom(old, 1, null).slots, [a, null, null])
  assert.deepEqual(placeInRoom(old, 1, c).slots, [a, c, null])
  assert.deepEqual(placeInRoom(old, 0, a), old)
  assert.deepEqual(placeInRoom(initial, 0, 'lotus').slots, [
    'lotus',
    'coral-vase',
    'freckle-vase',
  ])
  for (const i of [-1, 3, 0.5, '1'])
    assert.throws(() => placeInRoom(old, i, c), RangeError)
  for (const v of [false, undefined, '', a.toUpperCase(), ['lotus']])
    assert.throws(() => placeInRoom(old, 1, v), RangeError)
})

test('missing and blank projects are hidden without forgetting the room', () => {
  const layout = { slots: [a, b, 'lotus'], light: 'dusk' }
  const cards = [
    { id: a, count: 0 },
    { id: c, count: 12 },
  ]
  assert.deepEqual(resolveRoom(layout, cards), {
    slots: [null, null, 'lotus'],
    light: 'dusk',
  })
  assert.deepEqual(
    resolveRoom(layout, [
      { id: a, count: 1 },
      { id: b, count: 2 },
    ]),
    layout,
  )
  assert.deepEqual(layout.slots, [a, b, 'lotus'])
})

test('fourteen real studies turn over at local midnight and repeat after two weeks', () => {
  const date = (n, hour = 0) => new Date(2026, 2, 1 + n, hour, hour ? 59 : 0)
  const keys = new Set()
  for (let i = 0; i < 14; i++) {
    const study = dailyStudy(date(i))
    assert.deepEqual(study, dailyStudy(date(i, 23)))
    assert.deepEqual(study, dailyStudy(date(i + 14)))
    assert.ok(gallery.some((g) => g.key === study.key))
    assert.ok(study.title.length && study.title.length <= 9)
    assert.ok(study.task.length && study.task.length <= 40)
    keys.add(study.key)
  }
  assert.equal(keys.size, 14)
  const first = dailyStudy(date(0))
  first.task = ''
  assert.ok(dailyStudy(date(0)).task)
})

test('packaged room storage commits only a layout and reports write failures', () => {
  const storage = local()
  globalThis.FloraFoldRoom = storage
  try {
    const saved = { slots: [a, b, null], light: 'dusk' }
    writeRoom({ ...saved, project: 'draft', cover: 'image' })
    assert.deepEqual(JSON.parse(storage.getItem(roomKey)), saved)
    assert.deepEqual(readRoom(), saved)
    assert.deepEqual(readRoom(local()), initial)
    storage.setItem = () => {
      throw Error('disk full')
    }
    assert.throws(() => writeRoom(initial), /花房布置/)
    assert.deepEqual(readRoom(), saved)
  } finally {
    delete globalThis.FloraFoldRoom
  }
})
