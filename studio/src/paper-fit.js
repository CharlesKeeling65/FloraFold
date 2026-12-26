// Sample the paper from inside the bouquet. The rim is much lower at the
// front than the back, and one lining can extend above the next sheet.
// Store the innermost radius by height and direction, in unscaled cm.
import { Object3D } from 'three'
import { canDrape, solveDrape } from './paper-drape.js'
import { arrangeStem } from './placement.js'
import { collar, layout, cut } from './arrangements.js'
import { cutSheet } from './portrait.js'
import assets from './assets.js'
import {
  flareRun,
  sleeveColumn,
  sleeveHeight,
  sleeveWidth,
  sleeveRadius,
} from './sleeve.js'

const sectors = 180,
  step = 4
const angle = (x, z) =>
  Math.round(Math.atan2(z, x) * (sectors / (2 * Math.PI)) + sectors / 2) %
  sectors
const envelope = new WeakMap()
let current

function customFold(p) {
  return (
    p.scene && p.wrapShape === 'fold' && p.layers.length <= 2 && p.ribbon !== 2
  )
}

// Capture the actual neutral sheets before their preview is scaled. This
// avoids decoding a second copy of the original paper on first contact.
export function measureSleeve(p, group) {
  if (applicable(p) && customFold(p)) pattern(p, group)
}

function pattern(p, group) {
  const count = p.layers.length
  const rolled = p.wrapShape === 'roll'
  const folded = customFold(p)
  const key = [p.scene, count, rolled, !!folded].join('/')
  if (current?.key === key) return current
  const width = sleeveWidth(p.scene),
    height = sleeveHeight(p.scene)
  const rows = folded ? 64 * step : Math.ceil(33 * height * step)
  const inner = new Float32Array(rows * sectors).fill(Infinity)
  const neck = collar(p.scene)
  if (folded) {
    // Custom one- and two-sheet patterns on the three original arrangements
    // follow their cut sheets, not the procedural cone. Cover small gaps in
    // sampling at the folded edges without enclosing the entire open front.
    const set = assets.sheets[p.scene]
    for (let l = 0; l < count; l++) {
      const name = count === 1 ? 'single' : l === 0 ? 'inner' : 'outer'
      const mesh =
        group?.children[l] ??
        cutSheet(layout(p.scene), set[name].indices, '#ffffff', 0, false)
      const a = mesh.geometry.attributes.position
      for (let i = 0; i < a.count; i++) {
        const x = a.getX(i),
          z = a.getZ(i),
          y = Math.round((a.getY(i) - neck) * step)
        if (y < 0) continue
        const k = angle(x, z),
          radius = Math.hypot(x, z)
        for (let j = Math.max(y - 2, 0); j <= Math.min(y + 2, rows - 1); j++)
          for (let c = k - 1; c <= k + 1; c++) {
            const s = j * sectors + ((c + sectors) % sectors)
            inner[s] = Math.min(inner[s], radius)
          }
      }
      if (!group) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  } else {
    for (let k = 0; k < sectors; k++) {
      const deg = (k * 360) / sectors - 180,
        a = (deg * Math.PI) / 180
      let prev = 0
      for (let i = 0; i < count; i++) {
        const { cut, flare } = sleeveColumn(p, i, deg)
        const end = Math.min(rows, Math.ceil(cut * height * step) + 1)
        for (let j = prev; j < end; j++) {
          const y = j / (step * height)
          const flute = Math.sin(11 * a + 0.07 * y)
          inner[j * sectors + k] =
            width * sleeveRadius(i, rolled, y, flare, flute)
        }
        prev = Math.max(prev, end)
      }
    }
  }
  const minimum = new Float32Array(rows).fill(Infinity)
  for (let i = 0; i < rows; i++)
    for (let j = 0; j < sectors; j++)
      minimum[i] = Math.min(minimum[i], inner[i * sectors + j])
  current = { key, inner, minimum, rows, neck, run: flareRun(p.scene) }
  return current
}

// Revisit only the branch whose geometry or transform changed. A bloom
// preview can update an attribute in place; its version must also match.
function measure(b, p, mesh, profile, obj) {
  const { inner, minimum, rows, neck, run } = profile
  const g = mesh.geometry,
    a = g.attributes.position
  const k = [
    profile.key,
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
    a.version,
  ].join('/')
  const last = envelope.get(g)
  if (last?.key === k) return last
  obj.geometry = g
  arrangeStem(b, obj, p)
  obj.updateMatrix()
  const e = obj.matrix.elements
  let required = 0.74,
    contact = 0,
    beyond = false
  const height = sleeveHeight(p.scene),
    width = sleeveWidth(p.scene)
  const low = canDrape(p)
    ? Math.max(-8.85 * height, p.scene ? 2 - neck : -1.5)
    : 0
  const rolled = p.wrapShape === 'roll'
  // Dense petals contain many duplicate and near-duplicate vertices. Bound
  // work for long, multi-headed stems. Small twigs keep every sample.
  const stride = Math.max(1, Math.floor(a.count / 6200))
  const coords =
    mesh.userData.hash === 'preview'
      ? a.array
      : (g.userData.neutral?.position ?? a.array)
  for (let i = 0; i < coords.length; i += 3 * stride) {
    const u = coords[i],
      v = coords[i + 1],
      w = coords[i + 2]
    const y = e[1] * u + e[5] * v + e[9] * w + e[13] - neck
    const j = Math.round(step * y)
    if (y < low || j >= rows) continue
    const x = e[0] * u + e[4] * v + e[8] * w + e[12]
    const z = e[2] * u + e[6] * v + e[10] * w + e[14]
    if (y < 0) {
      // Below the grip, changing the mouth has no effect. Only the cuff
      // can accommodate a leaf or a curved stem protruding through it.
      const h = y / height
      const r = width * sleeveRadius(0, rolled, h, 0, 0)
      if (x * x + z * z > r * r) contact = Infinity
      continue
    }
    const t = Math.min(1, Math.max(0, y / run))
    const ease = t * t * (3 - 2 * t)
    const pad = 0.18
    const r2 = x * x + z * z
    const min = minimum[j] * (1 + (required - 1) * ease) - pad
    if (r2 < min * min) continue
    const r = inner[j * sectors + angle(x, z)]
    if (!Number.isFinite(r)) continue
    const gap = Math.sqrt(r2) - r
    if (ease < 0.035) {
      if (gap > 0.05 && y > 0) contact = Infinity
      continue
    }
    // The flare is affine in spread. Solve it directly for a small clearance;
    // a leaf touching the fixed tie should never force a balloon-like rim.
    const need = 1 + (gap + pad) / (r * ease)
    const limit = Math.min(1.72, 1.08 + 1.6 * ease)
    const hit = 1 + gap / (r * ease)
    if (y > 16 * height && hit > 1.72) beyond = true
    contact = Math.max(contact, hit)
    required = Math.max(required, Math.min(limit, need))
  }
  const result = { key: k, required, contact, beyond }
  envelope.set(g, result)
  return result
}

function applicable(p) {
  return p.hand && !p.originalWrap && p.layers.length > 0
}

function sized(p) {
  // The mini variant scales paper and stems about the same grip. Undo that
  // common scale before measuring. No vertex or matrix in the view is changed.
  return p.vessel === 'mini' ? { ...p, vessel: 'vase' } : p
}

function proposed(p, mesh, b, obj) {
  // The original fold was fitted to these exact resting poses. A spray
  // hanging over the edge is intentional. Reuse this known-safe dimension
  // until its stem is edited or another paper pattern is chosen.
  if (
    customFold(p) &&
    cut(b.type) &&
    b.seat === undefined &&
    !b.tilt &&
    !b.spin &&
    !b.x &&
    !b.z &&
    b.depth + b.cut === 10 &&
    (b.bloom ?? 1) === 1
  )
    return { required: 1, contact: 0 }
  return measure(b, p, mesh, pattern(p), obj)
}
const round = (min, value) =>
  value <= min ? min : Math.ceil(value * 100 - 1e-8) / 100

export function fitPaper(p, meshFor) {
  let spread = p.spread,
    id,
    contact = 0,
    at,
    beyond
  if (!applicable(p) || !p.stems.length) return { spread, blocked: false, id }
  const project = sized(p),
    obj = new Object3D()
  for (const b of p.stems) {
    const mesh = meshFor(b, p)
    if (!mesh) continue
    const q = proposed(project, mesh, b, obj)
    if (q.required > spread) id = b.id
    if (q.beyond) beyond = b.id
    if (q.contact > contact) {
      at = b.id
      contact = q.contact
    }
    spread = Math.max(spread, q.required)
  }
  spread = round(p.spread, spread)
  if (contact > spread && canDrape(p)) {
    const fit = solveDrape({ ...p, spread }, meshFor)
    if (fit.active)
      return {
        spread,
        drape: true,
        blocked: !!beyond || fit.blocked,
        id: beyond ?? fit.id ?? at,
      }
  }
  return { spread, blocked: contact > spread, id: contact > spread ? at : id }
}

// A drag freezes the selected geometry. Do not flush the display cache or
// remeasure all the neighbours when only the candidate transform changed.
export function beginPaper(p, meshFor, b) {
  const base = p.spread
  if (!applicable(p)) return () => ({ spread: base, blocked: false })
  const project = sized(p),
    obj = new Object3D(),
    mesh = meshFor(b, p)
  return (candidate) => {
    const { required, contact } = proposed(project, mesh, candidate, obj)
    const spread = round(base, required),
      blocked = contact > spread
    return {
      spread,
      blocked,
      id: blocked || required > base ? b.id : undefined,
    }
  }
}
