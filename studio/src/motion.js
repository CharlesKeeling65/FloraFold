import { softwareLayer } from './software.js'
import * as T from 'three'
import { meter } from './optics.js'

// Hold an unselected, depth-tested picture of the stationary stems. A drag
// only submits the selected mesh until the camera or composition changes.
export function motion(renderer, software) {
  const raster = software ? softwareLayer(renderer.domElement) : null
  const readback = software
    ? new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
    : null
  function layer() {
    return new T.WebGLRenderTarget(1, 1, {
      depthTexture: new T.DepthTexture(1, 1),
      type: renderer.extensions.has('EXT_color_buffer_float')
        ? T.HalfFloatType
        : T.UnsignedByteType,
    })
  }
  const still = layer(),
    moving = layer()
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const u = {
    depthOnly: { value: 0 },
    plate: { value: still.texture },
    stillZ: { value: still.depthTexture },
    stem: { value: moving.texture },
    stemZ: { value: moving.depthTexture },
    matte: { value: new T.Color() },
    pixel: { value: new T.Vector2() },
    exposure: { value: 1 },
    eyeToWorld: { value: new T.Matrix4() },
    key: { value: new T.Vector3() },
    oldCenter: { value: new T.Vector3() },
    newCenter: { value: new T.Vector3() },
    strength: { value: 0 },
    toneMappingExposure: { value: 1 },
    enabled: { value: 0 },
    radius: { value: 4 },
    high: { value: 1 },
  }
  // Cached irradiance can be evaluated at vertices during movement. No
  // shadow pass or per-pixel BRDF is required for the single moving stem.
  const quick = new T.ShaderMaterial({
    side: T.DoubleSide,
    clipping: true,
    uniforms: {
      marker: { value: 1 },
      toward: u.key,
      white: { value: new T.Vector3(1, 1, 1) },
    },
    vertexShader: `
      #include <clipping_planes_pars_vertex>
      attribute vec3 frontLight,rearLight,color;
      uniform vec3 toward,white;
      centroid varying vec3 f,b;
      void main(){
        vec3 n=mat3(modelMatrix)*normal;
        float response=dot(n-normal,toward);
        f=white*color*(3.*frontLight*frontLight*clamp(1.+.29*response,.72,1.3)+.009);
        b=white*color*(3.*rearLight*rearLight*clamp(1.-.29*response,.72,1.3)+.009);
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <clipping_planes_vertex>
      }
    `,
    fragmentShader: `
      #include <clipping_planes_pars_fragment>
      centroid varying vec3 f,b;
      uniform float marker;
      void main(){
        #include <clipping_planes_fragment>
        gl_FragColor=vec4(gl_FrontFacing?f:b,marker);
      }
    `,
  })
  // The other hydrangeas can move without displacing their stems. Pack
  // a separate ID into the live layer so only the held branch is outlined.
  const neighbour = quick.clone()
  neighbour.uniforms.toward = u.key
  neighbour.uniforms.marker.value = 0.5
  const post = new T.ShaderMaterial({
    uniforms: u,
    vertexShader:
      'varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `
    varying vec2 coord;
    uniform sampler2D plate,stillZ,stem,stemZ;
    uniform vec2 pixel;
    uniform vec3 matte,key,oldCenter,newCenter;
    uniform float exposure,strength,radius,enabled,high,depthOnly;
    uniform mat4 eyeToWorld;
    ${T.ShaderChunk.tonemapping_pars_fragment}
    float visibleAt(vec2 p){
      return float(texture2D(stemZ,p).r<texture2D(stillZ,p).r && texture2D(stem,p).a>.75);
    }
    float shade(vec3 center,vec3 point){
      vec3 L=center-point;
      float dist=dot(L,key);
      float r=radius+.25*max(dist,0.);
      return smoothstep(-.6*radius,radius,dist)*exp(-dot(L-key*dist,L-key*dist)/(r*r))*radius/r;
    }
    void main(){
      float z=texture2D(stillZ,coord).r;
      if(depthOnly>.5){
        float depth=round(25000./(500.-499.5*z));
        gl_FragColor=vec4(floor(depth/256.)/255.,mod(depth,256.)/255.,0.,1.);
        return;
      }
      vec4 base=texture2D(plate,coord);
      float edge=0.;
      float inside=0.;
      if(enabled>.5){
        inside=visibleAt(coord);
        float liveZ=texture2D(stemZ,coord).r;
        if(liveZ<z){
          base=vec4(texture2D(stem,coord).rgb,1.);
          z=liveZ;
        }
        if(inside<.5 && z<1.){
          vec4 world=eyeToWorld*vec4(coord*2.-1.,2.*z-1.,1.);
          vec3 point=world.xyz/world.w;
          base.rgb*=1.+strength*(shade(oldCenter,point)-shade(newCenter,point));
        }
        vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
        float a=visibleAt(coord+dx)+visibleAt(coord-dx)+visibleAt(coord+dy)+visibleAt(coord-dy);
        edge=step(.5,abs(a-4.*inside));
      }
      vec3 rgb=base.rgb/max(.001,base.a);
      rgb=high>.5?NeutralToneMapping(rgb*exposure):min(vec3(1.),rgb*exposure);
      rgb=mix(matte,rgb,base.a);
      rgb=mix(rgb,inside>.5?vec3(.89,.97,1.):vec3(.005,.24,1.),edge*(inside>.5?.7:.96));
      gl_FragColor=vec4(rgb,1.);
      #include <colorspace_fragment>
    }`,
  })
  scene.add(new T.Mesh(new T.PlaneGeometry(2, 2), post))
  let cached, stamp, backgroundOnly
  const matrix = new T.Matrix4(),
    box = new T.Box3(),
    previous = new T.Box3()
  const projected = new T.Vector3()
  // Limit post-processing to the union of old and new projected bounds.
  // Include both penumbras, not just visible triangle bounds.
  function dirty(mesh, camera, w, h, full) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    matrix
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(mesh.matrixWorld)
    box.copy(mesh.geometry.boundingBox).applyMatrix4(matrix)
    for (const center of [u.oldCenter.value, u.newCenter.value]) {
      for (const d of [0, 11]) {
        projected.copy(center).addScaledVector(u.key.value, -d).project(camera)
        box.expandByPoint(projected)
      }
    }
    const margin = Math.min(
      0.6,
      (1.7 * u.radius.value * camera.projectionMatrix.elements[5]) /
        Math.max(28, camera.position.distanceTo(u.newCenter.value)),
    )
    box.expandByVector(projected.set((margin * h) / w, margin, 0))
    const x = Math.floor(((Math.min(box.min.x, previous.min.x) + 1) * w) / 2)
    const y = Math.floor(((Math.min(box.min.y, previous.min.y) + 1) * h) / 2)
    const right = Math.ceil(((Math.max(box.max.x, previous.max.x) + 1) * w) / 2)
    const top = Math.ceil(((Math.max(box.max.y, previous.max.y) + 1) * h) / 2)
    previous.copy(box)
    if (full) return
    renderer.setScissor(x, y, Math.max(1, right - x), Math.max(1, top - y))
    renderer.setScissorTest(true)
  }
  const local = new T.Vector3()
  const heads = new WeakMap()
  function prime(mesh, refresh = false) {
    const g = mesh.geometry
    if (!refresh && heads.has(g)) return heads.get(g)
    if (!g.boundingBox) g.computeBoundingBox()
    const top = g.boundingBox.max.y,
      bottom = g.boundingBox.min.y
    const pos = g.attributes.position.array
    const center = new T.Vector3()
    let n = 0
    for (let i = 0; i < pos.length; i += 3)
      if (pos[i + 1] >= top - 0.24 * (top - bottom)) {
        center.x += pos[i]
        center.y += pos[i + 1]
        center.z += pos[i + 2]
        n++
      }
    center.divideScalar(Math.max(1, n))
    const head = {
      center,
      radius: Math.min(7, Math.max(2.5, (top - bottom) * 0.105)),
    }
    heads.set(g, head)
    return head
  }
  let expiry
  function release() {
    clearTimeout(expiry)
    expiry = undefined
    cached = null
    // Resize through Three so it also releases the attached depth texture
    // and framebuffer, keeping the same sampler objects for the next drag.
    still.setSize(1, 1)
    moving.setSize(1, 1)
    readback?.setSize(1, 1)
    raster?.release()
  }
  function reset() {
    cached = null
    raster?.hide()
    // Reuse warmed attachments across adjacent gestures. A long editing
    // session need not retain the drag layers of the previous composition.
    if (expiry === undefined && still.width > 1)
      expiry = setTimeout(release, 1800)
  }
  function render(
    world,
    camera,
    c,
    mesh,
    doc,
    quality,
    origin,
    prepare = false,
    spring = false,
  ) {
    clearTimeout(expiry)
    expiry = undefined
    const reactive =
      spring && mesh && !raster
        ? world.children.filter(
            (m) => m !== mesh && m.visible && m.userData.elasticCrown,
          )
        : []
    const { width: w, height: h } = renderer.domElement
    const config = [
      w,
      h,
      quality,
      c.light,
      c.pitch,
      c.yaw,
      c.zoom,
      c.lift,
      ...reactive.map((m) => m.id),
      c.lens,
    ].join('/')
    const update = !mesh || cached !== mesh || stamp !== config
    const cpu =
      raster &&
      quality &&
      mesh &&
      (mesh.geometry.userData.lit || mesh.geometry.userData.neutral.solo)
    if (!cpu) raster?.hide()
    still.setSize(w, h)
    moving.setSize(w, h)
    renderer.setClearColor(0, 0)
    const old = renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate = false
    try {
      if (update) {
        if (mesh) mesh.visible = false
        for (const m of reactive) m.visible = false
        renderer.setRenderTarget(still)
        try {
          renderer.render(world, camera)
        } finally {
          if (mesh) mesh.visible = true
          for (const m of reactive) m.visible = true
        }
        cached = mesh
        stamp = config
        if (mesh) {
          const head = prime(mesh)
          local.copy(head.center)
          u.oldCenter.value.copy(local).applyMatrix4(origin || mesh.matrixWorld)
          u.radius.value = head.radius
          const lamp = doc?.lights[0]
          if (lamp?.shape === 'SUN')
            u.key.value.set(...lamp.rot.map((v) => v[2])).normalize()
          else
            u.key.value
              .set(...(lamp?.pos || [-40, 72, 45]))
              .sub(u.oldCenter.value)
              .normalize()
          u.eyeToWorld.value.multiplyMatrices(
            camera.matrixWorld,
            camera.projectionMatrixInverse,
          )
        }
      }
      if (prepare) {
        backgroundOnly = true
        return
      }
      if (mesh && !cpu) {
        const hidden = []
        for (const m of world.children)
          if (!m.isLight && m !== mesh && m.visible && !reactive.includes(m)) {
            hidden.push(m)
            m.visible = false
          }
        renderer.setRenderTarget(moving)
        const others = reactive.map((m) => {
          const material = m.material
          neighbour.clippingPlanes = material.clippingPlanes
          neighbour.uniforms.white.value.copy(
            material.userData.tuning.room.value,
          )
          m.material = neighbour
          return material
        })
        const material = mesh.material
        if (
          quality &&
          (mesh.geometry.userData.lit || mesh.geometry.userData.neutral.solo)
        ) {
          quick.clippingPlanes = material.clippingPlanes
          quick.uniforms.white.value.copy(
            (material.userData.tuning?.room || material.userData.dynamic.wash)
              .value,
          )
          mesh.material = quick
        }
        try {
          renderer.render(world, camera)
        } finally {
          mesh.material = material
          reactive.forEach((m, i) => (m.material = others[i]))
          for (const m of hidden) m.visible = true
        }
        u.newCenter.value.copy(local).applyMatrix4(mesh.matrixWorld)
      }
    } finally {
      renderer.setRenderTarget(null)
      renderer.shadowMap.needsUpdate = old
    }
    u.matte.value.set(c.bg)
    u.enabled.value = mesh ? 1 : 0
    u.strength.value = quality ? 0.34 : 0.12
    u.pixel.value.set(1.4 / w, 1.4 / h)
    u.high.value = Number(quality)
    u.exposure.value =
      meter(c).gain *
      2 ** (quality && doc ? { 1: 0.075, 4: -0.025, 5: -0.06 }[doc.num] : 0)
    if (cpu) {
      if (update) {
        u.enabled.value = 0
        renderer.render(scene, cam)
        u.depthOnly.value = 1
        readback.setSize(w, h)
        renderer.setRenderTarget(readback)
        const pixels = new Uint8Array(w * h * 4)
        try {
          renderer.render(scene, cam)
          renderer.readRenderTargetPixels(readback, 0, 0, w, h, pixels)
        } finally {
          renderer.setRenderTarget(null)
          u.depthOnly.value = 0
        }
        raster.begin(pixels, w, h, u.eyeToWorld.value)
      }
      mesh.updateMatrixWorld()
      u.newCenter.value.copy(local).applyMatrix4(mesh.matrixWorld)
      const material = mesh.material.userData
      raster.render(
        mesh,
        camera,
        u,
        (material.tuning?.room || material.dynamic.wash).value,
      )
      return
    }
    if (mesh)
      dirty(mesh, camera, w, h, update || backgroundOnly || reactive.length)
    backgroundOnly = false
    try {
      renderer.render(scene, cam)
    } finally {
      renderer.setScissorTest(false)
    }
  }
  return {
    render,
    reset,
    prime,
    release,
    get pixels() {
      return still.width > 1 ? still.width * still.height * 2 : 0
    },
  }
}

// Adjust only the working preview. Cap at the existing quality and keep a
// fixed buffer within a gesture so a single slow event cannot trigger a
// resize storm. Ignore isolated gaps (a paused hand or a background tab).
export function motionBudget() {
  let last = 0,
    count = 0,
    missed = 0,
    level = 0
  return function budget(moving, now) {
    if (!moving) {
      if (count >= 8) {
        if (missed * 3 > count) level = Math.min(2, level + 1)
        else if (missed * 10 < count) level = Math.max(0, level - 1)
      }
      count = missed = last = 0
      return 1
    }
    const gap = now - last
    if (last && gap > 0 && gap < 90) {
      count++
      if (gap >= 30) missed++
    }
    last = now
    return 1 - 0.14 * level
  }
}
