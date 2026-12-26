// Each petal keeps its own attachment, axis, natural length and twist.
// Bend successive short sections of the midrib in the flower's local frame.
// A linear blend of open and closed positions would shorten almost horizontal
// petals halfway through a fold (particularly the hanging falls of the iris).
export function petals(patch, origin, normal, openness) {
  const axis = normal.clone().normalize()
  return (cols, rows, bulge, lip, flare, sample) => {
    if (openness === 1 && !patch.trace) return patch(cols, rows, sample)
    const sections = []
    let length = 0
    for (let i = 0; i <= rows; i++) {
      const [p] = sample(0.5, i / rows)
      const radial = p.clone().sub(origin)
      const h = radial.dot(axis)
      radial.addScaledVector(axis, -h)
      const r = radial.length()
      radial.normalize()
      const prev = sections[i - 1]
      const step = i ? Math.hypot(r - prev.r, h - prev.h) : 0
      length += step
      sections.push({ p, radial, r, h, step, length })
    }
    const root = sections[0].r
    let close
    function pose(value) {
      close = Math.max(0, 1 - value)
      const open = Math.max(0, (value - 1) / 0.3)
      let radius = root,
        height = sections[0].h,
        bud = root
      for (let i = 1; i <= rows; i++) {
        const s = sections[i],
          prev = sections[i - 1]
        const t = s.length / length
        // The mature outer whorl rolls back further than the inner whorl.
        // The bud's profile is measured along the petal, not up the stem.
        const target = root + (lip - root) * t + bulge * Math.sin(Math.PI * t)
        const slope = (target - bud) / s.step
        const folded = Math.asin(Math.max(-0.96, Math.min(0.96, slope)))
        bud = target
        const rest = Math.atan2(s.r - prev.r, s.h - prev.h)
        const delta = close * (folded - rest) + open * flare * (0.35 + t)
        radius += s.step * Math.sin(rest + delta)
        height += s.step * Math.cos(rest + delta)
        s.radius = radius
        s.height = height
        s.cos = Math.cos(delta)
        s.sin = Math.sin(delta)
        s.across ??= s.radial.clone().cross(axis)
      }
    }
    function move(point, t) {
      if (!t) return
      const s = sections[Math.round(rows * t)]
      point.sub(s.p)
      const x = point.dot(s.radial),
        y = point.dot(axis),
        w = point.dot(s.across)
      // Wrap the margins into a cup instead of squeezing a blade narrower.
      const roll = close * Math.min(1.1, Math.abs(w) / Math.max(0.05, s.radius))
      const excess = Math.max(0, Math.abs(w) - 1.4 * s.radius)
      const span = w - close * Math.sign(w) * excess
      const edge = roll ? Math.abs(span) * (1 - Math.cos(roll)) / roll : 0
      const ridge = (x * s.cos + y * s.sin) * (1 - 0.8 * close * t)
      const fold = (y * s.cos - x * s.sin) * (1 - close * t * 0.53)
      point
        .copy(origin)
        .addScaledVector(s.radial, s.radius + ridge - edge)
        .addScaledVector(axis, s.height + fold)
        .addScaledVector(s.across, roll ? span * Math.sin(roll) / roll : span)
    }
    // A live stream can keep the sampled blade and midrib for repeated
    // poses. Both paths evaluate the same physical fold and rolled margins.
    if (patch.trace) return patch.trace(cols, rows, sample, pose, move)
    pose(openness)
    patch(cols, rows, (u, t) => {
      const result = sample(u, t)
      move(result[0], t)
      return result
    })
  }
}
