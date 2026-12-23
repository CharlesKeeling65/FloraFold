import * as T from 'three'
import { optics } from './optics.js'
import { sprig, vase, wrapper, pose } from './garden.js'
import { flowers, branch, clamp } from './state.js'
const rad = Math.PI / 180
export function studio(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
    alpha: true,
  })
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 0.5, 500)
  const key = new T.DirectionalLight(0xfff6eb, 2.15)
  key.position.set(-40, 72, 45)
  const fill = new T.HemisphereLight(0xfffaff, 0xffe8d5, 1.85)
  const rim = new T.DirectionalLight(0xffeddd, 1.45)
  rim.position.set(50, 40, -33)
  scene.add(key, fill, rim)
  const meshMap = new Map(),
    picker = new T.Raycaster()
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
  const paint = optics(renderer)
  const bottle = [new T.Plane(new T.Vector3(0, 1, 0), 0.7)]
  const paper = [new T.Plane(new T.Vector3(0, 1, 0), -2)]
  renderer.localClippingEnabled = true
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    left: -42,
    right: 42,
    top: 42,
    bottom: -42,
    near: 1,
    far: 190,
  })
  key.shadow.bias = -0.00055
  key.shadow.normalBias = 0.09
  key.shadow.intensity = 0.4
  const pad = document.createElement('canvas')
  pad.width = pad.height = 256
  const ctx = pad.getContext('2d'),
    grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  for (const [at, c] of [
    [0, 0.55],
    [0.25, 0.33],
    [0.56, 0.11],
    [1, 0],
  ])
    grad.addColorStop(at, 'rgba(74,54,33,' + c + ')')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 256, 256)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(46, 24),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(pad),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.set(5, -17.14, 0)
  scene.add(shadow)
  function draw(p, id, square = 0) {
    last = p
    selected = id
    const { camera: c } = p
    let w = square || canvas.clientWidth,
      h = square || canvas.clientHeight
    if (!h || !w) return
    const d = square ? 1 : Math.min(1.65, devicePixelRatio)
    if (
      canvas.width !== Math.floor(w * d) ||
      canvas.height !== Math.floor(h * d)
    )
      renderer.setSize(w * d, h * d, false)
    const a = c.yaw * rad,
      t = c.pitch * rad,
      dist = 157 / c.zoom,
      factor = Math.min(h < 550 ? 0.79 : 1, (w / h) * 1.18)
    cam.aspect = w / h
    cam.fov = (2 * Math.atan(12 / c.lens / factor)) / rad
    cam.position.set(
      dist * Math.sin(a) * Math.cos(t),
      8.65 + dist * Math.sin(t),
      dist * Math.cos(a) * Math.cos(t),
    )
    cam.lookAt(0, 8.65, 0)
    cam.updateProjectionMatrix()
    key.color.set({ 3200: 0xffbf83, 5500: 0xfff6ec, 6500: 0xc5e0ff }[c.light])
    key.intensity = 2.15 * 2 ** c.ev
    fill.intensity = 1.85 * 2 ** c.ev
    rim.intensity = 1.45 * 2 ** c.ev
    renderer.setClearColor(c.bg, 1)
    shadow.visible = !p.hand
    const tag = p.hand ? JSON.stringify([p.layers, p.ribbon, p.silk]) : 'vase'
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
      }
    const heads = []
    for (const b of p.stems) {
      let m = meshMap.get(b.id)
      const hash = [b.cut, b.type, ...b.removed].join('/')
      if (m?.userData.hash !== hash) {
        if (m) dispose(m)
        m = sprig(b)
        m.userData = { id: b.id, hash }
        meshMap.set(b.id, m)
        scene.add(m)
      }
      m.material.clippingPlanes = p.hand
        ? p.layers.length
          ? paper
          : null
        : bottle
      pose(b, m, p.hand)
      const head = m.localToWorld(
        new T.Vector3(0, flowers[b.type][2] - b.cut, 0),
      )
      if (b.type !== 5) heads.push([b.id, head, flowers[b.type][3]])
    }
    paint(scene, cam, c)
    return heads.some(([i, v, r]) =>
      heads.some(([j, u, s]) => i < j && v.distanceTo(u) < 0.56 * (r + s)),
    )
  }
  function pick(e, focus = false) {
    const r = canvas.getBoundingClientRect()
    picker.setFromCamera(
      {
        x: ((e.clientX - r.x) / r.width) * 2 - 1,
        y: 1 - ((2 * (e.clientY - r.y)) / r.height) * 2,
      },
      cam,
    )
    const hit = picker
      .intersectObjects([...meshMap.values()], false)
      .find(
        (h) =>
          h.point.y >=
          (last.hand ? (last.layers.length ? 2 : -Infinity) : -0.7),
      )
    if (!hit) return
    return focus
      ? -hit.point.applyMatrix4(cam.matrixWorldInverse).z
      : hit.object.userData.id
  }
  const observer = new ResizeObserver(() => last && draw(last, selected))
  observer.observe(canvas)
  return {
    draw,
    pick,
    thumbs,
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
