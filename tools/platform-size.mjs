import { plantFiles } from './plant-packs.mjs'
import { gallery } from '../studio/src/gallery.js'
// Measure a local split of the Web entry. It has no platform SDK or user
// permissions and must not be sent to a platform. Run after npm run build.
import { mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import { zipSync, strToU8, unzipSync } from 'three/addons/libs/fflate.module.js'

const folder = new URL('../dist/platform-size/', import.meta.url)
const source = await readFile(
  new URL('../docs/studio.html', import.meta.url),
  'utf8',
)
const flowers = await readFile(new URL('../docs/flowers.js', import.meta.url))
const classic = await readFile(new URL('../docs/classic.html', import.meta.url))
const files = {}
// Preserve the gift player, styles and the order of every startup hook.
// Only the editor's entry moves into an external, blocking classic script.
const html = source.replace(
  /<script>([\s\S]*?)<\/script\s*>/gi,
  (whole, body) => {
    if (!body.includes('globalThis.FloraFoldPack')) return whole
    if (files['studio.js']) throw Error('Ambiguous Web entry')
    files['studio.js'] = strToU8(body)
    return '<!-- 本地体积预检，未经平台适配与授权，禁止提交 --><script src="./studio.js"></script>'
  },
)
if (!files['studio.js'] || !html.includes('id="fg-player"'))
  throw new Error('Unexpected Web build, inspect the entry first')
files['studio.html'] = strToU8(html)
files['index.html'] = new Uint8Array(await readFile('docs/index.html'))
for (const { slot: i } of gallery) {
  const path = 'gallery/' + i + '.jpg'
  files[path] = new Uint8Array(await readFile('docs/' + path))
}
files['flowers.js'] = new Uint8Array(flowers)
files['classic.html'] = new Uint8Array(classic)
for (const name of plantFiles) {
  const path = 'botany/' + name
  files[path] = new Uint8Array(await readFile('docs/' + path))
}
await mkdir(new URL('botany/', folder), { recursive: true })
for (const part of await readdir('docs/stems'))
  files['stems/' + part] = new Uint8Array(await readFile('docs/stems/' + part))
await mkdir(new URL('stems/', folder), { recursive: true })
await mkdir(new URL('gallery/', folder), { recursive: true })
const bytes = zipSync(files, { level: 6 })
const unpacked = unzipSync(bytes)
await mkdir(folder, { recursive: true })
for (const [name, file] of Object.entries(files)) {
  if (Buffer.compare(file, unpacked[name])) throw Error('Failed ZIP round-trip')
  await writeFile(new URL(name, folder), unpacked[name])
}
await writeFile(new URL('DO-NOT-UPLOAD-size-estimate.zip', folder), bytes)
const report = {
  generated: new Date().toISOString(),
  purpose: '仅供本地浏览器和体积预检，未经平台适配和审核，禁止提交。',
  sourceHtmlBytes: Buffer.byteLength(source),
  sourceFlowerBytes: flowers.byteLength,
  extractedHtmlBytes: files['studio.html'].byteLength,
  zipBytes: bytes.byteLength,
  files: Object.fromEntries(
    Object.entries(files).map(([name, value]) => [name, value.byteLength]),
  ),
  knownIncompatibilities: [
    '现有工作室包含 Blob Worker、WebGL2、下载、文件选择器和内联数据，须逐项按平台限制改造并检测',
    'CloudBase 网络请求和花礼寄语等用户输入须依各平台能力、权限及审核结论处理',
    '站外跳转、图片保存、应用内分享和用户作品应按平台规则及 SDK 分别确认',
    '压缩包大小不代表安全性、启动性能或容器兼容性，须在账号后台重新检查',
  ],
}
await writeFile(
  new URL('size-estimate.json', folder),
  JSON.stringify(report, null, 2) + '\n',
)
console.log(JSON.stringify(report, null, 2))
