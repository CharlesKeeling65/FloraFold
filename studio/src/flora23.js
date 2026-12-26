// Cut flowers for the white basket and the blue-and-ivory wrap. All dimensions
// are in centimetres. A single indexed mesh is generated per stem, including
// the calyx, filaments, branching pedicels and every removable leaf.
import { CatmullRomCurve3, Color, Quaternion, Vector3 } from 'three'
import { petals } from './petal-motion.js'
import { surface } from '../../src/garden.js'
import { foliage } from '../../src/foliage.js'

export const catalog23 = [
  {
    type: 53,
    name: '紫鸢尾',
    code: 'IR2',
    height: 40,
    radius: 5.1,
    color: '#8062cf',
    leaves: 3,
    role: 'main',
    family: '鸢尾',
    form: '紫金垂瓣',
    bloom: true,
  },
  {
    type: 54,
    name: '浅粉郁金香',
    code: 'TU2',
    height: 35,
    radius: 2.6,
    color: '#f6c4d5',
    leaves: 3,
    role: 'main',
    family: '郁金香',
    form: '浅粉杯形',
    bloom: true,
  },
  {
    type: 55,
    name: '奶杏多头小玫瑰',
    code: 'SR2',
    height: 33,
    radius: 2.45,
    color: '#ffdbcf',
    leaves: 3,
    role: 'filler',
    family: '玫瑰',
    form: '奶杏多头',
    bloom: true,
  },
  {
    type: 56,
    name: '白缘蓝紫绣球',
    code: 'HY3',
    height: 33,
    radius: 6.6,
    color: '#a5b4ed',
    leaves: 3,
    role: 'main',
    family: '绣球',
    form: '白缘蓝紫',
    bloom: true,
  },
  {
    type: 57,
    name: '蓝星花',
    code: 'BS3',
    height: 36,
    radius: 1.38,
    color: '#92c4f4',
    leaves: 4,
    role: 'filler',
    family: '蓝星花',
    form: '浅蓝花序',
    bloom: true,
  },
  {
    type: 58,
    name: '褐色弧形枯枝',
    code: 'TW3',
    height: 45,
    radius: 0.3,
    color: '#937260',
    leaves: 0,
    role: 'leaf',
    family: '枯枝',
    form: '细长分叉',
    bloom: false,
  },
  {
    type: 59,
    name: '浅紫铁线莲',
    code: 'CL2',
    height: 38,
    radius: 2.9,
    color: '#decaea',
    leaves: 3,
    role: 'filler',
    family: '铁线莲',
    form: '浅紫细瓣',
    bloom: true,
  },
]
const { sin, cos, PI, abs } = Math
const tau = 2 * PI,
  gold = 2.399963
const v = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const c = (hex) => new Color(hex)
const up = v(0, 1, 0)
const polar = (a, r, h, w = 0) =>
  v(r * cos(a) - w * sin(a), h, r * sin(a) + w * cos(a))
function frame(o, axis) {
  const q = new Quaternion().setFromUnitVectors(up, axis.clone().normalize())
  return (a, r, h, w = 0) => polar(a, r, h, w).applyQuaternion(q).add(o)
}
function bead(s, p, r, colour, kind = 4) {
  s.patch(
    6,
    4,
    (u, t) => [
      polar(-tau * u, r * sin(PI * t), r * cos(PI * t)).add(p),
      colour,
    ],
    kind,
  )
}
function pedicel(s, base, tip, r = 0.08, wood = false) {
  const mid = base.clone().lerp(tip, 0.48)
  mid.x += 0.42 * sin(tip.y)
  mid.z += 0.36 * cos(tip.x)
  s.tube(
    new CatmullRomCurve3([base, mid, tip]),
    [r, r * 0.55],
    wood ? '#906955' : '#7d9746',
  )
}
// A crease down the midrib, rolled margins, and paired lateral veins.
function blade(s, o, a, L, W, h, iris = false) {
  const dark = c(iris ? '#527039' : '#28482d'),
    light = c(iris ? '#9fb856' : '#7a963c')
  s.patch(
    10,
    20,
    (u, t) => {
      const x = 2 * u - 1,
        arch = sin(PI * t)
      const tooth = iris ? 0 : 0.046 * cos(PI * 19 * t + 2 * x) * x ** 6
      const w = W * (0.014 + arch ** 0.77 * (1.2 - 0.45 * t)) * (1 + tooth)
      const rib = Math.exp(-72 * x * x)
      const roll = 0.32 * cos(a + 2.1 * t)
      const curl = 0.22 * x * x - 0.032 * rib + 0.06 * x * sin(a + 7 * t)
      const edge = L * t + (iris ? 0.32 * t * t + w * 0.07 * x : 0.1 * w * x)
      const y = h * t + (iris ? 0.3 : 1.1) * arch
      const pt = polar(
        a,
        edge + (iris ? w * curl : 0),
        y + (iris ? 0 : w * curl) + w * roll * x,
        w * x,
      ).add(o)
      return [
        pt,
        dark
          .clone()
          .lerp(light, 0.2 + t * 0.41 + rib * 0.22 + 0.06 * cos(19 * x)),
        0.45 + 0.24 * rib,
      ]
    },
    2,
  )
}
// Three arching, gold-striped falls and three upright standards. All six
// fold towards the centre line, independent of the outer spathes.
function iris(s, o, opening) {
  const axis = v(0.06, 1, 0.2)
  const f = frame(o, axis)
  const petal = petals(s.patch, o, axis, opening)
  const warm = c('#ffd328'),
    pale = c('#f6f4ff')
  const a0 = 1.9
  for (let i = 0; i < 6; i++) {
    const fall = i % 2 === 0,
      a = a0 + (i * PI) / 3
    const mid = c(fall ? '#958aed' : '#7351bd'),
      veil = c(fall ? '#695cc8' : '#a08be2')
    const bud = fall ? [1.33, 0.33, 0.22] : [0.97, 0.17, 0.32]
    petal(22, 24, ...bud, (u, t) => {
      const x = 2 * u - 1,
        side = abs(x),
        wave = sin(PI * t),
        tip = t ** 3
      const curl =
        0.18 * sin(14 * x + 9 * t + i) * t * t + 0.17 * cos(i + 13 * t) * x * x
      const w =
        (0.08 + wave ** 0.78) *
        (0.48 + 1.9 * t + 0.44 * (fall ? 0 : 1))
      const fold = 1.4 * wave ** 0.65
      const spread = fall ? 5.3 * t : 1.09 * t + 1.27 * tip
      const r = 0.12 + fold * 0.35 + spread
      const y = fall
        ? 1.52 * sin(PI * t * 1.18) - 0.66 * tip
        : 5.1 * t - 1.32 * tip
      const h =
        y +
        (0.57 * x * x - 0.13) * wave +
        curl +
        0.26 * x * sin(t * 8 + i) +
        0.3 * t * t * cos(i)
      const colour = mid
        .clone()
        .lerp(veil, 0.19 + 0.54 * side + 0.16 * sin(3 * t))
      const stripe = 1 - Math.min(1, side * 1.95)
      if (fall) {
        colour.lerp(pale, stripe ** 2 * 0.98)
        const signal =
          Math.exp(-x * x * 74) * Math.max(0, 1 - ((t - 0.34) / 0.35) ** 6)
        colour.lerp(warm, signal)
      }
      const tint =
        0.76 + 0.22 * t + 0.071 * sin(27 * x + i + t) + 0.075 * sin(7 * x + t)
      const twist = (fall ? 0.18 : 0.31) * sin(2.8 * t + i)
      return [
        f(a + twist, r + 0.28 * x * x * wave, h, w * x),
        colour.multiplyScalar(tint),
        0.24 + 0.27 * (1 - t),
      ]
    })
  }
  for (let j = 0; j < 3; j++) {
    const a = a0 + (j * tau) / 3
    petal(10, 11, 0.35, 0.27, 0.12, (u, t) => {
      const x = 2 * u - 1,
        w = (0.06 + 0.75 * sin(2.45 * t)) * 0.94
      return [
        f(
          a,
          0.23 + 1.5 * t,
          1.78 * t - 0.5 * t * t + 0.21 * x * x,
          w * x,
        ),
        pale.clone().lerp(c('#8b6ccd'), 0.38 + 0.35 * abs(x)),
      ]
    })
  }
  for (let j = 0; j < 2; j++)
    blade(
      s,
      o.clone().add(v(0, -4.7, 0)),
      0.56 + j * PI,
      1.12,
      0.84,
      6.8 - j * 0.6,
      true,
    )
}
// Two offset whorls. At the bud stop, the tip bends over the axis.
function tulip(s, o, opening) {
  const f = frame(o, v(0.17, 1, 0.23)),
    ivory = c('#fff4ec'),
    blush = c('#f3a9be')
  for (let j = 0; j < 6; j++) {
    const outer = j % 2 === 0,
      a = (j * PI) / 3 + 0.08 * sin(j)
    s.patch(19, 19, (u, t) => {
      const x = 2 * u - 1,
        edge = abs(x)
      const tip = t * (1 - 0.31 * edge ** 2.8)
      const arch = sin(PI * tip)
      const h =
        tip * (4.93 + 0.14 * sin(j * 7) + 0.26 * (1 - opening)) +
        0.08 * cos(7 * x + j) * t * t
      const widen = opening * (1.2 * tip + 0.51 * tip ** 4)
      const r =
        (outer ? 0.25 : 0.09) +
        (0.11 + 1.42 * arch ** 0.72) +
        widen -
        0.28 * edge ** 2 * arch +
        0.064 * sin(j + 8 * x) * t
      const angle = a + x * (0.76 + 0.43 * sin(2.4 * t)) + 0.2 * tip
      if (s.positionsOnly) return f(angle, r, h)
      const col = blush
        .clone()
        .lerp(
          ivory,
          0.16 + 0.58 * edge ** 1.6 + 0.17 * t + 0.072 * sin(29 * x + j),
        )
      col.lerp(c('#a5bd72'), 0.68 * (1 - t) ** 4)
      return [f(angle, r, h), col, 0.22 + 0.34 * (1 - t)]
    })
  }
  if (s.positionsOnly) return
  for (let j = 0; j < 6; j++) {
    const tip = f((j * PI) / 3, 0.54, 2.34 + 0.13 * sin(j))
    pedicel(s, o, tip, 0.094)
    bead(s, tip, 0.13, c('#ce9130'))
  }
  s.tube(
    new CatmullRomCurve3([o, f(0, 0.02, 2.72)]),
    [0.22, 0.17],
    '#fff3be',
    4,
  )
}
// Preserve the spiral of inner petals while the guards unfurl and recurve.
function rosette(s, o, axis, state, size, seed, bud) {
  const f = frame(o, axis)
  const opening = (bud ? 0.5 : 1) * Math.min(state, 1 + 0.74 * (state - 1))
  for (let i = 0; i < 28; i++) {
    const a = i * gold + seed,
      age = ((i + 1) / 28) ** 0.71
    // Middle rows nest between the core and guards when the bud closes.
    const tuck = 0.39 * sin(PI * age * 0.84) ** 2 * Math.max(0, 1 - state)
    const tint = c('#fba98e').lerp(c('#ffe3d8'), age * 0.82)
    const ivory = c('#fffdf4')
    s.patch(10, 8, (u, t) => {
      const x = u * 2 - 1,
        tip = t * (1 - 0.26 * abs(x) ** 2.7)
      const bowl = sin(PI * tip * 0.92)
      const span =
        (0.56 + 1.36 * age) * (0.1 + 0.79 * opening * tip + 0.46 * bowl)
      const lip = tip ** 5 * age * opening
      // Ease the spiral of the innermost petals before they cross the axis.
      const curl = 0.14 * x * tip * (1 - (1 - state) * (1 - age) ** 4)
      const r = 0.05 + age * span + curl + 0.41 * lip
      const h =
        tip * (3.1 - tuck - 0.84 * age ** 2 * opening) +
        0.075 * sin(9 * x + i) * t * t -
        0.52 * lip +
        0.12 * cos(i * 3.1) * t
      const arc =
        a +
        (0.41 + 0.42 * age) * tip +
        x * (1.54 - 0.62 * age) * (0.52 + 0.49 * sin(t * 2.29))
      if (s.positionsOnly) return f(arc, r * size, h * size)
      const col = tint
        .clone()
        .lerp(ivory, 0.19 + 0.47 * tip ** 2 + 0.25 * abs(x))
      return [
        f(arc, r * size, h * size),
        col.multiplyScalar(0.65 + 0.37 * t),
        0.23 + 0.32 * (1 - t),
      ]
    })
  }
  if (s.positionsOnly) return
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    s.patch(
      5,
      7,
      (u, t) => [
        f(
          a,
          size * (0.06 + 1.46 * t),
          size * (0.8 * t - 0.35 * t ** 2),
          size * (2 * u - 1) * 0.3 * sin(t * PI),
        ),
        c('#70904b'),
      ],
      5,
    )
  }
}
// Small cupped hydrangea sepals and the five narrow blades of a blue star
// share the same radial coordinates. The blue star has a raised white throat.
function floret(s, o, axis, state, opening, scale, seed, star) {
  const petal = petals(s.patch, o, axis, state)
  const f = frame(o, axis)
  const n = star ? 5 : 4
  const centre = star
    ? c('#78b8e7')
    : c('#718dd4').lerp(c('#8e97da'), 0.46 + 0.46 * sin(seed))
  const white = c('#fffced')
  const lift = 1 - Math.min(opening, 1)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n + seed
    const bulge = scale * (star ? 0.22 : 0.3)
    petal(star ? 7 : 6, 6, bulge, 0.14 * scale, opening * 0.21, (u, t) => {
      const x = 2 * u - 1,
        wing = sin(PI * t) ** (star ? 0.9 : 0.59)
      const l = t * (1 - abs(x) ** 2.5 * (star ? 0.12 : 0.21))
      const width =
        (star ? 0.45 : 0.71) * (0.031 + wing) * (0.37 + 0.65 * opening)
      const radius = 0.054 + l * (0.19 + 0.84 * opening) + 0.24 * lift * wing
      const h =
        l * (0.63 + lift * 0.61 - opening * (star ? 0.43 : 0.25)) +
        0.15 * x * x * wing +
        0.12 * l * l * sin(i + seed) +
        0.062 * cos(x * 7 + i) * l
      const col = centre
        .clone()
        .lerp(
          white,
          star
            ? 0.94 * (1 - l) ** 6 + 0.21 * l
            : 0.028 + 0.76 * t ** 4 + 0.22 * x * x,
        )
      return [
        f(a + 0.23 * l, radius * scale, h * scale, width * x * scale),
        col,
        0.27 + 0.19 * (1 - t),
      ]
    })
  }
  bead(
    s,
    f(0, 0, 0.23 * scale),
    0.131 * scale,
    star ? c('#fbfce7') : c('#ccd7ef'),
    1,
  )
}
function hydrangea(s, base, opening) {
  const o = base.clone().add(v(0, 1.68, 0))
  const stems = []
  // Fibonacci spirals give a gently domed corymb with room for a looser rim.
  for (let j = 0; j < 51; j++) {
    const a = gold * j,
      z = 0.994 - 1.22 * (j / 51)
    const axis = polar(a, Math.sqrt(1 - z * z), z)
    const pt = axis.clone().multiplyScalar(4.92 + 0.43 * sin(11 * j))
    pt.y *= 0.77
    pt.add(o)
    const fork = base.clone().lerp(pt, 0.7)
    fork.y += 0.17
    s.tube(new CatmullRomCurve3([base, fork, pt]), [0.09, 0.045], '#a0b780')
    stems.push([pt, axis])
  }
  for (const [j, [pt, axis]] of stems.entries()) {
    floret(
      s,
      pt,
      axis,
      opening,
      0.95 + 0.1 * cos(5 * j),
      1.48 + 0.13 * sin(j),
      j * gold,
      false,
    )
  }
}
function clematis(s, o, axis, state, opening, seed) {
  const petal = petals(s.patch, o, axis, state)
  const f = frame(o, axis)
  for (let j = 0; j < 5; j++) {
    const a = seed + (tau * j) / 5 + 0.06 * sin(j)
    petal(11, 14, 0.76 * opening, 0.18, 0.28 * opening, (u, t) => {
      const x = 2 * u - 1,
        side = abs(x),
        arch = sin(PI * t) ** 0.84
      const width = 0.73 * (0.02 + arch) * (0.42 + 0.58 * opening)
      const r = 0.09 + t * (0.05 + 2.82 * opening) + 0.34 * arch
      const h =
        (3.56 - 2.94 * opening) * t +
        0.26 * x * x * arch +
        0.18 * t * t * sin(j + seed) +
        0.08 * sin(11 * t + j) * side
      const col = c('#b586c2').lerp(
        c('#fbf2ff'),
        0.26 + 0.5 * side + 0.16 * sin(x * 23 + t) + 0.12 * t,
      )
      return [
        f(a + 0.2 * sin(t * 2 + j) * t, r, h, width * x),
        col,
        0.23 + 0.1 * side,
      ]
    })
  }
  for (let j = 0; j < 28; j++) {
    const a = j * gold
    const span = (0.04 + opening * 0.83) * Math.sqrt(j / 28)
    const radius = span * Math.min(1, 0.39 + 0.61 * state)
    const h = 1.08 - (0.52 * j) / 28 + 0.072 * cos(3 * j)
    const lift = Math.sqrt(h * h + span * span - radius * radius)
    const tip = f(a, radius, state < 1 ? lift : h)
    s.tube(new CatmullRomCurve3([o, tip]), [0.04, 0.026], '#fff6cf', 4)
    bead(s, tip, 0.062, c('#f4cd7f'))
  }
}

const roseSize = (j) => (j === 3 ? 0.65 : j ? 0.87 : 1)
const starSize = (j) => (j === 1 || j === 3 ? 0.69 : 1.26)

// Keep the focus picking radius in step with the live petal mesh.
export function focusRadius23(type, j, state) {
  if (type === 53) return 2.1 + 2.8 * state
  if (type === 54) return 1.59 + 0.96 * state
  if (type === 55) return roseSize(j) * (1 + 0.9 * state)
  if (type === 56) return 6.45
  if (type === 57) return starSize(j) * (0.34 + 0.57 * state)
}

// B54 and B55 have piecewise affine petal coordinates. Their
// contact poses and live mesh share the very same equations as the export.
// Keep doubles until after evaluation so the result rounds to the same Float32.
export function petalPose23(b, bloom) {
  const points = []
  const s = {
    positionsOnly: true,
    patch(n, m, point) {
      for (let j = 0; j <= m; j++)
        for (let i = 0; i <= n; i++) {
          const { x, y, z } = point(i / n, j / m)
          points.push(x, y, z)
        }
    },
  }
  mesh23({ ...b, bloom }, s)
  return Float64Array.from(points)
}

export function mesh23(b, positionsOnly) {
  const data = catalog23[b.type - 53]
  const H = data.height - (b.cut ?? 0),
    state = b.bloom ?? 1
  const offset = [1.58, 2.48, 1.38, 1.68, 0.4, 0, 0.65][b.type - 53]
  const end = H - offset
  const seed = 2.4 * (b.id ?? 1)
  const stem = v(0.64 * cos(seed), end, 0.52 * sin(seed))
  const line = new CatmullRomCurve3([
    v(),
    v(0, 0.42 * end),
    v(0, 0.69 * end),
    stem,
  ])
  const at = (y) => line.getPointAt(Math.max(0, Math.min(1, y / end)))
  const s = positionsOnly || surface(b.type === 54 ? 2 : b.type === 55 ? 0 : 1)
  const removed = b.removed ?? []
  const focusHeads = [],
    focusRadii = []
  function head(p, r = focusRadius23(b.type, focusHeads.length, state)) {
    focusHeads.push(p)
    focusRadii.push(r)
  }
  if (b.type === 54 || b.type === 55) {
    if (!positionsOnly)
      foliage(
        s,
        {
          ...b,
          removed,
          id: b.id ?? 1,
          cut: b.cut ?? 0,
          type: b.type === 54 ? 2 : 0,
        },
        line,
        at,
        end,
        false,
      )
  } else {
    const r = b.type === 56 ? 0.25 : b.type === 53 ? 0.22 : 0.125
    s.tube(
      line,
      [r, b.type === 58 ? 0.037 : r * 0.59],
      b.type === 58 ? '#775546' : '#628347',
    )
    for (let j = 0; j < data.leaves; j++) {
      if (removed.includes(j)) continue
      const level = (data.height - offset) * (0.35 + j * 0.141) - (b.cut ?? 0)
      const a = 3.1 + gold * j + seed
      const wide = b.type === 56
      if (b.type === 53)
        blade(s, at(level), a, 3.2 - 0.21 * j, 0.95, 16 - j * 1.53, true)
      else blade(s, at(level), a, wide ? 8.4 : 5.8, wide ? 3.2 : 1.49, 3.8)
    }
  }
  switch (b.type) {
    case 53:
      iris(s, stem, state)
      head(stem.clone().add(v(0, 1.6, 0.22)))
      break
    case 54:
      tulip(s, stem, state)
      head(stem.clone().add(v(0.38, 2.41, 0.52)))
      break
    case 55:
      for (let j = 0; j < 4; j++) {
        const a = -1.05 + j * gold
        const p = j
          ? stem.clone().add(polar(a, 3.65 + 0.75 * sin(j), -2.05 - 0.51 * j))
          : stem
        if (j && !positionsOnly) pedicel(s, at(end - 10.3), p, 0.116)
        const axis = polar(a, j ? 0.68 : 0.15, 1)
          .add(v(0, 0, 0.59))
          .normalize()
        const size = roseSize(j)
        rosette(s, p, axis, state, size, a, j === 3)
        head(p.clone().addScaledVector(axis, 1.56 * size))
      }
      break
    case 56:
      hydrangea(s, stem, state)
      head(stem.clone().add(v(0, 2.13, 0)))
      break
    case 57:
      for (let j = 0; j < 15; j++) {
        const a = 0.52 + j * gold
        const p = j
          ? stem.clone().add(polar(a, 2.17 + 0.88 * sin(j * 11), -1 - 0.59 * j))
          : stem
        if (j && !positionsOnly) pedicel(s, at(end - 5 - 0.55 * j), p, 0.064)
        const axis = polar(a, 0.9, 0.62)
          .add(v(0, 0, 0.41))
          .normalize()
        const size = starSize(j)
        floret(s, p, axis, state, size < 1 ? 0.32 : 1, size, a, true)
        head(p.clone().addScaledVector(axis, 0.26 * size))
      }
      break
    case 58:
      for (let i = 0; i < 7; i++) {
        const root = at(end * (0.47 + i * 0.048))
        const h = i === 0 ? 11 : (end - root.y) * (0.71 + 0.28 * cos(i))
        const tip = root
          .clone()
          .add(v((i % 2 ? -1 : 1) * (i < 3 ? 10.2 : 7.2), h, 4 * sin(i * 2.7)))
        const mid = root
          .clone()
          .lerp(tip, 0.58)
          .add(v(2.8 * sin(i + 2), 1.36 * cos(i), 2.1 * sin(i)))
        s.tube(
          new CatmullRomCurve3([root, mid, tip]),
          [0.087, 0.025],
          '#8c6555',
        )
        if (i % 2)
          pedicel(s, mid, tip.clone().add(v(-3.6, -1.3, 3)), 0.054, true)
      }
      break
    case 59:
      for (let i = 0; i < 3; i++) {
        const p = i
          ? stem
              .clone()
              .add(
                v(
                  i === 1 ? 4.08 : -2.86,
                  i === 1 ? -4.95 : -6.08,
                  i === 1 ? 1.8 : -2,
                ),
              )
          : stem
        if (i) pedicel(s, at(end - 11.3), p, 0.067)
        const axis = v(0.5 * cos(i * 2.7), 0.41 + 0.28 * sin(i), 1).normalize()
        const open = i === 2 ? 0.41 : 1
        clematis(s, p, axis, state, open, gold * i + 0.8)
        head(p.clone().addScaledVector(axis, 0.98), 0.75 + 1.87 * open * state)
      }
      break
  }
  if (positionsOnly) return
  const mesh = s.mesh()
  const g = mesh.geometry
  const petalRanges = []
  const organ = g.attributes.organ.array
  for (let i = 0; i < organ.length; ) {
    if (organ[i] !== 1) {
      i++
      continue
    }
    const start = i
    while (organ[i] === 1) i++
    petalRanges.push([start, i - start])
  }
  Object.assign(g.userData, { focusHeads, focusRadii, petalRanges })
  return mesh
}

// Each pose holds type, tilt, azimuth, spin, depth, x, z, then optional
// bloom and leaf cuts. The tall irises sit behind the handle, and the two
// front hydrangeas spill over either side of the basket rim.
export const design2 = {
  bg: '#888788',
  paper: ['#f1f1ff', '#e8e2fc'],
  silk: '#d6c5ef',
  pitch: 32,
  zoom: 1.06,
  lift: 3.1,
  stems: [
    [53, 9.6, -127.9, 7.8, 6.5, -7, -6.1],
    [53, 16.5, -106.9, -53, 14.1, -8.2, -2.2],
    [33, 10.3, 171.4, -28.2, 18, 1.3, -5.3],
    [56, 26.3, -85.6, -9.6, 18.4, -8.4, 0.1],
    [56, 24.5, 86.6, -32.2, 16.3, 8.3, 0.2],
    [34, 25.8, 20.8, 25.6, 21.7, 0.6, 8.6],
    [35, 18.5, -58.2, 7.2, 20.3, -1.1, 1.3],
    [55, 15.7, -9.7, 15, 8.8, -1.4, 3.3],
    [55, 25.1, 26.4, -37.2, 12.9, 4.5, 8.2],
    [55, 30.7, 108.9, 45.7, 12.2, 8.8, -4.7],
    [54, 17.7, -75.2, -43, 13.4, -8, 2.2, 0.51],
    [54, 34.9, -87.3, 9.1, 11.5, -8, 2, 0.8],
    [54, 11.5, 97, 30.6, 11, 6.9, -2.9, 0.63],
    [54, 6.1, 68, -0.3, 11, 5, -1, 0.67],
    [54, 20.2, 43.6, -56.6, 14.8, 6, 2.2, 0.28],
    [59, 21.1, 121.1, 6.1, 9.5, 4.2, -4.7],
    [59, 37.7, -71.6, 9.5, 12.4, -8, 2.1],
    [59, 39.9, -12.3, 26.2, 13.6, -3.7, 8.6],
    [59, 44.3, 38.6, -17, 13.4, 6.8, 5.6],
    [56, 44.3, -53, -5.1, 18.8, -6.3, 7.5],
    [56, 43.8, 52.7, -5.1, 22, 7.2, 6.2],
    [59, 15.7, -165.7, 27.8, 11.4, -3.5, -7.7],
    [55, 16.5, -65, -28.8, 20, -4.5, 0.7],
    [55, 14, 63.5, 2.4, 11.3, 2.7, 4.4],
    [56, 22.4, -134.2, -4.6, 21.6, -5.6, -7.2],
  ],
}
// The arch of white orchids on the left balances the blue stars. Keep
// the forward tulip spray's third blade clear of the central hydrangea.
export const design3 = {
  bg: '#383534',
  paper: ['#f4ecde', '#ede3d6'],
  silk: '#f1f1fa',
  pitch: 33,
  zoom: 1.1,
  lift: 2.4,
  stems: [
    [58, 26, -103, 12, 12, -0.65, -0.2],
    [6, 10, 122.9, -16.9, 13.3, 0.2, -1],
    [57, 18.2, 82.6, -4.8, 8.3, 0.5, 1.4],
    [35, 21.5, -80.9, -13.9, 20.9, -0.6, -0.5],
    [35, 34.1, -43.3, -24.3, 19.8, 0.3, 0.4],
    [56, 21.4, 5, 7.4, 20.8, 0.3, 1.1],
    [6, 29.2, 75.8, -62.9, 21.9, 1.1, 0.2],
    [57, 6.1, 97.5, 110.3, 12.4, -0.2, -1.3],
    [66, 39.8, -9.9, -9.8, 15.2, 0.5, 0.5, 1.16, [2]],
    [66, 35.9, 39.7, -59.9, 13.6, 0.8, 0.5, 1.12],
  ],
}
