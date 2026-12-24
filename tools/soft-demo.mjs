// node tools/soft-demo.mjs   ->   dist/soft-demo.html (standalone)
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { Triangle, Vector3 } from 'three'
import {
  ball,
  samples,
  strip,
  columns,
  dragInput,
  response,
} from './soft-demo-contact.js'

for (const [kind, spec] of Object.entries(samples)) {
  assert.equal(dragInput(kind, 0, 100), spec.stop)
  assert.equal(dragInput(kind, 100, -100), 0)
  assert.ok(dragInput(kind, 100, -0.1) < spec.stop)
  assert.equal(dragInput(kind, 0, ball.gap), 23)
  let slope = Infinity
  for (let j = 23; j < spec.stop; j++) {
    const delta = response(kind, j + 1).angle - response(kind, j).angle
    assert.ok(delta > 0 && delta <= slope + 1e-10)
    slope = delta
  }
  const { positions, indices, update, rest } = strip(kind)
  const original = positions.slice(),
    root = original.slice(0, columns * 3)
  const sphere = new Vector3(ball.x, 0, 0),
    t = new Triangle(),
    p = new Vector3()
  let last = Infinity,
    min = Infinity,
    max = 0,
    checks = 0
  for (let i = 0; i <= 200; i++) {
    const { angle, tip, top, gap } = update(i / 2)
    assert.ok(angle >= 0 && angle <= spec.limit + 1e-8)
    assert.ok(top <= last + 1e-7 && Number.isFinite(top))
    assert.deepEqual(positions.subarray(0, root.length), root)
    if (i / 2 >= spec.stop) assert.equal(angle, spec.limit)
    last = top
    sphere.y = top
    let clear = Infinity
    for (let j = 0; j < indices.length; j += 3) {
      t.a.fromArray(positions, 3 * indices[j])
      t.b.fromArray(positions, 3 * indices[j + 1])
      t.c.fromArray(positions, 3 * indices[j + 2])
      t.closestPointToPoint(sphere, p)
      clear = Math.min(clear, p.distanceTo(sphere) - ball.radius)
      checks++
    }
    assert.ok(clear >= 0, kind + ' intersects at ' + i / 2)
    if (!gap) {
      min = Math.min(min, clear)
      max = Math.max(max, clear)
      assert.ok(clear < 0.06, 'unintended gap')
    }
    if (i === 200) {
      const stopped = positions.slice()
      update(spec.stop)
      assert.deepEqual(positions, stopped)
      assert.ok(update(spec.stop - 0.5).top > top)
      console.log(kind, { checks, min, max, angle, tipDrop: rest.tip - tip })
    }
  }
  update(0)
  assert.deepEqual(positions, original)
}
if (!process.argv.includes('--check')) {
  const { outputFiles } = await build({
    entryPoints: ['tools/soft-demo-view.js'],
    write: false,
    minify: true,
    format: 'iife',
    bundle: true,
    target: 'es2020',
    legalComments: 'none',
  })
  const script = outputFiles[0].text.replaceAll('</script', '<\\/script')
  const read = (path) => readFile(path, 'utf8')
  const html = (await read('tools/soft-demo-view.html')).replace(
    '/*script*/',
    () => script,
  )
  await mkdir('dist', { recursive: true })
  await writeFile(
    'dist/soft-demo.html',
    html + '\n<!--\n' + (await read('node_modules/three/LICENSE')) + '\n-->\n',
  )
  console.log('Ready', 'dist/soft-demo.html', Buffer.byteLength(html), 'bytes')
}
