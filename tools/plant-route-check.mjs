// Opt-in, loopback-only regression for both development preview servers.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { plantFiles } from './plant-packs.mjs'
for (const args of [['serve.mjs'], ['tools/phone-preview.mjs', '127.0.0.1']]) {
  const child = spawn(process.execPath, args, {
    env: { ...process.env, PORT: '4297' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const done = once(child, 'exit')
  try {
    const address = await new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error('No loopback address')),
        12000,
      )
      let text = ''
      child.stdout.on('data', (b) => {
        text += b.toString()
        const m = text.match(
          /http:\/\/127\.0\.0\.1:\d+(?:\/[a-z0-9]{32}\/)?(?=\s)/,
        )
        if (m) {
          clearTimeout(timer)
          resolve(m[0].endsWith('/') ? m[0] : m[0] + '/')
        }
      })
      done.then(() => {
        clearTimeout(timer)
        reject(Error('Preview exited before startup'))
      })
    })
    const studio = await (await fetch(address + 'studio.html')).text()
    assert.match(studio, /id="boot"[^]*?src="\.\/gallery\/1\.jpg"/)
    const cover = await readFile('media/studio-delphinium.jpg')
    const response = await fetch(address + 'gallery/1.jpg')
    assert.equal(response.status, 200)
    assert.deepEqual(Buffer.from(await response.arrayBuffer()), cover)
    const data = 'data:image/jpeg;base64,' + cover.toString('base64')
    assert(!studio.includes(data))
    assert((await readFile('dist/FloraFold.html', 'utf8')).includes(data))
    for (const file of plantFiles) {
      const response = await fetch(address + 'botany/' + file + '?v=review')
      assert.equal(response.status, 200, file)
      assert.equal(
        response.headers.get('content-type').split(';')[0],
        file.endsWith('.js') ? 'text/javascript' : 'image/webp',
      )
      assert.deepEqual(
        Buffer.from(await response.arrayBuffer()),
        await readFile('docs/botany/' + file),
      )
    }
    assert.equal((await fetch(address + 'botany/not-a-model.js')).status, 404)
    console.log(args[0], plantFiles.size, 'verified')
  } finally {
    if (child.exitCode === null) child.kill('SIGTERM')
    await done
  }
}
