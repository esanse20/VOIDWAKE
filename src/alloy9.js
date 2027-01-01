import * as T from '../vendor/three.module.min.js'

// One immutable texture for the ship, bulkheads, shutters and equipment.
// Only the two coordinates of the chosen tile are material-specific.
const atlas=new T.Texture(),ready={value:0}
atlas.name='Эос · восемь поверхностей обшивки'
atlas.flipY=false
if(typeof Image!=='undefined'){
 const img=new Image()
 img.decoding='async'
 img.onload=()=>{atlas.image=img;atlas.needsUpdate=true;ready.value=1}
 img.src=new URL('../assets/plates/alloys9.png',import.meta.url).href
}
export function supply(shader){
 shader.uniforms.uLining={value:atlas}
 shader.uniforms.uLiningReady=ready
}
export const tile9=(n)=>new T.Vector2((n%2)*.5,Math.floor(n/2)*.25)
export const sample9=`
 uniform sampler2D uLining;
 uniform float uLiningReady;
 vec4 plate9(vec2 coord,vec2 cell){
  vec2 size=vec2(.4921875,.2421875);
  vec2 uv=cell+vec2(.00390625)+fract(coord)*size;
  // Derivatives of unwrapped coordinates avoid the darkest mip at a join.
  vec4 p=textureGrad(uLining,uv,dFdx(coord)*size,dFdy(coord)*size);
  return mix(vec4(.502,.502,.624,.502),p,uLiningReady);
 }`
