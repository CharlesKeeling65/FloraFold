import { variety } from './varieties.js'
import { models, hashes } from './plant-models.js'
import assets from './assets.js'
import { cut, layout } from './arrangements.js'

const active = new Map()
const extras = { 6: assets.tulip, 7: assets.rose, 8: assets.orchid }
const key = (scene, i) => scene + '-' + i + '.js'

// Original studio lighting needs every reference branch, including removed
// ones. A free composition needs only the authored stems that it actually uses.
export function missing(project) {
  const names = new Set()
  function collect(scene, slot) {
    if (!layout(scene).chunks[slot].bytes) names.add(key(scene, slot))
  }
  layout(project.scene)?.chunks.forEach((_, i) => collect(project.scene, i))
  for (const b of project.stems) {
    if (extras[b.type] && !extras[b.type].parts) names.add(key(0, b.type))
    const pack = variety(b.type)?.batch
    if (pack && !models[pack]) names.add('botany/' + pack + '.js')
    const stem = cut(b.type)
    if (stem) collect(stem.doc.num, stem.slot)
  }
  return [...names]
}
function request(name) {
  if (active.has(name)) return active.get(name)
  const pack = /^botany\/([a-z][1-9])\.js$/.exec(name)?.[1]
  const hash = pack ? hashes[pack] : assets.parts?.[name]
  if (!hash) return Promise.reject(Error('缺少花材索引'))
  const task = new Promise((resolve, reject) => {
    const tag = document.createElement('script')
    const done = (ok) => {
      clearTimeout(timer)
      tag.onload = tag.onerror = null
      tag.remove()
      if (ok) resolve()
      else reject(Error('花材未能加载'))
    }
    const timer = setTimeout(() => done(false), 20000)
    tag.src = (pack ? './' : './stems/') + name + '?v=' + hash
    tag.onerror = () => done(false)
    tag.onload = () => {
      if (pack) return done(typeof models[pack] === 'function')
      const [n, i] = name.slice(0, -3).split('-')
      if (n === '0') return done(extras[i]?.parts?.length)
      done(
        layout(n).chunks[i].bytes &&
          assets.isolated[n][i] &&
          (+i || assets.sheets[n]),
      )
    }
    document.head.append(tag)
  }).finally(() => active.delete(name))
  active.set(name, task)
  return task
}
export function fetchParts(names) {
  return Promise.all(names.map(request))
}
