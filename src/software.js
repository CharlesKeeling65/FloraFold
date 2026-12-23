import * as T from 'three'

// For software WebGL only. Rasterize the actual moving triangles into a
// transparent layer. The stationary scene and its depth still come from WebGL.
// This avoids a new GPU process round trip on every pointer event.
export function softwareLayer(canvas) {
  const layer = document.createElement('canvas')
  layer.style.cssText =
    'position:absolute;inset:0;width:100%;height:100%;pointer-events:none'
  layer.setAttribute('aria-hidden', 'true')
  const ctx = layer.getContext('2d', { willReadFrequently: true })
  const mvp = new T.Matrix4()
  const srgb = Uint8Array.from({ length: 4097 }, (_, i) =>
    Math.round(
      255 *
        T.ColorManagement.fromWorkingColorSpace(
          new T.Color(i / 4096, 0, 0),
          T.SRGBColorSpace,
        ).r,
    ),
  )
  let width, height, frame, rgba, z, depth, mask, screen, world

  function begin(pixels, w, h, inverse) {
    layer.width = width = w
    layer.height = height = h
    canvas.after(layer)
    frame = ctx.createImageData(w, h)
    rgba = frame.data
    depth = new Float32Array(w * h)
    z = new Float32Array(w * h)
    mask = new Uint8Array(w * h)
    world = new Float32Array(w * h * 3)
    const e = inverse.elements
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = i + j * w,
          s = (i + (h - j - 1) * w) * 4
        const d = (pixels[s] * 256 + pixels[s + 1]) * 0.01
        if (!d || d >= 499) continue
        depth[k] = 1 / d
        const x = (2 * (i + 0.5)) / w - 1,
          y = 1 - (2 * (j + 0.5)) / h,
          t = (500.5 - 500 / d) / 499.5
        for (let c = 0; c < 3; c++)
          world[k * 3 + c] =
            (e[c] * x + e[4 + c] * y + e[8 + c] * t + e[12 + c]) * d
      }
  }
  function tint(k, r, g, b) {
    // Same neutral shoulder and transfer function as the final image.
    const min = Math.min(r, g, b)
    const toe = min < 0.08 ? min - 6.25 * min * min : 0.04
    r -= toe
    g -= toe
    b -= toe
    const peak = Math.max(r, g, b)
    if (peak > 0.76) {
      const out = 1 - 0.0576 / (peak - 0.52),
        desat = 1 / (1 + 0.15 * (peak - out))
      const f = (desat * out) / peak,
        d = out * (1 - desat)
      r = r * f + d
      g = g * f + d
      b = b * f + d
    }
    rgba[k] = srgb[(4096 * r) | 0]
    rgba[k + 1] = srgb[(4096 * g) | 0]
    rgba[k + 2] = srgb[(4096 * b) | 0]
    rgba[k + 3] = 255
  }
  function shadow(point, k, L, r) {
    const x = point.x - world[k],
      y = point.y - world[k + 1],
      z = point.z - world[k + 2]
    const d = x * L.x + y * L.y + z * L.z
    if (d < -0.6 * r) return 0
    const s = r + 0.25 * Math.max(0, d)
    const dist = x * x + y * y + z * z - d * d
    if (dist > 4 * s * s) return 0
    return (
      (Math.min(1, (d + 0.6 * r) / (1.6 * r)) * Math.exp(-dist / (s * s)) * r) /
      s
    )
  }
  function render(mesh, camera, u, white) {
    mesh.updateMatrixWorld()
    mvp
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      .multiply(mesh.matrixWorld)
    const e = mvp.elements,
      m = mesh.matrixWorld.elements,
      g = mesh.geometry
    const attr = g.attributes,
      p = attr.position.array,
      n = attr.normal.array,
      color = attr.color.array
    const f = attr.frontLight.array,
      b = attr.rearLight.array,
      idx = g.index.array
    const norm = attr.normal.normalized ? 1 / 127 : 1,
      light = u.key.value
    // Match the GPU preview: compare to the last lit pose, even when the
    // branch was already tilted. Project the change onto the lamp once per
    // frame, so each vertex only needs a dot product. Translation has no effect.
    const old = mesh.userData.lightPose?.elements || m
    const response = (i) =>
      0.29 *
      norm *
      ((m[i] - old[i]) * light.x +
        (m[i + 1] - old[i + 1]) * light.y +
        (m[i + 2] - old[i + 2]) * light.z)
    const dxLight = response(0),
      dyLight = response(4),
      dzLight = response(8)
    if (!screen || screen.length < (p.length / 3) * 5)
      screen = new Float32Array((p.length / 3) * 5)
    const v = screen
    const planes = mesh.material.clippingPlanes
    for (let j = 0, k = 0; j < p.length; j += 3, k += 5) {
      const x = p[j],
        y = p[j + 1],
        z = p[j + 2]
      const d = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15])
      v[k] =
        (1 + (e[0] * x + e[4] * y + e[8] * z + e[12]) * d) * width * 0.5 - 0.5
      v[k + 1] =
        (1 - (e[1] * x + e[5] * y + e[9] * z + e[13]) * d) * height * 0.5 - 0.5
      v[k + 2] = d
      v[k + 3] = n[j] * dxLight + n[j + 1] * dyLight + n[j + 2] * dzLight
      v[k + 4] = 1
      if (planes)
        for (const plane of planes) {
          const L = plane.normal
          const clip =
            (m[0] * x + m[4] * y + m[8] * z + m[12]) * L.x +
            (m[1] * x + m[5] * y + m[9] * z + m[13]) * L.y +
            (m[2] * x + m[6] * y + m[10] * z + m[14]) * L.z +
            plane.constant
          v[k + 4] = Math.min(v[k + 4], clip)
        }
    }
    z.set(depth)
    rgba.fill(0)
    mask.fill(0)
    const energy = u.exposure.value,
      scale = 3 / 65025
    for (let j = 0; j < idx.length; j += 3) {
      const a = idx[j] * 5,
        bb = idx[j + 1] * 5,
        c = idx[j + 2] * 5
      const x = v[a],
        y = v[a + 1],
        x1 = v[bb],
        y1 = v[bb + 1],
        x2 = v[c],
        y2 = v[c + 1]
      const dx = x1 - x,
        dy = y1 - y,
        ux = x2 - x,
        uy = y2 - y,
        det = dx * uy - dy * ux
      if (
        Math.abs(det) < 0.00001 ||
        v[a + 2] <= 0 ||
        v[bb + 2] <= 0 ||
        v[c + 2] <= 0
      )
        continue
      const left = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
        right = Math.min(width - 1, Math.floor(Math.max(x, x1, x2)))
      if (left > right) continue
      const top = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
        bottom = Math.min(height - 1, Math.floor(Math.max(y, y1, y2)))
      const inv = 1 / det,
        src = det < 0 ? f : b,
        sign = det < 0 ? 1 : -1
      const t = idx[j] * 3,
        q = idx[j + 1] * 3,
        r = idx[j + 2] * 3
      for (let iy = top; iy <= bottom; iy++)
        for (let ix = left; ix <= right; ix++) {
          const v1 = ((ix - x) * uy - (iy - y) * ux) * inv,
            v2 = (dx * (iy - y) - dy * (ix - x)) * inv,
            v0 = 1 - v1 - v2
          if (v0 < 0 || v1 < 0 || v2 < 0) continue
          const index = ix + width * iy
          const A = v0 * v[a + 2],
            B = v1 * v[bb + 2],
            C = v2 * v[c + 2],
            d = A + B + C
          if (d <= z[index] || A * v[a + 4] + B * v[bb + 4] + C * v[c + 4] < 0)
            continue
          z[index] = d
          mask[index] = 1
          const gain = energy / d
          const s0 = gain * A * (1 + sign * v[a + 3]),
            s1 = gain * B * (1 + sign * v[bb + 3]),
            s2 = gain * C * (1 + sign * v[c + 3])
          const rgb = [0, 0, 0]
          for (let h = 0; h < 3; h++) {
            const l = t + h,
              m = q + h,
              n = r + h
            rgb[h] =
              s0 * color[l] * (0.01 + src[l] * src[l] * scale) +
              s1 * color[m] * (0.01 + src[m] * src[m] * scale) +
              s2 * color[n] * (0.01 + src[n] * src[n] * scale)
          }
          tint(index * 4, rgb[0] * white.x, rgb[1] * white.y, rgb[2] * white.z)
        }
    }
    for (let i = 0; i < mask.length; i++) {
      const offset = 4 * i
      if (mask[i]) continue
      if (mask[i + 1] || mask[i - 1] || mask[i + width] || mask[i - width]) {
        rgba[offset] = 12
        rgba[offset + 1] = 120
        rgba[offset + 2] = 255
        rgba[offset + 3] = 255
      } else if (depth[i]) {
        const a =
          shadow(u.oldCenter.value, i * 3, light, u.radius.value) -
          shadow(u.newCenter.value, i * 3, light, u.radius.value)
        if (a > 0) rgba[offset] = rgba[offset + 1] = rgba[offset + 2] = 255
        rgba[offset + 3] = Math.abs(a) * 51
      }
    }
    ctx.putImageData(frame, 0, 0)
  }
  return {
    begin,
    render,
    hide() {
      layer.remove()
    },
  }
}
