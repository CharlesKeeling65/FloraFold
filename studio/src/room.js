import { seasonalFiles } from './scenery.js'
// Only keep references here. Saved projects and their images belong to IndexedDB.
export const roomKey = 'flora.studio.room.1'
export const roomPhotos = {
  'coral-vase': 'window-coral.webp',
  lotus: 'window-lotus.webp',
  'freckle-vase': 'window-freckle.webp',
}
export const roomImages = [...Object.values(roomPhotos), ...seasonalFiles]
const samples = Object.keys(roomPhotos)
const validSlot = (v) =>
  v === null ||
  samples.includes(v) ||
  (typeof v === 'string' && /^[a-f0-9]{32}$/.test(v))

function clean(state) {
  const values = state?.slots
  const slots =
    Array.isArray(values) && values.length === samples.length
      ? samples.map((_, i) =>
          validSlot(values[i]) && values.indexOf(values[i]) === i
            ? values[i]
            : null,
        )
      : [...samples]
  const light = ['day', 'dusk', 'night'].includes(state?.light)
    ? state.light
    : 'day'
  return { slots, light }
}

export function readRoom(storage) {
  try {
    // Accessing localStorage itself can throw on a restricted origin.
    if (storage === undefined)
      storage = globalThis.FloraFoldRoom ?? globalThis.localStorage
    return clean(JSON.parse(storage.getItem(roomKey)))
  } catch {
    return clean()
  }
}

export function writeRoom(state, storage) {
  try {
    if (storage === undefined)
      storage = globalThis.FloraFoldRoom ?? globalThis.localStorage
    storage.setItem(roomKey, JSON.stringify(clean(state)))
  } catch {
    throw new Error('花房布置未能保存，请检查浏览器的存储权限和可用空间。')
  }
}

export function placeInRoom(state, index, value) {
  const room = clean(state)
  const { slots } = room
  if (
    !Number.isInteger(index) ||
    index < 0 ||
    index >= slots.length ||
    !validSlot(value)
  )
    throw new RangeError('请选择有效的摆放位置和作品。')
  const previous = value === null ? -1 : slots.indexOf(value)
  if (previous >= 0) slots[previous] = slots[index]
  slots[index] = value
  return room
}

// Use summaries for each referenced work. A missing or empty work only clears its
// slot for this view, so a transient storage error cannot erase the layout.
export function resolveRoom(state, cards) {
  const room = clean(state)
  room.slots = room.slots.map((id) =>
    samples.includes(id) ||
    (id && cards.some((w) => w.id === id && w.count > 0))
      ? id
      : null,
  )
  return room
}

const studies = [
  ['lotus', '在花叶间留白', '轻转荷叶，让花瓣和叶缘之间露出一小片背景。'],
  ['ivy-basket', '让绿意垂下', '选一枝常春藤，轻调倾斜角度，让藤梢越过篮沿。'],
  [
    'freckle-vase',
    '把焦点交给叶片',
    '进入摄影，先点百合花瓣，再点斑叶兰，看看哪里变清晰。',
  ],
  ['sun-trio', '错落的花头', '把向日葵轻轻提起，让满天星留在花盘下方。'],
  [
    'calla-vase',
    '寻找侧影',
    '拖动空白处环视，让海芋的弧线落在龟背芋的轮廓之外。',
  ],
  [
    'coral-vase',
    '用小花衬托主花',
    '把一枝翠珠移到粉牡丹旁边，留下半朵花的距离。',
  ],
  [
    'winter-vase',
    '一束花两种光',
    '在摄影的「灯光色温」里切换 3200 K 和 5500 K，比较冬青果的红色。',
  ],
  ['bell-trio', '花间的高低', '把奶油黄玫瑰插深一点，露出风铃草的花穗。'],
  ['bird-vase', '顺着花尖看', '轻转天堂鸟，让花尖朝向画面留白较多的一边。'],
  [
    'meadow-vase',
    '花丛里的主角',
    '在摄影里点一朵波斯菊，再切到整束清晰，比较洋甘菊的细节。',
  ],
  ['cotton-vase', '枝条的走向', '把一枝银柳向外倾斜，让枝梢和棉花拉开距离。'],
  [
    'star-bouquet',
    '跟着玫瑰转',
    '在摄影里选「主体追焦」，点一朵玫瑰，拖动空白处环视。',
  ],
  ['flame-vase', '给百合画弧', '转动一枝熊草，让弧线绕过百合的花心。'],
  [
    'rime-vase',
    '从高处看花',
    '在摄影里增大相机俯角，看看腊梅与瑞云殿怎样交叠。',
  ],
]

export function studyFor(key) {
  return studies.find(([id]) => id === key)?.[2]
}

export function dailyStudy(date = new Date()) {
  // Count local calendar days, including days that last 23 or 25 hours.
  const day =
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
  const n = studies.length
  const [key, title, task] = studies[((day % n) + n) % n]
  return { key, title, task }
}
