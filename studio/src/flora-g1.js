// A cut lotus and a peltate leaf. Both are independent of the dry seed
// head B104. Their petioles can be trimmed without distorting the lamina.
import {
  V,
  frame,
  stem,
  wood,
  oval,
  sliver,
  gradient,
  noise,
  TAU,
  gold,
  sin,
  cos,
  bell,
  abs,
  PI,
  clamp,
  exp,
} from './plant-kit.js'
import { held } from './plant-axis.js'
import { filament } from './plant-blooms.js'

function scape(s, p, radius) {
  const l = wood(s, p, radius, radius * 1.12, '#51713b', '#86a057', 15, 33)
  for (let i = 1; i < 91; i++) {
    const t = (i - 0.37 * noise(i)) / 91
    const f = frame(l.getPoint(t), l.getTangent(t), i * gold)
    const r = radius * (1.01 + 0.12 * t)
    const c = gradient('#819452', '#a7b272', noise(i + 18))
    sliver(
      s,
      f.at(0.81 * r),
      f.at(r + 0.048 + 0.075 * noise(i), -0.061),
      f.z,
      0.041,
      '#46592d',
      c,
      V(),
      5,
      2,
      0.091,
    )
  }
  return l
}

function lotusLeaf(b) {
  const s = stem(b, 13, 0.236, '#4e6233', '#5c773e', 0.889),
    p = held(s)
  const l = scape(
    s,
    [
      s.y(13),
      s.y(19),
      p(-0.183, 25.82, 0.196),
      p(-0.58, 30.719, 0.441),
      p(-0.283, 34.331, 0.587),
      p(0.286, 36.025, 1.821),
    ],
    0.207,
  )
  const o = l.getPoint(1),
    d = l.getTangent(1),
    f = frame(o, d, 0.43)
  const ribs = 21
  oval(s, o, d, 0.619, 0.361, '#486135', '#8caa69', 2, 28, 12)
  // Every radius starts at the petiole. Twisting each vein together with
  // the sheet keeps the forks attached as the margin turns up or drops.
  const blade = (a, t) => {
    const r = 0.007 + 0.993 * t
    const side = a + 0.143 * sin(2 * a + 0.108) + 0.073 * cos(3 * a)
    const angle =
      side +
      0.071 * sin(5 * side + 0.81) * r +
      0.029 * sin(8 * side - 2 * r) * r
    const ridge = (0.5 + 0.5 * cos(a * ribs)) ** 4
    const sector = a * ribs
    // Continuous side veins fork from each primary vein, fading near the rim.
    const arc = Math.acos(clamp((cos(sector) + 1) / 2) * 2 - 1)
    const twig =
      (0.5 + 0.5 * cos(45 * r - 1.283 * arc + 0.83 * sin(6 * side + 9 * r))) **
      8
    const splits = 0.5 + 0.5 * cos(2 * sector + 1.17 * sin(13 * r + 11 * a))
    const fold = sin(6 * side + 0.71 * r) + 0.373 * sin(11 * side + 0.821)
    const flare = sin(15 * side + 3 * r) + 0.394 * sin(27 * side - 0.321)
    const len =
      10.951 +
      0.929 * cos(side - 1.274) +
      0.37 * sin(5 * side + 1.23) +
      0.149 * flare
    const w = r * len
    const h =
      0.149 +
      1.927 * bell(0.61 * r) ** 1.321 -
      0.622 * r ** 3 +
      (1.303 * sin(2 * side + 0.513) + 0.819 * fold) * r ** 2.161 +
      (0.509 * flare + 0.171 * ridge) * r ** 6 -
      0.122 * ridge * bell(r) ** 0.722 -
      0.026 * twig * bell(r)
    const q = f.at(w * cos(angle), h, w * 0.924 * sin(angle))
    const mid = (0.5 + 0.5 * cos(sector)) ** 29
    const vein =
      ridge * 0.338 + mid * 0.608 + 0.128 * splits ** 9 + 0.285 * twig * bell(r)
    const net =
      0.5 + 0.5 * cos(87 * r - 3.304 * cos(sector) - 0.584 * sin(3 * sector))
    const flesh = gradient(
      '#1c4943',
      '#659567',
      0.096 +
        0.277 * r +
        0.123 * fold +
        0.061 * net ** 6 +
        0.159 * sin(3 * a + 0.471) +
        0.056 * sin(a * 11 + 9 * r),
    )
    const dust = gradient('#bac57c', '#8ab985', r)
    const tint = gradient(
      flesh,
      dust,
      0.09 +
        0.796 * exp(-((r / 0.092) ** 2)) +
        0.244 * vein * (1 - 0.372 * r) +
        0.167 * r ** 11,
    )
    return [q, tint, 0.879 - 0.154 * r]
  }
  s.patch(378, 115, (u, t) => blade(TAU * u, t), 2, true)
  // Raised radial ribs on the underside taper into the leaf before its rim.
  for (let j = 0; j < ribs; j++) {
    const a = (j * TAU) / ribs
    const path = Array.from(
      { length: 27 },
      (_, k) => blade(a, ((0.862 + 0.035 * sin(j)) * k) / 26)[0],
    )
    wood(s, path, 0.064, 0.007, '#96ae66', '#5a9656', 5, 36, 2)
  }
  return s.finish(0.73)
}

// In a live flower the immature receptacle is low, lemon yellow and
// surrounded by filaments. The stigmas sit on its surface rather than
// inside the deep sockets of a dry lotus pod.
function receptacle(s, f) {
  const h = 2.194
  const seeds = [[0.182, 0.711, 0.121]]
  for (const [n, r] of [
    [5, 0.643],
    [10, 1.203],
  ])
    for (let j = 0; j < n; j++)
      seeds.push([
        r + 0.053 * sin(3 * j),
        0.29 * n + (j * TAU) / n,
        0.089 + 0.049 * noise(n + j),
      ])
  s.patch(
    84,
    21,
    (u, t) => {
      const a = -TAU * u
      const r =
        0.53 + 1.013 * t ** 0.718 + 0.134 * bell(t) + 0.046 * sin(a * 8) * t
      return [
        f.point(a, r, 0.217 + (h - 0.217) * t),
        gradient('#9f7324', '#f4d458', 0.055 + 0.762 * t + 0.082 * cos(13 * a)),
        0.921,
      ]
    },
    4,
    true,
  )
  const disk = (x, z, r) =>
    h + 0.216 * (1 - r * r) + 0.023 * sin(4 * x + z) * bell(r)
  s.patch(
    84,
    32,
    (u, t) => {
      const a = -TAU * u,
        w = 1 - 0.996 * t,
        r = (1.543 + 0.046 * sin(a * 8)) * w
      const x = r * cos(a),
        z = r * sin(a)
      let hole = 1
      for (const [q, az, scale] of seeds)
        hole = Math.min(
          hole,
          Math.hypot(x - q * cos(az), z - q * sin(az)) / (1.653 * scale),
        )
      return [
        f.at(x, disk(x, z, w) - 0.128 * (1 - hole * hole), z),
        gradient('#b8841a', '#ffdc54', 0.121 + 0.774 * hole),
        0.94,
      ]
    },
    4,
    true,
  )
  for (const [r, a, k] of seeds) {
    const x = r * cos(a),
      z = r * sin(a)
    const c = f.at(x, disk(x, z, r / 1.543) - 0.027, z)
    oval(s, c, f.y, k, 0.092, '#7e821b', '#cdb636', 4, 10, 5)
  }
  for (let i = 0; i < 149; i++) {
    const k = i / 149,
      a = gold * i
    const base = f.point(a, 0.781 + 0.53 * k, 0.377 + 0.116 * k)
    const top = 1.846 - 0.363 * k + 0.658 * noise(i + 6)
    const end = f.point(a + 0.047, 1.681 + 0.736 * k + 0.219 * noise(i), top)
    const mid = f.point(a + 0.095, 1.604 + 0.631 * k, 0.361 + 0.381 * top)
    const axis = f.ray(a, 0.501 + 0.289 * k, 1).normalize()
    filament(s, base, mid, end, 0.029, 0.059, {
      base: '#f2ca5b',
      tip: '#fffbc9',
      anther: '#d37a15',
      pollen: '#ffd74f',
      axis,
      shape: 3.72,
      n: 4,
      m: 5,
      size: 5,
      phase: a,
    })
    sliver(
      s,
      end,
      end.clone().addScaledVector(axis, 0.353),
      f.ray(a + PI / 2),
      0.061,
      '#f6ce63',
      '#fff9bf',
      V(),
      4,
      3,
      0.411,
    )
  }
}

function lotusFlower(b) {
  const s = stem(b, 13, 0.269, '#536a35', '#61793e', 0.871),
    p = held(s)
  const l = scape(
    s,
    [
      s.y(13),
      s.y(20),
      p(0.278, 26.42, 0.282),
      p(-0.226, 32.45, 0.135),
      p(-0.427, 35.317, 0.481),
      p(-0.914, 36.725, 1.191),
    ],
    0.228,
  )
  const o = l.getPoint(1),
    d = l.getTangent(1),
    f = frame(o, d, 0.631)
  oval(s, o, d, 1.42, 0.852, '#687e39', '#dcc778', 5, 32, 13)
  receptacle(s, f)
  // Radial profile per whorl. Newly unfurled, upright inner petals
  // surround the cup, pointed outer petals reach out over the sepals.
  for (const [j, [count, len, rise, w, bulge]] of [
    [5, 6.13, 0.803, 1.853, 0.697],
    [8, 7.624, 2.454, 2.213, 1.198],
    [7, 6.298, 4.596, 2.156, 1.503],
    [6, 4.143, 5.937, 1.813, 1.467],
  ].entries()) {
    for (let i = 0; i < count; i++) {
      const key = 19 * j + i,
        a = (i * TAU) / count + 1.164 * j + 0.045 * cos(7 * key)
      const high = rise * (0.956 + 0.081 * noise(key + 12))
      const far = len * (0.947 + 0.099 * noise(key + 3))
      const blush = gradient('#b92554', '#f67590', 0.221 + 0.735 * noise(key))
      s.patch(
        34,
        45,
        (u, t) => {
          const x = 2 * u - 1,
            y = abs(x),
            v = bell(t),
            bump = 0.648 + 0.352 * v
          const vein =
            0.5 +
            0.5 *
              cos(
                (x * 12 +
                  0.424 * sin(3 * x + 4 * t) +
                  0.097 * sin(6 * t + key)) *
                  PI,
              )
          const capillary =
            (0.5 + 0.5 * sin(x * PI * 16 + 0.71 * sin(2 * t + x * 3) + key)) **
            7
          const scallop = sin(19 * t + key + 1.462 * x) * y ** 4
          const breadth =
            0.051 +
            w * v ** 0.841 * (0.823 + 0.27 * t) * (0.99 + 0.043 * scallop)
          const r = 1.119 + (far - 1.119) * t + bulge * v
          const angle =
            a + x * Math.atan2(breadth, r) + (0.082 * sin(key * 3) + 0.044) * t
          const edge =
            0.441 * y ** 2 +
            (0.135 + 0.061 * sin(key)) * x +
            0.065 * scallop +
            0.023 * vein
          const z =
            (-0.551 + 0.209 * j) * (1 - t) +
            high * t +
            (0.121 - 0.361 * j) * v +
            edge * v -
            0.194 * t ** 4 * y +
            0.112 * cos(key) * v
          const pt = f.point(angle, r - 0.217 * y * y * v, z)
          const satin = gradient(
            '#ffe69d',
            '#fffbf3',
            0.174 + 2.931 * t + 0.16 * y,
          )
          const pigment = clamp(
            0.043 +
              0.852 * t ** (2.82 + 0.679 * noise(key + 9)) +
              0.096 * capillary * t +
              0.161 * y ** 3 * bump +
              0.085 * vein ** 7 -
              0.059 * j * v,
          )
          let tissue = gradient(
            satin,
            blush,
            pigment,
            0.992 -
              0.083 * vein ** 6 -
              0.025 * capillary -
              0.07 * bell(t) * (1 - y) * (j / 3),
          )
          if (j === 0)
            tissue = gradient(tissue, '#83914e', 0.741 * (1 - t) ** 0.836)
          return [pt, tissue, 0.774 - 0.208 * t - 0.216 * y]
        },
        j === 0 ? 5 : 1,
      )
    }
  }
  s.focus(f.at(0, 2.713), 6.349)
  return s.finish(0.769)
}

export function grow(b, def) {
  if (def.slug === 'lotusLeaf') return lotusLeaf(b)
  if (def.slug === 'lotusFlower') return lotusFlower(b)
  throw Error('Unknown aquatic plant ' + def.code)
}
