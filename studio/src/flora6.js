// White lace, violet bells and linear foliage. All dimensions are in cm.
// Keep each stem independent, with a single indexed mesh and its own buds.
import { CatmullRomCurve3, Color, Quaternion, Vector3 } from 'three'
import { petals } from './petal-motion.js'
import { surface } from '../../src/garden.js'

export const catalog6 = [
  {
    type: 60,
    name: '淡紫铁线莲',
    code: 'F6-C1',
    height: 38,
    radius: 2.85,
    color: '#cdaee7',
    leaves: 4,
    role: 'filler',
    family: '铁线莲',
    form: '垂铃',
    bloom: true,
  },
  {
    type: 61,
    name: '淡紫铁线莲',
    code: 'F6-C2',
    height: 39,
    radius: 3.7,
    color: '#d7bfef',
    leaves: 4,
    role: 'filler',
    family: '铁线莲',
    form: '星形',
    bloom: true,
  },
  {
    type: 62,
    name: '白蕾丝花',
    code: 'F6-Q1',
    height: 42,
    radius: 2.8,
    color: '#fffceb',
    leaves: 2,
    role: 'filler',
    family: '蕾丝花',
    form: '伞序',
    bloom: true,
  },
  {
    type: 63,
    name: '白蕾丝花',
    code: 'F6-Q2',
    height: 44,
    radius: 0.96,
    color: '#93ad43',
    leaves: 2,
    role: 'filler',
    family: '蕾丝花',
    form: '绿果',
    bloom: false,
  },
  {
    type: 64,
    name: '银边线叶',
    code: 'F6-G1',
    height: 41,
    radius: 0.6,
    color: '#587749',
    leaves: 2,
    role: 'leaf',
    family: '线叶',
    form: '回环',
    bloom: false,
  },
  {
    type: 65,
    name: '细穗草',
    code: 'F6-G2',
    height: 42,
    radius: 0.5,
    color: '#b1bc76',
    leaves: 2,
    role: 'leaf',
    family: '细穗草',
    form: '雾状',
    bloom: false,
  },
  {
    type: 66,
    name: '奶白郁金香',
    code: 'F6-T1',
    height: 35,
    radius: 1.5,
    color: '#fffde8',
    leaves: 4,
    role: 'main',
    family: '郁金香',
    form: '簇生三头',
    bloom: true,
  },
  {
    type: 67,
    name: '文竹',
    code: 'F6-G3',
    height: 35,
    radius: 1,
    color: '#648744',
    leaves: 7,
    role: 'leaf',
    family: '文竹',
    form: '羽片',
    bloom: false,
  },
  {
    type: 68,
    name: '斑叶玉簪',
    code: 'F6-G4',
    height: 33,
    radius: 3,
    color: '#61865e',
    leaves: 1,
    role: 'leaf',
    family: '玉簪',
    form: '乳白镶边',
    bloom: false,
  },
  {
    type: 69,
    name: '银叶橄榄枝',
    code: 'F6-G5',
    height: 40,
    radius: 0.7,
    color: '#7d9265',
    leaves: 11,
    role: 'leaf',
    family: '橄榄枝',
    form: '青果',
    bloom: false,
  },
]
const { cos, sin, abs, PI, exp } = Math,
  turn = 2 * PI,
  golden = 2.39996323
const V = (...a) => new Vector3(...a),
  up = V(0, 1, 0)
const mix = (a, b, x) => new Color(a).lerp(new Color(b), x)
const polar = (r, a, y) => V(r * cos(a), y, r * sin(a))
function frame(o, n) {
  const q = new Quaternion().setFromUnitVectors(up, n.clone().normalize())
  return (r, a, y) => polar(r, a, y).applyQuaternion(q).add(o)
}

// Short pedicels and stamens need only three to five samples per ring.
function thread(s, p, q, r, tip, color, bow = 0, kind = 3) {
  const d = q.clone().sub(p)
  const a = frame(p, d),
    L = d.length(),
    tint = new Color(color)
  s.patch(
    4,
    bow ? 4 : 1,
    (u, v) => [
      a(r + (tip - r) * v, -turn * u, v * L).addScaledVector(
        up,
        bow * sin(PI * v),
      ),
      tint,
    ],
    kind,
  )
}
function seed(s, o, axis, r, l, base, tint, kind = 4, n = 6) {
  const map = frame(o, axis)
  s.patch(
    n,
    n > 6 ? 8 : 3,
    (u, v) => [
      map(r * (0.035 + 0.965 * sin(PI * v) ** 0.74), -turn * u, l * v),
      mix(base, tint, v),
    ],
    kind,
  )
}

function blade(s, o, d, w, kind = 'blade') {
  const wide = kind === 'hosta',
    narrow = kind === 'olive',
    spear = kind === 'spear'
  const a = Math.atan2(d.z, d.x),
    side = polar(1, a + PI / 2, 0)
  const normal = side.clone().cross(d).normalize()
  const bend = spear ? 1.9 : wide ? 2.2 : 0.66
  s.patch(
    wide ? 32 : 10,
    wide ? 22 : 12,
    (u, v) => {
      const x = u * 2 - 1,
        ax = abs(x),
        rib = exp(-130 * x * x),
        arch = sin(PI * v)
      const edge =
        arch ** (wide ? 0.52 : spear ? 0.66 : 0.82) *
        (wide ? 1.35 - 0.84 * v : spear ? 1.35 - 0.76 * v : 1)
      const ripple = cos((wide ? 30 : 15) * x + 2.1 * v)
      const mid = o.clone().addScaledVector(d, v)
      const tilt = sin(3 * v + a) * 0.36
      const fold =
        0.18 * x * x - 0.052 * rib + tilt * x + (wide ? 0.04 : 0.013) * ripple
      const point = mid
        .addScaledVector(side, w * x * (0.008 + edge))
        .addScaledVector(normal, bend * arch + w * fold * edge)
      const col = mix(
        narrow ? '#546849' : '#355428',
        spear ? '#86aa41' : wide ? '#759960' : narrow ? '#aab998' : '#87a54a',
        0.24 + 0.44 * v + 0.12 * x + 0.09 * ripple,
      )
      if (wide && ax > 0.77 + 0.05 * sin(14 * v))
        col.lerp(new Color('#fff5c4'), 0.88)
      col.lerp(new Color('#c7ce80'), 0.35 * rib)
      return [point, col, 0.64 - 0.19 * ax + 0.14 * rib]
    },
    2,
  )
}

// A narrow basal tube unfurls into the recurved four- or five-point corolla.
// The three dark stripes run with the creases on the back of each sepal.
function clematis(s, o, axis, bell, opening, heads, radii) {
  const map = frame(o, axis)
  const petal = petals(s.patch, o, axis, opening)
  const n = bell ? 4 : 5,
    open = 1 / 1.3,
    length = bell ? 4 : 4.25
  const spread = open * (bell ? 1.16 : 1.69)
  for (let i = 0; i < n; i++) {
    const phase = i * golden,
      a = (i * turn) / n + (bell ? 0.27 : 0.83)
    const L = length * (1 + 0.043 * cos(phase))
    petal(16, 17, bell ? 0.74 : 0.89, 0.18, bell ? 0.27 : 0.21, (u, v) => {
      const x = 2 * u - 1,
        edge = abs(x),
        arc = sin(PI * v)
      const t = v * (1 - 0.13 * x * x),
        skew = 0.04 * sin(phase + 1.3 * v)
      const stripe = exp(-96 * x * x) + 0.68 * exp(-155 * (edge - 0.43) ** 2)
      const theta =
        a +
        x *
          (PI / n + 0.078) *
          (1 - open) ** 2 *
          (1 - 0.49 * v ** 5) +
        skew
      const folded = 0.06 + 1.04 * arc ** 0.72
      const unfurled = 0.17 + L * t * sin(spread) + 0.38 * arc
      const r =
        folded * (1 - open) + unfurled * open + 0.19 * open * sin(phase) * v
      const width = (0.08 + 1.23 * arc ** 0.67) * (0.81 + 0.37 * v)
      const across = x * open * width * (bell ? 0.91 : 1)
      const y =
        L * t * cos(spread - 0.14 * arc) -
        spread * (0.93 + 0.25 * cos(phase)) * t ** 4 +
        open * (0.17 * x * x + 0.08 * sin(phase + x * 6)) * arc
      const point = map(
        r - 0.075 * stripe * arc + 0.03 * sin(14 * x) * arc,
        theta,
        y,
      ).add(map(across, a + PI / 2, 0).sub(o))
      const col = mix('#704380', '#ceb0e8', 0.11 + 0.89 * (1 - (1 - v) ** 2.6))
        .lerp(new Color('#ffedf7'), 0.13 + 0.32 * v ** 3 + 0.13 * edge)
        .lerp(new Color('#74336e'), stripe * (0.58 - 0.38 * v))
        .multiplyScalar(0.92 + 0.06 * sin(phase) + 0.035 * cos(25 * x))
      return [point, col, 0.45 - 0.22 * v + 0.14 * stripe]
    })
  }
  for (let i = 0; i < 37; i++) {
    const a = i * golden,
      t = Math.sqrt(i / 37)
    const r = t * (0.53 + 0.63 * open),
      h = 1.93 - 0.74 * t + 0.13 * cos(16 * i)
    // As the corolla closes the filaments gather around the pistil.
    // Keep each filament's base and length, including its anther.
    const span = r - 0.25 * t
    const gathered = span * Math.min(1, 0.16 + 0.84 * opening)
    const p = map(
      0.25 * t + gathered,
      a,
      Math.sqrt(h * h + span * span - gathered * gathered),
    )
    thread(s, map(0.25 * t, a, 0), p, 0.035, 0.021, '#fff0da', 0, 4)
    seed(s, p, p.clone().sub(o), 0.046, 0.39, '#b57254', '#ffe1ad', 4, 4)
  }
  heads.push(map(0, 0, 1.6 - 0.6 * open))
  radii.push(1.52 + 2.4 * sin(spread) * open * Math.min(1.1, opening))
}

function lace(s, o, axis, fruit, opening, heads, radii) {
  const map = frame(o, axis)
  // Flowering does not lengthen or retract the compound umbel's rays.
  const t = fruit ? 0 : 1 / 1.3
  const rad = 0.65 + 2.52 * t
  const florets = []
  // A compound umbel. Stagger the floral rays in rings, arch each separately.
  if (fruit) seed(s, o, axis, 0.64, 1.29, '#426027', '#b3b54a', 1, 14)
  for (let i = 0; i < 21; i++) {
    const a = i * golden,
      r = rad * Math.sqrt((i + 0.7) / 21)
    const y = 1.39 + 0.44 * t - 0.135 * r * r + 0.08 * cos(12 * i)
    const p = map(r, a, y)
    const bend = map(r + 0.28 * (1 - t), a, y * 0.38)
    thread(s, o, bend, 0.034, 0.021, '#80963d')
    thread(s, bend, p, 0.022, 0.014, '#8a993e')
    if (fruit) {
      seed(s, p, axis, 0.092, 0.16, '#7b882e', '#c6be5d', 4, 4)
      continue
    }
    for (let k = 0; k < 6; k++) {
      const az = a + golden * k
      const q = map(
        (0.14 + 0.065 * k) * (0.44 + 0.69 * t),
        az,
        0.36 - 0.043 * k,
      )
        .sub(o)
        .add(p)
      thread(s, p, q, 0.014, 0.009, '#abb569')
      florets.push(q)
    }
  }
  // Group the white florets as one coherent contact surface, without
  // counting the long, delicate supports among the petals.
  const tilt = (1 - opening) * 0.72
  for (const q of florets) {
    const bloom = frame(q, axis)
    const w = 0.095 + 0.25 * t
    s.patch(10, 2, (u, v) => {
      const scallop = 0.87 + 0.13 * cos(5 * turn * u)
      const root = w * scallop * 0.03
      const span = w * scallop * 0.97 * v
      const lift = 0.22 * v ** 2 * (1.6 - t)
      return [
        bloom(
          root + span * cos(tilt) - lift * sin(tilt),
          -u * turn,
          lift * cos(tilt) + span * sin(tilt),
        ),
        mix('#e3d99a', '#fffefb', Math.min(1, 1.8 * v)),
      ]
    })
  }
  heads.push(map(0, 0, fruit ? 0.79 : 1.46))
  radii.push(rad + 0.28)
}

function loop(s, line, show) {
  const root = line.getPoint(1)
  const arch = new CatmullRomCurve3([
    root,
    root.clone().add(V(-0.8, 10, 0.4)),
    root.clone().add(V(-5, 16, 1)),
    root.clone().add(V(-9, 13, 1.7)),
    root.clone().add(V(-9.4, 6, 2)),
    root.clone().add(V(-4, -2, 1)),
  ])
  const frames = arch.computeFrenetFrames(48, false)
  s.patch(
    10,
    48,
    (u, v) => {
      const j = Math.round(48 * v),
        tilt = 1.2 + 1.74 * v
      const x = 2 * u - 1,
        width = 0.47 * (1 - 0.78 * v ** 5)
      const point = arch
        .getPointAt(v)
        .addScaledVector(frames.normals[j], cos(tilt) * x * width)
        .addScaledVector(
          frames.binormals[j],
          (sin(tilt) * x + 0.1 * x * x) * width,
        )
      return [
        point,
        mix(
          '#244838',
          '#dedc9e',
          abs(x) > 0.78 ? 0.85 : 0.16 + 0.13 * cos(14 * x),
        ),
      ]
    },
    2,
  )
  for (let i = 0; i < 2; i++)
    if (show(i))
      blade(
        s,
        line.getPointAt(0.58 + i * 0.19),
        V(6 + i * 3, 22 - 7 * i, 0.7 + 2 * i),
        0.42,
        'spear',
      )
}

function grass(s, root, show, line) {
  for (let i = 0; i < 14; i++) {
    const a = golden * i,
      r = 2 + 4.4 * sin(i * 13) ** 2
    const branch = new CatmullRomCurve3([
      root,
      root.clone().add(polar(0.28 * r, a, 7)),
      root.clone().add(polar(r, a + 0.14, 11 + 4 * cos(i * 4))),
    ])
    s.tube(branch, [0.022, 0.009], '#8a9955')
    for (let j = 0; j < 7; j++) {
      const o = branch.getPointAt(0.16 + 0.128 * j)
      const ray = polar(
        0.5 + 1.2 * sin(i + j) ** 2,
        a + sin(j * 7) * 1.58,
        1.45 + 1.7 * cos(5 * j) ** 2,
      )
      const tip = o.clone().add(ray)
      thread(s, o, tip, 0.013, 0.006, '#93a262', 0.2)
      seed(s, tip, ray, 0.052, 0.32, '#81934b', '#c2bc85', 4, 4)
    }
  }
  for (let i = 0; i < 2; i++)
    if (show(i))
      blade(
        s,
        line.getPointAt(0.73 - 0.17 * i),
        V((-1) ** i * 6, 11 + 4 * i, 3),
        0.19,
        'spear',
      )
}

// Six tepals per head, staggered in two whorls, with a pale green throat.
function sprayTulip(s, o, axis, k, opening, heads, radii) {
  const map = frame(o, axis),
    b = opening / 1.3
  for (let i = 0; i < 6; i++) {
    const outer = i % 2,
      a = (turn * i) / 6 + k
    // Tilt the tip of each tepal without stretching the entire cup.
    const rest = (1 - 0.24 * k) / 1.3
    const openness = b * (1 - 0.24 * k)
    const bend = 0.265 * rest ** 2 + 0.035 * openness ** 2
    s.patch(12, 12, (u, v) => {
      const x = u * 2 - 1,
        t = v * (1 - 0.23 * x * x)
      const r =
        0.065 +
        (1.08 + 0.17 * outer) * sin(PI * t) ** 0.65 +
        openness ** 2 * (1.14 + 0.88 * outer) * t ** 2
      const y = (3.47 + 0.12 * outer) * t * (1 - bend * t)
      return [
        map(
          r,
          a + x * (0.97 - 0.13 * t) + 0.05 * v,
          y + 0.038 * sin(i + 7 * x) * v,
        ),
        mix('#bfc76a', '#fffdf0', 0.65 + 0.35 * sin(1.7 * v)).multiplyScalar(
          0.84 + 0.15 * v + 0.026 * cos(18 * x),
        ),
        0.54 - 0.25 * v,
      ]
    })
  }
  seed(s, o, axis, 0.28, 1.7, '#88a140', '#dbcd6b', 4, 8)
  heads.push(map(0, 0, 1.62))
  radii.push(1.32 + 0.55 * b)
}

function fern(s, line, show) {
  for (let i = 0; i < 7; i++) {
    if (!show(i)) continue
    const a = 0.14 + i * PI + 0.12 * sin(i),
      o = line.getPointAt(0.51 + i * 0.072)
    const L = 8.6 - 0.78 * i
    const d = polar(L, a, 4 - 0.29 * i)
    thread(s, o, o.clone().add(d), 0.055, 0.018, '#537036')
    for (let j = 0; j < 13; j++) {
      const p = o.clone().addScaledVector(d, 0.1 + 0.071 * j)
      const q = p
        .clone()
        .add(polar(2.2 - 0.117 * j, a + (-1) ** j * 1.13, 1.12 + 0.48 * cos(j)))
      thread(s, p, q, 0.022, 0.009, '#689242')
      for (let k = 0; k < 7; k++) {
        const start = p.clone().lerp(q, 0.16 + 0.13 * k)
        const dir = polar(
          0.91 - 0.034 * j,
          a + sin(5 * k + 13 * j) * 1.8,
          0.3 + 0.45 * sin(2 * k + j),
        )
        s.patch(
          1,
          1,
          (u, v) => [
            start
              .clone()
              .addScaledVector(dir, v)
              .addScaledVector(up, (u - 0.5) * (0.091 - 0.078 * v)),
            mix('#426428', '#a2b856', v),
          ],
          2,
        )
      }
    }
  }
}
function olive(s, line, show) {
  for (let i = 0; i < 11; i++) {
    const angle = i * golden,
      o = line.getPointAt(0.46 + 0.051 * i)
    if (show(i))
      blade(
        s,
        o,
        polar(4.2 + 1.4 * sin(i * 6), angle, 3.8 + 1.2 * cos(4 * i)),
        0.89,
        'olive',
      )
    if (i === 4 || i === 8 || i === 9) {
      const p = o.clone().add(polar(0.93, angle + 0.83, 0.2))
      thread(s, o, p, 0.037, 0.029, '#67733e')
      seed(
        s,
        p,
        polar(0.43, angle, -1),
        0.54,
        1.45,
        '#3c512e',
        '#8b9846',
        4,
        12,
      )
    }
  }
}

export function mesh6(b) {
  const { type } = b,
    item = catalog6[type - 60]
  const h = item.height - (b.cut ?? 0),
    opening = b.bloom ?? 1
  const s = surface(type === 66 ? 2 : 3),
    heads = [],
    radii = []
  const show = (i) => !(b.removed ?? []).includes(i)
  // Six vertices plus one seam at each of thirteen rings. The common
  // contact solver follows this original tube to compute stem capsules.
  const rise = h - ({ 64: 16, 65: 16, 68: 14 }[type] ?? 0)
  const dx = [2.2, -1.4, -2.7, 2.4, 1, 1.3, 0.5, 2.6, 0.6, -2][type - 60]
  const dz = [1.5, 1.9, 0.4, 0.5, 0.6, 1.4, 1.1, 0.8, 0.4, 0.9][type - 60]
  const end = V(dx, rise, dz)
  const stem = new CatmullRomCurve3([
    V(),
    V(0, rise * 0.48, 0),
    V(-dx * 0.26, rise * 0.84, dz * 0.31),
    end,
  ])
  const diameter =
    type === 66 || type === 68 ? 0.37 : type === 65 ? 0.19 : 0.235
  s.tube(stem, [diameter * 0.5, diameter * 0.34], (u, v) =>
    mix(
      type === 69 ? '#705840' : '#42572a',
      '#a2ae54',
      0.18 + 0.48 * v + 0.12 * cos(turn * u),
    ),
  )
  if (type === 60 || type === 61) {
    const bell = type === 60
    const axis = bell ? V(0.49, 0.29, 0.94) : V(-0.12, 0.79, 0.68)
    for (let i = 0; i < 4; i++)
      if (show(i)) {
        const a = i * PI + 0.68 * Math.floor(i / 2)
        const o = stem.getPointAt(0.51 + 0.106 * i)
        const p = o.clone().add(polar(1.2, a, 0.99))
        thread(s, o, p, 0.079, 0.038, '#729029')
        blade(s, p, polar(3.8, a, 1.2 + i * 0.32), 1.24)
        for (const side of [-1, 1])
          blade(s, p, polar(2.3, a + side * 1.06, 0.36), 0.83)
      }
    clematis(s, end, axis, bell, opening, heads, radii)
  } else if (type === 62 || type === 63) {
    for (let i = 0; i < 2; i++)
      if (show(i)) {
        const p = stem.getPointAt(0.52 + 0.23 * i)
        const delta = polar(2.6, i * PI, 1.35)
        thread(s, p, p.clone().add(delta), 0.076, 0.038, '#8c993e')
        for (let k = 0; k < 7; k++) {
          blade(
            s,
            p.clone().addScaledVector(delta, 0.13 * k),
            polar(1.5, i * PI + (-1) ** k * 0.98, 1.1),
            0.22,
          )
        }
      }
    lace(s, end, V(0.17, 0.96, 0.29), type === 63, opening, heads, radii)
  } else if (type === 64) loop(s, stem, show)
  else if (type === 65) grass(s, end, show, stem)
  else if (type === 66) {
    for (let i = 0; i < 4; i++)
      if (show(i))
        blade(
          s,
          stem.getPointAt(0.4 + 0.123 * i),
          polar(4.78, i * golden + (i === 3 ? 0.2 : 0), 16.5 - 2.3 * i),
          1.4,
          'spear',
        )
    sprayTulip(s, end, V(0.15, 1, 0.16), 0, opening, heads, radii)
    for (let i = 1; i < 3; i++) {
      const dx = i === 1 ? 2.2 : -2.7
      const base = stem.getPointAt(0.65)
      const o = end.clone().add(V(dx, -2.8 + i * 0.37, i === 1 ? 1.34 : -0.15))
      s.tube(
        new CatmullRomCurve3([
          base,
          base
            .clone()
            .lerp(o, 0.54)
            .add(V(0.21 * dx, 0, 0.1)),
          o,
        ]),
        [0.119, 0.101],
        '#839543',
      )
      sprayTulip(s, o, V(dx * 0.13, 1, 0.36), i, opening, heads, radii)
    }
  } else if (type === 67) fern(s, stem, show)
  else if (type === 68) {
    if (show(0)) blade(s, end, V(-1.3, 14, 9), 5.46, 'hosta')
  } else olive(s, stem, show)
  const m = s.mesh()
  const petalRanges = []
  const kinds = m.geometry.attributes.organ.array
  for (let start = 0; start < kinds.length; ) {
    if (kinds[start] !== 1) {
      start++
      continue
    }
    let end = start + 1
    while (kinds[end] === 1) end++
    petalRanges.push([start, end - start])
    start = end
  }
  Object.assign(m.geometry.userData, {
    focusHeads: heads,
    focusRadii: radii,
    petalRanges,
  })
  return m
}

// Compose from the rim inward. The two raised umbels frame the silver
// grass, while the lower orchid and loose bells spill over the white cups.
export const design6 = {
  bg: '#a8a198',
  paper: ['#f4edd8', '#faf7ef'],
  silk: '#d5cbb3',
  pitch: 42,
  zoom: 1.14,
  stems: [
    [62, 22.4, -125.5, 29.3, 8.1, -0.6, -0.4, 1.19],
    [62, 14.1, 137.8, 107.4, 8, 0.8, -0.7, 1.15],
    [63, 12, 166, 23.8, 9, 0.4, -0.9],
    [63, 7, -168.2, -43.9, 12, -0.5, -0.8],
    [64, 12, -159, 4, 10, 0, -0.84],
    [64, 14, -92, -13, 15, -0.85, 0],
    [65, 12, -140, 26, 10, -0.4, -0.42],
    [65, 20, 91, 36, 11, 0.64, -0.16],
    [60, 11.9, 98, 68.8, 9, 0.5, -0.8, 0.88],
    [61, 13.8, -98.2, -23.3, 8.3, -0.8, -0.4, 1.2],
    [61, 11.6, 70.3, 36.2, 9.7, 0.2, 0.1, 1.09],
    [60, 24.8, 84.9, 69.4, 9.7, 0.8, 0.2, 0.91],
    [61, 22.4, 50.6, 35, 11.1, 1, 0.3, 1.11],
    [60, 32.4, 29.7, 64.2, 14.8, 0.4, 0.7, 0.9],
    [66, 9.9, -109.5, -6.6, 12.1, -0.7, -0.1, 0.61],
    [66, 9.3, 31, 91.5, 11, 0.2, 0.3, 0.76],
    [66, 24, -72.4, 1.2, 13.1, -1, 0.4, 0.68],
    [66, 9.2, 149.8, 40.5, 9, 0.4, 0.1, 0.52],
    [11, 30, 51.5, 65, 10, 0.9, 0.3],
    [10, 22, -38.9, -12.9, 17.5, -0.3, 0.3],
    [35, 34.1, -15.4, -67, 18.8, -1.3, 0.7],
    [35, 12.2, -96.2, -36.6, 21.4, -0.7, -0.5],
    [60, 9, -116.4, -119.5, 12.4, -0.4, -0.4, 0.67],
    [61, 23.4, 9.3, 77.3, 11.5, 0.1, 0.8, 0.99],
    [11, 22.7, 11.8, -20, 11.8, -0.1, 1],
  ],
  lift: 4.2,
}
