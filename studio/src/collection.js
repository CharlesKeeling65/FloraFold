import { design2, design3 } from './flora23.js'
import { design6 } from './flora6.js'
import { design7 } from './flora7.js'
import { branch, initial, check } from './state.js'
const arrangements = {
  2: ['鸢尾与蓝紫绣球', design2],
  3: ['蓝星花与白郁金香', design3],
  6: ['紫铃与蕾丝花', design6],
  7: ['霞粉非洲菊与白剑兰', design7],
}
export const seasonal = Object.entries(arrangements).map(
  ([num, [title, d]]) => ({ num: +num, title, stems: d.stems }),
)
export function preset(n) {
  const [title, design] = arrangements[n]
  const p = initial(true)
  p.title = title
  p.hand = n !== 2
  if (!p.hand) p.vessel = 'large'
  p.layers = design.paper.map((color, i) => ({ color, mat: i === 0 ? 1 : 0 }))
  if (n === 7)
    p.layers = [
      { color: '#fffcf6', mat: 1 },
      { color: '#cee2e4', mat: 0 },
    ]
  p.silk = design.silk
  p.wrapShape = 'fold'
  p.spread = { 3: 1.03, 6: 1.1, 7: 1.19 }[n] ?? 1
  p.stems = design.stems.map(
    ([t, tilt, az, spin, depth, x = 0, z = 0, bloom, removed = []], i) => {
      const b = branch(i + 1, t, tilt, az, spin, depth, x, z)
      if (bloom != null && bloom !== 1) b.bloom = bloom
      b.removed = removed.slice()
      return b
    },
  )
  Object.assign(p.camera, {
    pitch: design.pitch,
    lift: design.lift ?? (n === 6 ? 4.2 : 3),
    zoom: design.zoom,
    bg: design.bg,
    focus: 138,
    focusMode: 'group',
  })
  Object.assign(
    p.camera,
    {
      3: { pitch: 30, lift: 2.5, zoom: 1.13 },
      6: { pitch: 39, lift: 4, zoom: 1.15 },
      7: { pitch: 33, lift: 4, zoom: 1.1 },
    }[n] || {},
  )
  return check(p)
}
