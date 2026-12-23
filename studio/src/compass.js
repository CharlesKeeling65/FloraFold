import { Quaternion, Vector3 } from 'three'
import { cut, layout } from './arrangements.js'
import { tenths } from './state.js'

const rad = Math.PI / 180
const limit = 65
const radius = 74
const up = new Vector3(0, 1, 0)
const wrap = (deg) => ((((deg + 180) % 360) + 360) % 360) - 180

// The overhead view stays aligned with the editor's horizontal axis, including
// the original roll and orientation of a preset camera. Positive y is nearer.
export function heading(p) {
  const rot = layout(p.scene)?.rot
  return p.camera.yaw + (rot ? Math.atan2(-rot[2][0], rot[0][0]) / rad : 0)
}

export function dialPoint({ tilt, az }, yaw) {
  const angle = (az - yaw) * rad
  const r = Math.min(tilt, limit) / limit
  return { x: r * Math.sin(angle), y: r * Math.cos(angle) }
}

export function dialPose(x, y, yaw, previousAz) {
  const tilt = tenths(Math.min(limit, Math.hypot(x, y) * limit))
  // Settle at the original axis without spinning the stem when crossing zero.
  if (tilt < 2) return { tilt: 0, az: previousAz }
  return { tilt, az: tenths(wrap(Math.atan2(x, y) / rad + yaw)) }
}

// In a saved florist arrangement, each authored stem starts at its own
// inclination. Spin precedes swing in garden.pose(). Free stems start upright.
function axis(b, scene) {
  const source = scene && cut(b.type)
  if (!source) return up
  const v = new Vector3()
  for (const pos of source.heads)
    v.add(new Vector3(...pos).sub(new Vector3(...source.base)))
  return v.normalize().applyAxisAngle(up, b.spin * rad)
}

export function referencePose(selected, other, scene) {
  const origin = axis(selected, scene)
  const start = axis(other, scene)
  if (origin === up && start === up) return other
  const k = other.tilt * rad,
    a = other.az * rad
  const direction = new Vector3(
    Math.sin(k) * Math.sin(a),
    Math.cos(k),
    Math.sin(k) * Math.cos(a),
  )
  const end = start
    .clone()
    .applyQuaternion(new Quaternion().setFromUnitVectors(up, direction))
  // Express neighbours in the selected branch's frame. Its swing only
  // changes the horizontal component parallel to (end - origin).
  const dx = end.x - origin.x,
    dz = end.z - origin.z
  const distance = Math.hypot(dx, dz)
  if (distance < 1e-8) return { tilt: 0, az: 0 }
  const angle = (v) => Math.atan2((v.x * dx + v.z * dz) / distance, v.y)
  const tilt = wrap((angle(end) - angle(origin)) / rad)
  return {
    tilt: Math.abs(tilt),
    az: wrap(Math.atan2(dx, dz) / rad + (tilt < 0 ? 180 : 0)),
  }
}

export function compassPanel(open, relative) {
  return `<details id="compass" ${open ? 'open' : ''}>
    <summary><svg width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
      <circle cx="10" cy="10" r="8.5"/><path d="M6 14l2-6 6-2-2 6zM8 8l4 4"/></svg>方向盘
      <span></span></summary>
    <div class="dialBody">
      <svg class="dialPad" viewBox="-100 -100 200 200" role="img" aria-label="俯视花枝方向盘，也可使用下方倾角与朝向滑杆">
        <circle r="${radius}" fill="var(--paper)" stroke="var(--track)"/>
        <g stroke="var(--line)" fill="none">
          <circle r="${radius / 2}" stroke-dasharray="3 3"/>
          <path d="M-74 0H74M0-74V74"/>
        </g>
        <g text-anchor="middle" fill="var(--muted)" font-size="13">
          <text y="-83">后</text><text y="94">前</text>
          <text x="-91" y="5">左</text><text x="91" y="5">右</text>
        </g>
        <g class="dialRefs" fill="var(--track)"></g>
        <g stroke="var(--accent)" stroke-width="2" fill="var(--accent)">
          <line/><circle r="2"/>
          <circle class="dialHandle" r="8" stroke="var(--paper)"/>
        </g>
      </svg>
      <small>拖动蓝点，越靠外倾角越大。灰点为其他枝向。${relative ? '中心保留原枝倾角。' : ''}</small>
    </div>
  </details>`
}

export function bindCompass(panel, p, b, { begin, move, end }) {
  const pad = panel.querySelector('.dialPad')
  const handle = pad.querySelector('.dialHandle')
  const line = pad.querySelector('line')
  const output = panel.querySelector('summary span')
  const others = p.stems.filter((s) => s !== b)
  const dots = others.map(() => {
    const dot = document.createElementNS(pad.namespaceURI, 'circle')
    dot.setAttribute('r', 3)
    pad.querySelector('.dialRefs').append(dot)
    return dot
  })
  let grab, lastYaw, lastSpin
  function paint() {
    const text = '倾 ' + b.tilt.toFixed(1) + '° · 向 ' + b.az.toFixed(1) + '°'
    if (output.textContent !== text) output.textContent = text
    if (!panel.open) return
    const yaw = heading(p)
    const { x, y } = dialPoint(b, yaw)
    handle.setAttribute('cx', x * radius)
    handle.setAttribute('cy', y * radius)
    line.setAttribute('x2', x * radius)
    line.setAttribute('y2', y * radius)
    if (lastYaw === yaw && lastSpin === b.spin) return
    lastYaw = yaw
    lastSpin = b.spin
    others.forEach((other, i) => {
      const ref = referencePose(b, other, p.scene)
      const pos = dialPoint(ref, yaw)
      dots[i].setAttribute('cx', pos.x * radius)
      dots[i].setAttribute('cy', pos.y * radius)
      dots[i].setAttribute('opacity', ref.tilt > limit ? 0.45 : 0.85)
    })
  }
  panel.ontoggle = () => {
    paint()
    if (panel.open && panel.isConnected)
      panel.scrollIntoView({ block: 'nearest' })
  }
  paint()

  function cancel() {
    if (!grab) return
    const { before, pointer } = grab
    grab = null
    if (pad.hasPointerCapture(pointer)) pad.releasePointerCapture(pointer)
    Object.assign(b, before)
    end(false)
  }
  pad.onpointerdown = (event) => {
    if (event.button || !event.isPrimary || grab || !begin()) return
    event.preventDefault()
    const { left, top, width, height } = pad.getBoundingClientRect()
    const scale = (radius * width) / 200
    const cx = left + width / 2,
      cy = top + height / 2
    const yaw = heading(p)
    const { x, y } = dialPoint(b, yaw)
    const dx = event.clientX - cx - x * scale
    const dy = event.clientY - cy - y * scale
    // Grabbing the handle off-centre should not make the flower jump.
    const onHandle =
      Math.hypot(dx, dy) < (event.pointerType === 'touch' ? 15 : 10)
    pad.setPointerCapture(event.pointerId)
    grab = {
      pointer: event.pointerId,
      before: { tilt: b.tilt, az: b.az },
      x: cx + (onHandle ? dx : 0),
      y: cy + (onHandle ? dy : 0),
      startX: event.clientX,
      startY: event.clientY,
      onHandle,
      yaw,
      scale,
    }
  }
  function pull(event) {
    if (
      grab.onHandle &&
      Math.hypot(event.clientX - grab.startX, event.clientY - grab.startY) < 3
    )
      return grab.before
    return dialPose(
      (event.clientX - grab.x) / grab.scale,
      (event.clientY - grab.y) / grab.scale,
      grab.yaw,
      grab.before.az,
    )
  }
  pad.onpointermove = pad.onpointerup = (event) => {
    if (event.pointerId !== grab?.pointer) return
    const next = pull(event)
    if (next.tilt !== b.tilt || next.az !== b.az) move(next)
    if (event.type === 'pointerup') {
      const { before } = grab
      grab = null
      end(before.tilt !== b.tilt || before.az !== b.az)
    }
  }
  pad.onpointercancel = pad.onlostpointercapture = (event) => {
    if (event.pointerId === grab?.pointer) cancel()
  }
  return {
    paint,
    cancel,
    get active() {
      return !!grab
    },
  }
}
