// One leafless Zantedeschia cut stem. The white spathe is a single open
// sheet wrapped around the flower spike. Dimensions are centimetres.
import { Color, Vector3 } from 'three'
import { surface } from '../../src/garden.js'

export const calla = {
  type: 83,
  name: '海芋',
  code: 'B83',
  height: 46,
  radius: 4.6,
  color: '#fffae8',
  leaves: 0,
  role: 'main',
  family: '海芋',
  form: '白色卷苞',
  bloom: false,
}

const { sin, cos, PI, exp } = Math
const tau = 2 * PI
const v = (x, y, z) => new Vector3(x, y, z)
const moss = new Color('#638b40'),
  lime = new Color('#abd069'),
  throat = new Color('#f3eda4'),
  ivory = new Color('#fffcef'),
  silk = new Color('#f8f9fa'),
  ochre = new Color('#d58417'),
  gold = new Color('#ffd443'),
  pollen = new Color('#fff490')
const mix = (a, b, t) => a.clone().lerp(b, t)
function smooth(x) {
  const t = Math.max(0, Math.min(1, x))
  return t * t * (3 - 2 * t)
}

const bend = 0.54
function frame(origin) {
  return (a, r, h) =>
    v(
      origin.x + r * sin(a),
      origin.y + h * cos(bend) - r * cos(a) * sin(bend),
      origin.z + h * sin(bend) + r * cos(a) * cos(bend),
    )
}

function stalk(s, base) {
  const ring = (u, t) => {
    const a = tau * u
    const h = base.y * t
    // Keep the gripping zone straight. Match both position and slope at
    // the throat so the outline continues through the colour transition.
    const q = Math.max(0, 1 - (base.y - h) / 6)
    const angle = Math.atan(Math.tan(bend) * q * q)
    const r =
      0.402 - 0.108 * t + 0.026 * t ** 6 + 0.15 * q ** 5 + 0.006 * sin(11 * a)
    const p = v(
      -0.37 * sin(PI * t) ** 2 * t + r * sin(a),
      h - r * cos(a) * sin(angle),
      base.z * q ** 3 + r * cos(a) * cos(angle),
    )
    const c = mix(
      moss,
      lime,
      0.18 + 0.11 * sin(3 * a) + 0.05 * sin(11 * a) + 0.66 * q,
    )
    return [p, c]
  }
  s.patch(32, 52, ring, 3)
  for (const end of [0, 1]) {
    s.patch(
      32,
      1,
      (u, t) => {
        const [p, c] = ring(u, end)
        const r = end ? 1 - t : t
        return [
          p.lerp(end ? base : v(), 0.997 * (1 - r)),
          c.lerp(throat, 0.48 * (1 - r)),
        ]
      },
      3,
    )
  }
}

function spadix(s, place) {
  // Interleaved pollen-bearing florets, embossed directly on the spike.
  // Concentrate rings near the rounded tip without closing to zero area.
  s.patch(
    72,
    112,
    (u, t) => {
      const a = tau * u
      const h = 6.98 * sin(1.49 * t)
      const tip = Math.min(1, Math.max(0, (h - 6.72) / 0.237))
      const row = 4.43 * h
      const x = 12 * a + 1.18 * h
      const cell = cos(PI * row) * cos(x)
      const grain = (0.52 + 0.48 * cell) ** 2
      const width =
        0.365 + 0.078 * sin(PI * t) - 0.105 * t - 0.059 * (1 - smooth(h))
      const r =
        (width + 0.047 * grain + 0.009 * sin(5 * a + row)) *
        Math.sqrt(1 - 0.9999 * tip * tip)
      const p = place(a, r, h - 0.095)
      p.x += 0.22 * (h / 6.98) ** 2
      const c = mix(ochre, gold, 0.36 + 0.23 * t + 0.38 * grain)
        .lerp(pollen, 0.26 * grain + 0.1 * t)
        .lerp(lime, 0.61 * (1 - smooth(h / 1.8)))
      return [p, c, 0.71]
    },
    4,
  )
}

const cols = 176,
  rows = 68
function spathe(s, place) {
  s.patch(
    cols,
    rows,
    (u, t) => {
      // k counts turns about the spike, zero at the dorsal rib. The
      // advancing wing curls over the tucked wing at the mouth of the cup.
      // Concentrate columns at the narrow hooked tip and flare the lip
      // outwards before turning it down, leaving the tucked edge slim.
      const w = 1.28 * u - 0.61
      const k = w * (1 - 0.79 * exp(-((w / 0.064) ** 2)))
      const spine = exp(-((k / 0.058) ** 2))
      const tip = exp(-((k / 0.023) ** 2))
      const edge = smooth((Math.abs(k) - 0.25) / 0.55)
      const wing = exp(-(((k - 0.371) / 0.106) ** 2))
      const crest =
        2.17 * wing +
        7 +
        2 * cos(tau * 0.85 * k) +
        1.04 * spine +
        1.12 * tip -
        4 * edge -
        1.43 * smooth((k - 0.47) / 0.213) +
        0.25 * sin(11 * k + 0.6) +
        0.34 * sin(22 * k + 0.74) * smooth((0.54 - Math.abs(k)) / 0.14)
      const flare =
        smooth((k + 0.42) / 0.145) * (1 - smooth((k - 0.256) / 0.298))
      const lip = t ** 5 * (0.008 + 0.992 * flare)
      const h = crest * t - (1.38 - 0.11 * tip) * t ** 14 * flare
      const a =
        PI +
        tau * k +
        0.1 * (h - 5.4) -
        0.34 * smooth((h - 7) / 3) +
        0.135 * t ** 9 * tip +
        0.33 * wing * t ** 3
      const wave = 0.6 * sin(39 * k + t) + 0.4 * sin(24 * k + 2.3 * t)
      const rib = cos(tau * 31 * k + 0.6 * sin(63 * k) + 0.74 * t)
      const vein = (0.5 + 0.5 * rib) ** 4
      const r =
        0.412 +
        0.23 * h +
        (0.19 * h * h) / (8 + h) +
        k * (0.049 + 0.26 * (1 - exp(-h))) +
        (1.91 + 0.17 * wave + 1.03 * tip + 0.3 * (1 - t ** 14)) * lip +
        (0.022 * rib + 0.18 * wave + 0.17 * spine) *
          sin(PI * t * 0.81) *
          (0.2 + 0.8 * smooth((0.5 - Math.abs(k)) / 0.16))
      const p = place(a, r, h - 0.095)
      const c = mix(lime, throat, smooth((h - 0.14) / 2.15))
        .lerp(ivory, smooth((h - 1.18) / 2.6))
        .lerp(silk, 0.53 * smooth((h - 3.3) / 3.25))
        .lerp(lime, 0.23 * spine * (1 - t * 0.77) + 0.046 * vein * (1 - t))
        .multiplyScalar(
          0.973 + 0.019 * rib + 0.008 * cos(tau * 57 * k + 0.6 * t),
        )
      return [p, c, 0.55 - 0.32 * t + 0.058 * vein + 0.105 * spine]
    },
    1,
  )
}

// Average each duplicate pair along the circular UV seam. The two free
// edges of the spathe are deliberately left independent.
function smoothSeams({ uv, normal }, end) {
  const n = v(),
    other = v()
  let start = 0
  for (let i = 0; i < end; i++) {
    if (uv.getX(i) !== 1) continue
    n.fromBufferAttribute(normal, start)
      .add(other.fromBufferAttribute(normal, i))
      .normalize()
    normal.setXYZ(start, n.x, n.y, n.z)
    normal.copyAt(i, normal, start)
    start = i + 1
  }
}

export function meshCalla(b) {
  const s = surface(calla.type)
  const base = v(0, 33.5 - (b.cut ?? 0), 2 * Math.tan(bend))
  const place = frame(base)
  stalk(s, base)
  spadix(s, place)
  spathe(s, place)
  const m = s.mesh({ roughness: 0.62 })
  const n = (cols + 1) * (rows + 1)
  const first = m.geometry.attributes.position.count - n
  smoothSeams(m.geometry.attributes, first)
  Object.assign(m.geometry.userData, {
    focusHeads: [place(0, 0, 5.21)],
    focusRadii: [calla.radius],
    petalRanges: [[first, n]],
  })
  return m
}
