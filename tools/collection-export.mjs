// Offline handoff to Blender. All incoming names, image references and editor
// metadata stay out of the GLB. Only explicitly selected local geometry leaves
// the scene graph. Run from the repository root after assembling the presets.
import assert from 'node:assert/strict'
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
} from 'node:fs'
import * as T from 'three'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { preset } from '../studio/src/collection.js'
import { holderFor } from '../studio/src/containers.js'
import { check } from '../studio/src/state.js'
import { catalogue } from '../studio/src/recipe.js'
import { sprig } from '../studio/src/garden.js'
import { arrangeStem } from '../studio/src/placement.js'
import { cut } from '../studio/src/arrangements.js'
import { specimen } from '../studio/src/models.js'
import { trimPlane } from '../studio/src/portrait.js'

if (!globalThis.FileReader)
  globalThis.FileReader = class {
    async readAsArrayBuffer(blob) {
      this.result = await blob.arrayBuffer()
      this.onloadend()
    }
  }

const up = new T.Vector3(0, 1, 0)
function stemPlanes(p, b, mesh) {
  const planes = !p.hand || p.layers.length ? [new T.Plane(up, 1.5)] : []
  if (b.cut && cut(b.type)) planes.push(trimPlane(b, mesh))
  if (b.cut && specimen(b.type)) {
    const axis = up.clone().applyQuaternion(mesh.quaternion)
    planes.push(new T.Plane(axis, -axis.dot(mesh.position) - b.cut))
  }
  return planes
}

// WebGL clip planes do not survive a glTF export. Intersect the triangles,
// sharing each new vertex across adjacent faces. Work in centimetres here.
function clip(vertices, indices, plane) {
  const distance = vertices.map((v) => plane.distanceToPoint(v.p))
  const output = [],
    edges = new Map()
  function edge(i, j) {
    if (distance[i] === 0) return i
    if (distance[j] === 0) return j
    const key = Math.min(i, j) + ':' + Math.max(i, j)
    if (edges.has(key)) return edges.get(key)
    const t = distance[i] / (distance[i] - distance[j])
    const a = vertices[i],
      b = vertices[j]
    const index =
      vertices.push({
        p: a.p.clone().lerp(b.p, t),
        n: a.n.clone().lerp(b.n, t).normalize(),
        c: a.c.clone().lerp(b.c, t),
      }) - 1
    edges.set(key, index)
    return index
  }
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    if (distance[a] >= 0 && distance[b] >= 0 && distance[c] >= 0) {
      output.push(a, b, c)
      continue
    }
    if (distance[a] < 0 && distance[b] < 0 && distance[c] < 0) continue
    const face = []
    let j = c
    for (const k of [a, b, c]) {
      if (distance[j] < 0 !== distance[k] < 0) face.push(edge(j, k))
      if (distance[k] >= 0) face.push(k)
      j = k
    }
    for (let k = 2; k < face.length; k++)
      output.push(face[0], face[k - 1], face[k])
  }
  return output
}

function pack(mesh, name, planes = []) {
  assert(
    mesh.isMesh && !Array.isArray(mesh.material),
    'Expected a single material per mesh',
  )
  const g = mesh.geometry,
    mat = mesh.material
  const { position, normal, color } = g.attributes
  assert(position && normal)
  const transform = new T.Matrix3().getNormalMatrix(mesh.matrixWorld)
  const vertices = Array.from({ length: position.count }, (_, i) => ({
    p: new T.Vector3()
      .fromBufferAttribute(position, i)
      .applyMatrix4(mesh.matrixWorld),
    n: new T.Vector3()
      .fromBufferAttribute(normal, i)
      .applyNormalMatrix(transform),
    c: color
      ? new T.Color().fromBufferAttribute(color, i)
      : new T.Color(0xffffff),
  }))
  let faces = g.index?.array ?? vertices.map((_, i) => i)
  for (const plane of planes) faces = clip(vertices, faces, plane)
  // Keep one side of coincident front/back triangles and use DoubleSide.
  // Blender rejects duplicates on import. Preserve sharp seams otherwise.
  const seen = new Set(),
    map = new Map(),
    indices = [],
    xyz = [],
    normals = [],
    rgb = []
  const seams = new Map(),
    holes = []
  const posKey = (p) =>
    p
      .toArray()
      .map((c) => Math.round(c * 1e5))
      .join(',')
  let gain = 1
  function add(i) {
    if (!map.has(i)) {
      const { p, n, c } = vertices[i]
      assert(
        Number.isFinite(p.lengthSq() + n.lengthSq() + c.r + c.g + c.b) &&
          Math.min(c.r, c.g, c.b) >= 0,
      )
      const j = map.size
      map.set(i, j)
      xyz.push(p.x * 0.01, p.y * 0.01, p.z * 0.01)
      normals.push(n.x, n.y, n.z)
      if (n.lengthSq() === 0) holes.push([j, posKey(p)])
      gain = Math.max(gain, c.r, c.g, c.b)
      rgb.push(c.r, c.g, c.b)
    }
    indices.push(map.get(i))
  }
  for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i],
      b = faces[i + 1],
      c = faces[i + 2]
    if (a === b || b === c || a === c) continue
    const low = Math.min(a, b, c),
      high = Math.max(a, b, c)
    const key = low + ':' + (a + b + c - low - high) + ':' + high
    if (seen.has(key)) continue
    seen.add(key)
    add(a)
    add(b)
    add(c)
  }
  assert(indices.length > 0, 'Empty object after clipping ' + name)
  if (holes.length) {
    for (const { p, n } of vertices) if (n.lengthSq()) seams.set(posKey(p), n)
    for (const [i, key] of holes) {
      assert(seams.has(key), 'No normal at seam in ' + name)
      seams.get(key).toArray(normals, 3 * i)
    }
  }
  const out = new T.BufferGeometry()
  out.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  out.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  out.setAttribute(
    'color',
    new T.Float32BufferAttribute(
      rgb.map((v) => v / gain),
      3,
    ),
  )
  out.setIndex(indices)
  const model = new T.Mesh(
    out,
    new T.MeshStandardMaterial({
      color: mat.color,
      roughness: mat.roughness,
      metalness: mat.metalness,
      vertexColors: true,
      side: T.DoubleSide,
      opacity: mat.opacity,
      transparent: mat.transparent,
    }),
  )
  model.name = name
  model.material.name = name
  model.userData.linearColorGain = gain
  return model
}

async function verify(raw, scene) {
  assert.equal(raw.toString('ascii', 0, 4), 'glTF')
  assert.equal(raw.readUInt32LE(4), 2)
  assert.equal(raw.readUInt32LE(8), raw.length)
  const header = JSON.parse(raw.toString('utf8', 20, 20 + raw.readUInt32LE(12)))
  assert.equal(header.meshes.length, scene.children.length)
  assert.equal(header.buffers.length, 1)
  assert(
    !header.buffers[0].uri &&
      !header.images &&
      !header.textures &&
      !header.cameras &&
      !header.animations,
  )
  const result = await new GLTFLoader().parseAsync(
    raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength),
    '',
  )
  assert.equal(result.scene.children.length, scene.children.length)
  for (const [i, original] of scene.children.entries()) {
    const m = result.scene.children[i]
    assert.equal(m.name, original.name)
    assert.equal(m.userData.linearColorGain, original.userData.linearColorGain)
    assert.deepEqual(m.geometry.index.array, original.geometry.index.array)
    for (const field of ['position', 'color', 'normal'])
      assert.deepEqual(
        m.geometry.attributes[field].array,
        original.geometry.attributes[field].array,
      )
  }
}

const pad = (i) => String(i).padStart(2, '0')
async function exportAssembly(which, p) {
  assert.equal(p.scene, 0, 'Only free compositions are supported')
  const scene = new T.Scene()
  const holder = holderFor(p)
  holder.updateMatrixWorld(true)
  let parts = 0
  holder.traverseVisible((m) => {
    if (m.isMesh) scene.add(pack(m, 'P' + pad(++parts)))
  })
  for (const [i, b] of p.stems.entries()) {
    const m = sprig(b)
    arrangeStem(b, m, p)
    m.updateMatrixWorld(true)
    const asset = catalogue[b.type].asset.replaceAll('-', '_')
    assert(/^[A-Z0-9_]+$/.test(asset))
    scene.add(pack(m, 'S' + pad(i + 1) + '_' + asset, stemPlanes(p, b, m)))
    m.geometry.dispose()
    m.material.dispose()
  }
  const bytes = Buffer.from(
    await new GLTFExporter().parseAsync(scene, { binary: true }),
  )
  await verify(bytes, scene)
  const dest = 'dist/assembly/' + which + '.glb'
  writeFileSync(dest + '.tmp', bytes)
  renameSync(dest + '.tmp', dest)
  const triangles = scene.children.reduce(
    (total, m) => total + m.geometry.index.count / 3,
    0,
  )
  console.log(dest, {
    stems: p.stems.length,
    parts,
    triangles,
    bytes: bytes.length,
  })
}
const allowed = ['2', '3', '6', '7', 'guest']
const requested = process.argv.slice(2)
mkdirSync('dist/assembly', { recursive: true })
for (const which of requested.length
  ? requested
  : allowed.filter((v) => v !== 'guest' || existsSync('dist/guest.json'))) {
  assert(allowed.includes(which), 'Unknown assembly')
  const p =
    which === 'guest'
      ? check(JSON.parse(readFileSync('dist/guest.json', 'utf8')))
      : check(preset(Number(which)))
  await exportAssembly(which, p)
}
