import { leafPortraits } from './leaf-portrait.js'
import { variety } from './varieties.js'
import { Triangle, Vector3 } from 'three'
import { worldHit } from './gesture.js'
import { flowers, stops } from './state.js'
import { focusRange, focusBand, groupFocus } from './focus.js'

// A target stays in the moving branch's own coordinate system. Retain a
// material point, not a screen coordinate or the centre of the whole stem.
export function localTarget(branch, mesh, position) {
  return {
    id: branch.id,
    type: branch.type,
    cut: branch.cut,
    point: mesh.worldToLocal(position.clone()).toArray(),
  }
}
export function targetPosition(t, mesh, b) {
  const local = new Vector3(...t.point)
  // The procedural branch is rebuilt from its cut end. Specimens are clipped
  // in place instead and their transform already includes the trim.
  if (b.type < 6 || variety(b.type)) local.y += t.cut - b.cut
  return mesh.localToWorld(local)
}

// After removing a leaf, check the remaining triangles in stem coordinates.
// An intervening flower must not cancel a target hidden by a temporary occlusion.
export function onSurface(mesh, local) {
  const {
    index,
    attributes: { position },
  } = mesh.geometry
  const tri = new Triangle(),
    nearest = new Vector3()
  const vertex = (v, i) =>
    v.fromBufferAttribute(position, index ? index.getX(i) : i)
  for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    vertex(tri.a, i)
    vertex(tri.b, i + 1)
    vertex(tri.c, i + 2)
    tri.closestPointToPoint(local, nearest)
    if (local.distanceToSquared(nearest) < 0.03 ** 2) return true
  }
  return false
}

export function autofocus(canvas, cam, meshes, selector) {
  let info,
    samples = [],
    mapKey = '',
    pendingMap,
    frame,
    byId
  function project(world) {
    const p = world.clone().applyMatrix4(cam.matrixWorldInverse)
    const depth = -p.z
    p.applyMatrix4(cam.projectionMatrix)
    const x = (1 + p.x) * 0.5,
      y = (1 - p.y) * 0.5
    return coords(x, y, depth)
  }
  function coords(x, y, depth) {
    const u = (x - 0.5) / frame.width + 0.5,
      v = (y - 0.5) / frame.height + 0.5
    return {
      x,
      y,
      u,
      v,
      depth,
      inside: u >= 0 && u < 1 && v >= 0 && v < 1 && depth > 0.5 && depth < 500,
    }
  }
  function measure(x, y, depth, id) {
    const b = byId.get(id),
      m = meshes.get(id)
    if (!b || !m || !depth) return
    const world = worldHit(
      cam,
      { left: 0, top: 0, width: 1, height: 1 },
      x,
      y,
      depth,
    )
    const hit = coords(x, y, depth)
    if (!world || !hit.inside) return
    return {
      ...hit,
      id,
      name: flowers[b.type][0],
      target: localTarget(b, m, world),
    }
  }
  function hit(e) {
    const rect = canvas.getBoundingClientRect()
    const x =
      (Math.floor(((e.clientX - rect.left) * canvas.width) / rect.width) +
        0.5) /
      canvas.width
    const y =
      (Math.floor(((e.clientY - rect.top) * canvas.height) / rect.height) +
        0.5) /
      canvas.height
    return measure(x, y, selector.pick(e, true), selector.pick(e))
  }
  // In the ID/depth attachment the nearest visible physical surface wins.
  // Search locally around each projected flower, never through another stem.
  function visibleHeads(heads, gift = false) {
    const { width: w, height: h, pixels, ids } = selector.map()
    const results = []
    const used = new Set()
    function tryAt(x, y, id, z, radius) {
      if (x < 0 || y < 0 || x >= w || y >= h) return
      const i = 4 * ((h - 1 - y) * w + x)
      if (ids[pixels[i]] !== id || used.has(i)) return
      const depth = (pixels[i + 1] * 256 + pixels[i + 2]) / 100
      if (z && Math.abs(z - depth) > radius) return
      return measure((x + 0.5) / w, (y + 0.5) / h, depth, id)
    }
    for (const [id, world, r] of heads) {
      const pt = project(world)
      if (pt.depth <= 0.5) continue
      const radius = Math.max(
        4,
        (cam.projectionMatrix.elements[5] * h * r) / (2 * pt.depth),
      )
      const cx = Math.floor(pt.x * w),
        cy = Math.floor(pt.y * h)
      let found
      // A spiral covers bell-shaped flowers with a visible hole at the centre.
      for (let j = 0; j < 80 && !found; j++) {
        const a = j * 2.399963,
          t = Math.sqrt(j / 80) * radius
        found = tryAt(
          cx + Math.round(t * Math.cos(a)),
          cy + Math.round(t * Math.sin(a)),
          id,
          pt.depth,
          r * 1.55 + 0.6,
        )
      }
      if (found) {
        results.push(found)
        used.add(
          4 * ((h - 1 - Math.floor(found.y * h)) * w + Math.floor(found.x * w)),
        )
      }
    }
    // Foliage-only or heavily cropped compositions still allow autofocus.
    // Use visible samples near the upper middle of each branch as fallback.
    const known = new Set(results.map((s) => s.id)),
      fallback = new Map()
    const step = Math.max(1, Math.floor(Math.max(w, h) / 220))
    if (gift && !results.length)
      return leafPortraits({ width: w, height: h, pixels, ids }, step, tryAt)
    for (let y = 0; y < h; y += step)
      for (let x = 0; x < w; x += step) {
        const i = 4 * ((h - 1 - y) * w + x),
          id = ids[pixels[i]]
        if (!id || known.has(id)) continue
        const cost = (x / w - 0.5) ** 2 + (y / h - 0.38) ** 2
        if (fallback.has(id) && fallback.get(id).cost <= cost) continue
        const point = tryAt(x, y, id)
        if (point) fallback.set(id, { ...point, cost, foliage: true })
      }
    return [...results, ...fallback.values()]
  }
  function locate(t, check) {
    const b = byId.get(t?.id),
      mesh = meshes.get(t?.id)
    if (!b || !mesh || b.type !== t.type) return
    const pt = project(targetPosition(t, mesh, b))
    const result = {
      ...pt,
      id: t.id,
      name: flowers[b.type][0],
      target: t,
      visible: pt.inside,
    }
    if (check && pt.inside) {
      const r = canvas.getBoundingClientRect()
      const e = {
        clientX: r.left + r.width * pt.x,
        clientY: r.top + r.height * pt.y,
      }
      // Same stem can contain a nearer, different flower.
      result.visible =
        selector.pick(e) === t.id &&
        Math.abs(selector.pick(e, true) - pt.depth) < 0.38
    }
    return result
  }
  function best(id, exact = false) {
    // Form swaps and bloom edits can ask for a new surface while the camera
    // inspector is closed. Read the current ID/depth map only on demand.
    if (pendingMap) {
      samples = visibleHeads(pendingMap.heads)
      mapKey = pendingMap.key
      pendingMap = null
    }
    const cost = (p) =>
      (p.id === id ? -4 : 0) +
      (p.foliage ? 1 : 0) +
      (p.u - 0.5) ** 2 +
      (p.v - 0.42) ** 2
    let result = null
    for (const pt of samples) {
      if (exact && pt.id !== id) continue
      if (pt.target.type !== byId.get(pt.id)?.type) continue
      if (!result || cost(pt) < cost(result)) result = pt
    }
    return result
  }
  function update(p, heads, gate, doc, key, fast, shooting) {
    const c = p.camera,
      group = c.focusMode === 'group'
    byId = new Map(p.stems.map((b) => [b.id, b]))
    frame = { width: (gate * (doc ? 0.75 : 1)) / cam.aspect, height: gate }
    const sensor = doc?.sensor || 24
    const wantsMap = shooting || group
    pendingMap = !fast && !wantsMap && key !== mapKey ? { heads, key } : null
    if (!fast && wantsMap && key !== mapKey) {
      samples = visibleHeads(heads, key === 'gift')
      mapKey = key
    }
    let list = wantsMap ? samples : []
    if (fast)
      list = list
        .map((pt) => {
          const q = locate(pt.target, false)
          return q?.inside ? { ...q, foliage: pt.foliage } : null
        })
        .filter(Boolean)
    const realHeads = list.filter((pt) => !pt.foliage)
    if (realHeads.length) list = realHeads
    const target = c.target ? locate(c.target, !fast && shooting) : null
    const effective = { ...c, nativeDOF: !!doc && c.nativeDOF }
    if (c.focusMode === 'track' && target?.depth > 0.5 && target.depth < 500)
      effective.focus = target.depth
    if (group) {
      const auto = groupFocus(
        list.map((q) => q.depth),
        c,
        sensor,
        stops,
      )
      Object.assign(effective, auto || { focus: 0 })
    }
    const range = focusRange(effective, sensor)
    const sorted = list.slice().sort((a, b) => a.depth - b.depth)
    const picks = []
    if (sorted.length) {
      for (const i of [0, Math.floor(sorted.length / 2), sorted.length - 1])
        if (!picks.includes(sorted[i])) picks.push(sorted[i])
    }
    if (target?.visible && !group) {
      const similar = picks.findIndex(
        (q) =>
          q.id === target.id &&
          Math.hypot(q.u - target.u, q.v - target.v) < 0.06,
      )
      if (similar >= 0) picks.splice(similar, 1)
      picks.unshift(target)
      if (picks.length > 3) picks.splice(2, 1)
    }
    info = {
      camera: effective,
      target,
      range,
      points: picks,
      total: list.length,
      covered: list.filter((pt) => focusBand(pt.depth, range) === 'sharp')
        .length,
      sensor,
      fast,
      shooting,
    }
    return effective
  }
  return {
    update,
    hit,
    best,
    remains(t, b, checkLeaf) {
      const mesh = meshes.get(b.id)
      const point = targetPosition(t, mesh, b)
      if (checkLeaf) return onSurface(mesh, mesh.worldToLocal(point))
      if (!b.cut) return true
      if (b.type < 6 || variety(b.type)) return t.point[1] + t.cut >= b.cut
      // Only the extra cut plane, not the vase or wrapper clip.
      const clip = mesh.material.clippingPlanes?.at(-1)
      return !clip || clip.distanceToPoint(point) >= -0.01
    },
    get samples() {
      return samples
    },
    get info() {
      return info
    },
  }
}
