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
  wood,
  oval,
  sliver,
  leaf,
} from './plant-kit.js'
import { face, offset, toward, sky } from './plant-axis.js'
import { tepal, filament, bud } from './plant-blooms.js'
import { stock, shoot, leaved, nerves } from './plant-cut.js'

// Hair direction follows the local tangent even at steeply curved necks.
function pubescence(s, line, count, r1, r2, colour, height) {
  for (let i = 0; i < count; i++) {
    const t = 0.013 + 0.981 * noise(i + 472)
    const point = line.getPoint(t),
      d = line.getTangent(t)
    const a = i * gold
    const f = frame(point, d),
      start = mix(r1, r2, t) * 0.72,
      reach = height * (0.53 + 0.71 * noise(i + 538))
    sliver(
      s,
      f.point(a, start),
      f.point(a, start + reach, reach * (0.345 + 0.816 * noise(i))),
      f.ray(a + PI / 2),
      0.012,
      colour,
      '#d9d0a5',
      f.ray(a, reach * 0.35),
      5,
      2,
      0.04,
      1,
    )
  }
}
// Pollen filaments rise independently from the foot of the ovary. The
// alternating anthers sit across the filament and have a longitudinal seam.
function stamens(s, f, count, start, r, h, c, top, pollen, size = 0.068) {
  for (let i = 0; i < count; i++) {
    const u = sqrt((i + 0.5) / count)
    const a = i * gold + 0.017 * sin(i)
    const height = h * (1.047 - u * u * 0.354 + 0.237 * (noise(i + 11) - 0.5))
    const reach = mix(start, r, u ** 1.31)
    const tip = f.point(a, reach, height)
    const axis = f.ray(a + PI / 2, 1, 0.513 * sin(i * 5)).normalize()
    filament(
      s,
      f.point(a, start * 0.78 + 0.23 * reach, 0.101),
      f.point(a, reach * 0.812, height * 0.513, 0.129 * sin(i)),
      tip,
      0.024,
      size,
      {
        n: 5,
        m: 6,
        size: 7,
        base: c,
        tip: top,
        anther: top,
        pollen,
        axis,
        shape: 1.943,
      },
    )
    const q = frame(tip, axis, a)
    sliver(
      s,
      q.at(0, -size * 1.66, 0.019),
      q.at(0, size * 1.67, 0.018),
      q.x,
      size * 0.329,
      c,
      top,
      q.z.clone().multiplyScalar(size * 1.31),
      4,
      4,
      0.187,
    )
  }
}
function poppy(b, def) {
  const ice = b.type === 189
  const { s, line, end } = stock(
    b,
    ice ? 39.234 : 40.187,
    ice ? 0.121 : 0.139,
    ice ? -2.272 : 1.647,
    ice ? 1.217 : 0.641,
    {
      dark: '#476336',
      fresh: ice ? '#99a85c' : '#608f48',
      wave: ice ? 1.843 : 0.878,
      bend: ice ? 1.405 : 0.511,
      taper: 0.812,
    },
  )
  const d = V(
    ice ? -0.463 : 0.372,
    ice ? 0.834 : 0.862,
    ice ? 0.748 : 0.944,
  ).normalize()
  const f = frame(end, d, ice ? 0.37 : 0.726),
    R = def.radius
  pubescence(
    s,
    line,
    ice ? 624 : 346,
    0.109,
    0.093,
    ice ? '#7c8144' : '#4c7138',
    0.153,
  )
  oval(s, end, d, 0.421, 0.314, '#50732b', '#9d9f3f', 5, 14, 8)
  // Four crumpled sheets in two opposing pairs. Veins and colour pick up
  // the same folds that change the silhouette.
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + 0.055 * cos(i * 5),
      nested = i % 2
    const h = (ice ? 0.411 : 0.318) + 0.089 * nested + 0.061 * sin(i + 1)
    const L = R * (0.957 + 0.086 * noise(i + 73) - nested * 0.044)
    const high = ice
      ? gradient('#f39025', '#ffde72', noise(i + 71))
      : gradient('#da1526', '#ff6456', noise(i))
    s.patch(
      68,
      61,
      (u, t) => {
        const x = 2 * u - 1,
          y = abs(x),
          v = bell(t)
        const nerv = sin(18.436 * x + 1.483 * t + i * 17.83)
        const pleat = sin(47.88 * x - 2.46 * t + 0.55 * cos(4 * t + 9 * x))
        const roll = cos(PI * 6 * t + 4 * x + i * 1.672) * sin(16 * t + 17 * x)
        const wave = sin(8.432 * x + 2.97 * t + 0.557 * i)
        const lip = sin(24 * x + 4 * t + i * 13.1)
        const a1 =
          a +
          x * (0.657 + 0.413 * bell(t * 0.687) ** 0.796) +
          0.232 * t +
          0.012 * nerv -
          0.035 * roll
        const r =
          L *
          (0.046 +
            0.928 * t ** 1.17 +
            0.085 * v -
            0.119 * y ** 2 * t ** 3 +
            0.021 * v * roll +
            0.017 * t * pleat +
            0.023 * t ** 5 * lip)
        const z =
          R *
          (0.025 +
            0.061 * nested +
            h * t -
            0.147 * v +
            0.087 * y ** 2 * t +
            0.074 * wave * t +
            0.024 * nerv * t +
            0.014 * pleat * t +
            0.021 * roll * v +
            0.023 * lip * t ** 5)
        const c = gradient(
          ice ? '#cb6210' : '#a8081e',
          high,
          0.058 +
            0.812 * t ** 0.654 +
            0.083 * wave +
            0.069 * nerv +
            0.051 * pleat +
            0.039 * roll,
        )
        const edge = gradient(
          c,
          ice ? '#fff1b3' : '#ffbbb3',
          0.073 * t + 0.182 * t ** 4 + 0.096 * y ** 13,
        )
        const dot = clamp(
          (0.312 + 0.018 * lip + 0.018 * pleat - t - 0.227 * y * y) * 32,
        )
        return [
          f.point(a1, r, z),
          gradient(
            edge,
            ice ? '#ee9023' : '#380f25',
            dot * (ice ? 0.366 : 0.968),
          ),
          0.533 - 0.186 * t + 0.097 * v,
        ]
      },
      1,
    )
  }
  const grain = ice ? '#ffbc16' : '#342231'
  stamens(
    s,
    f,
    137,
    0.541,
    1.481,
    1.425,
    ice ? '#ee8720' : '#422136',
    grain,
    ice ? '#ffdf53' : '#5b4862',
    0.076,
  )
  const seed = ice ? '#a1b348' : '#83b575'
  oval(
    s,
    f.at(0, 0.783),
    d,
    0.59,
    0.816,
    '#426429',
    seed,
    4,
    44,
    26,
    1,
    0.015,
    (u, t) => 1 + 0.033 * cos(u * 11),
  )
  const disk = frame(f.at(0, 1.422), d)
  s.patch(
    66,
    15,
    (u, t) => {
      const a = TAU * u,
        ridge = 0.5 + 0.5 * cos(11 * a)
      return [
        disk.point(
          a,
          0.007 + 0.562 * t * (1 - 0.186 * ridge),
          0.193 - 0.127 * t + 0.117 * ridge * t,
        ),
        gradient(
          '#637032',
          ice ? '#ffe464' : '#cbcc85',
          0.429 * ridge + 0.411 * t,
        ),
        0.779,
      ]
    },
    4,
    true,
  )
  for (let i = 0; i < 11; i++) {
    const a = ((i + 0.5) * TAU) / 11
    sliver(
      s,
      disk.at(0, 0.191),
      disk.point(a, 0.561, 0.07),
      disk.ray(a + PI / 2),
      0.062,
      '#626721',
      ice ? '#e8ae27' : '#9e8945',
      d.clone().multiplyScalar(0.041),
      4,
      8,
      0.674,
      5,
    )
  }
  s.focus(f.at(0, 1.134), R)
  if (!ice)
    leaved(
      s,
      line,
      def.leaves,
      (point, i, t, a) => {
        const dir = polar(a, 1, 0.633 + 0.29 * t)
        leaf(s, point, dir, 8.14 - 1.5 * t, 1.523, '#346839', '#90b067', {
          roll: face(dir, sky),
          handle: 0.187,
          petiole: 0.064,
          n: 22,
          m: 89,
          curve: 0.11,
          fall: 0.184,
          fold: 0.176,
          twist: 0.42 * sin(i + 4),
          outline: (q) =>
            bell(q) ** 0.79 *
            (0.432 + 0.653 * (0.5 + 0.5 * cos(11 * PI * q)) ** 0.58),
          teeth: 22,
          edge: 0.226,
          texture: nerves('#25593d', '#8ba64b', 6, 0.419),
        })
      },
      0.147,
      0.484,
      0.388,
    )
  return s.finish()
}

// A whorl of dissected leaves at the neck is independent of the sepals.
function divided(s, o, d, length, w, key, needle = false) {
  const f = frame(o, d, face(d, sky)),
    c = needle ? '#4f7035' : '#416631'
  const path = shoot(s, o, f.at(0.113, length, -0.283 * length), 0.051, {
    n: 5,
    m: 11,
    rise: length * 0.11,
    x: 0.142 * sin(key),
    taper: 0.46,
  })
  for (let j = 0; j < 7; j++) {
    const t = 0.176 + 0.109 * j,
      sign = j % 2 ? 1 : -1,
      root = path.getPoint(t)
    const width = w * (1 - 0.46 * t),
      l = length * (0.517 - 0.307 * t)
    const tip = root
      .clone()
      .addScaledVector(f.x, sign * width)
      .addScaledVector(f.y, l)
      .addScaledVector(f.z, (0.117 * cos(j) - 0.269 * t) * l)
    if (needle) {
      const branch = shoot(s, root, tip, 0.031, {
        m: 5,
        n: 4,
        x: 0.163 * sign,
        rise: 0.096,
      })
      for (let k = 0; k < 4; k++) {
        const base = branch.getPoint(0.235 + 0.161 * k)
        const pt = base
          .clone()
          .lerp(tip, 0.989)
          .addScaledVector(f.x, (k % 2 ? 0.593 : -0.623) * width)
          .addScaledVector(f.z, sin(j + k) * 0.243)
        sliver(
          s,
          base,
          pt,
          f.x,
          0.052,
          c,
          '#8ea846',
          f.z.clone().multiplyScalar(0.137),
          2,
          5,
          0.08,
        )
      }
    } else {
      const dir = toward(root, tip)
      leaf(s, root, dir, root.distanceTo(tip), 0.39 * width, c, '#91a448', {
        handle: 0.049,
        roll: face(dir, f.z),
        curve: 0.061,
        fall: 0.094,
        twist: 0.25 * sin(j * 6.12),
        n: 8,
        m: 17,
        teeth: 4,
        edge: 0.311,
        shape: 0.698,
      })
    }
  }
}
function wind(b, def) {
  const pasque = b.type === 192
  const { s, end, line } = stock(
    b,
    pasque ? 32.149 : 37.44,
    pasque ? 0.139 : 0.178,
    pasque ? 1.928 : -0.92,
    pasque ? 1.654 : 0.831,
    {
      dark: pasque ? '#695747' : '#415038',
      fresh: pasque ? '#948358' : '#83a455',
      wave: pasque ? 1.378 : 0.479,
      bend: 0.9,
      taper: 0.799,
    },
  )
  const d = V(pasque ? 0.489 : -0.28, pasque ? 0.576 : 0.936, 0.78).normalize(),
    f = frame(end, d, pasque ? 0.943 : 0.019),
    R = def.radius
  const count = pasque ? 6 : 8
  if (pasque) pubescence(s, line, 499, 0.121, 0.108, '#aca48d', 0.233)
  oval(s, end, d, 0.341, 0.294, '#506628', '#b4a65b', 5)
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count + 0.035 * sin(i + 57),
      tier = i % 2
    const high =
      R * ((pasque ? 1.11 : 0.213) + 0.037 * tier + 0.063 * cos(i * 7))
    const tone = pasque
      ? gradient('#6639a7', '#a479ce', noise(i))
      : gradient('#f6eef1', '#fffefa', noise(i))
    const profile = (x, t) => {
      const w = bell(t),
        y = abs(x),
        vein = cos(9 * PI * x + 0.533 * sin(4 * t))
      const wide = pasque ? 0.436 : 0.429
      const width =
        R * wide * (0.016 + w ** (pasque ? 0.699 : 0.511)) * (0.631 + 0.681 * t)
      const r =
        R *
        (0.043 +
          (pasque ? 0.777 : 0.874) * t * (0.919 + 0.136 * noise(i + 78)) +
          (pasque ? 0.128 : 0.038) * w -
          0.041 * tier * t +
          0.024 * wave(i, x, t) * w * t)
      const h =
        0.032 +
        high * t +
        R *
          (0.081 * y * y * w +
            0.064 * tier * w -
            0.051 * w +
            0.012 * vein * w +
            (pasque ? -0.183 : 0.061 + 0.089 * sin(i * 4)) * t ** 4 +
            0.047 * cos(7 * x + i) * t * w)
      return f.point(a + 0.163 * t, r, h, x * width)
    }
    s.patch(28, 35, (u, t) => {
      const x = 2 * u - 1,
        v = cos(9 * PI * x + 0.533 * sin(4 * t))
      const c = gradient(
        pasque ? '#422369' : '#a5afd5',
        tone,
        0.13 + 0.784 * t ** 0.49 + 0.024 * v + 0.094 * abs(x),
      )
      return [
        profile(x, t),
        gradient(
          c,
          pasque ? '#ddd0ea' : '#ffffff',
          t ** 5 * 0.331 + 0.193 * abs(x) ** 9,
        ),
        0.542 - 0.136 * t + 0.08 * abs(x),
      ]
    })
    if (pasque) {
      for (let j = 0; j < 214; j++) {
        const x = (2 * noise(j * 3 + i) - 1) * 0.91,
          t = 0.019 + 0.944 * noise(j + 1 + i * 197),
          p = profile(x, t)
        const q = p
          .clone()
          .addScaledVector(f.ray(a, 1, -0.566), 0.069 + 0.068 * noise(j))
          .addScaledVector(d, 0.162 * t)
        sliver(
          s,
          p,
          q,
          f.ray(a + PI / 2),
          0.013,
          '#a38cb3',
          '#e8e5d8',
          f.ray(a, 0.047),
          5,
          2,
          0.061,
          1,
        )
      }
    }
  }
  if (pasque) {
    stamens(
      s,
      f,
      116,
      0.287,
      1.069,
      1.742,
      '#8a5e18',
      '#d68a10',
      '#ffe24a',
      0.067,
    )
    oval(s, f.at(0, 0.828), d, 0.457, 0.708, '#97a03a', '#b3bc65', 4, 17, 14)
    for (let i = 0; i < 58; i++) {
      const u = sqrt((i + 0.5) / 58),
        a = i * gold
      sliver(
        s,
        f.point(a, 0.231 * u, 0.911),
        f.point(a, u * 0.481, 1.71 - 0.248 * u + 0.172 * sin(i)),
        f.ray(a + PI / 2),
        0.063,
        '#818f30',
        '#f2e491',
        f.ray(a, 0.069),
        4,
        5,
        0.619,
      )
    }
  } else {
    stamens(
      s,
      f,
      154,
      0.677,
      1.633,
      1.09,
      '#25183b',
      '#30213f',
      '#564278',
      0.066,
    )
    const g = frame(f.at(0, 0.43), d)
    oval(s, g.at(0), d, 0.822, 0.63, '#20162e', '#352340', 4, 22, 16)
    for (let i = 0; i < 275; i++) {
      const r = sqrt((i + 0.3) / 275),
        a = gold * i
      const axis = g.ray(a, r, sqrt(1 - r * r))
      oval(
        s,
        g.point(a, 0.788 * r, 0.643 * sqrt(1 - r * r)),
        axis,
        0.049,
        0.147,
        '#120f26',
        gradient('#2e2344', '#6e537e', noise(3 * i)),
        4,
        5,
        4,
      )
    }
  }
  for (let j = 0; j < 4; j++) {
    const p = line.getPoint((pasque ? 0.783 : 0.682) + 0.003 * j)
    divided(
      s,
      p,
      polar(0.218 + (PI * j) / 2, 1, pasque ? 0.414 : -0.133),
      pasque ? 3.678 : 4.804,
      pasque ? 1.216 : 1.839,
      j,
      pasque,
    )
  }
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) =>
      divided(s, o, polar(a, 1, 0.724), 6.58 - 1.32 * t, 1.782, i, pasque),
    0.144,
    0.358,
    0.418,
  )
  s.focus(f.at(0, pasque ? 1.633 : 0.991), R)
  return s.finish()
}
function wave(k, x, t) {
  return sin(5 * x + k + 3 * t) + 0.43 * cos(18 * x - 5 * t + k)
}

// Nigella has true thread-like bracts between the leaves and the flower.
function mist(b, def) {
  const { s, line, end, at } = stock(b, 40.278, 0.103, 0.854, 1.26, {
    wave: 0.784,
    bend: 0.631,
    dark: '#345931',
    fresh: '#81a545',
    taper: 0.672,
  })
  const d = V(0.206, 0.883, 0.621).normalize(),
    f = frame(end, d, 1.151)
  const root = line.getPoint(0.944)
  for (let k = 0; k < 6; k++) {
    const a = (TAU * k) / 6
    divided(
      s,
      root,
      f.ray(a, 0.989, 0.108 + 0.092 * cos(4 * k)),
      3.627 - 0.241 * sin(k),
      1.103,
      k + 131,
      true,
    )
  }
  oval(s, end, d, 0.291, 0.309, '#6c9b33', '#91c189', 5)
  for (let tier = 0; tier < 3; tier++)
    for (let i = 0; i < 5; i++) {
      const k = tier * 5 + i,
        a = (TAU * i) / 5 + 0.623 * tier + 0.09 * sin(k)
      const len = (2.766 - 0.489 * tier) * (0.957 + 0.129 * noise(k + 7))
      const h = 0.613 + 0.27 * tier + 0.266 * cos(k)
      tepal(
        s,
        f,
        a,
        (t, x, y, v) => [
          0.109 + t * len - 0.101 * t ** 5 - 0.097 * y ** 2 * v,
          h * t + 0.071 * v + 0.14 * cos(7 * x + k) * v * t - 0.189 * t ** 5,
          0.025 + (0.882 - 0.158 * tier) * v ** 0.697 * (0.761 + 0.435 * t),
          0.086 * v,
        ],
        null,
        null,
        {
          n: 17,
          m: 21,
          cup: 0.217,
          bank: 0.223 * sin(k),
          ripple: 0.097,
          turn: 0.159,
          ruffle: 0.109,
          paint: (x, t, y, vein) => {
            const c = gradient(
              '#4a62b3',
              '#8fbcf3',
              t * 0.89 + vein * 0.099 + 0.134 * cos(9 * x + 2 * t),
            )
            return gradient(
              c,
              '#e8f6ff',
              0.561 * (1 - t) ** 2 + 0.244 * y ** 3 + 0.074 * vein,
            )
          },
        },
      )
    }
  stamens(s, f, 48, 0.346, 1.084, 1.371, '#57759c', '#273658', '#8298c3', 0.071)
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    const dir = f.ray(a, 0.147, 0.947)
    oval(
      s,
      f.point(a, 0.206, 0.611),
      dir,
      0.168,
      0.654,
      '#54904e',
      '#b3cb73',
      4,
      14,
      11,
    )
    const tip = f.point(a, 0.895, 1.538, 0.083)
    wood(
      s,
      [
        f.point(a, 0.258, 1.079),
        f.point(a, 0.274, 1.484),
        f.point(a, 0.643, 1.783),
        tip,
      ],
      0.062,
      0.027,
      '#a4c184',
      '#412d60',
      6,
      16,
      4,
    )
  }
  const budbase = at(-4.693, 34.16, -1.62),
    bd = V(-0.385, 0.897, -0.112).normalize()
  const support = shoot(s, line.getPoint(0.486), budbase, 0.061, {
    rise: -0.712,
    x: -1.122,
    taper: 0.866,
    m: 14,
  })
  bud(s, budbase, bd, 0.798, 1.841, '#81aa67', '#a4b4d8', 0.53, {
    count: 5,
    over: 0.287,
  })
  for (let i = 0; i < 5; i++) {
    const a = (TAU * i) / 5
    divided(
      s,
      support.getPoint(0.881),
      frame(budbase, bd).ray(a, 1.237, 0.512),
      1.926,
      0.556,
      i + 1,
      true,
    )
  }
  leaved(
    s,
    line,
    def.leaves,
    (o, i, t, a) =>
      divided(
        s,
        o,
        polar(a, 1, 0.371 + 0.311 * t),
        7.093 - 2.011 * t,
        2.156 - 0.431 * t,
        193 + i,
        true,
      ),
    0.083,
    0.667,
    0.146,
  )
  s.focus(f.at(0, 0.825), 2.665)
  return s.finish()
}
// Dogwood has four large, notched bracts outside a tight cluster of
// miniature flowers. The notch and the brown tip share the same field.
function dogwood(b, def) {
  const { s, end, at, line } = stock(b, 47.151, 0.219, 1.624, -0.259, {
    wave: 0.522,
    bend: 0.326,
    dark: '#44332b',
    fresh: '#796441',
    taper: 0.543,
  })
  function spray(o, d, k, R) {
    const f = frame(o, d, k)
    oval(s, o, d, 0.468, 0.317, '#635137', '#92a14a', 5, 13, 9)
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2 + 0.022 * sin(j + k)
      const len = R * (0.926 + 0.122 * noise(j + 7 * k)),
        tier = j % 2
      s.patch(38, 39, (u, t) => {
        const x = 2 * u - 1,
          y = abs(x),
          v = bell(t),
          notch = exp(-39 * x * x) * t ** 9
        const vein =
          (0.5 +
            0.5 *
              cos((t * 2.46 - y * (0.912 + 0.151 * t) + 0.083 * x) * TAU)) **
          13
        const w =
          R * (0.018 + 0.481 * bell(t * 0.904) ** 0.646) * (0.832 + 0.24 * t)
        const r =
          0.023 +
          len * t -
          R * (0.119 * notch + 0.104 * y ** 2 * t ** 6 + 0.041 * y ** 3 * v)
        const lift =
          R *
          (0.037 +
            0.069 * tier +
            0.184 * t -
            0.07 * v +
            0.092 * y * y * v +
            0.063 * sin(x * 6 + k + j) * t -
            0.031 * notch +
            0.013 * vein)
        const tone = gradient(
          '#829649',
          '#fffdf0',
          0.412 + 0.572 * t ** 0.394 + 0.086 * y - 0.078 * vein,
        )
        const colour = gradient(
          tone,
          '#9c5340',
          clamp((notch - 0.373) * 2.432) + 0.187 * t ** 6,
        )
        return [
          f.point(a + 0.047 * t, r, lift, w * x),
          colour,
          0.744 - 0.221 * t,
        ]
      })
    }
    for (let j = 0; j < 27; j++) {
      const u = sqrt((j + 0.25) / 27),
        a = j * gold
      const p = f.point(a, u * 0.453, 0.212)
      const unit = f.ray(a, u * 0.918, 1 - 0.241 * u).normalize()
      const g = frame(p, unit, a),
        h = 0.711 - 0.276 * u * u + 0.093 * noise(j)
      const tip = g.at(0, h)
      oval(
        s,
        g.at(0, h * 0.412),
        unit,
        0.118,
        h * 0.53,
        '#477128',
        '#aab448',
        4,
        7,
        5,
      )
      if ((j + k) % 4 > 1) {
        for (let i = 0; i < 4; i++) {
          const q = (PI * i) / 2
          sliver(
            s,
            g.at(0, h * 0.8),
            g.point(q, 0.173, h + 0.103),
            g.ray(q + PI / 2),
            0.069,
            '#a5ae3c',
            '#fff6b7',
            unit.clone().multiplyScalar(0.065),
            1,
            4,
            0.572,
          )
        }
        oval(s, tip, unit, 0.079, 0.104, '#cca535', '#f7e785', 4, 6, 4)
      } else oval(s, tip, unit, 0.111, 0.127, '#8bad3d', '#c4c83e', 5, 6, 4)
    }
    s.focus(f.at(0, 0.343), R)
  }
  spray(end, V(0.118, 0.796, 0.696), 0.849, 4.612)
  const left = at(-6.217, 39.127, 0.423),
    right = at(6.656, 33.456, -1.212)
  const side = (base, tip) =>
    shoot(s, base, tip, 0.112, {
      x: 0.569,
      rise: -0.89,
      z: -0.196,
      baseColor: '#473928',
      tipColor: '#86824b',
      taper: 0.547,
      n: 9,
      m: 18,
    })
  const l = side(line.getPoint(0.48), left),
    r = side(line.getPoint(0.281), right)
  spray(left, V(-0.761, 0.732, 0.617), 2.563, 3.954)
  spray(right, V(0.812, 0.856, 0.474), 1.994, 3.316)
  for (const [path, q, sign] of [
    [line, 0.784, 1],
    [l, 0.639, 1],
    [r, 0.462, -1],
  ]) {
    const p = path.getPoint(q),
      o = offset(p, sign * 2.318, 2.868, -1.238)
    const dir = toward(p, o)
    side(p, o)
    bud(s, o, dir, 0.486, 0.856, '#64843b', '#b8b35e', q, {
      green: '#744730',
      count: 4,
      over: 0.479,
    })
  }
  const leaves = [
    [line, 0.086, 0.448],
    [line, 0.084, 3.273],
    [l, 0.278, 5.025],
    [r, 0.372, 1.196],
    [line, 0.614, 5.94],
  ]
  for (let i = 0; i < def.leaves; i++) {
    if (!s.visible(i)) continue
    const [path, q, a] = leaves[i],
      p = path.getPoint(q)
    const dir = polar(a, 1, 0.494)
    leaf(s, p, dir, 7.35 - 0.592 * i, 2.512 - 0.182 * i, '#183d29', '#688843', {
      handle: 0.854,
      roll: face(dir, sky),
      fold: 0.17,
      twist: 0.213,
      fall: 0.117,
      shape: 0.871,
      curve: 0.098,
      n: 31,
      m: 42,
      texture: nerves('#24482f', '#75a549', 4, 0.762, 0.123),
    })
  }
  return s.finish()
}
export function grow(b, def) {
  if (b.type <= 190) return poppy(b, def)
  if (b.type <= 192) return wind(b, def)
  if (b.type === 193) return mist(b, def)
  return dogwood(b, def)
}
