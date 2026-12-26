import { Object3D } from 'three'
import { collar } from './arrangements.js'
import { sprig } from './garden.js'
import { arrangeStem } from './placement.js'
import {
  flareRun,
  sleeveHeight,
  sleeveWidth,
  sleeveColumn,
  sleeveRadius,
  tieRadius,
} from './sleeve.js'

// Only the procedural paper has continuous, concentric sheets. Keep the
// authored folds and their satin ties in their original coordinate system.
export function canDrape(p) {
  return (
    p.hand &&
    p.layers.length &&
    !p.originalWrap &&
    (!p.scene ||
      p.wrapShape === 'roll' ||
      p.layers.length > 2 ||
      p.ribbon === 2)
  )
}

const bins = 90
const clamp = (x) => Math.max(0, Math.min(1, x))
function ease(x) {
  x = clamp(x)
  return x * x * (3 - 2 * x)
}
// h is height from the grip in neutral pattern centimetres. Lower the waist
// by at most 2.8 cm, fading out at the bottom edge and before the tall rim.
// The same vertical profile must be used on paper, lining and ribbon.
const lower = (h) => 1 - ease(h > 0 ? h / 18 : (-h - 2.4) / 6.5)
const band = (h) => ease(h / 3.4)
const taper = (h) => lower(h < 0 ? h : Math.max(0, h - 5) * 1.5)

// Carry the load to adjacent folds. Smooth both sides of the 180° seam.
function soften(values) {
  const a = new Float32Array(bins),
    b = new Float32Array(bins)
  for (let j = 0; j < bins; j++) {
    let v = 0
    for (let k = -15; k <= 15; k++)
      v = Math.max(v, values[(j + bins + k) % bins] - k * k * 0.025)
    a[j] = v
  }
  for (let j = 0; j < bins; j++)
    for (let k = -3; k <= 3; k++)
      b[j] += (a[(j + bins + k) % bins] * (4 - Math.abs(k))) / 16
  return b
}

const project = (x, z) => (Math.atan2(z, x) * bins) / (2 * Math.PI) + bins / 2
function read(values, k) {
  const j = Math.floor(k)
  return (
    values[j % bins] + (values[(j + 1) % bins] - values[j % bins]) * (k - j)
  )
}

// Store only the small subset of a stem near the cuff. Changing one
// transform leaves all other probes valid. Rolling the paper changes its
// profile relative to the same probes, so no branch geometry is modified.
const cache = new WeakMap()
function probes(b, obj, mesh, p, pattern) {
  const { key, floor, neck, height, width, min, rolled, run } = pattern
  const geom = mesh.geometry
  const pos = geom.attributes.position
  const id = [
    key,
    b.type,
    b.seat,
    b.tilt,
    b.az,
    b.spin,
    b.x,
    b.z,
    b.depth,
    b.cut,
    b.bloom,
    pos.version,
  ].join('/')
  const current = cache.get(geom)
  if (current?.id === id) return current
  obj.geometry = geom
  arrangeStem(b, obj, p)
  obj.updateMatrix()
  const e = obj.matrix.elements,
    a = geom.userData.neutral?.position ?? pos.array
  let drop = 0
  const needed = []
  // A broad leaf can bridge several angular samples. The 90 sectors are
  // tied to the ribbon's column count, not to the flower tessellation.
  const stride = 3 * Math.max(1, Math.floor(pos.count / 8200))
  for (let i = 0; i < a.length; i += stride) {
    const u = a[i],
      v = a[i + 1],
      w = a[i + 2]
    const h = (e[1] * u + e[5] * v + e[9] * w + e[13] - neck) / height
    if (h < floor || h > 16) continue
    const x = e[0] * u + e[4] * v + e[8] * w + e[12],
      z = e[2] * u + e[6] * v + e[10] * w + e[14]
    const r2 = (x * x + z * z) / (width * width)
    if (r2 < min[Math.floor(h * 4) + 36]) continue
    const k = project(x, z),
      deg = (k * 360) / bins - 180
    const { cut, flare } = sleeveColumn(p, 0, deg)
    if (h > cut + 0.25) continue
    const r = Math.sqrt(r2),
      a0 = (deg * Math.PI) / 180
    const gap =
      r / (1 + (p.spread - 1) * ease(h / run)) -
      sleeveRadius(0, rolled, h, flare, Math.sin(11 * a0 + 0.07 * h))
    if (gap < -0.22) continue
    drop = Math.max(drop, Math.min(2.8, (gap - 0.3) * 0.6 * lower(h)))
    needed.push(h, r, cut, flare, k, a0)
  }
  const result = { id, drop, needed }
  cache.set(geom, result)
  return result
}

// Keep only the most recent solved profile for the commit and the subsequent
// mesh update. A mini bouquet shares the same unscaled grip and profile.
let last
export function solveDrape(p, meshFor) {
  const key = JSON.stringify([
    p.scene,
    p.spread,
    p.wrapShape,
    p.layers.length,
    p.ribbon,
    p.stems,
  ])
  if (last?.key === key) return last
  const neck = collar(p.scene),
    width = sleeveWidth(p.scene),
    height = sleeveHeight(p.scene)
  const rolled = p.wrapShape === 'roll',
    run = flareRun(p.scene) / height
  const obj = new Object3D(),
    project = p.vessel === 'mini' ? { ...p, vessel: 'vase' } : p
  // A triangle can straddle the lower clipping plane.
  const floor = Math.max(-8.85, p.scene ? (2 - neck) / height : -2.2)
  const min = new Float32Array(101)
  for (let i = 0; i < min.length; i++) {
    const h = (i - 36) / 4
    const r =
      h < 0
        ? 3
        : (3.81 + Math.tanh(h / 14) * 8) *
            (1 + (p.spread - 1) * ease(h / run)) -
          0.3
    min[i] = r * r
  }
  const pattern = {
    key: [p.scene, p.spread, p.wrapShape, p.layers.length].join('/'),
    neck,
    width,
    height,
    run,
    floor,
    min,
    rolled,
  }
  const samples = []
  let drop = 0
  for (const b of p.stems) {
    const mesh = meshFor
      ? meshFor(b, p)
      : sprig(b, false, !!p.scene && b.seat === undefined)
    if (!mesh) continue
    const constraints = probes(b, obj, mesh, project, pattern)
    drop = Math.max(drop, constraints.drop)
    samples.push([b.id, constraints.needed])
    if (!meshFor) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  const waist = new Float32Array(bins),
    shoulder = new Float32Array(bins)
  let id,
    peak = 0
  for (const [stem, needed] of samples)
    for (let i = 0; i < needed.length; i += 6) {
      const y = needed[i],
        r = needed[i + 1],
        cut = needed[i + 2],
        flare = needed[i + 3],
        k = needed[i + 4],
        a = needed[i + 5]
      // Invert y = h - drop * lower(h) to locate the neutral section of
      // paper that covers this leaf. This profile has bounded slope, so the
      // same five passes work on the skirt and above the grip.
      let h = y
      for (let j = 0; j < 5; j++) h = y + drop * (h < 0 ? 1 : lower(h))
      if (h > cut + 0.2) continue
      const radius = sleeveRadius(
        0,
        rolled,
        h,
        flare,
        Math.sin(11 * a + 0.07 * h),
      )
      const gap =
        (r - radius * (1 + (p.spread - 1) * ease(y / run)) + 0.33) / taper(h)
      if (gap <= 0) continue
      // The waist retains the tie and the shoulder takes twice as much of
      // the correction. Limit both, leaving a warning on extreme edits.
      const q = band(h),
        t = 1 - q
      const low = Math.min(4.6, (gap * t) / (t * t + 2 * q * q))
      const high = Math.min(4.8, (gap * 2 * q) / (t * t + 2 * q * q))
      if (gap - (t * low + q * high) > peak) {
        peak = gap - (t * low + q * high)
        id = stem
      }
      const j = Math.round(k) % bins
      waist[j] = Math.max(waist[j], low)
      shoulder[j] = Math.max(shoulder[j], high)
    }
  const blocked = peak > 0.2
  const active =
    drop > 0 || waist.some((v) => v > 0) || shoulder.some((v) => v > 0)
  const cuff = soften(waist)
  const forward = p.ribbon ? supportBow(p, cuff) : 0
  return (last = {
    key,
    forward,
    active,
    waist: cuff,
    shoulder: soften(shoulder),
    drop,
    blocked,
    id,
  })
}

// The widest part of an asymmetric cuff can lie beside the knot. Fit a
// tangential support under the bow so both loops can stay rigid, letting
// the band follow the new circumference instead of shearing the loops.
function supportBow(p, cuff) {
  const r = tieRadius(p.layers.length)
  const front = 0.75 * bins
  let offset = 0
  for (let j = bins / 2; j < bins; j++) {
    const cos = Math.cos(((j - front) * 2 * Math.PI) / bins)
    offset = Math.max(offset, (r + cuff[j]) * cos - r)
  }
  if (!offset) return 0
  // The sculpted satin loop curls back almost a centimetre at the side.
  if (!p.scene && p.wrapShape === 'fold' && p.ribbon === 1)
    offset += Math.min(0.95, Math.max(...cuff) - offset)
  for (let j = bins / 2; j < bins; j++) {
    const weight = Math.max(0, 1 - ((j - front) / (bins / 6)) ** 2)
    cuff[j] = Math.max(cuff[j], offset * weight * weight)
  }
  return read(cuff, front)
}

function slope(s) {
  return s > 0 && s < 1 ? 6 * s * (1 - s) : 0
}
function lowerSlope(h) {
  return h > 0 ? -slope(h / 18) / 18 : slope((-h - 2.4) / 6.5) / 6.5
}
function gradient(channel, k) {
  return (
    ((read(channel, k + 1) - read(channel, k + bins - 1)) * bins) /
    (4 * Math.PI)
  )
}

export function applyDrape(p, group, meshFor) {
  const { waist, shoulder, drop, forward } = solveDrape(p, meshFor)
  const neck = collar(p.scene),
    size = p.vessel === 'mini' ? 0.68 : 1
  const width = sleeveWidth(p.scene) * size,
    height = sleeveHeight(p.scene) * size
  group.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry,
      { position, normal } = g.attributes,
      a = position.array,
      n = normal.array
    const packed = normal.normalized
    // The fitted satin example has a separate bow with no band vertices.
    const bow = m.userData.ribbon ? 3 * (m.userData.bandCount ?? 0) : a.length
    for (let i = bow; i < a.length; i += 3) {
      a[i + 1] -= drop * height
      a[i + 2] += forward * width
    }
    for (let i = 0; i < bow; i += 3) {
      const x = a[i],
        z = a[i + 2],
        y = a[i + 1] - neck
      const h = y / height
      if (h > 18 || h < -8.9) continue
      const k = project(x, z),
        t = band(h),
        q = taper(h)
      const low = read(waist, k),
        high = read(shoulder, k)
      const delta = width * q * (low * (1 - t) + high * t)
      const r = Math.max(0.1, Math.sqrt(x * x + z * z)),
        ratio = 1 + delta / r
      a[i] *= ratio
      // Move the skirt down with the band instead of shortening it.
      a[i + 1] -= drop * height * (h < 0 ? 1 : lower(h))
      a[i + 2] *= ratio

      // Inverse transpose in radial, angular and vertical directions.
      // Keep the original split normals on the sculpted bow and folds.
      const dr =
        width * q * (gradient(waist, k) * (1 - t) + gradient(shoulder, k) * t)
      const dq =
        h < 0 ? lowerSlope(h) : h > 5 ? 1.5 * lowerSlope((h - 5) * 1.5) : 0
      const dy =
        (width / height) *
        (dq * (low * (1 - t) + high * t) +
          ((q * slope(h / 3.4)) / 3.4) * (high - low))
      const radial = (n[i] * x + n[i + 2] * z) / r
      const angular = (x * n[i + 2] - z * n[i] - dr * radial) / (r + delta)
      const ny =
        (n[i + 1] - dy * radial) / (h < 0 ? 1 : 1 - drop * lowerSlope(h))
      const nx = (x * radial - z * angular) / r,
        nz = (z * radial + x * angular) / r
      const mag = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1
      n[i] = packed ? Math.round((nx * 127) / mag) : nx / mag
      n[i + 1] = packed ? Math.round((ny * 127) / mag) : ny / mag
      n[i + 2] = packed ? Math.round((nz * 127) / mag) : nz / mag
    }
    position.needsUpdate = normal.needsUpdate = true
    if (m.userData.ribbon) {
      g.computeBoundingBox()
      g.computeBoundingSphere()
    }
  })
}
