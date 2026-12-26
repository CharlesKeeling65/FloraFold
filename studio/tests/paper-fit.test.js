import test from 'node:test'
import assert from 'node:assert/strict'
import { branch, initial } from '../src/state.js'
import { sprig } from '../src/garden.js'
import { holderFor, shapeWrap } from '../src/containers.js'
import { fitPaper, beginPaper } from '../src/paper-fit.js'

function compare(a, b) {
  assert.equal(a.length, b.length)
  for (const [i, attr] of a.entries()) {
    assert.equal(attr.length, b[i].length)
    assert.equal(
      attr.findIndex((x, j) => x !== b[i][j]),
      -1,
      'changed attribute ' + i,
    )
  }
}

function example() {
  const p = initial(true)
  p.hand = true
  p.stems = [branch(1, 6, 0, 180, 0, 10)]
  const mesh = sprig(p.stems[0])
  return { p, mesh, get: () => mesh }
}

test('a tulip moving into the high fold opens the mouth only as much as needed', () => {
  const { p, mesh, get } = example(),
    b = p.stems[0]
  const snapshot = structuredClone(p),
    matrix = mesh.matrix.clone(),
    a = mesh.geometry.attributes.position.array.slice()
  const solve = beginPaper(p, get, b)
  assert.equal(solve(b).spread, 1)
  const high = { ...b, tilt: 24 },
    low = { ...high, az: 0 }
  const next = solve(high)
  assert.ok(next.spread > 1.2 && next.spread < 1.35)
  assert.equal(next.blocked, false)
  assert.equal(next.id, b.id)
  assert.deepEqual(next, fitPaper({ ...p, stems: [high] }, get))
  assert.equal(solve(low).spread, 1)
  assert.equal(solve(b).spread, 1)
  assert.deepEqual(p, snapshot)
  assert.deepEqual(mesh.matrix, matrix)
  assert.deepEqual(mesh.geometry.attributes.position.array, a)
})

test('a fixed tie reports congestion and does not expand on an original, bare, or bottled work', () => {
  const { p, get } = example()
  p.stems[0].tilt = 55
  const fit = fitPaper(p, get)
  assert.equal(fit.blocked, true)
  assert.equal(fit.id, 1)
  assert.ok(fit.spread <= 1.72)
  const unreachable = () => assert.fail('no paper to inspect')
  for (const doc of [initial(), { ...p, layers: [] }, { ...p, hand: false }]) {
    assert.equal(fitPaper(doc, unreachable).spread, doc.spread)
    assert.equal(
      beginPaper(doc, unreachable, doc.stems[0])(doc.stems[0]).blocked,
      false,
    )
  }
})

test('mini and standard measure the same fold, retain wider choices, and reset shape on every preview', () => {
  const { p, get } = example()
  p.stems[0].tilt = 24
  for (const wrapShape of ['fold', 'roll']) {
    p.wrapShape = wrapShape
    const mini = { ...p, vessel: 'mini' }
    assert.deepEqual(fitPaper(mini, get), fitPaper(p, get))
    assert.equal(fitPaper({ ...mini, spread: 1.7 }, get).spread, 1.7)
    const snapshot = (group) => {
      const attrs = []
      group.traverse((m) => {
        if (m.isMesh) {
          for (const key of ['position', 'normal'])
            attrs.push(m.geometry.attributes[key].array.slice())
          attrs.push(m.position.toArray())
        }
      })
      return attrs
    }
    const g = holderFor(mini)
    const neutral = snapshot(g)
    const wide = { ...mini, spread: 1.38 }
    shapeWrap(g, wide)
    shapeWrap(g, { ...mini, spread: 0.82 })
    shapeWrap(g, wide)
    compare(snapshot(g), snapshot(holderFor(wide)))
    shapeWrap(g, mini)
    compare(snapshot(g), neutral)
  }
})
