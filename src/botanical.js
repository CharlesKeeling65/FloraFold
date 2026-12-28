import * as T from 'three'
import { leafProfile, sheetLight } from './tissue.js'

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
  float exchange = 0.;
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
  }else if(tissue.z>4.5){
    // Bracts, cotton hulls and fruit cases have authored ridges. Applying
    // a blade's secondary veins here would turn the dry shells glossy.
    diffuseColor.rgb *= 1.+.1*marbling.g+.08*pores.r;
    roughnessFactor = .80+.055*underside;
    relief = .002*pores.y+.006*marbling.x;
    sheen = .35-.13*underside;
  }else if(abs(tissue.z-4.)<.5 && ((species>=95. && species<=100. && species!=97.) || species==115.)){
    // Waxy fresh skins have a different, smaller highlight than cotton,
    // dried seeds or the silvery felt of a willow catkin.
    float wax=species==100. ? .44 : (species==95. ? .37 : .27);
    diffuseColor.rgb *= .986+.081*marbling.y+.04*pores.b;
    relief = .0011*pores.r+.0018*marbling.g;
    roughnessFactor = wax+.05*thin;
    sheen=species==95. ? .76 : .95;
  }else if(petal){
    // Petal bundles grow from the claw, fan apart and fade before the lip.
    float fan = x * (1. - (.16+.11*rose) * (1.-v));
    float ribs = fan * (7. + 3.*tulip) + .08*marbling.x + .16*x*v;
    float spacing = (14. + 6.*tulip)*span.x + 2.*span.y;
    float vein = tissueLine(ribs, .085, spacing);
    float fibres = tissueLine(ribs*2.71+.37*marbling.y,.105,spacing*2.71);
    float root = (1.-v)*(1.-v);
    float lip = max(smoothstep(.76,1.,v),.77*smoothstep(.77,1.,side)*v);
    float fanFade = smoothstep(.02,.29,v)*(1.-.56*lip);
    float fold = (.09*vein+.056*fibres)*fanFade;
    // Margins are thinner; an enclosed base stays denser and warmer.
    float tissueSoft = clamp(.13+.87*thin + .46*lip - .22*root - fold,0.,1.);
    exchange = .305*tissueSoft;
    float edgePigment = (.094+.077*thin)*lip;
    float core = root*(1.-.52*thin);
    diffuseColor.rgb *= 1.-.174*core + edgePigment
                         + .096*marbling.y + .064*pores.b - fold;
    diffuseColor.rgb *= vec3(1.,1.-.078*root,1.-.138*root);
    // Never differentiate an anti-aliased line (its width contains
    // fwidth). Use the unsmoothed height to perturb the normal instead.
    relief = .0015*cos(6.2831853*ribs)*fanFade + .0014*pores.r + .006*marbling.x;
    roughnessFactor = .80 - .13*tulip + .048*underside - .067*lip;
    sheen = .23 + .16*tulip;
  }else if(leaf){
    // UV here is botanical: an angle on a peltate leaf and distance across
    // the midrib on a blade. Do not draw a second spine down round leaves.
    float rib = (1.-smoothstep(.003,.036+span.x,side)) *
                (1.-smoothstep(.02,.08,span.x))*(1.-.77*v);
    float veins=0., net=0.;
    float wax=leafStyle.z;
    if(leafStyle.x>0.){
      float a = coords.x*6.2831853;
      float sector = coords.x*leafStyle.x;
      if(species==216.){
        a = x*2.907;
        sector = (8.48*a+.679*sin(3.*a)*pow(max(0.,v),1.24)+.211*sin(2.*a+3.*v)*v)*.159155;
      }else if(species!=167.)sector+=.139*sin(2.*a)*v;
      float fw = leafStyle.x*span.x;
      float beyond = abs(fract(sector+.5)-.5);
      // Stagger fork origins around the midrib. Fade at the seam
      // between sectors so the forks cannot turn into saw teeth.
      float fork = (6.8+.85*cos(3.*a))*v-1.03*beyond+
                   .21*sin(5.*a+7.*v)+.29*marbling.g;
      float sectorFade = (1.-smoothstep(.14,.489,beyond))*smoothstep(.1,.32,v);
      rib = tissueLine(sector,.043,fw)*(1.-.58*v);
      veins = tissueLine(fork,.079,7.16*span.y+1.6*fw);
      net = tissueLine(fork*2.55+1.95*beyond+.37*marbling.b,.06,18.*span.y+5.*fw);
      veins *= sectorFade*(.88-.43*v);
      net *= sectorFade;
    }else if(leafStyle.y==1.){
      // Stripes remain vertex pigments; only micro-pleats share this phase.
      float stemLine=x*(10.7+1.3*v)+.17*marbling.y+.07*sin(6.*v);
      veins=tissueLine(stemLine,.094,24.*span.x+2.*span.y);
      net=tissueLine(stemLine*2.23+.27*marbling.r,.095,54.*span.x+5.*span.y);
    }else if(leafStyle.y<.5){
      float lateral = 6.8*v-side*(1.07-.46*v)-.19*side*side+.14*x+
                     .14*sin(13.*v+.83*x)+.068*marbling.y;
      float width = 8.8*span.y+3.2*span.x;
      float tip = 1.-smoothstep(.53,1.,side);
      float fork = 2.6*lateral-1.72*side+.22*marbling.r;
      veins = tissueLine(lateral,.066,width) * tip;
      net = tissueLine(fork,.085,2.6*width+3.5*span.x) *
            smoothstep(.03,.32,side)*(1.-.72*side);
    }else rib=0.;
    float vessels = (.27*rib+.174*veins+.087*net)*leafStyle.w;
    float edge = smoothstep(.88,1.,leafStyle.x>0.?v:max(side,v));
    float dapple = .106*marbling.g+.085*pores.r;
    float dorsal = wax*(1.-.78*underside);
    float spine = leafStyle.x>0. || leafStyle.y>1.5 ? 0. :
                  (1.-smoothstep(.003,.048,side))*(1.-.77*v);
    float reliefVein = .009*spine*leafStyle.w;
    relief = (.0014*pores.y + .005*marbling.x) + mix(-.72,1.,underside)*reliefVein;
    diffuseColor.rgb *= 1.+dapple+.065*edge+vessels;
    diffuseColor.rgb *= vec3(1.+.51*vessels+.047*edge,1.,1.-.28*vessels);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.46,.54,.35),underside*(.022+.024*thin));
    exchange = (.069+.129*thin+.051*edge-.11*vessels)*leafStyle.w;
    roughnessFactor = .79 - .293*dorsal + .06*underside + .125*vessels;
    sheen = .33+.429*dorsal-.12*underside;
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
  slope *= 1.-smoothstep(.045,.2,max(span.x,span.y));
  normal = normalize(normal - slope/max(max(abs(area),1.e-8), 8.*length(slope)));
`

export function patchBotanical(shader, species, plantId) {
  shader.uniforms.leafStyle = { value: new T.Vector4(...leafProfile(plantId, species)) }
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
      ${sheetLight}
      uniform vec4 leafStyle;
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
  if(exchange>0.){
    vec3 reverseFlux = gl_FrontFacing ? lightB : lightA;
    flux = throughSheet(flux,reverseFlux,diffuseColor.rgb,exchange,leaf ? 1. : 0.);
  }
  float illumination = dot(flux, vec3(.2126,.7152,.0722));
  float facing = clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
  float rim = (1. - facing)*(1. - facing);
  vec3 glint = min(totalSpecular,vec3(.12))*sheen;
  glint *= smoothstep(.12,.86,illumination);
  glint += rim*rim*flux*(petal ? .009 + .013*thin : .015*sheen);
  float scatter = rim*exchange;
  vec3 velvet = sqrt(max(diffuseColor.rgb,vec3(0.))) * flux * scatter;
  vec3 shaded = diffuseColor.rgb * flux + glint + velvet*(petal ? .53 : .13);
  outgoingLight = mix(totalDiffuse + totalSpecular*sheen, shaded*wash,received);
`
