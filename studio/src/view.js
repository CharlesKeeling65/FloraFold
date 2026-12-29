import { ivy, clipIvyRoot } from './ivy.js'
import {
  lightController,
  prepare,
  target,
  standardLight,
  fittedWrap,
} from './lighting.js'
import { createHydrangeas, hydrangea } from './hydrangea.js'
import { motion, motionBudget } from './motion.js'
import { liveLight } from './live.js'
import { stemGesture, worldHit } from './gesture.js'
import { layout, cut, formats, collar } from './arrangements.js'
import { align } from './capture.js'
import { portraitMesh, relight, trimPlane } from './portrait.js'
import { autofocus } from './autofocus.js'
import { giftHeads, giftSubjects, macroCamera } from './macro.js'
import { selection } from './selection.js'
import { specimen } from './models.js'
import * as T from 'three'
import { optics } from './optics.js'
import { inspectLeaves } from './trim-contact.js'
import { previewPetals } from './bloom-preview.js'
import { beginBloom } from './bloom-contact.js'
import { fitPaper, beginPaper } from './paper-fit.js'
import { holderFor, refitWrap, shapeWrap } from './containers.js'
import { mouth } from './placement.js'
import { sprig } from './garden.js'
import { arrangeStem, createPlacement } from './placement.js'
import { visibleDepth } from './visibility.js'
import { flowers, branch, initial } from './state.js'
const rad = Math.PI / 180
export async function studio(canvas, notify, initialDoc, showFocus) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    // Geometry, depth and 4× MSAA belong to the linear optics target.
    // Only a full-screen quad reaches the canvas. Avoid allocating another
    // multisampled colour/depth buffer there, especially at export size.
    antialias: false,
    depth: false,
    preserveDrawingBuffer: true,
    alpha: true,
  })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 0.5, 500)
  const key = new T.DirectionalLight(0xfffdfa, 3.2)
  key.position.set(-40, 72, 45)
  const fill = new T.HemisphereLight(0xf5faff, 0xdce8ff, 1.77)
  const rim = new T.DirectionalLight(0xfff7ed, 1.53)
  rim.position.set(50, 40, -33)
  scene.add(key, fill, rim)
  const meshMap = new Map(),
    selector = selection(renderer, canvas)
  const af = autofocus(canvas, cam, meshMap, selector)
  let holder,
    last,
    selected,
    cutKey,
    stamp = ''
  function dispose(o) {
    scene.remove(o)
    o.traverse((m) => {
      if (m.isMesh) {
        m.geometry.dispose()
        m.material.dispose()
      }
    })
  }
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const backend = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ''
  const software = /swiftshader|llvmpipe|software|lavapipe/i.test(backend)
  const hardware =
    /NVIDIA|Radeon|Apple M\d|Arc\(TM\)/i.test(backend) && !software
  const live = hardware ? liveLight() : null
  // Preserve the displayed canvas and the exact hit map. On a long pause
  // only the linear colour/depth and MSAA attachments are expendable.
  const touchScreen = navigator.maxTouchPoints > 0
  let resting, parked = false
  function rest() {
    resting = undefined
    if (!interrupted && !parked && !active && !springActive &&
        lighting.status !== 'pending') paint.release()
  }
  const lighting = lightController(
    () => {
      relit = true
      if (last && !active && !parked) draw(last, selected)
    },
    (status) => {
      if (status === 'ready' && last && !last.scene) {
        origin.clear()
        for (const [id, m] of meshMap) origin.set(id, m.matrixWorld.clone())
      }
      notify(status)
    },
    live,
  )
  let interrupted = false,
    enhanced = true,
    relit = false,
    active = false,
    lastContent = '',
    lastQuality
  // Decode the opening scene only once and overlap the lighting workers with
  // thumbnail creation and GPU pipeline compilation on first load.
  const seed = []
  if (initialDoc) {
    const targets = initialDoc.chunks.map((_, slot) => {
      const mesh = portraitMesh(initialDoc, slot)
      seed.push(mesh)
      return { source: prepare(mesh, initialDoc, slot) }
    })
    await lighting.preload({ scene: initialDoc.num }, targets)
  }
  const paint = optics(renderer, selector.texture)
  const bottle = [new T.Plane(new T.Vector3(0, 1, 0), 0.08)]
  const neckClip = [new T.Plane(new T.Vector3(0, 1, 0), 1.5)]
  const paper = [new T.Plane(new T.Vector3(0, 1, 0), -2)]
  renderer.localClippingEnabled = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, {
    left: -42,
    right: 42,
    top: 42,
    bottom: -42,
    near: 1,
    far: 190,
  })
  key.shadow.bias = -0.00015
  key.shadow.normalBias = 0.045
  key.shadow.intensity = 0.7
  const pad = document.createElement('canvas')
  pad.width = pad.height = 256
  const ctx = pad.getContext('2d'),
    grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [at, c] of [
    [0, 0.8],
    [0.25, 0.43],
    [0.56, 0.16],
    [1, 0],
  ])
    grad.addColorStop(at, 'rgba(74,54,33,' + c + ')')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(53, 34),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(pad),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(3, -17.03, 0)
  const contact = shadow.clone()
  contact.position.set(0, -17.02, 1.2)
  contact.scale.set(0.36, 0.51, 1)
  const floor = new T.Group()
  floor.add(shadow, contact)
  scene.add(floor)
  let settled = [],
    lastGeometry = '',
    visibleCandidates = []
  renderer.shadowMap.autoUpdate = false
  const origin = new Map()
  let shown = null,
    needsPick = false
  canvas.dataset.backend = backend
  const gpu = document.getElementById('renderer')
  if (gpu) {
    gpu.textContent = software
      ? '软件渲染'
      : backend.match(/Quadro [\w-]+|(?:RTX|GTX) [\w-]+/i)?.[0] ||
        (hardware ? 'GPU 加速' : 'WebGL 2')
    gpu.title = backend
  }
  const preview = motion(renderer, software)
  const budget = motionBudget()
  const motionPixels = software ? 520000 : 1024000
  let warmed = false,
    cacheOnRest = false
  // Retain a single program owner for each blank-work variant. Three drops
  // a program when its last material is disposed (e.g. switching paper).
  const variants = []
  function warmFree(c, d) {
    const p = initial(true)
    const stem = portraitMesh(layout(1), 4)
    stem.material.clippingPlanes = neckClip
    stem.material.clipShadows = true
    prepare(stem, null, 4, branch(1, 12))
    const samples = [
      stem,
      fittedWrap(p, null),
      fittedWrap({ ...p, wrapShape: 'roll' }, null),
    ]
    for (const obj of samples) {
      obj.traverse((m) => {
        if (!m.isMesh) return
        if (m !== stem) prepare(m, null, undefined, null, 3)
        live.attach(m)
        variants.push(m.material)
      })
      scene.add(obj)
    }
    try {
      renderer.shadowMap.needsUpdate = true
      paint(scene, cam, c, 1, d, true, true, null)
    } finally {
      scene.remove(...samples)
      for (const obj of samples) obj.traverse((m) => m.geometry?.dispose())
      renderer.shadowMap.needsUpdate = true
    }
  }

  // Drawing, precise drops and collision checks share one mesh per stem.
  const placement = createPlacement(meshFor)
  const springs = createHydrangeas()
  let elastic = false,
    springActive = false,
    springTime = 0,
    springVersion = 0
  let pressureTimer, heldPose
  function prepareRelease(p, id) {
    // The final pose is known at pointerup. Overlap shadow tracing with the
    // damping tail, without ever applying a speculative pose to the scene.
    if (!settled.length || stamp === 'preview' || p.drape) return
    const branch = p.stems.find((b) => b.id === id)
    const mesh = meshMap.get(id)
    if (!branch || branch.cut || !mesh) return
    const index = settled.findIndex((t) => t.mesh === mesh)
    if (index < 0) return
    const pose = new T.Object3D()
    pose.geometry = mesh.geometry
    arrangeStem(branch, pose, p)
    pose.updateMatrixWorld(true)
    const predicted = settled.slice()
    predicted[index] = { ...settled[index], matrix: pose.matrix.toArray() }
    lighting.stage(
      p,
      predicted,
      elastic ? () => springs.forecast(mesh, pose) : undefined,
    )
  }

  function warmContact(b, m) {
    const input = placement.prepare(b, m)
    if (hydrangea(b.type)) springs.prepare(b, m, input.field)
    return input
  }
  function previewBloom(b, p) {
    const m = meshMap.get(b.id)
    if (!m || !previewPetals(m, b, p)) return meshFor(b, p, true)
    m.userData.hash = 'preview'
    m.userData.previewKey = meshKey(b, p)
    return m
  }

  // Keep the immutable previous light target separate, even when subsequent
  // gestures reuse the buffers. Workers cache the cluster under this key.
  function updateSource(m) {
    if (!m.isMesh) return
    const g = m.geometry
    const source = g.userData.neutral
    if (!source) return
    g.userData.neutral = {
      ...source,
      key: g.uuid + '/' + g.attributes.position.version,
      position: g.attributes.position.array,
      normal: g.attributes.normal.array,
    }
  }

  function finishBloom(b, p) {
    const m = meshMap.get(b.id)
    // Only stable-topology, non-elastic flowers without a baked reference.
    // Other heads must rebuild their rest mesh before pressure is applied.
    if (m?.userData.hash !== 'preview' || ![0, 1, 2, 54, 55].includes(b.type))
      return
    const hash = meshKey(b, p)
    if (hash !== m.userData.previewKey && !previewPetals(m, b, p)) return
    m.userData.hash = hash
    delete m.userData.previewKey
    updateSource(m)
    placement.invalidate(m)
    springs.invalidate(m)
    preview.prime(m, true)
  }
  function meshKey(b, p) {
    return [
      p.scene,
      cut(b.type) || specimen(b.type) ? 0 : b.cut,
      b.type,
      b.seat,
      b.bloom,
      b.petals?.color,
      b.petals?.scale,
      ...b.removed,
    ].join('/')
  }
  function peekStem(b, p) {
    const m = meshMap.get(b.id)
    return m?.userData.hash === meshKey(b, p) ? m : null
  }
  function meshFor(b, p, transient = false) {
    let m = meshMap.get(b.id)
    const hash = meshKey(b, p)
    if (m?.userData.hash !== hash) {
      if (m) dispose(m)
      origin.delete(b.id)
      const mounted = !!p.scene && b.seat === undefined
      const pristine = !b.removed.length && (b.bloom ?? 1) === 1
      m =
        (mounted && pristine && seed[cut(b.type)?.slot]) ||
        sprig(b, false, mounted)
      preview.prime(m)
      m.userData = { id: b.id, hash }
      meshMap.set(b.id, m)
      scene.add(m)
      const warm = () => {
        if (meshMap.get(b.id) === m) warmContact(b, m)
      }
      if (transient) return m
      if (window.requestIdleCallback)
        window.requestIdleCallback(warm, { timeout: 1300 })
      else setTimeout(warm, 0)
    }
    return m
  }

  function draw(
    p,
    id,
    square = 0,
    quality = enhanced,
    fast = false,
    autoPaper = false,
    isolate = false,
  ) {
    if (interrupted) return
    if (resting !== undefined) {
      clearTimeout(resting)
      resting = undefined
    }
    active = fast
    enhanced = quality
    const doc = layout(p.scene)
    const shaping = fast === 'bloom' || fast === 'spread'
    const continuous = !doc && hardware
    const moving = continuous && fast === 'branch' && id != null
    const original = doc && p.hand && p.originalWrap
    const aspect = doc ? 0.75 : 1
    // Measure the actual open corolla once before shaping the sleeve. Keep
    // this width local to the preview, so moving the slider back restores
    // both the original flower and the original paper within the gesture.
    let opening
    if (
      fast === 'bloom' &&
      autoPaper &&
      p.hand &&
      !original &&
      p.layers.length
    ) {
      const branch = p.stems.find((b) => b.id === id)
      if (branch) {
        opening = previewBloom(branch, p)
        const fit = beginPaper(p, () => opening, branch)(branch)
        if (fit.spread > p.spread) p = { ...p, spread: fit.spread }
      }
    }
    if (!square) {
      last = p
      selected = id
    }
    const { camera: c } = p
    let w = square * aspect || canvas.clientWidth,
      h = square || canvas.clientHeight
    if (!h || !w) return
    let content = JSON.stringify([
      p.scene,
      p.hand,
      p.originalWrap,
      p.wrapShape,
      p.vessel,
      p.spread,
      !!p.drape,
      p.silk,
      p.hand && !p.originalWrap ? [p.layers, p.ribbon, p.silk] : null,
      p.stems,
    ])
    const hold =
      !hardware &&
      !fast &&
      !square &&
      shown === content + '/' + springVersion &&
      lighting.status === 'pending'
    const ratio = budget((!!fast || hold) && !square, performance.now())
    const base =
      (fast && !continuous) || hold
        ? Math.min(1.35, devicePixelRatio, Math.sqrt(motionPixels / (w * h)))
        : Math.min(1.65, devicePixelRatio)
    const d = square ? 1 : Math.max(Math.min(1, base), base * ratio)
    if (
      canvas.width !== Math.floor(w * d) ||
      canvas.height !== Math.floor(h * d)
    )
      renderer.setSize(w * d, h * d, false)
    const framing = canvas.classList.contains('shooting')
    // Both export buttons must meter the same complete photograph.
    const metering = framing || c.focusMode === 'group'
    const center = 8.6 + c.lift
    const fit = Math.min(1, w / h / aspect)
    const framedGate = Math.min(
      fit,
      Math.max(0.48, (h - (window.innerWidth <= 900 ? 116 : 158)) / h),
    )

    let gate
    if (doc) {
      gate = square
        ? 1
        : metering
          ? framedGate
          : Math.min(fit, Math.max(0.48, (h - (h < 550 ? 108 : 158)) / h))
      align(cam, doc, c, w / h, gate)
    } else {
      const a = c.yaw * rad,
        t = c.pitch * rad,
        dist = 138 / c.zoom,
        factor = square
          ? 1
          : metering
            ? framedGate
            : Math.min(h < 550 ? 0.79 : h < 750 ? 0.93 : 1, (w / h) * 1.18)
      cam.aspect = w / h
      cam.fov = (2 * Math.atan(12 / c.lens / factor)) / rad
      cam.position.set(
        dist * Math.sin(a) * Math.cos(t),
        center + dist * Math.sin(t),
        dist * Math.cos(a) * Math.cos(t),
      )
      cam.lookAt(0, center, 0)
      cam.updateProjectionMatrix()
      gate = factor
    }
    if (!square) {
      const crop = h * gate
      canvas.parentNode.style.setProperty('--crop', crop + 'px')
      canvas.parentNode.style.setProperty('--crop-width', crop * aspect + 'px')
    }
    key.color.set({ 3200: 0xffbf83, 5500: 0xfffdfa, 6500: 0xc5e0ff }[c.light])
    key.intensity = quality && !doc ? 3.05 : 3.2
    fill.intensity = quality && !doc ? 1.55 : 1.77
    rim.intensity = quality && !doc ? 1.26 : 1.53

    // The room supplies its own shelf contact. A studio floor would carry
    // a cropped shadow into the transparent edge of the saved cover.
    floor.visible = !p.hand && !isolate
    floor.position.y = p.vessel === 'small' ? 5 : 0
    const cutId =
      p.hand && !original
        ? JSON.stringify([
            p.scene,
            p.vessel,
            p.wrapShape,
            p.layers,
            p.ribbon,
            p.silk,
          ])
        : null
    const tag = original
      ? 'original' + doc.num
      : p.hand
        ? p.drape
          ? content
          : cutId + '/' + p.spread
        : p.vessel + p.silk
    if (stamp !== tag) {
      if (holder && cutId && cutId === cutKey) {
        // The topology, dimensions and material of all sheets still match.
        // Keep the ribbon and lighting attributes resident across the gesture.
        if (shaping || fast === 'branch') {
          if (holder.userData.previewSpread !== p.spread) {
            shapeWrap(holder, p)
            holder.userData.previewSpread = p.spread
            preview.reset()
          }
          stamp = 'preview'
        } else {
          if (
            p.drape ||
            holder.userData.draped ||
            holder.userData.previewSpread !== p.spread
          )
            refitWrap(holder, p, meshFor)
          holder.traverse(updateSource)
          stamp = tag
        }
      } else {
        if (holder) dispose(holder)
        holder = original
          ? seed[0] || portraitMesh(doc, 0)
          : holderFor(p, meshFor)
        if (original) holder.renderOrder = -1
        scene.add(holder)
        stamp = tag
        cutKey = cutId
        // An imported bouquet can be fully rendered before its first grip.
        // Warm only the selected pattern once, outside the input handler.
        if (
          cutId &&
          p.layers.length &&
          p.stems.length &&
          window.requestIdleCallback
        ) {
          const group = holder
          window.requestIdleCallback(() => {
            if (group !== holder || interrupted || parked || !last || active) return
            const branch = last.stems[0]
            const mesh = branch && peekStem(branch, last)
            if (mesh) beginPaper(last, () => mesh, branch)(branch)
          })
        }
      }
    }
    const kept = new Set(p.stems.map((b) => b.id))
    for (const [i, m] of meshMap)
      if (!kept.has(i)) {
        dispose(m)
        meshMap.delete(i)
      }
    // Fast autofocus reprojects the most recent settled samples. Photos
    // use the already evaluated lens. Neither consumes a new flower list.
    const collectHeads = !square && !fast
    const heads = [],
      focusHeads = []
    const targets = []
    const moved = content + '/' + springVersion !== lastContent
    const dragging = fast === 'branch' && id != null && meshMap.has(id)
    const previewing =
      !continuous &&
      !shaping &&
      fast &&
      (dragging || !moved) &&
      !(framing && c.focus && fast === 'camera')
    const collectLight = !square && !previewing && !moving && !shaping
    const edited =
      doc &&
      (!original ||
        p.stems.length !== doc.stems.length ||
        p.stems.some(
          (b, i) =>
            b.type !== doc.stems[i]?.type ||
            b.tilt ||
            b.spin ||
            b.cut ||
            b.depth !== 10 ||
            b.seat !== undefined ||
            (b.bloom ?? 1) !== 1 ||
            b.removed.length ||
            b.x ||
            b.z,
        ))
    if (original) {
      const source = prepare(holder, doc, 0)
      relight(holder, quality, 1, c.light)
      if (collectLight) targets.push(target(holder, source))
    } else
      holder.traverse((m) => {
        if (!m.isMesh) return
        const part = p.hand
          ? m.userData.ribbon || m.material.roughness <= 0.4
            ? 4
            : 3
          : 5
        const source = prepare(m, doc, undefined, null, part)
        if (continuous) live.attach(m)
        standardLight(m, quality, c.light)
        if (collectLight) targets.push(target(m, source))
      })

    for (const [order, b] of p.stems.entries()) {
      const m =
        fast === 'bloom' && id === b.id
          ? (opening ?? previewBloom(b, p))
          : meshFor(b, p)
      m.renderOrder = order + 2
      const authored = cut(b.type)
      const mounted = authored && doc && b.seat === undefined
      m.material.clippingPlanes =
        mounted && original
          ? null
          : !doc && (!p.hand || p.layers.length)
            ? neckClip
            : p.hand
              ? p.layers.length
                ? paper
                : null
              : bottle
      m.userData.pivot = arrangeStem(b, m, p)
      if (m.material.userData.soft)
        m.material.userData.soft.value = Number(quality)
      if (!mounted && doc && p.hand) {
        // The imported paper collar sits above the base of the original stems.
        const neck = collar(doc.num)
        m.material.clippingPlanes = [
          new T.Plane(new T.Vector3(0, 1, 0), -neck + 1),
        ]
      }
      if (b.type === ivy.type && m.material.clippingPlanes) {
        m.material.clippingPlanes = [clipIvyRoot(b, m, new T.Plane())]
      }
      if (b.cut && authored && !mounted)
        m.material.clippingPlanes = [
          ...(m.material.clippingPlanes || []),
          trimPlane(b, m),
        ]
      if (b.cut && specimen(b.type)) {
        const axis = new T.Vector3(0, 1, 0).applyQuaternion(m.quaternion)
        const bottom = new T.Plane(axis, -axis.dot(m.position) - b.cut)
        m.material.clippingPlanes = [
          ...(m.material.clippingPlanes || []),
          bottom,
        ]
        m.material.clipShadows = true
      }
      m.material.clipShadows = !!m.material.clippingPlanes
      const source = prepare(m, mounted ? doc : null, authored?.slot, b)
      if (continuous) live.attach(m)
      if (collectLight) targets.push(target(m, source))
      if (moving && id === b.id) {
        m.updateWorldMatrix(true, false)
        live.move(m, preview.prime(m), origin.get(id))
      }
      if (authored)
        relight(m, quality, previewing && b.id === id ? 0.9 : 1, c.light)
      else standardLight(m, quality, c.light)
      // target() already updated the transform. Avoid traversing ancestors
      // again for every floret in the same inflorescence.
      if (!collectLight) m.updateWorldMatrix(true, false)
      if (!collectHeads) continue
      if (authored) {
        for (const pos of authored.heads)
          heads.push([
            b.id,
            new T.Vector3(...pos).applyMatrix4(m.matrixWorld),
            2.6 * m.scale.x,
          ])
        continue
      }
      if (specimen(b.type)) {
        for (const pos of specimen(b.type).heads)
          heads.push([
            b.id,
            new T.Vector3(...pos).applyMatrix4(m.matrixWorld),
            flowers[b.type][3],
          ])
        continue
      }
      if (b.type >= 53) {
        const data = m.geometry.userData
        for (const [i, pos] of data.focusHeads.entries()) {
          const item = [
            b.id,
            pos.clone().applyMatrix4(m.matrixWorld),
            (data.focusRadii?.[i] || flowers[b.type][3]) * m.scale.x,
          ]
          focusHeads.push(item)
        }
        continue
      }
      const h = flowers[b.type][2] - b.cut
      const head = new T.Vector3(0, h, 0).applyMatrix4(m.matrixWorld)
      for (const pos of m.geometry.userData.focusHeads)
        focusHeads.push([b.id, pos.clone().applyMatrix4(m.matrixWorld), flowers[b.type][3]])
      if (b.type !== 5 && b.type < 53)
        heads.push([b.id, head, flowers[b.type][3]])
    }
    seed.length = 0
    // Pose all stems before solving contacts. All passes consume the same
    // buffers, including the ID/depth pick pass and full-resolution export.
    if (!square && !shaping) {
      const now = performance.now()
      if (elastic && p.stems.some((b) => hydrangea(b.type))) {
        for (const b of p.stems) {
          const m = meshMap.get(b.id)
          m.updateMatrixWorld(true)
          springs.prepare(b, m, warmContact(b, m).field)
        }
      }
      const spring = springs.update(
        p,
        meshMap,
        elastic,
        springTime ? Math.min(64, now - springTime) : Infinity,
        content,
        dragging && previewing && hardware && quality,
      )
      springTime = now
      springVersion = spring.version
      springActive = spring.active
      const mm = spring.mm.toFixed(2),
        state = springActive ? '1' : '0'
      if (canvas.dataset.elasticMm !== mm) canvas.dataset.elasticMm = mm
      if (canvas.dataset.elasticActive !== state)
        canvas.dataset.elasticActive = state
      if (spring.changed) {
        if (
          !(hardware && quality && dragging && previewing) &&
          spring.changedMeshes.some((m) => m !== meshMap.get(id))
        )
          preview.reset()
        renderer.shadowMap.needsUpdate = true
        lastGeometry = ''
      }
    }
    const exposure = content + '/' + Number(elastic)
    // When the pressure guard stops a branch the finger can keep moving.
    // Use that quiet interval once, and keep the result hidden until release.
    // Do not restart on each animation tick of the same resting shape.
    const holding =
      elastic &&
      dragging &&
      settled.some((t) => t.mesh.userData.restingPressure)
        ? exposure
        : null
    if (holding !== heldPose) {
      heldPose = holding
      clearTimeout(pressureTimer)
      if (holding && !document.hidden && !navigator.connection?.saveData)
        pressureTimer = setTimeout(() => {
          // Free arrangements finish their live pass synchronously, so
          // 'active' is false even when the finger is still holding a stem.
          if (!interrupted && !document.hidden && holding === heldPose)
            prepareRelease(p, id)
        }, 100)
    }
    content += '/' + springVersion
    if (previewing) {
      shown = dragging ? content : null
      if (dragging) lighting.update(content, p, [], false, true)
      preview.render(
        scene,
        cam,
        c,
        dragging ? meshMap.get(id) : null,
        doc,
        quality,
        origin.get(id),
        false,
        dragging && hardware && quality && elastic,
      )
      lastGeometry = ''
      return false
    }
    shown = null
    active = false
    if (!square) {
      if (doc) live?.present(1)
      if (!moving && !shaping) settled = targets
      lighting.update(exposure, p, targets, !!doc && !edited, moving || shaping)
      if (!continuous) {
        origin.clear()
        for (const [id, m] of meshMap) origin.set(id, m.matrixWorld.clone())
      } else {
        for (const [id, m] of meshMap) {
          if (!origin.has(id)) origin.set(id, m.matrixWorld.clone())
        }
        for (const id of origin.keys()) if (!meshMap.has(id)) origin.delete(id)
      }
      if (moved || quality !== lastQuality)
        renderer.shadowMap.needsUpdate = true
      lastContent = content
      lastQuality = quality
      // Software keeps the composited drag visible until lighting finishes.
      // On discrete GPUs restore full optics and the pick mask immediately.
      if (hold && lighting.status === 'pending') {
        needsPick = true
        return false
      }
    }
    preview.reset()
    const geometry = JSON.stringify([
      content,
      c.lift,
      gate,
      quality,
      p.scene,
      c.pitch,
      c.yaw,
      c.zoom,
      c.lens,
      canvas.width,
      canvas.height,
    ])
    const changed = square || geometry !== lastGeometry
    if (!square && changed) {
      selector.draw(
        scene,
        cam,
        meshMap,
        floor,
        hardware && !fast && !springActive,
      )
      cacheOnRest = (fast || springActive) && hardware
      needsPick = false
      lastGeometry = geometry
    }
    if (!square && !fast && !springActive && cacheOnRest) {
      selector.cache()
      cacheOnRest = false
    }
    // A photograph uses the exact focus/aperture already evaluated at rest.
    // Its different drawing-buffer size must not select another surface.
    cam.updateMatrixWorld()
    if (collectHeads)
      visibleCandidates = heads
        .filter(([id]) => !meshMap.get(id).geometry.userData.focusHeads)
        .concat(focusHeads)
    const opticsCamera = square
      ? af.info?.camera || c
      : af.update(p, visibleCandidates, gate, doc, geometry, fast, framing)
    const slot = square ? 0 : selector.slot(id)
    renderer.setClearColor(0, 0)
    // Prime selection and movement with initialized shadow maps. The last
    // post-processing pass presents the actual selection in the same task.
    let shaded = false
    if (continuous && !variants.length && !square && !p.stems.length)
      warmFree(c, d)
    if (hardware && !warmed && !square && doc && original && quality) {
      const stem = meshMap.values().next().value
      if (stem?.material.userData.tuning) {
        warmed = true
        paint(scene, cam, c, 1, d, true, quality, doc)
        shaded = true
        preview.render(
          scene,
          cam,
          c,
          stem,
          doc,
          quality,
          stem.matrixWorld,
          false,
          elastic,
        )
        preview.reset()
      }
    }
    paint(
      scene,
      cam,
      opticsCamera,
      slot,
      d,
      !shaded && (changed || relit),
      quality,
      doc,
      isolate,
    )
    if (shaping) lastContent = lastGeometry = ''
    if (!square && framing) showFocus?.(af.info)
    if (touchScreen && !square && !fast && !springActive && !parked)
      resting = setTimeout(rest, 12000)
    relit = false
  }
  // A separate meter samples the complete, uncropped sensor at photo
  // resolution, even when the working viewport has no active focus overlay.
  function photoCamera() {
    const doc = layout(last.scene),
      shot = cam.clone()
    if (doc) align(shot, doc, last.camera, 0.75)
    else {
      shot.aspect = 1
      shot.fov = (2 * Math.atan(12 / last.camera.lens)) / rad
      shot.updateProjectionMatrix()
    }
    return shot
  }
  function capture(width, height, run) {
    if (interrupted) throw Error('正在恢复画布')
    try {
      preview.release()
      renderer.setSize(width, height, false)
      return run()
    } finally {
      relit = true
      draw(last, selected)
    }
  }
  function snapshot(size = formats(last)[1], isolate = false) {
    if (interrupted) throw Error('正在恢复画布')
    try {
      preview.release()
      draw(last, selected, size, enhanced, false, false, isolate)
      // A cover keeps the subject's optical alpha from this same draw.
      // Canvas falls back to transparent PNG when WebP is unavailable.
      if (isolate) return canvas.toDataURL('image/webp', 0.9)
      return canvas.toDataURL('image/png')
    } finally {
      // The export resized the colour target but never wrote the hit map.
      relit = true
      draw(last, selected)
    }
  }
  // Bind the existing PNG to its own dialog image only. A new preview, an
  // edit, or a change in effective group focus must never reuse old pixels.
  const proofs = new WeakMap()
  const proofKey = () =>
    JSON.stringify([last, enhanced, elastic, springVersion, af.info.camera])
  function previewPhoto(image) {
    const key = proofKey()
    const url = snapshot()
    proofs.set(image, { key, url })
    image.src = url
  }
  function validPreview(image) {
    const proof = proofs.get(image)
    if (!proof || !image.complete || image.src !== proof.url) return false
    const [w, h] = formats(last)
    return (
      image.naturalWidth === w &&
      image.naturalHeight === h &&
      proof.key === proofKey()
    )
  }
  // toBlob snapshots synchronously. Encoding can then overlap the following
  // pass without keeping the working canvas resized while waiting for I/O.
  function encode(type, quality) {
    if (!canvas.toBlob) return canvas.toDataURL(type, quality)
    return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
  }
  function macroPlate(shot, point, zoom) {
    const detail = macroCamera(shot, point, zoom)
    const settings = { ...af.info.camera, focus: point.depth, nativeDOF: false }
    renderer.setClearColor(0, 0)
    paint(scene, detail, settings, 0, 1, true, enhanced, layout(last.scene))
    return encode('image/jpeg', 0.96)
  }
  function giftFrames(preview, zoom, pick) {
    const [w, h] = formats(last)
    return capture(w, h, () => {
      const shot = photoCamera()
      // Only the gift meter overwrites the editor's selection target.
      lastGeometry = ''
      selector.draw(scene, shot, meshMap, floor)
      const meter = autofocus(canvas, shot, meshMap, selector)
      meter.update(
        last,
        giftHeads(visibleCandidates, meshMap),
        1,
        layout(last.scene),
        'gift',
        false,
        true,
      )
      const points = giftSubjects(meter.samples, meter.info.target)
      const pt = pick(points)
      if (!pt) throw Error('画面内没有可对焦的花枝，请拉远或调整机位。')
      const doc = layout(last.scene)
      renderer.setClearColor(0, 0)
      const reuse = validPreview(preview)
      let url
      if (reuse) url = preview.src
      else {
        paint(scene, shot, af.info.camera, 0, 1, true, enhanced, doc)
        url = canvas.toDataURL('image/png')
      }
      // Both backgrounds share the full-resolution linear colour/depth pass.
      // Only the final optical composition needs to change for transparency.
      paint(scene, shot, af.info.camera, 0, 1, reuse, enhanced, doc, true)
      const subject = encode('image/png')
      renderer.setSize(1400, 1400, false)
      const macro = macroPlate(shot, pt, zoom)
      return { points, pt, url, subject, macro }
    })
  }
  function giftMacro(point, zoom = 3) {
    return capture(1400, 1400, () => macroPlate(photoCamera(), point, zoom))
  }
  // Three.js recreates its context, but our cached targets have lost their
  // contents. Force a full colour, depth, shadow and selection pass next.
  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault()
    interrupted = true
    selector.invalidate()
    preview.reset()
  })
  canvas.addEventListener('webglcontextrestored', () => {
    interrupted = false
    shown = null
    active = false
    lastGeometry = ''
    renderer.shadowMap.needsUpdate = true
  })
  // Keep the finished canvas and the editable meshes. Recreate disposable
  // working attachments when returning from another app, without a new
  // camera pose or any change to the project/undo history.
  document.addEventListener('visibilitychange', () => {
    if (interrupted || !last) return
    if (document.hidden) {
      if (active || springActive || lighting.status === 'pending') return
      lighting.retire()
      preview.release()
      selector.release()
      paint.release()
      if (key.shadow.map) {
        key.shadow.map.dispose()
        key.shadow.map = null
        renderer.shadowMap.needsUpdate = true
      }
      lastGeometry = ''
      parked = true
    } else if (parked) {
      parked = false
      draw(last, selected)
    }
  })

  // On demand only. Count unique buffers backing the active scene's
  // geometry attributes. This excludes materials, textures, worker heaps
  // and platform overhead and is not a measure of total GPU memory.
  function diagnostics() {
    const buffers = new Set()
    scene.traverse((obj) => {
      if (!obj.isMesh) return
      const g = obj.geometry
      if (g.index) buffers.add(g.index.array.buffer)
      for (const a of Object.values(g.attributes)) buffers.add(a.array.buffer)
    })
    let geometryBytes = 0
    for (const b of buffers) geometryBytes += b.byteLength
    return {
      path: software ? 'software' : hardware ? 'live' : 'webgl',
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs.length,
      workers: lighting.workerCount,
      geometryBytes,
      pickBytes: selector.bytes,
      motionPixels: preview.pixels,
    }
  }
  const observer = new ResizeObserver(() => last && !parked && draw(last, selected))
  observer.observe(canvas)
  return {
    draw,
    peekStem,
    diagnostics,
    leaveProject() {
      clearTimeout(pressureTimer)
      heldPose = null
      preview.release()
      if (last?.scene || last?.stems.length >= 7) lighting.retire(true)
    },
    finishBloom,
    get interrupted() {
      return interrupted
    },
    setElastic(enabled) {
      elastic = enabled
    },
    get springActive() {
      return springActive
    },
    focus: af,
    previewPhoto,
    validPreview,
    giftFrames,
    giftMacro,
    inspectLeaves(p, b) {
      return inspectLeaves(p, b, meshMap, placement.prepare)
    },
    visibleDepth(p, b, clearance) {
      return visibleDepth(p, b, meshFor(b, p).geometry, clearance)
    },
    paperFit(p) {
      return fitPaper(p, meshFor)
    },
    beginPaper(p, b) {
      return beginPaper(p, meshFor, b)
    },
    beginBloom(p, b) {
      return beginBloom(p, b, meshFor)
    },
    beginPlacement(p, b, kind) {
      // A short physical nudge can look large at 200% zoom. Also cap
      // assistance at about 14 CSS pixels during a drag, 8 for a drop.
      const depth = meshMap.get(b.id)?.geometry.boundingSphere?.center.clone()
      const distance = depth
        ? -depth
            .applyMatrix4(meshMap.get(b.id).matrixWorld)
            .applyMatrix4(cam.matrixWorldInverse).z
        : 100
      const limit =
        ((kind === 'move' || kind === 'tilt' || kind === 'incline' ? 28 : 16) *
          Math.max(1, distance)) /
        (canvas.clientHeight * cam.projectionMatrix.elements[5])
      return placement.begin(p, b, kind, limit, elastic)
    },
    placement(b, p, e) {
      const rect = canvas.getBoundingClientRect()
      const m = meshFor(b, p)
      b.tilt = 0
      const pivot = arrangeStem(b, m, p)
      const hit = m.localToWorld(preview.prime(m).center.clone())
      const loc = hit.clone().project(cam)
      const aim = stemGesture({
        camera: cam,
        rect,
        branch: b,
        hit,
        pivot,
        scene: p.scene,
        mode: p.camera.pitch > 47 ? 'tilt' : 'move',
      })
      return aim(
        e.clientX - rect.left - ((loc.x + 1) * rect.width) / 2,
        e.clientY - rect.top - ((1 - loc.y) * rect.height) / 2,
      )
    },
    grip(e, b, mode) {
      const rect = canvas.getBoundingClientRect()
      const hit = worldHit(
        cam,
        rect,
        e.clientX,
        e.clientY,
        selector.pick(e, true),
      )
      return stemGesture({
        camera: cam,
        rect,
        branch: b,
        hit,
        pivot: meshMap.get(b.id).userData.pivot,
        scene: last.scene,
        hand: last.hand,
        anchorRadius: mouth(last),
        mode,
      })
    },
    prepareRelease,
    beginDrag(id) {
      if (
        !hardware ||
        active ||
        lighting.status !== 'ready' ||
        !last?.scene ||
        canvas.width * canvas.height > motionPixels
      )
        return
      const mesh = meshMap.get(id)
      if (mesh)
        preview.render(
          scene,
          cam,
          last.camera,
          mesh,
          layout(last.scene),
          enhanced,
          origin.get(id),
          true,
          elastic && enhanced,
        )
    },
    pick: (e, focus) => {
      if (needsPick) {
        selector.draw(scene, cam, meshMap, floor, hardware)
        needsPick = false
      }
      return selector.pick(e, focus)
    },
    async settle() {
      do {
        await lighting.settle()
        if (springActive) await new Promise(requestAnimationFrame)
        if (interrupted) throw Error('正在恢复画布')
      } while (springActive || lighting.status === 'pending')
    },
    get lighting() {
      return springActive && lighting.status === 'ready'
        ? 'pending'
        : lighting.status
    },
    get computeTime() {
      return lighting.milliseconds
    },
    snapshot,
  }
}
