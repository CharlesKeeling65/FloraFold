// Optional brake for a deliberate, slow arrangement. The accepted pose is
// independent of the unbounded finger target. Never advance a large event
// directly through a contact and then merely test its end point.
export function dragLimit(origin, load) {
  const accepted = origin.clone()
  const previous = origin.clone()
  const slip = origin.clone().setScalar(0)
  const probe = origin.clone()
  let level = 0
  return function advance(target) {
    const step = target.clone().sub(previous)
    const back =
      target.distanceTo(origin) / Math.max(1e-9, previous.distanceTo(origin))
    previous.copy(target)
    // On reversal, move out immediately even if the finger has travelled
    // far beyond the stop. Blend the discarded travel out on clear ground.
    if (back < 1) {
      // A full rewind to the original grip must also remove all slip.
      slip.multiplyScalar(back)
    } else if (step.dot(slip) >= 0 || level < 0.45) {
      const amount = Math.min(slip.length(), 0.45 * step.length())
      slip.setLength(slip.length() - amount)
    }
    const wanted = target.clone().sub(slip)
    const direction = wanted.clone().sub(accepted)
    const length = direction.length()
    if (length < 1e-7) return { point: accepted, limited: level > 0.65 }
    direction.divideScalar(length)
    let distance = length
    let stopped = false
    // A bounded set of discrete probes, not continuous mesh collision.
    // On a coalesced long event, still cover the whole requested path.
    // Running out of samples in clear air must not act like a hard stop.
    const spacing = Math.max(0.32, length / 36)
    for (let i = 0; i < 36 && distance > 1e-7; i++) {
      let ds = Math.min(spacing, distance)
      probe.copy(accepted).addScaledVector(direction, ds)
      let next = load(probe)
      if (next > level && next > 0.6) {
        ds *= Math.max(0.08, 1 - (next - 0.6) * 1.8)
        probe.copy(accepted).addScaledVector(direction, ds)
        next = load(probe)
        stopped = true
      }
      if (next >= 1 && next >= level) break
      accepted.copy(probe)
      level = next
      distance -= ds
      if (stopped) break
    }
    slip.subVectors(target, accepted)
    return { point: accepted, limited: stopped || distance > 1e-7 }
  }
}
