// Coordinates in centimetres. Each cutting is a single indexed draw with
// separately labelled bark, leaves, reproductive organs, petals and bracts.
import {
  Vector3,
  Color,
  CatmullRomCurve3,
  Quaternion,
  surface,
} from './plant-api.js'
export const { PI, cos, sin, abs, sqrt, pow, exp, min, max, atan2 } = Math
export const TAU = 2 * PI,
  gold = 2.39996323
export const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
export const Y = V(0, 1, 0),
  Z = V(0, 0, 1),
  X = V(1, 0, 0)
export const polar = (a, r = 1, h = 0) => V(r * cos(a), h, r * sin(a))
export const mix = (a, b, t) => a + (b - a) * t
export const clamp = (x) => min(1, max(0, x))
export const bell = (t) => max(0, sin(PI * t))
export const noise = (i) => {
  const a = sin(i * 117.31 + 32.124) * 37332.274
  return a - Math.floor(a)
}
export const blend = (a, b, t) => a.clone().lerp(b, clamp(t))
const colors = new Map()
export function C(hex) {
  if (typeof hex !== 'string') return hex
  if (!colors.has(hex)) colors.set(hex, new Color(hex))
  return colors.get(hex)
}
export function gradient(a, b, t, light = 1) {
  const col = blend(C(a), C(b), t).multiplyScalar(light)
  col.r = clamp(col.r)
  col.g = clamp(col.g)
  col.b = clamp(col.b)
  return col
}
// A local frame whose +Y follows the actual stalk, even for pendants.
export function frame(o, axis = Y, roll = 0) {
  const q = new Quaternion().setFromUnitVectors(Y, axis.clone().normalize())
  const x = polar(roll).applyQuaternion(q),
    y = Y.clone().applyQuaternion(q),
    z = polar(roll + PI / 2).applyQuaternion(q)
  const at = (r = 0, h = 0, w = 0) =>
    o.clone().addScaledVector(x, r).addScaledVector(y, h).addScaledVector(z, w)
  const point = (a, r, h = 0, w = 0) =>
    at(r * cos(a) - w * sin(a), h, r * sin(a) + w * cos(a))
  return {
    o,
    x,
    y,
    z,
    at,
    point,
    ray: (a, r = 1, h = 0) => point(a, r, h).sub(o),
  }
}
export const curve = (...p) => new CatmullRomCurve3(p)
export function stem(
  b,
  height,
  width = 0.17,
  base = '#614e37',
  tip = '#846447',
  top = 0.68,
) {
  const s = surface(b.type),
    cut = b.cut || 0
  const focusHeads = [],
    focusRadii = []
  const edges = [],
    domes = []
  let size = 0
  const y = (h) => V(0, h - cut, 0)
  // Keep the first thirteen six-sided rings of the contact proxy intact.
  const start = curve(
    V(),
    V(0, (height - cut) * 0.36, 0),
    V(0, (height - cut) * 0.73, 0),
    y(height),
  )
  s.tube(start, [width, width * top], (u, t) =>
    gradient(
      base,
      tip,
      0.18 + 0.56 * t + 0.13 * sin(19 * u),
      0.9 + 0.1 * sin(31 * u + 1),
    ),
  )
  size = 13 * 7
  const patch = (n, m, draw, kind = 1, join = false) => {
    if (join === 'dome') domes.push({ offset: size, n, m })
    if (join) for (let i = 0; i <= m; i++) edges.push(size + i * (n + 1), n)
    s.patch(n, m, draw, kind)
    size += (n + 1) * (m + 1)
  }
  function finish(roughness = 0.81) {
    const obj = s.mesh({ roughness })
    const g = obj.geometry,
      { normal, organ } = g.attributes
    const v = V(),
      w = V()
    for (let i = 0; i < edges.length; i += 2) {
      const a = edges[i],
        d = a + edges[i + 1]
      v.fromBufferAttribute(normal, a).add(w.fromBufferAttribute(normal, d))
      if (v.lengthSq() < 1e-6) continue
      v.normalize()
      normal.setXYZ(a, v.x, v.y, v.z)
      normal.copyAt(d, normal, a)
    }
    // A polar UV grid pinches fibres to a visible star. Map a soft dome
    // to a disc with continuous UVs and one shared normal at the tip.
    for (const { offset, n, m } of domes) {
      const { uv } = g.attributes
      const start = offset + m * (n + 1)
      v.set(0, 0, 0)
      for (let j = 0; j < n; j++)
        v.add(w.fromBufferAttribute(normal, start + j))
      v.normalize()
      for (let i = 0; i <= m; i++)
        for (let j = 0; j <= n; j++) {
          const id = offset + i * (n + 1) + j,
            a = (TAU * j) / n,
            r = 0.5 * (1 - i / m)
          uv.setXY(id, 0.5 + r * cos(a), 0.5 + r * sin(a))
          if (i === m) normal.setXYZ(id, v.x, v.y, v.z)
        }
    }
    const petalRanges = []
    for (let i = 0; i < organ.count; ) {
      if (organ.getX(i) !== 1) {
        i++
        continue
      }
      const start = i
      while (i < organ.count && organ.getX(i) === 1) i++
      petalRanges.push([start, i - start])
    }
    Object.assign(g.userData, { focusHeads, focusRadii, petalRanges })
    return obj
  }
  return {
    b,
    cut,
    y,
    patch,
    finish,
    visible: (id) => !b.removed?.includes(id),
    focus: (point, r) => {
      focusHeads.push(point.clone())
      focusRadii.push(r)
    },
  }
}
// Smooth parallel-transport rings handle curved twigs without rotating
// their bark through a discontinuity at steep or near-horizontal tangents.
export function wood(
  s,
  path,
  r0,
  r1,
  bark = '#63513d',
  tip = '#a48458',
  n = 7,
  m = 12,
  kind = 3,
  phase = 0,
) {
  if (Array.isArray(path)) path = curve(...path)
  const rings = path.computeFrenetFrames(m, false),
    centres = path.getPoints(m)
  s.patch(
    n,
    m,
    (u, t) => {
      const a = TAU * u,
        j = Math.round(t * m)
      const r =
        mix(r0, r1, t) *
        (1 + 0.047 * cos(3 * a + phase + t * 4) + 0.035 * sin(t * 29 + phase))
      const p = centres[j]
        .clone()
        .addScaledVector(rings.normals[j], -r * cos(a))
        .addScaledVector(rings.binormals[j], r * sin(a))
      return [
        p,
        gradient(
          bark,
          tip,
          0.12 + 0.75 * t + 0.13 * cos(a * 3 + phase),
          0.9 + 0.1 * sin(a * 2 + t * 7 + phase),
        ),
        0.96,
      ]
    },
    kind,
    true,
  )
  return path
}
export function stalk(
  s,
  root,
  end,
  r = 0.057,
  r2 = 0.031,
  c = '#677440',
  c2 = '#a3a457',
  bend = V(0, -0.15, 0),
  n = 5,
  m = 4,
) {
  return wood(
    s,
    [root, root.clone().lerp(end, 0.52).add(bend), end],
    r,
    r2,
    c,
    c2,
    n,
    m,
  )
}
// Round forms share a small ring at either pole to keep normal generation
// stable. Grow the surface in a local frame with its base facing down.
export function oval(
  s,
  o,
  axis,
  r,
  h,
  base,
  tip,
  kind = 4,
  n = 12,
  m = 8,
  aspect = 1,
  phase = 0,
  warp,
) {
  const f = frame(o, axis, phase)
  s.patch(
    n,
    m,
    (u, t) => {
      const a = -TAU * u,
        l = (0.002 + 0.996 * t) * PI,
        w = sin(l),
        k = -cos(l)
      const scale = warp ? warp(a, t, w, k) : 1
      const p = f.at(
        r * w * cos(a) * scale,
        h * k * scale,
        r * w * sin(a) * aspect * scale,
      )
      return [
        p,
        gradient(
          base,
          tip,
          0.12 + 0.87 * t,
          0.975 + 0.025 * sin(a * 5 + t * 7) * w,
        ),
        0.89,
      ]
    },
    kind,
    true,
  )
  return f
}
// A three-vertex cross section and an actual crease, rather than a texture
// on a pair of intersecting planes. Used for fine needles and filaments.
export function sliver(
  s,
  p,
  end,
  side,
  width,
  base,
  tip,
  bend = V(),
  kind = 2,
  steps = 3,
  fine = 0.045,
  columns = 2,
) {
  const a = C(base),
    b = C(tip)
  const d = end.clone().sub(p)
  const normal = side.clone().cross(d).normalize()
  s.patch(
    columns,
    steps,
    (u, v) => {
      const x = u * 2 - 1,
        weight = (1 - v ** 2.6) * (1 - fine) + fine
      const pt = p
        .clone()
        .addScaledVector(d, v)
        .addScaledVector(bend, 4 * v * (1 - v))
        .addScaledVector(side, width * x * weight)
        .addScaledVector(normal, width * weight * 0.41 * (1 - abs(x)))
      return [
        pt,
        blend(a, b, 0.07 + 0.8 * v + 0.095 * (1 - abs(x))),
        0.78 - 0.27 * v,
      ]
    },
    kind,
  )
}
// Project the blade along a curved midrib. Its roll, tooth spacing and
// secondary veins vary along the same surface as the petiole.
export function blade(s, base, axis, length, width, a, b, options = {}) {
  const {
    roll = 0,
    curve: bow = 0.18,
    fall = 0.17,
    twist = 0.33,
    sway = 0,
    fold = 0.19,
    shape = 0.81,
    skew = 0,
    teeth = 0,
    edge = 0.02,
    veins = 6,
    power = 0.06,
    kind = 2,
    n = 10,
    m = 19,
    texture,
    outline,
  } = options
  const f = frame(base, axis, roll)
  s.patch(
    n,
    m,
    (u, t) => {
      const x = u * 2 - 1,
        y = abs(x),
        w = bell(t)
      const path = TAU * (veins * t - 0.38 * y + 0.05 * x)
      const rib = (0.5 + 0.5 * cos(path)) ** 6
      const tooth = teeth
        ? edge * (0.5 - 0.5 * cos(TAU * teeth * t)) * y ** 3
        : 0
      const breadth =
        width *
        (0.004 +
          (outline ? outline(t) : w ** shape * (1 + skew * (2 * t - 1)))) *
        (1 - tooth)
      const across = x * breadth
      const relief =
        breadth *
        (fold * y ** 1.65 +
          0.035 * cos(path * 0.67) * y ** 3 +
          0.022 * rib * y -
          0.028 * (1 - y) ** 14)
      const spin = twist * t
      const p = f.at(
        length * sway * w + across * cos(spin) - relief * sin(spin),
        length * t,
        length * (bow * w - fall * t * t) +
          across * sin(spin) +
          relief * cos(spin),
      )
      const shade = texture
        ? texture(x, t, y, rib)
        : gradient(
            a,
            b,
            0.13 + 0.47 * t + 0.24 * y + 0.13 * rib,
            0.94 + power * rib + 0.1 * (1 - y) ** 12,
          )
      return [p, shade, 0.78 - 0.24 * y - 0.11 * t]
    },
    kind,
  )
  return f.at(0, length, -length * fall)
}
export function leaf(s, node, axis, length, width, base, tip, options = {}) {
  const { handle = 0.52, petiole = 0.046, woodColor = base, ...opt } = options
  const d = axis.clone().normalize(),
    foot = node.clone().addScaledVector(d, handle)
  if (handle > 0)
    stalk(
      s,
      node,
      foot,
      petiole,
      petiole * 0.62,
      woodColor,
      base,
      V(0, -0.06, 0),
      5,
      3,
    )
  return blade(s, foot, d, length, width, base, tip, opt)
}
