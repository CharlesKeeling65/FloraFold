// Explicit inspection only. Test a removable leaf against neighbouring
// petal voxels before offering a reversible cut. Never mutate the live mesh.
import { leafIds, cut } from './arrangements.js'
import { sprig } from './garden.js'
import { hits } from './petal-guard.js'

function slice(b, g, leaf) {
  const source = cut(b.type)
  let start = 0
  const coords = g.attributes.position.array
  if (source) {
    const result = []
    for (const [, count, , key] of source.doc.chunks[source.slot].slices) {
      if (b.removed.includes(key)) continue
      if (key === leaf)
        for (let j = start; j < start + 3 * count; j++) result.push(coords[j])
      start += 3 * count
    }
    return result
  }
  // Old procedural species have no leaf IDs on the vertex attributes.
  // Derive the removed strip from a single isolated counterfactual cut.
  const shortened = sprig({ ...b, removed: [...b.removed, leaf] })
  const rest = shortened.geometry.attributes.position.array
  shortened.geometry.dispose()
  shortened.material.dispose()
  const length = coords.length - rest.length
  if (length <= 0) return []
  while (start < rest.length && coords[start] === rest[start]) start++
  start -= start % 3
  // Reject non-local changes (e.g. a regenerated shoot).
  for (let i = start; i < rest.length; i++)
    if (coords[i + length] !== rest[i]) return []
  return coords.subarray(start, start + length)
}

export function inspectLeaves(p, b, meshes, prepare) {
  const leaves = leafIds(b.type, 0)
  const mesh = meshes.get(b.id)
  if (!leaves.length || !mesh) return
  const others = []
  for (const n of p.stems) {
    if (n.id === b.id) continue
    const m = meshes.get(n.id)
    const field = prepare(n, m).field
    if (field)
      others.push({
        id: n.id,
        field,
        grid: field.toGrid.clone().multiply(m.matrixWorld.clone().invert()),
      })
  }
  if (!others.length) return
  let best
  for (const [index, leaf] of leaves.entries()) {
    if (b.removed.includes(leaf)) continue
    const vertices = slice(b, mesh.geometry, leaf)
    for (const other of others) {
      const score = hits(vertices, mesh.matrixWorld, other.grid, other.field)
      if (score >= 3 && score > (best?.score ?? 0))
        best = { leaf, index: index + 1, other: other.id, score }
    }
  }
  return best
}
