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
// Florist cuts at the tie, in the foam and behind flower heads. These
// are ordinary removable leaves, so Restore Leaves works on every preset.
const presetCuts = {
  2: {
    1: [0],
    2: [2],
    4: [1],
    5: [1],
    10: [0],
    12: [1, 2],
    17: [0],
    18: [0],
    21: [2],
    25: [2],
  },
  3: { 2: [0], 6: [1, 2], 7: [0, 1], 9: [1, 3] },
  6: { 15: [0], 16: [2], 23: [2] },
  7: { 2: [2] },
}

// Small fixed corrections by stem ID, fitted against the assembled petals,
// stems and paper. The camera and flower geometry are unchanged. Never
// resettle live edits or a saved work when opening a preset or undoing.
const presetPose = {
  2: {
    3: { az: -179.6, spin: -46.4, depth: 16.8, x: 0.86, z: -6.08 },
    6: { tilt: 25.7, az: 26.3, spin: 29.6, depth: 21.6, x: 0.93, z: 9.28 },
    7: { az: -49.6, spin: 16.2, depth: 20.1, z: 1.45 },
    9: { tilt: 28.5, az: 25.8, spin: -13.7, depth: 11.3, x: 5.88, z: 8.42 },
    11: { tilt: 16.1, az: -63, spin: -39.5, depth: 13.2, x: -6.82, z: 2.67 },
    12: { tilt: 37.1, az: -91.6, spin: 52.2, depth: 14, x: -8.93, z: 1.3 },
    13: { tilt: 10.6, az: 97.2, spin: 61.5, depth: 12.3, x: 6.85, z: -3.05 },
    14: { tilt: 5.8, az: 74.9, spin: 19.3, depth: 11.8, x: 5.84, z: -0.32 },
    15: { tilt: 21.4, spin: -59.9, z: 1.95 },
    16: { spin: 31.9, depth: 8.8, x: 3.81, z: -4.39 },
    17: { tilt: 38.9, az: -67.2, spin: 12.4, depth: 10.8, x: -7.24, z: 2.55 },
    18: { tilt: 42.8, az: -8.6, spin: 37.6, depth: 11.4, x: -4.72, z: 8.44 },
    19: { tilt: 43.4, az: 39.3, spin: -15.8, depth: 15.1, x: 6.13, z: 5.69 },
    21: { tilt: 46.3, az: 52.9, spin: 0.4, depth: 20.8, x: 7.3, z: 6.08 },
    22: { az: -160.8, x: -2.3, z: -8.19 },
    23: { tilt: 14.9, az: -71.6, spin: -13.9, depth: 18.7, x: -3.46, z: 0.81 },
    24: { spin: 15.1, x: 2.2, z: 3.93 },
    25: { tilt: 27.5, az: -136.9, spin: -18, depth: 22.3, x: -6.05, z: -8.38 },
  },
  3: {
    1: { tilt: 28.4, az: -104.2, spin: 2.6, z: -0.65 },
    3: { az: 79.1, spin: -24.1 },
    6: { tilt: 17.3, az: -15.6, spin: 6.5, depth: 18.9, x: 0.16, z: 1.48 },
    7: { az: 79.5, z: 0.76 },
    8: { spin: 115.3 },
    9: { tilt: 45.3, az: -7.8, spin: 6.9, z: 0.13 },
    10: { x: 1.14 },
  },
  6: {
    1: { tilt: 24.6, spin: 57.5, x: -0.97, z: -0.86 },
    2: { z: -1.11 },
    3: { az: 170.3, x: 0.82, z: -0.87 },
    4: { tilt: 4.5, az: -139.3, spin: -17.9, depth: 11.5, x: -0.1, z: -0.46 },
    5: { tilt: 12.1, az: -169.8, spin: 2.2, depth: 10.9, x: 0.15, z: -0.91 },
    7: { tilt: 11.5, depth: 8.9, x: 0.22, z: 0.08 },
    8: { x: 0.8, z: -0.68 },
    10: { spin: -33.4, x: -0.69, z: -0.25 },
    11: { spin: 45.2, depth: 9.9, x: 0.07, z: 0.59 },
    12: { spin: 67.9, x: 0.29, z: -0.46 },
    13: { tilt: 23.6, spin: 19.6, z: 0.61 },
    14: { tilt: 36.6, az: 30.5, spin: 84.3, z: 0.97 },
    15: { spin: -22.1, depth: 11.9, x: -0.48, z: -0.06 },
    16: { tilt: 8, az: 32.3, spin: 56.4, depth: 8.2, x: 0.25, z: 0.13 },
    17: { tilt: 27.6, az: -71.4, spin: 36.3, x: -0.92, z: 0.07 },
    19: { tilt: 32, az: 52, spin: 48.7, depth: 11.5, x: 1.43, z: -0.04 },
    20: { tilt: 23.4, az: -36.9, spin: 6.7, depth: 17, x: 0.32, z: 1.03 },
    22: { tilt: 15.1, az: -106.3, spin: -22.1, depth: 23.1, x: -0.8, z: -1.01 },
    23: { tilt: 11.4, az: -105.2, spin: -108.4, depth: 12, x: -0.07, z: 0.02 },
    24: { tilt: 22.2, az: 3.2, spin: 105.2, depth: 12.6, x: 0.38, z: 0.97 },
    25: { tilt: 24.8, az: 17.5, spin: -28.4, depth: 9.8, x: 0.18 },
  },
  7: {
    1: { az: -56.5, spin: 3.7, depth: 12, x: -0.05 },
    2: { tilt: 21.4, az: -97.1, spin: -5.2, depth: 8.2, x: -1.19, z: -0.89 },
    4: { x: -0.65 },
    7: { tilt: 28.8, az: 53.4, spin: 16.5, x: 1.44, z: -0.29 },
    8: { spin: -10.4, x: -0.05, z: 0.54 },
    9: { tilt: 17.7, spin: 7.9, depth: 10.8, x: 0.46 },
    10: { tilt: 13.6, az: -150.6, spin: -22.4, depth: 16, x: -0.59, z: -0.99 },
    12: { spin: -41, x: 0.81 },
    13: { tilt: 30.2, az: -110.6, spin: -11.9, depth: 13.5, x: -0.53, z: 0.38 },
    17: { tilt: 40.3, spin: 15.1, depth: 16.9, x: 0.87 },
  },
}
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
      b.removed = [...removed, ...(presetCuts[n]?.[b.id] || [])]
      Object.assign(b, presetPose[n]?.[b.id])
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
