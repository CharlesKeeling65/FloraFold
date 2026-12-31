// A broad library fixture for the reduced on-demand validator. Do not ship
// thumbnails or sample journals in a user's own library.
import { readFileSync } from 'node:fs'
import { gallery } from '../studio/src/gallery.js'
import {
  branch,
  flowers,
  initial,
  serializeProject,
} from '../studio/src/state.js'
import { layout, leafIds } from '../studio/src/arrangements.js'
import { preset } from '../studio/src/collection.js'
import { atelierDesign } from '../studio/src/atelier-designs.js'
import { winterDesign } from '../studio/src/winter-designs.js'
import { c1Design } from '../studio/src/c1-designs.js'
import { b2Design } from '../studio/src/b2-designs.js'
import { b1Design } from '../studio/src/b1-designs.js'
import { a2Design } from '../studio/src/a2-designs.js'
import { a1Design } from '../studio/src/a1-designs.js'
function compose(key) {
  if (typeof key === 'number')
    return layout(key) ? initial(false, key) : preset(key)
  return (
    atelierDesign(key) ||
    winterDesign(key) ||
    c1Design(key) ||
    b2Design(key) ||
    b1Design(key) ||
    a2Design(key) ||
    a1Design(key)
  )
}
export function fixtures() {
  const docs = gallery.map(({ key, slot }) => ({
    project: serializeProject(compose(key)),
    cover:
      'data:image/jpeg;base64,' +
      readFileSync('docs/gallery/' + slot + '.jpg').toString('base64'),
  }))
  for (let from = 0; from < flowers.length; from += 24) {
    const p = initial(true)
    for (let type = from; type < Math.min(from + 24, flowers.length); type++) {
      const stem = branch(type - from + 1, type)
      stem.removed = leafIds(type, 0).slice(0, 1)
      p.stems.push(stem)
    }
    docs.push({ project: serializeProject(p), cover: docs[24].cover })
  }
  console.log(
    'PASS full editor validation',
    gallery.length,
    'presets and',
    flowers.length,
    'material IDs from',
    0,
    'to',
    flowers.length - 1,
  )
  return docs
}
