export const flowers = [
  ['粉荔枝玫瑰', 'Garden rose', 34, 5.1, '#f399a8'],
  ['奶油洋牡丹', 'Ranunculus', 35, 4.6, '#ffe6ad'],
  ['珊瑚郁金香', 'Tulip', 40, 3.3, '#ff836b'],
  ['白色小雏菊', 'Daisy', 36, 3.5, '#fffbee'],
  ['蓝紫飞燕草', 'Delphinium', 44, 3, '#958ccd'],
  ['圆叶尤加利', 'Eucalyptus', 37, 2.5, '#86a998'],
]
export const lenses = [35, 50, 85]
export const maxBranches = 32
export const leafIds = (type) =>
  Array.from({ length: type === 5 ? 12 : 3 }, (_, i) => i)
export const stops = [1.8, 2.35, 2.5, 2.8, 4, 5.6, 8, 11, 16]
export const shutters = [15, 30, 60, 125, 250, 500, 1000, 2000, 4000]
export const sensitivities = [100, 200, 400, 800, 1600, 3200]
export const tenths = (v) => Math.round(v * 10) / 10
export const materials = ['雾面纸', '半透明纸', '牛皮纸']
export const ribbons = ['无丝带', '缎面蝴蝶结', '棉布平结']
export const clamp = (x, l, h) => Math.max(l, Math.min(h, x))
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
// Each hand-placed pose stores the flower, tilt, direction, twist and insertion depth.
export const examples = [
  {
    hash: 'spring',
    title: '春日来信',
    hand: false,
    bg: '#f3efe9',
    poses: [
      [4, 29, -126, 80, 7],
      [5, 34, -85, 30, 8],
      [5, 32, 103, 170, 8],
      [2, 20, -75, -40, 8],
      [4, 14, 140, -55, 7],
      [2, 31, 77, 55, 8],
      [1, 16, -153, 24, 9],
      [0, 26, 81, -24, 12],
      [3, 34, 66, 12, 11],
      [1, 37, 18, 4, 15],
      [3, 31, -52, -10, 9],
      [5, 30, -150, 46, 9],
      [0, 24, -28, 8, 13],
    ],
  },
  {
    hash: 'meadow',
    title: '晴窗小雏菊',
    hand: false,
    bg: '#e0e5df',
    poses: [
      [5, 37, -108, 12, 11],
      [4, 18, 148, 31, 11],
      [5, 48, 115, -70, 10],
      [4, 19, -80, 17, 13],
      [3, 20, 69, 25, 9],
      [1, 9, -29, 62, 10],
      [3, 33, -58, 8, 13],
      [5, 34, -13, 71, 11],
      [3, 30, 17, -10, 13],
    ],
  },
  {
    hash: 'peach',
    title: '蜜桃花礼',
    hand: true,
    bg: '#e7d5d1',
    poses: [
      [5, 30, -113, 68, 7],
      [5, 27, 103, 170, 6],
      [2, 21, -100, -28, 8],
      [2, 16, 145, 15, 10],
      [2, 23, 84, 27, 10],
      [1, 8, 72, 15, 6],
      [0, 23, -61, -12, 8],
      [0, 20, 61, 31, 9],
      [3, 35, 18, 51, 11],
      [1, 31, -21, -30, 12],
      [5, 26, -49, 42, 9],
      [5, 26, 57, 135, 9],
    ],
  },
]
export function initial(empty = false, index = 0) {
  const sample = examples[index] || examples[0]
  // Start the examples with the lower foliage stripped at the grip.
  // The leaves remain individually restorable in the trim panel.
  const poses = sample.poses
  return {
    format: 'FloraFold/1',
    title: empty ? '未命名花束' : sample.title,
    hand: !empty && sample.hand,
    stems: empty
      ? []
      : poses.map(([t, k, a, r, d], i) => {
          const b = branch(
            i + 1,
            t,
            k,
            a,
            r,
            d,
            1.8 * Math.sin((a * Math.PI) / 180),
            1.8 * Math.cos((a * Math.PI) / 180),
          )
          const strip =
            t === 5
              ? sample.hand
                ? 6
                : 3
              : sample.hand
                ? t === 3
                  ? 3
                  : 2
                : 1
          b.removed = leafIds(t).slice(0, strip)
          return b
        }),
    layers: [
      { color: '#fff4dd', mat: 1 },
      { color: '#dfa5a6', mat: 0 },
    ],
    ribbon: 1,
    silk: '#a44951',
    camera: {
      yaw: 0,
      pitch: 9,
      zoom: 1,
      lens: 50,
      light: 5500,
      focus: 0,
      aperture: 5.6,
      bg: sample.bg,
      manual: false,
      iso: 100,
      shutter: 125,
      lift: 0,
      ev: 0,
    },
  }
}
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
        Object.keys(v).sort().join('|') === Object.keys(model).sort().join('|'),
    )
  const base = initial()
  obj(p, base)
  ok(
    p.format === base.format &&
      typeof p.hand === 'boolean' &&
      typeof p.title === 'string' &&
      p.title.length <= 48,
  )
  ok(
    Array.isArray(p.stems) &&
      p.stems.length <= maxBranches &&
      new Set(p.stems.map((b) => b.id)).size === p.stems.length,
  )
  for (const b of p.stems) {
    obj(b, base.stems[0])
    int(b.id, 1, 1e9)
    int(b.type, 0, flowers.length - 1)
    num(b.tilt, 0, 65)
    num(b.az, -180, 180)
    num(b.spin, -180, 180)
    num(b.depth, 4, 16)
    num(b.x, -4, 4)
    num(b.z, -4, 4)
    num(b.cut, 0, 8)
    ok(Array.isArray(b.removed) && b.removed.length <= 12)
    ok(new Set(b.removed).size === b.removed.length)
    b.removed.forEach((n) => int(n, 0, leafIds(b.type).length - 1))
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
  obj(c, base.camera)
  num(c.lift, -12, 22)
  ok(
    typeof c.manual === 'boolean' &&
      sensitivities.includes(c.iso) &&
      shutters.includes(c.shutter),
  )
  color(c.bg)
  num(c.ev, -1, 1)
  num(c.focus, 0, 500)
  ok(stops.includes(c.aperture))
  num(c.zoom, 0.55, 2)
  num(c.yaw, -180, 180)
  num(c.pitch, -15, 89)
  ok(lenses.includes(c.lens) && [3200, 5500, 6500].includes(c.light))
  c.pitch = tenths(c.pitch)
  return p
}
export function history(p) {
  let last = JSON.stringify(p)
  const undo = [],
    redo = []
  return {
    undo,
    redo,
    record(next) {
      const s = JSON.stringify(next)
      if (s === last) return
      undo.push(last)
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
