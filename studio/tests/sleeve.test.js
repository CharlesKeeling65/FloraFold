import assert from 'node:assert/strict'
import test from 'node:test'
import { preset } from '../src/collection.js'
import { holderFor, shapeWrap } from '../src/containers.js'
import { initial } from '../src/state.js'

const radius = (p, k) => Math.hypot(p.getX(k), p.getZ(k))

// Neighbouring sheets have different rim heights and therefore different
// vertical sample positions. Compare at equal heights, at every breakpoint
// of both profiles. Between those points the triangle edges are linear.
function clearance(inner, outer) {
  let rows = 1
  while (inner.getY(rows) > inner.getY(rows - 1)) rows++
  assert.equal(inner.count % rows, 0)
  assert.equal(inner.count, outer.count)
  let min = Infinity
  for (let base = 0; base < inner.count; base += rows) {
    const end = base + rows - 1
    let a = base
    let b = base
    while (a < end && b < end) {
      const low = Math.max(inner.getY(a), outer.getY(b))
      const high = Math.min(inner.getY(a + 1), outer.getY(b + 1))
      assert.ok(high >= low)
      const value = (p, k, h) => {
        const t = (h - p.getY(k)) / (p.getY(k + 1) - p.getY(k))
        return radius(p, k) * (1 - t) + radius(p, k + 1) * t
      }
      min = Math.min(
        min,
        value(outer, b, low) - value(inner, a, low),
        value(outer, b, high) - value(inner, a, high),
      )
      if (inner.getY(a + 1) === high) a++
      if (outer.getY(b + 1) === high) b++
    }
  }
  return min
}

test('six independently cut sleeves retain their order and clear the tie at both spread limits', () => {
  for (const wrapShape of ['fold', 'roll']) {
    for (const ribbon of [1, 2]) {
      const p = preset(3)
      p.wrapShape = wrapShape
      p.ribbon = ribbon
      p.layers = Array.from({ length: 6 }, (_, n) => p.layers[n % 2])
      const holder = holderFor(p)
      const papers = []
      const ties = []
      holder.traverse((m) => {
        if (!m.isMesh) return
        const attr = m.geometry.attributes.position
        if (m.userData.ribbon) ties.push([attr, attr.array.slice()])
        else papers.push(attr)
      })
      assert.equal(papers.length, 6)
      assert.ok(ties.length)
      for (const spread of [0.74, 1.72, 1]) {
        shapeWrap(holder, { ...p, spread })
        for (let i = 1; i < papers.length; i++)
          assert.ok(clearance(papers[i - 1], papers[i]) > 0.1)
        for (const [attr, baseline] of ties) {
          assert.deepEqual(attr.array, baseline)
          // The front knot and belt must all stay outside the outer sheet's
          // widest crease at the grip, including the cotton belt.
          for (let i = 0; i < attr.count; i++)
            if (attr.getY(i) < 0 && attr.getY(i) > -1.6)
              assert.ok(radius(attr, i) > 3.9 + 5 * 0.26 + 0.07)
        }
      }
    }
  }
})

test('the high ribbon follows the original hydrangea rim without cumulative preview drift', () => {
  const p = initial(false, 4)
  p.originalWrap = false
  const holder = holderFor(p)
  const bow = holder.children.find((m) => m.userData.ribbon)
  const start = bow.geometry.attributes.position.array.slice()
  p.spread = 1.72
  shapeWrap(holder, p)
  assert.notDeepEqual(bow.geometry.attributes.position.array, start)
  assert.deepEqual(
    bow.geometry.attributes.position.array,
    holderFor(p).children.find((m) => m.userData.ribbon).geometry.attributes
      .position.array,
  )
  shapeWrap(holder, { ...p, spread: 1 })
  assert.deepEqual(bow.geometry.attributes.position.array, start)
})
