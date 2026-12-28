// An ID/depth image is already available when an all-foliage card is
// composed. A twig at the centre of the frame shouldn't win against a leaf.
// Keep a handful of widely separated candidates on visible surfaces; never
// average positions across empty pixels or add leaves to collision heads.
export function leafPortraits(
  { width: w, height: h, pixels, ids },
  step,
  measure,
) {
  const cells = new Map()
  const sample = (x, y) => 4 * ((h - 1 - y) * w + x)
  const reach = Math.max(1, Math.round(Math.min(w, h) * 0.024))
  const bands = [Math.max(1, Math.round(reach * 0.46)), reach, reach * 2]
  for (let y = 0; y < h; y += step)
    for (let x = 0; x < w; x += step) {
      const i = sample(x, y),
        token = pixels[i],
        id = ids[token]
      if (!id) continue
      const depth = pixels[i + 1] * 256 + pixels[i + 2]
      if (!depth) continue
      let filled = 0
      for (const r of bands)
        for (let v = -r; v <= r; v += r)
          for (let u = -r; u <= r; u += r) {
            if (
              (!u && !v) ||
              x + u < 0 ||
              x + u >= w ||
              y + v < 0 ||
              y + v >= h
            )
              continue
            const j = sample(x + u, y + v)
            if (
              pixels[j] === token &&
              Math.abs(pixels[j + 1] * 256 + pixels[j + 2] - depth) < 420
            )
              filled++
          }
      const u = (x + 0.5) / w,
        v = (y + 0.5) / h
      const merit = (0.32 * filled) / 24
      const cost = (u - 0.5) ** 2 + (v - 0.42) ** 2 - merit
      const key = Math.floor(u * 8) + 8 * Math.floor(v * 8)
      if (!cells.has(id)) cells.set(id, new Map())
      const tiles = cells.get(id)
      if (!tiles.has(key) || cost < tiles.get(key).cost)
        tiles.set(key, { x, y, u, v, cost, merit })
    }
  const result = []
  for (const [id, tiles] of cells) {
    const chosen = []
    for (const q of [...tiles.values()].sort((a, b) => a.cost - b.cost)) {
      if (chosen.some((t) => (t.u - q.u) ** 2 + (t.v - q.v) ** 2 < 0.021))
        continue
      const p = measure(q.x, q.y, id)
      if (!p) continue
      result.push({ ...p, merit: q.merit, foliage: true })
      chosen.push(q)
      if (chosen.length >= Math.max(1, Math.floor(9 / cells.size))) break
    }
  }
  return result
}
