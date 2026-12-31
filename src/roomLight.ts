import * as T from 'three'
import { grain } from './finish'
import type { Layout } from './pose'

// The furniture is painted in perspective, while the moving cast is
// orthographic. Reflect the live color buffer about each floor contact line
// in plate coordinates. This keeps the feet attached as they move in depth.
export function roomLight(renderer: T.WebGLRenderer) {
  const hdr = renderer.extensions.has('EXT_color_buffer_float')
  const target = new T.WebGLRenderTarget(1, 1, {
    type: hdr ? T.HalfFloatType : T.UnsignedByteType,
    depthTexture: new T.DepthTexture(1, 1),
    samples: 0,
  })
  const uniforms = {
    frame: { value: target.texture },
    depth: { value: target.depthTexture },
    normals: { value: grain.normal },
    surface: { value: grain.orm },
    bounds: { value: new T.Vector4() },
    soften: { value: new T.Vector2() },
    texel: { value: new T.Vector2() },
    kitty: { value: new T.Vector2() },
    walker: { value: new T.Vector2() },
    night: { value: 0 },
    clock: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    depthWrite: false,
    depthTest: false,
    vertexShader: `
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      varying vec2 coord;
      uniform sampler2D frame, depth, normals, surface;
      uniform vec4 bounds;
      uniform vec2 texel, soften, kitty, walker;
      uniform float night, clock;

      // Short-range depth occlusion where limbs, hair and clothes meet.
      float occlusion(float z) {
        float sum = 0.;
        for(int i=0;i<8;i++){
          float a=float(i)*2.4;
          vec2 offset=vec2(cos(a),sin(a))*(3.+float(i)*1.2);
          float dz=(z-texture2D(depth,coord+texel*offset).r)*3999.;
          sum+=smoothstep(2.,12.,dz)*(1.-smoothstep(20.,78.,dz));
        }
        return 1.-sum*.057;
      }
      vec4 mirror(vec2 p,bool phone) {
        float floorY=phone ? 1046. : 786.;
        float halfWidth=phone ? 263.+.41*(p.y-floorY) : 400.+.95*(p.y-floorY);
        float wood=smoothstep(halfWidth-8.,halfWidth+6.,abs(p.x-(phone?397.:808.)));
        if(phone && p.y>1312.) wood=1.;
        float ground=floorY;
        ground=mix(ground,walker.y,1.-smoothstep(68.,115.,abs(p.x-walker.x)));
        ground=mix(ground,kitty.y,1.-smoothstep(70.,112.,abs(p.x-kitty.x)));
        float d=p.y-ground;
        if(d<0. || d>172. || wood==0.) return vec4(0.);
        vec2 uv=p*vec2(.0018,.015);
        vec2 slope=texture2D(normals,uv).rg*2.-1.;
        float rough=texture2D(surface,uv).g;
        vec2 source=coord+vec2(0.,2.*d*texel.y);
        vec2 blur=texel*(2.+d*.13)*rough;
        source+=slope*blur*1.7;
        vec4 reflection=texture2D(frame,source)*.4;
        reflection+=.15*(texture2D(frame,source+blur)+texture2D(frame,source-blur)
            +texture2D(frame,source+vec2(-blur.x,blur.y))+texture2D(frame,source+vec2(blur.x,-blur.y)));
        return reflection*(.25-.18*rough)*wood*(1.-smoothstep(0.,172.,d));
      }
      void main() {
        vec2 p=vec2(coord.x,1.-coord.y)*bounds.xy+bounds.zw;
        bool phone=bounds.x<900.;
        vec4 col=texture2D(frame,coord);
        // A small tent filter softens stair steps when the GPU budget
        // rules out multisampling. The frame is premultiplied here.
        if(soften.x>0. && (phone || p.x<1170.)) {
          col=.25*(texture2D(frame,coord+soften)+texture2D(frame,coord-soften)
            +texture2D(frame,coord+vec2(soften.x,-soften.y))
            +texture2D(frame,coord+vec2(-soften.x,soften.y)));
        }
        if(col.a>.001){
          float z=texture2D(depth,coord).r;
          if(z<.99) col.rgb*=occlusion(z);
        }
        if(p.y>(phone ? 1046. : 786.) && col.a<1.) {
          col+=(1.-col.a)*mirror(p,phone);
        }
        // The transparent output composites over the display-referred room art.
        if(col.a>.001) col.rgb/=col.a;
        gl_FragColor=col;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        // Gentle moving pools of window light, diffused by the tree outside.
        vec2 sunUv=p*vec2(.00065,.00095)+.022*vec2(sin(clock*.51),cos(clock*.38));
        float dapples=texture2D(surface,sunUv).g;
        float band=1.-smoothstep(0.,480.,abs(p.x-.92*p.y+180.));
        float scatter=band*smoothstep(.715,.88,dapples)*.082*(1.-night*.78);
        scatter*=smoothstep(0.,.12,coord.y)*(1.-smoothstep(.86,1.,coord.y));
        float opacity=col.a + scatter*(1.-col.a);
        vec3 glow=mix(vec3(1.,.88,.53),vec3(.64,.73,1.),night);
        gl_FragColor=vec4(gl_FragColor.rgb*col.a+glow*scatter*(1.-col.a),opacity);
      }`,
  })
  const screen = new T.Mesh(new T.PlaneGeometry(2, 2), material)
  screen.frustumCulled = false
  const camera = new T.OrthographicCamera()
  return {
    resize(room: Layout, w: number, h: number, scaleY: number, top: number, economy: boolean) {
      target.samples =
        !economy &&
        w * h < 1100000 &&
        w >= renderer.domElement.clientWidth &&
        w < 1.35 * renderer.domElement.clientWidth
          ? Math.min(4, renderer.capabilities.maxSamples)
          : 0
      const radius = !target.samples && w < 1.35 * renderer.domElement.clientWidth ? 0.2 : 0
      uniforms.soften.value.set(radius / w, radius / h)
      target.setSize(w, h)
      uniforms.bounds.value.set(room.width, h / scaleY, 0, -top / scaleY)
      uniforms.texel.value.set(1 / room.width, scaleY / h)
    },
    render(
      scene: T.Scene,
      view: T.Camera,
      t: number,
      dusk: number,
      cat: { x: number; y: number },
      x: number,
      y: number,
    ) {
      uniforms.kitty.value.set(cat.x, cat.y)
      uniforms.walker.value.set(x, y)
      uniforms.clock.value = t
      uniforms.night.value = dusk
      renderer.setRenderTarget(target)
      renderer.render(scene, view)
      renderer.setRenderTarget(null)
      renderer.render(screen, camera)
    },
    dispose() {
      target.dispose()
      screen.geometry.dispose()
      material.dispose()
      grain.normal.dispose()
      grain.orm.dispose()
    },
  }
}
