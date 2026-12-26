import { Sphere } from 'three'
import { basket } from './basket.js'
import { collar, layout } from './arrangements.js'
import { vase } from './garden.js'
import { vaseScale } from './vessels.js'
import { measureSleeve } from './paper-fit.js'
import { flareRun } from './sleeve.js'
import { fittedWrap } from './lighting.js'
import { applyDrape, canDrape } from './paper-drape.js'

export function holderFor(p, meshFor) {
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
  // The unscaled cut is needed to measure the paper. Thereafter the holder
  // keeps the same size, including its ribbons, for its entire lifetime.
  if (p.vessel === 'mini') {
    const neck = collar(p.scene)
    group.traverse((m) => {
      if (!m.isMesh) return
      m.geometry
        .translate(0, -neck, 0)
        .scale(0.68, 0.68, 0.68)
        .translate(0, neck, 0)
      m.position.multiplyScalar(0.68)
    })
  }
  return refitWrap(group, p, meshFor)
}

// Reuse an unchanged cut, size and material. The untouched cut is distinct
// from the grip relief, which in turn is the base of every spread preview.
export function refitWrap(group, p, meshFor) {
  const active = p.drape && canDrape(p)
  delete group.userData.previewSpread
  if (active || group.userData.draped) {
    group.traverse((m) => {
      if (!m.isMesh) return
      const { position, normal } = m.geometry.attributes
      const cut = m.userData.cut ??
        m.userData.flat ?? [position.array.slice(), normal.array.slice()]
      position.array.set(cut[0])
      normal.array.set(cut[1])
      position.needsUpdate = normal.needsUpdate = true
      delete m.userData.flat
      if (active) m.userData.cut = cut
      else {
        delete m.userData.cut
        m.geometry.computeBoundingBox()
        m.geometry.computeBoundingSphere()
      }
    })
    if (active) applyDrape(p, group, meshFor)
    group.userData.draped = !!active
  }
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
    if (!paper) return
    const g = m.geometry
    const { position, normal } = g.attributes
    const a = position.array,
      n = normal.array
    // The relaxed cut never changes during a grip. Read it directly instead
    // of resetting the displayed sheet and then reading it a second time.
    const [base, face] = (m.userData.flat ??= [a.slice(), n.slice()])
    const amount = (p.spread ?? 1) - 1
    if (!amount) {
      a.set(base)
      n.set(face)
    } else {
      const packed = normal.normalized
      for (let i = 0; i < a.length; i += 3) {
        const s = Math.min(1, Math.max(0, (base[i + 1] - neck) / run))
        const w = 1 + amount * s * s * (3 - 2 * s)
        // Inverse transpose of the flare. Preserve split normals along
        // existing creases, even at the quantized edges of the paper.
        const nx = face[i],
          nz = face[i + 2]
        const dw = amount * s * (1 - s) * (6 / run)
        const ny = w * face[i + 1] - dw * (nx * base[i] + nz * base[i + 2])
        const mag = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
        n[i] = packed ? Math.round((127 * nx) / mag) : nx / mag
        n[i + 1] = packed ? Math.round((127 * ny) / mag) : ny / mag
        n[i + 2] = packed ? Math.round((127 * nz) / mag) : nz / mag
        a[i] = base[i] * w
        a[i + 1] = base[i + 1]
        a[i + 2] = base[i + 2] * w
      }
    }
    normal.needsUpdate = position.needsUpdate = true
    // The enclosing box gives the same centre for transparent sorting.
    // Its diagonal is a conservative diameter for frustum culling.
    g.computeBoundingBox()
    g.boundingBox.getBoundingSphere((g.boundingSphere ??= new Sphere()))
  })
  return group
}
