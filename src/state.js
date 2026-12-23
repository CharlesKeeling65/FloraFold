export const flowers = [
  ['粉荔枝玫瑰', 'Garden rose', 34, 5.1, '#f399a8'],
  ['奶油洋牡丹', 'Ranunculus', 35, 4.6, '#ffe6ad'],
  ['珊瑚郁金香', 'Tulip', 40, 3.3, '#ff836b'],
  ['白色小雏菊', 'Daisy', 36, 3.5, '#fffbee'],
  ['蓝紫飞燕草', 'Delphinium', 44, 3, '#958ccd'],
  ['圆叶尤加利', 'Eucalyptus', 37, 2.5, '#86a998'],
]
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
export function initial(empty = false) {
  const poses = [
    [4, 29, -126, 80, 7],
    [5, 53, -85, 30, 9],
    [5, 44, 103, 170, 8],
    [2, 20, -75, -40, 8],
    [4, 14, 140, -55, 7],
    [2, 31, 77, 55, 8],
    [1, 16, -153, 24, 9],
    [0, 26, 81, -24, 12],
    [3, 34, 66, 12, 11],
    [1, 37, 18, 4, 15],
    [3, 31, -52, -10, 9],
    [5, 43, -150, 46, 11],
    [0, 24, -28, 8, 13],
  ]
  return {
    format: 'FloraFold/1',
    title: empty ? '未命名花束' : '春日来信',
    hand: false,
    stems: empty
      ? []
      : poses.map(([t, k, a, r, d], i) =>
          branch(
            i + 1,
            t,
            k,
            a,
            r,
            d,
            1.8 * Math.sin((a * Math.PI) / 180),
            1.8 * Math.cos((a * Math.PI) / 180),
          ),
        ),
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
      bg: '#f3efe9',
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
      p.stems.length <= 15 &&
      new Set(p.stems.map((b) => b.id)).size === p.stems.length,
  )
  for (const b of p.stems) {
    obj(b, base.stems[0])
    int(b.id, 1, 1e9)
    int(b.type, 0, 5)
    num(b.tilt, 0, 65)
    num(b.az, -180, 180)
    num(b.spin, -180, 180)
    num(b.depth, 4, 16)
    num(b.x, -4, 4)
    num(b.z, -4, 4)
    num(b.cut, 0, 8)
    ok(Array.isArray(b.removed) && b.removed.length <= 12)
    b.removed.forEach((n) => int(n, 0, 11))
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
  obj(c, base.camera)
  color(c.bg)
  num(c.ev, -1, 1)
  num(c.focus, 0, 500)
  ok([2.8, 5.6, 11].includes(c.aperture))
  num(c.zoom, 0.55, 2)
  num(c.yaw, -180, 180)
  num(c.pitch, -15, 89)
  ok([35, 50, 85].includes(c.lens) && [3200, 5500, 6500].includes(c.light))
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
    step(forward = false) {
      const [from, to] = forward ? [redo, undo] : [undo, redo]
      if (from.length) {
        to.push(last)
        last = from.pop()
      }
      return JSON.parse(last)
    },
  }
}
