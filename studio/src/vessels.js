// The file format predates the picker. A standard bouquet and the original
// paper both use vessel='vase' with hand=true. Preserve old files verbatim.
export const vases = {
  slim: { name: '细口瓶', diameter: 6.4 },
  vase: { name: '标准瓶', diameter: 9.6 },
  wide: { name: '宽口瓶', diameter: 14.4 },
}
export const vaseScale = (vessel = 'vase') =>
  vases[vessel].diameter / vases.vase.diameter

export function vesselCategory(p) {
  if (p.hand) return 'bouquet'
  return ['small', 'large'].includes(p.vessel) ? 'basket' : 'vase'
}
export function vesselVariant(p) {
  if (p.hand && p.vessel !== 'mini')
    return p.originalWrap ? 'original' : 'bouquet'
  return p.vessel
}
export function vesselSizes(category, scene) {
  if (category === 'vase')
    return Object.entries(vases).map(([key, { name, diameter }]) => [
      key,
      name,
      '口径 ' + diameter + ' cm',
    ])
  if (category === 'basket')
    return [
      ['small', '小花篮', '篮口 18 cm'],
      ['large', '大花篮', '篮口 28 cm'],
    ]
  return [
    ...(scene ? [['original', '原作花束', '原纸与缎带']] : []),
    ['bouquet', '标准花束', '自选包装'],
    ['mini', '迷你花束', '缩至 68%'],
  ]
}
export function chooseVessel(p, variant) {
  p.hand = ['bouquet', 'mini', 'original'].includes(variant)
  p.vessel = p.hand && variant !== 'mini' ? 'vase' : variant
  if (p.hand) p.originalWrap = variant === 'original'
}
