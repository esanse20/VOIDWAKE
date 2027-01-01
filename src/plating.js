import * as T from '../vendor/three.module.min.js'
import {sectors} from '../data/world.js'
// Decode once. Geometry UVs, not the shared textures, set the repetition on small arenas.
const cache=new Map()
function load(index,pack){
 const c=document.createElement('canvas');c.width=c.height=2
 const b=c.getContext('2d')
 b.fillStyle=pack===2?'#8080ff':pack?'#f0bdbf':'#'+sectors[index][3].toString(16).padStart(6,'0')
 b.fillRect(0,0,2,2)
 const t=new T.CanvasTexture(c)
 t.colorSpace=pack?T.NoColorSpace:T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=pack?2:4
 // Keep the 8 m panels in place after the toroidal offset at encoding.
 // Source (0,0) moved to (992,992), image uploads use flipY.
 t.offset.set(-32/1024,32/1024)
 const img=new Image()
 img.decoding='async'
 img.onload=()=>{
  // Chrome allocates immutable WebGL2 storage. A cold draw may already
  // have uploaded the small preview. Reallocate before resizing it.
  t.dispose();t.image=img;t.needsUpdate=true
 }
 img.src=new URL('../assets/plates/'+(pack===2?'normal':pack?'surface':'deck')+index+'.webp',import.meta.url).href
 return t
}
export function pair(i){
 if(!cache.has(i))cache.set(i,[load(i,0),load(i,1),load(i,2)])
 return cache.get(i)
}
export function preheat(){
 let index=0
 function next(){
  pair(index++)
  if(index<5)setTimeout(next,180)
 }
 if('requestIdleCallback' in window)requestIdleCallback(next,{timeout:450})
 else setTimeout(next,80)
}
// Analytic environment reflection from overhead service strips. Uses the
// existing normal/metal maps, without another scene or an offscreen camera.
export const probe={value:.6}
export function decking(i){
 const [map,response,normalMap]=pair(i)
 const m=new T.MeshStandardMaterial({
  color:0xe1e7eb,map,normalMap,normalScale:new T.Vector2(.82,.82),
  roughnessMap:response,roughness:[.855,.695,.76,.854,.73][i],
  metalnessMap:response,metalness:[.53,.39,.39,.64,.56][i]
 })
 m.onBeforeCompile=shader=>{
  shader.uniforms.deckProbe=probe
  shader.fragmentShader='uniform float deckProbe;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   if(deckProbe>0.){
    vec3 bounced=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float line=smoothstep(.72,.975,cos(14.*bounced.x+1.4*bounced.z));
    float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.);
    outgoingLight+=vec3(.21,.41,.52)*line*deckProbe*(.043+edge)*metalnessFactor;
   }
   #include <opaque_fragment>`)
 }
 return m
}
export function landing(w,h){
 const p=new T.PlaneGeometry(2*w,2*h),uv=p.attributes.uv
 for(let j=0;j<uv.count;j++)uv.setXY(j,w/4*uv.getX(j),h/4*uv.getY(j))
 return p
}
