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
  // Paper is measured in a 900 x 1350 plane. The crease is the upper edge.
  // The flap pivots about X towards the eye, revealing the lining on its back.
  // Map narrow strips by their projected depth, retaining a single sharp plate
  // in the two resting poses. Live playback and the recorder share the path.
  const envelope = root.querySelector('.fg-envelope')
  const again = root.querySelector('[data-reseal]')
  const seconds = 2.4,
    lead = 0.5
  let mail = '',
    time = 0,
    insert
  // Until the print slides free it stays flat. Transfer it just once from GL.
  function tuckIn(t) {
    if (lost || (insert && insert.width === canvas.width)) return
    render(0, 0, 0, t)
    insert = document.createElement('canvas')
    insert.width = canvas.width
    insert.height = canvas.height
    insert.getContext('2d').drawImage(canvas, 0, 0)
  }
  function ease(v) {
    const a = Math.max(0, Math.min(1, v))
    return a * a * (3 - 2 * a)
  }
  function hinge(g, wrap, angle) {
    const depth = Math.sin(angle),
      slope = Math.cos(angle)
    const k = 1 / (1 - (610 * depth) / 2140)
    const tip = 610 * slope * k
    const face = slope > 0 ? wrap.flap : wrap.liner
    if (Math.abs(tip) < 1) return
    g.save()
    if (slope > 0) {
      g.save()
      // The shadow retreats from the card as the lid passes vertical.
      const shift = 12 + depth * 110
      g.fillStyle = 'rgba(18,9,7,' + 0.24 * slope + ')'
      g.shadowColor = '#190f16a6'
      g.shadowBlur = ((11 + depth * 63) * envelope.width) / 900
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(450 + depth * 39, tip + shift)
      g.lineTo(900, 0)
      g.fill()
      g.restore()
    }
    if (slope < 0) g.scale(1, -1)
    if (depth < 0.01) g.drawImage(face, 0, 0)
    else {
      const project = (y) => (Math.abs(slope) * y) / (1 - (y * depth) / 2140)
      const step = 10
      for (let y = 0; y < 610; y += step) {
        const row = project(y)
        const width = 900 / (1 - ((y + step / 2) * depth) / 2140)
        g.drawImage(
          face,
          0,
          y,
          900,
          step,
          (900 - width) / 2,
          row,
          width,
          project(y + step) - row + 1.2,
        )
      }
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(450, Math.abs(tip))
      g.lineTo(900, 0)
      g.closePath()
      const falloff = g.createLinearGradient(0, 0, 0, Math.abs(tip))
      falloff.addColorStop(0, 'rgba(32,16,28,' + 0.38 * depth + ')')
      falloff.addColorStop(1, 'rgba(255,238,184,' + 0.24 * depth + ')')
      g.fillStyle = falloff
      g.fill()
    }
    g.restore()
  }
  function opening(t) {
    const wrap = card.wrap
    tuckIn(recording ? 0 : clock)
    if (envelope.width !== canvas.width || envelope.height !== canvas.height) {
      envelope.width = canvas.width
      envelope.height = canvas.height
    }
    const g = envelope.getContext('2d')
    const r = envelope.width / 900
    g.setTransform(r, 0, 0, r, 0, 0)
    g.clearRect(0, 0, 900, 1351)
    const tween = (start, end) => ease((t - start) / (end - start))
    const peel = tween(0, 0.52)
    const pull = tween(0.26, 1.13)
    const drop = tween(1.27, 2.14)
    const angle = Math.PI * tween(0.38, 1.22)
    const scale = 0.858 - 0.234 * pull
    const top = 96 + pull * 350 + drop * 1340
    const origin = () => {
      g.translate(450 * (1 - scale), top)
      g.scale(scale, scale)
    }
    g.save()
    origin()
    g.fillStyle = card.desk
    g.fillRect(1, 1, 898, 1348)
    g.drawImage(wrap.liner, 0, 0)
    if (angle > Math.PI / 2) hinge(g, wrap, angle)
    g.restore()
    // A flat card is tucked behind the pocket. The upper corners clear the
    // crease first. Only let the card tilt once its bottom clears the pocket.
    if (t > 0.38) {
      const lift = tween(1.04, 1.76)
      const settle = tween(1.62, seconds)
      const cy =
        (96 + pull * 350 + scale * 675) * (1 - lift) + 540 * lift + 135 * settle
      const size = ((scale * 0.933) / 0.874) * (1 - settle) + settle
      g.save()
      g.translate(450, cy)
      g.rotate(-0.048 * lift * (1 - settle))
      g.scale(size, size)
      if (lost) {
        g.beginPath()
        if (g.roundRect) g.roundRect(-393.3, -589.95, 786.6, 1179.9, 26)
        else g.rect(-393.3, -589.95, 786.6, 1179.9)
        g.clip()
        g.drawImage(still, -393.3, -589.95, 786.6, 1179.9)
      } else g.drawImage(insert, -450, -675, 900, 1350)
      g.restore()
    }
    g.save()
    origin()
    g.drawImage(wrap.pocket, 0, 0)
    if (angle <= Math.PI / 2) hinge(g, wrap, angle)
    if (peel < 1) {
      g.save()
      const pop = Math.sin(peel * Math.PI)
      g.translate(450 + 45 * peel, 585 - 135 * peel)
      g.rotate(-peel * 0.28)
      g.scale(1 + 0.18 * pop, 1 + 0.18 * pop)
      g.globalAlpha = 1 - tween(0.24, 0.52)
      g.shadowColor = '#0a051599'
      g.shadowOffsetY = (8 + 36 * pop) * r
      g.shadowBlur = (11 + 32 * pop) * r
      g.drawImage(wrap.wax, -160, -160)
      g.restore()
    }
    g.restore()
    // The envelope recedes below the reader, out of the light. Feather its
    // trailing edge before it crosses the lower limit of the portrait canvas.
    if (drop > 0 && drop < 1) {
      const edge = g.createLinearGradient(0, 1110, 0, 1348)
      edge.addColorStop(0, '#000')
      edge.addColorStop(1, 'rgba(0,0,0,' + (1 - tween(1.27, 1.41)) + ')')
      g.save()
      g.globalCompositeOperation = 'destination-in'
      g.fillStyle = edge
      g.fillRect(0, 0, 900, 1350)
      g.restore()
    }
    return envelope
  }
  function seal() {
    if (recording || !card) return
    drag = null
    time = tx = ty = rx = ry = turn = 0
    turnTime = 1
    flipped = false
    mail = card.wrap ? 'sealed' : ''
    sync()
    wake()
  }
  function unseal() {
    // A second tap skips the rest. The reader decides when to flip.
    if (reduced.matches || paused || mail === 'opening') mail = ''
    else {
      mail = 'opening'
      prev = performance.now()
    }
    sync()
    wake()
  }
  function sync() {
    const sealed = mail === 'sealed'
    const action = sealed ? '拆开花信' : '跳过动画'
    if (mail) stage.dataset.mail = mail
    else delete stage.dataset.mail
    envelope.hidden = !mail
    if (!mail) insert = null
    again.hidden = !!mail || !card?.wrap
    stage.setAttribute(
      'aria-label',
      mail
        ? action
        : (flipped ? card?.backText : card?.frontText) +
            (flipped ? '，点按查看正面' : '，点按阅读寄语'),
    )
    flipButton.lastElementChild.textContent = mail
      ? action
      : flipped
        ? '看正面'
        : '读寄语'
    playButton.lastElementChild.textContent = paused ? '播放' : '暂停'
    playButton.firstElementChild.innerHTML = paused ? playIcon : pauseIcon
    playButton.hidden = lost || !!mail
    notice.textContent = mail
      ? sealed
        ? '轻点火漆或向上滑动'
        : '正在展开花信'
      : lost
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
    if (mail && !arguments.length) return unseal()
    mail = ''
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
    if (drag && mail === 'sealed') time = 0
    drag = null
    tx = ty = 0
    wake()
  }
  const eventScope = new AbortController()
  const on = (el, name, fn) =>
    el.addEventListener(name, fn, { signal: eventScope.signal })
  on(again, 'click', seal)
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
      if (mail) {
        if (mail === 'sealed' && !reduced.matches && !paused) {
          time = Math.max(0, clamp(-y / (b.height * 0.27))) * 0.65
          wake()
        }
        return
      }
      ty = clamp(x / (b.width * 0.39)) * 0.61
      tx = clamp(y / (b.height * 0.34)) * 0.36
    } else if (!mail && !drag && e.pointerType === 'mouse' && !paused) {
      ty = clamp(((e.clientX - b.left) / b.width) * 2 - 1) * 0.37
      tx = clamp(((e.clientY - b.top) / b.height) * 2 - 1) * 0.26
    }
    wake()
  })
  on(stage, 'pointerup', (e) => {
    if (drag?.id !== e.pointerId) return
    if (
      (mail === 'sealed' && drag.y - e.clientY > 30) ||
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
        [1, rings[rings.length - 1]],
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
      (lost && !mail) ||
      !card ||
      document.hidden ||
      recording ||
      !stage.clientWidth
    )
      return
    const dt = Math.min(0.064, Math.max(0.001, (now - prev) / 1000))
    prev = now
    if (mail) {
      if (mail === 'opening') time += dt
      if (
        time < seconds &&
        !(mail === 'opening' && (paused || reduced.matches))
      ) {
        opening(time)
        if (mail === 'opening') wake()
        return
      }
      mail = ''
      sync()
      if (lost) return
    }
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
    if (!frame && (!lost || mail) && !disposed && card && !recording)
      frame = requestAnimationFrame(animate)
  }
  function size() {
    if (recording) return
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
    seal,
    set(data) {
      const first = !card
      card = data
      dirty = true
      insert = null
      if (first && card.wrap) return seal()
      sync()
      wake()
    },
    get dynamic() {
      return !lost
    },
    get duration() {
      return 9.6 + (card.wrap ? seconds + lead : 0)
    },
    movie(t) {
      if (t == null) {
        recording = false
        sync()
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
      if (card.wrap) {
        t -= seconds + lead
        if (t < 0) {
          stage.dataset.mail = 'opening'
          envelope.hidden = false
          return opening(Math.max(0, t + seconds))
        }
        if (!envelope.hidden) {
          insert = null
          delete stage.dataset.mail
          envelope.hidden = true
        }
      }
      const rot = Math.PI * (ease((t - 2.5) / 1.05) + ease((t - 7.6) / 1.05))
      render(
        0.082 * Math.sin(0.7854 * t),
        rot + 0.25 * Math.cos(t * 1.33) * ease(t / 0.45),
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
