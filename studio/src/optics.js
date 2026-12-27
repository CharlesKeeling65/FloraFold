import * as T from 'three'

// Reference studio exposure: f/5.6, 1/125 s, ISO 100.
export function meter(c) {
  const speed = 125 * (c.iso / 100) * (5.6 / c.aperture) ** 2
  return {
    shutter: c.manual ? c.shutter : Math.round(speed / 2 ** c.ev),
    gain: c.manual ? speed / c.shutter : 2 ** c.ev,
  }
}

export function optics(renderer, mask) {
  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    samples: 4,
    type: renderer.extensions.has('EXT_color_buffer_float')
      ? T.HalfFloatType
      : T.UnsignedByteType,
  })
  const post = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    enhanced: { value: 1 },
    isolate: { value: false },
    matte: { value: new T.Color() },
    apertureBlades: { value: 9 },
    colorMap: { value: buffer.texture },
    depthMap: { value: buffer.depthTexture },
    mask: { value: mask },
    size: { value: new T.Vector2() },
    focus: { value: 0 },
    scale: { value: 1 },
    gain: { value: 1 },
    grain: { value: 0 },
    slot: { value: 0 },
    pixelRatio: { value: 1 },
  }
  const shader = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 coord;
 uniform sampler2D colorMap,depthMap,mask;
 uniform vec2 size;
 uniform float enhanced,apertureBlades;
 uniform bool isolate;
 uniform vec3 matte;
 ${T.ShaderChunk.tonemapping_pars_fragment}
 uniform float focus,scale,gain,grain,slot,pixelRatio;
 float dist(vec2 p){
   return 250. / (500. - texture2D(depthMap,p).r*499.5);
 }
 float matchBranch(vec2 p){ return 1.-step(.5,abs(texture2D(mask,p).r*255.-slot)); }
 float hash(vec2 p){
  vec3 p3=fract(vec3(p.xyx)*.1031);
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
 }
 // Signed thin-lens circle of confusion radius, in image pixels.
 float coc(float d){return clamp((d-focus)/d*scale,-24.,24.);}
 vec3 develop(vec3 c){
  // Compress the shoulder, preserving shadow contrast.
  c=max(vec3(0.),c);
  vec3 t=max(c-.56,0.);
  return min(c,.56)+.44*t/(t+.44);
 }
 void main(){
  vec4 source=texture2D(colorMap,coord);
  // Approximate the finite pixel footprint with a small, normalized tent.
  // Use premultiplied color so thin stems against a matte keep their color.
  if(enhanced>.5 && source.a>0.){
    vec2 s=vec2(.56)/size;
    vec4 corners=texture2D(colorMap,coord+s)+texture2D(colorMap,coord-s)+
                 texture2D(colorMap,coord+vec2(s.x,-s.y))+texture2D(colorMap,coord+vec2(-s.x,s.y));
    source=mix(source,corners*.25,smoothstep(420.,1250.,size.y)*.76);
  }
  float coverage=source.a;
  vec3 col=source.rgb;
  // Resolve rare non-finite samples on subpixel triangles before gathering.
  if(any(isnan(col))||any(isinf(col)))col=texture2D(colorMap,coord+vec2(1./size.x,0.)).rgb;
  if(focus>0.){
   float d=dist(coord),radius=abs(coc(d));
   if(d<499. && radius>.48){
    float weight=1.;
    for(int i=0;i<48;i++){
     float a=float(i)*2.399963;
     float r=sqrt((float(i)+.5)/48.)*radius;
     if(enhanced>.5){
       float angle=3.14159265/apertureBlades;
       r*=cos(angle)/cos(mod(a,2.*angle)-angle);
     }
     vec2 v=coord+vec2(cos(a),sin(a))*r/size;
     float other=dist(v);
     float spread=abs(coc(other));
     float nearW=smoothstep(r-.7,r+.7,spread);
     float w=other<d-1. ? nearW : 1.;
     vec4 sampleColor=texture2D(colorMap,v);
     col+=sampleColor.rgb*w;
     coverage+=sampleColor.a*w;
     weight+=w;
    }
    col/=weight;coverage/=weight;
   }
  }
  vec2 off=coord-.5;
  col/=max(.001,coverage);
  if(enhanced>.5)col=NeutralToneMapping(col*gain);
  else col=develop(col*gain*(1.-.22*dot(off,off)));
  col+=(hash(gl_FragCoord.xy)-.5)*grain*sqrt(col);
  if(!isolate)col=mix(matte,col,coverage);
  if(slot>0.){
    float mid=matchBranch(coord), edge=0.;
    for(int i=0;i<12;i++){
      float a=float(i)*.523599;
      vec2 dir=vec2(cos(a),sin(a))*pixelRatio/size;
      edge=max(edge,abs(mid-matchBranch(coord+dir*1.65)));
    }
    col=mix(col,mid>.5?vec3(.89,.97,1.):vec3(.005,.24,1.),edge*(mid>.5?.70:.96));
  }
  gl_FragColor=vec4(col,isolate?clamp(coverage,0.,1.):1.);
  #include <colorspace_fragment>
  // The WebGL canvas is premultiplied. Preserve antialiasing and the
  // optical coverage of defocused edges without baking the background.
  if(isolate)gl_FragColor.rgb=clamp(gl_FragColor.rgb,0.,1.)*gl_FragColor.a;
 }`,
  })
  post.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  uniforms.toneMappingExposure = { value: 1 }
  let lastLight
  function paint(
    scene,
    cam,
    c,
    slot,
    ratio,
    changed,
    quality,
    doc,
    isolate = false,
  ) {
    renderer.getDrawingBufferSize(uniforms.size.value)
    const { x, y } = uniforms.size.value
    buffer.setSize(x, y)
    uniforms.matte.value.set(c.bg)
    uniforms.isolate.value = isolate
    uniforms.enhanced.value = Number(quality)
    uniforms.apertureBlades.value = doc?.blades || 9
    uniforms.slot.value = slot
    uniforms.pixelRatio.value = ratio
    uniforms.focus.value = c.focus
    // The scene uses cm and lens specifications use mm. Match the effective
    // sensor height to the live frustum, including narrow-screen framing.
    // The archived scenes have 0.1 m per Blender unit. Cycles evaluates
    // the lens in scene units, while real-size photography uses cm.
    const mmPerCm = doc && c.nativeDOF ? 100 : 10
    uniforms.scale.value =
      (c.lens * y) /
      (4 *
        Math.tan((cam.fov * Math.PI) / 360) *
        c.aperture *
        Math.max(1, c.focus * mmPerCm - c.lens))
    // Small metering offsets measured from the original reference setups.
    const balance =
      quality && doc ? { 1: 0.075, 4: -0.025, 5: -0.06 }[doc.num] : 0
    uniforms.gain.value = meter(c).gain * 2 ** balance
    uniforms.grain.value = 0.007 * Math.sqrt(c.iso / 100)
    const light = c.light + c.bg
    if (changed || light !== lastLight) {
      renderer.setRenderTarget(buffer)
      try {
        renderer.render(scene, cam)
      } finally {
        renderer.setRenderTarget(null)
      }
      lastLight = light
    }
    renderer.render(post, camera)
  }
  paint.release = () => {
    buffer.setSize(1, 1)
    lastLight = undefined
  }
  return paint
}
