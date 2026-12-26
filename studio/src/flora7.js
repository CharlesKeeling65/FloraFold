// Pink and ivory collection. Local units are cm, with the cut at y=0.
// The receptacle is the origin for the petals, their pigment and the AF target.
import * as T from 'three'
import { petals } from './petal-motion.js'

export const catalog7 = [
  {
    type: 70,
    name: '霞粉非洲菊',
    code: 'F7-G1',
    height: 36,
    radius: 4.2,
    color: '#efb7ba',
    leaves: 0,
    role: 'main',
    family: '非洲菊',
    form: '霞粉',
    bloom: true,
  },
  {
    type: 71,
    name: '白花烛',
    code: 'F7-A1',
    height: 32,
    radius: 5.2,
    color: '#f6efd4',
    leaves: 0,
    role: 'main',
    family: '花烛',
    form: '象牙白',
    bloom: true,
  },
  {
    type: 72,
    name: '白剑兰',
    code: 'F7-G2',
    height: 42,
    radius: 3.7,
    color: '#fffdf2',
    leaves: 3,
    role: 'filler',
    family: '剑兰',
    form: '白色花穗',
    bloom: true,
  },
  {
    type: 73,
    name: '香槟粉绣球',
    code: 'F7-H1',
    height: 32,
    radius: 7,
    color: '#fce6d5',
    leaves: 3,
    role: 'main',
    family: '绣球',
    form: '香槟粉',
    bloom: true,
  },
  {
    type: 74,
    name: '粉星小花',
    code: 'F7-S1',
    height: 34,
    radius: 1,
    color: '#fbdbe2',
    leaves: 4,
    role: 'filler',
    family: '粉星小花',
    form: '淡粉花序',
    bloom: true,
  },
]
const { PI, cos, sin, abs, sqrt } = Math
const tau = 2 * PI,
  golden = 2.399963
const V = (x, y, z) => new T.Vector3(x, y, z)
const C = (hex) => new T.Color(hex)
const unit = (t) => Math.min(1, Math.max(0, t))
const arch = (t, p) => Math.max(0.0001, sin(PI * t)) ** p
const shade = (base, tip, t, intensity = 1) =>
  base.clone().lerp(tip, unit(t)).multiplyScalar(intensity)

// A local frame at the receptacle keeps each flower attached as it opens.
function frame(o, normal) {
  const n = normal.clone().normalize()
  const x = V(0, 1, 0).cross(n)
  if (x.lengthSq() < 1e-5) x.set(1, 0, 0)
  x.normalize()
  const y = n.clone().cross(x)
  const plane = (u, v, w) =>
    o.clone().addScaledVector(x, u).addScaledVector(y, v).addScaledVector(n, w)
  const ray = (a, r, b, h) =>
    plane(cos(a) * r - sin(a) * b, sin(a) * r + cos(a) * b, h)
  return { plane, ray }
}

// One indexed draw per branch. Keep each set of petals contiguous so the
// contact sampler and compression solver never need to guess from pigments.
function surfaces() {
  const xyz = [],
    rgb = [],
    uv = [],
    organ = [],
    thickness = [],
    idx = [],
    focusHeads = [],
    focusRadii = [],
    petalRanges = []
  function patch(U, V, kind, fn) {
    const base = organ.length
    for (let i = 0; i <= V; i++)
      for (let j = 0; j <= U; j++) {
        const u = j / U,
          v = i / V
        const [p, c] = fn(u, v)
        xyz.push(p.x, p.y, p.z)
        rgb.push(c.r, c.g, c.b)
        uv.push(u, v)
        organ.push(kind)
        thickness.push(kind === 1 ? 0.5 - 0.35 * v : kind === 2 ? 0.65 : 0.9)
        if (i && j) {
          const k = base + i * (U + 1) + j
          idx.push(k - U - 2, k - U - 1, k, k - U - 2, k, k - 1)
        }
      }
  }
  function tube(points, r, end = r * 0.76, n = 4) {
    const path = new T.CatmullRomCurve3(points)
    const frames = path.computeFrenetFrames(n, false)
    const centers = path.getSpacedPoints(n)
    const base = C('#617933'),
      tip = C('#b3c667')
    patch(6, n, 3, (u, v) => {
      const i = Math.round(v * n),
        angle = tau * u,
        w = r + (end - r) * v
      const p = centers[i]
        .clone()
        .addScaledVector(frames.normals[i], w * cos(angle))
        .addScaledVector(frames.binormals[i], w * sin(angle))
      return [p, shade(base, tip, v * 0.52, 0.91 + 0.09 * cos(3 * angle))]
    })
  }
  function corolla(o, r, fn) {
    const start = organ.length
    focusHeads.push(o.clone())
    focusRadii.push(r)
    fn()
    petalRanges.push([start, organ.length - start])
  }
  function finish() {
    const g = new T.BufferGeometry()
    for (const [key, arr, n] of [
      ['position', xyz, 3],
      ['color', rgb, 3],
      ['uv', uv, 2],
      ['organ', organ, 1],
      ['thickness', thickness, 1],
    ])
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n))
    g.setIndex(idx)
    g.computeVertexNormals()
    Object.assign(g.userData, {
      focusHeads,
      focusRadii,
      petalRanges,
      botanical: true,
      species: 1,
    })
    const mesh = new T.Mesh(
      g,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        roughness: 0.76,
      }),
    )
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
  const petal = (u, v, fn) => patch(u, v, 1, fn)
  return { patch, petal, tube, corolla, finish }
}

function leaf(s, o, a, l, w, spread, serrated = false) {
  const base = C('#3d641f'),
    tip = C('#9bb84c')
  s.patch(10, serrated ? 26 : 12, 2, (u, t) => {
    const x = 2 * u - 1,
      d = arch(t, 0.7),
      r = spread * l * t
    const width = w * x * d * (serrated ? 1 + 0.047 * cos(26 * PI * t) : 1)
    const rise =
      l * t * (1.05 - 0.81 * spread * t) +
      w * (0.29 * x * x + 0.14 * x * sin(7 * t)) * d
    const p = o
      .clone()
      .add(V(cos(a) * r - sin(a) * width, rise, sin(a) * r + cos(a) * width))
    return [
      p,
      shade(
        base,
        tip,
        0.14 + 0.34 * t + 0.22 * (u === 0.5),
        0.91 + 0.06 * sin(43 * t - 13 * abs(x)),
      ),
    ]
  })
}

// Three layers of ligules and a disk of shorter florets spiral into a
// slightly sunken olive centre. Inner rows open after the outer ones.
export const gerberaRadius = (op) => 1.65 + 2.5 * unit(op)
function gerbera(s, tip, op) {
  const axis = V(0.03, 0.76, 0.83)
  const { ray } = frame(tip, axis)
  const petal = petals(s.petal, tip, axis, op)
  const cream = C('#ffdfce'),
    rose = C('#c7758d'),
    warm = C('#f9c8c3'),
    green = C('#647635')
  s.corolla(tip, gerberaRadius(op), () => {
    for (let row = 0; row < 3; row++) {
      const count = [23, 20, 17][row]
      for (let i = 0; i < count; i++) {
        const a = (tau * i) / count + row * 0.64 + 0.026 * sin(i * 11)
        const spread = (1 - 0.062 * row) * 0.91
        const reach = (2.85 - row * 0.31) * (1 + 0.054 * sin(i * 13 - row))
        const curl = sin(17 * a) * 0.14
        const lip = 0.43 - 0.11 * row
        petal(8, 12, 0.57 - 0.04 * row, lip, 0.28 - row * 0.04, (u, t) => {
          const x = 2 * u - 1,
            edge = arch(t, 0.3)
          const w = (0.41 + 0.14 * t) * x * edge * (0.42 + 0.58 * spread)
          const r =
            0.68 +
            0.54 * spread +
            reach * t * (0.125 + spread * 0.94) +
            (0.51 * sin(PI * t) - 0.91 * t ** 3) * (1 - spread) ** 2
          const h =
            -0.12 +
            0.11 * row +
            0.27 * t +
            reach * t * (0.91 - 0.91 * spread) +
            (0.23 + curl) * sin(PI * t) +
            0.14 * x * x * edge +
            curl * t +
            0.05 * cos(2 * PI * x) * edge
          const c = shade(
            rose,
            i % 3 ? warm : cream,
            0.31 + 0.77 * t,
            0.95 + 0.057 * cos(2 * PI * x) + 0.09 * x * x,
          )
          return [ray(a + 0.04 * t * sin(i), r, w, h), c]
        })
      }
    }
    for (let i = 0; i < 19; i++) {
      s.patch(3, 5, 5, (u, v) => {
        const r = 0.16 + v * 1.61,
          h = -0.62 + 0.72 * v * v
        return [
          ray(golden * i, r, 0.19 * (2 * u - 1) * arch(v, 0.7), h),
          shade(green, rose, 0.21 * v),
        ]
      })
    }
    // Disk florets have a separate rim to pick up highlights at grazing angles.
    for (let i = 0; i < 206; i++) {
      const f = sqrt((i + 0.5) / 206),
        a = i * golden,
        r = 1.46 * f
      const h = 0.34 + 0.32 * sin(PI * f * 0.8) + 0.085 * sin(i * 12)
      const c = f < 0.34 ? C('#98803e') : f < 0.51 ? C('#db9074') : C('#b9738a')
      s.patch(5, 3, 4, (u, t) => {
        const d = tau * u,
          w = (0.083 + 0.065 * t) * (0.68 + 0.32 * f)
        return [
          ray(
            a,
            r + w * cos(d) + 0.07 * t,
            w * sin(d),
            -0.19 + t * (h + 0.19) + t * 0.041 * sin(3 * d),
          ),
          shade(c, f < 0.42 ? C('#ceac42') : warm, t * t * 0.56),
        ]
      })
    }
  })
}

// The white spathe is a single continuous heart-shaped bract, not radial
// petals. The central rib and fan veins follow its sculpted surface.
function anthurium(s, tip, op) {
  const { plane } = frame(tip, V(0.07, 0.98, 0.59))
  const ivory = C('#fffde8'),
    lime = C('#dada9a'),
    bone = C('#f4edc8')
  const open = 1 / 1.15
  // Roll the sides around the midrib. Leave the spadix and base intact.
  const angle = (1 - op) * 0.83
  s.corolla(plane(1.4, 0, 0.45), 5.1, () => {
    s.patch(72, 24, 1, (u, t) => {
      t = 0.002 + 0.998 * t
      const a = u * tau,
        k = sin(a / 2)
      const x =
        t * (1.02 + 4.64 * cos(a) + 1.12 * (1 - k) ** 4 + 2.62 * k ** 48)
      const y = 4.92 * t * sin(a) * (0.95 + 0.26 * k)
      const ridges = cos(20 * a + 2 * t) * 0.5 + 0.5
      const fold = abs(y) * (1 - open) * 0.79
      const z =
        fold +
        0.025 * y * y +
        0.1 * ridges * sin(PI * t) +
        0.07 * t * cos(a * 2) +
        0.28 * sin(3 * a) * t * t +
        0.18 * x * t
      const across = abs(y) * (0.22 + 0.78 * open)
      const rise = fold + 0.025 * y * y + 0.28 * sin(3 * a) * t * t
      const roll = angle * Math.min(1, abs(y) / 0.64, (t - 0.002) * 25)
      return [
        plane(
          x,
          Math.sign(y) * (across * cos(roll) - rise * sin(roll)),
          z + across * sin(roll) + rise * (cos(roll) - 1),
        ),
        shade(lime, ivory, 0.53 + 0.48 * t, 0.97 + 0.034 * ridges),
      ]
    })

    const end = C('#a9bf34')
    const spike = (a, v, r) =>
      plane(
        3.42 * v - 0.58 * r * cos(a),
        0.12 * sin(PI * v) + r * sin(a),
        0.08 + 3.32 * v - 0.96 * v * v + 0.815 * r * cos(a),
      )
    s.patch(16, 36, 4, (u, t) => {
      const r = (0.4 - 0.19 * t) * sqrt(unit((1 - t) / 0.044) + 0.0001)
      return [spike(u * tau, t, r), shade(bone, end, (t - 0.69) * 3.22)]
    })
    for (let i = 0; i < 125; i++) {
      const a = golden * i,
        t = i / 133 + 0.015
      const r = 0.4 - 0.19 * t
      s.patch(4, 1, 4, (u, v) => [
        spike(
          a + 0.18 * cos(u * tau) * (1 - 0.72 * v),
          t + 0.017 * sin(u * tau) * (1 - 0.72 * v),
          r + 0.05 * v - 0.016,
        ),
        shade(bone, end, (t - 0.7) * 3.3, 0.86 + 0.15 * v),
      ])
    }
  })
}

// A gladiolus spike changes from funnel-shaped flowers to twisting buds
// along the same rachis. Opening is deliberately staggered from base to tip.
function gladiolus(s, point, op) {
  const throat = C('#99a94b'),
    white = C('#fffef0'),
    sepal = C('#8dae39')
  for (let j = 0; j < 6; j++) {
    const base = point(11.2 - 1.96 * j)
    // Each flower keeps its own place and maturity on the spike. Changing
    // the angle of the whole flower used to swing it into the next bud.
    const opening = unit(1.37 - j * 0.34 - 0.08)
    const sign = j % 2 === 0 ? -1 : 1
    const axis = V(
      sign * (0.28 + 0.29 * opening),
      1.1 - 0.65 * opening,
      0.32 + 0.66 * opening,
    ).normalize()
    const { ray } = frame(base, axis)
    const petal = petals(s.petal, base, axis, op)
    const size = 1 - 0.087 * j
    const aim = base.clone().addScaledVector(axis, 3.4 * size)
    s.corolla(aim, size * (0.8 + 2.84 * opening), () => {
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6 + 0.28 * j
        const flare = 0.11 + 0.14 * opening
        petal(10, 12, size * 1.08, size * 0.25, flare, (u, t) => {
          const x = 2 * u - 1,
            edge = arch(t, 0.52)
          const r =
            size *
            (0.12 +
              (0.89 - 0.27 * opening) * sin(PI * t) +
              opening * 3.55 * t * t +
              0.08 * t)
          const w = size * (0.22 + (0.68 + 1.59 * opening * t) * edge) * x
          const ripple = 0.22 * opening * sin(12 * x + 2 * a) * t ** 3
          const h =
            size *
            ((5.28 + (i % 2) * 0.27) * t -
              opening * t ** 5 +
              0.34 * x * x * edge +
              ripple)
          return [
            ray(a + 0.13 * t + 0.54 * t * (1 - opening), r, w, h),
            shade(
              throat,
              white,
              0.05 + 1.54 * t,
              0.94 + 0.07 * x * x + 0.044 * cos(10 * x),
            ),
          ]
        })
      }
      for (let i = 0; i < 2; i++)
        s.patch(5, 10, 5, (u, v) => {
          const a = i * PI + j,
            x = 2 * u - 1
          const r = size * (0.27 + 0.82 * sin(PI * v) + 0.64 * v * opening)
          return [
            ray(
              a,
              r,
              0.85 * x * arch(v, 0.63) * size,
              (4.8 - 2.51 * opening) * v * size,
            ),
            shade(sepal, C('#e8efb7'), v * 0.7 + 0.09 * (u > 0.4 && u < 0.6)),
          ]
        })
      if (opening > 0.42) {
        for (let i = 0; i < 3; i++) {
          const a = 1.5 + (i - 1) * 0.62
          s.patch(5, 8, 4, (u, t) => {
            const w = t > 0.78 ? 0.106 : 0.047
            return [
              ray(
                a,
                size * (0.18 + t * t * 0.67) + w * cos(tau * u),
                w * sin(tau * u),
                t * size * 3.67,
              ),
              shade(white, C('#f9dc83'), t > 0.78 ? 0.7 : 0.14),
            ]
          })
        }
      }
    })
  }
}

function hydrangea(s, tip, op) {
  const champagne = C('#ffeacb'),
    blush = C('#f6c3bc'),
    cream = C('#fff4ef')
  const root = tip.clone().add(V(0, -1.63, 0))
  const flowers = []
  for (let i = 0; i < 64; i++) {
    const h = 1 - ((i + 0.5) * 1.47) / 64
    const a = golden * i,
      w = sqrt(1 - h * h)
    const axis = V(w * cos(a), h, w * sin(a))
    const o = tip.clone().addScaledVector(axis, 4.64 + 0.33 * sin(14 * a))
    // A separate stalk for each floret keeps the inflorescence volumetric.
    s.tube(
      [
        root,
        root
          .clone()
          .lerp(o, 0.56)
          .add(V(0, -0.43, 0)),
        o,
      ],
      0.094,
      0.049,
      3,
    )
    flowers.push([o, axis])
  }
  s.corolla(tip, 6.15, () => {
    flowers.forEach(([o, dir], i) => {
      const normal = dir
        .clone()
        .add(V(0.29 * sin(5 * i), 0.27 * cos(i * 3), 0.24 * sin(i * 7)))
      const { ray } = frame(o, normal)
      const opening = unit(0.89 + 0.15 * cos(i * 42))
      const petal = petals(s.petal, o, normal, op)
      const color = shade(blush, champagne, 0.45 + 0.48 * sin(7 * i))
      for (let k = 0; k < 4; k++) {
        const a = 0.57 * i + PI * 0.5 * k
        const len = 1.76 + 0.22 * sin(i + k * 2.33)
        petal(6, 6, 0.28 * len, 0.19, 0.18 * opening, (u, t) => {
          const x = 2 * u - 1
          const w =
            x * (0.8 + 0.32 * t) * arch(t, 0.55) * (0.56 + 0.44 * opening)
          const r = len * t * (0.11 + 0.95 * opening) + 0.22 * sin(PI * t)
          const height =
            len * t * (1 - 0.76 * opening) +
            0.31 * w * w +
            0.19 * x * t +
            0.07 * sin(6 * u + i) * t
          return [
            ray(a + 0.19 * t, r, w, height),
            shade(color, cream, 0.16 + 0.67 * t, 0.96 + 0.061 * cos(9 * x)),
          ]
        })
      }
      s.patch(6, 2, 4, (u, t) => [
        ray(u * tau, 0.16 - 0.12 * t, 0, 0.23 * t),
        shade(C('#bab766'), cream, t),
      ])
    })
  })
}

// An airy secondary spray under the right side of the arrangement.
function stars(s, point, op) {
  const pink = C('#e69daa'),
    cream = C('#fff5fa')
  for (let j = 0; j < 6; j++) {
    const root = point(8 - 0.8 * j)
    const a = j * golden
    const tip = point(2.4 - 1.9 * sin(j * 3.5)).add(
      V(3.12 * cos(a), 0, 3.12 * sin(a)),
    )
    s.tube([root, root.clone().lerp(tip, 0.51), tip], 0.081, 0.051)
    const flowers = []
    for (let k = 0; k < 6; k++) {
      const normal = V(cos(a + k), 1, sin(a + k))
      const o = tip
        .clone()
        .addScaledVector(normal, k === 0 ? 0.61 : 1.51 + 0.31 * sin(j * 17 + k))
      s.tube([tip, o], 0.043, 0.024, 2)
      flowers.push([o, normal])
    }
    s.corolla(tip, 2.06, () => {
      flowers.forEach(([o, n], k) => {
        const { ray } = frame(o, n)
        const opening = unit(0.76 + 0.28 * cos(32 * j + k))
        const petal = petals(s.petal, o, n, op)
        s.patch(5, 2, 4, (u, v) => [
          ray(tau * u, 0.089 - 0.062 * v, 0, 0.17 * v),
          shade(pink, C('#ffebb3'), v),
        ])
        for (let i = 0; i < 5; i++) {
          petal(4, 5, 0.17, 0.07, opening * 0.23, (u, t) => {
            const r = 0.77 * t * (0.18 + 0.82 * opening)
            const d = t * (0.85 - 0.63 * opening) + 0.08 * sin(PI * t)
            return [
              ray(
                (i * tau) / 5 + 0.2 * k,
                r,
                0.22 * (2 * u - 1) * arch(t, 0.81),
                d,
              ),
              shade(pink, cream, 0.2 + 0.69 * t),
            ]
          })
        }
      })
    })
  }
}

export function mesh7(b, petalTrace) {
  const def = catalog7[b.type - 70]
  const s = petalTrace || surfaces()
  const h = def.height - (b.cut ?? 0)
  const op = b.bloom ?? 1
  // Keep the lower stem straight so deeper insertions stay on the same grip.
  function point(fromTop) {
    const neck = unit(1 - fromTop / 12)
    return V(
      (b.type === 72 ? 0.47 : -0.42) * neck ** 2,
      h - fromTop,
      0.61 * neck ** 2,
    )
  }
  const width = [0.24, 0.28, 0.31, 0.26, 0.15][b.type - 70]
  s.tube(
    [point(h), point(h * 0.55), point(10), point(0)],
    width,
    width * 0.72,
    12,
  )
  for (let j = 0; j < def.leaves; j++) {
    if (b.removed?.includes(j)) continue
    const a = golden * j + 1.9
    if (b.type === 72) {
      // Aim the upper blade behind the first funnel. The lower tip needs
      // another centimetre of clearance when the bottom flower opens.
      const root = point(21 - 3 * j)
      const length = j === 0 ? 10.2 : 11.4 - j
      leaf(s, root, a + [0.1, 0, -0.65][j], length, 0.94, 0.35)
    }
    if (b.type === 73) leaf(s, point(8 + j * 0.46), a, 9.4, 3.73, 0.94, true)
    if (b.type === 74) leaf(s, point(16 - 2 * j), a, 6.79, 1.43, 0.67)
  }
  switch (b.type) {
    case 70:
      gerbera(s, point(0), op)
      break
    case 71:
      anthurium(s, point(0), op)
      break
    case 72:
      gladiolus(s, point, op)
      break
    case 73:
      hydrangea(s, point(0), op)
      break
    case 74:
      stars(s, point, op)
      break
  }
  return s.finish()
}

export const design7 = {
  stems: [
    [73, 5, -85, 0, 11, -0.35, 0],
    [72, 21, -100, 15, 8, -0.46, -0.37, 0.97],
    [72, 21, 98, -30, 8, 0.56, -0.4, 0.85],
    [70, 22, -153, 12, 7, -0.42, -0.83, 0.91],
    [70, 25, -68, 21, 12, -0.54, 0.41, 1],
    [70, 22, 26, -11, 10, 0.41, 0.69, 1],
    [71, 31, 56, 4, 10, 0.94, 0.45, 1.15],
    [54, 37, -52, -15, 13.3, -0.27, 0.47, 0.55],
    [54, 16, 153, 15, 11, 0.28, -0.5, 0.53],
    [35, 11, -152, 16, 17, -0.54, -0.24],
    [35, 40, -14, 9, 18.2, -0.22, 0.81],
    [74, 32, 24, -52, 12.5, 0.4, 0.4],
    [74, 27, -100, -22, 14, -1, -0.35],
    [40, 17, 137, 46, 10, 0.88, -0.53],
    [42, 31, -89, -30, 13, -0.88, -0.03],
    [44, 32, 88, 32, 12, 0.88, 0],
    [43, 34, 56, 15, 17, 0.81, 0.3],
  ],
  bg: '#c4c2ba',
  paper: ['#d8eaeb', '#fffdf8'],
  silk: '#e6b8bf',
  pitch: 42,
  lift: 2.5,
  zoom: 1.17,
}
