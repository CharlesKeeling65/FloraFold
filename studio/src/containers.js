import { basket } from './basket.js'
import { collar, layout } from './arrangements.js'
import { vase } from './garden.js'
import { vaseScale } from './vessels.js'
import { measureSleeve } from './paper-fit.js'
import { flareRun } from './sleeve.js'
import { fittedWrap } from './lighting.js'

export function holderFor(p) {
  if (!p.hand) {
    if (['large', 'small'].includes(p.vessel))
      return basket(p.vessel === 'large', p.silk)
    const bottle = vase()
    // Preserve the tabletop and the insertion plane. Shape the full belly,
    // foot and fluted lip together, including normals for light tracing.
    const scale = vaseScale(p.vessel)
    if (scale !== 1) bottle.geometry.scale(scale, 1, scale)
    return bottle
  }
  const group = fittedWrap(p, layout(p.scene))
  measureSleeve(p, group)
  return shapeWrap(group, p)
}
export function shapeWrap(group, p) {
  const scale = p.vessel === 'mini' ? 0.68 : 1
  const neck = collar(p.scene)
  // The large hydrangea pattern has longer faces by the grip. Distribute
  // the bend over a longer run so those faces stay clear of the lining.
  const run = flareRun(p.scene) * scale
  // Keep the lower skirt and the actual tie fixed. A ribbon attached to
  // the upper rim moves with that section of paper.
  group.traverse((m) => {
    if (!m.isMesh) return
    const paper =
      m.userData.followsPaper ||
      (!m.userData.ribbon && m.material.roughness > 0.4)
    const g = m.geometry,
      a = g.attributes.position
    // A holder has a fixed size for its lifetime. Scale once, including the
    // ribbons, and keep that neutral mesh for subsequent spread previews.
    if (scale !== 1 && !m.userData.mini) {
      g.translate(0, -neck, 0).scale(scale, scale, scale).translate(0, neck, 0)
      m.position.multiplyScalar(scale)
      m.userData.mini = true
    }
    // Preview against the same undeformed paper every frame. On release
    // the normal build path recreates the final light and contact sources.
    if (paper) {
      const n = g.attributes.normal
      if (!m.userData.flat) m.userData.flat = [a.array.slice(), n.array.slice()]
      else {
        a.array.set(m.userData.flat[0])
        n.array.set(m.userData.flat[1])
        a.needsUpdate = n.needsUpdate = true
        if (p.spread === 1) {
          g.computeBoundingBox()
          g.computeBoundingSphere()
        }
      }
    }
    if (p.spread && p.spread !== 1 && paper) {
      for (let i = 0; i < a.count; i++) {
        const s = Math.min(1, Math.max(0, (a.getY(i) - neck) / run))
        const w = 1 + (p.spread - 1) * s * s * (3 - 2 * s)
        // Inverse transpose of the flare. Preserve split normals along
        // existing creases, even at the quantized edges of the paper.
        const normal = g.attributes.normal
        const nx = normal.getX(i),
          nz = normal.getZ(i)
        const dw = (p.spread - 1) * s * (1 - s) * (6 / run)
        const ny = w * normal.getY(i) - dw * (nx * a.getX(i) + nz * a.getZ(i))
        const mag = Math.hypot(nx, ny, nz) || 1
        normal.setXYZ(i, nx / mag, ny / mag, nz / mag)
        a.setXYZ(i, a.getX(i) * w, a.getY(i), a.getZ(i) * w)
      }
      g.computeBoundingBox()
      g.computeBoundingSphere()
    }
  })
  return group
}
