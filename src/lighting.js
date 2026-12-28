import * as T from 'three'
import { makeTransport } from './transport.js'
import { sheetLight } from './tissue.js'
import { rig } from './rig.js'
import { botanicalLight, patchBotanical, transmission } from './botanical.js'

function write(g, values) {
  const { frontLight: a, rearLight: b } = g.attributes
  if (values.length !== a.count * 6) throw Error('光照网格未对齐')
  for (let i = 0, j = 0; i < values.length; i += 6, j += 3) {
    for (let k = 0; k < 3; k++) {
      a.array[j + k] = values[i + k]
      b.array[j + k] = values[i + k + 3]
    }
  }
  a.needsUpdate = b.needsUpdate = true
}
export function patchStandard(m, part, plantId) {
  const mat = m.material,
    g = m.geometry
  for (const k of ['frontLight', 'rearLight']) {
    g.setAttribute(
      k,
      new T.BufferAttribute(
        new Uint8Array(g.attributes.position.count * 3).fill(135),
        3,
        true,
      ),
    )
  }
  const prev = mat.onBeforeCompile,
    name = mat.customProgramCacheKey()
  const uniforms = {
    received: { value: 0 },
    wash: { value: new T.Vector3(1, 1, 1) },
    silky: { value: part === 4 ? 1 : 0 },
  }
  mat.userData.dynamic = uniforms
  const botanical = g.userData.botanical
  mat.customProgramCacheKey = () =>
    name + (botanical ? '-botanical' : '-transport')
  mat.onBeforeCompile = (s, r) => {
    prev.call(mat, s, r)
    Object.assign(s.uniforms, uniforms)
    const fields = 'centroid varying vec3 lightA,lightB;\n'
    s.vertexShader =
      fields +
      'attribute vec3 frontLight,rearLight;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      lightA=3.*frontLight*frontLight;lightB=3.*rearLight*rearLight;`,
      )
    s.fragmentShader =
      fields +
      (botanical ? '' : sheetLight) +
      'uniform float received,silky;uniform vec3 wash;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        botanical
          ? botanicalLight + '\n#include <opaque_fragment>'
          : `
      if(received>0.){
        vec3 flux=gl_FrontFacing?lightA:lightB;
        float fresnel=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
        #ifdef FLORA_CUT
          if(cutZone<1.5){
            vec3 reverseFlux=gl_FrontFacing?lightB:lightA;
            float foliage=step(.5,cutZone);
            flux=throughSheet(flux,reverseFlux,diffuseColor.rgb,.21-.1*foliage,foliage);
          }
        #endif
        vec3 lustre=clamp(totalSpecular,0.,.18)*(.38+silky*1.38)+flux*fresnel*(.016+silky*.08);
        outgoingLight=mix(outgoingLight,(diffuseColor.rgb*flux+lustre)*wash,received);
      }
      #include <opaque_fragment>`,
      )
    if (botanical) patchBotanical(s, g.userData.species, plantId)
  }
  mat.needsUpdate = true
}

// Patch each procedural surface once. Reuse the same packed channels for
// direct manipulation, fully settled shading and the software drag preview.
export function prepare(mesh, part) {
  const g = mesh.geometry
  if (g.userData.source) return g.userData.source
  patchStandard(mesh, part)
  const a = g.attributes
  return (g.userData.source = {
    key: g.uuid,
    part,
    opacity: mesh.material.opacity,
    transmission: g.userData.botanical ? transmission(g) : undefined,
    position: a.position.array,
    normal: a.normal.array,
    color: a.color.array,
    index: g.index.array,
  })
}

export function target(mesh, source) {
  mesh.updateWorldMatrix(true, false)
  const plane = mesh.material.clippingPlanes?.[0]
  return {
    mesh,
    source,
    matrix: mesh.matrixWorld.toArray(),
    clip: plane ? -plane.constant : undefined,
  }
}

export function standardLight(mesh, quality, kelvin) {
  const t = mesh.material.userData.dynamic
  if (!t) return
  t.received.value =
    quality && mesh.geometry.userData.lit
      ? (mesh.geometry.userData.amount ?? 1)
      : 0
  t.wash.value.set(
    ...(kelvin === 3200
      ? [1.18, 0.89, 0.61]
      : kelvin === 6500
        ? [0.79, 0.92, 1.13]
        : [1, 1, 1]),
  )
}

// Each worker receives the full blocker set but returns only its share of
// lit meshes. Send geometry once, then just poses and clipping heights.
function inWorker(create) {
  let solve
  self.onmessage = ({ data }) => {
    solve ??= create(data.rig, data.lane, data.count)
    const result = solve(data)
    self.postMessage(
      result,
      result.filter(Boolean).map((a) => a.buffer),
    )
  }
}

function solver() {
  let workers = [],
    local,
    known = new Set()
  const memory = globalThis.navigator?.deviceMemory || 4
  const cores = globalThis.navigator?.hardwareConcurrency || 2
  const count = memory < 4 || cores < 6 ? 1 : memory >= 8 && cores >= 12 ? 3 : 2
  function fallback() {
    for (const w of workers) w.terminate()
    workers = []
    known.clear()
    local = makeTransport(rig)
  }
  function start() {
    let url
    try {
      url = URL.createObjectURL(
        new Blob(
          ['(' + inWorker.toString() + ')(' + makeTransport.toString() + ')'],
          { type: 'text/javascript' },
        ),
      )
      for (let i = 0; i < count; i++) workers.push(new Worker(url))
    } catch {
      fallback()
    } finally {
      if (url) URL.revokeObjectURL(url)
    }
  }
  async function solve(targets) {
    if (!local && !workers.length) start()
    const sources = []
    const objects = targets.map(({ source, matrix, clip }) => {
      if (!known.has(source.key)) sources.push(source)
      return { key: source.key, matrix, clip }
    })
    known = new Set(objects.map((o) => o.key))
    if (local) {
      await new Promise((r) => setTimeout(r, 0))
      return local({ sources, objects })
    }
    try {
      const chunks = await Promise.all(
        workers.map(
          (worker, lane) =>
            new Promise((resolve, reject) => {
              worker.onerror = (e) => {
                e.preventDefault()
                reject(e)
              }
              worker.onmessageerror = reject
              worker.onmessage = (e) => resolve(e.data)
              worker.postMessage({ rig, lane, count, sources, objects })
            }),
        ),
      )
      const result = []
      for (const chunk of chunks)
        chunk.forEach((bytes, i) => {
          if (bytes) result[i] = bytes
        })
      return result
    } catch {
      // Blob workers can be unavailable under a restrictive content policy.
      fallback()
      return solve(targets)
    }
  }
  return solve
}

export function lightController(refresh, notify, live) {
  const solve = solver()
  let generation = 0,
    previous,
    busy = false,
    pending
  let status = 'ready',
    milliseconds = 0
  let resolve,
    finished = Promise.resolve()
  function report(next) {
    if (status === next) return
    status = next
    if (next === 'pending') {
      finished = new Promise((r) => {
        resolve = r
      })
    } else {
      resolve?.()
      resolve = null
    }
    notify?.(next)
  }

  function present(targets, result, rev) {
    // Use the GPU to crossfade from the last displayed light field. Fresh
    // surfaces fade from direct shading as their first transport pass arrives.
    const developing = []
    for (const [i, { mesh }] of targets.entries()) {
      const g = mesh.geometry,
        info = g.userData
      if (live && (!info.lit || info.amount < 1))
        developing.push([info, info.amount || 0])
      if (info.lit) live?.save(g)
      write(g, result[i])
      if (!info.lit) live?.save(g)
      info.lit = true
    }
    const start = performance.now()
    function frame() {
      if (rev !== generation) return
      const t =
        live && targets.length
          ? Math.min(1, (performance.now() - start) / 92)
          : 1
      const eased = t * t * (3 - 2 * t)
      for (const [info, from] of developing)
        info.amount = from + (1 - from) * eased
      live?.present(eased)
      refresh()
      if (t === 1) report('ready')
      else requestAnimationFrame(frame)
    }
    frame()
  }

  // At most one solve and one superseding edit are in flight. Dragging
  // invalidates both and defers the next expensive solve to release.
  async function drain() {
    if (busy) return
    busy = true
    while (pending) {
      const { targets, rev } = pending
      pending = null
      try {
        const start = performance.now()
        const result = await solve(targets)
        if (rev !== generation) continue
        milliseconds = performance.now() - start
        present(targets, result, rev)
      } catch (e) {
        if (rev !== generation) continue
        console.error(e)
        report('failed')
        live?.reset()
        refresh()
      }
    }
    busy = false
  }
  return {
    update(state, targets, dragging) {
      const next = dragging ? null : state
      if (next === previous) return
      previous = next
      const rev = ++generation
      pending = dragging ? null : { rev, targets }
      report('pending')
      if (!dragging) drain()
    },
    get milliseconds() {
      return milliseconds
    },
    get status() {
      return status
    },
    async settle() {
      while (status === 'pending') await finished
      if (status === 'failed') throw Error('无法更新光照')
    },
  }
}
