// Paper, spot foil, and the photographed subject are separate printing plates.
import { stationery, artFrame } from './letter-art.js'
const classicPapers = [
  {
    name: '青金',
    ink: '#ffebbc',
    foil: '#ecce8e',
    edge: '#0c2039',
    base: '#153659',
    light: '#6088ab',
    desk: '#243e59',
  },
  {
    name: '藤雾',
    ink: '#fff5eb',
    foil: '#f5d7ae',
    edge: '#372e51',
    base: '#514471',
    light: '#b1a1c8',
    desk: '#504865',
  },
  {
    name: '松露',
    ink: '#ffeed4',
    foil: '#f0ce95',
    edge: '#153a35',
    base: '#214c44',
    light: '#92a798',
    desk: '#33514e',
  },
  {
    name: '月白',
    ink: '#47382c',
    foil: '#94632e',
    edge: '#ede2cc',
    base: '#f7f0df',
    light: '#fffdf9',
    desk: '#9e8975',
  },
  {
    name: '蔷薇',
    ink: '#fff2d7',
    foil: '#f3cb99',
    edge: '#532939',
    base: '#804352',
    light: '#d59b96',
    desk: '#774454',
  },
]
export const papers = [...stationery, ...classicPapers]
export const scenes = {
  1: {
    title: '晴日来信',
    paper: 0,
    zoom: 3.5,
    to: '小满',
    from: '阿晴',
    text: '把今天最蓝的一小片天，\n和窗台上刚开的花，\n一起寄给你。',
    pick: '奶油黄玫瑰',
  },
  4: {
    title: '紫色的午后',
    paper: 1,
    zoom: 4,
    to: '安安',
    from: '小禾',
    text: '上次见面，绣球还没开。\n这次，换我带着花去找你。',
    pick: '铁线莲',
  },
  5: {
    title: '春天的第一枝',
    paper: 2,
    zoom: 3.5,
    to: '妈妈',
    from: '念念',
    text: '你总在门口留一盏灯。\n这次回家，我想带一束春天，\n放在那盏灯旁边。',
    pick: '河内洋牡丹',
  },
}
export function initialLetter(scene, title, demo = false) {
  const preset = scenes[scene] || {}
  return {
    title: Array.from(title && title !== '未命名花束' ? title : '送你一束花')
      .slice(0, 16)
      .join(''),
    paper: preset.paper ?? 0,
    envelope: true,
    power: 0.82,
    plain: false,
    zoom: preset.zoom || 3,
    to: '',
    from: '',
    text: '',
    ...(demo ? preset : {}),
  }
}
export function plate() {
  const c = document.createElement('canvas')
  c.width = 1200
  c.height = 1800
  return c
}
export async function photo(source) {
  const src = await source
  if (!src) throw Error('无法生成照片')
  const im = new Image()
  const url = src instanceof Blob ? URL.createObjectURL(src) : null
  try {
    im.src = url || src
    await im.decode()
    return im
  } finally {
    if (url) URL.revokeObjectURL(url)
  }
}
export function nearest(points, x, y, aspect) {
  return points.reduce((a, p) => {
    const score = (q) => Math.hypot((q.u - x) * aspect, q.v - y)
    return !a || score(p) < score(a) ? p : a
  }, null)
}
export function choose(points, letter) {
  if (!points.length || points[0].tracked) return points[0]
  const match = points.filter((q) => q.name.includes(letter.pick))
  if (match.length) return nearest(match, 0.5, 0.43, 0.75)
  return points[0]
}
const serif = '"Songti SC","Noto Serif CJK SC","SimSun",serif'
const latin = 'Baskerville,"Times New Roman",serif'
const segments =
  typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh', { granularity: 'grapheme' })
    : null
const chars = (t) =>
  segments ? Array.from(segments.segment(t), (s) => s.segment) : Array.from(t)
export function linesFor(text, fits) {
  const lines = []
  for (const row of text.replace(/\r/g, '').split('\n')) {
    let line = ''
    for (const letter of chars(row)) {
      if (line && !fits(line + letter)) {
        lines.push(line)
        line = ''
      }
      line += letter
    }
    lines.push(line)
  }
  return lines
}
function print(
  ctx,
  text,
  x,
  y,
  size,
  width,
  align = 'center',
  family = serif,
  space = 0,
) {
  ctx.font = size + 'px ' + family
  ctx.textAlign = align
  ctx.textBaseline = 'middle'
  ctx.letterSpacing = space + 'px'
  ctx.fillText(text, x, y, width)
  ctx.letterSpacing = '0px'
}
function message(ctx, text) {
  for (let size = 52; size >= 30; size -= 2) {
    ctx.font = size + 'px ' + serif
    const lines = linesFor(text, (s) => ctx.measureText(s).width <= 900)
    if (lines.length * size * 1.52 <= 500) return { size, lines }
  }
  return null
}
function cardBase(p, reverse = false) {
  const art = plate(),
    mask = plate(),
    ctx = art.getContext('2d'),
    foil = mask.getContext('2d')
  foil.fillStyle = '#000'
  foil.fillRect(0, 0, 1200, 1800)
  const gradient = ctx.createRadialGradient(
    560,
    reverse ? 120 : 660,
    45,
    580,
    750,
    1110,
  )
  gradient.addColorStop(0, p.light)
  gradient.addColorStop(reverse ? 0.45 : 0.72, p.base)
  gradient.addColorStop(1, p.edge)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1200, 1800)
  const metal = ctx.createLinearGradient(0, 0, 1100, 1600)
  ;[p.foil, p.ink, p.foil, p.ink, p.foil].forEach((v, i) =>
    metal.addColorStop(i * 0.25, v),
  )
  function stamp(draw, amount = 1) {
    for (const c of [ctx, foil]) {
      c.save()
      c.strokeStyle = c.fillStyle = c === foil ? '#fff' : metal
      c.globalAlpha = amount
      c.lineWidth = 2
      c.lineCap = 'round'
      c.lineJoin = 'round'
      draw(c)
      c.restore()
    }
  }
  return { art, mask, ctx, stamp }
}
function star(c, x, y, r) {
  c.beginPath()
  c.moveTo(x, y - r)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5,
      b = a + Math.PI * 0.5
    c.quadraticCurveTo(
      x + (Math.sin(a) + Math.sin(b)) * r * 0.095,
      y - (Math.cos(a) + Math.cos(b)) * r * 0.095,
      x + Math.sin(b) * r,
      y - Math.cos(b) * r,
    )
  }
  c.fill()
}
function blossom(c, x, y, r) {
  c.save()
  c.translate(x, y)
  c.scale(r / 30, r / 30)
  c.lineWidth = 2.4
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4)
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-20, -40, 20, -40, 0, 0)
    c.stroke()
  }
  c.beginPath()
  c.arc(0, 0, 4.5, 0, 2 * Math.PI)
  c.fill()
  c.restore()
}
function sprig(c, x, y, angle, scale) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(scale, Math.abs(scale))
  c.beginPath()
  c.moveTo(0, 0)
  c.quadraticCurveTo(10, -88, 70, -164)
  c.stroke()
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.6) / 8,
      x = 20 * t + 50 * t * t,
      y = -176 * t + 12 * t * t
    c.save()
    c.translate(x, y)
    c.rotate(0.18 + t * 0.46 + (i % 2 ? 0.76 : -0.76))
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(15, -22, 0, -43 + i * 2)
    c.quadraticCurveTo(-8, -17, 0, 0)
    c.fill()
    c.restore()
  }
  c.beginPath()
  c.ellipse(72, -168, 6, 10, 0.72, 0, Math.PI * 2)
  c.fill()
  c.restore()
}
function frame(stamp) {
  stamp((c) => {
    c.lineWidth = 3
    c.beginPath()
    c.roundRect(29, 29, 1142, 1742, 32)
    c.stroke()
    c.lineWidth = 1.5
    c.beginPath()
    c.roundRect(41, 41, 1118, 1718, 24)
    c.stroke()
    for (const x of [1, -1])
      for (const y of [1, -1]) {
        c.save()
        c.translate(x === 1 ? 0 : 1200, y === 1 ? 0 : 1800)
        c.scale(x, y)
        c.lineWidth = 2.2
        c.beginPath()
        c.moveTo(42, 222)
        c.bezierCurveTo(42, 73, 75, 42, 222, 42)
        c.stroke()
        star(c, 68, 68, 18)
        c.restore()
      }
    for (const x of [39, 1161]) {
      star(c, x, 900, 20)
      for (const y of [856, 944]) star(c, x, y, 8)
    }
  })
}
function orbit(stamp) {
  stamp((c) => {
    c.translate(600, 712)
    for (const r of [496, 507, 539]) {
      c.beginPath()
      c.arc(0, 0, r, 0, Math.PI * 2)
      c.stroke()
    }
    for (let i = 0; i < 216; i++) {
      c.rotate(Math.PI / 108)
      const r = i % 9 === 0 ? 449 : i % 3 === 0 ? 477 : 489
      c.beginPath()
      c.moveTo(0, r)
      c.lineTo(0, 496)
      c.stroke()
    }
  }, 0.36)
  stamp((c) => {
    for (const [x, y, r] of [
      [224, 314, 32],
      [976, 313, 20],
      [1009, 1034, 23],
      [151, 1156, 31],
      [218, 1200, 11],
      [810, 189, 13],
      [795, 1336, 24],
      [363, 1240, 19],
      [291, 239, 9],
      [1045, 402, 13],
    ])
      star(c, x, y, r)
    for (let i = 1; i <= 76; i++) {
      const a = i * 2.4,
        r = 310 + 220 * (0.5 + 0.5 * Math.sin(221 * i))
      c.beginPath()
      c.arc(
        600 + Math.cos(a) * r,
        753 + Math.sin(a) * r * 1.08,
        (i % 4) + 1,
        0,
        2 * Math.PI,
      )
      c.fill()
    }
  }, 0.9)
}
function header(stamp) {
  stamp((c) => {
    print(c, 'F L O R A', 448, 105, 31, 190, 'center', latin, 2)
    blossom(c, 600, 105, 35)
    print(c, 'F O L D', 752, 105, 31, 190, 'center', latin, 2)
  })
}
export function frontPrint(d, shot, subject, previous) {
  const p = papers[d.paper]
  const { art, mask, ctx, stamp } = cardBase(p)
  const composite = !d.plain && !!subject
  const flowers = previous?.composite === composite ? previous : plate()
  flowers.composite = composite
  const themed = d.paper < stationery.length
  if (themed) artFrame({ ctx, stamp }, d.paper)
  else {
    frame(stamp)
    header(stamp)
  }
  const square = shot.width === shot.height
  if (d.plain || !subject) {
    const w = 1020,
      h = square ? 1020 : 1360,
      y = 835 - h / 2
    if (square && !themed) orbit(stamp)
    ctx.save()
    const ctxPath = new Path2D()
    ctxPath.roundRect(90, y, w, h, [110, 110, 12, 12])
    ctx.clip(ctxPath)
    const foil = mask.getContext('2d')
    foil.fillStyle = '#000'
    foil.fill(ctxPath)
    ctx.drawImage(shot, 90, y, w, h)
    ctx.restore()
    stamp((c) => {
      c.lineWidth = 3
      c.beginPath()
      c.roundRect(83, y - 7, w + 14, h + 14, [117, 117, 19, 19])
      c.stroke()
    })
  } else {
    if (!themed) orbit(stamp)
    const w = square ? 1120 : 1062,
      h = (w * subject.height) / subject.width
    if (flowers !== previous) {
      const img = flowers.getContext('2d')
      img.shadowBlur = 36
      img.shadowColor = 'rgba(15,10,27,.25)'
      img.shadowOffsetY = 20
      img.drawImage(subject, (1200 - w) / 2, 835 - h / 2, w, h)
    }
    if (!themed)
      stamp((c) => {
        sprig(c, 165, 1490, -0.56, 1.28)
        sprig(c, 1035, 1490, 0.56, -1.28)
        c.beginPath()
        c.moveTo(153, 1485)
        c.quadraticCurveTo(175, 1450, 240, 1442)
        c.stroke()
        c.beginPath()
        c.moveTo(1047, 1485)
        c.quadraticCurveTo(1025, 1450, 960, 1442)
        c.stroke()
      }, 0.81)
  }
  ctx.fillStyle = p.ink
  print(ctx, d.title || '花信', 600, 1610, 72, 925, 'center', serif, 11)
  if (!themed)
    stamp((c) => {
      c.beginPath()
      c.moveTo(410, 1700)
      c.lineTo(552, 1700)
      c.moveTo(648, 1700)
      c.lineTo(790, 1700)
      c.stroke()
      star(c, 600, 1700, 25)
      star(c, 560, 1700, 7)
      star(c, 640, 1700, 7)
    })
  return { front: art, frontFoil: mask, flowers }
}
// The card's window is wider than the square close-up sensor. When a
// flower sits near the top/bottom of the source, keep it in the window.
export function windowTop(v, zoom, aspect) {
  const span = aspect / zoom
  const middle = Math.min(1 - span / 2, Math.max(span / 2, v))
  return Math.min(
    1 - 681 / 1014,
    Math.max(0, 0.5 + (v - middle) / span - 681 / 2028),
  )
}
export function backPrint(d, macro, point, aspect) {
  const p = papers[d.paper]
  const { art, mask, ctx, stamp } = cardBase(p, true)
  const themed = d.paper < stationery.length
  if (themed) artFrame({ ctx, stamp }, d.paper, true)
  else frame(stamp)
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(93, 95, 1014, 681, [80, 80, 10, 10])
  ctx.clip()
  const w = macro.width,
    h = Math.min(macro.height, (w * 681) / 1014)
  ctx.drawImage(
    macro,
    0,
    macro.height * windowTop(point.v, d.zoom, aspect),
    w,
    h,
    93,
    95,
    1014,
    681,
  )
  ctx.restore()
  stamp((c) => {
    c.lineWidth = 3
    c.beginPath()
    c.roundRect(85, 87, 1030, 697, [88, 88, 16, 16])
    c.stroke()
    if (themed) return
    c.beginPath()
    c.moveTo(145, 840)
    c.lineTo(523, 840)
    c.moveTo(677, 840)
    c.lineTo(1055, 840)
    c.stroke()
    blossom(c, 600, 840, 39)
    star(c, 534, 840, 10)
    star(c, 666, 840, 10)
    sprig(c, 139, 1688, 0.39, 0.94)
  })
  ctx.fillStyle = p.ink
  const msg = message(ctx, d.text.trim())
  print(ctx, d.to ? '致  ' + d.to : '致你', 140, 961, 54, 880, 'left')
  if (msg) {
    const { size, lines } = msg
    lines.forEach((line, i) =>
      print(ctx, line, 142, 1070 + i * size * 1.52, size, 916, 'left'),
    )
  }
  ctx.fillStyle = p.ink
  if (d.from) print(ctx, '—  ' + d.from, 1055, 1618, 48, 758, 'right')
  else stamp((c) => star(c, 1032, 1618, 25))
  return { back: art, backFoil: mask, valid: !!msg }
}
export function printPair(card) {
  const c = plate()
  c.width = 2640
  c.height = 2000
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, c.width, c.height)
  grad.addColorStop(0, card.desk)
  grad.addColorStop(1, '#171821')
  g.fillStyle = grad
  g.fillRect(0, 0, c.width, c.height)
  for (const [side, x] of [
    [card.front, 80],
    [card.back, 1360],
  ]) {
    g.save()
    g.shadowColor = '#06050965'
    g.shadowBlur = 50
    g.shadowOffsetY = 25
    g.fillStyle = card.desk
    g.beginPath()
    g.roundRect(x, 100, 1200, 1800, 39)
    g.fill()
    g.shadowColor = 'transparent'
    g.clip()
    g.drawImage(side, x, 100)
    if (side === card.front) g.drawImage(card.flowers, x, 100)
    g.restore()
  }
  return c
}
