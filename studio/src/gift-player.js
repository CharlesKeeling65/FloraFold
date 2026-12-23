// Also embedded verbatim in the recipient's offline document. Keep this file
// independent of the studio, the user's project and all external resources.
globalThis.flowerLetter = function flowerLetter(root) {
  const stage = root.querySelector('.fg-stage')
  const canvas = root.querySelector('.fg-gl')
  const still = root.querySelector('.fg-still')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = reduced.matches,
    flipped = false,
    drag,
    render,
    gl,
    lost = false
  let tx = 0,
    ty = 0,
    rx = 0,
    ry = 0,
    turn = 0,
    clock = Number(root.dataset.phase || 0),
    prev = 0,
    frame = 0,
    dirty = false,
    disposed = false,
    recording = false
  let card,
    turnFrom = 0,
    turnTime = 1
  const clamp = (x) => Math.min(1, Math.max(-1, x))
  const flipButton = root.querySelector('[data-flip]')
  const playButton = root.querySelector('[data-play]')
  const notice = root.querySelector('.fg-guide')
  const pauseIcon = '<path d="M8 5v14M16 5v14" stroke-width="3"/>'
  const playIcon = '<path d="M7 4l12 8-12 8z" fill="currentColor"/>'
  function sync() {
    stage.setAttribute(
      'aria-label',
      (flipped ? card?.backText : card?.frontText) +
        (flipped ? '，点按查看正面' : '，点按阅读寄语'),
    )
    flipButton.lastElementChild.textContent = flipped ? '看正面' : '读寄语'
    playButton.lastElementChild.textContent = paused ? '播放' : '暂停'
    playButton.firstElementChild.innerHTML = paused ? playIcon : pauseIcon
    playButton.hidden = lost
    notice.textContent = lost
      ? '静态卡片 · 轻点翻面'
      : '轻拖看流光　·　轻点翻面'
    root.dataset.side = flipped ? 'back' : 'front'
    if (lost && card) {
      still.width = 1200
      still.height = 1800
      const ctx = still.getContext('2d')
      ctx.drawImage(flipped ? card.back : card.front, 0, 0)
      if (!flipped) ctx.drawImage(card.flowers, 0, 0)
    }
  }
  function flip(to = !flipped) {
    if (recording) return
    if (to !== flipped) {
      turnFrom = turn
      turnTime = 0
    }
    flipped = to
    if (reduced.matches && paused) {
      turnTime = 1
      turn = flipped ? Math.PI : 0
    }
    sync()
    wake()
  }
  function reset() {
    drag = null
    tx = ty = 0
    wake()
  }
  const eventScope = new AbortController()
  const on = (el, name, fn) =>
    el.addEventListener(name, fn, { signal: eventScope.signal })
  on(flipButton, 'click', () => flip())
  on(playButton, 'click', () => {
    paused = !paused
    tx = ty = 0
    sync()
    wake()
  })
  on(reduced, 'change', () => {
    paused = reduced.matches
    sync()
    wake()
  })
  on(stage, 'pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || recording) return
    stage.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId, dist: 0 }
  })
  on(stage, 'pointermove', (e) => {
    if (recording || !e.isPrimary) return
    const b = stage.getBoundingClientRect()
    if (drag && drag.id === e.pointerId) {
      const x = e.clientX - drag.x,
        y = e.clientY - drag.y
      drag.dist = Math.max(drag.dist, Math.hypot(x, y))
      ty = clamp(x / (b.width * 0.39)) * 0.61
      tx = clamp(y / (b.height * 0.34)) * 0.36
    } else if (!drag && e.pointerType === 'mouse' && !paused) {
      ty = clamp(((e.clientX - b.left) / b.width) * 2 - 1) * 0.37
      tx = clamp(((e.clientY - b.top) / b.height) * 2 - 1) * 0.26
    }
    wake()
  })
  on(stage, 'pointerup', (e) => {
    if (drag?.id !== e.pointerId) return
    if (
      Math.max(drag.dist, Math.hypot(e.clientX - drag.x, e.clientY - drag.y)) <
      7
    )
      flip()
    reset()
  })
  on(stage, 'pointerleave', () => {
    if (!drag) reset()
  })
  for (const t of ['pointercancel', 'lostpointercapture', 'blur', 'keyup'])
    on(stage, t, reset)
  on(stage, 'keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!e.repeat) flip()
    } else if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      ty = e.key === 'ArrowLeft' ? -0.48 : e.key === 'ArrowRight' ? 0.48 : 0
      tx = e.key === 'ArrowUp' ? -0.32 : e.key === 'ArrowDown' ? 0.32 : 0
      wake()
    }
  })
  function fallback() {
    lost = true
    canvas.hidden = true
    still.hidden = false
    sync()
  }
  function init() {
    gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: true,
    })
    if (!gl) return fallback()
    on(canvas, 'webglcontextlost', fallback)
    const program = gl.createProgram()
    function attach(type, src) {
      const sh = gl.createShader(type)
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS))
        throw Error(gl.getShaderInfoLog(sh))
      gl.attachShader(program, sh)
      gl.deleteShader(sh)
    }
    // A rounded 2:3 slab with a bevel ring on either side. Camera is 5 units
    // from the centre. All interpolated print coordinates are perspective-correct.
    attach(
      gl.VERTEX_SHADER,
      `#version 300 es
    precision highp float;
    layout(location=0) in vec3 p;
    layout(location=1) in vec3 n;
    layout(location=2) in float side;
    uniform vec3 angles;
    out vec2 st;
    out vec3 normal, eye;
    flat out float layer;
    void main(){
      vec3 a=cos(angles), b=sin(angles);
      mat3 r=mat3(a.y,0.,-b.y, 0.,1.,0., b.y,0.,a.y)
            *mat3(1.,0.,0., 0.,a.x,b.x, 0.,-b.x,a.x)
            *mat3(a.z,b.z,0., -b.z,a.z,0., 0.,0.,1.);
      vec3 q=r*p;
      normal=r*n;
      eye=vec3(0.,0.,5.)-q;
      st=vec2(.5+(side==1.?-1.:1.)*p.x*.75,.5-p.y*.5);
      layer=side;
      gl_Position=vec4(q.xy*vec2(1.5,1.)*4.37, -q.z, 5.-q.z);
    }`,
    )
    // Hua Xin's spectral bands, sparkles and angle response, with separate
    // metallic ink, printed lettering, matte flowers and a clear top coat.
    attach(
      gl.FRAGMENT_SHADER,
      `#version 300 es
    precision highp float;
    in vec2 st;
    in vec3 normal,eye;
    flat in float layer;
    uniform sampler2D paper,subject,letter,frontFoil,backFoil;
    uniform vec2 tilt;
    uniform float clock, power;
    out vec4 color;
    float hash(vec2 p){vec3 u=fract(p.xyx*vec3(.1031,.103,.0973));u+=dot(u,u.yzx+33.33);return fract((u.x+u.y)*u.z);}
    float band(float x,float w){return exp(-x*x*w);}
    void main(){
      vec3 V=normalize(eye),N=normalize(normal);
      vec3 R=reflect(-V,N);
      if(layer>1.5){
        vec3 c=mix(vec3(.41,.26,.12),vec3(1.,.92,.73),.36+.33*N.y+.31*N.z);
        color=vec4(c+.28*band(R.x-.32,60.)+.33*band(R.y+.15,44.),1.);return;
      }
      vec2 uv=st-.5;uv.y*=1.5;
      bool front=layer<.5;
      vec3 base=front?texture(paper,st).rgb:texture(letter,st).rgb;
      float gold=front?texture(frontFoil,st).r:texture(backFoil,st).r;
      vec2 look=vec2(tilt.x,-tilt.y);
      float slide=dot(look,vec2(1.6,1.1));
      float drift=sin(clock*.7854);
      float groove=dot(uv,vec2(.93,.56))+.05*sin(uv.y*6.+clock*.48)+slide;
      float glint=band(groove-.25*drift,18.);
      float sheen=band(groove+.3,124.)+.38*band(groove-.42,190.);
      vec2 g=uv-vec2(0.,-.14);
      float rings=length(g);
      float phase=groove*10.+drift*.73+sin(rings*14.)*.35+slide*3.;
      vec3 spectrum=.5+.5*cos(phase+vec3(0.,-2.094,2.094));
      float grain=hash(floor(st*vec2(810.,1220.)));
      float border=1.-smoothstep(.012,.06,min(min(st.x,1.-st.x),1.5*min(st.y,1.-st.y)));
      float wash=front?.86*smoothstep(.07,.18,st.y)*(1.-smoothstep(.78,.885,st.y)):1.-smoothstep(.4,.49,st.y);
      wash*=front?1.:.34;
      float holo=power*(.055+.21*glint+.11*sheen)*max(border,wash);
      float brightPaper=smoothstep(.76,.94,texture(paper,vec2(.1,.94)).r);
      base+=holo*(spectrum-.24)*(1.-base*.68);
      base-=brightPaper*holo*(1.-spectrum)*.56;
      base+=power*gold*(1.-.62*brightPaper)*((.57*spectrum+.46*glint+.48*sheen)*(1.-base*.62)-.14*(1.-spectrum));
      vec2 cellUV=(uv+look*.025)*vec2(14.,14.);
      float seed=hash(floor(cellUV));
      vec2 cell=abs(fract(cellUV)-.2-seed*.6);
      float flare=pow(max(0.,cos(seed*77.+clock*1.83+slide*13.)),16.);
      float dust=band(length(cell),190.);
      float spark=band(cell.x,5700.)*band(cell.y,42.)+band(cell.y,5700.)*band(cell.x,42.);
      base+=vec3(1.,.95,.81)*power*wash*(spark+.22*dust)*flare*smoothstep(.45,.93,seed);
      if(front){
        vec2 offset=look*.024*power*vec2(1.,.66667);
        vec4 flower=texture(subject,st+offset);
        float sh=texture(subject,st-vec2(.008,.012)+offset*.4).a;
        base*=1.-.135*sh*power;
        base=mix(base,flower.rgb,flower.a);
        base+=flower.a*(1.-base)*power*(.084*glint+.05*sheen)*spectrum;
      }
      float clearcoat=band(R.x+.48*R.y-.22,105.);
      base+=power*(.026*clearcoat*(.5+wash)+border*.042*glint);
      base+=((grain-.5)*.016)*(1.+power*gold);
      color=vec4(base,1.);
    }`,
    )
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    const vertices = [],
      corners = []
    for (let k = 0; k < 4; k++)
      for (let i = 0; i <= 12; i++) {
        const a = ((k + i / 12) * Math.PI) / 2
        corners.push([
          k === 0 || k === 3 ? 1 : -1,
          k < 2 ? 1 : -1,
          Math.cos(a),
          Math.sin(a),
        ])
      }
    function pt(i, f) {
      const [sx, sy, nx, ny] = corners[i % corners.length],
        r = 0.043
      const [inset, z, s, c] = f
      return [
        sx * (2 / 3 - r) + nx * (r - inset),
        sy * (1 - r) + ny * (r - inset),
        z,
        nx * s,
        ny * s,
        c,
      ]
    }
    function tri(side, ...pts) {
      for (const v of pts) vertices.push(...v, side)
    }
    const rings = [
      [0.004, 0.012, 0, 1],
      [0.001, 0.011, 0.7, 0.714],
      [0, 0.008, 1, 0],
      [0, -0.008, 1, 0],
      [0.001, -0.011, 0.7, -0.714],
      [0.004, -0.012, 0, -1],
    ]
    for (let i = 0; i < corners.length; i++) {
      for (const [k, f] of [
        [0, rings[0]],
        [1, rings.at(-1)],
      ]) {
        tri(k, [0, 0, f[1], 0, 0, f[3]], pt(i, f), pt(i + 1, f))
      }
      for (let j = 1; j < rings.length; j++) {
        const a = pt(i, rings[j - 1]),
          b = pt(i + 1, rings[j - 1]),
          c = pt(i, rings[j]),
          d = pt(i + 1, rings[j])
        tri(2, a, b, c)
        tri(2, c, b, d)
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW)
    for (let i = 0; i < 3; i++) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, i === 2 ? 1 : 3, gl.FLOAT, false, 28, 12 * i)
    }
    gl.enable(gl.DEPTH_TEST)
    const U = (name) => gl.getUniformLocation(program, name)
    const sources = []
    const textures = [
      'paper',
      'subject',
      'letter',
      'frontFoil',
      'backFoil',
    ].map((name, i) => {
      gl.uniform1i(U(name), i)
      const tex = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0 + i)
      gl.bindTexture(gl.TEXTURE_2D, tex)
      for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
        gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE)
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      )
      return tex
    })
    const angles = U('angles'),
      tilt = U('tilt'),
      time = U('clock'),
      power = U('power')
    render = (x, y, z, t) => {
      if (dirty) {
        ;[
          card.front,
          card.flowers,
          card.back,
          card.frontFoil,
          card.backFoil,
        ].forEach((img, i) => {
          if (img === sources[i]) return
          gl.activeTexture(gl.TEXTURE0 + i)
          gl.bindTexture(gl.TEXTURE_2D, textures[i])
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            img,
          )
          gl.generateMipmap(gl.TEXTURE_2D)
          sources[i] = img
        })
        dirty = false
      }
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform3f(angles, x, y, z)
      gl.uniform2f(tilt, Math.sin(y) * Math.sign(Math.cos(y)), Math.sin(x))
      gl.uniform1f(time, t)
      gl.uniform1f(power, card.power)
      gl.drawArrays(gl.TRIANGLES, 0, vertices.length / 7)
    }
  }
  function animate(now) {
    frame = 0
    if (
      disposed ||
      lost ||
      !card ||
      document.hidden ||
      recording ||
      !stage.clientWidth
    )
      return
    const dt = Math.min(0.064, Math.max(0.001, (now - prev) / 1000))
    prev = now
    const dest = flipped ? Math.PI : 0
    turnTime = Math.min(1, turnTime + dt / 0.66)
    turn =
      turnTime === 1
        ? dest
        : turnFrom +
          (dest - turnFrom) * turnTime * turnTime * (3 - 2 * turnTime)
    if (!paused) clock += dt
    const auto = drag || paused ? 0 : 1,
      s = 1 - Math.exp(-10.8 * dt)
    rx += (tx + auto * 0.058 * Math.sin(0.7854 * clock - 0.5) - rx) * s
    ry += (ty + auto * 0.144 * Math.cos(0.7854 * clock) - ry) * s
    render(rx, turn + ry, auto * 0.011 * Math.sin(0.7854 * clock), clock)
    if (
      !paused ||
      Math.abs(rx - tx) + Math.abs(ry - ty) > 0.0007 ||
      turn !== dest
    )
      wake()
  }
  function wake() {
    if (!frame && !lost && !disposed && card && !recording)
      frame = requestAnimationFrame(animate)
  }
  function size() {
    if (recording || lost) return
    const w = Math.round(
      Math.min(
        1000,
        stage.clientWidth * Math.max(window.devicePixelRatio, 1.65),
      ),
    )
    if (w && w !== canvas.width) {
      canvas.width = w
      canvas.height = Math.round(w * 1.5)
    }
    wake()
  }
  const observer = new ResizeObserver(size)
  on(document, 'visibilitychange', wake)
  try {
    init()
  } catch (err) {
    console.warn(err)
    fallback()
  }
  size()
  observer.observe(stage)
  return {
    flip,
    set(data) {
      card = data
      dirty = true
      sync()
      wake()
    },
    get dynamic() {
      return !lost
    },
    movie(t) {
      if (t == null) {
        recording = false
        size()
        wake()
        return
      }
      if (lost || document.hidden) throw Error('请保持花礼页面可见')
      if (!recording) {
        recording = true
        canvas.width = 800
        canvas.height = 1200
      }
      const ease = (x) => {
        const a = Math.max(0, Math.min(1, x))
        return a * a * (3 - 2 * a)
      }
      const rot = Math.PI * (ease((t - 2.5) / 1.05) + ease((t - 7.6) / 1.05))
      render(
        0.082 * Math.sin(0.7854 * t),
        rot + 0.25 * Math.cos(t * 1.33),
        0.022 * Math.sin(0.655 * t),
        t,
      )
      return canvas
    },
    destroy() {
      disposed = true
      eventScope.abort()
      observer.disconnect()
      cancelAnimationFrame(frame)
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
