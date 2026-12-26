// A rest pose is a small set of sculpting strokes, fitted offline to the
// triangle intersections of a single florist arrangement. Only the displayed
// instance changes. A loose cutting in the library has no such pressure.
// Keys are scene, then slot (0 = wrapper), then sheet number for wrappers.
// Each stroke is [centre xyz in cm, support radius in cm, displacement xyz].
import poses from './rest-poses.js'

function sculpt(g, strokes, first, end, weight) {
  const { position, normal } = g.attributes
  const p = position.array,
    n = normal.array
  for (const [x, y, z, r, u, v, w] of strokes) {
    const inv = 1 / (r * r)
    for (let i = first; i < end; i++) {
      const j = 3 * i,
        dx = p[j] - x,
        dy = p[j + 1] - y,
        dz = p[j + 2] - z
      const a = 1 - (dx * dx + dy * dy + dz * dz) * inv
      if (a <= 0) continue
      const blend = a * a * a
      p[j] += blend * u
      p[j + 1] += blend * v
      p[j + 2] += blend * w
      // J = I + displacement (gradient of blend)^T. Apply its inverse
      // transpose to the split artist normals instead of welding creases.
      const f = -6 * a * a * inv
      const t =
        (f * (u * n[j] + v * n[j + 1] + w * n[j + 2])) /
        (1 + f * (u * dx + v * dy + w * dz))
      const nx = n[j] - t * dx,
        ny = n[j + 1] - t * dy,
        nz = n[j + 2] - t * dz
      const mag = 127 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1)
      n[j] = Math.round(mag * nx)
      n[j + 1] = Math.round(mag * ny)
      n[j + 2] = Math.round(mag * nz)
      if (weight) weight[i] = Math.min(1, weight[i] + blend)
    }
  }
}

export function fitOriginal(g, doc, slot, sheets, weight) {
  const edits = poses[doc.num]?.[slot]
  if (!edits) return g
  if (slot) sculpt(g, edits, 0, g.attributes.position.count)
  else {
    let start = 0
    for (const [i, [, n]] of doc.chunks[0].slices.entries()) {
      if (sheets && !sheets.includes(i)) continue
      if (edits[i]) sculpt(g, edits[i], start, start + n, weight)
      start += n
    }
    if (!sheets) fitTies(g, doc)
  }
  return g
}

// Preserve the authored UVs and edge piping. Apply the same fit to the
// detached ribbon used by a recoloured copy, but not to the free studio's
// scaled-down bow, which has its own band and tie point.
export function fitTies(g, doc, sheets) {
  const { position, normal } = g.attributes
  let first = 0
  for (const [slot, [kind, size]] of doc.chunks[0].slices.entries()) {
    if (sheets && !sheets.includes(slot)) continue
    const end = first + size
    if (doc.num === 4 && (slot === 16 || slot === 24)) {
      // Lift a single tail and its trim over the flared lip.
      sculpt(g, [[16.35, 46.2, 26.8, 8, 0, 1.2, 2.3]], first, end)
    } else if (kind === 4 && (doc.num === 1 || doc.num === 5)) {
      for (let i = first; i < end; i++) {
        const x = position.getX(i),
          y = position.getY(i),
          z = position.getZ(i)
        if (doc.num === 1) position.setXYZ(i, x, y - 1.25, z + 1.15)
        else if (slot === 15) {
          // Refit the pink sash around the narrow waist of the paper.
          // Its axis is oblique to the stems. Transform normals by J^-T.
          position.setXYZ(
            i,
            (x - 0.3) * 1.58 + 1.35,
            (y - 8.2 + 0.1 * x - 0.25 * z) * 0.28 + 9.1,
            (z - 0.3) * 1.65 + 1,
          )
          const ny = normal.getY(i)
          const u = (normal.getX(i) - 0.1 * ny) / 1.58
          const v = ny / 0.28
          const w = (normal.getZ(i) + 0.25 * ny) / 1.65
          const len = Math.hypot(u, v, w) || 1
          normal.setXYZ(i, u / len, v / len, w / len)
        } else {
          // Bring the knot and sewn loops in front of the paper. Fade the
          // displacement down the tails so the photographed ends stay put.
          const t = Math.max(0, Math.min(1, (y + 14) / 20))
          const blend = t * t * (3 - 2 * t)
          position.setXYZ(i, x, y - 2.05 * blend, z + 8 * blend)
          if (t === 0 || t === 1) continue
          const slope = 0.3 * t * (1 - t)
          const u = normal.getX(i),
            w = normal.getZ(i)
          const v = (normal.getY(i) - 8 * slope * w) / (1 - 2.05 * slope)
          const len = Math.hypot(u, v, w) || 1
          normal.setXYZ(i, u / len, v / len, w / len)
        }
      }
    }
    first = end
  }
}
