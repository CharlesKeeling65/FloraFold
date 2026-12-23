import { focusBand } from './focus.js'
import { meter } from './optics.js'
const $ = (id) => document.getElementById(id)
const cm = (z) => (Number.isFinite(z) ? z.toFixed(1) : '∞')
const names = { sharp: '范围内', front: '焦前', back: '焦后', off: '景深关闭' }
let hidden = false
export function focusPanel(c) {
  return `<section class="focusPanel">
    <div class="row"><h3>景深</h3><button data-act="focus" role="switch" aria-label="景深" aria-checked="${!!c.focus}" class="focusToggle">${c.focus ? '已开启' : '开启景深'}</button></div>
    <div class="actions" id="afModes">${[
      ['single', '单点对焦'],
      ['track', '主体追焦'],
      ['group', '整束清晰'],
    ]
      .map(
        ([k, name]) =>
          `<button data-act="afMode:${k}" class="choice ${c.focus && c.focusMode === k ? 'active' : ''}" aria-pressed="${!!c.focus && c.focusMode === k}">${name}</button>`,
      )
      .join('')}</div>
    <div id="afDetail" ${c.focus ? '' : 'hidden'}>
      <div class="afReadings"><div><small>焦点 · cm</small><strong id="afDistance"></strong></div><div><small>预计清晰范围 · cm</small><strong id="afRange"></strong></div></div>
      <small id="afSubject" role="status"></small>
      <div class="row afTools"><button data-act="afHide" id="afHide" class="thin">${hidden ? '显示焦点' : '隐藏焦点'}</button><button data-act="afDefault" class="thin">默认焦面</button><button data-act="afInspect" id="afInspect" class="thin">放大检查</button></div>
    </div>
    <small class="afHelp">${!c.focus ? '轻点花瓣或叶片即可开启景深。' : c.focusMode === 'group' ? '按可见花头平衡焦面，必要时自动收小光圈。' + (c.manual ? '手动曝光时请留意亮度。' : '点花可切到单点。') : c.focusMode === 'track' ? '轻点要跟随的花瓣，移动花枝或相机时自动追焦。' : c.nativeDOF && !c.target ? '点花即可对焦，首次点选将切换为实物尺寸。' : '点花瓣或叶片锁定距离。需要跟随移动时，请选主体追焦。'}</small>
  </section>`
}
export function toggleMarkers(reveal = false) {
  hidden = reveal ? false : !hidden
  if ($('afHide')) $('afHide').textContent = hidden ? '显示焦点' : '隐藏焦点'
  $('af').hidden = hidden
}
export function paintFocus(info) {
  const { camera: c, range, points, total, covered, target } = info
  const group = c.focusMode === 'group',
    af = $('af')
  af.replaceChildren()
  af.hidden = hidden
  if (!$('afDistance')) return
  if ($('meter')) $('meter').textContent = '1/' + meter(c).shutter + ' s'
  $('afDistance').textContent = c.focus ? cm(c.focus) : '—'
  $('afRange').textContent = range
    ? cm(range.near) + ' – ' + cm(range.far)
    : '—'
  $('afInspect').disabled = !points.length || !range
  const note = $('afSubject')
  let message = '已锁定距离 · 轻点画面重新对焦'
  if (group) {
    message = total
      ? `${covered} / ${total} 个测距点在范围内 · 实际 ƒ/${c.aperture}`
      : '取景内没有可测距的花枝'
    if (covered < total) message += ' · 请拉远机位'
  } else if (target) {
    message =
      target.name +
      ' · ' +
      (!target.inside
        ? '主体在画面外'
        : !target.visible
          ? '测距点被遮挡或已修剪'
          : c.focusMode === 'track'
            ? '正在追焦'
            : names[focusBand(target.depth, range)])
  }
  if (note.textContent !== message) note.textContent = message
  note.dataset.warn = !!(group
    ? covered < total || !total
    : target && (!target.visible || focusBand(target.depth, range) !== 'sharp'))
  if (!range || hidden) return
  const marked = group ? points : target?.visible ? [target] : []
  for (const [i, pt] of marked.entries()) {
    const marker = document.createElement('i')
    marker.className =
      'afMarker ' + focusBand(pt.depth, range) + (group ? ' multi' : '')
    marker.style.left = pt.x * 100 + '%'
    marker.style.top = pt.y * 100 + '%'
    if (group) marker.textContent = i + 1
    af.appendChild(marker)
  }
}
export function inspectFocus({ points, range, camera }) {
  if (!range || !points.length) return ''
  return `<small>ƒ/${camera.aperture} · 对焦 ${cm(camera.focus)} cm · 点击局部重新对焦</small>
    <div class="afLoupe">${points.map((pt, i) => `<button data-act="afPoint:${i}" data-depth="${cm(pt.depth)}"><span class="detailCrop"><img alt="" style="transform:translate(${-pt.u * 100}%,${-pt.v * 100}%)"></span><strong>${i + 1}　${pt.name}</strong><small>${cm(pt.depth)} cm · ${names[focusBand(pt.depth, range)]}</small></button>`).join('')}</div>
    <button class="wide outline" data-act="afZoom">放大 2×</button>`
}
