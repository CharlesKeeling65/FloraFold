import { basket } from './basket.js'
import { collar, layout } from './arrangements.js'
import { vase } from './garden.js'
import { fittedWrap } from './lighting.js'

export function holderFor(p) {
  if (!p.hand)
    return ['large', 'small'].includes(p.vessel)
      ? basket(p.vessel === 'large', p.silk)
      : vase()
  const group = fittedWrap(p, layout(p.scene))
  return shapeWrap(group, p)
}
export function shapeWrap(group, p) {
  const scale = p.vessel === 'mini' ? 0.68 : 1
  const neck = collar(p.scene)
  // Pivot the paper around the tie. Leave the ribbon and lower skirt in place.
  group.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry,
      a = g.attributes.position
    // Preview against the same undeformed paper every frame. On release
    // the normal build path recreates the final light and contact sources.
    if (m.material.roughness > 0.4 && scale === 1) {
      const n = g.attributes.normal
      if (!g.userData.flat) g.userData.flat = [a.array.slice(), n.array.slice()]
      else {
        a.array.set(g.userData.flat[0])
        n.array.set(g.userData.flat[1])
        a.needsUpdate = n.needsUpdate = true
        if (p.spread === 1) {
          g.computeBoundingBox()
          g.computeBoundingSphere()
        }
      }
    }
    if (p.spread && p.spread !== 1 && m.material.roughness > 0.4) {
      for (let i = 0; i < a.count; i++) {
        const s = Math.min(1, Math.max(0, (a.getY(i) - neck) / 12))
        const w = 1 + (p.spread - 1) * s * s * (3 - 2 * s)
        // Inverse transpose of the flare. Preserve split normals along
        // existing creases, even at the quantized edges of the paper.
        const normal = g.attributes.normal
        const nx = normal.getX(i),
          nz = normal.getZ(i)
        const dw = (p.spread - 1) * s * (1 - s) * 0.5
        const ny = w * normal.getY(i) - dw * (nx * a.getX(i) + nz * a.getZ(i))
        const mag = Math.hypot(nx, ny, nz) || 1
        normal.setXYZ(i, nx / mag, ny / mag, nz / mag)
        a.setXYZ(i, a.getX(i) * w, a.getY(i), a.getZ(i) * w)
      }
      g.computeBoundingBox()
      g.computeBoundingSphere()
    }
    if (scale !== 1) {
      g.translate(0, -neck, 0).scale(scale, scale, scale).translate(0, neck, 0)
      m.position.multiplyScalar(scale)
    }
  })
  return group
}
