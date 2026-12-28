import * as T from 'three'

// Thin tissue redistributes part of the incident light to the opposite
// face. Keep this in the worker's two-sided light field, so that even the
// software drag preview sees the same transmission without a new draw call.
export function transmission(geometry) {
  const { organ, thickness } = geometry.attributes
  const bytes = new Uint8Array(organ.count)
  for (let i = 0; i < bytes.length; i++) {
    const kind = organ.getX(i)
    const thin = 1 - T.MathUtils.clamp(thickness.getX(i), 0, 1)
    const fraction =
      kind === 1
        ? 0.12 + 0.29 * thin // petals
        : kind === 2 || kind === 5
          ? 0.055 + 0.19 * thin // leaves and sepals
          : kind === 4
            ? 0.08
            : 0.03 // stamens and stems
    bytes[i] = Math.round(255 * fraction)
  }
  return bytes
}

// A single 16 KiB tile shared by all stems. Mip filtering suppresses small
// details when zooming out. UVs anchor them to the moving tissue, not the lens.
let grain
function grainMap() {
  if (grain) return grain
  const data = new Uint8Array(64 * 64 * 4)
  let seed = 731
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    data[i] = seed >>> 24
  }
  grain = new T.DataTexture(data, 64, 64)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  return grain
}

const tissue = 'centroid varying vec4 tissue;\n'
const detail = `
  vec2 coords = tissue.xy;
  float x = 2. * coords.x - 1., v = coords.y;
  float side = abs(x);
  float thin = 1. - clamp(tissue.w, 0., 1.);
  bool petal = tissue.z < 1.5;
  bool leaf = abs(tissue.z - 2.) < .5 || tissue.z > 4.5;
  float underside = gl_FrontFacing ? 0. : 1.;
  float rose = 1. - step(.5, species);
  float tulip = 1. - step(.5, abs(species - 2.));
  float silver = step(4.5, species);
  vec2 span = fwidth(coords);
  vec2 localSeed = diffuseColor.rg * .052;
  vec3 marbling = texture2D(tissueMap, coords * vec2(.14,.21) + localSeed).rgb - .5;
  vec3 pores = texture2D(tissueMap, coords * vec2(2.1,1.6) + localSeed).rgb - .5;
  float relief = 0.;
  float sheen = .32;

  if(petal && abs(species-85.)<.5){
    // Lint catches grazing light without the regular lines of a flower.
    vec3 lint = texture2D(tissueMap, coords*vec2(3.8,4.4)+.014*marbling.rg).rgb-.5;
    diffuseColor.rgb *= .988+.13*pores.r+.11*marbling.y+.16*lint.g;
    relief = .006*marbling.z+.008*pores.g+.006*lint.b;
    roughnessFactor = .94;
    sheen = .19;
  }else if((petal && species==165.) || (abs(tissue.z-4.)<.5 && species==163.)){
    // Short, matte fibres on the folds of a cockscomb and mimosa stamens.
    vec3 felt=texture2D(tissueMap,coords*vec2(1.4,.98)+localSeed).rgb-.5;
    diffuseColor.rgb *= .984+.29*pores.r+.22*marbling.z+.34*felt.g;
    relief=.009*pores.g+.013*felt.r;
    roughnessFactor=.94;
    sheen=.14;
  }else if(leaf && species>92.5 && species<94.5){
    // Dry woody cone scales. Grain follows each scale around its lip.
    vec3 bark = texture2D(tissueMap,coords*vec2(1.2,.23)+.014*marbling.rb).rgb-.5;
    float cut = tissueLine(17.*x+.9*marbling.y,.055,34.*span.x);
    diffuseColor.rgb *= vec3(.87,.79,.83)*
      (1.+.32*marbling.y+.29*pores.r+.36*bark.b-.2*cut);
    relief=.016*pores.r+.018*bark.g+.017*marbling.y-.012*cut;
    roughnessFactor=.92;
    sheen=.18;
  }else if(abs(tissue.z-4.)<.5 && ((species>=95. && species<=100. && species!=97.) || species==115.)){
    // Waxy fresh skins have a different, smaller highlight than cotton,
    // dried seeds or the silvery felt of a willow catkin.
    float wax=species==100. ? .44 : (species==95. ? .37 : .27);
    diffuseColor.rgb *= .986+.081*marbling.y+.04*pores.b;
    relief = .0011*pores.r+.0018*marbling.g;
    roughnessFactor = wax+.05*thin;
    sheen=species==95. ? .76 : .95;
  }else if(petal){
    // Longitudinal fibres diverge as a petal opens. Keep the veins fine,
    // and let the larger colour gradients authored on the mesh show through.
    float fan = x * (1. - .19 * rose * (1.-v));
    float ribs = fan * (8. + 3. * tulip) + .19*marbling.x + .1*marbling.z;
    float vein = tissueLine(ribs, .075, span.x * 21.);
    float root = (1. - v) * (1. - v);
    float lip = smoothstep(.76, 1., v) * thin;
    diffuseColor.rgb *= 1. - .075*root + .032*lip
                        + .065*marbling.y + .06*pores.b - .043*vein;
    diffuseColor.rgb *= vec3(1., 1.-.038*root, 1.-.075*root);
    relief = .004*vein + .002*pores.r + .005*marbling.x;
    roughnessFactor = .78 - .14*tulip + .055*underside - .06*lip;
    sheen = .26 + .16*tulip;
  }else if(leaf){
    // Connect lateral veins to the sculpted fold. Tulip blades instead
    // carry parallel veins from the sheath towards the tip.
    float rib = 1. - smoothstep(.008, .038 + span.x, side);
    rib *= (1. - smoothstep(.025,.1,span.x)) * (1. - .72*v);
    float lateral = 5.*v - .7*side + .04*x - .25;
    float path = mix(lateral, x*9., tulip) + .082*marbling.y;
    float fade = mix(1.-smoothstep(.42,1.,side), 1., tulip);
    float veins = fade * tissueLine(path, .045, mix(5.*span.y+1.6*span.x,18.*span.x,tulip));
    float reliefVein = .009*rib + .004*veins;
    relief = (.002*pores.y + .006*marbling.x) + mix(-.6,1.,underside)*reliefVein;
    diffuseColor.rgb *= 1. + .1*marbling.g + .08*pores.r + .14*veins + .19*rib;
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.51,.57,.41), underside * (.052-.032*silver));
    roughnessFactor = .56 + .16*underside + silver*(.21-.11*underside) + .06*tulip;
    sheen = .66 - .29*underside - .21*silver;
  }else{
    diffuseColor.rgb *= 1. + .075*marbling.x + .06*pores.y;
    roughnessFactor = .8;
  }
  roughnessFactor += .078*pores.x + .065*marbling.b;

  // Convert the height (cm) to a surface gradient in view space. Clamp
  // slopes at folded margins and nearly edge-on triangles.
  vec3 dx = -dFdx(vViewPosition), dy = -dFdy(vViewPosition);
  vec3 tx = cross(dy, normal), ty = cross(normal,dx);
  float area = dot(dx,tx);
  vec3 slope = sign(area)*(dFdx(relief)*tx + dFdy(relief)*ty);
  normal = normalize(normal - slope/max(max(abs(area),1.e-8), 8.*length(slope)));
`

export function patchBotanical(shader, species) {
  shader.uniforms.species = { value: species }
  shader.uniforms.tissueMap = { value: grainMap() }
  shader.vertexShader =
    tissue +
    'attribute float organ, thickness;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n tissue=vec4(uv,organ,thickness);',
    )
  shader.fragmentShader =
    tissue +
    `
      uniform sampler2D tissueMap;
      uniform float species;
      float tissueLine(float phase, float radius, float footprint) {
        float dist = abs(fract(phase + .5) - .5);
        float ridge = 1. - smoothstep(0.,radius + .62*footprint,dist);
        return ridge * (1. - smoothstep(.11,.52,footprint));
      }
    ` +
    shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      '#include <normal_fragment_maps>\n' + detail,
    )
}

// Preserve a broad, restrained highlight on waxy foliage. The worker already
// includes light transmitted from behind; avoid counting it a second time.
export const botanicalLight = `
  vec3 flux = gl_FrontFacing ? lightA : lightB;
  float illumination = dot(flux, vec3(.2126,.7152,.0722));
  float facing = clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
  float rim = (1. - facing)*(1. - facing);
  vec3 glint = min(totalSpecular,vec3(.12))*sheen;
  glint *= smoothstep(.12,.86,illumination);
  glint += rim*rim*flux*(petal ? .009 + .013*thin : .015*sheen);
  vec3 shaded = diffuseColor.rgb * flux + glint;
  outgoingLight = mix(totalDiffuse + totalSpecular*sheen, shaded*wash,received);
`
