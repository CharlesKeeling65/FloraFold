import assets from '../studio/src/assets.js'
import { gallery } from '../studio/src/gallery.js'
import { roomImages } from '../studio/src/room.js'
import { plantFiles } from '../tools/plant-packs.mjs'
import { readFile, lstat } from 'node:fs/promises'
import { createHash } from 'node:crypto'

// Match the public editor, never package a local directory or saved work.
export const publicStudio = [
  'index.html',
  'studio.html',
  'flowers.js',
  'transfer.js',
  ...gallery.map(({ slot }) => 'gallery/' + slot + '.jpg'),
  ...roomImages.map((file) => 'gallery/' + file),
  ...Object.keys(assets.parts).map((file) => 'stems/' + file),
  ...Array.from(plantFiles, (file) => 'botany/' + file),
].sort()
export const digest = (source) =>
  createHash('sha256').update(source).digest('hex')
export async function bundled(name) {
  if (
    !/^(?:(?:botany|stems|gallery)\/)?[a-zA-Z0-9-]+\.(?:html|js|webp|jpg|png|webmanifest)$/.test(
      name,
    )
  )
    throw Error('Invalid asset ' + name)
  const file = 'docs/' + name
  if (!(await lstat(file)).isFile()) throw Error('Expected a file ' + name)
  return readFile(file)
}
export const version = JSON.parse(
  await readFile('package.json', 'utf8'),
).version
