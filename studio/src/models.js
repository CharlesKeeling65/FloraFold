import assets from './assets.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
const { tulip, rose, orchid } = assets
const data = [tulip, rose, orchid]
export function specimen(type) {
  return data[type - 6]
}
function decode(text, ArrayType) {
  return new ArrayType(
    Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer,
  )
}
function unpack(part, type) {
  const g = new T.BufferGeometry()
  const position = Float32Array.from(
    decode(part.position, Int16Array),
    (v) => v / 500,
  )
  const color = Float32Array.from(
    decode(part.color, Uint8Array),
    (v) => (v / 255) ** 2.2,
  )
  // Match the high-key specimen plate. Restrict correction to petal pigments.
  for (let i = 0; i < color.length; i += 3) {
    const [r, g, b] = [color[i], color[i + 1], color[i + 2]]
    if (type === 7 && r > g * 0.97) {
      color[i] = r * 1.58
      color[i + 1] = g * 1.36
      color[i + 2] = b * 1.04
    } else if (type === 8 && b >= r) {
      color[i] = r * 0.76
      color[i + 1] = g * 0.94
      color[i + 2] = b * 1.23
    } else if (type === 6 && r >= g * 0.94) {
      color[i] = r * 1.08
      color[i + 1] = g * 1.1
    }
  }
  g.setAttribute('position', new T.BufferAttribute(position, 3))
  g.setAttribute('color', new T.BufferAttribute(color, 3))
  g.setAttribute(
    'normal',
    new T.BufferAttribute(decode(part.normal, Int8Array), 3, true),
  )
  g.setIndex(new T.BufferAttribute(decode(part.index, Uint16Array), 1))
  return g
}
const decoded = new Map()
export function modelMesh(b) {
  if (!decoded.has(b.type))
    decoded.set(
      b.type,
      specimen(b.type).parts.map((p) => ({
        leaf: p.leaf,
        g: unpack(p, b.type),
      })),
    )
  const pieces = decoded.get(b.type).filter((p) => !b.removed.includes(p.leaf))
  const geom = mergeGeometries(pieces.map((p) => p.g))
  // Each file is ordered as head pieces, optional leaf groups, then stem.
  // Recompute boundaries after trimming. Indices address contiguous ranges.
  const limits = new T.Vector2()
  for (const { leaf, g } of pieces.slice(0, -1)) {
    if (leaf < 0) limits.x += g.attributes.position.count
    limits.y += g.attributes.position.count
  }
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.68,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
  })
  const soft = { value: 1 }
  mat.userData.soft = soft
  mat.defines.FLORA_CUT = 1
  // Approximate transmission through a thin petal using the back-facing light.
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.soft = soft
    shader.uniforms.cutLimits = { value: limits }
    shader.vertexShader =
      'uniform vec2 cutLimits; varying float cutZone;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
          cutZone=gl_VertexID<int(cutLimits.x)?0.:gl_VertexID<int(cutLimits.y)?1.:2.;`,
      )
    shader.fragmentShader = 'varying float cutZone;\n' + shader.fragmentShader
    shader.fragmentShader = 'uniform float soft;\n' + shader.fragmentShader
    // Thin silhouettes can be narrower than a pixel. Sample interpolants
    // inside each covered triangle instead of extrapolating outside the petal.
    for (const stage of ['vertex', 'fragment']) {
      for (const prefix of ['color', 'normal']) {
        const name = prefix + '_pars_' + stage
        shader[stage + 'Shader'] = shader[stage + 'Shader'].replace(
          '#include <' + name + '>',
          T.ShaderChunk[name].replaceAll(
            'varying vec3',
            'centroid varying vec3',
          ),
        )
      }
    }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_end>',
      `
    #include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
      for(int i=0;i<NUM_DIR_LIGHTS;i++){
        float back=max(0.,-dot(normal,directionalLights[i].direction));
        reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[i].color*back*.057;
      }
    #endif
    float pigmentLevel=smoothstep(.22,.7,max(diffuseColor.r,diffuseColor.b));
    reflectedLight.indirectDiffuse+=soft*pigmentLevel*diffuseColor.rgb*
        (.10+.07*(1.-abs(dot(normal,normalize(vViewPosition)))));
    `,
    )
  }
  const mesh = new T.Mesh(geom, mat)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
