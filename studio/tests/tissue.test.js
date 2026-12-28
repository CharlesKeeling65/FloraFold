import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ShaderLib } from 'three'
import { leafProfile } from '../../src/tissue.js'
import { branch } from '../src/state.js'
import { sprig } from '../src/garden.js'
import { prepare } from '../src/lighting.js'
import { specimen } from '../src/models.js'
import { portraitMesh } from '../src/portrait.js'
import { demos } from '../src/arrangements.js'
import { liveLight } from '../src/live.js'

function compile(mesh) {
  const shader = { ...ShaderLib.standard, uniforms: {} }
  mesh.material.onBeforeCompile(shader)
  assert.equal(shader.fragmentShader.match(/vec3 throughSheet\(/g)?.length, 1)
  return shader
}

test('UV topology follows leaf shape and is independent of transport mesh numbering', () => {
  assert.equal(leafProfile(167, 167)[0], 21)
  assert.equal(leafProfile(217, 217)[0], 10)
  assert.equal(leafProfile(218, 218)[0], 8)
  assert.equal(leafProfile(223, 223)[1], 1)
  assert.equal(leafProfile(78, 3)[1], 2)
  assert.equal(leafProfile(75, 3)[1], 2)
  assert.equal(leafProfile(77, 5)[2], 0)
  assert.equal(leafProfile(undefined, 5)[2], 0)
  assert.equal(leafProfile(undefined, 2)[1], 1)
  assert(leafProfile(215, 215)[2] > leafProfile(167, 167)[2])
  assert(leafProfile(86, 86)[3] < leafProfile(196, 196)[3])
})

test('trimmed cuts keep a contiguous head, optional leaves and an opaque stem', () => {
  for (const type of [6, 7, 8]) {
    const parts = specimen(type).parts
    const stem = parts.at(-1)
    assert.equal(stem.leaf, -1)
    const count = (part) => part.position.length / 8
    const total = (list) => list.reduce((sum, p) => sum + count(p), 0)
    const head = parts.slice(0, -1).filter((p) => p.leaf < 0)
    const leaves = parts.filter((p) => p.leaf >= 0)
    assert.deepEqual([...head, ...leaves, stem], parts)
    for (const removed of [
      [],
      leaves.slice(0, 1).map((p) => p.leaf),
      leaves.map((p) => p.leaf),
    ]) {
      const b = { ...branch(1, type), removed }
      const mesh = sprig(b)
      prepare(mesh, null, undefined, b)
      const { uniforms } = compile(mesh)
      assert.equal(mesh.material.defines.FLORA_CUT, 1)
      const limits = uniforms.cutLimits.value
      assert.equal(limits.x, total(head))
      assert.equal(
        limits.y,
        limits.x + total(leaves.filter((p) => !removed.includes(p.leaf))),
      )
      assert.equal(
        mesh.geometry.attributes.position.count,
        limits.y + count(stem),
      )
    }
  }
})

test('archived hydrangeas stop at the floret slice and leave CPU contact tags intact', () => {
  let heads = 0
  for (const doc of demos) {
    const wrap = compile(portraitMesh(doc, 0, [], false))
    assert.equal(wrap.uniforms.floretEnd.value, -1)
    for (const [i, stem] of doc.stems.entries()) {
      if (!stem.name.includes('绣球')) continue
      const mesh = portraitMesh(doc, i + 1)
      const limit = compile(mesh).uniforms.floretEnd.value
      assert.equal(limit, doc.chunks[i + 1].slices[0][1])
      assert(limit < mesh.geometry.attributes.position.count)
      assert.equal(mesh.geometry.attributes.surfaceKind.getX(limit), 1)
      heads++
    }
  }
  assert.equal(heads, 5)
})

test('the same shader, texture and mesh serve stationary and moving stems', () => {
  const maps = new Set()
  for (const type of [78, 85, 95, 167, 186, 196, 215, 217, 223, 228]) {
    const stem = branch(1, type)
    const mesh = sprig(stem)
    const triangles = mesh.geometry.index
    prepare(mesh, null, undefined, stem)
    const still = compile(mesh)
    assert.deepEqual(
      still.uniforms.leafStyle.value.toArray(),
      leafProfile(type, mesh.geometry.userData.species),
    )
    maps.add(still.uniforms.tissueMap.value)
    liveLight().attach(mesh)
    const live = compile(mesh)
    assert.match(live.vertexShader, /front\*front/)
    assert.match(live.vertexShader, /rear\*rear/)
    assert.equal(live.fragmentShader, still.fragmentShader)
    assert.equal(triangles, mesh.geometry.index)
    assert.equal(mesh.material.transparent, false)
  }
  assert.equal(maps.size, 1)
})
