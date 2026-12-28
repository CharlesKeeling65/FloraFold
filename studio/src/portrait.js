import * as T from 'three'
import { sheetLight } from '../../src/tissue.js'
import { fitOriginal } from './rest-pose.js'
import { unzlibSync } from 'three/addons/libs/fflate.module.js'
import { cut, stemScale } from './arrangements.js'

function inflate(encoded) {
  const str = atob(encoded)
  const data = new Uint8Array(str.length)
  for (let i = 0; i < data.length; i++) data[i] = str.charCodeAt(i)
  return unzlibSync(data)
}

// Every slice has independently delta-coded channels and local triangle indices.
// Expand only the current bouquet. Keep one draw call per selectable branch.
function geometry(chunk, removed) {
  const raw = inflate(chunk.bytes)
  const bytes = new DataView(raw.buffer, raw.byteOffset, raw.byteLength)
  let vc = 0,
    fc = 0,
    offset = 0
  for (const [, n, t, leaf] of chunk.slices) {
    if (!removed.includes(leaf)) {
      vc += n
      fc += t
    }
  }
  const pos = new Float32Array(vc * 3),
    normal = new Int8Array(vc * 3),
    color = new Float32Array(vc * 3)
  const front = new Uint8Array(vc * 3),
    rear = new Uint8Array(vc * 3),
    uv = new Float32Array(vc * 2)
  const part = new Uint8Array(vc),
    occlusion = new Uint8Array(vc)
  const index = vc > 65535 ? new Uint32Array(3 * fc) : new Uint16Array(3 * fc)
  let vo = 0,
    fo = 0
  for (const [kind, n, t, leaf] of chunk.slices) {
    if (removed.includes(leaf)) {
      offset += n * 23 + t * 6
      continue
    }
    function decode(dest, stride, divisor) {
      for (let c = 0; c < stride; c++) {
        let a = 0
        for (let j = c + vo * stride; j < (vo + n) * stride; j += stride) {
          if (divisor) {
            a = ((a + bytes.getInt16(offset, true)) << 16) >> 16
            offset += 2
            dest[j] = a / divisor
          } else {
            a = (a + raw[offset++]) & 255
            dest[j] = dest === color ? 1.06 * (a / 255) ** 2 : a
          }
        }
      }
    }
    decode(pos, 3, 400)
    decode(uv, 2, kind === 6 ? 8000 : 1400)
    decode(normal, 3)
    decode(color, 3)
    decode(front, 3)
    decode(rear, 3)
    decode(occlusion, 1)
    part.fill(kind, vo, vo + n)
    let a = 0
    for (let j = 0; j < 3 * t; j++) {
      a = (a + bytes.getInt16(offset, true)) & 65535
      offset += 2
      index[fo++] = vo + a
    }
    vo += n
  }
  if (offset !== raw.length) throw Error('花束数据长度异常')
  const g = new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index, 1))
  for (const [k, a, count, norm] of [
    ['position', pos, 3, false],
    ['normal', normal, 3, true],
    ['color', color, 3, false],
    ['uv', uv, 2, false],
    ['frontLight', front, 3, true],
    ['rearLight', rear, 3, true],
    ['surfaceKind', part, 1, false],
    ['ambient', occlusion, 1, true],
  ])
    g.setAttribute(k, new T.BufferAttribute(a, count, norm))
  return g
}

const varyings = `
centroid varying vec3 irradianceA,irradianceB,localPoint;
centroid varying vec2 weave;
varying float kind,visibility;
`
const tex = `
float fiberHash(vec2 p){
 vec3 t=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 t+=dot(t,t.yzx+19.19);
 return fract((t.x+t.y)*t.z);
}
float fiberNoise(vec2 p){
 vec2 h=floor(p),t=fract(p);t=t*t*(3.-2.*t);
 return mix(mix(fiberHash(h),fiberHash(h+vec2(1,0)),t.x),mix(fiberHash(h+vec2(0,1)),fiberHash(h+1.),t.x),t.y);
}
`
function material(doc, slot) {
  const m = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: slot ? 0.68 : 0.71,
    side: T.DoubleSide,
    shadowSide: T.DoubleSide,
  })
  const t = {
    studioWeight: { value: 1 },
    room: { value: new T.Vector3(1, 1, 1) },
    improved: { value: 1 },
    oldTint: { value: new T.Vector3(1, 1, 1) },
  }
  const name = doc.stems[slot - 1]?.name
  // On the five archived hydrangeas only the first slice is a flower.
  // The support tubes also carry surfaceKind 1 for historical relighting.
  t.floretEnd = { value: name?.includes('绣球') ? doc.chunks[slot].slices[0][1] : -1 }
  if (name === '奶油黄玫瑰') t.oldTint.value.set(1.58, 1.36, 1.04)
  if (name === '浅蓝蝴蝶兰') t.oldTint.value.set(0.76, 0.94, 1.23)
  if (name === '郁金香') t.oldTint.value.set(1.08, 1.1, 1)
  m.userData.tuning = t
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, t)
    for (const stage of ['vertex', 'fragment']) {
      for (const prefix of ['color', 'normal']) {
        const key = prefix + '_pars_' + stage
        shader[stage + 'Shader'] = shader[stage + 'Shader'].replace(
          '#include <' + key + '>',
          T.ShaderChunk[key].replaceAll(
            'varying vec3',
            'centroid varying vec3',
          ),
        )
      }
    }
    shader.vertexShader =
      varyings +
      `
    attribute vec3 frontLight,rearLight;
    attribute float surfaceKind,ambient;
    uniform int floretEnd;
  ` +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    irradianceA=3.*frontLight*frontLight;
    irradianceB=3.*rearLight*rearLight;
    localPoint=position;
    kind=floretEnd>=0 && gl_VertexID>=floretEnd ? 0. : surfaceKind;
    visibility=ambient;weave=uv;
  `,
      )
    shader.fragmentShader =
      varyings +
      sheetLight +
      tex +
      `
   uniform float studioWeight,improved;
   uniform vec3 room,oldTint;
  ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec3 pigment=diffuseColor.rgb;
    if(kind<2.5)diffuseColor.rgb*=visibility;
    if(improved<.5 && kind<1.5 && pigment.r>=pigment.g*.94)diffuseColor.rgb*=oldTint;
  `,
        )
        .replace(
          '#include <lights_fragment_end>',
          `
    #include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    if(kind<2.5)for(int i=0;i<NUM_DIR_LIGHTS;i++){
      float back=max(0.,-dot(normal,directionalLights[i].direction));
      reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[i].color*back*.057;
    }
    #endif
  `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
   if(improved>.5){
     // Baked two-sided irradiance includes interreflection and light passing
     // through the calibrated thin surfaces. Highlights stay view-dependent.
     vec3 E=gl_FrontFacing?irradianceA:irradianceB;
     bool petal=kind>.5 && kind<1.5;
     bool satin=abs(kind-4.)<.2||kind>5.5;
     vec2 p=localPoint.xy+localPoint.z*vec2(.49,.73);
     vec2 fiber=dot(weave,weave)>.00001?weave*vec2(19.,4.):p*vec2(11.,1.4);
     float vein=(fiberNoise(fiber)-.5)*(1.-smoothstep(.4,2.,length(fwidth(fiber))));
     float grain=fiberNoise(p*14.)-.5;
     // The original Blender cuts may have irregular or missing UVs. Keep
     // the authored pattern and lighting; avoid inventing a central vein
     // on each small floret, on tubes or across an entire spray.
     vec3 farE=gl_FrontFacing?irradianceB:irradianceA;
     float thinZone=smoothstep(.31,.94,visibility);
     float green=smoothstep(.012,.085,pigment.g-max(pigment.b,pigment.r*.87));
     float leafMask=(abs(kind-2.)<.2 ? green : 0.);
     float exchange=petal ? .053+.248*thinZone : .118*leafMask;
     float surface=1.+(petal?.143*vein+.048*grain:satin?.064*grain:.028*grain);
     float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
     float detailFade=1.-smoothstep(.04,.16,length(fwidth(p)));
     vec3 scatter=vec3(0.);
     if(exchange>0.){
       E=throughSheet(E,farE,pigment,exchange,leafMask);
       if(detailFade>0.) {
         float pore=fiberNoise(p*vec2(21.,7.)+vec2(grain)*.27)-.5;
         surface+=detailFade*pore*(petal?.082:.138*leafMask);
       }
       if(petal)surface*=.868+.164*thinZone;
       else surface+=leafMask*(.17*vein+.11*grain);
       scatter=sqrt(max(vec3(0.),pigment))*exchange*edge*(petal?.52:.11);
     }
     vec3 diffuseBaked=E*(pigment*surface+scatter);

     if(petal){
       // Scattering fills the darkest folds under moving directional light.
       outgoingLight+=pigment*.18*(1.-visibility);
     }
     vec3 sheen=min(totalSpecular,vec3(.15))*(satin?1.8:petal?.23:.29+.21*leafMask)+E*edge*(satin?.10:petal?.021:.012);
     vec3 lit=(diffuseBaked+sheen)*room;
     outgoingLight=mix(outgoingLight*surface,lit,studioWeight);
   }
   #include <opaque_fragment>
  `,
        )
  }
  return m
}
export function portraitMesh(doc, slot, removed = [], mounted = true) {
  const g = geometry(doc.chunks[slot], removed)
  if (mounted) fitOriginal(g, doc, slot)
  const mesh = new T.Mesh(g, material(doc, slot))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
export function relight(m, quality, weight, kelvin) {
  const u = m.material.userData.tuning
  if (!u) return
  u.improved.value = quality ? 1 : 0
  u.studioWeight.value = weight
  u.room.value.set(
    ...(kelvin === 3200
      ? [1.18, 0.89, 0.61]
      : kelvin === 6500
        ? [0.79, 0.92, 1.13]
        : [1, 1, 1]),
  )
}
export function place(b, obj, dir, hand) {
  const src = cut(b.type)
  const pivot = new T.Vector3(...src.base)
  const offset = 10 - b.depth - b.cut
  // In an original pose the authored model matrix is the identity.
  obj.position
    .copy(pivot)
    .sub(pivot.clone().applyQuaternion(obj.quaternion))
    .addScaledVector(dir, offset)
  obj.position.x += b.x
  obj.position.z += b.z
  if (!hand) {
    const r = Math.hypot(pivot.x, pivot.z)
    if (r > 4.4) {
      obj.position.x -= pivot.x * (1 - 4.4 / r)
      obj.position.z -= pivot.z * (1 - 4.4 / r)
      pivot.x *= 4.4 / r
      pivot.z *= 4.4 / r
    }
  }
  pivot.x += b.x
  pivot.z += b.z
  return pivot
}

// A packed slice may include disconnected twigs and leaf veins alongside
// the main tube. The first vertex on that tube lies at the cut end.
export function mainTube(n, faces, vertex) {
  const parent = Int32Array.from({ length: n }, (_, i) => i)
  function root(i) {
    while (parent[i] !== i) {
      parent[i] = parent[parent[i]]
      i = parent[i]
    }
    return i
  }
  for (let i = 0; i < faces.length; i += 3) {
    const a = root(faces[i] - vertex)
    parent[root(faces[i + 1] - vertex)] = a
    parent[root(faces[i + 2] - vertex)] = a
  }
  const start = root(0)
  return (index) => root(index - vertex) === start
}

// Cache half-centimetre sections up to the maximum depth + trim (16 + 8).
// The trace is independent of the user pose and any removable leaf groups.
const profiles = new WeakMap()
function traceStem(src, geometry, removed) {
  const base = new T.Vector3(...src.base)
  const axis = new T.Vector3()
  for (const head of src.heads) axis.add(new T.Vector3(...head).sub(base))
  axis.normalize()
  const scale = stemScale(src.type)
  const positions = geometry.attributes.position
  const indices = geometry.index.array
  let vertex = 0, face = 0
  const point = new T.Vector3()
  for (const [, n, t, leaf] of src.doc.chunks[src.slot].slices) {
    if (removed.includes(leaf)) continue
    if (point.fromBufferAttribute(positions, vertex).distanceTo(base) >= 1) {
      vertex += n
      face += 3 * t
      continue
    }
    const faces = indices.subarray(face, face + 3 * t)
    const onStem = mainTube(n, faces, vertex)
    const sections = Array.from({ length: 49 }, () => new T.Box3())
    const a = new T.Vector3(), b = new T.Vector3()
    for (let i = 0; i < faces.length; i++) {
      if (!onStem(faces[i])) continue
      a.fromBufferAttribute(positions, faces[i])
      b.fromBufferAttribute(positions, faces[i % 3 === 2 ? i - 2 : i + 1])
      const lo = 2 * scale * point.subVectors(a, base).dot(axis)
      const hi = 2 * scale * point.subVectors(b, base).dot(axis)
      // Each internal edge occurs in both directions. Keep the rising one.
      if (hi <= lo) continue
      for (let j = Math.max(1, Math.ceil(lo)); j <= hi && j < sections.length; j++)
        sections[j].expandByPoint(point.lerpVectors(a, b, (j - lo) / (hi - lo)))
    }
    const align = new T.Quaternion().setFromUnitVectors(axis, new T.Vector3(0, 1, 0))
    const spine = sections.map((box, i) => {
      if (!i) return new T.Vector3()
      if (box.isEmpty()) throw Error('主茎长度不足')
      return box.getCenter(new T.Vector3()).sub(base).applyQuaternion(align)
        .multiplyScalar(scale).setY(i / 2)
    })
    return { spine, align, base, axis, scale }
  }
  throw Error('未找到主茎')
}

// Query after initial placement, in the upright branch's centimetre space.
export function stemPoint(type, cm) {
  const profile = profiles.get(cut(type))
  if (!profile) return
  const { spine } = profile
  const h = T.MathUtils.clamp(2 * cm, 0, spine.length - 1)
  const i = Math.floor(h)
  return spine[i].clone().lerp(spine[Math.min(i + 1, spine.length - 1)], h - i).setY(cm)
}

export function placeFree(b, obj, pivot) {
  const src = cut(b.type)
  if (!profiles.has(src)) profiles.set(src, traceStem(src, obj.geometry, b.removed))
  const { base, align, scale } = profiles.get(src)
  const grip = stemPoint(b.type, b.depth + b.cut).applyQuaternion(obj.quaternion)
  obj.quaternion.multiply(align)
  obj.scale.setScalar(scale)
  obj.position.copy(pivot).sub(grip)
    .addScaledVector(base.clone().applyQuaternion(obj.quaternion), -scale)
}

// For an unwrapped hand bouquet the cut end itself is visible. Apply the
// same clipping plane to the camera, the selection pass and the shadow map.
export function trimPlane(b, obj) {
  const { base, axis, scale } = profiles.get(cut(b.type))
  const normal = axis.clone().applyQuaternion(obj.quaternion)
  const root = base.clone().multiplyScalar(scale).applyQuaternion(obj.quaternion).add(obj.position)
  return new T.Plane(normal, -normal.dot(root) - b.cut)
}

// Use the real folds as patterns. Each paper sheet receives independent
// lighting and can be removed without hiding the other sheets.
const templates = new WeakMap()
export function cutSheet(doc, indices, color, mat, ribbon) {
  const src = doc.chunks[0]
  const slices = src.slices.map(([part, n, t], i) => [
    part,
    n,
    t,
    indices.includes(i) ? -1 : 0,
  ])
  if (!templates.has(indices))
    templates.set(indices, fitOriginal(geometry({ ...src, slices }, [0]), doc, 0, indices))
  const g = templates.get(indices).clone()
  const pigment = new T.Color(color)
  const a = g.attributes.color.array
  for (let j = 0; j < a.length; j += 3) {
    const scale =
      (mat === 2 ? 0.74 : 1) * (0.9 + (0.11 * (a[j] + a[j + 1] + a[j + 2])) / 3)
    a[j] = pigment.r * scale
    a[j + 1] = pigment.g * scale
    a[j + 2] = pigment.b * scale
  }
  const m = material(doc, 0)
  if (mat === 1) {
    m.transparent = true
    m.opacity = 0.64
  }
  m.roughness = ribbon ? 0.4 : mat === 2 ? 0.95 : 0.73
  const mesh = new T.Mesh(g, m)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
