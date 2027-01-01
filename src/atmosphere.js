import * as T from '../vendor/three.module.min.js'
import {random} from './map.js'
// The matte is always a distant layer. The near girders and shafts are actual
// geometry in deckVista. Cover a wide viewport without distorting a planet.
export function orbit(i){
 const bg=document.createElement('canvas')
 bg.width=96;bg.height=54
 const c=bg.getContext('2d')
 c.fillStyle=['#06202b','#142d42','#241c2a','#34170f','#231a2e'][i]
 c.fillRect(0,0,96,54)
 const map=new T.CanvasTexture(bg)
 map.colorSpace=T.SRGBColorSpace
 map.generateMipmaps=false
 map.minFilter=T.LinearFilter
 const img=new Image()
 img.decoding='async'
 img.onload=()=>{
  // Chrome allocates immutable WebGL2 storage. A cold draw may already
  // have uploaded the small preview. Reallocate before resizing it.
  map.dispose();map.image=img;map.needsUpdate=true
 }
 img.src=new URL('../assets/art/orbit'+i+'.webp',import.meta.url).href
 return map
}
export function fitOrbit(tex,aspect,p,reduced){
 const a=tex.image.width/tex.image.height
 const x=.94*Math.min(1,aspect/a),y=.94*Math.min(1,a/aspect)
 tex.repeat.set(x,y)
 tex.offset.set(.5-.5*x+(reduced?0:Math.tanh(p.x*.029)*.028),.5-.5*y-(reduced?0:Math.tanh(p.z*.029)*.028))
}
const vertex=`
 uniform float seconds;
 uniform float pitch;
 uniform float strength;
 attribute vec3 flow;
 varying float level;
 void main(){
   float cycle=fract(flow.y+seconds*flow.x);
   float swing=seconds*.48+flow.z*6.28;
   vec3 drift=vec3(sin(swing)*.47+flow.x*cycle,cycle*pitch,cos(swing*1.31)*.39);
   vec4 p=modelViewMatrix*vec4(position+drift,1.);
   level=sin(cycle*3.14159)*strength*(.21+flow.z*.58);
   level*=smoothstep(3.,10.,-p.z);
   gl_Position=projectionMatrix*p;
   gl_PointSize=clamp((31.+flow.z*89.)/max(-p.z,1.),1.,9.);
 }`
const fragment=`
 uniform vec3 tone;
 varying float level;
 void main(){
   vec2 p=gl_PointCoord*2.-1.;
   float d=max(0.,1.-dot(p,p));
   gl_FragColor=vec4(tone,level*d*d);
   #include <colorspace_fragment>
 }`
export function flowMaterial(uniforms={}){
 return new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
}
export function currents(group,s){
 const i=s.sector,rand=random([s.run.seed,s.run.node.id,'silt'])
 const pts=[],flow=[]
 const floor=s.world?.tiles||[{x:0,z:0,y:0,gx:0,gz:0}]
 for(const v of floor){
  const n=s.world?(v.hidden?19:14):186
  for(let j=0;j<n;j++){
   const dx=(rand()-.5)*(s.world?6:2*s.w),dz=(rand()-.5)*(s.world?6:2*s.h)
   pts.push(v.x+dx,v.y+dx*v.gx+dz*v.gz+(i===1?4.8:.16),v.z+dz)
   flow.push((.47+.63*rand())*[.09,.22,.115,.39,.069][i],rand(),rand()**2)
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(pts,3))
 geom.setAttribute('flow',new T.Float32BufferAttribute(flow,3))
 const uniforms={seconds:{value:0},pitch:{value:i===1?-4.5:4.7},tone:{value:new T.Color([0x89b8c2,0xa0e6ff,0xd584cf,0xff9a52,0xd49dff][i])},strength:{value:.78}}
 const material=flowMaterial(uniforms)
 const points=new T.Points(geom,material);group.add(points)
 return (t,q,reduced,busy=0)=>{
   points.visible=q>0&&!reduced
   uniforms.seconds.value=t;uniforms.strength.value=(s.peaceful?.95:.64)*(q===2?1:.79)*(1-.83*busy)
 }
}
