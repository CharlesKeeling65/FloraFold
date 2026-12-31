// Decorations are independent of slot IDs, work revisions and photography.
export const sceneryKey = 'flora.studio.windows.1'
export const seasons = {
  spring: '春樱',
  summer: '夏荷',
  autumn: '秋枫',
  winter: '冬雪',
}
export const interiors = {
  veil: '湖畔白纱',
  cedar: '山居木窗',
  arches: '暖石拱廊',
  plaster: '素墙光影',
}
export const seasonalFiles = Object.keys(seasons).map(
  (s) => 'season-' + s + '.webp',
)
export function calendarSeason(date = new Date()) {
  // Northern hemisphere, meteorological seasons. Use the device's local day.
  return Object.keys(seasons)[Math.floor(((date.getMonth() + 10) % 12) / 3)]
}
export function cleanScenery(choice) {
  return {
    season:
      typeof choice?.season === 'string' &&
      Object.hasOwn(seasons, choice.season)
        ? choice.season
        : 'auto',
    style:
      typeof choice?.style === 'string' &&
      Object.hasOwn(interiors, choice.style)
        ? choice.style
        : 'veil',
  }
}
export function readScenery(storage) {
  try {
    return cleanScenery(
      JSON.parse((storage ?? globalThis.localStorage).getItem(sceneryKey)),
    )
  } catch {
    return cleanScenery()
  }
}
export function writeScenery(choice, storage) {
  try {
    ;(storage ?? globalThis.localStorage).setItem(
      sceneryKey,
      JSON.stringify(cleanScenery(choice)),
    )
    return true
  } catch {
    return false
  }
}
