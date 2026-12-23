import { initial, branch } from './state.js'

// Reproducible, editable poses for comparing changes with the previous build.
export const examples = [
  {
    key: 'move',
    scene: 5,
    label: '移动',
    caption: '把上方的洋牡丹移向左上方，观察花心和原位置的浅色内衬。',
  },
  {
    key: 'add',
    scene: 1,
    label: '添加',
    caption: '在飞燕草和黄花之间加一枝白郁金香，观察花瓣和背后的纸面。',
  },
  {
    key: 'remove',
    scene: 4,
    label: '移除',
    caption: '取出中央的白蝴蝶兰，观察下方绣球重新受光的区域。',
  },
  {
    key: 'wrap',
    scene: 1,
    label: '换包装',
    caption:
      '换成雾蓝外纸、浅色内衬和深蓝缎带，观察纸面的阴影和白花下方的反色。',
  },
]
export function editExample(key) {
  const d = examples.find((v) => v.key === key)
  if (!d) return
  const p = initial(false, d.scene)
  if (key === 'move')
    Object.assign(p.stems[0], { tilt: 12, az: -72, spin: -7, depth: 4 })
  if (key === 'remove') p.stems.splice(4, 1)
  if (key === 'add') p.stems.push(branch(23, 6, 9, 74, 12, 6))
  if (key === 'wrap') {
    p.originalWrap = false
    p.layers = [
      { color: '#f6eee1', mat: 0 },
      { color: '#aac4d8', mat: 0 },
    ]
    p.silk = '#537fa5'
  }
  return p
}
