import { CatmullRomCurve3, Color, Quaternion, Vector3 } from 'three'

const { PI, sin, cos } = Math
const up = new Vector3(0, 1, 0)
const radial = (a) => new Vector3(cos(a), 0, sin(a))
const colour = (hex) => new Color(hex)

// U crosses each blade from margin to margin, V follows the midrib. Rotate
// each transverse section about the local growth axis, so the same leaf can
// show both its upper surface and the paler underside as the camera turns.
function blade(s, origin, angle, length, width, lift, roll, phase, round) {
  const dir = radial(angle)
  const across = radial(angle + PI / 2)
  const normal = up.clone().addScaledVector(dir, -lift).normalize()
  const deep = colour(round ? '#50776c' : '#304d2c')
  const light = colour(round ? '#a0bcae' : '#749049')
  const rib = colour(round ? '#c6ceac' : '#9aa85b')
  const arch = 0.12 + 0.045 * sin(phase)
  const twist = 0.46 * cos(phase * 1.3)
  const tint = 0.14 * sin(phase * 0.8)
  s.patch(
    10,
    round ? 18 : 26,
    (u, v) => {
      const x = 2 * u - 1
      const d = Math.abs(x)
      const mid = Math.exp(-x * x * 82)
      const t = sin(PI * v)
      const edge = round
        ? Math.sqrt(4 * v * (1 - v)) * (1.1 - 0.2 * v)
        : t ** 0.78 * (1.17 - 0.34 * v)
      // The two margins have slightly staggered teeth on a rose leaflet.
      const tooth = round ? 0 : 0.039 * cos(PI * (v * 26 + x * 0.21)) * d ** 6
      const w =
        width * (0.009 + edge * (1 + tooth + 0.05 * x * sin(phase + 5 * v)))
      const wave = sin(2 * PI * (5 * v - 0.7 * d + 0.04 * x))
      const vein = (0.5 + 0.5 * wave) ** 4 * (1 - d)
      const fold = 0.17 * x * x - 0.038 * mid + 0.025 * vein
      const curl =
        0.06 * x * sin(phase + 6 * v) + 0.056 * d ** 3 * sin(11 * v + phase)
      const bend = w * (fold + curl)
      const turn = roll + twist * v
      const p = origin
        .clone()
        .addScaledVector(dir, length * v)
        .addScaledVector(up, length * (lift * v + arch * t))
        .addScaledVector(
          across,
          x * w * cos(turn) - bend * sin(turn) + 0.1 * width * v * sin(phase),
        )
        .addScaledVector(normal, x * w * sin(turn) + bend * cos(turn))
      const pigment = deep
        .clone()
        .lerp(light, 0.26 + tint + 0.23 * v + 0.08 * d + 0.075 * vein)
        .lerp(rib, mid * (0.32 - 0.21 * v))
      return [p, pigment, 0.42 + 0.18 * (1 - v) + 0.25 * mid + 0.07 * vein]
    },
    2,
  )
}

// A single trim control removes the entire compound leaf, including its
// stalk and both lateral leaflets. The next one grows at the golden angle.
function roseLeaf(s, origin, j, seed) {
  const a = seed + j * 2.39996
  const dir = radial(a)
  const length = 3.7 - 0.24 * j + 0.28 * sin(seed + j)
  const fork = origin.clone().addScaledVector(dir, 0.48 * length)
  fork.y += 1.25
  const end = origin.clone().addScaledVector(dir, length)
  end.y += 1.95 + 0.32 * j
  s.tube(new CatmullRomCurve3([origin, fork, end]), [0.081, 0.037], '#67703e')
  for (const side of [-1, 1]) {
    const phase = seed + j * 3.6 + side
    blade(
      s,
      fork,
      a + side * 1.14,
      3.18 + 0.27 * sin(phase),
      1.14,
      0.17 + 0.12 * cos(phase),
      -0.34 * side,
      phase,
      false,
    )
  }
  blade(
    s,
    end,
    a + 0.09 * sin(seed),
    4.42 - 0.26 * j,
    1.47,
    0.14 + 0.12 * j,
    0.22 * sin(a),
    a + 1.6,
    false,
  )
}

// Juvenile silver-dollar foliage forms opposite pairs. Successive nodes
// turn a quarter revolution; the younger pairs are smaller and more upright.
function eucalyptusLeaf(s, origin, j, seed) {
  const node = j >> 1
  const phase = seed + 1.73 * j
  const a = seed + (node * PI) / 2 + (j % 2) * PI + 0.15 * sin(phase)
  const end = origin.clone().addScaledVector(radial(a), 0.38)
  end.y += 0.18
  s.tube(new CatmullRomCurve3([origin, end]), [0.078, 0.045], '#8d8860')
  const length = 5.18 - node * 0.46 + 0.27 * sin(phase)
  blade(
    s,
    end,
    a,
    length,
    length * (0.48 + 0.03 * sin(a)),
    0.12 + 0.12 * node + 0.17 * cos(phase),
    0.46 * sin(phase + 1),
    phase,
    true,
  )
}

// Each tulip leaf wraps the lower stem, then opens into a long, channelled
// blade. The groove and narrow parallel ridges follow the rolled section.
function tulipLeaf(s, origin, j, seed, section) {
  const a = seed + j * 2.86
  const length = 27.2 - j * 3.95 + sin(a)
  const reach = 8.3 - 1.42 * j + 0.67 * cos(a)
  const deep = colour('#396446'),
    light = colour('#88af85')
  const rib = colour('#a3bc78')
  s.patch(
    16,
    26,
    (u, v) => {
      const x = 2 * u - 1
      const d = Math.abs(x)
      const mid = Math.exp(-x * x * 65)
      const angle = a + 0.42 * v * cos(a + 1.3)
      const roll = 0.68 * sin(a) * v + 0.27 * sin(9 * v + a) * v * v
      const arch = sin(v * PI)
      const w = 0.025 + (1.94 - 0.21 * j) * arch ** 0.67 * (1.28 - 0.61 * v)
      const ridge = 0.5 + 0.5 * cos(6 * PI * x)
      const curl =
        w * (0.39 * x * x + 0.055 * d * sin(15 * v + a) + 0.03 * ridge)
      const h = origin.y + length * (v + 0.13 * arch - 0.13 * v ** 3)
      const p = section(h)
      const clasp = 1.8 * x * (1 - v) ** 9
      const sheath = 0.245 * (1 - v)
      p.addScaledVector(radial(angle + clasp), sheath)
        .addScaledVector(
          radial(angle),
          reach * v ** 2.12 + w * x * sin(roll) - curl * cos(roll),
        )
        .addScaledVector(
          radial(angle + PI / 2),
          w * x * cos(roll) + curl * sin(roll),
        )
      p.y += w * (0.14 * x * sin(angle) + 0.19 * d * d * v)
      const pigment = deep
        .clone()
        .lerp(light, 0.22 + 0.41 * v + 0.13 * d + 0.07 * ridge)
        .lerp(rib, mid * (0.19 - 0.1 * v))
      return [p, pigment, 0.44 + 0.26 * (1 - v) + 0.16 * mid + 0.05 * ridge]
    },
    2,
  )
}

export function foliage(s, b, line, section, H, thumb) {
  const rose = b.type === 0,
    tulip = b.type === 2
  const base = colour(rose ? '#665739' : tulip ? '#639052' : '#795945')
  const tip = colour(rose ? '#66813c' : tulip ? '#a9c166' : '#899771')
  const radii = rose ? [0.216, 0.142] : tulip ? [0.296, 0.283] : [0.165, 0.065]
  s.tube(line, radii, (u, v) =>
    base
      .clone()
      .lerp(tip, v)
      .multiplyScalar(0.96 + 0.055 * cos(PI * 4 * u + 1.3 * v)),
  )
  if (thumb && (rose || tulip)) return
  const seed = 0.47 + 2.39996 * b.id
  for (let j = 0; j < (rose || tulip ? 3 : 12); j++) {
    if (b.removed.includes(j)) continue
    const level = rose
      ? 0.34 + 0.155 * j
      : tulip
        ? 0.24 + 0.143 * j
        : 0.37 + 0.12 * (j >> 1)
    const origin = section((H + b.cut) * level - b.cut)
    if (rose) roseLeaf(s, origin, j, seed)
    else if (tulip) tulipLeaf(s, origin, j, seed, section)
    else eucalyptusLeaf(s, origin, j, seed)
  }
}

export function receptacle(s, type, section, H, axis, seed) {
  const rose = type === 0
  const q = new Quaternion().setFromUnitVectors(up, axis.clone().normalize())
  const base = colour(rose ? '#52622c' : '#87a54e')
  const tip = colour(rose ? '#8b9551' : '#c7bc64')
  const head = section(H)
  s.patch(
    16,
    7,
    (u, v) => {
      const r = rose ? 0.135 + 0.51 * sin(2.12 * v) : 0.286 + 0.145 * v * v
      const center = section(H - (1 - v) * (rose ? 1.11 : 0.54))
      const offset = radial(-2 * PI * u).multiplyScalar(r)
      offset.y = 0.16 * v
      return [
        center.add(offset.applyQuaternion(q)),
        base.clone().lerp(tip, v),
        0.9,
      ]
    },
    5,
  )
  if (!rose) return
  for (let j = 0; j < 5; j++) {
    const angle = (2 * PI * j) / 5 + seed
    const dir = radial(angle),
      side = radial(angle + PI / 2)
    s.patch(
      6,
      11,
      (u, v) => {
        const x = u * 2 - 1
        const w = 0.013 + 0.42 * sin(PI * v) ** 0.83
        const p = dir
          .clone()
          .multiplyScalar(0.21 + 2.34 * v)
          .addScaledVector(side, w * x)
        p.y =
          -0.53 -
          0.52 * sin(v * PI * 0.94) -
          (0.72 + 0.22 * cos(angle)) * v ** 4 -
          0.15 * w * x * x
        return [
          p.applyQuaternion(q).add(head),
          base.clone().lerp(tip, v),
          0.65 - 0.29 * v,
        ]
      },
      5,
    )
  }
}
