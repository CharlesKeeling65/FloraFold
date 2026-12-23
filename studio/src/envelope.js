import { stationery, stationeryMark } from './letter-art.js'

// Masks share a top hinge at y=0. The flap overlaps the pocket by 40px at
// the point, so the inside and outside can be rotated independently in CSS.
const tau = 2 * Math.PI
const pocketShape = 'M0 0 L450 570 L900 0 V1350 H0Z'
const flapShape = 'M0 0 L450 610 L900 0Z'
const fold = 'M0 1350 L450 570 L900 1350'
const tones = [
  {
    shade: '#091b33',
    paper: '#133562',
    shine: '#305a7b',
    lining: '#284865',
    bright: '#fff0b1',
    dark: '#a4713e',
  },
  {
    shade: '#b4a2c3',
    paper: '#dfd6e9',
    shine: '#f8f1fc',
    lining: '#907fa9',
    bright: '#fffaf8',
    dark: '#6d4f88',
  },
  {
    shade: '#d8be96',
    paper: '#f4e3cc',
    shine: '#fff7eb',
    lining: '#ba775d',
    bright: '#fff2cd',
    dark: '#916238',
  },
]
function canvas(width, height) {
  const plate = document.createElement('canvas')
  plate.width = width
  plate.height = height
  return plate.getContext('2d')
}
function randomSource(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function gradient(c, from, to, ...colors) {
  const fill = c.createLinearGradient(...from, ...to)
  colors.forEach((v, i) => fill.addColorStop(i / (colors.length - 1), v))
  return fill
}
function stroke(c, path, width = 2) {
  c.lineWidth = width
  c.stroke(new Path2D(path))
}
function spot(c, x, y, r) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
}
function local(c, x, y, angle, size, draw) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size, size)
  draw()
  c.restore()
}
function gold(c, i) {
  const { dark, bright } = tones[i]
  const mid = i === 1 ? '#c2accc' : stationery[i].foil
  c.strokeStyle = c.fillStyle = gradient(
    c,
    [0, 40],
    [825, 292],
    dark,
    mid,
    bright,
    mid,
    dark,
    mid,
    bright,
    mid,
    dark,
  )
}
function bothSides(c, draw) {
  c.save()
  draw()
  c.translate(900, 0)
  c.scale(-1, 1)
  draw()
  c.restore()
}

let grain
function texture(c, i) {
  if (!grain) {
    const g = canvas(289, 289),
      n = g.canvas.width
    const rand = randomSource(73),
      data = g.createImageData(n, n)
    for (let p = 0; p < data.data.length; p += 4) {
      const a = rand() * 2 - 1
      const grey = a < 0 ? 17 : 255
      data.data[p] = data.data[p + 1] = data.data[p + 2] = grey
      data.data[p + 3] = Math.abs(a) * 32
    }
    g.putImageData(data, 0, 0)
    for (let j = 0; j < 360; j++) {
      const x = rand() * n,
        y = rand() * n
      g.strokeStyle = j % 3 ? '#39251223' : '#ffffff78'
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(x + 4, y - 3, x + 6 + rand() * 12, y + rand() * 14 - 7)
      g.stroke()
    }
    grain = g.canvas
  }
  c.save()
  c.globalAlpha = i === 0 ? 0.43 : 0.55
  c.fillStyle = c.createPattern(grain, 'repeat')
  c.fillRect(0, 0, c.canvas.width, c.canvas.height)
  c.restore()
}

function spark(c, x, y, r) {
  local(c, x, y, 0, r, () =>
    c.fill(
      new Path2D(
        'M0 -1 Q.12 -.12 .72 0 Q.12 .12 0 1 Q-.12 .12 -.72 0 Q-.12 -.12 0 -1',
      ),
    ),
  )
}
function night(c, flap) {
  const random = randomSource(501)
  gold(c, 0)
  if (flap) {
    local(c, 450, 0, 0, 1, () => {
      for (const r of [120, 135, 227, 235, 302]) {
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI)
        c.lineWidth = r === 227 ? 3 : 1.25
        c.stroke()
      }
      for (let j = 0; j <= 48; j++) {
        local(c, 0, 0, -Math.PI / 2 + (Math.PI * j) / 48, 1, () => {
          c.globalAlpha = j % 4 === 0 ? 1 : 0.6
          c.fill(
            new Path2D('M-2 140 L0 ' + (j % 4 === 0 ? 220 : 185) + ' L2 140Z'),
          )
          if (j % 4 === 0) spark(c, 0, 268, 19)
          else spot(c, 0, 268, 2)
        })
      }
      c.fillStyle = c.strokeStyle = gradient(
        c,
        [-100, -72],
        [60, 74],
        '#b87933',
        '#fee594',
        '#e9af59',
        '#fff6c3',
      )
      stationeryMark(c, 0, 0, 58, 54)
      stroke(c, 'M0 303 V389 M-9 332 L0 345 L9 332', 2)
      spark(c, 0, 389, 22)
    })
  } else {
    bothSides(c, () => {
      stroke(
        c,
        'M30 113 V1168 L124 1006 V819 L30 699 M30 678 L144 820 V923 M45 135 V653 L155 785',
      )
      stroke(c, 'M51 1184 V1278 H94 V1315 H319 M77 1151 V1264 H108 V1288 H340')
      spark(c, 124, 914, 21)
      spark(c, 30, 699, 16)
      stroke(c, 'M140 1193 L201 1219 L267 1154 L315 1168', 1)
      spark(c, 140, 1193, 15)
      spot(c, 201, 1219, 4)
      spark(c, 267, 1154, 18)
      spot(c, 315, 1168, 3.4)
    })
  }
  for (let n = 0; n < 120; n++) {
    const x = random() * 900,
      y = random() * (flap ? 470 : 1350)
    if (!flap && Math.abs(x - 450) < 258 && y > 769) continue
    if (flap && Math.hypot(x - 450, y) < 310) continue
    if (n % 10 === 0) spark(c, x, y, 10 + random() * 8)
    else spot(c, x, y, 0.85 + random() * 2.3)
  }
}

// A silver botanical engraving with four-petalled hydrangeas.
function lace(c, x, y, angle, size) {
  local(c, x, y, angle, size, () => {
    stroke(
      c,
      'M0 0 Q105 -70 210 -17 M20 -12 Q31 -52 85 -81 M111 -35 Q163 -80 196 -108',
      2.4,
    )
    for (const [u, v, a, k] of [
      [33, -19, 1.8, 0.75],
      [76, -32, 1.54, 0.93],
      [134, -34, 1.92, 1],
      [165, -30, 1.1, 0.78],
      [24, -24, 0.18, 0.67],
      [140, -61, 0.3, 0.85],
      [178, -89, 1.3, 0.52],
    ]) {
      local(c, u, v, a, k, () => {
        stroke(c, 'M0 0 Q-39 -40 0 -95 Q42 -53 0 0Z M0 0 V-90', 2.8)
        for (let n = 1; n < 5; n++) {
          const t = -12 * n
          stroke(c, 'M0 ' + t + ' l-14 -18 M0 ' + t + ' l14 -18', 1.3)
        }
      })
    }
    const rand = randomSource(11)
    for (let n = 0; n < 16; n++) {
      const a = 2.4 * n,
        d = 13 * Math.sqrt(n)
      const u = 70 + Math.cos(a) * d,
        v = -96 + Math.sin(a) * d
      const k = rand() * 0.45 + 0.85
      local(c, u, v, rand() * tau, k, () => {
        for (let j = 0; j < 4; j++) {
          c.rotate(tau / 4)
          c.fillStyle = gradient(
            c,
            [0, 0],
            [0, -18],
            '#8369a4',
            rand() < 0.5 ? '#c5b5df' : '#dec9e9',
            '#fffefa',
          )
          const petal = new Path2D(
            'M0 0 C-12 -9 -9 -20 -2 -18 C9 -22 11 -6 0 0Z',
          )
          c.fill(petal)
          c.lineWidth = 0.9
          c.stroke(petal)
        }
        c.fillStyle = '#fff7b6'
        spot(c, 0, 0, 2.8)
      })
    }
  })
}
function violet(c, flap) {
  gold(c, 1)
  if (flap) {
    bothSides(c, () => {
      stroke(
        c,
        'M48 28 C217 18 258 201 450 191 M40 32 C235 15 243 240 450 216',
        2.4,
      )
      lace(c, 420, 189, 3.22, 1.03)
      stroke(c, 'M275 196 Q321 336 450 353 M331 250 Q390 260 450 224', 2.1)
    })
    stationeryMark(c, 1, 450, 105, 60)
    spark(c, 450, 355, 18)
  } else {
    bothSides(c, () => {
      stroke(c, 'M37 125 V1240 Q37 1314 111 1314 H322 M57 149 V1082', 2)
      stroke(
        c,
        'M27 895 Q159 769 117 507 Q91 388 48 351 M60 705 Q210 611 116 468',
        1.75,
      )
      lace(c, 141, 804, -1.17, 0.85)
      lace(c, 65, 1280, -0.23, 1.06)
    })
  }
}
function willow(c, x, y, a, scale) {
  local(c, x, y, a, scale, () => {
    c.strokeStyle = '#775441'
    stroke(c, 'M0 0 Q115 -62 242 -85 T433 -184', 4)
    stroke(
      c,
      'M79 -38 Q162 -89 174 -148 M167 -68 Q230 -50 335 -109 M289 -95 Q326 -135 347 -197',
      2.4,
    )
    for (const [x, y, a, n] of [
      [94, -46, -0.4, 4],
      [120, -67, -0.85, 4],
      [184, -62, -0.22, 5],
      [272, -90, -0.55, 4],
      [317, -136, -1, 3],
      [379, -136, -0.74, 3],
    ]) {
      for (let j = 0; j < n; j++) {
        local(
          c,
          x + Math.cos(a) * 25 * j,
          y + Math.sin(a) * 25 * j,
          a,
          j % 2 ? 0.82 : 1,
          () => {
            const side = j % 2 ? 1 : -1
            c.scale(1, side)
            stroke(c, 'M0 0 L24 -36', 1.6)
            c.fillStyle = '#8e936e'
            c.fill(new Path2D('M0 0 Q15 -17 44 -4 Q24 5 0 0'))
            local(c, 24, -36, j * 0.44, j % 3 ? 0.82 : 1.15, () => {
              c.strokeStyle = '#bb74617c'
              for (let k = 0; k < 5; k++) {
                c.rotate(tau / 5)
                c.fillStyle = gradient(
                  c,
                  [0, 0],
                  [0, -22],
                  '#cb6853',
                  '#f3bfae',
                  '#fff8ee',
                )
                const petal = new Path2D(
                  'M0 0 C-12 -8 -11 -25 0 -21 C11 -24 14 -9 0 0Z',
                )
                c.fill(petal)
                c.lineWidth = 1
                c.stroke(petal)
              }
              c.fillStyle = '#af673e'
              spot(c, 0, 0, 3.1)
            })
          },
        )
      }
    }
  })
}
function apricot(c, flap) {
  gold(c, 2)
  if (flap) {
    const sun = gradient(c, [0, 12], [0, 300], '#d46d52cc', '#f8cfb4')
    c.fillStyle = sun
    spot(c, 450, 159, 121)
    c.beginPath()
    c.arc(450, 159, 131, 0, tau)
    c.lineWidth = 2
    c.stroke()
    willow(c, 788, 155, 3.58, 1.29)
  } else {
    const rand = randomSource(85)
    for (let i = 0; i < 3; i++) {
      const base = 1110 + i * 69
      c.fillStyle = gradient(
        c,
        [0, base - 99],
        [0, base + 99],
        '#6a877752',
        '#96a18607',
      )
      c.beginPath()
      c.moveTo(0, 1350)
      for (let x = 0; x <= 900; x += 6) {
        const y =
          base +
          67 * Math.sin((x + i * 48) * 0.016) -
          28 * Math.cos((x - 25 * i) * 0.03) +
          rand() * 6
        c.lineTo(x, y)
      }
      c.lineTo(900, 1350)
      c.fill()
    }
    willow(c, -23, 1262, -0.65, 0.94)
    willow(c, 962, 414, 2.31, 0.87)
  }
  for (const [x, y] of [
    [346, 313],
    [742, 143],
    [124, 737],
    [205, 859],
    [682, 1048],
    [798, 983],
    [717, 1205],
  ]) {
    local(c, x, y, x * 0.01, 1, () => {
      c.fillStyle = '#ce806687'
      c.fill(new Path2D('M0 0 Q-14 -9 -11 -24 Q7 -20 0 0'))
    })
  }
}

function address(c, i, recipient) {
  const serif = '"Songti SC","Noto Serif CJK SC","SimSun",serif'
  const name = String(recipient ?? '')
    .trim()
    .replace(/\s+/gu, ' ')
  const letters =
    typeof Intl.Segmenter === 'function'
      ? Array.from(
          new Intl.Segmenter('zh', { granularity: 'grapheme' }).segment(name),
          (s) => s.segment,
        )
      : Array.from(name)
  // A studio address has at most 16 characters. Keep complete graphemes
  // and move longer names to a second line, clear of both paper folds.
  if (letters.length > 16) letters.splice(15, Infinity, '…')
  c.save()
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  c.fillStyle = stationery[i].ink
  c.font = '73px ' + serif
  if (letters.length === 0) {
    c.fillText('亲启', 450, 934)
  } else if (letters.length <= 4) {
    const width = Math.min(244, c.measureText(name).width)
    c.fillText(name, 450 - 65, 932, width)
    c.font = '44px ' + serif
    c.fillText('亲启', 450 + width / 2 + 16, 941)
  } else {
    const mid =
      letters.length > 8 ? Math.ceil(letters.length / 2) : letters.length
    c.font = '48px ' + serif
    c.fillText(
      letters.slice(0, mid).join(''),
      450,
      mid === letters.length ? 891 : 848,
      285,
    )
    if (mid < letters.length)
      c.fillText(letters.slice(mid).join(''), 450, 914, 338)
    c.font = '37px ' + serif
    c.fillText('亲启', 450, 988)
  }
  c.restore()
  gold(c, i)
  stroke(c, 'M305 1052 H417 M483 1052 H595', 1.9)
  if (i === 0) spark(c, 450, 1052, 25)
  else stationeryMark(c, i, 450, 1052, 23)
  c.fillStyle = i === 0 ? '#ffe5ae' : tones[i].dark
  c.textAlign = 'center'
  c.font = '26px Georgia,"Times New Roman",serif'
  for (const [j, glyph] of Array.from('FLORAFOLD').entries())
    c.fillText(glyph, 450 + 29 * (j - 4), 1267)
}

function pocket(i, recipient) {
  const c = canvas(900, 1350)
  const { paper, shade, shine } = tones[i]
  c.clip(new Path2D(pocketShape))
  // Two wings and a folded bottom, each with its own grain lighting.
  c.fillStyle = gradient(c, [0, 180], [900, 630], paper, shade, paper, shade)
  c.fillRect(0, 0, 900, 1350)
  c.save()
  c.shadowColor = '#1609225a'
  c.shadowBlur = 24
  c.shadowOffsetX = 2
  c.shadowOffsetY = -7
  c.fillStyle = gradient(c, [280, 590], [760, 1420], shade, paper, shine, paper)
  c.fill(new Path2D(fold + 'Z'))
  c.restore()
  c.strokeStyle = '#ffffff66'
  stroke(c, fold, 3)
  c.strokeStyle = '#0000002d'
  stroke(c, 'M0 1347 L450 565 L900 1347', 2)
  gold(c, i)
  stroke(c, 'M0 17 L450 587 L900 17', 3)
  c.save()
  ;[night, violet, apricot][i](c, false)
  c.restore()
  texture(c, i)
  address(c, i, recipient)
  return c.canvas
}
function lining(c, i) {
  const colors = tones[i]
  c.fillStyle = gradient(
    c,
    [90, 0],
    [714, 595],
    colors.lining,
    i === 0 ? '#132b49' : colors.dark,
    colors.lining,
  )
  c.fillRect(0, 0, 900, 610)
  c.strokeStyle = c.fillStyle = colors.bright
  c.globalAlpha = 0.62
  for (let row = 0; row < 7; row++) {
    const y = 55 + 88 * row
    for (let x = 18 + (row % 2 ? 0 : 54); x < 900; x += 108) {
      if (Math.abs(x - 450) > 492 - 0.74 * y) continue
      local(c, x, y, Math.PI, 1, () => {
        stationeryMark(c, i, 0, 0, 31)
        stroke(c, 'M0 -44 L54 0 L0 44 L-54 0Z', 1.2)
        spot(c, 54, 0, 3.8)
      })
    }
  }
  c.globalAlpha = 1
}
function flap(i, inside) {
  const c = canvas(900, 610)
  const { shade, paper, shine } = tones[i]
  c.clip(new Path2D(flapShape))
  if (inside) lining(c, i)
  else {
    c.fillStyle = gradient(
      c,
      [357, -67],
      [613, 512],
      shine,
      paper,
      paper,
      shade,
    )
    c.fillRect(0, 0, 900, 610)
    ;[night, violet, apricot][i](c, true)
  }
  texture(c, i)
  gold(c, i)
  stroke(c, 'M0 -27 L450 583 L900 -27', 5)
  stroke(c, 'M0 -44 L450 566 L900 -44', 1.6)
  c.strokeStyle = '#ffffff74'
  stroke(c, flapShape, 3)
  return c.canvas
}

// A poured wax rim rises around a flatter stamped centre. Shade the
// surface gradient once, then the animation can lift a single bitmap.
function wax(i) {
  const c = canvas(320, 320),
    image = c.createImageData(320, 320)
  const rand = randomSource(192 + i)
  const height = new Float32Array(320 * 320)
  const rgb = stationery[i].seal
    .slice(1)
    .match(/../g)
    .map((v) => parseInt(v, 16))
  for (let y = -146; y <= 146; y++) {
    for (let x = -146; x <= 146; x++) {
      const r = Math.sqrt(x * x + y * y)
      if (r > 145) continue
      const a = Math.atan2(y, x) + i * 1.5
      const edge =
        130 +
        5 * Math.sin(3 * a) +
        4 * Math.cos(5 * a) +
        2 * Math.cos(8 * a + 0.6) +
        1.6 * Math.sin(13 * a)
      if (r >= edge) continue
      let z = 10 + 0.36 * Math.sin(x * 0.09) + 0.53 * Math.cos(y * 0.12)
      if (r > 81 && r < 91) z += 2.4 * Math.sin(((r - 81) * Math.PI) / 10) ** 2
      if (r > 92) {
        const t = (r - 92) / (edge - 92)
        z +=
          Math.sin(Math.PI * t) ** 0.7 *
            (12 + 2 * Math.cos(6 * a) + Math.sin(20 * a)) -
          9 * t ** 10
      }
      height[(160 + y) * 320 + 160 + x] = z + rand() * 0.12
    }
  }
  for (let p = 320; p < height.length - 320; p++) {
    if (!height[p]) {
      if (height[p - 320 * 7]) {
        image.data.set(
          [rgb[0] * 0.44, rgb[1] * 0.42, rgb[2] * 0.48, 255],
          4 * p,
        )
      }
      continue
    }
    const dx = (height[p - 1] - height[p + 1]) / 2,
      dy = (height[p - 320] - height[p + 320]) / 2
    const nz = 1 / Math.sqrt(1 + dx * dx + dy * dy)
    const diffuse = Math.max(0, (0.65 - 0.35 * dx - 0.67 * dy) * nz)
    const glint = Math.max(0, (0.903 - 0.205 * dx - 0.377 * dy) * nz) ** 40
    const rim = Math.max(0, (0.62 + 0.31 * dx + 0.72 * dy) * nz) ** 24
    const light = 0.39 + diffuse * 0.96
    for (let k = 0; k < 3; k++) {
      image.data[4 * p + k] = rgb[k] * light + glint * 184 + rim * 91
    }
    image.data[4 * p + 3] = 255
  }
  c.putImageData(image, 0, 0)
  c.strokeStyle = c.fillStyle = 'rgba(22,7,22,.56)'
  stationeryMark(c, i, 161, 162, 73)
  // stationeryMark draws in its own 200-unit local space.
  c.strokeStyle = c.fillStyle = gradient(
    c,
    [-72, -63],
    [79, 86],
    '#dd902c',
    '#fff6b7',
    '#d09b3c',
    '#fff5c7',
    '#e8a74c',
  )
  stationeryMark(c, i, 160, 159, 73)
  c.strokeStyle = c.fillStyle = gradient(
    c,
    [87, 87],
    [215, 244],
    '#b6753a',
    '#ffedaa',
    '#fff5c2',
    '#d79a41',
    '#ffe19d',
    '#c0863a',
  )
  c.beginPath()
  c.arc(160, 160, 85, 0, tau)
  c.lineWidth = 1.7
  c.stroke()
  for (let j = 0; j < 128; j++) {
    const a = rand() * tau,
      r = rand() * 18 + 98
    spot(c, 160 + r * Math.cos(a), 160 + r * Math.sin(a), rand() * 1.58)
  }
  return c.canvas
}
export function envelopePlates(paperIndex, recipient) {
  const i = Number.isInteger(paperIndex) && paperIndex >= 0 ? paperIndex % 3 : 0
  return {
    pocket: pocket(i, recipient),
    flap: flap(i, false),
    liner: flap(i, true),
    wax: wax(i),
  }
}
