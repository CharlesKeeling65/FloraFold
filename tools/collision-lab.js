import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
const $ = (s) => document.querySelector(s)
const { fixed, poses, rose, lines } = JSON.parse($('#samples').textContent)
$('#samples').remove()
const canvas = $('#viewport'),
  frame = $('#frame')
const range = $('#swing'),
  status = $('#status'),
  pin = $('#pin')
const V = (...x) => new T.Vector3(...x)
let angle = 64,
  trace = true
let apply = () => {}
const distance = (from) =>
  V(...poses[from].head).distanceTo(V(...poses[angle].head))
function pick(v) {
  angle = T.MathUtils.clamp(Math.round(v), 18, 90)
  const pose = poses[angle]
  range.value = angle
  range.style.setProperty('--pct', (100 * (angle - 18)) / 72 + '%')
  $('#val').textContent = angle + '°'
  document
    .querySelectorAll('[data-goto]')
    .forEach((b) =>
      b.setAttribute('aria-pressed', String(+b.dataset.goto === angle)),
    )
  $('#less').disabled = angle === 18
  $('#more').disabled = angle === 90
  $('#old').textContent = pose.warned ? '触发提醒' : '未触发'
  $('#actual').textContent = pose.n ? '检出交叉' : '未检出交叉'
  $('#actual').className = pose.n ? 'hit' : 'pass'
  $('#shift').textContent = (10 * distance(64)).toFixed(2) + ' 毫米'
  $('#fromCopy').textContent = distance(26).toFixed(2) + ' 厘米'
  $('#hint').textContent = pose.warned
    ? '两朵花靠得很近，现有提醒和网格检查均检测到重叠。'
    : angle === 26
      ? '复制后，原规则没有提醒。打开透视交线，可以看到相互穿过的花瓣。'
      : angle === 64
        ? '花瓣边缘仍有交叉。再转 2°，花头仅移动 2.51 毫米。'
        : angle === 65
          ? '两朵花已接近分开。向外只转 1°，再检查花瓣边缘。'
          : angle === 66
            ? '与 64° 相比，花头移动了 2.51 毫米，这两枝已不再检出交叉。'
            : pose.n
              ? '花头中心距离已超过原提醒阈值，但外侧花瓣仍然相交。'
              : '花冠网格没有检出交叉。换个角度看看，画面中的前后遮挡依然可以保留。'
  $('#toggle').textContent =
    angle === 64 || angle === 65 ? '对比 66° · 轻移花枝' : '对比 64° · 观察边缘'
  apply()
}
range.oninput = () => pick(+range.value)
$('#less').onclick = () => pick(angle - 1)
$('#more').onclick = () => pick(angle + 1)
$('#toggle').onclick = () => pick([64, 65].includes(angle) ? 66 : 64)
document
  .querySelectorAll('[data-goto]')
  .forEach((b) => (b.onclick = () => pick(+b.dataset.goto)))
pick(64)

async function unpack(encoded, Type = Uint8Array) {
  const compressed = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
  const stream = new Blob([compressed])
    .stream()
    .pipeThrough(new DecompressionStream('deflate'))
  return new Type(await new Response(stream).arrayBuffer())
}

async function start() {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(24, 1, 0.1, 180)
  const controls = new OrbitControls(camera, canvas)
  controls.enablePan = false
  controls.minDistance = 7
  controls.maxDistance = 95
  controls.rotateSpeed = 0.72
  controls.zoomSpeed = 0.72
  const [positions, normals, colors, front, back, kind, index, wire] =
    await Promise.all([
      unpack(rose.position, Float32Array),
      unpack(rose.normal, Int8Array),
      unpack(rose.color),
      unpack(rose.light),
      unpack(rose.back),
      unpack(rose.surface),
      unpack(rose.index, Uint16Array),
      unpack(lines, Int16Array),
    ])
  const g = new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index, 1))
  g.setAttribute('position', new T.BufferAttribute(positions, 3))
  g.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
  g.setAttribute(
    'color',
    new T.BufferAttribute(
      Float32Array.from(colors, (c) => 1.06 * (c / 255) ** 2),
      3,
    ),
  )
  g.setAttribute('frontLight', new T.BufferAttribute(front, 3, true))
  g.setAttribute('rearLight', new T.BufferAttribute(back, 3, true))
  g.setAttribute('part', new T.BufferAttribute(kind, 1))
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.75,
    side: T.DoubleSide,
  })
  mat.onBeforeCompile = (shader) => {
    const vary = 'centroid varying vec3 frontI,rearI; varying float layer;\n'
    shader.vertexShader =
      vary +
      'attribute vec3 frontLight,rearLight; attribute float part;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nfrontI=frontLight;rearI=rearLight;layer=part;',
      )
    shader.fragmentShader =
      vary +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
     vec3 light=gl_FrontFacing?frontI:rearI;
     vec3 bounce=3.*light*light;
     if(layer>1.5)bounce=diffuseColor.rgb*(.42+1.4*bounce);
     outgoingLight=mix(outgoingLight,bounce,layer<1.5?.71:.57);
     #include <opaque_fragment>
   `,
      )
  }
  const stationary = new T.Mesh(g, mat)
  stationary.matrixAutoUpdate = false
  stationary.matrix.fromArray(fixed.matrix)
  stationary.castShadow = stationary.receiveShadow = true
  const moving = stationary.clone()
  scene.add(stationary, moving)
  const key = new T.DirectionalLight(0xfff9ec, 2.05)
  key.target.position.set(2, 16, 7)
  key.position.set(-16, 43, 28)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  Object.assign(key.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 1,
    far: 75,
  })
  key.shadow.bias = -0.00015
  key.shadow.normalBias = 0.02
  key.shadow.intensity = 0.8
  const rim = new T.DirectionalLight(0xfff6dc, 1.25)
  rim.position.set(5, 10, -18)
  scene.add(
    key,
    key.target,
    rim,
    new T.HemisphereLight(0xfaffff, 0xe4e4d2, 1.36),
  )
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate = false
  const edges = new T.BufferGeometry()
  const overlay = new T.LineSegments(
    edges,
    new T.LineBasicMaterial({
      color: 0xcf281e,
      transparent: true,
      opacity: 0.63,
      depthTest: false,
      depthWrite: false,
    }),
  )
  overlay.renderOrder = 1
  overlay.frustumCulled = false
  scene.add(overlay)
  const witness = V()
  const focus = V()
  const center = V(2.65, 16, 7.4)
  let zoomed = false
  let pending = 0
  function render() {
    if (pending) return
    pending = requestAnimationFrame(() => {
      pending = 0
      renderer.render(scene, camera)
      const pt = witness.clone().project(camera)
      pin.hidden =
        !overlay.visible ||
        Math.max(Math.abs(pt.x), Math.abs(pt.y)) > 0.98 ||
        Math.abs(pt.z) > 1
      if (!pin.hidden) {
        pin.style.left = 50 * (1 + pt.x) + '%'
        pin.style.top = 50 * (1 - pt.y) + '%'
      }
    })
  }
  const max = Math.max(...Object.values(poses).map((p) => p.n))
  const positionsAttr = new T.BufferAttribute(
    new Float32Array(max * 6),
    3,
  ).setUsage(T.DynamicDrawUsage)
  edges.setAttribute('position', positionsAttr)
  function place() {
    const { matrix, n, offset } = poses[angle]
    moving.matrix.fromArray(matrix)
    moving.matrixWorldNeedsUpdate = true
    renderer.shadowMap.needsUpdate = true
    if (n > 0) {
      const line = positionsAttr.array
      for (let i = 0; i < n * 6; i++) line[i] = wire[offset + i] / 1e3
      positionsAttr.needsUpdate = true
      // Attach the pin to the true intersection nearest the cluster centre.
      const mean = V(),
        pt = V()
      for (let j = 0; j < n * 6; j += 6) mean.add(pt.fromArray(line, j))
      mean.divideScalar(n)
      let closest = Infinity
      for (let j = 0; j < n * 6; j += 6) {
        const distance = pt.fromArray(line, j).distanceToSquared(mean)
        if (distance < closest) {
          closest = distance
          witness.copy(pt)
        }
      }
    }
    edges.setDrawRange(0, n * 2)
    overlay.material.opacity = T.MathUtils.clamp(
      23 / Math.sqrt(n || 1),
      0.25,
      0.82,
    )
    overlay.visible = trace && n > 0
    if (n > 0) focus.copy(witness)
    if (zoomed) {
      camera.position.add(focus.clone().sub(controls.target))
      controls.target.copy(focus)
      controls.update()
    }
    render()
  }
  function setTarget(target, d) {
    camera.position
      .sub(controls.target)
      .normalize()
      .multiplyScalar(
        T.MathUtils.clamp(d, controls.minDistance, controls.maxDistance),
      )
      .add(target)
    controls.target.copy(target)
    controls.update()
    render()
  }
  function zoom(factor) {
    setTarget(
      controls.target,
      camera.position.distanceTo(controls.target) * factor,
    )
  }
  function view(v) {
    const direction =
      v === 'top'
        ? V(0, 1, 0.02)
        : v === 'side'
          ? V(1, 0.2, 0.05)
          : V(0.04, 0.31, 1)
    const span = Math.max(14.4, 19.8 / camera.aspect)
    const dist = span / (2 * Math.tan(T.MathUtils.degToRad(camera.fov / 2)))
    zoomed = false
    controls.target.copy(center)
    camera.position.copy(direction).normalize().multiplyScalar(dist).add(center)
    document
      .querySelectorAll('[data-view]')
      .forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === v))
    $('#focus').textContent = '看细节'
    controls.update()
    render()
  }
  const resize = () => {
    camera.aspect = frame.clientWidth / frame.clientHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2))
    renderer.setSize(frame.clientWidth, frame.clientHeight, false)
    render()
  }
  controls.addEventListener('change', render)
  controls.addEventListener('start', () =>
    document
      .querySelectorAll('[data-view]')
      .forEach((b) => b.setAttribute('aria-pressed', false)),
  )
  $('#focus').onclick = () => {
    if (zoomed) {
      view('front')
      return
    }
    zoomed = true
    $('#focus').textContent = '看全景'
    setTarget(focus, Math.max(8, 9 / camera.aspect))
  }
  $('#reset').onclick = () => view('front')
  $('#in').onclick = () => zoom(0.8)
  $('#out').onclick = () => zoom(1.25)
  $('#trace').onclick = () => {
    trace = !trace
    $('#trace').setAttribute('aria-pressed', trace)
    overlay.visible = trace && poses[angle].n > 0
    render()
  }
  document
    .querySelectorAll('[data-view]')
    .forEach((b) => (b.onclick = () => view(b.dataset.view)))
  apply = place
  resize()
  new ResizeObserver(resize).observe(frame)
  view('front')
  place()
  status.hidden = true
}
start().catch((err) => {
  console.error(err)
  status.textContent =
    '未能载入三维视图。请使用支持 WebGL 2 的新版浏览器。右侧仍可查看各角度的测量结果。'
  frame.querySelectorAll('button').forEach((b) => (b.disabled = true))
})
