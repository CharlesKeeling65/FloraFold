import { createHash } from 'node:crypto'
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { packs, newPlants } from '../studio/src/plant-list.js'

const keys = packs.map(([id]) => id)
export const plantFiles = new Set([
  ...keys.map((key) => key + '.js'),
  ...newPlants.map((x) => x.code + '.webp'),
])
const digest = (bytes) =>
  createHash('sha256').update(bytes).digest('hex').slice(0, 12)
export async function checkNursery() {
  for (const f of await readdir('docs/botany', { withFileTypes: true }))
    if (!f.isFile() || !plantFiles.has(f.name))
      throw Error('Unexpected botanical file: ' + f.name)
}

// Only tiny species modules and local geometry helpers may enter these files.
// They use the same Vector3, colour space and mesh builder as the main studio.
export async function writePacks() {
  await mkdir('docs/botany', { recursive: true })
  const hashes = {}
  for (const id of keys) {
    if (!/^[a-z][1-9]$/.test(id)) throw Error('Unknown botanical pack: ' + id)
    const {
      outputFiles: [js],
      metafile,
    } = await build({
      stdin: {
        contents: `import {grow} from './studio/src/flora-${id}.js'
      globalThis.FloraFoldNursery.models.${id} = grow`,
        resolveDir: process.cwd(),
      },
      plugins: [
        {
          name: 'studio-geometry',
          setup(builder) {
            builder.onLoad({ filter: /\/plant-api\.js$/ }, () => ({
              contents:
                'export const { Vector3,Color,CatmullRomCurve3,Quaternion,surface } = globalThis.FloraFoldNursery.api',
            }))
          },
        },
      ],
      minify: true,
      metafile: true,
      target: 'es2020',
      legalComments: 'none',
      format: 'iife',
      bundle: true,
      write: false,
    })
    for (const f of Object.keys(metafile.inputs)) {
      if (
        f !== '<stdin>' &&
        !/^studio\/src\/(?:plant-[a-z-]+|flora-[a-z]\d)\.js$/.test(f)
      )
        throw Error('Unexpected model dependency: ' + f)
    }
    hashes[id] = digest(js.contents)
    await writeFile('docs/botany/' + id + '.js', js.contents)
  }
  return {
    name: 'load-cuttings-on-demand',
    setup(builder) {
      builder.onLoad({ filter: /\/plant-models\.js$/ }, () => ({
        resolveDir: process.cwd(),
        contents: `import * as api from './studio/src/plant-api.js'
          export const models=Object.create(null), hashes=${JSON.stringify(hashes)}
          globalThis.FloraFoldNursery={models,api}`,
      }))
    },
  }
}

export async function webCollection(collection) {
  const thumbs = { ...collection.thumbs }
  for (const { type, code } of newPlants) {
    if (!thumbs[type].startsWith('data:image/webp;base64,'))
      throw Error('Expected WebP: ' + code)
    const bytes = Buffer.from(thumbs[type].split(',')[1], 'base64')
    if (bytes.toString('ascii', 8, 12) !== 'WEBP')
      throw Error('Invalid thumbnail: ' + code)
    await writeFile('docs/botany/' + code + '.webp', bytes)
    thumbs[type] = './botany/' + code + '.webp?v=' + digest(bytes)
  }
  return { ...collection, thumbs }
}
