import { initial, branch, check } from './state.js'

// Always copy leaf selections so trimming never mutates the preset.
export function vaseDesign(scenes, key) {
  if (!Object.hasOwn(scenes, key)) return
  const { title, camera, stems, vessel = 'slim' } = scenes[key]
  const p = initial(true)
  p.title = title
  p.vessel = vessel
  Object.assign(p.camera, camera)
  p.stems = stems.map(([type, tilt, az, spin, depth, x, z, removed], i) => ({
    ...branch(i + 1, type, tilt, az, spin, depth, x, z),
    removed: [...removed],
  }))
  return check(p)
}
