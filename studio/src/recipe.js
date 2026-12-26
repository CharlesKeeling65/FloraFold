// A short, source-qualified cutting list. Native files remain the lossless
// format for scene poses, per-instance edits and tracking targets.
import { cut, leafIds, stemLength } from './arrangements.js'
import { initial, check, flowers, tenths, StaleFocus } from './state.js'
import { nextStem, roles, shelfTypes } from './shelf.js'

export const recipeFormat = 'FloraFold/Arrangement/1'
export const catalogue = flowers.map(([name, , length], type) => {
  const source = cut(type)
  return {
    asset: source
      ? 'F' + source.doc.num + '-' + source.key
      : 'B' + String(type).padStart(2, '0'),
    name,
    type,
    length: tenths(source ? stemLength(type) : length),
    roles: roles
      .slice(1)
      .filter(([k]) => shelfTypes(0, 0, k, '').includes(type))
      .map(([, label]) => label),
    leaves: leafIds(type, 0),
  }
})
const byCode = new Map(catalogue.map((x) => [x.asset, x]))
function fields(value, names) {
  if (
    !value ||
    Array.isArray(value) ||
    typeof value !== 'object' ||
    Object.keys(value).some((k) => !names.includes(k))
  )
    throw Error('配方字段不兼容')
}

export function compose(input) {
  fields(input, [
    'format',
    'title',
    'hand',
    'stems',
    'layers',
    'ribbon',
    'silk',
    'wrapShape',
    'vessel',
    'spread',
    'camera',
  ])
  if (
    input.format !== recipeFormat ||
    !Array.isArray(input.stems) ||
    !input.stems.length ||
    input.stems.length > 32
  )
    throw Error('请提供 1–32 枝的 Arrangement/1 配方')
  const doc = initial(true)
  for (const k of [
    'title',
    'hand',
    'layers',
    'ribbon',
    'silk',
    'wrapShape',
    'vessel',
    'spread',
  ])
    if (Object.hasOwn(input, k)) doc[k] = structuredClone(input[k])
  if (input.camera !== undefined) {
    fields(input.camera, [
      'pitch',
      'yaw',
      'lift',
      'zoom',
      'bg',
      'light',
      'lens',
      'focus',
      'aperture',
      'ev',
      'manual',
      'iso',
      'shutter',
    ])
    Object.assign(doc.camera, input.camera)
  }
  for (const entry of input.stems) {
    fields(entry, [
      'asset',
      'tilt',
      'az',
      'spin',
      'depth',
      'bloom',
      'x',
      'z',
      'cut',
      'removed',
    ])
    const { asset, ...pose } = entry
    const spec = byCode.get(asset)
    if (!spec) throw Error('第 ' + (doc.stems.length + 1) + ' 枝的花材编号无效')
    const b = Object.assign(
      nextStem(doc, doc.stems.length + 1, spec.type),
      structuredClone(pose),
    )
    if (
      !Array.isArray(b.removed) ||
      new Set(b.removed).size !== b.removed.length ||
      b.removed.some((n) => !spec.leaves.includes(n))
    )
      throw Error('去叶编号不适用于 ' + asset)
    doc.stems.push(b)
  }
  return check(doc)
}
export function openProject(data, confirmRepair) {
  if (data?.format === recipeFormat) return compose(data)
  try {
    return check(data)
  } catch (e) {
    if (!(e instanceof StaleFocus) || !confirmRepair) throw e
    if (!confirmRepair()) return null
    const copy = structuredClone(data)
    Object.assign(copy.camera, { focusMode: 'single', target: null })
    return check(copy)
  }
}
