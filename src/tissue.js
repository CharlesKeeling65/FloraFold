// Thin sheets have two stored irradiances. Each already includes the worker's
// broad, neutral transmission. Exchange only the *difference* between sides,
// symmetrically, in linear RGB. No light can appear in an unlit region.
// The rim and modelled thickness are independent of material opacity.
export const sheetLight = `
 vec3 throughSheet(vec3 nearE, vec3 farE, vec3 pigment, float opening, float foliage) {
   vec3 filterTint = sqrt(clamp(pigment,vec3(.0),vec3(1.)));
   float peak = max(.055,max(filterTint.g,max(filterTint.r,filterTint.b)));
   vec3 pass = mix(vec3(.66),filterTint/peak,.81);
   pass *= mix(vec3(1.04,1.,.93),vec3(.83,1.04,.68),foliage);
   return mix(nearE,farE,pass*clamp(opening,0.,.35));
 }
`

// Geometry IDs and historic shader presets are different number spaces.
// Geometry IDs are used when known. The classic editor only provides a preset.
// x is the radial sector count, y the blade type, z the wax response and
// w the relief scale. 0 = pinnate, 1 = parallel, 2 = existing relief only.
export function leafProfile(id, preset) {
  const radial =
    id === 167 ? 21 : id === 216 ? 8 : id === 217 ? 10 : id === 218 ? 8 : 0
  const narrow =
    [2, 53, 54, 64, 65, 66, 68, 72, 84, 221].includes(id) ||
    (id >= 130 && id <= 135) ||
    [146, 147, 151, 152, 155, 207].includes(id) ||
    (id >= 184 && id <= 187) ||
    (id >= 222 && id <= 228) ||
    (id == null && preset === 2)
  const authored = [75, 78, 122, 125, 129].includes(id)
  const wax = [78, 127, 128, 199, 215, 219, 220, 221, 222, 223, 224].includes(
    id,
  )
  const matte = preset === 5 || [77, 131, 143, 167].includes(id)
  const reduced = (id >= 86 && id <= 92) || (id >= 212 && id <= 214)
  return [
    radial,
    narrow ? 1 : authored ? 2 : 0,
    wax ? 1 : matte ? 0 : 0.56,
    reduced ? 0.18 : 1,
  ]
}
