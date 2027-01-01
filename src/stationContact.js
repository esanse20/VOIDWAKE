// Soft contact under the rim, sill and bolted instruments. One thin band of
// colour per contact, with no full-floor transparent layer or shadow texture.
import * as T from '../vendor/three.module.min.js'
import {cutaway} from './deckKit.js'
export function contacts(stat,pilot){
 const positions=[],rgba=[]
 function point(p,a){
  positions.push(...p)
  rgba.push(255,255,255,Math.round(a*255))
 }
 function strip(P,length,width,depth=.68,offset=.025){
  const u=length*.5
  const p=P(-u,.018,offset),q=P(u,.018,offset)
  const s=P(-u,.018,offset+width),t=P(u,.018,offset+width)
  point(p,depth);point(q,depth);point(s,0)
  point(s,0);point(q,depth);point(t,0)
 }
 function pad(x,y,z,r,d=r,a=.83){
  const middle=[x,y+.021,z]
  const at=t=>[x+Math.sin(t)*r,y+.021,z+Math.cos(t)*d]
  let before=at(0)
  for(let j=1;j<=12;j++){
   const next=at(Math.PI*j/6)
   point(middle,a);point(before,0);point(next,0)
   before=next
  }
 }
 function finish(){
  if(!positions.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Uint8BufferAttribute(rgba,4,true))
  const m=new T.MeshBasicMaterial({color:0x00040b,vertexColors:true,transparent:true,side:T.DoubleSide,depthWrite:false})
  m.forceSinglePass=true
  cutaway(m,pilot)
  const mesh=new T.Mesh(g,m)
  mesh.name='Контактные тени палубы'
  mesh.renderOrder=-2
  stat.add(mesh)
 }
 return {strip,pad,finish}
}

// A narrow pressure window uses a single front-facing pane. Specular light
// and actual geometry behind it remain visible, even against a darker sky.
export function windows(stat,pilot){
 const positions=[],colour=[]
 const cool=new T.Color(0x58959e),pale=new T.Color(0xd0e6e1)
 function point(p,glint){
  const c=glint?pale:cool
  positions.push(...p);colour.push(c.r,c.g,c.b,glint?.294:.19)
 }
 function add(F,l,r,y,h,d){
  const x=l+(r-l)*.364
  const top=(h-y)*.388
  const pairs=[[l,l],[x-.17,x-.17+top],[x+.059,x+.059+top],[r,r]]
  for(let j=0;j<3;j++){
   const [s,t]=pairs[j],[u,v]=pairs[j+1]
   const a=F.p(s,y,d),b=F.p(u,y,d),c=F.p(v,h,d),e=F.p(t,h,d)
   const light=j===1
   point(a,light);point(b,light);point(c,light)
   point(a,light);point(c,light);point(e,light)
  }
 }
 function finish(){
  if(!positions.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(colour,4))
  g.computeVertexNormals()
  const m=new T.MeshStandardMaterial({vertexColors:true,transparent:true,roughness:.183,
   metalness:.18,depthWrite:false,side:T.DoubleSide})
  m.forceSinglePass=true
  cutaway(m,pilot)
  const mesh=new T.Mesh(g,m)
  mesh.name='Обзорные стёкла';stat.add(mesh)
 }
 return {add,finish}
}
