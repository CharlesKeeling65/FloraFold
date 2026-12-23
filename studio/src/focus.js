// Depth is measured along the optical axis, in cm. The 2 px criterion is
// evaluated on the 1600 px photograph, independent of preview size and DPR.
export function focusRange(c, sensor = 24) {
  const s = c.focus
  if (!s) return null
  const u = c.nativeDOF ? 100 : 10
  const k =
    (2 * sensor * c.aperture * Math.max(1, s * u - c.lens)) /
    (1600 * c.lens * c.lens)
  return { near: s / (1 + k), far: k >= 1 ? Infinity : s / (1 - k) }
}

export function focusBand(depth, range) {
  if (!range) return 'off'
  return depth < range.near ? 'front' : depth > range.far ? 'back' : 'sharp'
}

// Equalize the largest near and far blur diameters. Use the widest available
// aperture that covers those extremes without opening past the user's setting.
export function groupFocus(depths, c, sensor, stops) {
  const points = depths.filter((z) => z > 0 && z <= 500)
  if (!points.length) return null
  const lo = Math.min(...points),
    hi = Math.max(...points)
  const focus = 2 / (1 / lo + 1 / hi)
  const physical = { ...c, focus, nativeDOF: false }
  for (const aperture of stops) {
    if (aperture < c.aperture) continue
    const range = focusRange({ ...physical, aperture }, sensor)
    if (range.near <= lo && range.far >= hi) return { focus, aperture }
  }
  return { focus, aperture: stops.at(-1) }
}
