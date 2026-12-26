import { additions, variety } from './varieties.js'
import { vases } from './vessels.js'
import { cut, cuts, layout, leafIds, lenses } from './arrangements.js'
export const flowers = [
  ['粉荔枝玫瑰', 'Garden rose', 34, 5.1, '#f399a8'],
  ['奶油洋牡丹', 'Ranunculus', 35, 4.6, '#ffe6ad'],
  ['珊瑚郁金香', 'Tulip', 40, 3.3, '#ff836b'],
  ['白色小雏菊', 'Daisy', 36, 3.5, '#fffbee'],
  ['蓝紫飞燕草', 'Delphinium', 44, 3, '#958ccd'],
  ['圆叶尤加利', 'Eucalyptus', 37, 2.5, '#86a998'],
  ['白郁金香', 'Tulipa', 38.93, 3.2, '#fffbee'],
  ['奶油黄玫瑰', 'Garden rose', 26.3, 4.5, '#ffe6ad'],
  ['浅蓝蝴蝶兰', 'Phalaenopsis', 33.3, 2.95, '#b1d3ef'],
]
flowers.push(
  ...cuts.map((s) => [
    s.name,
    s.key + ' · 花 ' + s.doc.num,
    s.height,
    3,
    '#eee',
  ]),
)
for (const a of additions) {
  if (a.type !== flowers.length) throw Error('花材编号不连续')
  flowers.push([a.name, a.code, a.height, a.radius, a.color])
}
export const stops = [1.8, 2.35, 2.5, 2.8, 4, 5.6, 8, 11, 16]
export const shutters = [15, 30, 60, 125, 250, 500, 1000, 2000, 4000]
export const sensitivities = [100, 200, 400, 800, 1600, 3200]
export const tenths = (v) => Math.round(v * 10) / 10
export const materials = ['雾面纸', '半透明纸', '牛皮纸']
export const ribbons = ['无丝带', '缎面蝴蝶结', '棉布平结']
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
export const flowerName = (b) =>
  b.petals
    ? ['庭园玫瑰', '洋牡丹', '郁金香', '小雏菊', '飞燕草'][b.type]
    : flowers[b.type][0]
export const branch = (
  id,
  type,
  tilt = 12,
  az = 30,
  spin = 0,
  depth = 10,
  x = 0,
  z = 0,
) => ({ id, type, tilt, az, spin, depth, x, z, cut: 0, removed: [] })
export function initial(empty = false, number = 1) {
  const doc = empty ? null : layout(number)
  return {
    format: 'FloraFold/1',
    scene: doc?.num || 0,
    originalWrap: !!doc,
    wrapShape: 'fold',
    vessel: 'vase',
    spread: 1,
    title: doc?.title || '未命名花束',
    hand: !!doc,
    stems: doc
      ? doc.stems.map((s, i) => branch(i + 1, s.type, 0, 0, 0, 10))
      : [],
    layers: [
      { color: '#fff4dd', mat: 1 },
      { color: doc ? '#dfa5a6' : '#ecdec5', mat: 0 },
    ],
    ribbon: 1,
    silk: doc ? '#a44951' : '#b59071',
    camera: doc
      ? { ...doc.camera, focusMode: 'single', target: null }
      : {
          yaw: 0,
          nativeDOF: false,
          focusMode: 'single',
          target: null,
          pitch: 9,
          lift: 0,
          zoom: 1,
          lens: 50,
          light: 5500,
          focus: 0,
          aperture: 5.6,
          bg: '#99978f',
          manual: false,
          iso: 100,
          shutter: 125,
          ev: 0,
        },
  }
}
// Only a broken reference is recoverable. Defer that error until every other
// field, including the coordinates and ID of the old target, has passed.
export class StaleFocus extends Error {}
export function check(p) {
  const ok = (x) => {
    if (!x) throw Error('作品内容或版本不兼容')
  }
  const num = (n, l, h) => ok(Number.isFinite(n) && n >= l && n <= h)
  const int = (n, l, h) => {
    num(n, l, h)
    ok(Number.isInteger(n))
  }
  const color = (c) => ok(typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c))
  const obj = (v, model) =>
    ok(
      v &&
        typeof v === 'object' &&
        !Array.isArray(v) &&
        Object.keys(v).length === Object.keys(model).length &&
        Object.keys(model).every((k) =>
          Object.prototype.hasOwnProperty.call(v, k),
        ),
    )
  const base = initial()
  if (p && !('scene' in p) && !('originalWrap' in p))
    Object.assign(p, { scene: 0, originalWrap: false })
  if (p && typeof p === 'object' && !('wrapShape' in p))
    p.wrapShape = p.scene && p.originalWrap ? 'fold' : 'roll'
  p.vessel ??= 'vase'
  p.spread ??= 1
  // The optional flag requests a deterministic fit of the existing sheets.
  // Persist no derived vertex data. Older, unmodified works keep their schema.
  if (Object.hasOwn(p, 'drape')) {
    base.drape = true
    ok(
      p.drape === true &&
        p.hand &&
        !p.originalWrap &&
        p.layers?.length &&
        p.stems?.length,
    )
  }
  obj(p, base)
  ok([...Object.keys(vases), 'large', 'small', 'mini'].includes(p.vessel))
  ok(p.vessel === 'mini' ? p.hand : p.vessel === 'vase' || !p.hand)
  num(p.spread, 0.74, 1.72)
  ok(['fold', 'roll'].includes(p.wrapShape))
  ok(
    [0, 1, 4, 5].includes(p.scene) &&
      typeof p.originalWrap === 'boolean' &&
      (!p.originalWrap || p.scene),
  )
  ok(
    p.format === base.format &&
      typeof p.hand === 'boolean' &&
      typeof p.title === 'string' &&
      p.title.length <= 48,
  )
  ok(
    Array.isArray(p.stems) &&
      p.stems.length <= 32 &&
      new Set(p.stems.map((b) => b.id)).size === p.stems.length,
  )
  for (const b of p.stems) {
    const shape = { ...base.stems[0] }
    if ('seat' in b) {
      shape.seat = 0
      int(b.seat, 0, 52)
      ok(p.scene && (b.seat === 0 || cut(b.seat)?.doc.num === p.scene))
    }
    if ('bloom' in b) {
      shape.bloom = 1
      num(b.bloom, 0, 1.3)
    }
    const tint = b.type < 5 ? 'petals' : 'legacyPetals'
    if (tint in b) {
      shape[tint] = null
      obj(b[tint], { color: '', scale: 1 })
      color(b[tint].color)
      num(b[tint].scale, 0.65, 1.6)
    }
    obj(b, shape)
    int(b.id, 1, 1e9)
    int(b.type, 0, flowers.length - 1)
    ok(
      !p.scene ||
        'seat' in b ||
        !cut(b.type) ||
        cut(b.type).doc.num === p.scene,
    )
    num(b.tilt, 0, 65)
    num(b.az, -180, 180)
    num(b.spin, -180, 180)
    num(b.depth, 1, 24)
    num(b.x, -12, 12)
    num(b.z, -12, 12)
    num(b.cut, 0, 8)
    ok(Array.isArray(b.removed) && b.removed.length <= 12)
    b.removed.forEach((n) => int(n, 0, 11))
    if (variety(b.type) || ((!p.scene || 'seat' in b) && cut(b.type))) {
      const available = leafIds(b.type, 0)
      ok(b.removed.every((n) => available.includes(n)))
    }
  }
  ok(Array.isArray(p.layers) && p.layers.length <= 6)
  for (const l of p.layers) {
    obj(l, base.layers[0])
    color(l.color)
    int(l.mat, 0, 2)
  }
  color(p.silk)
  int(p.ribbon, 0, 2)
  const c = p.camera
  if (c && !('manual' in c) && !('iso' in c) && !('shutter' in c))
    Object.assign(c, { manual: false, iso: 100, shutter: 125 })
  if (c && !('lift' in c)) c.lift = 0
  if (c && !('nativeDOF' in c)) c.nativeDOF = false
  if (c && !('focusMode' in c) && !('target' in c))
    Object.assign(c, { focusMode: 'single', target: null })
  obj(c, base.camera)
  ok(['single', 'track', 'group'].includes(c.focusMode))
  ok(c.focusMode === 'single' || c.focus > 0)
  ok(c.focusMode !== 'track' || c.target)
  ok(c.focusMode !== 'group' || (!c.target && !c.nativeDOF))
  if (c.target !== null) {
    const t = c.target
    obj(t, { id: 0, type: 0, point: [], cut: 0 })
    ok(c.focus > 0)
    int(t.id, 1, 1e9)
    int(t.type, 0, flowers.length - 1)
    ok(Array.isArray(t.point) && t.point.length === 3)
    t.point.forEach((x) => num(x, -500, 500))
    num(t.cut, 0, 8)
  }
  ok(typeof c.nativeDOF === 'boolean')
  num(c.lift, -12, 22)
  ok(
    typeof c.manual === 'boolean' &&
      sensitivities.includes(c.iso) &&
      shutters.includes(c.shutter),
  )
  color(c.bg)
  num(c.ev, -1, 1)
  num(c.focus, 0, 500)
  ok(stops.includes(c.aperture) || layout(p.scene)?.fstop === c.aperture)
  num(c.zoom, 0.55, 2)
  num(c.yaw, -180, 180)
  num(c.pitch, -15, 89)
  ok(lenses(p).includes(c.lens) && [3200, 5500, 6500].includes(c.light))
  const t = c.target
  if (t && !p.stems.some((b) => b.id === t.id && b.type === t.type))
    throw new StaleFocus('对焦点已失效')
  c.pitch = tenths(c.pitch)
  return p
}
export function serializeProject(p) {
  // Validate the actual file contents without normalizing the live editor.
  const text = JSON.stringify(p)
  check(JSON.parse(text))
  return text
}
export function history(p) {
  let last = JSON.stringify(p)
  const undo = [],
    redo = []
  return {
    undo,
    redo,
    // Navigation is not a history step. Anchor the next edit at the
    // current viewpoint so undoing a focus tap does not undo a zoom.
    navigate({ yaw, pitch, zoom }) {
      const doc = JSON.parse(last)
      Object.assign(doc.camera, { yaw, pitch, zoom })
      last = JSON.stringify(doc)
    },
    record(next, refine = false) {
      const s = JSON.stringify(next)
      if (s === last) return
      // A size picked immediately after its category refines the same edit.
      if (!refine || !undo.length) undo.push(last)
      if (undo.length > 60) undo.shift()
      redo.length = 0
      last = s
    },
    step(forward = false, view) {
      const [from, to] = forward ? [redo, undo] : [undo, redo]
      const old = JSON.parse(last)
      if (from.length) {
        to.push(last)
        last = from.pop()
      }
      const doc = JSON.parse(last)
      if (view) {
        for (const k of ['yaw', 'zoom', 'pitch'])
          if (old.camera[k] === doc.camera[k]) doc.camera[k] = view[k]
      }
      return doc
    },
  }
}
