import { copyFile, writeFile, readFile } from 'node:fs/promises'
import { publicStudio, bundled, digest, version } from '../files.mjs'

const site = [
  'install.html',
  'studio.webmanifest',
  'icon-192.png',
  'icon-512.png',
]
export const installFiles = [...site, 'offline.json', 'sw.js']
export const installHead =
  '<!--pwa:start--><link rel="manifest" href="./studio.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png"><meta name="apple-mobile-web-app-title" content="FloraFold"><!--pwa:end-->'
export async function buildInstall() {
  for (const file of site.concat('sw.js')) {
    await copyFile(
      (file.endsWith('.png') ? 'mobile/' : 'mobile/web/') + file,
      'docs/' + file,
    )
  }
  const html = await readFile('mobile/web/install.html', 'utf8')
  const logic = await readFile('mobile/web/install.js', 'utf8')
  if (/<\/script/i.test(logic)) throw Error('Invalid install script')
  await writeFile(
    'docs/install.html',
    html.replace('/*install*/', () => logic),
  )
  const files = {}
  let bytes = 0
  for (const name of [...publicStudio, 'classic.html', ...site]) {
    const data = await bundled(name)
    files[name] = digest(data)
    bytes += data.length
  }
  const id = digest(JSON.stringify(files)).slice(0, 20)
  await writeFile(
    'docs/offline.json',
    JSON.stringify({ version, id, bytes, files }, null, 2) + '\n',
  )
}
