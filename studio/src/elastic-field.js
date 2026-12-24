// Kept self-contained for the light worker. Interpolate one continuous
// scalar field over split seams. Return its derivative for authored normals.
export function compression(grid, x, y, z, out) {
  const { cx, cy, cz, step, n, values } = grid
  const half = (n - 1) * 0.5
  const X = (x - cx) / step + half,
    Y = (y - cy) / step + half,
    Z = (z - cz) / step + half
  const a = Math.floor(X),
    b = Math.floor(Y),
    c = Math.floor(Z)
  if (a < 0 || b < 0 || c < 0 || a >= n - 1 || b >= n - 1 || c >= n - 1)
    return 0
  const i = a + n * (b + n * c),
    j = i + n * n
  const u = X - a,
    v = Y - b,
    w = Z - c
  const dx0 = values[i + 1] - values[i],
    dx1 = values[i + n + 1] - values[i + n]
  const dx2 = values[j + 1] - values[j],
    dx3 = values[j + n + 1] - values[j + n]
  const l0 = values[i] + u * dx0,
    l1 = values[i + n] + u * dx1
  const h0 = values[j] + u * dx2,
    h1 = values[j + n] + u * dx3
  const lo = l0 + v * (l1 - l0),
    hi = h0 + v * (h1 - h0)
  const k = lo + w * (hi - lo)
  if (k > 0 && out) {
    const x0 = dx0 + v * (dx1 - dx0),
      x1 = dx2 + v * (dx3 - dx2)
    const gx = (x0 + w * (x1 - x0)) / step,
      gy = ((1 - w) * (l1 - l0) + w * (h1 - h0)) / step,
      gz = (hi - lo) / step
    const d = Math.max(
      0.32,
      1 - k - (x - cx) * gx - (y - cy) * gy - (z - cz) * gz,
    )
    out[0] = gx / d
    out[1] = gy / d
    out[2] = gz / d
  }
  return k
}
