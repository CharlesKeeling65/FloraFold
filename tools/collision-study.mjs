// Read-only, offline comparison of stem pairs in the released Web meshes.
// This brute-force reference is intentionally separate from the editor.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { Box3, Plane, Triangle, Vector3 } from 'three'
import { cut } from '../studio/src/arrangements.js'
import { pose, sprig } from '../studio/src/garden.js'
import { starter } from '../studio/src/shelf.js'
import { initial } from '../studio/src/state.js'

let step = 4
let size = 0.5
const eps = 1e-7
const point = new Vector3()
const bary = new Vector3()
const plane = new Plane()

// A segment must pass through the strict interior of a triangle.
// Exclude endpoint touches, degenerate faces and coplanar contact.
function cutsFace(a, b, save) {
  b.getPlane(plane)
  function crosses(u, v) {
    const p = plane.distanceToPoint(u)
    const q = plane.distanceToPoint(v)
    if (p * q >= 0 || Math.min(Math.abs(p), Math.abs(q)) < eps) return false
    point.lerpVectors(u, v, p / (p - q))
    if (!b.getBarycoord(point, bary) || Math.min(bary.x, bary.y, bary.z) <= eps)
      return false
    if (!save) return true
    save(point.clone())
    return false
  }
  return crosses(a.a, a.b) || crosses(a.b, a.c) || crosses(a.c, a.a)
}

function crosses(a, b) {
  return cutsFace(a, b) || cutsFace(b, a)
}
function selfTest() {
  const fixture = new Triangle(
    new Vector3(),
    new Vector3(1, 0, 0),
    new Vector3(0, 1, 0),
  )
  assert.ok(
    crosses(
      fixture,
      new Triangle(
        new Vector3(0.2, 0.2, -1),
        new Vector3(0.2, 0.2, 1),
        new Vector3(1, 1, 1),
      ),
    ),
  )
  assert.ok(!crosses(fixture, fixture))
  assert.ok(
    !crosses(
      fixture,
      new Triangle(
        new Vector3(0.2, 0.2, 0),
        new Vector3(0.2, 0.2, 1),
        new Vector3(1, 1, 1),
      ),
    ),
  )
}

// The current five hydrangea meshes mark the stem as 1 too. Retain only
// their first (flower) slice. This fixture assumes uncut public originals.
function facesOf(mesh, src, fn, world = false) {
  const {
    index,
    attributes: { position, surfaceKind },
  } = mesh.geometry
  const count = src.name.includes('绣球')
    ? 3 * src.doc.chunks[src.slot].slices[0][2]
    : index.count
  const vertices = Array.from({ length: position.count }, (_, i) => {
    const v = new Vector3().fromBufferAttribute(position, i)
    return world ? v.applyMatrix4(mesh.matrixWorld) : v
  })
  for (let i = 0; i < count; i += 3) {
    const j = index.getX(i)
    if (surfaceKind.getX(j) === 1)
      fn(
        new Triangle(
          vertices[j],
          vertices[index.getX(i + 1)],
          vertices[index.getX(i + 2)],
        ),
      )
  }
}

// Fit sparse boxes in local coordinates once. Group by centroid but enclose
// the full triangles, including any portions that cross cell boundaries.
function proxy(mesh, src) {
  const local = new Map()
  const centre = new Vector3()
  facesOf(mesh, src, (face) => {
    const key = face
      .getMidpoint(centre)
      .divideScalar(step)
      .floor()
      .toArray()
      .join(',')
    if (!local.has(key)) local.set(key, new Box3())
    local
      .get(key)
      .expandByPoint(face.a)
      .expandByPoint(face.b)
      .expandByPoint(face.c)
  })
  const boxes = Array.from(local.values())
  const world = boxes.map(() => new Box3())
  const bounds = new Box3()
  function update() {
    bounds.makeEmpty()
    for (let i = 0; i < boxes.length; i++)
      bounds.union(world[i].copy(boxes[i]).applyMatrix4(mesh.matrixWorld))
  }
  function candidate(other) {
    if (!bounds.intersectsBox(other.bounds)) return false
    for (const a of world) {
      if (!a.intersectsBox(other.bounds)) continue
      for (const b of other.world) if (a.intersectsBox(b)) return true
    }
    return false
  }
  update()
  return { world, bounds, candidate, update }
}

// Independent reference. Bin each triangle's complete world-space bounding
// box. Never use the cheaper candidate mask to prune the reference test.
export function measure(p, b, mesh = sprig(b), trace = false) {
  const src = cut(b.type)
  pose(b, mesh, p.hand, p.scene)
  mesh.updateMatrixWorld()
  const heads = src.heads.map((pos) => mesh.localToWorld(new Vector3(...pos)))
  const grid = new Map()
  const box = new Box3()
  const cloud = proxy(mesh, src)
  let seq = 0
  facesOf(
    mesh,
    src,
    (face) => {
      box.setFromPoints([face.a, face.b, face.c])
      if (trace) {
        face.ordinal = seq++
        face.box = box.clone()
      }
      const low = box.min.divideScalar(size).floor()
      const high = box.max.divideScalar(size).floor()
      for (let x = low.x; x <= high.x; x++)
        for (let y = low.y; y <= high.y; y++)
          for (let z = low.z; z <= high.z; z++) {
            const key = x + ',' + y + ',' + z
            if (!grid.has(key)) grid.set(key, [])
            grid.get(key).push(face)
          }
    },
    true,
  )
  return {
    grid,
    heads,
    radius: 2.6 * mesh.scale.x,
    key: src.key,
    cloud,
    mesh,
    b,
  }
}

// The lab shows actual line segments, including intersections hidden behind
// the visible petals. Test each face pair once even if it occupies many cells.
export function traceCrossings(a, b) {
  const seen = new Set(),
    segments = []
  for (const [cell, left] of a.grid) {
    const right = b.grid.get(cell)
    if (!right) continue
    for (const f of left)
      for (const g of right) {
        if (!f.box.intersectsBox(g.box)) continue
        const key = f.ordinal * 2 ** 32 + g.ordinal
        if (seen.has(key)) continue
        seen.add(key)
        const points = []
        const save = (p) => points.push(p)
        cutsFace(f, g, save)
        cutsFace(g, f, save)
        if (points.length) segments.push([points[0], points[1] || points[0]])
      }
  }
  return segments
}

export function compare(a, b) {
  const warned = a.heads.some((h) =>
    b.heads.some((k) => h.distanceTo(k) < 0.56 * (a.radius + b.radius)),
  )
  let shared = 0,
    hit = false
  const [smaller, larger] =
    a.grid.size < b.grid.size ? [a.grid, b.grid] : [b.grid, a.grid]
  for (const [key, faces] of smaller) {
    const other = larger.get(key)
    if (!other) continue
    shared++
    if (!hit) hit = faces.some((f) => other.some((g) => crosses(f, g)))
  }
  const candidate = a.cloud.candidate(b.cloud)
  assert.ok(!hit || candidate)
  return { warned, candidate, shared, hit }
}

// Optional CPU microbenchmark. No reference grid, rendering, lighting or
// DOM work inside the measured loop. Move one branch and test all peers.
function bench(p, stems) {
  const times = []
  let candidates = 0
  for (let i = -500; i < 3000; i++) {
    const selected = stems[Math.abs(i) % stems.length]
    const { b, mesh, cloud } = selected
    const moved = { ...b, tilt: b.tilt + 4 * Math.abs(Math.sin(i * 0.1)) }
    const start = performance.now()
    pose(moved, mesh, p.hand, p.scene)
    mesh.updateMatrixWorld()
    cloud.update()
    for (const other of stems)
      if (other !== selected && cloud.candidate(other.cloud)) candidates++
    if (i >= 0) times.push(performance.now() - start)
    pose(b, mesh, p.hand, p.scene)
    mesh.updateMatrixWorld()
    cloud.update()
  }
  times.sort((a, b) => a - b)
  return {
    p50_us: Math.round(times[1500] * 1000),
    p95_us: Math.round(times[2850] * 1000),
    candidates,
  }
}

function report(p) {
  // Eucalyptus has no flower. Only the two authored stems in the starter
  // have surfaceKind and authored.heads. Never interpret missing data as clear.
  const stems = p.stems.filter((b) => cut(b.type)).map((b) => measure(p, b))
  const pairs = []
  for (let i = 1; i < stems.length; i++)
    for (let j = 0; j < i; j++) {
      const a = stems[j],
        b = stems[i]
      pairs.push({ key: a.key + '/' + b.key, ...compare(a, b) })
    }
  const list = (fn) => pairs.filter(fn).map((t) => t.key)
  return {
    scene: p.scene,
    bench: process.argv.includes('--bench') ? bench(p, stems) : undefined,
    branches: p.stems.length,
    measured: stems.length,
    pairs: pairs.length,
    markers: stems.reduce((n, b) => n + b.heads.length, 0),
    alerted: list((t) => t.warned).length,
    boxes: stems.reduce((n, b) => n + b.cloud.world.length, 0),
    candidates: list((t) => t.candidate).length,
    fineGrid: list((t) => t.shared).length,
    crossings: list((t) => t.hit).length,
    missed: list((t) => !t.warned && t.hit),
    alertOnly: list((t) => t.warned && !t.hit),
    gridOnly: list((t) => t.shared && !t.hit),
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  selfTest()
  const args = process.argv.slice(2).filter((arg) => arg !== '--bench')
  step = Number(args[1] ?? 4)
  size = Number(args[0] ?? 0.5)
  assert.ok(step >= 1 && step <= 10, 'Set the proxy step to 1–10 cm')
  assert.ok(size >= 0.25 && size <= 2, 'Set the grid step to 0.25–2 cm')
  const free = initial(true)
  free.stems = starter(free)
  console.log('Reference grid (cm)', size, 'Local proxy step (cm)', step)
  for (const n of [1, 4, 5])
    console.log(JSON.stringify(report(initial(false, n))))
  console.log(JSON.stringify(report(free)))

  // Two identical rose branches with the same grip. Change only the second
  // azimuth. This sweep deliberately does not change any saved project.
  const rose = free.stems[0]
  const fixed = measure(free, rose)
  const spike = measure(free, free.stems[1])
  const mesh = sprig(rose)
  let last, originalCopy
  for (const angle of [
    24, 26, 28, 60, 62, 64, 66, 68, 70, 72, 74, 76, 78, 80,
  ]) {
    const copy = { ...rose, id: 4, az: rose.az + angle }
    const moving = measure(free, copy, mesh)
    if (angle === 26) originalCopy = moving.heads[0]
    console.log(
      JSON.stringify({
        angle,
        ...compare(fixed, moving),
        hitsSpike: compare(spike, moving).hit,
        fromCopyCm: originalCopy
          ? +moving.heads[0].distanceTo(originalCopy).toFixed(3)
          : null,
        fromPreviousCm: last
          ? +moving.heads[0].distanceTo(last).toFixed(3)
          : null,
      }),
    )
    last = moving.heads[0]
  }
}
