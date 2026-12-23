// Test the built Node package on loopback only. No cloud requests.
import assert from 'node:assert/strict'
import { readFile, mkdtemp, rm } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { spawn } from 'node:child_process'
import { setTimeout as pause } from 'node:timers/promises'
import { header, layout } from '../studio/src/gift-wire.js'
const giftFolder = await mkdtemp(join(tmpdir(), 'flower-deploy-'))
const origin = 'https://studio.example.org'
const code = randomBytes(16).toString('hex')
const port = process.env.CHECK_PORT || '4197'
const base = 'http://127.0.0.1:' + port
const service = spawn(process.execPath, ['index.mjs'], {
  cwd: 'dist/gift-service',
  env: {
    STUDIO_ORIGIN: origin,
    PUBLIC_ORIGIN: 'https://letter.example.org',
    GIFT_CODE: code,
    PORT: port,
    GIFT_FOLDER: giftFolder,
  },
  stdio: 'inherit',
})
const stopped = once(service, 'exit')
try {
  let ready = false
  for (let i = 0; i < 60; i++) {
    if (service.exitCode !== null) break
    await pause(100)
    try {
      ready = (await fetch(base + '/g/' + '0'.repeat(32))).ok
    } catch {}
    if (ready) break
  }
  assert.ok(ready, 'Could not start the loopback service')
  const html = await readFile('docs/gifts/1.html', 'utf8')
  const d = JSON.parse(html.match(/id="gift">(.*?)<\/script>/s)[1])
  const { frontText, backText, desk, power } = d
  const layers = layout(true).map((k) =>
    Buffer.from((d[k] ?? d.wrap[k]).split(',')[1], 'base64'),
  )
  const bytes = Buffer.concat([
    header({
      v: 1,
      wrap: true,
      codec: 'webp',
      frontText,
      backText,
      desk,
      power,
      sizes: layers.map((b) => b.length),
    }),
    ...layers,
  ])
  const headers = {
    Origin: origin,
    'X-Gift-Days': '7',
    'Content-Type': 'application/octet-stream',
  }
  const api = base + '/api/gifts'
  const preflight = await fetch(api, {
    method: 'OPTIONS',
    headers: { Origin: origin, 'Access-Control-Request-Method': 'POST' },
  })
  assert.equal(preflight.headers.get('access-control-allow-origin'), origin)
  const res = await fetch(api, {
    method: 'POST',
    headers: { ...headers, 'X-Gift-Code': code },
    body: bytes,
  })
  assert.equal(res.status, 201)
  const { id, key } = await res.json()
  assert.ok(id[0] < '8')
  const url = api + '/' + id
  const response = await fetch(url)
  assert.deepEqual(Buffer.from(await response.arrayBuffer()), bytes)
  const withdraw = await fetch(url, {
    method: 'DELETE',
    headers: { Origin: origin, Authorization: 'Bearer ' + key },
  })
  assert.equal(withdraw.status, 204)
  assert.equal((await fetch(url)).status, 404)
  console.log(
    'Built deployment package accepted a cross-origin test letter, served identical bytes and confirmed revocation',
  )
} finally {
  if (service.exitCode === null) service.kill()
  await stopped
  await rm(giftFolder, { recursive: true, force: true })
}
