import test from 'node:test'
import assert from 'node:assert/strict'
import {
  readScenery,
  writeScenery,
  calendarSeason,
  seasons,
  interiors,
} from '../studio/src/scenery.js'

test('season follows local month including the February leap day', () => {
  const actual = Array.from({ length: 12 }, (_, m) =>
    calendarSeason(new Date(2028, m + 1, 0, 23, 59)),
  )
  assert.deepEqual(
    actual,
    'winter winter spring spring spring summer summer summer autumn autumn autumn winter'.split(
      ' ',
    ),
  )
})
test('styling ignores untrusted keys and requires no storage permission to preview', () => {
  const data = new Map()
  const store = {
    getItem: (k) => data.get(k),
    setItem: (k, v) => data.set(k, v),
  }
  for (const season of [...Object.keys(seasons), 'auto'])
    for (const style of Object.keys(interiors)) {
      assert(
        writeScenery({ season, style, project: 'not part of the room' }, store),
      )
      assert.deepEqual(readScenery(store), { season, style })
    }
  assert.equal(data.size, 1)
  writeScenery({ season: 'toString', style: ['cedar'] }, store)
  assert.deepEqual(readScenery(store), { season: 'auto', style: 'veil' })
  assert.equal(writeScenery({ style: 'plaster' }, {}), false)
  assert.deepEqual(readScenery({}), { season: 'auto', style: 'veil' })
})
