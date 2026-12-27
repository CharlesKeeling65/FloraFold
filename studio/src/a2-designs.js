import { initial, branch, check } from './state.js'
import { preset } from './collection.js'
import { starter } from './shelf.js'
import { changeForm } from './custom.js'

const studies = { 'round-study': 5, 'lance-study': 77, 'monstera-study': 78 }
export function a2Design(key) {
  if (Object.hasOwn(studies, key)) {
    const p = initial(true),
      type = studies[key],
      large = type === 78
    p.title = large ? '龟背芋' : type === 5 ? '圆叶尤加利' : '尖叶尤加利'
    p.vessel = 'slim'
    p.stems = [branch(1, type, 0, 0, 0, large ? 9 : 8)]
    Object.assign(p.camera, {
      lens: 85,
      pitch: large ? 10 : 15,
      yaw: large ? 4 : 42,
      zoom: large ? 1.67 : 1.28,
      lift: large ? 11 : 9.5,
      bg: large ? '#c3bda9' : '#b7b5ab',
    })
    return check(p)
  }
  if (['round-trio', 'lance-trio', 'round-blue', 'lance-blue'].includes(key)) {
    const blue = key.endsWith('-blue'),
      p = blue ? preset(3) : initial(true)
    // No numbered preset contains eucalyptus. Give both versions the same
    // extra stem and make the swap through the editor’s own form change.
    if (blue) {
      p.stems.push({
        ...branch(11, 5, 29.2, 112.6, -147.8, 1, 1.31, -0.72),
        removed: [0, 1],
      })
    } else {
      p.title = '三枝起手'
      p.stems = starter(p)
    }
    if (key.startsWith('lance')) changeForm(p, p.stems.at(-1), 77)
    return check(p)
  }
  if (['white-before', 'white-monstera'].includes(key)) {
    const p = preset(7)
    if (key === 'white-monstera')
      p.stems.push(branch(18, 78, 26.6, 116.4, -54.6, 1.6, -1.16, 0.04))
    return check(p)
  }
  if (['anthurium-before', 'anthurium-leaf'].includes(key)) {
    const p = initial(true)
    p.title = '白花烛 · 白瓷瓶'
    p.stems = [
      branch(1, 71, 13, -62, 15, 11, -1.6, 0),
      branch(2, 71, 10, 31, -22, 15, 1, 1),
      branch(3, 71, 24, -12.3, -10.6, 16.4, -0.7, 2),
    ]
    if (key === 'anthurium-leaf')
      p.stems.push(branch(4, 78, 14, 123, -12, 3, 1.7, -1.5))
    Object.assign(p.camera, {
      lens: 50,
      pitch: 12,
      lift: 1.8,
      zoom: 1.11,
      bg: '#b4ad9b',
    })
    return check(p)
  }
}
