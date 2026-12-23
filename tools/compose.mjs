import { readFileSync, writeFileSync } from 'node:fs'
import { catalogue, compose } from '../studio/src/recipe.js'
const [, , from, to] = process.argv
if (from === '--list') {
  console.log(JSON.stringify(catalogue, null, 2))
} else if (!from || !to || !to.endsWith('.flower.json')) {
  console.error(
    'node tools/compose.mjs <recipe.json> <work.flower.json>   |   --list',
  )
  process.exitCode = 1
} else {
  const work = compose(JSON.parse(readFileSync(from, 'utf8')))
  writeFileSync(to, JSON.stringify(work, null, 2) + '\n', { flag: 'wx' })
  console.log(work.title + ' · ' + work.stems.length + ' 枝')
}
