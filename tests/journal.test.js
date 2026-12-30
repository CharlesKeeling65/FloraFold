import test from 'node:test'
import assert from 'node:assert/strict'
import { validDay, localDay, moods } from '../studio/src/works.js'
import { moodMark } from '../studio/src/journal.js'

test('a creation date stays on the local calendar, even around midnight and DST', () => {
  const previous = process.env.TZ
  try {
    for (const zone of [
      'Asia/Shanghai',
      'America/Los_Angeles',
      'Pacific/Kiritimati',
      'Pacific/Pago_Pago',
    ]) {
      process.env.TZ = zone
      assert.equal(localDay(new Date(2024, 1, 29, 0, 1)), '2024-02-29')
      assert.equal(localDay(new Date(2024, 1, 29, 23, 59)), '2024-02-29')
      for (const day of ['2024-02-29', '2024-03-10', '2024-11-03', localDay()])
        assert.equal(validDay(day), true)
      for (const day of [
        null,
        2025,
        '2023-02-29',
        '2024-02-30',
        '2025-11-31',
        '2023-2-5',
        '2023-01-01T00:00Z',
        '9999-01-01',
        '0000-02-29',
      ])
        assert.equal(validDay(day), false)
    }
  } finally {
    if (previous === undefined) delete process.env.TZ
    else process.env.TZ = previous
  }
})
test('mood markers only display the six known labels', () => {
  assert.equal(new Set(moods).size, 6)
  for (const mood of moods) assert.ok(moodMark(mood).includes(mood))
  for (const untrusted of ['<script>', 'other', '', false])
    assert.equal(moodMark(untrusted), '')
})
