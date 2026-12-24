// Local, quasi-static experiment in millimetres. A single bending mode acts
// on a fixed-root strip. This is neither a botanical calibration nor CCD.
export const samples = {
  petal: { label: '玫瑰花瓣', limit: 16, stop: 86 },
  leaf: { label: '尤加利叶', limit: 8, stop: 71 },
}
export const ball = { x: 8, radius: 10, gap: 8 }
const n = 144,
  m = 96,
  pad = 0.05,
  length = 69,
  free = 23
export const columns = m + 1
const clamp = (v) => Math.min(1, Math.max(0, v))
const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
const { sin, cos, PI, abs, exp } = Math

// Finger travel in mm on the fixed vertical axis. Both specimens use the
// same travel scale. The first 8 mm move the bead freely. Beyond contact,
// unconsumed travel at a limit is discarded, so reversals work immediately.
export function dragInput(kind, input, delta) {
  const stop = samples[kind].stop
  const scale = (samples.petal.stop - free) / 12
  const current = Math.min(stop, input)
  const travel =
    current < free
      ? (ball.gap * current) / free
      : ball.gap + (current - free) / scale
  const next = travel + delta
  return next < ball.gap
    ? free * clamp(next / ball.gap)
    : Math.min(stop, free + (next - ball.gap) * scale)
}

// Constant slope until 70% of permitted bend. From there the derivative
// decreases linearly to zero. The position and first derivative match at
// both ends of the soft stop.
export function response(kind, input) {
  const spec = samples[kind]
  const bend = 0.7,
    start = bend / (2 - bend)
  const f = clamp((input - free) / (spec.stop - free))
  const t = clamp((f - start) / (1 - start))
  const ratio = f < start ? f * (2 - bend) : 1 - (1 - bend) * (1 - t) ** 2
  return {
    gap: ball.gap * clamp(1 - input / free),
    angle: spec.limit * ratio,
    state:
      input < free
        ? '分离'
        : input >= spec.stop
          ? '已限位'
          : f >= start
            ? '接近限位'
            : '弹性接触',
  }
}

export function strip(kind) {
  const rose = kind === 'petal'
  const count = (n + 1) * columns
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const indices = new Uint16Array(n * m * 6)
  const axes = [],
    offsets = new Float32Array(count)
  let q = 0
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const t = (i - 0.5) / n
    axes.push({
      rest: rose
        ? 0.14 + 0.22 * sin(6.3 * t - 3.2)
        : 0.09 + 0.17 * sin(5.4 * t),
      weight: smooth(t / (rose ? 0.46 : 0.68)),
    })
    const width = rose
      ? 1.3 * (1 - u) + 0.25 + 18 * sin(PI * u) ** 0.44 * u ** 0.58 * 1.37
      : 0.17 + 11.6 * sin(PI * u) ** 0.77 * (1.18 - 0.35 * u)
    for (let j = 0; j <= m; j++) {
      const k = i * columns + j
      const v = (2 * j) / m - 1,
        edge = abs(v)
      const z = v * width
      positions[k * 3 + 2] = z
      let r, g, b
      if (rose) {
        offsets[k] =
          u *
          (4 * v * v +
            1.6 * sin(5 * u + v) * v +
            (1.2 * sin(13 * u + 7 * v) + 0.48 * sin(30 * u + 5 * v)) *
              edge ** 3 +
            0.18 * sin(16 * v + 3 * u) +
            0.07 * sin(37 * v - 2 * u))
        const blush = 0.24 + 0.64 * u + 0.21 * edge ** 3
        const thread = 0.026 * sin(67 * v + 3 * u) + 0.012 * sin(137 * v - u)
        r = 0.97 + thread
        g = 0.84 - 0.63 * blush + thread
        b = 0.57 - 0.24 * blush + thread + u * 0.12
      } else {
        const rib = exp(-((z / 0.43) ** 2))
        const vein =
          exp(-24 * sin(PI * (8 * u - 1.4 * edge + 0.3 * edge * edge)) ** 2) *
          (1 - edge)
        offsets[k] =
          width *
            (0.15 * edge + 0.13 * v * sin(6 * u) + 0.05 * v * v * sin(18 * u)) +
          0.22 * rib +
          0.08 * vein
        const shade =
          0.035 * sin(3 * u + 1.1 * v) +
          0.2 * rib +
          0.067 * vein +
          0.065 * edge ** 5
        r = 0.055 + shade
        g = 0.218 + shade * 1.2
        b = 0.141 + shade * 0.66
      }
      colors.set([r, g, b], k * 3)
      if (i < n && j < m) {
        indices.set(
          [k, k + 1, k + columns, k + 1, k + 1 + columns, k + columns],
          q,
        )
        q += 6
      }
    }
  }

  // Integrate tangent rotations instead of scaling the specimen. All strips
  // keep their anchored first row, and the reference axis keeps its arc length.
  function update(input) {
    const state = response(kind, input)
    let x = -36,
      y = -6,
      top = -Infinity
    for (let i = 0; i <= n; i++) {
      const { rest, weight } = axes[i]
      const angle = rest - (weight * state.angle * PI) / 180
      if (i) {
        x += (length / n) * cos(angle)
        y += (length / n) * sin(angle)
      }
      const rr = ball.radius ** 2 - (x - ball.x) ** 2
      for (let k = i * columns; k < (i + 1) * columns; k++) {
        positions[3 * k] = x
        positions[3 * k + 1] = y + offsets[k]
        const h2 = rr - positions[3 * k + 2] ** 2
        if (h2 >= 0) top = Math.max(top, y + offsets[k] + Math.sqrt(h2))
      }
    }
    // Upper support envelope of the sampled patch under an axial sphere.
    // A small clearance cushions interpolation between vertices. Checked
    // independently on every triangle at selected states during the build.
    const tip = (n * columns + m / 2) * 3
    return { ...state, top: top + pad + state.gap, tip: positions[tip + 1] }
  }
  const rest = update(0)
  return { positions, colors, indices, update, rest }
}
