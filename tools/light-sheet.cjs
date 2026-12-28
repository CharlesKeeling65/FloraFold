// The delivered GLSL runs on a one-pixel target. No JS reimplementation of
// the transfer function: read back known boundary conditions on the GPU.
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
;(async () => {
  const { sheetLight } = await import('../src/tissue.js')
  const b = await chromium.launch({
    executablePath: process.env.CHROME_BIN,
    chromiumSandbox: true,
    args: process.env.VK_ICD_FILENAMES
      ? [
          '--use-gl=angle',
          '--use-angle=vulkan',
          '--enable-gpu',
          '--use-vulkan=native',
          '--enable-features=Vulkan',
          '--disable-software-rasterizer',
        ]
      : [],
  })
  try {
    const page = await b.newPage()
    const result = await page.evaluate((code) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 1
      const gl = canvas.getContext('webgl2')
      const p = gl.createProgram()
      function add(stage, source) {
        const s = gl.createShader(stage)
        gl.shaderSource(s, '#version 300 es\nprecision highp float;\n' + source)
        gl.compileShader(s)
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
          throw Error(gl.getShaderInfoLog(s))
        gl.attachShader(p, s)
      }
      add(
        gl.VERTEX_SHADER,
        'void main(){gl_Position=vec4(0,0,0,1);gl_PointSize=1.;}',
      )
      add(
        gl.FRAGMENT_SHADER,
        code +
          `
      uniform float front,back,amount,isLeaf;
      out vec4 sampleColor;
      void main(){
        vec3 color=mix(vec3(1.,.04,.09),vec3(.09,1.,.0225),isLeaf);
        sampleColor=vec4(throughSheet(vec3(front),vec3(back),color,amount,isLeaf),1.);
      }`,
      )
      gl.linkProgram(p)
      if (!gl.getProgramParameter(p, gl.LINK_STATUS))
        throw Error(gl.getProgramInfoLog(p))
      gl.useProgram(p)
      gl.disable(gl.DITHER)
      function sample(front, back, amount, isLeaf = 0) {
        for (const [name, value] of Object.entries({
          front,
          back,
          amount,
          isLeaf,
        }))
          gl.uniform1f(gl.getUniformLocation(p, name), value)
        gl.drawArrays(gl.POINTS, 0, 1)
        const pixel = new Uint8Array(4)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
        return Array.from(pixel).slice(0, 3)
      }
      return {
        dark: sample(0, 0, 0.3),
        unity: sample(1, 1, 0.3),
        opaque: sample(0, 1, 0),
        front: sample(1, 0, 0.3),
        back: sample(0, 1, 0.3),
        thick: sample(0, 1, 0.1),
        leaf: sample(0, 1, 0.3, 1),
        maximum: sample(0, 1, 5),
      }
    }, sheetLight)
    assert.deepEqual(result.dark, [0, 0, 0])
    assert.deepEqual(result.opaque, [0, 0, 0])
    assert.deepEqual(result.unity, [255, 255, 255])
    assert(result.back[0] > result.back[1] && result.back[0] > result.back[2])
    assert(result.leaf[1] > result.leaf[0] && result.leaf[1] > result.leaf[2])
    result.front.forEach((v, i) => {
      assert(result.thick[i] < result.back[i])
      assert(Math.abs(v + result.back[i] - 255) <= 1)
      assert(result.maximum[i] <= 90)
    })
    console.log('PASS WebGL 2 two-sided transfer', result)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
