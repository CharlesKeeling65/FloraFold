import * as T from 'three'
import { layout } from './arrangements.js'

// Keep the same materials, optics and edge mask for the whole gesture.
// While the transport workers solve, estimate only the *change* in incident
// light since the last settled pose. A stationary grab is exactly neutral.
export function liveLight() {
  const lamp = new T.Vector3(...layout(1).lights[0].pos)
  const u = {
    litMix: { value: 1 },
    motionWeight: { value: 0 },
    oldHead: { value: new T.Vector3() },
    newHead: { value: new T.Vector3() },
    bloomRadius: { value: 4 },
    keyDir: { value: new T.Vector3() },
    previousNormal: { value: new T.Matrix3() },
  }
  const attributes = ['frontLight', 'rearLight']
  let subject,
    weight = 0
  function attach(mesh) {
    const g = mesh.geometry,
      mat = mesh.material
    if (mat.userData.grip) return
    for (const name of attributes)
      g.setAttribute('prev' + name, g.attributes[name].clone())
    const compile = mat.onBeforeCompile,
      key = mat.customProgramCacheKey()
    const held = (mat.userData.grip = { value: 0 })
    mat.customProgramCacheKey = () => key + '-live'
    mat.onBeforeCompile = (s, r) => {
      compile.call(mat, s, r)
      Object.assign(s.uniforms, u, { held })
      s.vertexShader =
        `
        attribute vec3 prevfrontLight,prevrearLight;
        uniform vec3 oldHead,newHead,keyDir;
        uniform mat3 previousNormal;
        uniform float held,litMix,bloomRadius,motionWeight;
        float obscured(vec3 delta){
          float t=dot(delta,keyDir);
          vec3 radial=delta-keyDir*t;
          float r=bloomRadius+.32*max(t,0.);
          return smoothstep(-.55*bloomRadius,bloomRadius,t)*exp(-dot(radial,radial)/(r*r))*bloomRadius/r;
        }
      ` +
        s.vertexShader
          .replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        vec3 front=mix(prevfrontLight,frontLight,litMix);
        vec3 rear=mix(prevrearLight,rearLight,litMix);
        if(motionWeight>0.){
          if(held>.5){
            vec3 n=normalize(mat3(modelMatrix)*normal);
            float change=clamp(dot(n-previousNormal*normal,keyDir),-1.2,1.2)*.11*motionWeight;
            front*=1.+change;
            rear*=1.-change;
          }else{
            vec3 world=(modelMatrix*vec4(position,1.)).xyz;
            float change=.145*motionWeight*(obscured(oldHead-world)-obscured(newHead-world));
            front*=1.+change;
            rear*=1.+change;
          }
        }
      `,
          )
          .replaceAll('frontLight*frontLight', 'front*front')
          .replaceAll('rearLight*rearLight', 'rear*rear')
    }
    mat.needsUpdate = true
  }
  function move(m, head, from) {
    if (subject !== m) reset()
    if (!from) return
    subject = m
    m.material.userData.grip.value = 1
    u.previousNormal.value.setFromMatrix4(new T.Matrix4().extractRotation(from))
    u.oldHead.value.copy(head.center).applyMatrix4(from)
    u.newHead.value.copy(head.center).applyMatrix4(m.matrixWorld)
    u.bloomRadius.value = head.radius * m.scale.x
    u.keyDir.value.copy(lamp).sub(u.newHead.value).normalize()
    weight = u.motionWeight.value = 1
  }
  function reset() {
    if (subject) subject.material.userData.grip.value = 0
    subject = null
    weight = u.motionWeight.value = 0
  }
  // Snapshot bytes once per solve, then blend on the GPU. Interrupted fades
  // resume from the currently displayed irradiance, never an outdated job.
  function save(g) {
    weight = u.motionWeight.value
    for (const name of attributes) {
      const cur = g.attributes[name],
        prev = g.attributes['prev' + name]
      const t = u.litMix.value
      if (t === 1) prev.array.set(cur.array)
      else
        for (let j = 0; j < cur.array.length; j++)
          prev.array[j] = Math.round(prev.array[j] * (1 - t) + cur.array[j] * t)
      prev.needsUpdate = true
    }
  }
  function present(t) {
    u.litMix.value = t
    if (subject) u.motionWeight.value = weight * (1 - t)
    if (t === 1) reset()
  }
  return { attach, move, save, present, reset }
}
