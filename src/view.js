import { lightController, prepare, target, standardLight } from './lighting.js'
import { rig } from './rig.js'
import { motion } from './motion.js'
import { liveLight } from './live.js'
import { stemGesture, worldHit } from './gesture.js'
import { selection } from './selection.js'
import * as T from 'three'
import { optics } from './optics.js'
import { sprig, vase, pose, wrapper } from './garden.js'
import { flowers, branch } from './state.js'
const rad = Math.PI / 180
export async function studio(canvas, notify) {
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: 'high-performance',
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: true,
  })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 0.5, 500)
  const key = new T.DirectionalLight(0xfffdfa, 3.2)
  key.position.set(...rig.lights[0].position)
  const fill = new T.HemisphereLight(0xf5faff, 0xdce8ff, 1.77)
  const rim = new T.DirectionalLight(0xfff7ed, 1.53)
  rim.position.set(...rig.lights[1].position)
  scene.add(key, fill, rim)
  const meshMap = new Map(),
    selector = selection(renderer, canvas)
  let holder,
    last,
    selected,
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
  const lighting = lightController(
    () => {
      relit = true
      if (last && !active) draw(last, selected)
    },
    (status) => {
      if (status === 'ready' && last) {
        origin.clear()
        for (const [id, m] of meshMap) origin.set(id, m.matrixWorld.clone())
      }
      notify(status)
    },
    live,
  )
  let enhanced = true,
    relit = false,
    active = false,
    lastContent = '',
    lastQuality
  const thumbs = flowers.map((_, type) => {
    const m = sprig(branch(2, type), true)
    scene.add(m)
    const height = flowers[type][2] - [0, 0, -2, -2, 6, 7][type]
    cam.position.set(0, height + 8, 38)
    cam.lookAt(type === 5 ? 1 : 0, height, 0)
    cam.aspect = 1.24
    cam.fov = [20, 19, 18, 21, 27, 27][type]
    cam.updateProjectionMatrix()
    renderer.setSize(210, 170, false)
    renderer.render(scene, cam)
    const src = canvas.toDataURL('image/png')
    dispose(m)
    return src
  })
  const paint = optics(renderer, selector.texture)
  const neckClip = [new T.Plane(new T.Vector3(0, 1, 0), 1.5)]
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
  let lastGeometry = ''
  renderer.shadowMap.autoUpdate = false
  const origin = new Map()
  let shown = null,
    needsPick = false
  const gpu = document.getElementById('renderer')
  if (gpu) {
    gpu.textContent = software ? '软件渲染' : hardware ? 'GPU 加速' : 'WebGL 2'
    gpu.title = gpu.textContent
  }
  const preview = motion(renderer, software)
  const motionPixels = software ? 520000 : 1024000
  let cacheOnRest = false

  function draw(p, id, square = 0, quality = enhanced, fast = false) {
    active = fast
    enhanced = quality
    const moving = hardware && fast === 'branch' && id != null
    if (!square) {
      last = p
      selected = id
    }
    const { camera: c } = p
    const w = square || canvas.clientWidth,
      h = square || canvas.clientHeight
    if (!h || !w) return
    const tag = p.hand ? JSON.stringify([p.layers, p.ribbon, p.silk]) : 'vase'
    const content = JSON.stringify([tag, p.stems])
    const hold =
      !hardware &&
      !fast &&
      !square &&
      shown === content &&
      lighting.status === 'pending'
    const d = square
      ? 1
      : (fast && !hardware) || hold
        ? Math.min(1.35, devicePixelRatio, Math.sqrt(motionPixels / (w * h)))
        : Math.min(1.65, devicePixelRatio, Math.sqrt(2600000 / (w * h)))
    if (
      canvas.width !== Math.floor(w * d) ||
      canvas.height !== Math.floor(h * d)
    )
      renderer.setSize(w * d, h * d, false)
    const framing = canvas.classList.contains('shooting')
    const center = 9.6 + c.lift
    // Keep the entire square photograph between the floating controls.
    // Its field of view must match the full 1600 px export at any zoom.
    const margin = window.innerWidth <= 900 ? 58 : 78
    const frame = Math.min(w, Math.max(h * 0.5, h - margin * 2))
    const a = c.yaw * rad,
      t = c.pitch * rad,
      dist = 138 / c.zoom,
      factor = square
        ? 1
        : framing
          ? frame / h
          : Math.min(h < 550 ? 0.74 : h < 750 ? 0.82 : 0.87, (w / h) * 1.18)
    cam.aspect = w / h
    cam.fov = (2 * Math.atan(12 / c.lens / factor)) / rad
    cam.position.set(
      dist * Math.sin(a) * Math.cos(t),
      center + dist * Math.sin(t),
      dist * Math.cos(a) * Math.cos(t),
    )
    cam.lookAt(0, center, 0)
    cam.updateProjectionMatrix()
    if (!square) {
      const crop = frame + 'px'
      canvas.parentNode.style.setProperty('--crop', crop)
      canvas.parentNode.style.setProperty('--crop-width', crop)
    }
    key.color.set({ 3200: 0xffbf83, 5500: 0xfffdfa, 6500: 0xc5e0ff }[c.light])
    key.intensity = quality ? 3.05 : 3.2
    fill.intensity = quality ? 1.55 : 1.77
    rim.intensity = quality ? 1.26 : 1.53

    floor.visible = !p.hand
    if (tag !== stamp) {
      if (holder) dispose(holder)
      holder = p.hand ? wrapper(p) : vase()
      scene.add(holder)
      stamp = tag
    }
    for (const [i, m] of meshMap)
      if (!p.stems.some((b) => b.id === i)) {
        dispose(m)
        meshMap.delete(i)
        origin.delete(i)
      }
    const heads = []
    const targets = []
    const moved = content !== lastContent
    const dragging = fast === 'branch' && id != null && meshMap.has(id)
    const previewing = !hardware && fast && (dragging || !moved)
    function shade(m, part) {
      const source = prepare(m, part)
      live?.attach(m)
      standardLight(m, quality, c.light)
      if (!previewing && !square) targets.push(target(m, source))
    }
    holder.traverse((m) => {
      if (m.isMesh) shade(m, p.hand ? (m.material.roughness < 0.4 ? 4 : 3) : 5)
    })

    for (const [order, b] of p.stems.entries()) {
      let m = meshMap.get(b.id)
      const hash = [b.type, b.cut, ...b.removed].join('/')
      if (m?.userData.hash !== hash) {
        if (m) dispose(m)
        origin.delete(b.id)
        m = sprig(b)
        preview.prime(m)
        m.userData = { id: b.id, hash }
        meshMap.set(b.id, m)
        scene.add(m)
      }
      m.renderOrder = order + 2
      m.material.clippingPlanes = !p.hand || p.layers.length ? neckClip : null
      m.material.clipShadows = !!m.material.clippingPlanes
      m.userData.pivot = pose(b, m, p.hand)
      shade(m, 1)
      if (moving && id === b.id) live.move(m, preview.prime(m), origin.get(id))
      const head = m.localToWorld(
        new T.Vector3(0, flowers[b.type][2] - b.cut, 0),
      )
      if (b.type !== 5) heads.push([b.id, head, flowers[b.type][3]])
    }
    if (previewing) {
      shown = dragging ? content : null
      if (dragging) lighting.update(content, [], true)
      const held = dragging ? meshMap.get(id) : null
      const lightPose = origin.get(id)
      if (software && held) held.userData.lightPose = lightPose
      preview.render(scene, cam, c, held, quality, lightPose)
      lastGeometry = ''
      return false
    }
    shown = null
    active = false
    if (!square) {
      lighting.update(content, targets, moving)
      for (const [id, m] of meshMap)
        if (!origin.has(id)) origin.set(id, m.matrixWorld.clone())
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
      factor,
      quality,
      c.pitch,
      c.yaw,
      c.zoom,
      c.lens,
      canvas.width,
      canvas.height,
    ])
    const changed = square || geometry !== lastGeometry
    if (!square && changed) {
      selector.draw(scene, cam, meshMap, floor, hardware && !fast)
      cacheOnRest = fast && hardware
      needsPick = false
      lastGeometry = geometry
    }
    if (!square && !fast && cacheOnRest) {
      selector.cache()
      cacheOnRest = false
    }
    if (square) lastGeometry = ''
    const slot = square ? 0 : selector.slot(id)
    renderer.setClearColor(0, 0)
    paint(scene, cam, c, slot, d, changed || relit, quality)
    relit = false
    return heads.some(([i, v, r]) =>
      heads.some(([j, u, s]) => i < j && v.distanceTo(u) < 0.56 * (r + s)),
    )
  }
  const observer = new ResizeObserver(() => last && draw(last, selected))
  observer.observe(canvas)
  return {
    draw,
    placement(b, p, e) {
      const rect = canvas.getBoundingClientRect()
      const m = sprig(b)
      b.tilt = 0
      const pivot = pose(b, m, p.hand)
      const hit = m.localToWorld(preview.prime(m).center.clone())
      const loc = hit.clone().project(cam)
      const aim = stemGesture({
        camera: cam,
        rect,
        branch: b,
        hit,
        pivot,
        hand: p.hand,
        mode: p.camera.pitch > 47 ? 'tilt' : 'move',
      })
      dispose(m)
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
        hand: last.hand,
        mode,
      })
    },
    pick: (e, focus) => {
      if (needsPick) {
        selector.draw(scene, cam, meshMap, floor, hardware)
        needsPick = false
      }
      return selector.pick(e, focus)
    },
    thumbs,
    settle: () => lighting.settle(),
    get lighting() {
      return lighting.status
    },
    get computeTime() {
      return lighting.milliseconds
    },
    snapshot: (size = 1600) => {
      try {
        draw(last, selected, size)
        return canvas.toDataURL('image/png')
      } finally {
        draw(last, selected)
      }
    },
  }
}
