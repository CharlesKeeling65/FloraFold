import * as T from 'three'
import {
  strip,
  samples,
  ball,
  columns,
  dragInput,
} from './soft-demo-contact.js'

const $ = (selector) => document.querySelector(selector)
const canvas = $('#scene')
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)')
const dark = window.matchMedia('(prefers-color-scheme: dark)')

function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-48, 48, 32, -32, 1, 380)
  const light = new T.DirectionalLight(0xfff3df, 1.7)
  light.position.set(-28, 102, 48)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, {
    left: -54,
    right: 54,
    top: 52,
    bottom: -52,
    near: 1,
    far: 200,
  })
  light.shadow.normalBias = 0.06
  light.shadow.bias = -0.00025
  light.shadow.radius = 3
  const fill = new T.DirectionalLight(0xfff6e3, 0.82)
  fill.position.set(24, 19, -55)
  scene.add(light, fill, new T.HemisphereLight(0xfff8ef, 0xe3d8d5, 1.22))
  const ground = new T.Mesh(
    new T.PlaneGeometry(260, 260),
    new T.ShadowMaterial({ opacity: 0.085 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -23
  ground.receiveShadow = true
  scene.add(ground)

  const bead = new T.Mesh(
    new T.SphereGeometry(ball.radius, 80, 48),
    new T.MeshStandardMaterial({ color: 0xf3b550, roughness: 0.42 }),
  )
  bead.position.x = ball.x
  bead.castShadow = true
  scene.add(bead)
  const specimens = {}
  for (const kind of Object.keys(samples)) {
    const patch = strip(kind)
    const geometry = new T.BufferGeometry()
    geometry.setIndex(new T.BufferAttribute(patch.indices, 1))
    geometry.setAttribute(
      'position',
      new T.BufferAttribute(patch.positions, 3).setUsage(T.DynamicDrawUsage),
    )
    geometry.setAttribute(
      'color',
      new T.BufferAttribute(patch.colors.slice(), 3).setUsage(
        T.DynamicDrawUsage,
      ),
    )
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        vertexColors: true,
        roughness: kind === 'petal' ? 0.88 : 0.7,
        side: T.DoubleSide,
      }),
    )
    mesh.castShadow = true
    mesh.receiveShadow = true
    const ring = []
    const end = patch.positions.length / 3
    const point = (k) => new T.Vector3().fromArray(patch.positions, k * 3)
    for (let j = columns - 1; j < end; j += columns) ring.push(point(j))
    for (let j = end - 2; j >= end - columns; j--) ring.push(point(j))
    for (let j = end - columns * 2; j >= 0; j -= columns) ring.push(point(j))
    const outline = new T.Line(
      new T.BufferGeometry().setFromPoints(ring),
      new T.LineDashedMaterial({
        dashSize: 0.79,
        gapSize: 0.58,
        transparent: true,
        opacity: 0.76,
        depthTest: false,
        depthWrite: false,
      }),
    )
    outline.computeLineDistances()
    outline.renderOrder = 5
    scene.add(mesh, outline)
    specimens[kind] = { patch, mesh, outline }
  }

  // A short, static petiole shows where the leaf is attached.
  const stalk = new T.Mesh(
    new T.TubeGeometry(
      new T.CatmullRomCurve3([
        new T.Vector3(-52, -18, 0),
        new T.Vector3(-42, -8, 0),
        new T.Vector3(-36, -6, 0),
        new T.Vector3(-33, -5.66, 0),
      ]),
      45,
      0.55,
      14,
    ),
    new T.MeshStandardMaterial({ color: 0x768355 }),
  )
  stalk.castShadow = true
  scene.add(stalk)
  let kind = 'petal',
    profile = false,
    showOutline = true
  let target = +$('#load').value,
    input = target,
    last = 0,
    frame = 0
  let px,
    py,
    radius,
    drag = null
  const range = $('#load')
  function draw() {
    const { patch, mesh, outline } = specimens[kind]
    const { angle, top, state, tip } = patch.update(input)
    bead.position.y = top
    const g = mesh.geometry
    g.attributes.position.needsUpdate = true
    const c = g.attributes.color
    // Local occlusion beneath the bead supplements the cast shadow.
    for (let i = 0; i < patch.positions.length; i += 3) {
      const x = patch.positions[i] - ball.x,
        y = patch.positions[i + 1] - top,
        z = patch.positions[i + 2]
      const distance = Math.sqrt(x * x + y * y + z * z) - ball.radius
      const factor = 1 - 0.33 * Math.exp(-distance / 1.85)
      for (let j = i; j < i + 3; j++) c.array[j] = patch.colors[j] * factor
    }
    c.needsUpdate = true
    g.computeVertexNormals()
    g.computeBoundingSphere()
    outline.visible = showOutline
    outline.material.color.set(dark.matches ? 0xeaf5f1 : 0x415d56)
    renderer.render(scene, camera)
    const p = bead.position.clone().project(camera)
    px = ((p.x + 1) * canvas.clientWidth) / 2
    py = ((1 - p.y) * canvas.clientHeight) / 2
    $('#handle').style.left = px + 'px'
    $('#handle').style.top = py + 'px'
    if ($('#state').textContent !== state) $('#state').textContent = state
    $('#state').classList.toggle('limit', state.includes('限位'))
    $('#distance').textContent = Math.max(0, patch.rest.tip - tip).toFixed(1)
    $('#angle').textContent = angle.toFixed(1)
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
    renderer.setSize(w, h, false)
    const height = Math.max(68, (89 * h) / w)
    const width = (height * w) / h
    Object.assign(camera, {
      left: -width / 2,
      right: width / 2,
      top: height / 2,
      bottom: -height / 2,
    })
    camera.position.set(profile ? 0 : 29, profile ? 12 : 82, 163)
    camera.lookAt(0, 6, 0)
    camera.updateProjectionMatrix()
    radius = (ball.radius * h) / height
    draw()
  }
  function tick(now) {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000)
    last = now
    const rate = reduce.matches ? 1 : 1 - Math.exp(-dt / (drag ? 0.024 : 0.09))
    input += (target - input) * rate
    if (Math.abs(target - input) < 0.05) input = target
    draw()
    frame = input !== target ? requestAnimationFrame(tick) : 0
  }
  function aim(v) {
    target = T.MathUtils.clamp(v, 0, 100)
    range.value = target
    if (!frame) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  function select(next) {
    kind = next
    for (const [key, { mesh, outline }] of Object.entries(specimens)) {
      mesh.visible = key === next
      outline.visible = false
    }
    stalk.visible = kind === 'leaf'
    const spec = samples[kind]
    $('#tip').textContent = kind === 'leaf' ? '叶尖下移' : '瓣尖下移'
    $('#explain').textContent = '竖线处限位 · 最大弯角 ' + spec.limit + '°'
    $('#stop').style.left =
      'calc(' + spec.stop + '% + ' + (8 - 0.16 * spec.stop) + 'px)'
    document
      .querySelectorAll('[data-kind]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.kind === kind))
    resize()
  }
  $('#outline').onclick = () => {
    showOutline = !showOutline
    $('#outline').setAttribute('aria-pressed', showOutline)
    draw()
  }
  document.querySelectorAll('[data-kind]').forEach((b) => {
    b.onclick = () => select(b.dataset.kind)
  })
  document.querySelectorAll('[data-view]').forEach((b) => {
    b.onclick = () => {
      profile = b.dataset.view === 'profile'
      document
        .querySelectorAll('[data-view]')
        .forEach((e) => e.setAttribute('aria-pressed', e === b))
      resize()
    }
  })
  range.oninput = () => aim(+range.value)
  $('#press').onclick = () => aim(samples[kind].stop)
  $('#lift').onclick = () => aim(0)
  function hits(e) {
    const rect = canvas.getBoundingClientRect()
    return (
      Math.hypot(e.clientX - rect.left - px, e.clientY - rect.top - py) <
      radius + 8
    )
  }
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0 || !hits(e)) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, y: e.clientY, start: target }
    canvas.style.cursor = 'grabbing'
    aim(Math.min(samples[kind].stop, input))
  }
  canvas.onpointermove = (e) => {
    if (!drag) {
      canvas.style.cursor = hits(e) ? 'grab' : 'default'
      return
    }
    if (e.pointerId !== drag.id) return
    const dy = e.clientY - drag.y
    drag.y = e.clientY
    const scale = Math.sqrt(1 - camera.matrixWorld.elements[9] ** 2)
    aim(dragInput(kind, target, (dy * ball.radius) / (radius * scale)))
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (drag?.id !== e.pointerId) return
        if (e.type === 'pointercancel') aim(drag.start)
        drag = null
        canvas.style.cursor = hits(e) ? 'grab' : 'default'
      }
  select(kind)
  new ResizeObserver(resize).observe(canvas)
  dark.addEventListener('change', draw)
}

try {
  start()
} catch (err) {
  console.error(err)
  $('#error').hidden = false
  $('#handle').style.display = 'none'
  document.querySelectorAll('button,input').forEach((node) => {
    node.disabled = true
  })
}
