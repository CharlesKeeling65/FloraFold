// Each design has two printing plates: the pigment below the photograph
// and a sparse metallic overprint. No downloaded textures or fonts.
export const stationery = [
  {
    name: '金晷',
    ink: '#ffe6aa',
    foil: '#e2b564',
    edge: '#08152b',
    base: '#0c2749',
    light: '#4182a5',
    desk: '#293f56',
    seal: '#23476a',
  },
  {
    name: '藤笺',
    ink: '#433251',
    foil: '#8f7ea5',
    edge: '#d9cfe5',
    base: '#eeeaf7',
    light: '#fffdf9',
    desk: '#716681',
    seal: '#8b689f',
  },
  {
    name: '雪柳',
    ink: '#46302a',
    foil: '#ac8051',
    edge: '#ecd9bb',
    base: '#fbf1db',
    light: '#fffdf5',
    desk: '#8d7460',
    seal: '#aa4337',
  },
]

const tau = Math.PI * 2
const chooseSeed = (seed) => () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
function line(c, d) {
  c.stroke(new Path2D(d))
}
function oval(c, x, y, r, b = r, a = 0, outline = false) {
  c.beginPath()
  c.ellipse(x, y, r, b, a, 0, tau)
  if (outline) c.stroke()
  else c.fill()
}
function at(c, x, y, sx, sy, draw) {
  c.save()
  c.translate(x, y)
  c.scale(sx, sy)
  draw(c)
  c.restore()
}
function glint(c, x, y, r) {
  at(c, x, y, r, r, () => {
    c.fill(
      new Path2D(
        'M0 -1 Q.08 -.1 .68 0 Q.08 .1 0 1 Q-.08 .1 -.68 0 Q-.08 -.1 0 -1',
      ),
    )
  })
}
// Stamp at arbitrary resolution, including small wax impressions.
export function stationeryMark(c, index, x, y, r) {
  at(c, x, y, r / 100, r / 100, () => {
    c.lineWidth = 4.2
    c.lineCap = 'round'
    c.lineJoin = 'round'
    if (index === 0) {
      for (let i = 0; i < 24; i++) {
        c.rotate(tau / 24)
        if (i % 3 === 2) c.fill(new Path2D('M-7 -44 L0 -97 L7 -44Z'))
        else line(c, 'M0 -45 V-70')
      }
      oval(c, 0, 0, 35, 35, 0, true)
      glint(c, 0, 0, 28)
    } else if (index === 1) {
      c.rotate(0.55)
      for (let i = 0; i < 4; i++) {
        line(
          c,
          'M0 -14 C-46 -28 -56 -92 -20 -87 Q-4 -95 10 -83 C59 -90 42 -28 0 -14 Z M0 -14 Q-5 -31 3 -59 M0 -14 Q0 -25 17 -40',
        )
        c.rotate(tau / 4)
      }
      oval(c, 0, 0, 8)
    } else {
      line(c, 'M-47 74 Q-6 30 43 -86 M2 4 Q16 -2 44 -4 M-23 43 Q-32 25 -39 5')
      c.fill(
        new Path2D(
          'M-9 29 Q20 -6 82 18 Q43 35 -9 29 M-41 64 Q-88 32 -83 -10 Q-48 6 -41 64 M15 -32 Q38 -71 88 -47 Q47 -25 15 -32',
        ),
      )
      at(c, -27, -34, 0.85, 0.85, () => {
        for (let i = 0; i < 5; i++) {
          c.rotate(tau / 5)
          line(c, 'M-4 -10 C-56 -65 42 -73 4 -10')
        }
        oval(c, 0, 0, 7)
      })
    }
  })
}
function brand(c) {
  c.font = '32px Baskerville,"Times New Roman",serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  const text = 'FLORAFOLD'
  for (let i = 0; i < text.length; i++)
    c.fillText(text[i], 600 + (i - 4) * 34, 96)
}

let paperGrain
function fibres(c, opacity) {
  if (!paperGrain) {
    const tile = document.createElement('canvas')
    const n = (tile.width = tile.height = 360)
    const g = tile.getContext('2d'),
      data = g.createImageData(n, n)
    const random = chooseSeed(21)
    for (let i = 0; i < data.data.length; i += 4) {
      const grain = random() * 2 - 1
      data.data[i] = data.data[i + 1] = data.data[i + 2] = grain < 0 ? 40 : 255
      data.data[i + 3] = Math.round(34 * Math.abs(grain))
    }
    g.putImageData(data, 0, 0)
    for (let i = 0; i < 640; i++) {
      const x = random() * n,
        y = random() * n,
        a = random() * tau
      g.strokeStyle = i % 2 ? '#42260417' : '#ffffff66'
      g.beginPath()
      g.moveTo(x, y)
      g.quadraticCurveTo(
        x + 5 * Math.cos(a),
        y + 6 * Math.sin(a),
        x + 13 * Math.cos(a),
        y + 14 * Math.sin(a),
      )
      g.stroke()
    }
    paperGrain = tile
  }
  c.save()
  c.globalAlpha = opacity
  c.fillStyle = c.createPattern(paperGrain, 'repeat')
  c.fillRect(0, 0, 1200, 1800)
  c.restore()
}
function twilight(c, stamp, back) {
  const rand = chooseSeed(back ? 788 : 127)
  stamp((g) => {
    g.lineWidth = 3
    line(g, 'M30 153 L153 30 H1047 L1170 153 V1647 L1047 1770 H153 L30 1647Z')
    g.lineWidth = 1.3
    line(g, 'M50 157 L157 50 H1043 L1150 157 V1643 L1043 1750 H157 L50 1643Z')
    for (const x of [1, -1])
      for (const y of [1, -1]) {
        at(g, x > 0 ? 0 : 1200, y > 0 ? 0 : 1800, x, y, () => {
          g.lineWidth = 2.2
          line(g, 'M31 210 V62 H62 V31 H210 M57 208 V84 H84 V57 H208')
          g.fill(new Path2D('M36 37 H53 L36 54Z'))
          g.fill(new Path2D('M39 255 L30 188 H48Z'))
          g.fill(new Path2D('M255 39 L188 30 V48Z'))
        })
      }
    for (const x of [40, 1160]) {
      at(g, x, 900, 1, 1, () => {
        g.fill(new Path2D('M0 -92 L14 0 L0 92 L-14 0Z'))
      })
    }
  }, 0.92)
  if (back) {
    stamp((g) => {
      line(g, 'M102 846 H510 M690 846 H1098 M178 855 H440 M760 855 H1022')
      for (const x of [515, 685]) glint(g, x, 846, 13)
      stationeryMark(g, 0, 600, 846, 45)
      stationeryMark(g, 0, 194, 1624, 83)
      for (const x of [104, 294]) glint(g, x, 1624, 12)
    })
    return
  }
  stamp((g) => {
    brand(g)
    line(g, 'M178 95 H391 M809 95 H1022')
    for (const x of [391, 809]) glint(g, x, 95, 21)
    glint(g, 600, 1700, 24)
    line(g, 'M285 1700 H564 M636 1700 H915')
  })
  // The long rays are kept behind the crown. Alternate lengths
  // give the outer ring the appearance of an engraved sun dial.
  stamp((g) => {
    g.translate(600, 740)
    for (let i = 0; i < 120; i++) {
      const end = i % 5 === 0 ? 490 : i % 5 === 2 ? 456 : 474
      g.rotate(tau / 120)
      g.beginPath()
      g.moveTo(-3, -169)
      g.lineTo(0, -end)
      g.lineTo(3, -169)
      g.fill()
      if (i % 5 === 0) oval(g, 0, -495, 4.5)
    }
    g.lineWidth = 1.5
    for (const r of [480, 504]) oval(g, 0, 0, r, r, 0, true)
  }, 0.49)
  stamp((g) => {
    g.lineWidth = 1.8
    line(
      g,
      'M74 1250 V740 A526 526 0 0 1 1126 740 V1250 M88 1250 V740 A512 512 0 0 1 1112 740 V1250',
    )
    for (const x of [81, 1119]) {
      glint(g, x, 1252, 24)
      glint(g, x, 740, 22)
    }
    stationeryMark(g, 0, 600, 164, 42)
  }, 0.78)
  const stars = []
  for (let i = 0; i < 140; i++) {
    const x = 108 + rand() * 984,
      y = 180 + rand() * 1300
    if (Math.hypot(x - 600, y - 720) > 425)
      stars.push([x, y, 0.9 + rand() * 2.3])
  }
  stamp((g) => {
    for (const [x, y, r] of stars) oval(g, x, y, r)
    for (const [x, y, r] of [
      [214, 244, 26],
      [170, 438, 18],
      [1004, 278, 32],
      [1088, 352, 14],
      [162, 1107, 22],
      [436, 1408, 21],
      [812, 1420, 12],
      [925, 1168, 34],
    ])
      glint(g, x, y, r)
  })
  for (const sign of [-1, 1])
    at(c, sign === 1 ? 0 : 1200, 0, sign, 1, () => {
      c.strokeStyle = '#a3bdda55'
      c.lineWidth = 2
      line(c, 'M94 1349 L171 1391 L245 1368 L319 1450 L395 1402')
    })
  stamp((g) => {
    for (const sign of [-1, 1])
      at(g, sign === 1 ? 0 : 1200, 0, sign, 1, () => {
        oval(g, 94, 1349, 5)
        oval(g, 245, 1368, 5)
        oval(g, 395, 1402, 6)
        glint(g, 171, 1391, 27)
        glint(g, 319, 1450, 18)
      })
  })
}

function hydrangea(c, rand, x, y, r) {
  const petals = [
    '#c6b2de',
    '#e3d0f1',
    '#b8abdb',
    '#d9c9ea',
    '#a8acd9',
    '#dac3dd',
  ]
  const petal = new Path2D(
    'M0 0 C-12 -6 -20 -25 -6 -24 Q1 -29 7 -22 C24 -22 12 -6 0 0',
  )
  at(c, x, y, r / 100, r / 100, () => {
    // Small blooms around the outside, larger blossoms toward the crown.
    for (let i = 30; i >= 0; i--) {
      const a = i * 2.39996,
        d = 17 * Math.sqrt(i)
      const s = rand() * 0.47 + 1.03 - i * 0.018
      at(c, d * Math.cos(a), d * Math.sin(a) * 0.87, s, s, () => {
        c.rotate(rand() * tau)
        for (let j = 0; j < 4; j++) {
          c.rotate(tau / 4)
          const color = petals[Math.floor(rand() * petals.length)]
          const wash = c.createLinearGradient(0, 0, 3, -26)
          wash.addColorStop(0, '#9980b6')
          wash.addColorStop(0.55, color)
          wash.addColorStop(1, '#fcf8ff')
          c.fillStyle = wash
          c.strokeStyle = '#7e639f69'
          c.lineWidth = 0.8
          c.fill(petal)
          c.stroke(petal)
          line(c, 'M0 -2 Q-1 -14 3 -19 M-1 -6 L-5 -13')
        }
        c.fillStyle = '#69578f'
        oval(c, 0, 0, 2.7)
        c.fillStyle = '#fff7d0'
        oval(c, -1, -1, 1.6)
      })
    }
  })
}
function lavender(c, stamp, back) {
  const rand = chooseSeed(5462)
  const leaf = new Path2D('M0 0 Q-45 -46 -1 -107 Q47 -49 0 0Z')
  function border(b, x, y, k, scale) {
    at(b, x, y, k * scale, scale, () => {
      line(
        b,
        'M0 0 Q-46 -120 -2 -270 M0 0 Q60 -184 214 -220 M0 0 Q97 -73 269 -53',
      )
      for (const [x, y, a, s] of [
        [-9, -27, -0.9, 1.2],
        [-17, -86, -0.72, 0.84],
        [-18, -105, 0.46, 0.65],
        [0, -8, 1.67, 1.26],
        [96, -43, 1.78, 0.85],
        [112, -43, 0.95, 0.93],
        [175, -55, 1.6, 0.82],
      ]) {
        at(b, x, y, s, s, () => {
          b.rotate(a)
          b.stroke(leaf)
          line(b, 'M0 0 V-101')
          for (let j = 1; j < 5; j++) {
            const u = -j * 15
            line(b, 'M0 ' + u + ' l15 -24 M0 ' + u + ' l-15 -24')
          }
        })
      }
    })
  }
  stamp((g) => {
    g.lineWidth = 2.6
    g.beginPath()
    g.roundRect(40, 40, 1120, 1720, 142)
    g.stroke()
    g.lineWidth = 1.3
    g.setLineDash([4, 10])
    g.beginPath()
    g.roundRect(55, 55, 1090, 1690, 130)
    g.stroke()
  }, 0.57)
  if (back) {
    stamp((g) => {
      border(g, 139, 1710, 1, 0.57)
      line(g, 'M174 850 Q378 834 538 845 M662 845 Q822 834 1026 850')
      stationeryMark(g, 1, 600, 841, 47)
    }, 0.68)
    hydrangea(c, rand, 178, 1631, 75)
    return
  }
  stamp((g) => {
    brand(g)
    line(g, 'M319 98 C353 80 372 112 414 92 M786 92 C828 112 847 80 881 98')
    stationeryMark(g, 1, 600, 1700, 35)
    for (const sign of [1, -1])
      at(g, sign > 0 ? 0 : 1200, 0, sign, 1, () => {
        line(g, 'M590 1700 Q515 1730 412 1690 Q366 1674 344 1700')
      })
  }, 0.89)
  stamp((g) => {
    g.lineWidth = 1.6
    oval(g, 600, 781, 492, 603, -0.23, true)
    oval(g, 588, 784, 507, 608, 0.2, true)
  }, 0.21)
  stamp((g) => {
    g.lineWidth = 2.1
    border(g, 1031, 1500, -1, 1.43)
    at(g, 1200, 1800, -1, -1, () => border(g, 1047, 1632, -1, 1.07))
    border(g, 136, 1480, 1, 0.66)
  }, 0.67)
  c.save()
  c.globalAlpha = 0.91
  for (const [x, y, r] of [
    [175, 187, 113],
    [82, 284, 71],
    [999, 1409, 129],
    [878, 1455, 67],
    [1100, 1305, 66],
    [187, 1416, 72],
  ])
    hydrangea(c, rand, x, y, r)
  c.restore()
}

// Tiny plum-like blossoms, in brush washes of cream and pale coral.
function blossom(c, rand, x, y, r) {
  at(c, x, y, r / 20, r / 20, () => {
    c.rotate(rand() * tau)
    for (let j = 0; j < 5; j++) {
      c.rotate(tau / 5)
      const wash = c.createLinearGradient(0, 0, 3, -19)
      wash.addColorStop(0, '#c56e65')
      wash.addColorStop(0.58, rand() > 0.54 ? '#f8cfc2' : '#f8e8d8')
      wash.addColorStop(1, '#fffefa')
      c.fillStyle = wash
      c.strokeStyle = '#bd69577d'
      c.lineWidth = 0.9
      c.beginPath()
      c.moveTo(0, 0)
      c.bezierCurveTo(-17, -12 - rand() * 4, -5, -21, 1, -18)
      c.bezierCurveTo(13, -22, 10, -8, 0, 0)
      c.fill()
      c.stroke()
      c.fillStyle = '#a96246'
      oval(c, 1, -6, 1)
    }
    c.fillStyle = '#9b583a'
    oval(c, 0, 0, 2)
  })
}
// Sample the same quadratic curves for ink and for flower positions, so
// buds stay attached to the twig even in a high-resolution export.
function twigPoint(a, control, b, t) {
  return (1 - t) ** 2 * a + 2 * t * (1 - t) * control + t * t * b
}
function spray(c, rand, x, y, angle, size) {
  at(c, x, y, size, size, () => {
    c.rotate(angle)
    c.fillStyle = '#49392abc'
    c.fill(
      new Path2D(
        'M-6 7 Q-41 -155 5 -290 Q28 -365 7 -499 Q34 -353 10 -290 Q-37 -142 7 4Z',
      ),
    )
    const twigs = [
      [0, 5, -39, -149, 7, -290, 9],
      [7, -290, 31, -364, 7, -499, 6],
      [-7, -43, -19, -191, 92, -304, 7],
      [-17, -151, -74, -223, -73, -343, 7],
      [13, -316, -40, -392, -35, -465, 4],
      [16, -331, 64, -374, 69, -443, 4],
    ]
    for (const [x0, y0, cx, cy, x1, y1, count] of twigs) {
      c.strokeStyle = '#50402da0'
      c.lineWidth = 2.2
      c.beginPath()
      c.moveTo(x0, y0)
      c.quadraticCurveTo(cx, cy, x1, y1)
      c.stroke()
      for (let i = 0; i < count; i++) {
        const t = (i + 0.85) / count
        const xx = twigPoint(x0, cx, x1, t)
        const yy = twigPoint(y0, cy, y1, t)
        const side = i % 2 === 0 ? 1 : -1
        const size = 1.03 - 0.56 * t
        const dx = side * size * (17 + rand() * 22)
        c.strokeStyle = '#6d462785'
        c.lineWidth = 1.8
        c.beginPath()
        c.moveTo(xx, yy)
        c.lineTo(xx + dx, yy - 24)
        c.stroke()
        at(c, xx, yy, side * size, size, () => {
          c.fillStyle = rand() > 0.5 ? '#818f768f' : '#77855b9d'
          c.fill(new Path2D('M0 0 Q21 -30 47 -17 Q24 -15 0 0'))
        })
        if (rand() < 0.26) {
          c.fillStyle = '#c86e67b0'
          oval(c, xx + dx, yy - 24, 5, 9, 0.75 * side)
        } else blossom(c, rand, xx + dx, yy - 24, (10 + rand() * 13) * size)
      }
    }
  })
}
function spring(c, stamp, back) {
  const rand = chooseSeed(734)
  // Broken dry pigment at the edges of a small square name chop.
  function chop(x, y) {
    at(c, x, y, 1, 1, () => {
      c.fillStyle = '#ae4134'
      c.beginPath()
      c.roundRect(-35, -35, 70, 70, 7)
      c.fill()
      c.strokeStyle = '#fff0d7'
      c.fillStyle = '#fff0d7'
      c.lineWidth = 1.6
      c.beginPath()
      c.roundRect(-30, -30, 60, 60, 5)
      c.stroke()
      stationeryMark(c, 2, 1, 1, 25)
      for (let i = 0; i < 90; i++) {
        c.fillStyle = i % 2 ? '#f8e3d2aa' : '#94352980'
        oval(c, rand() * 68 - 34, rand() * 68 - 34, rand() * 1.6)
      }
    })
  }
  stamp((g) => {
    g.lineWidth = 2
    for (const x of [33, 1167]) {
      g.beginPath()
      g.moveTo(x, 32)
      g.lineTo(x, 1768)
      g.stroke()
    }
    line(g, 'M36 35 H1164 M36 1765 H1164')
  }, 0.32)
  if (back) {
    stamp((g) => {
      line(g, 'M134 838 H540 M660 838 H1066')
      stationeryMark(g, 2, 600, 841, 44)
    }, 0.67)
    spray(c, rand, 54, 1773, 0.61, 0.56)
    chop(268, 1680)
    return
  }
  const sun = c.createLinearGradient(0, 220, 0, 1200)
  sun.addColorStop(0, '#e39a726b')
  sun.addColorStop(1, '#e4ac7a10')
  c.fillStyle = sun
  oval(c, 610, 716, 444)
  stamp(brand, 0.86)
  stamp((g) => {
    g.lineWidth = 2.8
    oval(g, 610, 716, 449, 449, 0, true)
    g.lineWidth = 1
    oval(g, 610, 716, 465, 465, 0, true)
  }, 0.45)
  stamp((g) => {
    const flakes = chooseSeed(709)
    for (let j = 0; j < 140; j++) {
      const x = flakes(),
        y = flakes(),
        d = 0.3 + flakes() * 3.1
      oval(g, x * 1200, 260 + y * 1150, d, d * 0.6, y * 3)
    }
  }, 0.4)
  // A mountain wash applied in three horizons, lighter in the distance.
  for (let j = 0; j < 3; j++) {
    const y = 1235 + 61 * j
    const wash = c.createLinearGradient(0, y - 80, 0, y + 200)
    wash.addColorStop(0, '#6a867941')
    wash.addColorStop(1, '#809c8300')
    c.fillStyle = wash
    c.beginPath()
    c.moveTo(0, y + 200)
    for (let x = 0; x <= 1200; x += 6) {
      const v =
        y +
        55 * Math.sin((x + j * 51) * 0.009) +
        24 * Math.cos(x * 0.018 + 0.4 * j) +
        6 * rand()
      c.lineTo(x, v)
    }
    c.lineTo(1200, y + 200)
    c.fill()
  }
  spray(c, rand, 6, 1584, 0.52, 1.11)
  spray(c, rand, -11, 1490, 0.88, 0.94)
  spray(c, rand, 1232, 51, 3.88, 0.88)
  spray(c, rand, 1194, -19, 3.48, 1.03)
  for (const [x, y] of [
    [792, 133],
    [966, 508],
    [1080, 607],
    [162, 902],
    [408, 1338],
    [362, 1397],
    [1060, 1260],
    [196, 477],
  ]) {
    c.fillStyle = '#d58a7a70'
    oval(c, x, y, 5, 12, rand() * tau)
  }
  chop(1107, 1611)
  stamp((g) => {
    line(g, 'M425 1709 H775')
    oval(g, 600, 1709, 6)
  }, 0.54)
}
export function artFrame({ ctx, stamp }, index, reverse = false) {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ;[twilight, lavender, spring][index](ctx, stamp, reverse)
  fibres(ctx, index === 0 ? 0.21 : 0.44)
  ctx.restore()
}
