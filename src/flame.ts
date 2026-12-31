import * as T from 'three'
import { grain } from './finish'

// Three independently offset plumes. Flow through the continuous noise
// field breaks the tips into sparks and leaves the logs visible at the base.
export function flame(scene: T.Scene) {
  const time = { value: 0 }
  const fire = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms: { time, noiseMap: { value: grain.orm } },
      transparent: true,
      depthWrite: false,
      blending: T.NormalBlending,
      vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader: `
      varying vec2 st;
      uniform float time;
      uniform sampler2D noiseMap;
      float plume(float x,float height,float phase) {
        vec2 p=vec2(st.x-x,st.y/height);
        float t=time+phase;
        vec2 flow=p*vec2(.24,.18)-vec2(.016,.13)*t;
        float n=(texture2D(noiseMap,flow).g-.784)*5.;
        float flicker=sin(t*4.6)*.06+sin(t*7.)*.06;
        float y=p.y+.022;
        float sway=y*(.06*sin(6.*y-3.*t)+n*.32);
        float r=.16*sqrt(max(0.,1.-y))+.016;
        return (1.-smoothstep(.43,1.,abs(p.x+sway)/r+y*.69+n*.53+flicker))
          *smoothstep(.0,.19,y)*(1.-smoothstep(.55,1.,y));
      }
      void main(){
        float a=plume(.31,.68,1.)+plume(.51,1.1,0.)+plume(.7,.62,3.);
        vec3 color=mix(vec3(1.,.052,.001),vec3(1.,.45,.012),min(1.,a));
        gl_FragColor=vec4(color*(1.2+1.1*a),min(a*1.9,1.));
      }`,
    }),
  )
  scene.add(fire)
  return (phone: boolean, t: number) => {
    time.value = t
    fire.position.set(phone ? 531 : 993, phone ? -856 : -573, -250)
    fire.scale.set(phone ? 79 : 110, phone ? 63 : 104, 1)
  }
}
