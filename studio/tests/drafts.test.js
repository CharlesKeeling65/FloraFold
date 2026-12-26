import test from 'node:test'
import assert from 'node:assert/strict'
import { newKey, checkpoint, recent } from '../src/drafts.js'
import { branch, initial } from '../src/state.js'
import { initialLetter } from '../src/gift-print.js'

function store() {
  const values = new Map()
  return {
    get length() {
      return values.size
    },
    key: (i) => [...values.keys()][i],
    getItem: (k) => values.get(k),
    setItem: (k, v) => values.set(k, v),
    removeItem: (k) => values.delete(k),
  }
}
test('local recovery retains two validated revisions and never stores credentials', () => {
  const s = store(),
    k = newKey(),
    p = initial(true)
  const gift = {
    ...initialLetter(0, '春'),
    text: '一份测试',
    token: 'NO-SECRET',
    focus: { type: 7, id: 1, u: 0.1, v: 0.2, url: 'NO-SECRET' },
  }
  checkpoint(s, k, p)
  p.stems.push(branch(1, 7))
  checkpoint(s, k, p, gift)
  checkpoint(s, k, p, gift)
  const [doc] = recent(s)
  assert.deepEqual(doc.project, p)
  assert.equal(doc.previous.stems.length, 0)
  assert.equal(doc.letter.text, gift.text)
  assert.equal(s.getItem(k).includes('NO-SECRET'), false)
  checkpoint(s, k, p)
  assert.equal(s.getItem(k).includes(gift.text), false)
  const backup = s.getItem(k)
  p.stems.push(branch(1, 8))
  assert.throws(() => checkpoint(s, k, p))
  assert.equal(s.getItem(k), backup)
  s.setItem(k, JSON.stringify({ ...JSON.parse(backup), project: 'bad' }))
  assert.equal(recent(s)[0].previous.stems.length, 0)
})
test('failed writes keep old works and pruning never touches preferences or stamps', () => {
  const s = store(),
    p = initial(true)
  s.setItem('flora.other', 'kept')
  s.setItem(newKey(), '{')
  for (let i = 0; i < 5; i++) checkpoint(s, newKey(), p)
  assert.equal(recent(s).length, 3)
  assert.equal(s.getItem('flora.other'), 'kept')
  s.setItem = () => {
    throw Error('quota')
  }
  assert.throws(() => checkpoint(s, newKey(), p), /quota/)
  assert.equal(recent(s).length, 3)
})
