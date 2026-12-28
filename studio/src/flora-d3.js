import {
  V,
  Y,
  Z,
  polar,
  frame,
  curve,
  stem,
  wood,
  stalk,
  sliver,
  oval,
  leaf,
  blade,
  noise,
  gradient,
  blend,
  clamp,
  PI,
  TAU,
  sin,
  cos,
  bell,
  abs,
  exp,
  gold,
  max,
  min,
  sqrt,
} from './plant-kit.js'

// A lotus receptacle with a single continuous, depressed surface around
// every seed. Rim, socket and wall share the same slightly lobed outline.
function lotus(b) {
  const s = stem(b, 27, 0.222, '#647234', '#6f7e39', 0.878)
  const p = wood(
    s,
    [
      s.y(27),
      V(0.316, 33 - s.cut, 0.08),
      V(-0.38, 36.6 - s.cut, 0.37),
      V(-1.21, 38.43 - s.cut, 1.41),
    ],
    0.204,
    0.293,
    '#677338',
    '#819045',
    12,
    19,
  )
  const f = frame(p.getPoint(1), V(-0.34, 0.72, 1))
  const seeds = [{ x: -0.26, z: 0.07, r: 0.487 }]
  for (const [radius, n] of [
    [1.34, 6],
    [2.64, 12],
  ]) {
    for (let i = 0; i < n; i++) {
      const a =
        (TAU * i) / n + radius * 0.44 + 0.061 * sin(i) + 0.053 * cos(i * 7)
      const r = radius + 0.142 * sin(a * 7)
      seeds.push({
        x: r * cos(a),
        z: r * sin(a),
        r: 0.383 + 0.122 * noise(i * 8 + n),
      })
    }
  }
  const dish = (r, a) =>
    3.48 + 0.234 * r * r + 0.079 * sin(3 * a) * r + 0.062 * cos(9 * a) * r ** 3
  const rim = (a) => 3.69 + 0.119 * cos(5 * a) - 0.077 * sin(7 * a)
  const core = gradient('#81733f', '#729441', 0.82)
  s.patch(
    224,
    32,
    (u, t) => {
      const a = -TAU * u,
        w = 0.066 + 0.934 * t ** 0.714
      const r = rim(a) * w
      const rib = (1 + cos(19 * a + sin(a * 7))) * 0.5
      const q = 1 - 0.042 * bell(t) * rib
      const h = 3.54 * t ** 1.15 + 0.11 * cos(a * 7) * bell(t)
      return [
        f.point(a, r * q, h),
        gradient(
          '#394c29',
          core,
          0.225 +
            0.641 * t +
            0.182 * rib * bell(t) +
            0.039 * sin(43 * a + 8 * t),
        ),
        0.952,
      ]
    },
    4,
    true,
  )
  s.patch(
    224,
    7,
    (u, t) => {
      const a = -TAU * u
      return [
        f.point(a, rim(a) + 0.066 * bell(t), 3.54 + t * (dish(1, a) - 3.54)),
        gradient(core, '#bbbd68', 0.5 * t + 0.124 * sin(18 * a)),
        0.92,
      ]
    },
    4,
    true,
  )
  s.patch(
    224,
    118,
    (u, t) => {
      const a = -TAU * u,
        w = 1 - 0.999 * t,
        r = w * rim(a)
      const x = r * cos(a),
        z = r * sin(a)
      let d = 2.5
      for (const seed of seeds)
        d = min(d, Math.hypot(x - seed.x, z - seed.z) / seed.r)
      const edge = clamp((d - 0.68) / 0.483)
      const hole = 1 - edge * edge * (3 - 2 * edge)
      const lip = exp(-((d - 1.188) ** 2) / 0.045)
      const pulp = sin(10 * x + 2 * sin(z * 7)) * cos(11 * z + sin(4 * x))
      const h =
        dish(w, a) -
        0.689 * hole +
        0.092 * lip +
        0.019 * pulp -
        0.028 * sin(7 * x + z) * sin(4 * z)
      const col = gradient(
        '#403520',
        gradient(
          '#92a952',
          '#c0be67',
          0.28 + 0.23 * cos(3 * x + z) * sin(2 * z) + 0.16 * pulp,
        ),
        0.89 -
          0.811 * hole +
          0.107 * lip -
          0.09 * w ** 5 +
          0.033 * pulp +
          0.046 * cos(11 * x + 5 * z),
      )
      return [f.at(x, h, z), col, 0.92]
    },
    4,
    true,
  )
  seeds.forEach(({ x, z, r }, i) => {
    const a = Math.atan2(z, x),
      h = dish(Math.hypot(x, z) / rim(a), a)
    if (i === 9 || i === 14) return
    const point = f.at(x, h - 0.27 + 0.184 * noise(78 + i), z)
    oval(
      s,
      point,
      f.y,
      r * 0.828,
      r * 1.046,
      '#302713',
      gradient('#665027', '#abc550', noise(i)),
      4,
      21,
      15,
      0.968,
      i * gold,
      (a, t) => 1 - 0.1 * t ** 6 + 0.023 * sin(3 * a) * bell(t),
    )
    oval(
      s,
      point.clone().addScaledVector(f.y, r * 0.946),
      f.y,
      r * 0.126,
      0.041,
      '#413222',
      '#62452c',
      3,
      6,
      3,
    )
  })
  s.focus(f.at(0, 2.54), 3.62)
  return s.finish()
}
function nigella(b) {
  const s = stem(b, 16, 0.133, '#8b794c', '#a49059', 0.67)
  const path = wood(
    s,
    [
      s.y(16),
      V(-0.63, 24 - s.cut, 0.21),
      V(0.34, 30 - s.cut, -0.6),
      V(0.13, 34.9 - s.cut, -0.16),
    ],
    0.099,
    0.058,
    '#897442',
    '#bc9d68',
    7,
    20,
  )
  const nodes = []
  for (let i = 0; i < 4; i++) {
    const a = [0.24, 2.93, 4.65, 1.3][i],
      node = path.getPoint(0.152 + 0.176 * i)
    const base =
      i === 3
        ? path.getPoint(1)
        : node.clone().add(polar(a, 6.44 - i * 0.5, 6.97 - i * 0.53))
    if (i !== 3)
      wood(
        s,
        [
          node,
          node
            .clone()
            .lerp(base, 0.42)
            .add(polar(a, 1, -0.56)),
          base,
        ],
        0.087,
        0.054,
        '#897342',
        '#b68c51',
        6,
        13,
      )
    const f = frame(base, polar(a, i === 3 ? 0.15 : 0.47, 1), a)
    const r = 1.39 + 0.24 * noise(i),
      h = r * 1.41
    s.focus(f.at(0, h), r)
    s.patch(
      64,
      22,
      (u, t) => {
        const p = -TAU * u,
          theta = (0.003 + 0.994 * t) * PI,
          w = sin(theta),
          c = -cos(theta)
        const rib = (0.5 + 0.5 * cos(5 * p + 0.26 * c)) ** 0.41
        const d =
          (0.759 + 0.241 * rib) * (1 - 0.16 * c) * (1 + 0.031 * cos(25 * p + c))
        const tint = 0.16 + 0.51 * rib + 0.13 * w + 0.084 * cos(25 * p)
        return [
          f.point(p, d * r * w, h * (0.993 + c - 0.056 * (1 - rib) * w)),
          gradient('#694431', '#e4c58f', tint),
          0.55,
        ]
      },
      5,
      true,
    )
    for (let j = 0; j < 5; j++) {
      const a = (j * TAU) / 5
      const top = f.point(a, r * 0.29, h * 1.91)
      wood(
        s,
        [
          top,
          f.point(a, r * 0.54, h * 2.11),
          f.point(a, r * 0.42, h * 2.28),
          f.point(a, r * 0.23, h * 2.37, 0.22),
        ],
        0.083,
        0.017,
        '#734434',
        '#553223',
        5,
        9,
        4,
      )
    }
    for (let j = 0; j < 13; j++) {
      const a = j * gold,
        end = f.point(
          a,
          r * (1.11 + 0.39 * noise(i + j)),
          h * (0.62 + noise(j * 331)),
        )
      const side = wood(
        s,
        [base, f.point(a, r * 1.11, h * 0.24), end],
        0.027,
        0.009,
        '#695937',
        '#97734e',
        4,
        6,
        5,
      )
      for (let k = 0; k < 2; k++) {
        const q = side.getPoint(0.33 + k * 0.24)
        sliver(
          s,
          q,
          q
            .clone()
            .add(f.ray(a, 0.226, 0.74))
            .add(f.ray(a + PI / 2, k ? 0.46 : -0.46)),
          f.ray(a + PI / 2),
          0.019,
          '#80623d',
          '#ab8e54',
          f.ray(a, 0.049),
          5,
          3,
        )
      }
    }
    nodes.push([node, a])
  }
  nodes.forEach(([o, a], i) => {
    if (!s.visible(i)) return
    const line = wood(
      s,
      [
        o,
        o.clone().add(polar(a + 0.8, 3.31, 0.97)),
        o.clone().add(polar(a + 1, 5.16, 3.13)),
      ],
      0.047,
      0.018,
      '#6b6634',
      '#a1945d',
      5,
      7,
    )
    for (let j = 0; j < 8; j++) {
      const q = line.getPoint(0.14 + 0.11 * j),
        d = polar(a + (j % 2 ? 1.67 : 0.13), 2.75 - 0.14 * j, 1.11)
      const f = stalk(
        s,
        q,
        q.clone().add(d),
        0.026,
        0.011,
        '#74703d',
        '#a29a64',
      )
      for (let k = 0; k < 5; k++) {
        const p = f.getPoint(0.15 + 0.166 * k)
        sliver(
          s,
          p,
          p.clone().add(polar(a + k * 1.41, 0.94, 1.17)),
          polar(a + 1.57),
          0.034,
          '#716732',
          '#9e9954',
          V(0, -0.09, 0),
          2,
          4,
        )
      }
    }
  })
  return s.finish()
}
function physalis(b) {
  const s = stem(b, 16, 0.191, '#696b34', '#936036', 0.69)
  const stalk1 = wood(
    s,
    [
      s.y(16),
      V(0.66, 22 - s.cut, 0.35),
      V(-1.1, 28.6 - s.cut, -0.45),
      V(0.92, 34 - s.cut, 0.81),
      V(0.04, 41 - s.cut, -0.44),
    ],
    0.143,
    0.061,
    '#76502e',
    '#987841',
    8,
    25,
  )
  for (let i = 0; i < 8; i++) {
    const a = i * gold + 1.21,
      o = stalk1.getPoint(0.264 + i * 0.103)
    const r = 1.88 - 0.061 * i + 0.17 * noise(i),
      tip = o.clone().add(polar(a, 3.46 - i * 0.134, -0.67))
    wood(
      s,
      [o, o.clone().add(polar(a, 2.12, 0.72)), tip],
      0.088,
      0.057,
      '#7e5532',
      '#9e7f41',
      6,
      11,
    )
    const f = frame(tip, polar(a, 0.38, -1), i * 0.93)
    const h = 2.53 * r
    s.focus(f.at(0, h * 0.415), r)
    const orange = gradient('#df4412', '#fb9920', 0.13 + 0.74 * noise(152 + i))
    s.patch(
      70,
      26,
      (u, t) => {
        const a = -TAU * u,
          ang = a + 0.09 * t
        const w = 0.018 + bell(t) ** 0.67 * (1 + 0.99 * (0.43 - t))
        const strut = (0.5 + 0.5 * cos(10 * ang)) ** 7
        const vein = 0.5 + 0.5 * sin(20 * ang + 6 * sin(13 * t))
        const width =
          r * w * (0.952 + 0.054 * cos(5 * ang) + 0.043 * strut + 0.021 * vein)
        const shade = gradient(
          '#ac3213',
          orange,
          0.37 + 0.32 * t + 0.17 * vein + 0.16 * strut,
          0.96 + 0.26 * strut,
        )
        return [f.point(a, width, h * t, 0.097 * t * t), shade, 0.45 - 0.28 * t]
      },
      5,
      true,
    )
  }
  for (let i = 0; i < 3; i++)
    if (s.visible(i)) {
      const a = [-1.82, 2.64, 0.32][i]
      leaf(
        s,
        stalk1.getPoint(0.297 + 0.268 * i),
        polar(a, 1, 0.36),
        5.82,
        1.84,
        '#49612f',
        '#b8aa4a',
        {
          handle: 1.47,
          shape: 0.62,
          skew: -0.34,
          fall: 0.39,
          roll: a,
          twist: 0.91,
          teeth: 7,
          edge: 0.085,
        },
      )
    }
  return s.finish()
}

// Papery Lunaria septa have a central vein and a raised seedless margin.
// Individual discs turn around their own pedicels, catching backlight.
function lunaria(b) {
  const s = stem(b, 18, 0.124, '#9f854e', '#b89f6d', 0.8)
  const line = wood(
    s,
    [
      s.y(18),
      V(0.33, 26 - s.cut, -0.58),
      V(-1.32, 33 - s.cut, 0.12),
      V(0.18, 40 - s.cut, 0.65),
    ],
    0.092,
    0.038,
    '#917541',
    '#c8b585',
    6,
    21,
  )
  function disc(p, d, r, k) {
    const f = frame(p, d, 1.22 * sin(k * 29))
    const h = 2.64 * r
    s.focus(f.at(0, h * 0.5), 1.03 * r)
    const pale = gradient('#dad0b4', '#fffdf5', noise(k * 2.89))
    s.patch(
      24,
      24,
      (u, t) => {
        const x = 2 * u - 1,
          y = abs(x),
          w = bell(t) ** 0.68
        const edge = y ** 14
        const width = r * (0.009 + w) * (0.975 + 0.032 * sin(t * 16 + k))
        const depth =
          r *
          (0.16 * w -
            0.173 * y * y * w +
            0.057 * w * sin(4 * t + 2 * x + k) +
            0.039 * edge)
        const shine =
          0.921 +
          0.056 * abs(cos(22 * t - 6 * x)) +
          0.05 * sin(5 * x + k) +
          0.06 * (1 - y) ** 14
        const veining = (0.5 + 0.5 * cos(39 * t - 6.2 * y)) ** 4
        const c = gradient(
          '#927345',
          pale,
          0.89 - 0.41 * edge - 0.12 * veining - 0.26 * (1 - w) ** 4,
          shine,
        )
        return [f.at(width * x, h * t, depth), c, 0.206 + 0.247 * edge]
      },
      1,
    )
    sliver(
      s,
      f.at(0, h - 0.12, 0.01),
      f.at(0.03, h + 0.36, 0.045),
      f.x,
      0.035,
      '#a28e66',
      '#c2af78',
      V(),
      5,
      4,
    )
  }
  for (let i = 0; i < 4; i++) {
    const a = i * gold + 0.36,
      o = line.getPoint(0.13 + i * 0.18)
    const v = polar(a, 8.7 - i * 0.97, 7.89)
    const fork = wood(
      s,
      [
        o,
        o
          .clone()
          .addScaledVector(v, 0.54)
          .add(polar(a, 0.62, -0.76)),
        o.clone().add(v),
      ],
      0.068,
      0.032,
      '#9a8053',
      '#c7b380',
      5,
      14,
    )
    for (let j = 0; j < 4; j++) {
      const q = fork.getPoint(0.26 + j * 0.237)
      const axis = polar(a + (j % 2 ? 1.25 : -0.71), j === 3 ? 0.35 : 0.78, 1)
      const end = q
        .clone()
        .addScaledVector(axis, 1.66 + 0.66 * noise(21 * i + j))
      stalk(s, q, end, 0.039, 0.03, '#ac915c', '#bea96b', V(0, -0.181, 0), 4, 6)
      disc(end, axis, 1.19 + 0.4 * noise(i * 7 + j), 4 * i + j)
    }
  }
  disc(line.getPoint(1), V(0.08, 0.99, -0.25), 1.32, 31)
  return s.finish(0.68)
}

function banksia(b) {
  const s = stem(b, 19, 0.241, '#57402a', '#745436', 0.91)
  const line = wood(
    s,
    [
      s.y(19),
      V(-0.181, 24 - s.cut, -0.16),
      V(0.55, 29 - s.cut, 0.03),
      V(0.235, 31.57 - s.cut, 0.013),
    ],
    0.216,
    0.251,
    '#5c412d',
    '#a8874b',
    10,
    17,
  )
  const f = frame(line.getPoint(1), V(-0.13, 1, 0.16))
  const height = 10.88
  for (let j = 0; j < 3; j++) s.focus(f.at(0, 2.02 + 3.21 * j), 2.86 - 0.16 * j)
  s.patch(
    73,
    47,
    (u, t) => {
      const a = -TAU * u,
        w =
          (0.15 + 1.85 * bell(t) ** 0.31) *
          (1 + 0.045 * cos(a * 17 - 21 * t) + 0.032 * sin(31 * a + 11 * t))
      return [
        f.point(a, w, height * t),
        gradient('#8d4e22', '#b69050', t),
        0.92,
      ]
    },
    4,
    true,
  )
  for (let j = 0; j < 563; j++) {
    const t = (j + 0.51) / 563,
      a = j * gold
    const d = bell(t) ** 0.316,
      r = 0.12 + 1.84 * d
    const start = f.point(a, r, height * t),
      l = 0.772 + 0.41 * noise(j * 71)
    const axis = f.ray(a, 1, -0.631 + 1.89 * t).normalize()
    const g = frame(start, axis, a)
    const c = gradient('#a74412', '#e59d33', 0.26 + 0.49 * t + 0.22 * noise(j))
    const tip = gradient(
      '#c38930',
      '#ffe693',
      0.31 + 0.42 * t + 0.22 * noise(j + 316),
    )
    const shoulder = g.at(0.045, l * 0.772)
    for (let side of [-1, 1]) {
      sliver(
        s,
        start,
        g.at(0.186 * side, l * 0.68, 0.147),
        g.z,
        0.142,
        '#9e561d',
        c,
        g.x.clone().multiplyScalar(0.076 * side),
        1,
        3,
        0.4,
      )
    }
    sliver(
      s,
      start,
      shoulder,
      g.x,
      0.169,
      '#8e4b17',
      c,
      g.z.clone().multiplyScalar(0.069),
      1,
      4,
      0.74,
    )
    // Projecting style, curved hook and small amber pollen presenter.
    const arch = curve(
      start,
      g.at(0.119, l * 0.55, 0.16),
      g.at(0.053, l * 1.19, 0.05),
      g.at(-0.103, l * 1.016, -0.03),
    )
    s.patch(
      3,
      7,
      (u, v) => {
        const a = -TAU * u
        return [
          arch
            .getPoint(v)
            .addScaledVector(g.x, 0.034 * cos(a))
            .addScaledVector(g.z, 0.033 * sin(a)),
          blend(c, tip, v),
          0.72,
        ]
      },
      4,
      true,
    )
  }
  for (let i = 0; i < 7; i++)
    if (s.visible(i)) {
      const a = i * gold + 0.96,
        o = line.getPoint(0.077 + 0.086 * i)
      leaf(
        s,
        o,
        polar(a, 1, i === 6 ? 0.75 : 0.56 + 0.132 * i),
        12.82 - i * 0.41,
        1.48,
        '#38472a',
        '#95904c',
        {
          handle: 1.43,
          roll: a + 0.61,
          shape: 0.65,
          skew: 0.49,
          fold: 0.25,
          curve: 0.113,
          fall: 0.21,
          twist: 0.4 * cos(i),
          n: 12,
          m: 68,
          teeth: 23,
          edge: 0.123,
        },
      )
    }
  return s.finish()
}

function amaranth(b) {
  const s = stem(b, 17, 0.176, '#584428', '#922b37', 0.84)
  const spine = wood(
    s,
    [
      s.y(17),
      V(-0.19, 23 - s.cut, 0.29),
      V(1.41, 27 - s.cut, -0.06),
      V(1.84, 32.41 - s.cut, 0.91),
    ],
    0.147,
    0.095,
    '#773335',
    '#ac3d4d',
    8,
    21,
  )
  for (let i = 0; i < 6; i++) {
    const a = gold * i + 0.26,
      o = spine.getPoint(0.574 + i * 0.085)
    const L = 4.29 + 0.579 * i,
      drop = 9.46 + 3.35 * noise(i * 20) + i * 0.38
    const q = (t, h, z = 0) =>
      o
        .clone()
        .add(polar(a, L * t, h))
        .add(polar(a + PI / 2, z))
    const path = wood(
      s,
      [
        o,
        q(0.48, 1.72),
        q(0.93, -0.33, 0.52),
        q(1.038, -0.41 * drop, 0.66),
        q(1.084, -0.81 * drop, 0.12),
        q(1.05, -drop, -0.1),
      ],
      0.106,
      0.037,
      '#822536',
      '#aa3341',
      6,
      23,
    )
    const count = 56
    for (let j = 0; j < count; j++) {
      const t = 0.163 + (0.831 * j) / count,
        seed = 100 * i + j,
        g = frame(path.getPoint(t), path.getTangent(t), j * gold)
      const r =
        (0.79 + 0.19 * noise(seed) - 0.66 * t ** 4) *
        (1 + 0.16 * sin(t * 41 + i))
      const start = g.at(r * 0.32, 0.025, 0.08)
      if (j % 6 === 0) s.focus(g.o, r * 1.04)
      oval(
        s,
        start,
        g.y,
        r * 0.65,
        0.521,
        '#7b0d27',
        '#b72a40',
        1,
        6,
        4,
        0.891,
        seed,
        (a, t) => 1 + 0.113 * sin(a * 4 + 7 * t + seed),
      )
      for (let k = 0; k < 10; k++) {
        const a = gold * k + j,
          l = (0.69 + 0.24 * noise(k + seed)) * r
        const end = g.at(l, 0.41 * sin(a) - 0.16, 0.621 * r * cos(a))
        sliver(
          s,
          start,
          end,
          g.ray(a + PI / 2),
          0.101,
          '#79192f',
          gradient('#bb3850', '#ef8991', noise(seed + k)),
          g.z.clone().multiplyScalar(0.072),
          1,
          2,
          0.29,
        )
      }
    }
  }
  for (let i = 0; i < 3; i++)
    if (s.visible(i))
      leaf(
        s,
        spine.getPoint(0.502 + 0.2 * i),
        polar((i === 2 ? 1.82 : 1.65) + i * gold, 1, 0.47),
        7.8,
        1.98,
        '#473427',
        '#873346',
        {
          curve: 0.14,
          fall: 0.54,
          shape: 0.83,
          roll: -i * 0.63,
          handle: 0.89,
          twist: 0.72,
        },
      )
  return s.finish()
}

function pampas(b) {
  const s = stem(b, 21, 0.157, '#806b42', '#b0a368', 0.79)
  const path = wood(
    s,
    [
      s.y(21),
      V(0.24, 30 - s.cut, 0.17),
      V(0.28, 39 - s.cut, 0.24),
      V(-1.43, 46 - s.cut, 0.52),
      V(-3.17, 52.37 - s.cut, 0.81),
    ],
    0.123,
    0.027,
    '#a3874b',
    '#d9bf83',
    7,
    27,
  )
  // Panicle branches follow the wind-bent axis. Each spikelet carries a
  // pale awn and fine, swept hairs that separate in silhouette.
  for (let i = 0; i < 68; i++) {
    const t = 0.197 + (0.764 * i) / 68,
      a = i * gold + noise(i) * 0.31
    const f = frame(path.getPoint(t), path.getTangent(t), a)
    const l =
      (0.3 + bell((t - 0.119) * 1.11) ** 0.69) * (0.74 + 0.28 * noise(47 * i))
    const q = f.at(4.12 * l, 4.72 * l, 1.02 * l)
    const line = wood(
      s,
      [f.o, f.at(2.69 * l, 1.6 * l, 0.26), q],
      0.032,
      0.012,
      '#ab8b53',
      '#d7c484',
      4,
      5,
    )
    if (i % 3 === 0) s.focus(line.getPoint(0.66), 1.21)
    for (let j = 0; j < 12; j++) {
      const u = 0.175 + (0.809 * j) / 12,
        p = line.getPoint(u)
      const k = i * 37 + j
      const dir = line
        .getTangent(u)
        .multiplyScalar(0.37)
        .addScaledVector(Y, 0.72)
        .addScaledVector(f.z, 0.51 * sin(j * gold))
      const g = frame(p, dir, k * 2.31)
      const len = (2.8 + 1.55 * noise(65 + k)) * (0.5 + 0.45 * l)
      const tint = gradient('#dfceb0', '#fffbf4', noise(k + 203))
      for (let c = 0; c < 9; c++) {
        const a = c * gold + noise(k),
          w = 0.16 + 0.51 * noise(13 * k + c)
        sliver(
          s,
          p,
          g.point(a, w, len * (1 - 0.077 * c)),
          g.ray(a + PI / 2),
          c === 0 ? 0.067 : 0.039,
          c === 0 ? '#ad936e' : '#dec9a6',
          tint,
          g.ray(a, w * 0.34, 0.063),
          1,
          2,
          0.018,
          c === 0 ? 2 : 1,
        )
      }
    }
  }
  for (let i = 0; i < 2; i++)
    if (s.visible(i))
      leaf(
        s,
        path.getPoint(0.021 + i * 0.126),
        V(i ? -0.64 : 0.67, 1, i ? -0.1 : 0.14),
        15.61,
        0.34,
        '#a99356',
        '#cfbb81',
        {
          handle: 0,
          shape: 0.78,
          skew: -0.51,
          roll: i * 0.67,
          curve: 0.11,
          twist: 0.45,
          fold: 0.43,
          fall: 0.17,
          n: 8,
          m: 26,
        },
      )
  return s.finish(0.9)
}

function smoke(b) {
  const s = stem(b, 16, 0.196, '#5f382d', '#693538', 0.75)
  const main = wood(
    s,
    [
      s.y(16),
      V(-0.67, 23 - s.cut, 0.15),
      V(0.48, 29 - s.cut, -0.19),
      V(0.93, 35 - s.cut, 0.63),
    ],
    0.148,
    0.048,
    '#5a3932',
    '#986e64',
    7,
    21,
  )
  for (let i = 0; i < 8; i++) {
    const a = gold * i + 0.4,
      o = main.getPoint(0.366 + 0.089 * i)
    const L = 6.38 + 0.82 * noise(i) - 3 * (i / 8) ** 3
    const end = o.clone().add(polar(a, L, 5.8))
    const whip = wood(
      s,
      [
        o,
        o
          .clone()
          .lerp(end, 0.43)
          .add(polar(a, 0.56, -0.48)),
        end,
      ],
      0.08,
      0.029,
      '#663834',
      '#97505e',
      6,
      11,
    )
    for (let k = 0; k < 6; k++) {
      const t = 0.3 + k * 0.131,
        seed = i * 47 + k,
        p = whip.getPoint(t)
      const v = polar(a + 1.24 * sin(k * gold), 2.69, 2.32 + noise(seed))
      const tip = p.clone().add(v)
      const twig = stalk(
        s,
        p,
        tip,
        0.03,
        0.012,
        '#884749',
        '#b96c79',
        V(0, -0.25, 0.18),
        4,
        6,
      )
      s.focus(tip, 0.683)
      for (let j = 0; j < 9; j++) {
        const o = twig.getPoint(0.21 + 0.089 * j),
          q = frame(
            o,
            polar(gold * j + 1.1 * k, 0.926, 0.82 + 0.42 * noise(j + seed)),
            j,
          )
        const pink = gradient('#8e4562', '#eca1a9', noise(seed + j))
        const h = 1.72 + 0.91 * noise(j * 32 + seed)
        const curl = curve(
          o,
          q.at(0.43, 0.45 * h),
          q.at(0.33, 0.83 * h, 0.23),
          q.at(0.05, h, 0.17),
        )
        s.patch(
          3,
          6,
          (u, t) => {
            const a = -TAU * u
            return [
              curl.getPoint(t).add(q.ray(a, 0.015)),
              gradient('#994d5f', pink, t),
              0.54,
            ]
          },
          1,
          true,
        )
        for (let m = 0; m < 13; m++) {
          const p = curl.getPoint(0.09 + 0.07 * m),
            a = gold * m + j
          sliver(
            s,
            p,
            p.clone().add(q.ray(a, 0.38 + 0.37 * noise(m + j), 0.31)),
            q.ray(a + PI / 2),
            0.018,
            pink,
            '#df9c9c',
            q.ray(a, 0.021, 0.092),
            1,
            2,
            0.09,
            1,
          )
        }
        if (j % 4 === 0)
          oval(s, curl.getPoint(1), q.y, 0.068, 0.094, '#903249', pink, 4, 5, 3)
      }
    }
  }
  for (let i = 0; i < 5; i++)
    if (s.visible(i)) {
      const a = gold * i + 0.36
      leaf(
        s,
        main.getPoint(0.087 + i * 0.107),
        polar(a, 1, 0.47 + 0.19 * i),
        5.53 - 0.26 * i,
        2.13 - 0.07 * i,
        '#4e2939',
        '#9e625d',
        {
          handle: 1.45,
          shape: 0.55,
          skew: 0.29,
          curve: 0.14,
          fold: 0.21,
          roll: a,
          twist: 0.31,
          veins: 7,
          n: 15,
          m: 20,
        },
      )
    }
  return s.finish()
}
const generators = {
  lotus,
  nigella,
  physalis,
  lunaria,
  banksia,
  amaranth,
  pampas,
  smoke,
}
export const grow = (b, def) => generators[def.slug](b)
