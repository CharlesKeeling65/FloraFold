import { plantFiles } from './plant-packs.mjs'
import { gallery } from '../studio/src/gallery.js'
import { roomPhotos } from '../studio/src/room.js'
// Deliberate opt-in, read-only local Wi-Fi preview. No desktop file API,
// server credentials or user data. Never bind all interfaces.
import { randomBytes } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { networkInterfaces } from 'node:os'
import QRCode from '../studio/vendor/qr/index.js'
import level from '../studio/vendor/qr/QRErrorCorrectLevel.js'

const choices = Object.values(networkInterfaces())
  .flat()
  .filter(
    (r) =>
      !r.internal &&
      r.family === 'IPv4' &&
      /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(r.address),
  )
  .map((r) => r.address)
const host = process.argv[2] ?? choices[0]
if (!host || (!choices.includes(host) && host !== '127.0.0.1'))
  throw Error('请连接可信的本地 Wi-Fi 再启动预览。')
const folder = new URL('../docs/', import.meta.url)
const files = new Map()
function add(name) {
  files.set(name, readFileSync(new URL(name, folder)))
}
for (const page of ['index.html', 'studio.html', 'classic.html', 'flowers.js'])
  add(page)
for (const { slot: i } of gallery) add('gallery/' + i + '.jpg')
for (const name of Object.values(roomPhotos)) add('gallery/' + name)
for (const name of plantFiles) add('botany/' + name)
for (const part of readdirSync(new URL('stems/', folder), {
  withFileTypes: true,
}))
  if (part.isFile() && /^(?:[145]-\d+|0-[678])\.js$/.test(part.name))
    add('stems/' + part.name)
const prefix = '/' + randomBytes(16).toString('hex') + '/'
const server = createServer((req, res) => {
  const path = req.url.split('?')[0]
  const name = path.slice(prefix.length) || 'index.html'
  if (
    req.method !== 'GET' ||
    req.headers.host !== host + ':4197' ||
    !path.startsWith(prefix) ||
    !files.has(name)
  )
    return res.writeHead(404).end()
  res.writeHead(200, {
    'Content-Type': name.endsWith('.jpg')
      ? 'image/jpeg'
      : name.endsWith('.webp')
        ? 'image/webp'
        : name.endsWith('.js')
          ? 'text/javascript; charset=utf-8'
          : 'text/html; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    'Cache-Control': 'private, no-store',
  })
  res.end(files.get(name))
})
server.listen(4197, host, () => {
  const url = 'http://' + host + ':4197' + prefix
  const qr = new QRCode(0, level.M)
  qr.addData(url)
  qr.make()
  const size = qr.getModuleCount()
  const dot = (x, y) =>
    x >= 0 && x < size && y >= 0 && y < size && qr.isDark(y, x)
  console.log(
    'FloraFold  ·  在同一可信 Wi-Fi 下，用 iPhone 相机扫码，在 Safari 打开首页。',
  )
  for (let y = -4; y < size + 4; y += 2) {
    let row = ''
    for (let x = -4; x < size + 4; x++)
      row += [' ', '▀', '▄', '█'][Number(dot(x, y)) + 2 * Number(dot(x, y + 1))]
    console.log('\x1b[30;107m' + row + '\x1b[0m')
  }
  console.log(
    url +
      '\n直接打开空瓶  ' +
      url +
      '#blank\n只提供公开素材与页面。HTTP 测试请勿输入邮票或私人信息。30 分钟后关闭，提前停止请按 Ctrl+C。',
  )
  if (choices.length > 1)
    console.log(
      '如无法连接，可用 npm run preview:phone -- 本机无线网卡地址 指定网卡。',
    )
  setTimeout(() => {
    server.close()
    server.closeAllConnections()
  }, 1800000).unref()
})
