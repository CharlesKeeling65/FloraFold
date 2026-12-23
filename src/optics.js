import * as T from 'three'

// A single depth-buffer pass for interactive previews. Units in the scene are centimetres.
export function optics(renderer) {
  const buffer = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1),
    type: T.HalfFloatType,
  })
  const post = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const uniforms = {
    colorMap: { value: buffer.texture },
    depthMap: { value: buffer.depthTexture },
    size: { value: new T.Vector2() },
    focus: { value: 100 },
    aperture: { value: 5.6 },
    lens: { value: 50 },
  }
  const shader = new T.ShaderMaterial({
    uniforms,
    vertexShader: `varying vec2 coord;
   void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 coord;
   uniform sampler2D colorMap,depthMap;
   uniform vec2 size;
   uniform float focus,lens,aperture;
   float dist(vec2 p){
    float z=texture2D(depthMap,p).x;
    return 250. / (500. - z*499.5);
   }
   void main(){
    float d=dist(coord);
    float circle=abs(d-focus)/d * lens*lens/(aperture*max(1.,focus*10.-lens));
    float radius=min(14.,circle*size.y/48.);
    vec3 col=texture2D(colorMap,coord).rgb;
    float weight=1.;
    if(radius>.4 && d<490.){
      for(int i=0;i<20;i++){
        float a=float(i)*2.39996;
        vec2 v=coord+vec2(cos(a),sin(a))*sqrt((float(i)+.5)/20.)*radius/size;
        float other=dist(v);
        float w=other+3.<d?0.:1.;
        col+=texture2D(colorMap,v).rgb*w;
        weight+=w;
      }
    }
    gl_FragColor=vec4(col/weight,1.);
    #include <colorspace_fragment>
   }`,
  })
  post.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader))
  return function paint(scene, cam, c) {
    if (!c.focus) {
      renderer.render(scene, cam)
      return
    }
    renderer.getDrawingBufferSize(uniforms.size.value)
    const { x, y } = uniforms.size.value
    buffer.setSize(x, y)
    uniforms.focus.value = c.focus
    uniforms.lens.value = c.lens
    uniforms.aperture.value = c.aperture
    renderer.setRenderTarget(buffer)
    try {
      renderer.render(scene, cam)
    } finally {
      renderer.setRenderTarget(null)
    }
    renderer.render(post, camera)
  }
}
