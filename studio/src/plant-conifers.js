import {
  V,
  Y,
  frame,
  stem,
  wood,
  sliver,
  oval,
  gradient,
  noise,
  TAU,
  gold,
  sin,
  cos,
  bell,
} from './plant-kit.js'

// Cedrus has both individual needles on extending shoots and rosettes on
// short spurs. The crown remains after the lower sprays have been trimmed.
function tuft(s, o, axis, phase, scale, count, dry, blue) {
  const f = frame(o, axis, phase)
  const stemColor = dry ? '#795138' : '#525d32'
  const body = dry ? '#927040' : blue ? '#42645d' : '#244937'
  const edge = dry ? '#bba372' : blue ? '#87a79a' : '#789676'
  const k = phase * 101
  // A cone of mixed age needles springs from a small, scaly woody spur.
  const light = dry ? '#e0c084' : blue ? '#95bdaf' : '#9bb578'
  const spur = f.at(0, 0.126)
  wood(
    s,
    [o, f.at(0.016, 0.073), spur],
    0.077,
    0.063,
    stemColor,
    dry ? '#90714d' : '#685a34',
    5,
    2,
  )
  for (let i = 0; i < 3; i++) {
    const a = i * gold + phase
    sliver(
      s,
      f.point(a, 0.06, 0.046),
      f.point(a, 0.103, 0.19 + 0.067 * noise(k + i)),
      f.ray(a + TAU / 4),
      0.053,
      stemColor,
      '#aa885a',
      f.ray(a, 0.019),
      3,
      2,
      0.16,
    )
  }
  oval(
    s,
    o,
    axis,
    0.103,
    0.138,
    stemColor,
    dry ? '#b08c53' : '#777547',
    3,
    5,
    3,
  )
  for (let j = 0; j < count; j++) {
    const a = j * gold + 0.79 * noise(j + k),
      t = (j + 0.47) / count
    const angle = (0.13 + 1.23 * t + 0.24 * noise(k + 2 * j)) * (dry ? 1.13 : 1)
    const length =
      scale * (1.38 + 1.12 * noise(k + 83 + j)) * (0.9 + 0.16 * bell(t))
    const side = f.ray(a + TAU * 0.25)
    const base = f.point(a, 0.044, 0.154 - 0.063 * t)
    const tip = f.point(
      a,
      length * sin(angle),
      0.12 + length * cos(angle),
      0.19 * (noise(k + j + 7) - 0.5),
    )
    tip.y -= (dry ? 0.19 : 0.08) * length * t * t
    const bend = f.ray(
      a,
      length * (0.096 + 0.046 * sin(j * 35)),
      length * 0.047,
    )
    sliver(
      s,
      base,
      tip,
      side,
      0.035 + 0.016 * noise(k - 12 + j),
      gradient(stemColor, body, 0.6 + 0.26 * noise(k - j)),
      gradient(
        gradient(body, edge, 0.41 + 0.48 * noise(k + 10 * j)),
        light,
        (1 - t) ** 2 * 0.68 + 0.14 * noise(k + j),
      ),
      bend,
      2,
      3,
      0.04,
    )
  }
}
function tipGrowth(s, line, k, scale, dry, blue) {
  const n = dry ? 8 : 19
  for (let j = 0; j < n; j++) {
    const t = 0.755 + (0.244 * j) / n
    const f = frame(line.getPoint(t), line.getTangent(t), j * gold + k)
    const l =
      scale * (0.77 + 0.67 * noise(k + 502 + j)) * (1.32 - (0.59 * j) / n)
    sliver(
      s,
      f.o,
      f.at(l * 0.59, l, 0.14 * l),
      f.z,
      0.051,
      dry ? '#846039' : blue ? '#416053' : '#34603a',
      dry ? '#c8ad78' : blue ? '#9ab9a0' : '#87a761',
      f.at(0.12 * l, -0.034).sub(f.o),
      2,
      3,
    )
  }
}
export function cedar(b, def) {
  const { slug, leaves } = def
  const dry = slug === 'dry',
    falling = slug === 'weeping',
    broad = slug === 'spreading',
    dense = slug === 'dense'
  const h = def.height - (falling ? 4 : 1.85),
    blue = broad || slug === 'cedar'
  const s = stem(b, 16, dry ? 0.16 : 0.19, '#594634', '#856744', 0.76)
  const lean = falling ? 11 : broad ? -4 : dense ? 1.49 : dry ? -5.9 : 2.61
  const top = V(lean, h - s.cut, -0.7)
  const path = wood(
    s,
    [
      s.y(16),
      V(lean * 0.05, 21 - s.cut, -0.3),
      V(lean * 0.2, h - 10 - s.cut, 0.51),
      V(lean * 0.54, h - 3.54 - s.cut, -0.6),
      top,
      top
        .clone()
        .add(
          V(1.95 * Math.sign(lean), falling ? -4.83 : dry ? 1.9 : -0.65, 0.93),
        ),
    ],
    0.143,
    0.036,
    '#68482e',
    '#988154',
    8,
    28,
  )
  function dress(line, k, count, size) {
    const spike = dense ? 21 : dry ? 11 : 20
    for (let j = 0; j < count; j++) {
      const t = 0.078 + (0.817 * (j + 0.55 * noise(k * 71 + j))) / count
      const f = frame(line.getPoint(t), line.getTangent(t), gold * (j + k))
      const d = V(0, 0.39 + 0.33 * noise(73 * k + j), 0)
        .addScaledVector(f.x, 0.77)
        .addScaledVector(f.y, 0.56)
      tuft(
        s,
        f.o,
        d,
        1.32 * k + j,
        size * (0.72 + 0.25 * bell(t) + 0.24 * noise(k * 300 + j)),
        spike + Math.floor(noise(k + j * 8) * 3),
        dry,
        blue,
      )
    }
    tipGrowth(s, line, k, size, dry, blue)
  }
  dress(path, 17, dry ? 10 : 24, 0.89)
  for (let i = 0; i < leaves; i++) {
    if (!s.visible(i)) continue
    const f = i / (leaves - 1),
      k = i + def.type * 97
    const t = 0.125 + f * 0.556 + 0.026 * noise(k + 71)
    const o = path.getPoint(t)
    const side = i % 2 === 0 ? -1 : 1
    const a = side * (0.72 + 0.29 * noise(k))
    const width =
      (broad ? 15.3 : falling ? 6.8 : dense ? 6.6 : dry ? 9.2 : 9) *
      (1 - 0.61 * f) *
      (0.88 + noise(k + 91) * 0.2)
    const z = width * (0.16 + 0.55 * cos(i * 2.42 + 0.15))
    const dy =
      (dry ? 6.81 : falling ? 3.25 : dense ? 7.3 : broad ? 3.67 : 5.86) *
      (1 - 0.31 * f)
    const drop =
      (falling ? 8.6 : dry ? 0.63 : broad ? 2.7 : dense ? 1.52 : 3.17) *
      (0.62 + noise(k + 84) * 0.64)
    const twig = (x, y, d) => o.clone().add(V(a * width * x, y, z * d))
    const line = wood(
      s,
      [
        o,
        twig(0.34, dy * 0.48, 0.29),
        twig(0.66, dy * 0.87, 0.74),
        twig(0.93, dy - 0.25 * drop, 0.94),
        twig(1.1, dy - drop, 1.09),
      ],
      0.087,
      0.025,
      '#604128',
      '#968053',
      6,
      16,
    )
    dress(
      line,
      i,
      Math.round((dry ? 6 : dense ? 11 : 12) - 4 * f),
      0.96 - 0.11 * f,
    )
    if ((!dry && i < 6) || (dry && i === 1)) {
      const q = line.getPoint(0.34)
      const lateral = wood(
        s,
        [
          q,
          q.clone().add(V(a * width * 0.28, 1.6, -z * 0.46)),
          q
            .clone()
            .add(V(a * width * 0.46, 2.8 - drop * 0.75, -z * 0.92 - 0.56)),
        ],
        0.056,
        0.024,
        '#7a583d',
        '#978461',
        5,
        7,
      )
      dress(lateral, 48 + i, 5, 0.79)
    }
  }
  return s.finish()
}
