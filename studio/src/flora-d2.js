import {
  V,
  polar,
  Y,
  Z,
  frame,
  stem,
  wood,
  stalk,
  sliver,
  oval,
  blade,
  leaf,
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
  curve,
} from './plant-kit.js'
import { fruit } from './plant-fruit.js'

// Scarlet winterberry. Clusters sit right on the bare, alternate nodes,
// unlike the long, radiating pedicels of Smilax.
function winterberry(b) {
  const s = stem(b, 17, 0.181, '#574131', '#6f4931', 0.8)
  const p = (x, y, z = 0) => V(x, y - s.cut, z)
  const main = wood(
    s,
    [
      s.y(17),
      p(0.43, 23, -0.17),
      p(-0.62, 28, 0.24),
      p(-0.83, 34, -0.34),
      p(0.77, 40, -1.23),
      p(0.64, 45, -1.38),
    ],
    0.15,
    0.047,
    '#533628',
    '#9d6041',
    8,
    32,
  )
  const branches = [
    [0.17, p(-3.24, 24.9, 0.83), p(-5.12, 28.3, 1.31), p(-6.7, 33.71, 0.81), 6],
    [0.29, p(2.87, 27.5, -0.8), p(5.53, 30.14, -1.93), p(6.9, 36.77, -2.33), 6],
    [0.5, p(-1, 33.92, 2.14), p(-0.06, 36.17, 3.32), p(1.9, 39.09, 4.2), 4],
    [
      0.64,
      p(-2.64, 37.62, -2.03),
      p(-3.43, 39.67, -2.75),
      p(-3.93, 42.46, -3.04),
      3,
    ],
  ]
  const berries = []
  function nodes(line, k, n, start) {
    for (let j = 0; j < n; j++) {
      const t = start + ((1 - start) * (j + 0.23 * noise(k * 31 + j))) / n
      const axis = line.getTangent(t),
        root = line.getPoint(t),
        seed = k * 61 + j
      const f = frame(root, axis, j * gold + k)
      oval(s, root, axis, 0.119, 0.163, '#432b22', '#81503a', 3, 7, 4)
      const count = noise(seed) > 0.87 ? 3 : noise(seed) > 0.14 ? 2 : 1
      for (let i = 0; i < count; i++) {
        const radius = 0.421 + 0.097 * noise(seed + i * 9 + 130)
        let d, q
        for (let pass = 0; pass < 5; pass++) {
          const a = i * 1.61 - 0.48 + pass * 1.2
          const dir = f
            .ray(a, 1, 0.23 + 0.47 * noise(seed + 9 * i) + 0.12 * pass)
            .normalize()
          const end = root
            .clone()
            .addScaledVector(
              dir,
              0.42 + 0.19 * noise(seed + i + 74) + pass * 0.072,
            )
          const centre = end.clone().addScaledVector(dir, radius * 0.988)
          if (
            berries.some(
              ([p, r]) => p.distanceTo(centre) < (r + radius) * 1.018,
            )
          )
            continue
          berries.push([centre, radius])
          q = end
          d = dir
          break
        }
        if (!q) continue
        stalk(s, root, q, 0.05, 0.041, '#563322', '#7b4830', V(), 5, 2)
        const tone = gradient('#a3131b', '#e53b1e', noise(seed + i * 7))
        const peak = (seed + i * 7.22) * gold
        fruit(s, q, d, radius, '#660f0c', tone, {
          phase: i + k + j,
          shape: 0.962 + 0.041 * noise(peak),
          ribs: 0.029,
          dimple: 0.061,
          scar: 0.146,
          sepals: 4,
          green: '#4d3323',
          n: 26,
          m: 19,
          skin(col, a, t, w) {
            const glow = 0.5 + 0.5 * cos(a + peak + 0.25 * sin(5 * t + 2 * a))
            const flecks =
              0.5 + 0.5 * cos(a * 11 + peak + sin(31 * t)) * sin(44 * t + peak)
            const c = gradient(
              col,
              '#ec7322',
              0.195 * glow * w * (1 - t) + 0.121 * flecks ** 5,
            )
            return gradient(
              c,
              '#582315',
              0.227 * t ** 15 +
                0.14 * (1 - glow) ** 3 * w +
                0.105 * (1 - flecks) ** 6,
            )
          },
        })
      }
    }
    oval(
      s,
      line.getPoint(1),
      line.getTangent(1),
      0.084,
      0.22,
      '#5c3d2e',
      '#a4815d',
      3,
      7,
      5,
    )
  }
  nodes(main, 11, 10, 0.26)
  branches.forEach(([t, h, q, r, n], i) =>
    nodes(
      wood(
        s,
        [main.getPoint(t), h, q, r],
        0.102,
        0.034,
        '#5b3829',
        '#975632',
        7,
        19,
      ),
      i,
      n,
      0.32,
    ),
  )
  return s.finish()
}

function smilax(b) {
  const s = stem(b, 18, 0.154, '#674330', '#976240', 0.79)
  const p = (x, y, z = 0) => V(x, y - s.cut, z)
  const vine = wood(
    s,
    [
      s.y(18),
      p(-1.95, 24, -1.62),
      p(-0.61, 28, 0.65),
      p(2.66, 32, 1.37),
      p(3, 36.35, -0.24),
      p(1.42, 41, -2.04),
    ],
    0.127,
    0.058,
    '#563928',
    '#985636',
    8,
    33,
  )
  const centres = [
    p(-5, 24, 1),
    p(4.3, 26, 3.4),
    p(-1.35, 32.47, 3.79),
    p(6.98, 36.5, 0.79),
    p(-1.86, 39.29, -1.17),
  ]
  centres.forEach((hub, k) => {
    const root = vine.getPoint(0.19 + 0.174 * k)
    stalk(
      s,
      root,
      hub,
      0.078,
      0.053,
      '#76452b',
      '#8e5133',
      V(0, 0.66, -0.12),
      6,
      8,
    )
    const f = frame(hub, hub.clone().sub(root))
    oval(s, hub, f.y, 0.156, 0.148, '#8f4529', '#9b6534', 3, 7, 5)
    const n = 9 + Math.round(3 * noise(k))
    for (let j = 0; j < n; j++) {
      const az = gold * j + k,
        dy = 1 - (1.23 * (j + 0.5)) / n
      const dir = f.ray(az, Math.sqrt(1 - dy * dy), dy),
        base = hub.clone().addScaledVector(dir, 1.26 + 0.99 * noise(k * 23 + j))
      stalk(
        s,
        hub,
        base,
        0.032,
        0.026,
        '#ab5a28',
        '#8f3e24',
        V(0, -0.067, 0),
        4,
        3,
      )
      fruit(
        s,
        base,
        dir,
        0.43 + 0.11 * noise(612 + j + 18 * k),
        '#87231b',
        gradient('#c73313', '#ea5b18', noise(881 + j + 7 * k)),
        { phase: k + j, n: 14, m: 10 },
      )
    }
    const f2 = frame(root, Z, k)
    const coil = Array.from({ length: 15 }, (_, i) =>
      f2.at(0.52 * sin(i * 0.64), i * 0.228, 0.37 - 0.37 * cos(i * 0.64)),
    )
    wood(s, coil, 0.029, 0.011, '#825534', '#694e31', 5, 29)
  })
  for (let i = 0; i < 2; i++)
    if (s.visible(i))
      leaf(
        s,
        vine.getPoint(0.35 + 0.36 * i),
        V(i ? -0.95 : -0.69, 0.33, i ? -0.4 : 0.52),
        5.72,
        2.22,
        '#595f2f',
        '#969445',
        {
          roll: i ? 1 : -0.3,
          shape: 0.62,
          skew: -0.24,
          veins: 4,
          curve: 0.096,
          twist: 0.15,
        },
      )
  return s.finish()
}
function tallow(b) {
  const s = stem(b, 19, 0.185, '#644935', '#836449', 0.75)
  const main = wood(
    s,
    [
      s.y(19),
      V(-0.34, 24 - s.cut, 0.61),
      V(-0.55, 30.24 - s.cut, -0.11),
      V(0.51, 35.34 - s.cut, -1.36),
      V(0.13, 41.23 - s.cut, -0.76),
    ],
    0.142,
    0.058,
    '#473029',
    '#815338',
    8,
    24,
  )
  function seeds(root, d, k) {
    const f = frame(root, d, k * 2.87)
    s.focus(f.at(0, 0.55), 0.85)
    for (let i = 0; i < 3; i++) {
      const a = (TAU * i) / 3,
        o = f.point(a, 0.405, 0.41 + 0.149 * noise(k * 37 + i))
      oval(
        s,
        o,
        f.ray(a, 0.28, 1),
        0.374,
        0.481,
        '#b2a591',
        '#fff7e5',
        4,
        13,
        9,
        0.91,
        a,
        (p, t, w) => 1 + 0.049 * w * cos(3 * p),
      )
      if (noise(i + 17 * k) > 0.54 || i === 1) {
        blade(
          s,
          root,
          f.ray(a + 0.6, 1, 0.56),
          0.962,
          0.321,
          '#302526',
          '#724a33',
          {
            roll: a,
            curve: 0.09,
            fold: 0.51,
            kind: 5,
            n: 6,
            m: 7,
            shape: 0.74,
            skew: 0.32,
          },
        )
      }
    }
    wood(
      s,
      [root, f.at(0, 0.44), f.at(0.031, 1.03)],
      0.095,
      0.037,
      '#392421',
      '#795032',
      5,
      4,
    )
  }
  for (let k = 0; k < 6; k++) {
    const root = main.getPoint(0.149 + 0.151 * k),
      a = gold * k + 0.53
    const d = polar(a, 7.48 - 0.42 * k, 5.46 - 0.39 * k)
    const sec = wood(
      s,
      [
        root,
        root
          .clone()
          .addScaledVector(d, 0.7)
          .add(V(0, -0.49, 0)),
        root.clone().add(d),
      ],
      0.084,
      0.029,
      '#5b3523',
      '#815032',
      6,
      12,
    )
    for (let j = 0; j < 4; j++) {
      const t = 0.28 + j * 0.221,
        o = sec.getPoint(t)
      const branch = polar(
        a + (j % 2 ? 1 : -1) * 1.39,
        1.24 + 0.66 * noise(k * 3 + j),
        1.42,
      )
      const q = o.clone().add(branch)
      stalk(s, o, q, 0.044, 0.026, '#5d392a', '#613a27', V(0, -0.2, 0.03), 5, 5)
      seeds(q, branch, k * 4 + j)
    }
  }
  seeds(main.getPoint(1), Y, 24)
  return s.finish()
}

// Hanging Malus fruits, a sunken cavity at the stem, five calyx lobes and
// sparse cream lenticels. Each stem bows before turning towards gravity.
function crabapple(b) {
  const s = stem(b, 17, 0.21, '#624531', '#765035', 0.78)
  const path = wood(
    s,
    [
      s.y(17),
      V(0.39, 24 - s.cut, -0.27),
      V(-1.04, 30 - s.cut, 0.14),
      V(0.58, 35.84 - s.cut, 0.84),
    ],
    0.17,
    0.063,
    '#4d3025',
    '#9b764c',
    9,
    22,
  )
  function pome(o, k, a) {
    const r = 1.31 + 0.31 * noise(12 + k)
    const d = polar(a, 1.38 + noise(k), -2.44)
    const tip = o.clone().add(d),
      f = frame(tip, polar(a, 0.29, -1), k)
    wood(
      s,
      [
        o,
        o
          .clone()
          .addScaledVector(d, 0.48)
          .add(polar(a, 0.59, 0.7)),
        tip,
      ],
      0.071,
      0.047,
      '#594133',
      '#936138',
      7,
      11,
    )
    const bright = gradient('#cc3d26', '#f4933b', noise(k * 9))
    const surface = (u, t) => {
      const ang = -u * TAU,
        lat = (0.002 + 0.996 * t) * PI,
        y = -cos(lat),
        w = sin(lat)
      const z = 0.905 * y * (1 - 0.212 * y ** 10)
      const size = w * (1 + 0.031 * cos(5 * ang + k) * y * y - 0.14 * y)
      const p = f.point(ang, r * size, r * (0.692 + z))
      const light =
        0.21 +
        0.42 * sin(ang + k) * w +
        0.099 * cos(23 * ang + sin(9 * t)) -
        0.2 * y +
        0.31 * y * y
      return [
        p,
        gradient(
          '#8f1b1c',
          bright,
          light,
          0.882 + 0.12 * w + 0.035 * cos(9 * ang + 6 * y) * w,
        ),
        0.91,
      ]
    }
    s.patch(40, 24, surface, 4, true)
    s.focus(f.at(0, r * 0.69), r)
    for (let i = 0; i < 42; i++) {
      const seed = k * 64 + i,
        u = noise(seed),
        t = 0.19 + 0.63 * noise(seed + 2457)
      const p = surface(u, t)[0]
      const normal = p
        .clone()
        .sub(f.at(0, r * 0.69))
        .normalize()
      oval(
        s,
        p,
        normal,
        0.014 + 0.014 * noise(seed + 451),
        0.014,
        '#ce7742',
        '#f3ca82',
        4,
        4,
        2,
        0.72,
      )
    }
    for (let i = 0; i < 5; i++) {
      const a = (TAU * i) / 5
      sliver(
        s,
        f.at(0, 1.39 * r),
        f.point(a, 0.23 * r, 1.51 * r),
        f.ray(a + PI / 2),
        0.08,
        '#442b21',
        '#93623a',
        f.ray(a, 0.12, 0.031),
        5,
        4,
      )
    }
  }
  const leafNodes = []
  for (let i = 0; i < 4; i++) {
    const a = [2.87, 0.32, -1.04, 3.98][i],
      o = path.getPoint(0.19 + i * 0.229)
    const tip = o.clone().add(polar(a, 6.98 - 0.64 * i, 4.93 - i * 0.21))
    const shoot = wood(
      s,
      [
        o,
        o
          .clone()
          .lerp(tip, 0.43)
          .add(V(0, -0.34, 0.2)),
        tip,
      ],
      0.129,
      0.057,
      '#624633',
      '#987647',
      7,
      12,
    )
    pome(tip, 2 * i, a + 0.77)
    if (i !== 2) pome(shoot.getPoint(0.7), 2 * i + 1, a - 1.65)
    leafNodes.push([shoot.getPoint(0.85), a])
  }
  for (let i = 0; i < 4; i++)
    if (s.visible(i)) {
      const [o, a] = leafNodes[i]
      leaf(s, o, polar(a + 1.43, 1, 0.66), 5.22, 1.66, '#465728', '#9d9850', {
        handle: 1.26,
        roll: a * 0.67,
        shape: 0.83,
        teeth: 18,
        edge: 0.069,
        m: 48,
        skew: -0.16,
        curve: 0.15,
        fall: 0.35,
      })
    }
  return s.finish()
}

function hypericum(b) {
  const s = stem(b, 15, 0.19, '#5b6139', '#786b39', 0.74)
  const stem1 = wood(
    s,
    [
      s.y(15),
      V(-0.83, 22 - s.cut, -0.8),
      V(-0.18, 27 - s.cut, 0.18),
      V(0.69, 31.79 - s.cut, 0.75),
    ],
    0.154,
    0.082,
    '#5d5036',
    '#8b7747',
    8,
    17,
  )
  const leaves = []
  for (let i = 0; i < 4; i++) {
    const root = stem1.getPoint(0.326 + 0.157 * i),
      a = gold * i + 2.8
    const end =
      i === 3
        ? stem1.getPoint(1)
        : root.clone().add(polar(a, 6.36 - i * 0.19, 5.65))
    const sec =
      i === 3
        ? stem1
        : wood(
            s,
            [
              root,
              root
                .clone()
                .lerp(end, 0.6)
                .add(polar(a, 0.47, -0.63)),
              end,
            ],
            0.119,
            0.063,
            '#695538',
            '#aa8048',
            7,
            11,
          )
    const len = i === 3 ? 7 : 5
    for (let j = 0; j < len; j++) {
      const angle = (j * TAU) / (len - 1) + i + 0.088 * sin(32 * j)
      const d = polar(
        angle,
        j === 0 ? 0.24 : 1.72 + 0.16 * sin(j),
        j === 0 ? 3.11 : 1.49 + j * 0.151,
      )
      const start = sec.getPoint(1 - j * 0.027),
        base = end.clone().add(d)
      stalk(
        s,
        start,
        base,
        0.064,
        0.044,
        '#77703b',
        '#a06846',
        polar(angle, 0.27, -0.34),
        5,
        6,
      )
      const axis = polar(angle, j === 0 ? 0.15 : 0.58, 1)
      const r = 0.618 + 0.148 * noise(79 * i + j)
      const tip = gradient('#c65159', '#ffe1c5', noise(j * 15 + i) * 0.81)
      const centre = fruit(s, base, axis, r, '#e2a979', tip, {
        shape: 1.21,
        phase: j + i,
        sepals: 5,
        green: '#5f6430',
        n: 18,
        m: 13,
        scar: 0.087,
      })
      const f = frame(centre, axis)
      for (let k = 0; k < 3; k++)
        sliver(
          s,
          f.point((k * TAU) / 3, 0.027, r * 1.08),
          f.point((k * TAU) / 3, 0.077, r * 1.41),
          f.ray((k * TAU) / 3 + PI / 2),
          0.029,
          '#7f4838',
          '#6e3422',
          V(),
          4,
          3,
        )
    }
    if (i < 3)
      for (let j = 0; j < 2; j++)
        leaves.push([sec.getPoint(0.47), a + PI * 0.5 + j * PI])
  }
  leaves.forEach(([o, a], i) => {
    if (s.visible(i))
      leaf(
        s,
        o,
        polar(a, 1, 0.72),
        5.7 - 0.22 * i,
        1.79,
        '#204a33',
        '#67814e',
        {
          handle: 1.14,
          curve: 0.14,
          twist: 0.55 * sin(i),
          roll: -a + 0.66,
          shape: 0.69,
          skew: -0.07,
          fold: 0.14,
          veins: 5,
          n: 14,
          m: 24,
        },
      )
  })
  return s.finish()
}

function pepper(b) {
  const s = stem(b, 17, 0.156, '#64362d', '#965841', 0.68)
  const main = wood(
    s,
    [
      s.y(17),
      V(-1.2, 23 - s.cut, 0.21),
      V(-0.31, 32 - s.cut, -0.49),
      V(2.34, 38.64 - s.cut, -1.29),
    ],
    0.119,
    0.055,
    '#693a30',
    '#b17055',
    8,
    23,
  )
  const ends = []
  for (let i = 0; i < 5; i++) {
    const o = main.getPoint(0.387 + 0.15 * i),
      a = i * gold + 0.25
    const L = 7 - i * 0.58,
      fall = 6.57 + 1.94 * noise(i + 242)
    const tip = o.clone().add(polar(a, L, -fall + 1))
    const spray = wood(
      s,
      [
        o,
        o.clone().add(polar(a, L * 0.46, 1.92)),
        o.clone().add(polar(a, L * 0.88, 0.81)),
        tip,
      ],
      0.078,
      0.032,
      '#84503a',
      '#c69164',
      6,
      17,
    )
    ends.push([spray.getPoint(0.31), a])
    for (let j = 0; j < 10; j++) {
      const angle = j * gold + i
      const size = 0.51 + 0.98 * (1 - j / 10)
      const base = spray.getPoint(0.44 + 0.054 * j)
      const q = base.clone().add(polar(angle, size, -1.89 + 0.068 * j))
      const fork = stalk(
        s,
        base,
        q,
        0.033,
        0.016,
        '#936045',
        '#d29469',
        polar(angle, 0.28, 0.23),
        4,
        5,
      )
      const n = j > 7 ? 2 : 4
      for (let m = 0; m < n; m++) {
        const root = fork.getPoint(0.44 + (0.53 * m) / (n - 1)),
          d = polar(m * gold + i, 0.44, -0.31 - 0.52 * noise(i + m * 32))
        const end = root.clone().add(d)
        stalk(s, root, end, 0.019, 0.014, '#af7751', '#d68a6a', V(), 4, 2)
        const k = 300 * i + 10 * j + m
        fruit(
          s,
          end,
          d,
          0.205 + 0.095 * noise(k),
          '#93333e',
          gradient('#b73d4a', '#f5bcc1', noise(k * 3 + 15)),
          { phase: k, focus: false, scar: 0.112, n: 9, m: 6 },
        )
      }
      s.focus(q, 0.57)
    }
  }
  for (let i = 0; i < 3; i++)
    if (s.visible(i)) {
      const [o, a] = ends[i + 1],
        q = o.clone().add(polar(a + 1.84, 4.37, -6.61))
      const rachis = wood(
        s,
        [
          o,
          o
            .clone()
            .lerp(q, 0.56)
            .add(polar(a + 1.34, 1.71, 0.04)),
          q,
        ],
        0.06,
        0.023,
        '#733e32',
        '#8e8553',
        5,
        11,
      )
      for (let j = 0; j < 13; j++) {
        const t = 0.13 + 0.07 * j
        leaf(
          s,
          rachis.getPoint(t),
          polar(a + (j % 2 ? 2.87 : 0.97), 1, -0.7 - t),
          3.6 - t,
          0.33,
          '#2a4a35',
          '#718054',
          {
            handle: 0.11,
            roll: a + 0.49,
            shape: 0.74,
            curve: 0.079,
            fall: 0.11,
            n: 6,
            m: 11,
          },
        )
      }
    }
  return s.finish()
}

// Eucalyptus capsules have a thick rim around an open woody disc and
// raised, three-pointed valves. The centre is recessed, never a painted dot.
function gum(b) {
  const s = stem(b, 18, 0.187, '#785546', '#694939', 0.73)
  const path = wood(
    s,
    [
      s.y(18),
      V(0.76, 25 - s.cut, -1.4),
      V(0.09, 33 - s.cut, -0.45),
      V(-1.74, 39.18 - s.cut, 0.76),
    ],
    0.151,
    0.064,
    '#744533',
    '#9e7155',
    8,
    24,
  )
  const anchors = []
  for (let i = 0; i < 6; i++) {
    const a = gold * i + 0.413,
      p = path.getPoint(0.22 + 0.143 * i)
    const hub = p.clone().add(polar(a, 5.55 - 0.51 * i, 3.71))
    const q = wood(
      s,
      [
        p,
        p
          .clone()
          .lerp(hub, 0.63)
          .add(polar(a, 0.19, -0.8)),
        hub,
      ],
      0.092,
      0.051,
      '#805042',
      '#9d8d70',
      6,
      12,
    )
    anchors.push([q.getPoint(0.53), a])
    for (let j = 0; j < 4; j++) {
      const theta = (j * TAU) / 3 + a
      const d = polar(
        theta,
        j === 3 ? 0.03 : 1.17,
        j === 3 ? 2.38 : 1.15 + 0.2 * noise(i * 3 + j),
      )
      const base = hub.clone().add(d)
      stalk(
        s,
        hub,
        base,
        0.063,
        0.079,
        '#857362',
        '#869379',
        polar(theta, 0.12, -0.15),
      )
      const f = frame(base, d, i + j),
        r = 0.651 + 0.15 * noise(j + 21 * i)
      const nodes = [
        [0.081, 0],
        [0.52, 0.11],
        [0.86, 0.38],
        [0.996, 0.81],
        [0.92, 1.26],
        [0.79, 1.46],
        [0.88, 1.62],
        [0.81, 1.76],
        [0.67, 1.77],
        [0.59, 1.63],
        [0.54, 1.53],
        [0.34, 1.45],
        [0.017, 1.41],
      ]
      s.patch(
        22,
        nodes.length - 1,
        (u, t) => {
          const a = -TAU * u,
            j = Math.round((nodes.length - 1) * t),
            [width, h] = nodes[j]
          const col =
            j > 8
              ? gradient('#4b4033', '#ac906d', (12 - j) * 0.26)
              : gradient(
                  '#687660',
                  '#c7c0a7',
                  0.18 + 0.57 * t + 0.11 * sin(a * 5) + 0.19 * (j === 7),
                )
          return [
            f.point(a, r * width * (1 + 0.033 * cos(a * 4)), r * h),
            col,
            0.97,
          ]
        },
        4,
        true,
      )
      s.focus(f.at(0, r * 0.88), r)
      for (let k = 0; k < 3; k++) {
        const a = (k * TAU) / 3
        sliver(
          s,
          f.point(a, r * 0.42, r * 1.413),
          f.point(a, 0.12, r * 1.86),
          f.ray(a + PI / 2),
          r * 0.25,
          '#665540',
          '#ae8b63',
          f.ray(a, r * 0.064, 0.037),
          5,
          4,
        )
      }
    }
  }
  for (let i = 0; i < 4; i++)
    if (s.visible(i)) {
      const [p, a] = anchors[i],
        leafAxis = polar(a + 1.03, 1, 0.41 - 0.24 * i)
      leaf(s, p, leafAxis, 7.4 - 0.16 * i, 1.19, '#456456', '#95a894', {
        roll: a * 0.73,
        twist: 0.66,
        curve: 0.13,
        fall: 0.29,
        sway: 0.11,
        teeth: 0,
        n: 14,
        m: 25,
        shape: 0.98,
      })
    }
  return s.finish()
}

function brunia(b) {
  const s = stem(b, 17, 0.169, '#565337', '#686748', 0.82)
  const path = wood(
    s,
    [
      s.y(17),
      V(-0.47, 23.37 - s.cut, 0.52),
      V(0.21, 28 - s.cut, -0.67),
      V(0.16, 33.3 - s.cut, 0.15),
    ],
    0.138,
    0.079,
    '#575533',
    '#79805a',
    8,
    21,
  )
  const sphere = (o, d, r, k) => {
    const f = frame(o, d, k),
      c = f.at(0, r * 0.83)
    s.focus(c, r)
    oval(s, c, d, 0.953 * r, 0.97 * r, '#697863', '#c4c6b8', 4, 15, 10, 1, k)
    // Short silver scale leaves set on the rounded inflorescence.
    const g = frame(c, d, k)
    for (let j = 0; j < 143; j++) {
      const a = j * gold,
        t = -0.81 + (1.806 * j) / 143,
        w = Math.sqrt(1 - t * t)
      const start = g.point(a, w * r * 0.89, t * r * 0.89)
      const tip = g.point(a, w * r * 1.03, t * r * 1.03 + r * 0.056, 0.093)
      const tone = gradient(
        '#93988a',
        '#f3f0e2',
        0.4 + 0.29 * t + 0.28 * noise(k * 130 + j),
      )
      sliver(
        s,
        start,
        tip,
        g.ray(a + PI / 2),
        r * 0.11,
        '#70786e',
        tone,
        g.ray(a, r * 0.067, 0.041),
        4,
        2,
        0.27,
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * gold,
      o = path.getPoint(0.36 + i * 0.121)
    const hub = o.clone().add(polar(a, 4.36 - 0.31 * i, 3.44))
    const shoot = wood(
      s,
      [
        o,
        o
          .clone()
          .lerp(hub, 0.52)
          .add(polar(a, 0.37, -0.56)),
        hub,
      ],
      0.083,
      0.06,
      '#47472c',
      '#798059',
      6,
      8,
    )
    for (let j = 0; j < 4; j++) {
      const d = polar(
        (j * TAU) / 3 + i,
        j === 3 ? 0.04 : 1.36,
        j === 3 ? 2.75 : 1.5,
      )
      const q = hub.clone().add(d)
      stalk(s, hub, q, 0.071, 0.053, '#687245', '#97a38c', V(0, -0.21, 0), 5, 5)
      sphere(q, d, 0.692 + 0.132 * noise(i * 47 + j), i * 4 + j)
    }
    for (let j = 0; j < 30; j++) {
      const f = frame(
        shoot.getPoint(0.23 + j * 0.024),
        shoot.getTangent(0.25 + j * 0.024),
        j * gold,
      )
      sliver(
        s,
        f.o,
        f.at(0.515, 0.89),
        f.z,
        0.11,
        '#38432b',
        '#829277',
        f.at(0.08, 0.019).sub(f.o),
        2,
        3,
      )
    }
  }
  for (let i = 0; i < 4; i++)
    if (s.visible(i)) {
      const o = path.getPoint(0.08 + i * 0.087),
        a = gold * i + 0.8
      const frond = wood(
        s,
        [
          o,
          o.clone().add(polar(a, 3.41, 2.73)),
          o.clone().add(polar(a, 5.53, 7.09)),
        ],
        0.071,
        0.038,
        '#655d3b',
        '#778252',
        5,
        8,
      )
      for (let j = 0; j < 95; j++) {
        const t = 0.06 + (0.94 * j) / 95
        const f = frame(frond.getPoint(t), frond.getTangent(t), j * gold)
        sliver(
          s,
          f.o,
          f.at(0.43 + 0.23 * noise(i + j), 0.96 + 0.28 * noise(j)),
          f.z,
          0.1,
          '#2f4931',
          '#7b9564',
          f.x.multiplyScalar(0.13),
          2,
          3,
        )
      }
    }
  return s.finish(0.86)
}
function catkin(b) {
  const s = stem(b, 17, 0.153, '#5c3623', '#7a392d', 0.86)
  const main = wood(
    s,
    [
      s.y(17),
      V(0.16, 25 - s.cut, -0.36),
      V(-0.51, 35 - s.cut, -0.27),
      V(0.21, 42 - s.cut, 0.42),
      V(0.95, 48.9 - s.cut, 0.21),
    ],
    0.135,
    0.048,
    '#632a24',
    '#aa4b2b',
    10,
    28,
  )
  function buds(line, count, id) {
    for (let i = 0; i < count; i++) {
      const t = 0.17 + (0.815 * (i + 0.33 * noise(id + i * 6))) / count
      const axis = line.getTangent(t)
      const f = frame(
        line.getPoint(t),
        axis,
        i * PI + 0.53 * sin(i * 0.772) + id,
      )
      const d = f.ray(0, 0.34 + 0.21 * noise(i * 11 + id), 1).normalize()
      const r = (0.405 + 0.14 * noise(49 + i + id)) * (1 - 0.28 * t ** 3)
      const o = f.at(r * 0.71, 0.04),
        g = frame(o, d, id)
      const c = g.at(0, r * 1.14)
      oval(
        s,
        f.at(r * 0.35, 0.09),
        d,
        r * 0.85,
        r * 0.95,
        '#361c1b',
        '#873526',
        5,
        11,
        7,
      )
      oval(s, c, d, r, r * 1.79, '#a59c92', '#f6f3ed', 4, 21, 14, 0.95, id)
      s.focus(c, r * 1.29)
      for (let j = 0; j < 84; j++) {
        const a = gold * j,
          y = -0.79 + (1.74 * j) / 84,
          w = Math.sqrt(1 - y * y)
        const p = g.point(a, r * w * 0.81, r * (1.14 + 1.59 * y))
        const q = g.point(a, r * w * 1.14, r * (1.43 + 1.74 * y))
        sliver(
          s,
          p,
          q,
          g.ray(a + PI / 2),
          r * 0.024,
          '#dad8c9',
          '#fdfaf5',
          g.ray(a, 0.06),
          4,
          3,
          0.12,
          1,
        )
      }
    }
  }
  buds(main, 12, 0)
  for (let i = 0; i < 2; i++) {
    const sign = i === 1 ? 1 : -1
    const o = main.getPoint(0.18 + i * 0.17)
    const p = wood(
      s,
      [
        o,
        o.clone().add(V(sign * 2.86, 4.81, sign * 1.98)),
        o.clone().add(V(sign * 4.81, 10.3, sign * 2.03)),
        o.clone().add(V(sign * 5.76, 16.72, sign * 1.91)),
      ],
      0.086,
      0.033,
      '#673123',
      '#9c4029',
      7,
      15,
    )
    buds(p, 7, i + 1)
  }
  return s.finish()
}
const generators = {
  winterberry,
  smilax,
  tallow,
  crabapple,
  hypericum,
  pepper,
  gum,
  brunia,
  catkin,
}
export const grow = (b, def) => generators[def.slug](b)
