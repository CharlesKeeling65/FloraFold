import * as T from 'three'

// Render one unfiltered sample per drawing-buffer pixel. R is the visible
// branch slot. GB store camera-space depth to 0.01 cm for point focusing.
export function selection(renderer, canvas) {
  const target = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  })
  const materials = new Map(),
    pixel = new Uint8Array(4)
  let ids = [],
    sample
  let pixels,
    spare,
    pending,
    reading = false,
    epoch = 0
  function invalidate(recycle = false) {
    clearTimeout(pending)
    pending = undefined
    ++epoch
    // Reuse only a finished buffer at the current viewport size. Never
    // recycle a read still owned by an outstanding GPU fence.
    const completed = pixels || spare
    spare =
      recycle && completed?.length === canvas.width * canvas.height * 4
        ? completed
        : null
    pixels = null
    sample = null
  }
  function buffer(size) {
    const data = spare?.length === size ? spare : new Uint8Array(size)
    spare = null
    return data
  }
  function cache() {
    if (pixels || pending || reading) return
    const current = epoch
    const { width, height } = target
    // Keep a CPU copy only for steady interactive views. Use the exact same
    // single-sample ID/depth buffer for cached hits and immediate fallbacks.
    if (width * height > 4000000) return
    pending = setTimeout(async () => {
      pending = undefined
      reading = true
      const data = buffer(width * height * 4)
      try {
        const task = renderer.readRenderTargetPixelsAsync(
          target,
          0,
          0,
          width,
          height,
          data,
        )
        // A new click or export may do a synchronous read before this fence.
        const gl = renderer.getContext()
        gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
        if ((await task) && epoch === current && !pixels) pixels = data
      } catch {
        // Picking remains available even without asynchronous pixel readback.
      } finally {
        reading = false
      }
    }, 55)
  }
  function mask(slot, original) {
    const key = slot + ':' + original.side
    if (!materials.has(key)) {
      const mat = new T.MeshBasicMaterial({
        color: new T.Color(slot / 255, 0, 0),
        side: original.side,
        toneMapped: false,
      })
      mat.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
       float cm=round(100.0/gl_FragCoord.w);
       gl_FragColor=vec4(diffuse.r,floor(cm/256.)/255.,mod(cm,256.)/255.,1.);
     `,
        )
      }
      materials.set(key, mat)
    }
    const m = materials.get(key)
    m.clippingPlanes = original.clippingPlanes
    return m
  }
  function draw(scene, cam, meshMap, shadow, prefetch = false) {
    invalidate(true)
    target.setSize(canvas.width, canvas.height)
    const originals = new Map(),
      visible = shadow.visible
    ids = [null, ...meshMap.keys()]
    shadow.visible = false
    scene.traverse((obj) => {
      if (obj.isMesh && obj !== shadow) {
        originals.set(obj, obj.material)
        obj.material = mask(
          Math.max(0, ids.indexOf(obj.userData.id)),
          obj.material,
        )
      }
    })
    renderer.shadowMap.enabled = false
    renderer.setRenderTarget(target)
    renderer.setClearColor(0, 1)
    try {
      renderer.render(scene, cam)
    } finally {
      renderer.setRenderTarget(null)
      renderer.shadowMap.enabled = true
      shadow.visible = visible
      for (const [obj, mat] of originals) obj.material = mat
    }
    if (prefetch) cache()
  }
  // A single readback for the entire bouquet, only on a settled frame.
  // Individual picks never require a whole-frame readback.
  function map() {
    const { width, height } = target
    if (!pixels) {
      clearTimeout(pending)
      pending = undefined
      pixels = buffer(width * height * 4)
      renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels)
    }
    return { width, height, pixels, ids }
  }
  function pick(e, focus = false) {
    const r = canvas.getBoundingClientRect()
    const x = Math.floor(((e.clientX - r.left) * target.width) / r.width)
    const y =
      target.height -
      1 -
      Math.floor(((e.clientY - r.top) * target.height) / r.height)
    if (x < 0 || x >= target.width || y < 0 || y >= target.height) return
    if (pixels) {
      const first = (y * target.width + x) * 4
      pixel.set(pixels.subarray(first, first + 4))
    } else if (sample !== y * target.width + x) {
      renderer.readRenderTargetPixels(target, x, y, 1, 1, pixel)
      sample = y * target.width + x
    }
    if (!ids[pixel[0]]) return
    return focus ? (pixel[1] * 256 + pixel[2]) / 100 : ids[pixel[0]]
  }
  return {
    draw,
    invalidate,
    release() {
      invalidate()
      target.setSize(1, 1)
    },
    get bytes() {
      return pixels?.byteLength || spare?.byteLength || 0
    },
    pick,
    cache,
    map,
    slot: (id) => Math.max(0, ids.indexOf(id)),
    texture: target.texture,
  }
}
