import {
  V,
  PI,
  TAU,
  gold,
  sin,
  cos,
  sqrt,
  abs,
  exp,
  mix,
  clamp,
  noise,
  bell,
  gradient,
  frame,
  polar,
  curve,
  stem,
  stalk,
  oval,
  leaf,
} from './plant-kit.js'
import { face, sky } from './plant-axis.js'
import { tepal, filament, calyx, bud } from './plant-blooms.js'
import { stock, shoot, leaved, nerves } from './plant-cut.js'

// Tree peonies have broader, deeply cleft leaflets and a woody stem.
// Herbaceous peonies use narrow, entire blades on a reddish petiole.
function foliage(s, line, tree, phase) {
  leaved(
    s,
    line,
    3,
    (base, i, t, a) => {
      const d = polar(a, 1, 0.292 + 0.391 * t).normalize(),
        f = frame(base, d, face(d, sky))
      const size = (1.084 - 0.248 * t) * (tree ? 1.062 : 0.922)
      const stalkTip = f.at(0, 4.29 * size, 0.264)
      const path = shoot(s, base, stalkTip, 0.108, {
        x: 0.171 * cos(a),
        rise: 0.279,
        n: 8,
        m: 12,
        taper: 0.643,
        baseColor: tree ? '#58482b' : '#743b32',
        tipColor: '#74823a',
      })
      for (const j of [-1, 0, 1]) {
        const end = path.getPoint(j ? 0.477 : 1)
        const arm = f
          .at(j * 1.042, j ? 0.632 : 1, 0)
          .sub(base)
          .normalize()
        const axis = frame(end, arm, face(arm, f.z))
        const mid = axis.at(0, size * (j ? 2.882 : 1.823), 0.13)
        stalk(s, end, mid, 0.066, 0.048, '#6d5a26', '#7d9638')
        for (const k of [-1, 0, 1]) {
          const upper = axis
            .at(k * 0.67, k ? 0.725 : 1, 0.111)
            .sub(end)
            .normalize()
          const q = i * 9 + 3 * j + k,
            length = size * (k ? 3.372 : 5.41) * (0.881 + 0.247 * noise(q + 19))
          const roll = face(upper, f.z) + 0.216 * sin(q)
          const width = length * (tree ? 0.344 : 0.206) * (k ? 0.888 : 1)
          if (tree) {
            // Deep asymmetric sinuses in the apical half of each leaflet.
            const g = frame(mid, upper, roll)
            s.patch(
              18,
              23,
              (u, t) => {
                const x = 2 * u - 1,
                  y = abs(x),
                  v = bell(t)
                const cut = exp(-162 * (y - 0.412 + 0.036 * x) ** 2)
                const r =
                  length * (t - 0.277 * cut * t ** 3 - 0.065 * y * t ** 5)
                const w = width * (0.021 + v ** 0.69) * (0.719 + 0.444 * t)
                const vein =
                  (0.5 + 0.5 * cos(5 * PI * (2 * t - 0.416 * y))) ** 8
                const p = g.at(
                  w * x + 0.102 * v,
                  r,
                  length * (0.083 * v - 0.142 * t ** 2) +
                    w * (0.15 * y ** 2 + 0.124 * x * sin(q) + 0.047 * vein),
                )
                return [
                  p,
                  gradient(
                    '#224531',
                    '#7e9b44',
                    0.128 +
                      0.442 * t +
                      0.147 * y +
                      0.164 * vein +
                      0.204 * (1 - y) ** 14,
                  ),
                  0.682,
                ]
              },
              2,
            )
          } else {
            leaf(s, mid, upper, length, width, '#19382a', '#7d9241', {
              handle: 0.14,
              roll,
              shape: 0.941,
              skew: -0.134,
              twist: 0.31 * cos(q),
              curve: 0.097,
              fall: 0.193,
              sway: 0.048 * sin(q),
              fold: 0.214,
              n: 12,
              m: 23,
              texture: nerves('#204329', '#759244', 7, 0.75, 0.104),
            })
          }
        }
      }
    },
    0.042,
    0.541,
    phase,
  )
}
function fertile(s, f, R, tree) {
  const r = (tree ? 0.248 : 0.218) * R
  const count = tree ? 163 : 148
  // A ring of stamens leaves the stigmas visible in the centre.
  for (let i = 0; i < count; i++) {
    const a = gold * i,
      u = sqrt((i + 0.574) / count)
    const height = R * (0.308 + 0.159 * noise(i + 5) - 0.091 * u ** 2)
    const width = r * (0.421 + 0.869 * u) * (0.902 + 0.184 * noise(i + 571))
    const end = f.point(a, width, height)
    const d = f.ray(a, 0.621 * u, 1 - 0.079 * u).normalize()
    filament(
      s,
      f.point(a, width * 0.692, 0.159),
      f.point(a - 0.237, width * 0.748, height * 0.529),
      end,
      0.035,
      0.079,
      {
        n: 5,
        m: 6,
        size: 6,
        base: tree ? '#af1841' : '#ae592b',
        tip: tree ? '#f19a31' : '#fec94c',
        anther: '#d88918',
        pollen: '#ffe37a',
        axis: d,
        shape: 1.96,
      },
    )
  }
  oval(s, f.at(0, 0.452), f.y, 0.944, 0.573, '#a47b39', '#ebbb58', 4, 16, 10)
  for (let j = 0; j < 5; j++) {
    const a = (TAU * j) / 5
    const d = f.ray(a, 0.36, 1).normalize(),
      tip = f.point(a, 0.623, 1.973)
    oval(
      s,
      f.point(a, 0.433, 1.083),
      d,
      0.309,
      0.874,
      '#7f8d36',
      '#c7c467',
      4,
      14,
      13,
    )
    const tone = tree ? '#731032' : '#be4041'
    oval(s, tip, d, 0.21, 0.192, tone, '#f8876b', 4, 10, 8, 0.61, a)
    tepal(
      s,
      frame(tip, d),
      a,
      (t, x, y, v) => [0.371 * t, 0.109 * t + 0.119 * v, 0.041 + 0.166 * v],
      tone,
      '#ffb387',
      { kind: 4, n: 9, m: 9 },
    )
  }
}
// Guard petals have broad irregular rims, radiating folded veins and
// narrow claws. Inner petaloids in the double forms are built separately.
function guards(s, f, R, type) {
  const tree = type <= 196,
    pink = type === 196,
    full = type === 197
  const petals =
    type === 195
      ? [9, 9, 8, 6]
      : pink
        ? [9, 10, 10]
        : full
          ? [7, 8, 10]
          : [9, 8, 7]
  const deep = ['#650c23', '#af3051', '#c27774', '#ae3431'][type - 195]
  const base = ['#b71e45', '#ee8f9f', '#f7d5cb', '#e86251'][type - 195]
  const rim = ['#f47a9b', '#ffebe5', '#fffaf5', '#ffb897'][type - 195]
  for (let j = 0; j < petals.length; j++) {
    const n = petals[j],
      layer = j / (petals.length - 1)
    for (let i = 0; i < n; i++) {
      const k = j * 37 + i + type,
        a = (TAU * i) / n + j * gold + 0.088 * (noise(k + 5) - 0.5)
      const L =
        R *
        (0.944 - (full ? 0.181 : pink ? 0.222 : 0.292) * layer) *
        (0.947 + 0.117 * noise(k))
      const H =
        R *
        ((full ? 0.251 : pink ? 0.29 : tree ? 0.271 : 0.167) +
          layer * (full ? 0.294 : tree ? 0.346 : 0.299) +
          0.183 * noise(k + 11))
      const side = sin(k * 7),
        tip = gradient(base, rim, 0.199 + 0.562 * noise(k + 94))
      s.patch(
        28,
        27,
        (u, t) => {
          const x = u * 2 - 1,
            y = abs(x),
            v = bell(t)
          const main = cos(6 * x + 1.33 * t + 0.827 * k)
          const wrinkled = pink
            ? 0.516 * sin(10.35 * x + 3.88 * t + k) +
              0.204 * sin(21.96 * x - t * 3 + 0.384 * k)
            : sin(14.671 * x + 4 * t + k) +
              0.48 * sin(33 * x - t * 3 + 0.384 * k)
          const groove =
            (0.5 + 0.5 * sin(22 * x + 3.742 * t + sin(t * 6) + k)) ** 5
          const nick = pink
            ? (0.5 + 0.5 * sin(7.314 * x - k + 0.38 * side)) ** 3
            : (0.5 + 0.5 * sin(9.694 * x - k + 0.38 * side)) ** 7
          const w =
            0.119 +
            R *
              (full ? 0.554 : 0.476) *
              (0.806 + 0.253 * noise(k + 81)) *
              (0.264 + 0.743 * t + 0.243 * v)
          const round =
            0.186 * y ** 2 +
            (full ? 0.041 : pink ? 0.031 : 0.056) * nick +
            0.012 * wrinkled
          // The edge approaches the lip monotonically, even in a deep notch.
          const path = t - t ** 2.21 * round
          const r =
            R * 0.077 +
            L *
              (path +
                0.098 * v +
                0.066 * layer * v -
                (full ? 0.038 : 0.063) * layer * path ** 4) +
            0.089 * w * x * side
          const h =
            0.171 +
            H * path -
            R * (0.056 * v + 0.031 * layer * v) +
            w *
              (0.32 * y ** 2 +
                (pink ? 0.157 : 0.179) * main +
                (pink ? 0.05 : 0.076) * wrinkled +
                0.13 * x * side -
                (pink ? 0.016 : 0.064) * groove) *
              t ** 1.81
          const point = f.point(
            a + 0.161 * t + (pink ? 0.02 : 0.037) * t * main,
            r,
            h,
            x * w * (0.148 + 0.839 * bell(0.731 * t) ** 0.613),
          )
          const c = gradient(
            deep,
            tip,
            0.103 +
              0.871 * t ** 0.737 +
              0.093 * main +
              0.039 * wrinkled +
              0.061 * groove,
          )
          const petal = gradient(
            c,
            rim,
            0.106 + 0.137 * y ** 6 + 0.282 * t ** 5 + 0.06 * groove,
          )
          const stain =
            tree && !pink
              ? exp(-6 * x * x) * clamp((0.446 - t + 0.036 * wrinkled) * 11)
              : 0
          return [
            point,
            gradient(petal, '#561134', 0.816 * stain),
            0.744 - 0.217 * t + 0.072 * groove,
          ]
        },
        1,
      )
    }
  }
}
// The folded inner petaloids are ordered on a domed base. Each radial
// band overlaps its neighbours with a small common lean, so their exposed
// tips tuck behind one another instead of cutting through the next strip.
function petaloids(s, f, R) {
  const counts = [4, 7, 10, 13, 16, 20, 24]
  let index = 0
  for (let j = 0; j < counts.length; j++) {
    const n = counts[j],
      layer = j / 6
    for (let i = 0; i < n; i++, index++) {
      const k = index + 823
      const a = (TAU * (i + 0.113 * noise(k))) / n + j * gold
      const side = sin(k * 7.61),
        split = (noise(k + 127) - 0.5) * 0.9
      const rise =
        0.941 -
        0.223 * layer ** 2 +
        0.144 * (noise(k + 99) - 0.5) +
        0.019 * sin(4 * a + j * 0.391) +
        0.021 * sin(PI * layer) +
        0.016 * cos(2 * a + j)
      const shade = gradient(
        '#eb5e80',
        '#ffe1dc',
        0.273 + 0.492 * noise(k + 31) + 0.135 * layer,
      )
      const border = gradient(shade, '#fff1eb', 0.271 + 0.247 * noise(k + 728))
      const radius = 0.09 + 0.523 * layer + 0.027 * (noise(k + 55) - 0.5)
      const width = ((0.773 + 0.223 * noise(k + 97)) * TAU) / n
      s.patch(
        18,
        14,
        (u, t) => {
          const x = 2 * u - 1,
            y = abs(x),
            v = bell(t)
          const fold = sin(5.7 * x + 0.981 * k + 2.37 * t)
          const seam = 0.5 + 0.5 * sin(11.86 * x + 0.89 * k + 2.37 * t)
          const vein =
            (0.5 + 0.5 * cos(18.73 * x + 0.2 * sin(13 * t) + side)) ** 5
          const nick =
            (0.009 + 0.016 * noise(k + 48)) * exp(-15 * (x - split) ** 2) +
            0.007 * seam ** 2
          // A rounded shoulder, with a shallow off-centre nick at the lip.
          const shape =
            j === 0
              ? rise *
                (0.096 * y ** 2 +
                  0.011 * fold +
                  0.007 * nick -
                  0.029 * x * side)
              : rise *
                (0.092 * y ** 2.29 + nick - 0.017 * fold - 0.053 * x * side)
          const h = 0.085 + t * (rise - 0.085) - shape * t ** 3.72
          const q = h / rise
          const angle =
            a +
            0.587 * t +
            0.226 * v +
            width *
              (x * (0.159 + 0.816 * bell(0.623 * t) ** 0.64) +
                0.183 * side * t +
                0.024 * fold * v)
          const turn =
            0.043 * sin(angle * 4 + q + 0.5) + 0.05 * sin(angle * 3 - 0.55 * q)
          const r =
            radius * (0.211 + 0.785 * q + turn * q) +
            (0.103 + 0.076 * layer) * sin(PI * q) +
            0.034 * cos(a * 3 + 0.812 * j) * t ** 3 +
            (0.016 * fold +
              0.002 * (seam - 0.5) +
              0.031 * x +
              0.015 * side -
              0.029 * y ** 2 -
              0.039 * (1 - layer) ** 2) *
              t ** 2 -
            (j === 0 ? 0.052 + 0.015 * cos(a) : 0) * t ** 4
          // The innermost four lips curl toward, but never cross, the axis.
          const lip =
            j < 2 ? 0.022 + 0.5 * (r - 0.022 + Math.hypot(r - 0.022, 0.045)) : r
          const petal = gradient(
            '#ad2344',
            shade,
            0.021 + 0.884 * t ** 1.038 + 0.054 * fold + 0.018 * vein,
          )
          return [
            f.point(angle, R * lip, R * h),
            gradient(
              petal,
              border,
              0.101 * y ** 2 + 0.27 * t ** 5 + 0.065 * vein + 0.067 * seam,
              0.972 + 0.063 * vein + 0.03 * fold,
            ),
            0.724 - 0.145 * t - 0.067 * y,
          ]
        },
        1,
      )
    }
  }
}
function crown(s, f, R, pink) {
  oval(
    s,
    f.at(0, R * 0.28),
    f.y,
    R * 0.371,
    R * 0.263,
    pink ? '#d07467' : '#d6a473',
    pink ? '#ed8491' : '#ffe1bb',
    4,
    27,
    16,
  )
  if (pink) return petaloids(s, f, R)
  // The herbaceous cream cultivar has much narrower upright inner rays.
  const count = 162
  for (let i = 0; i < count; i++) {
    const u = sqrt((i + 0.354) / count)
    const a = i * gold + 0.056 * cos(5 * i)
    const light = gradient('#f8c38b', '#fffaf6', 0.33 + 0.536 * noise(i + 526))
    const H =
      R *
      (1.133 - 0.493 * u ** 2 + 0.149 * (noise(i) - 0.5) + 0.032 * sin(5 * a))
    const reach = R * (0.039 + 0.588 * u + 0.037 * sin(5 * a) * u)
    const roll = sin(i * 7.16)
    tepal(
      s,
      f,
      a,
      (t, x, y, v) => {
        const notch = 0.054 * (0.5 + 0.5 * cos(11 * x + 3 * i)) ** 3
        const w =
          R *
          0.086 *
          (0.024 + 0.916 * bell(t * 0.683) ** 0.745) *
          (0.681 + 0.596 * u)
        return [
          reach * (0.217 + 0.838 * t) +
            R * (0.053 * v + 0.066 * roll * t ** 4) -
            0.213 * w * y ** 2,
          mix(0.071 * R, H, t) -
            R * (0.091 * y ** 2 + notch) * t ** 6 +
            0.063 * R * v * roll,
          w,
          0.59 * w * roll,
        ]
      },
      '#d6815f',
      light,
      {
        n: 10,
        m: 16,
        cup: 0.29,
        turn: 0.531 * roll + 0.087,
        bank: 0.418 * roll,
        ruffle: 0.169,
        ripple: 0.129,
        waves: 3,
      },
    )
  }
}
function peony(b, def) {
  const type = b.type,
    tree = type <= 196,
    pink = type === 196,
    full = type === 197
  const { s, line, end } = stock(
    b,
    tree ? 37.471 : full ? 35.666 : 38.538,
    tree ? 0.268 : 0.21,
    pink || full ? -1.036 : 1.391,
    tree ? 1.686 : 0.833,
    {
      dark: tree ? '#563e31' : '#5b3929',
      fresh: tree ? '#61712e' : '#697c39',
      taper: 0.796,
      wave: tree ? 0.828 : 0.424,
      bend: 0.524,
    },
  )
  const d = V(
    full ? -0.371 : pink ? -0.139 : 0.385,
    tree ? 0.986 : 0.867,
    full ? 0.762 : pink ? 0.848 : 0.617,
  ).normalize()
  const f = frame(end, d, type * 0.417)
  calyx(s, f.at(0, -0.56), d, 1.763, 0.303, 8, {
    base: '#2b4527',
    tip: '#83a048',
    out: 1.695,
    steps: 9,
  })
  // The receptacle continues down from the claws. Sepal tips stay below
  // the broad guard petals even on the shallow, open coral cultivar.
  oval(
    s,
    f.at(0, -0.245),
    d,
    1.429,
    0.612,
    '#40622c',
    tree ? '#872b3a' : '#a34f33',
    5,
    19,
    11,
  )
  guards(s, f, def.radius, type)
  if (pink || full) crown(s, f, def.radius, pink)
  else fertile(s, f, def.radius, tree)
  s.focus(f.at(0, def.radius * (pink || full ? 0.451 : 0.237)), def.radius)
  foliage(s, line, tree, tree ? 0.171 : 3.17)
  return s.finish()
}

// Camellia's overlapping imbricate ranks curve inward at the tip. The
// centres of the blades form an alternating, gently spiralling tessellation.
function camellia(b, def) {
  const { s, line, end, at } = stock(b, 38.004, 0.184, 0.932, 0.874, {
    dark: '#574532',
    fresh: '#866537',
    taper: 0.618,
    wave: 0.258,
    bend: 0.303,
  })
  const d = V(0.338, 0.739, 0.844).normalize(),
    f = frame(end, d, 0.438),
    R = def.radius
  calyx(s, end, d, 1.193, 0.723, 9, { out: 1.691, tip: '#6d873a' })
  oval(s, f.at(0, 0.771), d, 1.984, 1.268, '#731e20', '#b62835', 4, 27, 15)
  let last = 0
  for (let j = 0; j < 10; j++) {
    const u = j / 9,
      n = j < 6 ? 10 : j < 8 ? 8 : 6
    const origin = last + PI / n + 0.069
    last = origin
    for (let i = 0; i < n; i++) {
      const k = 31 * j + i,
        a = origin + (TAU * i) / n + 0.026 * sin(k)
      const len = R * (1 - 0.861 * u) * (0.991 + 0.044 * noise(k + 41))
      const H = R * (0.087 + 0.658 * u + 0.182 * bell(u) + 0.049 * noise(k))
      const colour = gradient('#b71629', '#ee4750', 0.12 + 0.82 * noise(k + 48))
      s.patch(
        19,
        23,
        (v, t) => {
          const x = 2 * v - 1,
            y = abs(x),
            wave = bell(t)
          const w =
            len * (0.026 + (0.381 + u * 0.114) * bell(t * 0.913) ** 0.521)
          const r =
            len *
            (0.143 +
              0.917 * t +
              0.109 * wave -
              0.136 * y * y * t ** 4 -
              0.285 * u * t ** 5)
          const h =
            mix(R * (0.036 + 0.214 * u), H, t) +
            w *
              (0.192 * y * y -
                0.214 * wave +
                0.176 * x -
                0.039 * t ** 4 * cos(8 * x + k)) -
            0.396 * u * y ** 4 * t ** 6
          const vein = (0.5 + 0.5 * cos(18.903 * x + sin(3 * t))) ** 6
          const c = gradient(
            '#7c1027',
            colour,
            0.179 + 0.702 * t + 0.078 * vein + 0.186 * y,
          )
          return [
            f.point(a + 0.138 * t, r, h, x * w),
            gradient(c, '#ffa6a3', 0.072 * t + 0.198 * t ** 7 + 0.157 * y ** 9),
            0.72 - 0.186 * t,
          ]
        },
        1,
      )
    }
  }
  const tip = at(-4.612, 32.36, -1.244)
  const side = shoot(s, line.getPoint(0.456), tip, 0.106, {
    x: -0.22,
    rise: -0.633,
    baseColor: '#5d4c29',
    tipColor: '#869347',
  })
  const dir = V(-0.631, 0.74, -0.06).normalize()
  bud(s, tip, dir, 1.11, 2.489, '#811631', '#e7636b', 0.628, {
    count: 7,
    over: 0.381,
    green: '#436331',
    n: 31,
    m: 24,
  })
  calyx(s, tip, dir, 0.739, 1.462, 7, { out: 1.539, tip: '#889142', steps: 8 })
  s.focus(f.at(0, 1.287), R)
  leaved(
    s,
    line,
    6,
    (o, i, t, a) => {
      const axis = polar(a, 1, 0.424 + 0.274 * t)
      const p = i === 5 ? side.getPoint(0.621) : o
      leaf(
        s,
        p,
        axis,
        (8.236 - 2.446 * t) * (0.93 + 0.13 * noise(i + 618)),
        2.477 - 0.543 * t,
        '#153624',
        '#467939',
        {
          handle: 0.741,
          roll: face(axis, sky),
          fold: 0.119,
          twist: 0.279 * sin(i),
          shape: 0.773,
          skew: 0.121,
          curve: 0.091,
          fall: 0.136,
          sway: 0.026 * cos(i),
          teeth: 24,
          edge: 0.042,
          veins: 7,
          texture: nerves('#103122', '#477635', 7, 0.486, 0.078),
          n: 24,
          m: 61,
        },
      )
    },
    0.042,
    0.704,
    2.586,
  )
  return s.finish(0.677)
}
export function grow(b, def) {
  return b.type === 199 ? camellia(b, def) : peony(b, def)
}
