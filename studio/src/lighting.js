import { transmission } from '../../src/botanical.js'
import { patchStandard } from '../../src/lighting.js'
import assets from './assets.js'
import * as T from 'three'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import { cut, layout, collar } from './arrangements.js'
import { specimen } from './models.js'
import { portraitMesh, cutSheet, relight } from './portrait.js'
import { wrapper, tieRibbon } from './garden.js'
import { paperSleeve, tieRadius } from './sleeve.js'
import { fitTies } from './rest-pose.js'
import { compression } from './elastic-field.js'
import { makeTransport } from './transport.js'

const { isolated: packets, sheets } = assets
function soloBytes(packet, slices, removed) {
  const str = atob(packet),
    compressed = new Uint8Array(str.length)
  for (let i = 0; i < str.length; i++) compressed[i] = str.charCodeAt(i)
  const raw = unzlibSync(compressed)
  const out = new Uint8Array(
    6 *
      slices.reduce(
        (n, [len, leaf]) => n + (removed.includes(leaf) ? 0 : len),
        0,
      ),
  )
  let offset = 0,
    vo = 0
  for (const [len, leaf] of slices) {
    if (removed.includes(leaf)) {
      offset += len * 6
      continue
    }
    for (let c = 0; c < 6; c++) {
      let sum = 0
      for (let j = 0; j < len; j++)
        out[vo + 6 * j + c] = sum = (sum + raw[offset++]) & 255
    }
    vo += 6 * len
  }
  if (offset !== raw.length || vo !== out.length)
    throw Error('单枝照明数据不完整')
  return out
}
function merge(a, b) {
  const result = new Uint8Array(a.length * 2)
  for (let i = 0, j = 0; i < a.length; i += 3, j += 6) {
    for (let k = 0; k < 3; k++) {
      result[j + k] = a[i + k]
      result[j + 3 + k] = b[i + k]
    }
  }
  return result
}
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
// The original bytes remain immutable. An undo back to the exact starting
// composition must restore an identical picture, even after dozens of edits.
export function prepare(m, doc, slot, b, part = 1, fitted = true) {
  const g = m.geometry
  if (g.userData.neutral) return g.userData.neutral
  const a = g.attributes
  const removed = b?.removed || []
  const original = slot !== undefined
  let solo, baked, key
  if (original) {
    const source = doc || cut(b.type).doc
    const slices = source.chunks[slot].slices.map(([, n, , leaf]) => [n, leaf])
    solo = soloBytes(packets[source.num][slot], slices, removed)
    if (doc) {
      baked = merge(a.frontLight.array, a.rearLight.array)
      // The fitted wrapper occupies different voxels. Use its reprojected
      // plate as the baseline for both the first photo and later edits.
      if (slot === 0 && fitted && sheets[doc.num]?.single.fit) {
        const bytes = Uint8Array.from(atob(sheets[doc.num].single.fit), c => c.charCodeAt(0))
        const delta = new Int8Array(unzlibSync(bytes).buffer)
        if (3 * delta.length !== baked.length) throw Error('纸面光照数据未对齐')
        for (let j = 0; j < baked.length; j++)
          baked[j] = Math.min(255, Math.max(0, baked[j] + 2 * delta[Math.floor(j / 3)]))
        write(g, baked)
      }
    } else write(g, solo)
    key =
      (doc ? 'studio-' : 'free-' + source.num + '-') +
      slot +
      (removed.length ? '-' + removed.join(',') : '')
  } else {
    if (g.userData.sheet) solo = g.userData.sheet
    else patchStandard(m, part, b?.type)
    if (b && specimen(b.type)) {
      const slices = specimen(b.type).parts.map((p) => [
        p.normal.length / 4,
        p.leaf,
      ])
      solo = soloBytes(packets.library[b.type - 6], slices, removed)
      key = 'library-' + b.type + '-' + removed.join(',')
      write(g, solo)
    } else key = 'mesh-' + g.uuid
  }
  if (b?.bloom != null && b.bloom !== 1) key += '-open-' + b.bloom
  // Keep the light worker's reference clusters in the undeformed pose,
  // including when the first thing opened is an already arranged project.
  const flexible =
    !!g.userData.florets ||
    (b ? cut(b.type) : doc?.stems[slot - 1])?.name.includes('绣球')
  const source = {
    key,
    solo,
    baked,
    part,
    opacity: m.material.opacity,
    position: flexible ? a.position.array.slice() : a.position.array,
    normal: flexible ? a.normal.array.slice() : a.normal.array,
    norm: a.normal.normalized ? 1 / 127 : 1,
    color: a.color.array,
    index: g.index.array,
    kind: a.surfaceKind?.array,
    transmission: g.userData.botanical ? transmission(g) : undefined,
  }
  if (solo && solo.length !== a.position.count * 6)
    throw Error('光照数据与模型不一致')
  if (!doc && solo) g.userData.lit = true
  g.userData.neutral = source
  return source
}

function inWorker(create, warp) {
  let run, outlets, warmTimer
  self.onmessage = ({ data }) => {
    clearTimeout(warmTimer)
    if (data.inbox) {
      data.inbox.onmessage = self.onmessage
      return
    }
    if (data.outlets) {
      outlets = data.outlets
      self.postMessage({ started: true })
      return
    }
    run ??= create(data.lane, warp)
    if (outlets) {
      // Worker-to-worker transfers let the browser keep drawing while a new
      // bouquet is unpacked. Each mesh is clustered once. Only the small
      // common shadow cloud is cloned, all shading buffers move to one lane.
      const parts = run({ ...data, split: outlets.length })
      outlets.forEach((port, lane) => {
        const sources = parts[lane]
        const buffers = []
        for (const part of sources)
          for (const a of Object.values(part))
            if (ArrayBuffer.isView(a) && a !== part.cloud)
              buffers.push(a.buffer)
        const send = () => port.postMessage({ ...data, sources, lane }, buffers)
        // Stagger only speculative preparation. Changes made by the user
        // should always go straight to every available lane.
        if (
          data.reference &&
          !data.opening &&
          !data.objects &&
          outlets.length >= 10
        )
          setTimeout(send, lane * 12)
        else send()
      })
      return
    }
    const offsets = []
    const start = performance.now()
    const result = run({ ...data, offsets })
    // Prime the incremental path once, only if this lane handled the opening
    // frame within budget. A touch screen alone says nothing about throughput.
    // A later scene/edit cancels this timer, and no speculative bytes are published.
    if (data.warm && performance.now() - start < data.warm) {
      const objects = data.objects
      warmTimer = setTimeout(
        () => run({ sources: [], objects, offsets: [] }),
        120,
      )
    }
    self.postMessage(
      { result, offsets, ms: performance.now() - start },
      result.filter(Boolean).map((a) => a.buffer),
    )
  }
}

// Leave single-lane and data-saving devices alone. Multi-lane phones
// preheat only after a quick opening; never reduce final sample counts.
export function warmBudget(lanes, saveData) {
  if (saveData || lanes < 2) return 0
  return lanes >= 6 ? 1500 : 350
}

export function lightController(refresh, notify, live) {
  const cores = navigator.hardwareConcurrency || 2
  const memory = navigator.deviceMemory || 4
  const lanes =
    memory < 4
      ? 1
      : memory >= 8 && cores >= 48
        ? 16
        : memory >= 8 && cores >= 32
          ? 10
          : memory >= 8 && cores >= 16
            ? 6
            : cores >= 12
              ? 4
              : cores >= 6
                ? 2
                : 1
  let workers = [],
    splitter,
    fallback,
    busy = false,
    pending = null,
    idle,
    staged,
    generation = 0
  let previous = null,
    activeScene = null,
    sources = new Set(),
    reference = []
  let resolve,
    finished = Promise.resolve(),
    status = 'ready',
    milliseconds = 0
  function report(s) {
    status = s
    notify?.(s)
    if (s !== 'pending') {
      resolve?.()
      resolve = null
    } else if (!resolve)
      finished = new Promise((r) => {
        resolve = r
      })
  }
  function request(job) {
    if (busy) {
      pending = job
      return
    }
    busy = true
    const { p, targets, rev, prime } = job
    const changes = activeScene !== p.scene
    const message = { sources: [], opening: !!job.opening }
    if (
      changes &&
      !p.scene &&
      !prime &&
      p.stems.length >= 7 &&
      !document.hidden
    )
      message.warm = warmBudget(lanes, !!navigator.connection?.saveData)
    function add(g) {
      if (sources.has(g.key)) return
      sources.add(g.key)
      message.sources.push(g)
    }
    if (changes) {
      activeScene = p.scene
      sources = new Set()
      const doc = layout(p.scene),
        rig = doc || layout(1)
      message.rig = {
        num: p.scene,
        world: rig.world,
        ev: rig.ev,
        lights: rig.lights,
      }
      reference = []
      if (doc) {
        const given = new Map(targets.map((t) => [t.source.key, t.source]))
        for (let i = 0; i < doc.chunks.length; i++) {
          const key = 'studio-' + i
          let g = given.get(key)
          // Loading a saved edit may skip the original view altogether.
          if (!g) {
            const m = portraitMesh(doc, i)
            g = prepare(m, doc, i)
            m.geometry.dispose()
            m.material.dispose()
          }
          add(g)
          reference.push({ key })
        }
        message.reference = reference
      }
    }
    if (!prime) {
      message.objects = targets.map(
        ({ source, matrix, clip, mesh, pressure }) => {
          add(source)
          return {
            key: source.key,
            matrix,
            clip,
            elastic:
              pressure === undefined ? mesh.userData.restingPressure : pressure,
          }
        },
      )
      sources = new Set([...reference, ...message.objects].map((r) => r.key))
    }
    const done = ({ result, ms }) => {
      busy = false
      if (staged === job) {
        // A very small composition may finish before the glide. Keep its
        // buffers detached from the view until the exact target is verified.
        job.finish = () => done({ result, ms })
        return
      }
      if (rev === generation && !prime) {
        const blend = !p.scene && live && targets.length && p.stems.length
        const developing = []
        for (let i = 0; i < targets.length; i++) {
          const { mesh } = targets[i]
          const prior = mesh.geometry.userData.lit
          if (
            blend &&
            mesh.material.userData.dynamic &&
            (!prior || mesh.geometry.userData.amount < 1)
          )
            developing.push([
              mesh.geometry.userData,
              mesh.geometry.userData.amount || 0,
            ])
          if (blend && prior) live.save(mesh.geometry)
          write(mesh.geometry, result[i])
          if (blend && !prior) live.save(mesh.geometry)
          mesh.geometry.userData.lit = true
        }
        milliseconds = ms
        const start = performance.now()
        function present() {
          if (rev !== generation) return
          const t = blend ? Math.min(1, (performance.now() - start) / 92) : 1
          const eased = t * t * (3 - 2 * t)
          for (const [data, start] of developing)
            data.amount = start + (1 - start) * eased
          live?.present(eased)
          refresh()
          if (t === 1) report('ready')
          else requestAnimationFrame(present)
        }
        present()
      }
      const next = pending
      pending = null
      if (next && next.rev === generation) request(next)
    }
    const local = () => {
      try {
        const t = performance.now()
        fallback ??= makeTransport()
        done({ result: fallback(message), ms: performance.now() - t })
      } catch (e) {
        busy = false
        console.error(e)
        report('failed')
      }
    }
    if (!workers.length && !fallback) {
      let url
      try {
        url = URL.createObjectURL(
          new Blob(
            [
              '(' +
                inWorker.toString() +
                ')(' +
                makeTransport.toString() +
                ',' +
                compression.toString() +
                ')',
            ],
            { type: 'text/javascript' },
          ),
        )
        if (lanes > 1) splitter = new Worker(url)
        for (let i = 0; i < lanes; i++) workers.push(new Worker(url))
        if (splitter) {
          const outlets = workers.map((w) => {
            const { port1, port2 } = new MessageChannel()
            w.postMessage({ inbox: port1 }, [port1])
            return port2
          })
          splitter.postMessage({ outlets }, outlets)
        }
      } catch {
        splitter?.terminate()
        splitter = null
        for (const w of workers) w.terminate()
        workers = []
        fallback = makeTransport()
      } finally {
        if (url) URL.revokeObjectURL(url)
      }
    }
    if (workers.length) {
      const result = []
      let remaining = workers.length,
        ms = 0
      function retry() {
        if (!workers.length) return
        splitter?.terminate()
        splitter = null
        for (const peer of workers) peer.terminate()
        workers = []
        fallback = makeTransport()
        activeScene = null
        busy = false
        const next = pending || job
        pending = null
        if (next.rev === generation) request(next)
      }
      function fail(e) {
        e.preventDefault()
        retry()
      }
      const distribute = splitter && message.sources.length
      workers.forEach((w, lane) => {
        w.onerror = fail
        w.onmessage = ({ data }) => {
          data.result.forEach((bytes, i) => {
            if (!bytes) return
            const length = targets[i].source.position.length * 2
            if (bytes.length === length) result[i] = bytes
            else {
              result[i] ??= new Uint8Array(length)
              result[i].set(bytes, data.offsets[i] * 6)
            }
          })
          ms = Math.max(ms, data.ms)
          // Finished workers must not root the meshes and reply buffers of
          // their last request. Drop handlers before done may start the next.
          w.onmessage = w.onerror = null
          if (!--remaining) {
            if (splitter) splitter.onerror = null
            done({ result, ms })
          }
        }
        if (!distribute)
          w.postMessage({ ...message, lane: splitter ? lane : undefined })
      })
      if (distribute) {
        splitter.onerror = fail
        splitter.postMessage(message)
      }
    } else setTimeout(local, 0)
  }
  function update(state, p, targets, pristine, dragging) {
    if (state === previous && !dragging) return
    if (dragging && previous === null) return
    previous = dragging ? null : state
    if (staged) {
      const job = staged
      staged = null
      if (!pristine && sameTargets(job.targets, targets)) {
        job.finish?.()
        return
      }
    }
    const rev = ++generation
    if (!dragging) clearTimeout(idle)
    pending = null
    if (dragging) {
      report('pending')
      return
    }
    if (pristine) {
      for (const { mesh, source } of targets) {
        if (mesh.geometry.userData.lit && source.baked) {
          write(mesh.geometry, source.baked)
          mesh.geometry.userData.lit = false
        }
      }
      report('ready')
      if (activeScene !== p.scene)
        idle = setTimeout(() => request({ rev, p, targets, prime: true }), 0)
    } else {
      report('pending')
      request({ rev, p, targets })
    }
  }
  return {
    stage(p, targets, forecast) {
      if (
        previous !== null ||
        busy ||
        // A long drag can pause at two distinct contacts. Keep the first
        // completed reply only if the held pose and its neighbours still match.
        (staged && sameTargets(staged.targets, targets)) ||
        !workers.length ||
        activeScene !== p.scene ||
        status !== 'pending' ||
        targets.some((t) => !sources.has(t.source.key))
      )
        return
      if (forecast) {
        const fields = forecast()
        targets = targets.map((t) => ({
          ...t,
          pressure: fields.get(t.mesh) ?? null,
        }))
      } else if (targets.some((t) => t.mesh.userData.restingPressure)) return
      staged = { rev: generation, p, targets }
      request(staged)
    },
    preload(p, targets) {
      if (lanes <= 1) return
      request({ rev: generation, p, targets, prime: true, opening: true })
      if (!splitter) return
      // Hand over to the cluster worker before WebGL pipeline warmup.
      // Wait only for worker startup, never for a lighting result.
      return new Promise((resolve) => {
        const timer = setTimeout(resolve, 120)
        splitter.onmessage = () => {
          splitter.onmessage = null
          clearTimeout(timer)
          resolve()
        }
      })
    },
    update,
    // Partitioners and solvers retain their largest working sets. A new
    // document can have completely different references. Retire the idle
    // pool at that boundary, never while a gesture or a transfer is pending.
    retire(replacing = false) {
      if (busy || pending || staged || status !== 'ready') return
      clearTimeout(idle)
      for (const peer of workers) peer.terminate()
      splitter?.terminate()
      workers = []
      splitter = fallback = null
      sources.clear()
      activeScene = null
      reference = []
      if (replacing) previous = null
    },
    get workerCount() {
      return workers.length + Number(!!splitter)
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

// The current pressure lattice is mutable. Compare it with the independent
// forecast, including neighbours, before publishing any speculative light.
function samePressure(a, b) {
  if (!a || !b) return !a && !b
  return (
    a.cx === b.cx &&
    a.cy === b.cy &&
    a.cz === b.cz &&
    a.n === b.n &&
    a.step === b.step &&
    a.count === b.count &&
    a.values.length === b.values.length &&
    a.values.every((value, i) => value === b.values[i])
  )
}

// Compare actual inputs, including the mesh instance receiving the bytes.
// Angled cut planes take the normal path.
export function sameTargets(before, after) {
  return (
    before.length === after.length &&
    before.every((a, i) => {
      const b = after[i]
      return (
        a.mesh === b.mesh &&
        a.source === b.source &&
        a.clip === b.clip &&
        samePressure(a.pressure, b.mesh.userData.restingPressure) &&
        a.matrix.every((value, j) => value === b.matrix[j])
      )
    })
  )
}

export function target(mesh, source) {
  mesh.updateWorldMatrix(true, false)
  const planes = mesh.material.clippingPlanes
  // Keep the scalar height for a vase or collar. An angled cut may coexist
  // with that height, so send both world-space half-spaces to the workers.
  let clip
  if (planes?.length === 1 && planes[0].normal.y === 1)
    clip = -planes[0].constant
  else if (planes?.length)
    clip = planes.flatMap(({ normal, constant }) => [
      normal.x,
      normal.y,
      normal.z,
      constant,
    ])
  return {
    mesh,
    source,
    matrix: mesh.matrixWorld.toArray(),
    clip,
  }
}
export function standardLight(mesh, quality, kelvin) {
  if (mesh.material.userData.tuning) return relight(mesh, quality, 1, kelvin)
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

export function fittedWrap(p, doc) {
  // An original sleeve has only an inner and an outer pattern. Additional
  // layers must be cut at their own radii, not duplicated and rotated through
  // one another. The cotton tie also uses this continuous, fitted cuff.
  if (!p.layers.length || p.wrapShape === 'roll' || (doc && (p.layers.length > 2 || p.ribbon === 2)))
    return wrapper(p)
  const free = !doc
  doc ??= layout(1)
  const set = sheets[doc.num],
    group = new T.Group()
  function sheet(name, color, mat) {
    const { indices, light } = set[name]
    const mesh = cutSheet(doc, indices, color, mat, name === 'ribbon')
    const slices = indices.map((i) => [doc.chunks[0].slices[i][1], -1])
    const solo = soloBytes(light, slices, [])
    const g = mesh.geometry
    if (free) {
      g.translate(0, -collar(doc.num), 0)
      g.scale(0.79, 0.79, 0.79)
    }
    write(g, solo)
    g.userData.sheet = solo
    group.add(mesh)
    return mesh
  }
  const n = p.layers.length
  p.layers.forEach(({ color, mat }, i) => {
    if (free) return group.add(paperSleeve(p, i))
    const outer = i === n - 1
    const m = sheet(n === 1 ? 'single' : outer ? 'outer' : 'inner', color, mat)
    m.renderOrder = i
  })
  if (p.ribbon === 1) {
    const bow = sheet('ribbon', p.silk, 0)
    bow.userData.ribbon = true
    if (!free) {
      fitTies(bow.geometry, doc, set.ribbon.indices)
      bow.userData.followsPaper = true
    } else if (n) {
      bow.geometry.translate(0, -1.65, tieRadius(n) - 2.29)
      bow.add(tieRibbon(p, true))
    }
  }
  if (p.ribbon === 2) group.add(tieRibbon(p))
  return group
}
