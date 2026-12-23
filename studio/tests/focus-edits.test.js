import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { april } from '../src/free-example.js'
import { history, check, branch } from '../src/state.js'
import { onSurface } from '../src/autofocus.js'
import { sprig } from '../src/garden.js'

test('comparison recipes keep the same 11 poses, camera and head count', () => {
  const studio = check(april()),
    catalogue = check(april(true))
  const positions = (p) => p.stems.map(({ type, ...pose }) => pose)
  assert.deepEqual(positions(studio), positions(catalogue))
  assert.deepEqual(studio.camera, catalogue.camera)
  assert.equal(studio.stems.length, 11)
  assert.equal(studio.camera.lift + 8.6, 12)
  assert.equal(catalogue.stems.filter((b) => b.type === 2).length, 3)
  assert.equal(catalogue.stems.filter((b) => b.type === 0).length, 3)
  assert.equal(catalogue.stems.filter((b) => b.type === 5).length, 5)
  for (const [type, count] of [1, 1, 1, 6, 15, 0].entries()) {
    assert.equal(
      sprig(branch(1, type)).geometry.userData.focusHeads.length,
      count,
    )
  }
})

test('undoing a change of focus after orbit and zoom retains the viewpoint', () => {
  const p = april()
  const h = history(p)
  Object.assign(p.camera, { yaw: 10.4, zoom: 1.7, pitch: 20.1 })
  h.navigate(p.camera)
  p.camera.focus = 108
  h.record(p)
  const original = h.step(false, p.camera)
  assert.deepEqual(original.camera, { ...p.camera, focus: 0 })
  assert.deepEqual(h.step(true, original.camera).camera, p.camera)
})

test('only removal of the actual leaf releases a tulip surface anchor', () => {
  const b = branch(1, 6, 0, 0)
  const point = new Vector3(-2.64295, 15.86826, -4.89298)
  for (const removed of [[], [1], [1, 0]]) {
    const mesh = sprig({ ...b, removed })
    assert.equal(onSurface(mesh, point), !removed.includes(0))
  }
})

test('meter, toggle, tools, warning and status text contrast in both appearances', () => {
  const css = readFileSync(new URL('../src/style.css', import.meta.url), 'utf8')
  const colors = Object.fromEntries(
    [...css.matchAll(/--([a-z-]+): light-dark\(#(\w{6}), #(\w{6})\)/g)].map(
      ([, name, l, d]) => [name, [l, d]],
    ),
  )
  colors.status = css
    .match(/#afSubject\s*\{\s*color: light-dark\(#(\w{6}), #(\w{6})\)/)
    .slice(1)
  const L = (hex) =>
    hex.match(/../g).reduce((sum, raw, i) => {
      const c = parseInt(raw, 16) / 255
      return (
        sum +
        [0.2126, 0.7152, 0.0722][i] *
          (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
      )
    }, 0)
  for (const [fg, bg] of [
    ['status', 'paper'],
    ['warning-ink', 'paper'],
    ['secondary', 'panel'],
    ['ink', 'paper'],
    ['accent', 'tint'],
    ['accent', 'paper'],
    ['muted', 'paper'],
  ])
    for (const i of [0, 1]) {
      const a = L(colors[fg][i]),
        b = L(colors[bg][i])
      assert.ok(
        (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) >= 4.5,
        fg + ' ' + bg + ' ' + i,
      )
    }
})
