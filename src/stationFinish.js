// One coat per face. Three 8-bit values encode roughness, metallic response
// and self-light. Adjacent machine parts can keep the same opaque draw call.
import * as T from '../vendor/three.module.min.js'
import {supply,tile9,sample9} from './alloy9.js'
const paints=new Map()
export function coat(rgb,rough,metal,glow=0){
 paints.set(rgb,[Math.round(rough*255),Math.round(metal*255),Math.round(glow*255)])
 return rgb
}
const enamel=[142,74,0],led=[96,21,255]
export const finishFor=rgb=>rgb>0xffffff?led:paints.get(rgb)||enamel

// A small repeating strip of rolled metal. R darkens the pigment, G varies
// abrasion, B exposes primer. All coordinates wrap, including long score marks.
// The same read-only texture belongs to the station and archive viewers.
let wear
function rollingMarks(){
 if(wear)return wear
 const n=128,bytes=new Uint8ClampedArray(n*n*4)
 let seed=12771
 const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216
 const index=(x,y)=>4*((x&127)+n*(y&127))
 for(let y=0;y<n;y++){
  const brushed=noise()*17,drip=10*Math.sin(y*.049087385)+7*Math.cos(y*.19634954)
  for(let x=0;x<n;x++){
   const k=index(x,y),grain=noise()-.5
   bytes[k]=219+grain*43+brushed+drip
   bytes[k+1]=130+grain*92-brushed+8*Math.sin(.24543693*x)
   bytes[k+2]=0
   bytes[k+3]=255
  }
 }
 for(let j=0;j<158;j++){
  const x=noise()*n,y=noise()*n,long=j%4===0
  const dx=long?1:noise()-.5,dy=long?noise()*.44-.22:noise()-.5
  const len=2+Math.floor(noise()*(long?34:10))
  for(let u=0;u<len;u++){
   if(noise()<.15)continue
   const X=Math.floor(x+dx*u),Y=Math.floor(y+dy*u)
   const k=index(X,Y),v=index(X,Y+1),weight=Math.sin(Math.PI*(u+.3)/len)
   bytes[k]-=43*weight;bytes[k+1]+=65*weight
   bytes[v]+=22*weight;bytes[v+2]=weight*(long?82:158)
  }
 }
 wear=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat)
 wear.name='Эос • прокат и следы ремонта'
 wear.wrapS=wear.wrapT=T.RepeatWrapping
 wear.magFilter=T.LinearFilter;wear.minFilter=T.LinearMipmapLinearFilter;wear.generateMipmaps=true
 wear.needsUpdate=true
 return wear
}
function rolledSurface(shader){
 supply(shader)
 shader.uniforms.uPanel9=this.userData.uPanel9
 shader.uniforms.uTrim9=this.userData.uTrim9
 shader.uniforms.stationWear={value:rollingMarks()}
 shader.uniforms.stationPower=this.userData.stationPower
 shader.vertexShader='varying vec3 vPressU; varying vec3 vPressV; attribute vec3 coat; varying vec3 vCoat; varying vec2 vRoll;\n'+shader.vertexShader.replace(
  '#include <color_vertex>',`#include <color_vertex>
   // Stored as sRGB bytes. Decode before interpolation.
   vColor.rgb *= vColor.rgb * (.305306 * vColor.rgb + .682171) + .012523;
   vCoat = coat;
   // Same box projection as deckKit. A scratched moving shutter keeps its UVs.
   vec3 shell9=abs(normal);
   bool east9=shell9.x>shell9.z;
   vec3 ex9=vec3(1.,0.,0.),ez9=vec3(0.,0.,1.);
   vPressU=normalMatrix*(east9?ez9:ex9);
   vPressV=normalMatrix*(shell9.y>max(shell9.x,shell9.z)?(east9?ex9:ez9):vec3(0.,1.,0.));
   vRoll = uv * 32.;`)
 shader.fragmentShader=sample9+'\nvarying vec3 vPressU; varying vec3 vPressV; uniform vec3 uTrim9; uniform vec3 uPanel9; uniform sampler2D stationWear; uniform float stationPower; varying vec3 vCoat; varying vec2 vRoll;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
    vec3 wear = texture2D(stationWear,vRoll).rgb;
    vec4 clad9=plate9(vRoll*vec2(.5,1.)*uPanel9.z,uPanel9.xy);
    vec2 emboss9=(clad9.rg-.502)*(1.-vCoat.z);
    float scuff = wear.b * (.045 + .13 * vCoat.y);
    float trim9=smoothstep(.57,.84,clad9.a);
    float bare9=1.-smoothstep(.23,.48,clad9.a);
    float shell9=smoothstep(.135,.32,vCoat.x);
    diffuseColor.rgb*=mix(1.,clamp(clad9.b*1.65,.21,1.56),.27+.54*shell9);
    diffuseColor.rgb=mix(diffuseColor.rgb,uTrim9*(.44+clad9.b*.65),trim9*shell9*.66);
    diffuseColor.rgb+=vec3(.132,.156,.168)*bare9*clad9.b;
    diffuseColor.rgb = diffuseColor.rgb * (.35 + .69*wear.r) + vec3(scuff);`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor = clamp(vCoat.x + .32*(wear.g-.5)-.111*bare9+.14*(.6-clad9.b),.14,.97);')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor = mix(vCoat.y,.69,bare9);')
  .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   normal=normalize(normal+.97*(vPressU*emboss9.x+vPressV*emboss9.y));
  `)
  .replace('#include <opaque_fragment>',`vec3 rail9=reflect(-normalize(vViewPosition),normal);
   float glint9=1.-smoothstep(.032,.16,abs(rail9.y-.32*rail9.x-.41));
   outgoingLight+=vec3(.14,.20,.25)*metalnessFactor*glint9*(.77-.54*roughnessFactor)*clad9.b;
   outgoingLight = mix(outgoingLight,stationPower*vColor.rgb,vCoat.z);
   #include <opaque_fragment>`)
}
const trim9=[0x58abac,0x93dafa,0xb35e6f,0xf3a646,0xe4b66b,0xf7a64e,0x849eac,0xc57839]
export function stationPattern(m,tile=6){
 const t=tile9(tile)
 m.userData.uPanel9={value:new T.Vector3(t.x,t.y,tile===6?1.77:tile===5?1.48:.76)}
 m.userData.uTrim9={value:new T.Color(trim9[tile])}
 return m
}
export function stationMaterial(tile=6){
 const m=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide})
 m.name='Эос • керамика, титан и арматура'
 m.userData.stationPower={value:1}
 m.onBeforeCompile=rolledSurface
 m.customProgramCacheKey=()=> 'eos-coat-9'
 return stationPattern(m,tile)
}
