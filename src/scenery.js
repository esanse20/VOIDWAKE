import {inside,arenaHull} from './interior.js'
import {displayWeapon} from './hero.js'
import {perimeter} from './perimeter.js'
import {lightRig} from './lightRig.js'
import {orbit,fitOrbit,currents} from './atmosphere.js'
import {decking,landing,pair} from './plating.js'
import {buildDecks} from './decks.js'
import {landmarks} from './landmarks.js'
import {goals} from './stationGoals.js'
import {ward} from './ward.js'
import {biome,customObstacle as decorateObstacle} from './biomes.js'
import * as T from '../vendor/three.module.min.js'
import {mergeGeometries} from '../vendor/BufferGeometryUtils.js'
import {sectors} from '../data/world.js'
import {random} from './map.js'
const {sin,cos,PI}=Math,tau=2*PI,V=T.Vector3
function paint(size,draw){
 const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const maps={}
export function disc(soft=false){
 const key=soft?'light':'shadow'
 return maps[key]??=paint(128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [x,a] of soft?[[0,1],[.12,.64],[.46,.125],[1,0]]:[[0,.96],[.41,.7],[.78,.19],[1,0]])g.addColorStop(x,'rgba(255,255,255,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
function sky(i){
 return maps['sky'+i]??=orbit(i)
}
// One small operation per idle slot on the route screen. Interior surfaces
// use the same texture objects as the scene. The synchronous path stays valid
// when a player enters immediately or the browser never schedules idle work.
export function* sectorTextures(i){
 const surfaces=pair(i)
 for(const texture of surfaces){
  // Decode the compressed surface before upload.
  const source=texture.image
  if(source.decode)source.decode().catch(()=>{})
 }
 // Exterior sky panoramas are only needed in the historical viewer.
 yield null
 for(const map of surfaces)if(map.image.width>2)yield map
}
export function batch(parent){
 const groups=new Map()
 function piece(mat,geo,x,y,z,rx=0,ry=0,rz=0){
  if(geo.index)geo=geo.toNonIndexed()
  if(rx)geo.rotateX(rx)
  if(rz)geo.rotateZ(rz)
  if(ry)geo.rotateY(ry)
  if(x||y||z)geo.translate(x,y,z)
  if(!groups.has(mat))groups.set(mat,[])
  groups.get(mat).push(geo)
 }
 return {piece,box:(m,x,y,z,w,h,d,...args)=>piece(m,new T.BoxGeometry(w,h,d),x,y,z,...args),
 cyl:(m,x,y,z,r,h,s=12,top=r,...args)=>piece(m,new T.CylinderGeometry(top,r,h,s),x,y,z,...args),
 arc:(m,x,y,z,r,d,rx=0,ry=0,rz=0,span=tau)=>piece(m,new T.TorusGeometry(r,d,7,48,span),x,y,z,rx,ry,rz),
 pipe:(m,points,r)=>piece(m,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new V(...p))),Math.max(8,points.length*3),r,6),0,0,0),
 end(){for(const [mat,geos] of groups){const mesh=new T.Mesh(mergeGeometries(geos),mat);parent.add(mesh)}groups.clear()}}
}
export function environment(root,s){
 if(s.world?.complex)return inside(root,s,batch,disc)
 const {w,h,obstacles,layout,sector:i}=s,rand=random([i,layout,s.run.seed]),[,,accent,base,air]=sectors[i]
 const back=s.world?sky(i):null;root.background=back||new T.Color(0x040a12)
 const stat=new T.Group();root.add(stat)
 const material=(color,roughness=.45,metalness=.35,extra)=>new T.MeshStandardMaterial({color,roughness,metalness,...extra})
 const lit=(color,opacity=1)=>new T.MeshBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:opacity===1})
 const wall=material(base,.49,.5),steel=material(0x536575,.29,.68),dark=material(0x111921,.52,.45),white=material(i===3?0xaf5e33:0xc2cec9,.32,.43),gold=material(0xcf7336,.38,.54),lamp=lit(accent),alert=lit(0xff773f),strip=lit(0xffe6ad),glass=material(accent,.24,.14,{transparent:true,opacity:.32,depthWrite:false}),stripe=lit(0xe5e8ca,.55)
 const {piece,box,cyl,pipe,arc,end}=batch(stat)
 const lights=[],animated=[],faders=[]
 function glow(x,y,z,color,size){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:disc(true),color,transparent:true,opacity:.56,blending:T.AdditiveBlending,depthWrite:false,fog:false}))
  sprite.scale.setScalar(size);sprite.position.set(x,y,z);stat.add(sprite);lights.push(sprite);return sprite
 }
 const floor=decking(i)
 if(!s.world){
 piece(floor,landing(w,h),0,0,0,-PI/2)
 box(dark,0,-.52,0,2*w+1,1,2*h+1)
 }
 const shadow=new T.MeshBasicMaterial({color:0x010409,transparent:true,map:disc(),opacity:.96,depthWrite:false})
 function ao(x,z,r,d=r){piece(shadow,new T.PlaneGeometry(r,d),x,.018,z,-PI/2)}
 function line(m,x,z,a,b,rot=0,y=.011){piece(m,new T.PlaneGeometry(a,b),x,y,z,-PI/2,rot)}
 let portTint
 if(s.world){
  const ctx={s,i,w,h,stat,box,cyl,pipe,arc,piece,glow,ao,animated,material,lit,accent,lamp,wall,dark,white,steel,gold,alert,glass,rand,obstacles,layout,batch,floor,stripe,strip,faders}
  buildDecks(ctx);landmarks(ctx);portTint=ctx.portTint
 }else{
  arenaHull(stat,s,animated)
  perimeter({s,i,w,h,stat,ao,animated,glow})
 }
 function obstacle(o,j){
  if(o.fixture)return
  const {x,z,r}=o
  ao(x,z,r*4,r*3.4)
  const holder=new T.Group();holder.position.set(x,0,z);stat.add(holder)
  const H=decorateObstacle({s,stat,animated,i,j,o,holder,accent})
  faders.push({holder,x,z,r,H})
 }
 obstacles.forEach(obstacle)
 if(s.kind==='vault'){
  // A floor projector occupies the interaction point. The rotating model
  // is the actual reward. Tuck it into the deck when walked behind or taken.
  const pad=s.terminal.z
  cyl(dark,0,.018,pad,1.11,.07,12)
  cyl(steel,0,.056,pad,.91,.032,12)
  cyl(wall,0,.079,pad,.79,.023,12)
  for(let j=0;j<12;j++){
   const a=tau*j/12
   box(j%3?lamp:gold,.96*sin(a),.068,pad+.96*cos(a),.22,.029,.061,0,a)
  }
  const rack=new T.Group()
  rack.name='Капсула архива';stat.add(rack)
  rack.position.set(0,1.72,pad-.74)
  if(s.gift.id){
   const gun=displayWeapon(s.gift.id)
   gun.name=s.gift.id
   gun.rotation.y+=.41;gun.rotation.z=-.29
   rack.add(gun)
  }else{
   const token=batch(rack)
   token.box(steel,0,0,0,.92,1.21,.38,0,.42)
   token.box(gold,0,.04,0,1.11,.68,.26,0,.42)
   token.box(dark,.084,.05,.18,.72,1.15,.095,0,.42)
   for(let j=0;j<4;j++)token.box(j<3?lamp:gold,.112,.32-j*.16,.243,.53-j*.052,.064,.03,0,.42)
   for(const h of [-1,1])token.box(steel,0,h*.53,0,1.08,.22,.52,0,.42)
   token.end()
  }
  const glassLine=lit(accent,.74),bronzeLine=lit(0xffaf69,.71)
  for(const q of [1.24,1.51,1.72]){
   const g=new T.Group();rack.add(g)
   const b=batch(g);b.arc(q===1.51?glassLine:bronzeLine,0,0,0,q,.032,.16,0,.2,4.84)
   b.end();animated.push((t,p,dt,reduced)=>{
    const phase=reduced?1.54:t
    g.rotation.y=.35+.15*sin(phase*.4);g.rotation.z=(q>1.33?1:-1)*phase*.52*q
   })
  }
  animated.push((t,p,dt,reduced)=>{
   // The centre of the model sits 74 cm behind its floor switch.
   // Reserve clear space across the torso as well as the centre ray.
   const behind=pad-p.z
   const near=Math.max(0,1-Math.max(0,Math.abs(p.x+.44*(behind-.74))-.63)/1.52)
   const overlap=Math.max(0,Math.min(1,(behind+.68)*1.44,(4.9-behind)*.88))
   const rise=s.complete?0:1-near*overlap
   rack.visible=rise>.02
   rack.position.y=.075+rise*(1.67+(reduced?0:.087*sin(t*2.35)))
   rack.scale.setScalar(rise)
  })
 }
 if(!s.world&&s.secret){const {x,z}=s.secret;arc(lit(0xe299ff),x,1.25,z,.86,.033,0,Math.PI/2);box(gold,x,.4,z,.47,.77,.42);box(lamp,x,.8,z,.41,.09,.4);glow(x,.95,z,accent,1.5)}
 goals({s,i,stat,animated,ao})
 if(!s.world&&s.run.classicDecks&&(i||s.kind!=="vault"))(i?biome:ward)({s,i,w,h,stat,box,cyl,pipe,arc,piece,glow,ao,animated,material,lit,accent,lamp,wall,dark,white,steel,gold,alert,glass,rand,obstacles,layout,batch})
 end()
 const dust=currents(stat,s)
 const rig=lightRig(root,stat,s,portTint||accent),{key}=rig
 for(const o of stat.children)if(o.material===floor)o.receiveShadow=true
 for(const {holder} of faders)holder.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.castShadow=true})
 return {update(t,p,cam,quality,dt,reduced=false,fx=quality){
  const busy=Math.min(1,Math.max(0,(s.warns.length*4+s.effects.length+s.bullets.length*.68+s.enemies.length-6)/23))
  rig.update(t,p,quality,dt,reduced,busy)
  dust(t,Math.min(quality,fx),reduced,busy)
  if(back)fitOrbit(back,cam.aspect,p,reduced)
  lamp.color.set(accent)
  lights.forEach((v,j)=>v.material.opacity=(.49+(reduced?0:.075*sin(t*1.41+j)))*(1-.32*busy))
  for(const o of faders){
   const v=cam.position,dx=v.x-p.x,dz=v.z-p.z,ratio=((o.x-p.x)*dx+(o.z-p.z)*dz)/(dx*dx+dz*dz)
   const mask=ratio>0&&ratio*v.y<o.H+.85&&Math.hypot(o.x-p.x-dx*ratio,o.z-p.z-dz*ratio)<o.r+.4
   o.holder.scale.y+=((mask?.14:1)-o.holder.scale.y)*Math.min(1,dt*19)
  }
  animated.forEach(f=>f(t,p,dt,reduced,quality,busy,cam))
 },dispose(waitForNextFrame=false){
  root.remove(stat);const mats=new Set()
  stat.traverse(o=>{
   if(o.isInstancedMesh)o.dispose()
   if(o.isMesh||o.isPoints)o.geometry.dispose()
   if(o.material)mats.add(o.material)
  })
  key.shadow.dispose()
  for(const m of mats){
   if(m.map?.userData.ward)m.map.dispose()
   if(!waitForNextFrame)m.dispose()
  }
  // Release all room geometry and unique textures now. The renderer can retain
  // its linked programs until the next material has taken a reference.
  if(waitForNextFrame)return mats
 }}
}
