import {
  V,
  Y,
  PI,
  TAU,
  gold,
  sin,
  cos,
  abs,
  exp,
  clamp,
  noise,
  bell,
  gradient,
  frame,
  polar,
  curve,
  wood,
  stalk,
  oval,
  sliver,
  leaf,
} from './plant-kit.js'
import { face, along, offset, toward, sky } from './plant-axis.js'
import { tepal, bud, filament } from './plant-blooms.js'
import { stock, shoot, leaved } from './plant-cut.js'

// An urn-shaped, fused corolla. The six small teeth and the constriction
// immediately behind them sit on the same surface as the swollen bell.
function muscari(b, def) {
  const { s, line, end } = stock(b, 31.681, 0.159, 0.772, 0.433, {
    dark: '#416437',
    fresh: '#9eb457',
    taper: 0.211,
    wave: 0.332,
    bend: 0.48,
    start: 14.35,
  })
  const N = 64
  for (let i = 0; i < N; i++) {
    const u = (i + 0.32) / N,
      a = i * gold + 0.043 * sin(7 * i)
    const t = 0.553 + 0.446 * (1 - (1 - u) ** 1.06)
    const base = line.getPoint(t)
    const f = frame(base, line.getTangent(t))
    const rad = 0.617 - 0.282 * u ** 2
    const p = f.point(a, rad, 0.089 + 0.221 * u)
    const d = f.ray(a, 0.467 + 0.117 * u, -1 + 2.054 * u ** 2.81).normalize()
    const g = frame(p, d, a)
    const size = (1 - 0.453 * u * u) * (0.937 + 0.129 * noise(i + 149))
    stalk(
      s,
      base,
      p,
      0.038,
      0.028,
      '#527733',
      '#839d66',
      f.ray(a, 0.036, 0.112),
      5,
      5,
    )
    const sterile = u > 0.798
    const blue = gradient(
      '#373189',
      sterile ? '#a79dd8' : '#6e8ce4',
      0.46 + 0.288 * noise(i + 39) + 0.154 * u,
    )
    s.patch(
      24,
      22,
      (v, t) => {
        const q = -TAU * v,
          rib = (0.5 + 0.5 * cos(6 * q + 0.64 * t)) ** 3
        const bulge = 0.393 * bell(t * 0.951) ** 0.681
        const lip = 0.09 * exp(-413 * (t - 0.976) ** 2)
        const r =
          size *
          (0.042 +
            bulge +
            lip +
            (sterile ? -0.183 * t ** 9 : 0) +
            0.021 * rib * bell(t))
        const y = size * (1.041 * t + 0.036 * sin(6 * q) * t ** 8)
        const c = gradient(
          '#291951',
          blue,
          0.138 + 0.761 * bell(t * 0.763) + 0.128 * rib,
        )
        const tint = sterile
          ? gradient(c, '#bac8ed', 0.719 * t ** 4)
          : gradient(c, '#f3f5ff', clamp((t - 0.921 + 0.007 * rib) * 15.2))
        return [g.point(q, r, y), tint, 0.834 - 0.181 * t]
      },
      1,
      true,
    )
    oval(
      s,
      g.at(0, 0.745 * size),
      d,
      0.219 * size,
      0.158 * size,
      '#36235d',
      sterile ? '#9884c9' : '#291c4d',
      4,
      11,
      6,
    )
    if (i % 3 === 0) s.focus(g.at(0, 0.514 * size), 0.548 * size)
  }
  // Narrow channelled leaves have a parallel silvery central stripe.
  leaved(
    s,
    line,
    def.leaves,
    (p, i, t, a) => {
      const d = polar(a, 0.563, 1)
      leaf(s, p, d, 12.379 - 2.293 * t, 0.421, '#265333', '#80a248', {
        handle: 0.081,
        shape: 0.463,
        curve: 0.111,
        fall: 0.332,
        fold: 0.326,
        sway: 0.046 * sin(7 * i),
        roll: face(d, sky),
        twist: 0.473 * sin(a),
        n: 16,
        m: 47,
        texture: (x, t, y) =>
          gradient(
            '#2a5233',
            '#a7bd67',
            0.164 +
              0.316 * t +
              0.136 * y +
              0.29 * (1 - y) ** 7 +
              0.061 * cos(7 * PI * x),
          ),
      })
    },
    0.032,
    0.136,
    0.688,
  )
  return s.finish()
}
// Lavender pairs of opposite narrow blades and increasingly compressed
// whorls of small tubular two-lipped flowers. Calyces remain at lower nodes.
function lavender(b, def) {
  const { s, line } = stock(b, 39.257, 0.102, -1.173, 0.853, {
    dark: '#55613f',
    fresh: '#82906b',
    taper: 0.412,
    wave: 0.593,
    bend: 0.491,
  })
  for (let j = 0; j < 11; j++) {
    const u = j / 10,
      t = 0.563 + 0.431 * (1 - (1 - u) ** 1.271)
    const count = j > 8 ? 5 : 7
    const axis = line.getTangent(t)
    // Paired papery bracts subtend each false whorl. Stagger individual
    // insertions in two small opposite fans along the real stem.
    const whorl = frame(line.getPoint(t - 0.005), axis)
    const turn = (j * PI) / 2 + 0.317 * sin(j * 2.36)
    for (const angle of [turn, turn + PI]) {
      const L = (1.06 - 0.525 * u) * (0.889 + 0.173 * noise(j + angle))
      tepal(
        s,
        whorl,
        angle,
        (t, x, y, v) => [
          L * (0.061 + 0.538 * t + 0.142 * v - 0.165 * y * y * v),
          L * (0.743 * t + 0.054 * v),
          L * (0.026 + 0.254 * v ** 0.887) * (1 - 0.381 * t),
        ],
        '#446444',
        '#876980',
        {
          kind: 5,
          n: 8,
          m: 10,
          cup: 0.228,
          bank: 0,
          turn: 0.054,
          ripple: 0.069,
          paint: (x, t, y, vein) =>
            gradient(
              '#48634a',
              '#a689a5',
              0.163 + 0.581 * t + 0.152 * y + 0.174 * vein,
            ),
        },
      )
    }
    for (let i = 0; i < count; i++) {
      const k = i + j * 31
      const offset = i % 2 ? PI : 0
      const wing =
        Math.floor(i / 2) - (Math.ceil((count - (i % 2)) / 2) - 1) / 2
      const a =
        turn + offset + ((wing * TAU) / count) * 0.866 + 0.178 * sin(4 * k)
      const p = line.getPoint(
        t - (0.018 + 0.118 * (1 - u)) * (0.041 + 0.126 * noise(k + 9)),
      )
      const d = frame(p, axis)
        .ray(
          a,
          0.766 - 0.536 * u + 0.217 * (noise(57 + k) - 0.5),
          0.742 + 0.21 * u + 0.225 * (noise(81 + k) - 0.5),
        )
        .normalize()
      const g = frame(p, d, face(d, Y) + 0.54 * (noise(k + 7) - 0.5)),
        length = (0.951 - 0.304 * u) * (0.861 + 0.292 * noise(k))
      const age = noise(k + 261)
      const spent = u < 0.53 && age < 0.46 - 0.69 * u
      const closed = !spent && (u > 0.85 || age < (u > 0.56 ? u - 0.28 : 0.143))
      const tint = gradient(
        '#492f65',
        spent ? '#998696' : '#9274a2',
        noise(k + 416),
      )
      s.patch(
        20,
        10,
        (q, t) => {
          const a = -TAU * q,
            z = sin(a)
          const rib = (0.5 + 0.5 * cos(10 * a)) ** 2,
            tooth = (0.5 + 0.5 * sin(5 * a)) ** 2
          const r =
            length *
            (0.063 +
              0.167 * bell(0.864 * t) ** 0.74 +
              0.017 * rib +
              0.026 * tooth * t ** 4)
          const c = gradient('#52614b', tint, 0.131 + 0.702 * t + 0.109 * rib)
          return [
            g.point(
              a,
              r,
              length * t * (0.941 + (0.113 + 0.059 * z) * tooth * t ** 4),
            ),
            gradient(c, '#ded7d5', 0.128 * rib * t + 0.101 * t ** 5),
            0.894,
          ]
        },
        5,
        true,
      )
      if (!spent) {
        const spread = closed ? 0 : 0.561 + 0.451 * noise(k + 179)
        const top = closed
          ? 1.124 + 0.324 * noise(k + 291)
          : 1.687 + 0.327 * noise(k + 284)
        const c = gradient('#5a4189', '#ad8ad7', 0.083 + 0.812 * noise(k + 59))
        // With +Z facing upwards, the short hood has two rounded lobes.
        // The three lower lobes project further forward and open downwards.
        s.patch(
          closed ? 22 : 36,
          13,
          (q, t) => {
            const a = -TAU * q,
              z = sin(a),
              x = cos(a)
            const lobe =
              (0.501 - 0.499 * sin(5 * a + 0.284 * x + 0.11 * cos(k) * z)) **
              0.619
            const lower = clamp(0.5 - 0.971 * z),
              v = bell(t)
            const r = closed
              ? 0.166 * v ** 0.613 + 0.009 + 0.012 * v * lobe
              : 0.101 +
                0.038 * t +
                spread * t ** 3 * (0.165 + 0.246 * lobe + 0.024 * lower)
            const tip = closed
              ? 0
              : t ** 5 *
                (0.232 * (1 - lobe) + 0.149 * z + 0.064 * (1 - abs(z)) * lower)
            const h = length * (0.701 + (top - 0.701) * t - tip)
            const col = gradient('#3f2b6a', c, 0.171 + 0.762 * t + 0.197 * lobe)
            const stripe =
              lower * exp(-17 * x * x) * exp(-23 * (t - 0.736) ** 2)
            const rim =
              0.143 * lobe * t ** 4 +
              0.131 * (0.5 + 0.5 * cos(a * 12 - 0.7 * t)) ** 4 * v
            return [
              g.at(
                r * length * x * (1 + 0.153 * lower),
                h,
                length *
                  (r * z * (1 + 0.217 * spread) +
                    0.067 * t * t -
                    0.111 * spread * lower * t ** 4),
              ),
              gradient(
                col,
                '#ebe1ff',
                closed
                  ? 0.085 * t + 0.141 * v * lobe
                  : rim + 0.492 * stripe + 0.067 * t,
              ),
              0.668,
            ]
          },
          1,
          true,
        )
        if (!closed) {
          for (const side of [-1, 1]) {
            const f = (x, y, z) =>
              g.at(side * length * x, length * y, length * z)
            filament(
              s,
              f(0.033, 1.01, 0.047),
              f(0.046, top - 0.421, 0.095),
              f(0.074, top - 0.211 + 0.039 * side, 0.09),
              length * 0.013,
              length * 0.027,
              {
                base: '#765998',
                tip: '#c0aada',
                anther: '#d8c1e2',
                pollen: '#f8f2e1',
                axis: d,
                n: 4,
                m: 4,
                size: 5,
              },
            )
          }
        }
      }
      if (i % 3 === 1)
        s.focus(
          g.at(0, length * (spent ? 0.732 : 1.155)),
          spent ? 0.327 : 0.523,
        )
    }
  }
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) => {
      const axis = line.getTangent(0.059 + 0.41 * t)
      const f = frame(o, axis, 1.372 * i)
      for (const k of [-1, 1]) {
        const dir = f
          .at(k * 0.729, 1)
          .sub(o)
          .normalize()
        const size = (5.483 - 2.341 * t) * (0.914 + 0.117 * noise(i + 3 * k))
        leaf(s, o, dir, size, 0.306 - t * 0.081, '#466152', '#9eae8e', {
          handle: 0.091,
          n: 12,
          m: 25,
          fold: 0.219,
          roll: face(dir, sky),
          shape: 0.633,
          twist: 0.153 * sin(a + k),
          curve: 0.076,
          fall: 0.141,
          texture: (x, t, y) =>
            gradient(
              '#405a4c',
              '#abb899',
              0.254 +
                0.288 * t +
                0.233 * y +
                0.146 * (1 - y) ** 11 +
                0.076 * cos(x * PI * 5),
            ),
        })
      }
    },
    0.059,
    0.469,
    0.563,
  )
  return s.finish(0.869)
}

// Caspia: sparse forked panicles with paper calyces. The lighter inner
// flower opens on only some of the short lateral spikelets.
function caspia(b, def) {
  const { s, line, at, end } = stock(b, 42.723, 0.139, 0.742, 0.364, {
    dark: '#55482b',
    fresh: '#82833c',
    taper: 0.312,
    bend: 0.531,
  })
  const points = [
    [0.135, -7.75, 30.61, 1.64],
    [0.194, 7.14, 31.872, -1.77],
    [0.246, 1.28, 32.273, 5.12],
    [0.351, -5.574, 35.227, -4.148],
    [0.413, 6.736, 37.668, 1.193],
    [0.511, 3.727, 38.13, -3.736],
    [0.578, -5.129, 38.538, 2.133],
    [0.711, -2.046, 41.367, -1.461],
  ]
  function spray(path, k) {
    for (let j = 0; j < 5; j++) {
      const t = 0.369 + 0.156 * j,
        root = path.getPoint(t),
        key = k * 31 + j
      const axis = path.getTangent(t)
      const dir = frame(root, axis)
        .ray(j * gold + 1.97 * k, 0.741 - 0.131 * j, 1)
        .normalize()
      const end = along(
        root,
        dir,
        (1.937 + 2.217 * noise(key + 593)) * (1 - 0.153 * j),
      )
      const strand = shoot(s, root, end, 0.034, {
        m: 7,
        n: 5,
        taper: 0.49,
        x: 0.312 * sin(key),
        rise: -0.184,
        baseColor: '#4a6327',
        tipColor: '#a79469',
      })
      const n = j === 4 ? 6 : 5
      for (let i = 0; i < n; i++) {
        const q = 0.172 + (0.828 * i) / (n - 1)
        const p = strand.getPoint(q),
          a = PI * i + 0.591 * j + 0.233 * k
        const tilt = frame(p, dir)
          .ray(a, 0.596 - 0.387 * q, 1)
          .normalize()
        const f = frame(p, tilt, a)
        const size = 0.822 + 0.322 * noise(i + 37 * key)
        const tone = gradient('#894e92', '#e5b4d0', noise(key * 19 + i + 138))
        s.patch(
          10,
          7,
          (u, t) => {
            const a = -TAU * u,
              rib = 0.5 + 0.5 * cos(5 * a)
            const r =
              0.033 +
              0.147 * t ** 0.771 +
              0.079 * bell(t * 0.74) +
              0.091 * rib * t ** 4
            const c = gradient(
              '#606237',
              tone,
              clamp((t - 0.187 + 0.133 * rib) * 2.9),
            )
            return [
              f.point(a, r * size, size * t * (0.491 + 0.109 * rib * t ** 4)),
              gradient(c, '#ffe2f8', 0.187 * t + 0.183 * rib),
              0.738,
            ]
          },
          1,
          true,
        )
        if ((i + j + k) % 4 === 1) {
          s.patch(
            10,
            4,
            (u, t) => {
              const a = -TAU * u
              return [
                f.point(
                  a,
                  (0.035 + 0.182 * t ** 3) * size,
                  size * (0.397 + 0.276 * t + 0.081 * cos(5 * a) * t ** 3),
                ),
                gradient('#a87f8c', '#fff6ff', 0.207 + 0.779 * t),
                0.586,
              ]
            },
            1,
            true,
          )
        }
      }
      if (j % 2 === 1) s.focus(strand.getPoint(0.684), 1.038)
    }
  }
  for (const [k, [t, x, h, z]] of points.entries()) {
    const p = line.getPoint(t),
      tip = at(x, h, z)
    const path = shoot(s, p, tip, 0.074, {
      x: 0.137 * x,
      z: 0.14 * z,
      rise: -1.451,
      n: 6,
      m: 19,
      taper: 0.494,
      baseColor: '#50612e',
      tipColor: '#958c57',
    })
    spray(path, k)
  }
  const tip = shoot(s, line.getPoint(0.936), at(-0.38, 43.338, 0.214), 0.036, {
    m: 4,
    n: 4,
    taper: 0.764,
  })
  spray(tip, 11)
  const spire = shoot(s, end, at(1.45, 43.353, 0.413), 0.041, {
    m: 6,
    n: 5,
    taper: 0.67,
    rise: -0.083,
    baseColor: '#758337',
    tipColor: '#aca26b',
  })
  spray(spire, 12)
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) => {
      const d = polar(a, 0.946, 0.813)
      leaf(s, o, d, 6.824 - 1.447 * t, 0.726, '#476338', '#8d954a', {
        handle: 0.153,
        shape: 0.981,
        skew: 0.296,
        curve: 0.048,
        fall: 0.096,
        teeth: 8,
        edge: 0.042,
        roll: face(d, sky),
        n: 13,
        m: 32,
      })
    },
    0.047,
    0.261,
    0.831,
  )
  return s.finish()
}
function wax(b, def) {
  const { s, line, at } = stock(b, 43.217, 0.109, -0.572, 0.741, {
    dark: '#65452e',
    fresh: '#756b32',
    taper: 0.433,
    wave: 0.287,
    bend: 0.243,
  })
  const tracks = [
    [0.154, -4.739, 31.941, 0.338],
    [0.267, 5.737, 33.165, -1.781],
    [0.418, 3.914, 39.259, 2.773],
    [0.552, -4.836, 38.87, -2.275],
    [0.635, 2.631, 41.663, -2.332],
  ]
  function blossom(o, d, R, key) {
    const f = frame(o, d, key)
    const cream = gradient('#eb8d9e', '#ffe7e2', noise(key))
    // Five shallow, waxy bowls surrounding a recessed wine-coloured disc.
    s.patch(
      20,
      10,
      (u, t) => {
        const a = -TAU * u,
          stamp = (0.5 + 0.5 * cos(5 * a)) ** 3
        const r = R * (0.093 + 0.354 * t + 0.094 * bell(t))
        const colour = gradient('#59722b', '#b43a5b', t * 0.95)
        return [
          f.point(a, r, R * t * (0.437 + 0.077 * stamp * t ** 5)),
          gradient(colour, '#edb28a', stamp * 0.274),
          0.87,
        ]
      },
      5,
      true,
    )
    for (let i = 0; i < 5; i++) {
      const a = (i * TAU) / 5
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => [
          R * (0.364 + 0.629 * t - 0.041 * y * t ** 3),
          R * (0.416 + 0.168 * t - 0.126 * v + 0.097 * cos(3 * i) * t ** 3),
          R * (0.041 + 0.406 * v ** 0.539) * (0.773 + 0.414 * t),
          0.015 * v,
        ],
        '#b73652',
        cream,
        {
          n: 8,
          m: 11,
          bank: 0.092 * sin(i),
          cup: 0.279,
          turn: 0.086,
          ripple: 0.033,
        },
      )
    }
    oval(
      s,
      f.at(0, R * 0.336),
      d,
      0.36 * R,
      0.13 * R,
      '#582224',
      '#982648',
      4,
      12,
      6,
    )
    for (let j = 0; j < 10; j++) {
      const a = (TAU * j) / 10
      const p = f.point(a, 0.294 * R, 0.571 * R)
      sliver(
        s,
        f.point(a, 0.354 * R, 0.373 * R),
        p,
        f.ray(a + PI / 2),
        0.052 * R,
        '#b52447',
        '#ffd8b2',
        f.ray(a, 0.029),
        4,
        3,
        0.56,
      )
      oval(s, p, d, 0.035 * R, 0.054 * R, '#ffd9b6', '#fcdc78', 4, 5, 3)
    }
    oval(
      s,
      f.at(0, 0.489 * R),
      d,
      0.067 * R,
      0.168 * R,
      '#c2616c',
      '#fdeae3',
      4,
      8,
      6,
    )
    s.focus(f.at(0, 0.45 * R), R)
  }
  const paths = [line]
  for (const [t, x, y, z] of tracks) {
    const tip = at(x, y, z)
    paths.push(
      shoot(s, line.getPoint(t), tip, 0.063, {
        rise: -0.535,
        x: x * 0.138,
        z: z * 0.034,
        m: 13,
        n: 6,
        baseColor: '#815734',
        tipColor: '#728a38',
      }),
    )
  }
  paths.forEach((p, i) => {
    for (let j = 0; j < 4; j++) {
      const k = 13 * i + j,
        a = 1.346 + j * gold + 0.716 * i
      const q = (i ? 0.488 : 0.785) + (i ? 0.167 : 0.069) * j
      const root = p.getPoint(q)
      const f = frame(root, p.getTangent(q)),
        d = f.ray(a, j === 3 ? 0.332 : 0.981, j === 3 ? 1 : 0.533).normalize()
      const o = along(root, d, j === 3 ? 0.15 : 0.658)
      stalk(
        s,
        root,
        o,
        0.034,
        0.027,
        '#668537',
        '#a05737',
        V(0.03, 0.022, 0),
        5,
        3,
      )
      if (j === 1 || k % 9 === 2)
        bud(s, o, d, 0.394, 0.882, '#a3284b', '#fab9ba', k, {
          over: 0.427,
          n: 15,
          m: 10,
        })
      else
        blossom(
          o,
          d,
          (j === 3 ? 1.167 : 0.954) * (0.916 + 0.083 * noise(k + 2)),
          k,
        )
    }
    if (!s.visible(i)) return
    for (let j = 0; j < 8; j++) {
      const t = (i ? 0.084 : 0.114) + j * (i ? 0.033 : 0.081)
      const origin = p.getPoint(t),
        axis = p.getTangent(t)
      for (let k = 0; k < 2; k++) {
        const f = frame(origin, axis),
          a = j * 1.581 + PI * k + i
        const d = f
          .ray(a, 1.034 + 0.174 * sin(i + 2 * j), 0.611 + 0.016 * j)
          .normalize()
        const L = (2.198 + 0.597 * noise(i * 24 + j * 3 + k)) * (1 - 0.059 * j)
        leaf(s, origin, d, L, 0.087, '#37592a', '#829641', {
          handle: 0.085,
          petiole: 0.024,
          roll: face(d, sky),
          curve: 0.053,
          fall: 0.082,
          shape: 0.414,
          twist: 0.102,
          fold: 0.623,
          n: 4,
          m: 8,
        })
      }
    }
  })
  return s.finish(0.651)
}

// On winter wood the golden outer tepals are translucent, with maroon
// staining on the short inner rank. Dormant nodes lie close to the twig.
function fragrant(b) {
  const { s, line, at } = stock(b, 46.147, 0.217, -1.161, 0.146, {
    dark: '#483529',
    fresh: '#6b5032',
    taper: 0.329,
    wave: 0.918,
    bend: 0.237,
  })
  const twigs = [
    [0.219, -6.737, 32.85, 1.521],
    [0.352, 6.837, 36.49, -1.389],
    [0.621, -5.543, 40.774, -1.56],
    [0.747, 3.681, 43.627, 1.323],
  ]
  const all = [line]
  for (const [i, [t, x, h, z]] of twigs.entries()) {
    const origin = line.getPoint(t),
      tip = at(x, h, z)
    const mid = origin
      .clone()
      .lerp(tip, 0.489)
      .add(V(0.37 * sin(i), 0.317, 0.517 * cos(4 * i)))
    const path = wood(
      s,
      [
        origin,
        mid,
        mid
          .clone()
          .lerp(tip, 0.506)
          .add(V(x * 0.082, -0.341, -0.287)),
        tip,
      ],
      0.094,
      0.047,
      '#483529',
      '#785537',
      9,
      17,
    )
    all.push(path)
    const q = path.getPoint(0.334)
    const p = offset(q, x * 0.401, 2.627, 1.546 * cos(i + 3))
    stalk(s, q, p, 0.074, 0.051, '#533924', '#71562e', V(0.13, -0.073, 0.138))
    bud(s, p, toward(q, p), 0.281, 0.642, '#654329', '#d2ad52', i, {
      green: '#624734',
      over: 0.61,
      focus: false,
    })
  }
  function flower(p, d, R, k) {
    const f = frame(p, d, k * 0.311)
    oval(s, p, d, 0.254, 0.221, '#69472a', '#a67c28', 5, 9, 6)
    for (let j = 0; j < 3; j++) {
      const n = j === 1 ? 8 : 6
      for (let i = 0; i < n; i++) {
        const a = (TAU * i) / n + gold * j + 0.047 * sin(i + 2 * k)
        const L = R * (0.966 - j * 0.243) * (0.928 + 0.151 * noise(i + k))
        const H = R * (0.365 + 0.147 * j + 0.201 * noise(i + k * 19))
        const col = gradient('#dea02e', '#ffe374', noise(i * 7 + j + k))
        tepal(
          s,
          f,
          a,
          (t, x, y, v) => [
            0.066 + L * (0.926 * t + 0.216 * v - 0.13 * j * t ** 3),
            H * t - 0.127 * v + 0.067 * x * t * cos(k + i),
            R * (0.028 + (0.262 - 0.054 * j) * v ** 0.713),
            0.031 * v,
          ],
          null,
          null,
          {
            n: 7,
            m: 11,
            cup: 0.391,
            turn: 0.225,
            bank: 0.244 * sin(i),
            thin: 0.174,
            paint: (x, t, y, vein) => {
              const core = j === 2 ? '#69172b' : j === 1 ? '#b67022' : '#ad8131'
              return gradient(
                core,
                col,
                0.076 +
                  (j === 2 ? 0.794 * t ** 2 : 0.912 * t) +
                  0.104 * y +
                  0.063 * vein,
              )
            },
          },
        )
      }
    }
    oval(s, f.at(0, 0.236), d, 0.214, 0.309, '#78272c', '#805522', 4, 12, 7)
    for (let j = 0; j < 8; j++) {
      const a = (j * TAU) / 8
      oval(
        s,
        f.point(a, 0.204, 0.538),
        d,
        0.059,
        0.117,
        '#7f342b',
        '#edb038',
        4,
        6,
        4,
      )
    }
    s.focus(f.at(0, 0.394 * R), R * 0.882)
  }
  for (const [i, path] of all.entries()) {
    const n = i ? 6 : 10
    for (let j = 0; j < n; j++) {
      const t = i
        ? 0.183 + (0.817 * j) / (n - 1)
        : 0.258 + (0.742 * j) / (n - 1)
      const p = path.getPoint(t),
        axis = path.getTangent(t)
      const k = 13 * i + j,
        a = gold * k + 0.496 * sin(k)
      const f = frame(p, axis),
        d = f.ray(a, 1, 0.17 + 0.43 * cos(k + 1)).normalize()
      const joint = along(p, d, 0.244)
      oval(s, p, axis, i ? 0.11 : 0.171, 0.126, '#3c2a1e', '#796139', 3, 9, 5)
      stalk(s, p, joint, 0.078, 0.059, '#71572f', '#866332')
      if (i ? [1, 3, 5].includes(j) : [1, 3, 5, 7, 9].includes(j)) {
        const R = (1.267 + 0.376 * noise(k + 59)) * (j === 5 ? 0.832 : 1)
        flower(joint, d, R, k)
      } else {
        bud(
          s,
          joint,
          d,
          0.326 + 0.142 * noise(k),
          0.844,
          '#986529',
          '#f4d849',
          a,
          {
            green: '#734722',
            count: 6,
            over: 0.418,
            n: 12,
            m: 10,
            focus: false,
          },
        )
      }
      if (j % 2 === 0)
        oval(
          s,
          f.point(a + PI, 0.151),
          d,
          0.114,
          0.184,
          '#5a4129',
          '#855536',
          5,
          7,
          5,
        )
    }
  }
  return s.finish(0.713)
}
function flag(s, line, count, w, len, base, tip, phase) {
  leaved(
    s,
    line,
    count,
    (p, i, t, a) => {
      const d = polar(a, 0.683 + 0.168 * t, 1)
      leaf(
        s,
        p,
        d,
        len * (1 - 0.271 * t) * (0.878 + 0.177 * noise(i + 63)),
        w * (1 - 0.239 * t),
        base,
        tip,
        {
          handle: 0.062,
          shape: 0.738,
          roll: face(d, sky),
          fold: 0.292,
          twist: 0.581 * sin(a * 3),
          curve: 0.119,
          fall: 0.415,
          sway: 0.126 * cos(3 * i),
          n: 14,
          m: 53,
          texture: (x, t, y) =>
            gradient(
              base,
              tip,
              0.161 +
                0.319 * t +
                0.214 * y +
                0.093 * cos(6 * PI * x) +
                0.237 * (1 - y) ** 14,
            ),
        },
      )
    },
    0.033,
    0.503,
    phase,
  )
}
// Bristles are extremely narrow, curved, tapered ribbons attached to the
// base of each spikelet. A separate spine carries the weight of the ear.
function bristles(b, def) {
  const fountain = b.type === 212
  const { s, line, end, at } = stock(
    b,
    fountain ? 33.032 : 32.891,
    fountain ? 0.103 : 0.089,
    fountain ? 1.921 : -0.93,
    0.368,
    {
      dark: fountain ? '#645532' : '#43652d',
      fresh: fountain ? '#ad8f58' : '#83a23e',
      taper: 0.68,
      bend: 0.188,
      wave: 0.246,
    },
  )
  const points = fountain
    ? [
        end,
        at(2.928, 38.718, 0.198),
        at(5.463, 44.277, -0.91),
        at(9.88, 48.341, -0.35),
        at(14.142, 49.94, 0.516),
      ]
    : [
        end,
        at(-1.476, 35.615, -0.661),
        at(-2.653, 38.237, -0.96),
        at(-4.346, 40.623, -0.376),
      ]
  const tone = fountain ? '#ac8873' : '#7c9325',
    dark = fountain ? '#6a493c' : '#42611e'
  const spine = wood(s, points, 0.071, 0.029, dark, tone, 9, 46)
  const N = fountain ? 331 : 283
  for (let i = 0; i < N; i++) {
    const t = (i + 0.148) / N,
      a = i * gold + 0.13 * sin(8 * i)
    const p = spine.getPoint(t),
      axis = spine.getTangent(t),
      f = frame(p, axis)
    const size =
      (fountain ? 0.934 : 0.661) *
      (0.534 + 0.486 * bell(t) ** 0.712) *
      (0.787 + 0.322 * noise(i + 15))
    const dir = f.ray(a, 0.791 - 0.263 * t, 0.877 + 0.167 * t).normalize()
    const seed = f.point(a, size * 0.398, size * 0.426)
    const c = gradient(dark, tone, noise(13 * i))
    const end = gradient(
      tone,
      fountain ? '#ead6bb' : '#bdd260',
      0.141 + 0.782 * noise(i + 319),
    )
    sliver(s, p, seed, f.ray(a + PI / 2), 0.041, c, end, V(), 3, 3, 0.561)
    oval(s, seed, dir, 0.108 * size, 0.347 * size, c, end, 4, 6, 5, 0.861, a)
    for (let k = 0; k < (fountain ? 6 : 5); k++) {
      const key = i * 11 + k
      const b = a + 0.719 * (noise(key) - 0.5)
      const width =
        size * (fountain ? 1.747 : 1.425) * (0.718 + 0.621 * noise(key + 317))
      const h =
        size * (fountain ? 2.939 : 1.067) * (0.763 + 0.43 * noise(key + 37))
      const tip = f.point(b, width, h, 0.182 * sin(i + k))
      const o = f.point(a, 0.173 * size, 0.182 * size)
      const bias = f.ray(a + 0.214 * sin(key), width * 0.179, -h * 0.152)
      sliver(
        s,
        o,
        tip,
        f.ray(b + PI / 2),
        fountain ? 0.017 : 0.012,
        c,
        end,
        bias,
        1,
        fountain ? 6 : 4,
        0.044,
        2,
      )
    }
    if (i % 21 === 2) s.focus(seed, size * 1.208)
  }
  flag(
    s,
    line,
    def.leaves,
    fountain ? 0.471 : 0.794,
    fountain ? 22.817 : 15.134,
    fountain ? '#615336' : '#305d28',
    fountain ? '#c7a384' : '#a8b442',
    fountain ? 0.451 : 3.814,
  )
  return s.finish(0.863)
}

// A golden rachis with two staggered rows of spikelets. Each bears
// lobed grains between a pair of keeled glumes and thin terminal awns.
function wheat(b, def) {
  const { s, line, end, at } = stock(b, 35.53, 0.116, 0.465, 0.291, {
    dark: '#9a6634',
    fresh: '#d7b169',
    wave: 0.248,
    bend: 0.373,
    taper: 0.782,
  })
  const spine = wood(
    s,
    [
      end,
      at(0.82, 38.58, 0.146),
      at(1.571, 41.813, -0.277),
      at(2.319, 44.01, -0.207),
    ],
    0.109,
    0.043,
    '#a2712d',
    '#edc86d',
    8,
    37,
  )
  for (let i = 0; i < 22; i++) {
    const u = (i + 0.5) / 22,
      p = spine.getPoint(u),
      d = spine.getTangent(u)
    const a = PI * i + 0.118 * sin(i * 3) + 0.366 * u
    const dir = frame(p, d)
        .ray(a, 0.428 - 0.088 * u, 1)
        .normalize(),
      g = frame(p, dir, a)
    const size =
      (0.711 + 0.361 * bell(u) ** 0.547) * (0.911 + 0.128 * noise(i + 44))
    for (let k = 0; k < 3; k++) {
      const o = g.at(
        (k - 1) * 0.142 * size,
        (0.683 + 0.157 * k) * size,
        (k % 2 ? 0.216 : -0.113) * size,
      )
      const f = frame(o, dir, a)
      oval(
        s,
        o,
        dir,
        0.208 * size,
        0.504 * size,
        '#8c4c1f',
        '#e6b64e',
        4,
        11,
        10,
        0.696,
        a,
        (q, t) => 1 + 0.037 * cos(4 * q),
      )
      for (const j of [-1, 1]) {
        const h = (k === 1 ? 1.188 : 1.093) * size
        s.patch(
          8,
          13,
          (v, t) => {
            const x = v * 2 - 1,
              y = abs(x),
              q = x * 1.974 + (j > 0 ? 0 : PI)
            const r = (0.027 + 0.209 * bell(t) ** 0.653) * size
            const p = f.point(q, r, h * (t - 0.484) + 0.013 * cos(3 * x))
            const c = gradient(
              '#a66629',
              '#f5d078',
              0.222 + 0.544 * t + 0.156 * y + 0.091 * cos(4 * PI * x),
            )
            return [p, gradient(c, '#ffeb9c', 0.323 * (1 - y) ** 8), 0.841]
          },
          1,
        )
      }
      const tip = g.at(
        (k - 1) * 0.142 * size,
        (1.194 + 0.157 * k) * size,
        (k % 2 ? 0.216 : -0.113) * size,
      )
      const q = g.at(
        0.146 + 0.711 * (k - 1),
        size * (3.061 + 1.09 * noise(3 * i + k)),
        0.528 * (k % 2 ? 0.683 : -0.691),
      )
      sliver(
        s,
        tip,
        q,
        g.z,
        0.026,
        '#c38b3b',
        '#f9db8a',
        g.ray(k * gold, 0.146),
        1,
        8,
        0.113,
      )
    }
    for (let j = 0; j < 2; j++) {
      const angle = PI * j + 1.413
      tepal(
        s,
        g,
        angle,
        (t, x, y, v) => [
          size * (0.019 + 0.308 * t + 0.181 * v - 0.219 * t ** 4),
          size * 1.338 * t,
          size * (0.021 + 0.264 * v ** 0.72),
        ],
        '#966329',
        '#f8d583',
        { n: 11, m: 15, kind: 5, cup: 0.419, ripple: 0.043 },
      )
    }
    if (i % 2 === 1) s.focus(g.at(0, 0.782), 0.761)
  }
  flag(s, line, def.leaves, 0.511, 14.81, '#8e6a2d', '#e8c974', 2.728)
  return s.finish()
}
export function grow(b, def) {
  switch (b.type) {
    case 207:
      return muscari(b, def)
    case 208:
      return lavender(b, def)
    case 209:
      return caspia(b, def)
    case 210:
      return wax(b, def)
    case 211:
      return fragrant(b)
    case 212:
    case 213:
      return bristles(b, def)
    case 214:
      return wheat(b, def)
  }
}
