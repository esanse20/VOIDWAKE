import * as T from '../vendor/three.module.min.js'
import {Stage} from '../src/view.js'
import {disc} from '../src/scenery.js'
import {makeHero,displayWeapon,previewHero} from '../src/hero.js'
import {makeMob,animateMob,previewMobState} from '../src/monsters.js'
import {unmountFigure,figureBounds} from '../src/showcase.js'
import {relic} from '../src/relics.js'
import {openDeck,lightTable,playField} from './field.js'
import {glyphSVG} from './registry.js'

const rad=Math.PI/180
const pack=['halo','wing','drone','battery','plate','prism']
const lamp=(scene,c,i,x,y,z)=>{
 const light=new T.DirectionalLight(c,i)
 light.position.set(x,y,z);scene.add(light);return light
}

function turntable(scene){
 const top=new T.HemisphereLight(0xddf5ff,0x765640,1.35)
 scene.add(top)
 const key=lamp(scene,0xffedd7,2.52,-2.35,4,3.8)
 key.castShadow=true;key.shadow.mapSize.set(1024,1024)
 Object.assign(key.shadow.camera,{left:-2.3,right:2.3,bottom:-2.3,top:2.3,near:.25,far:12})
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.007;key.shadow.bias=-.00031
 const rim=lamp(scene,0x98d8ff,3.44,2.21,2.2,-2.41)
 const fill=lamp(scene,0xbad5eb,.72,1.53,.1,3.4)
 const local=new T.PointLight(0xff7431,0,6.1)
 local.position.set(-1.55,-.26,1);scene.add(local)
 const foot=new T.Group()
 const plane=new T.Mesh(new T.PlaneGeometry(8,8),new T.ShadowMaterial({opacity:.34,depthWrite:false}))
 plane.rotation.x=-Math.PI*.5;plane.receiveShadow=true;foot.add(plane)
 const pad=new T.Mesh(new T.PlaneGeometry(2.46,2.26),new T.MeshBasicMaterial({
   color:0x010714,map:disc(),depthWrite:false,transparent:true,opacity:.81
 }))
 pad.rotation.x=-Math.PI*.5;pad.position.y=.006;foot.add(pad)
 const points=[]
 for(let i=0;i<80;i++){
  const a=i/80*Math.PI*2,r=1.36
  const p=l=>new T.Vector3(l*Math.sin(a),.002,l*Math.cos(a))
  points.push(p(r),p(r-(i%10?.038:.126)))
 }
 foot.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xb0deff,transparent:true,opacity:.31})))
 scene.add(foot)
 return {foot,lighting(mode){
   const battle=mode==='field'
   top.intensity=battle?.84:1.35
   key.color.set(battle?0xc2e9ff:0xffedd7);key.intensity=battle?1.88:2.52
   fill.intensity=battle?.21:.72
   rim.color.set(battle?0x4effe3:0x98d8ff);rim.intensity=battle?5.18:3.44
   local.intensity=battle?7.8:0
 }}
}

export class Viewport{
 constructor(canvas,invalidate){
  this.canvas=canvas;this.invalidate=invalidate
  this.stage=new Stage(canvas)
  this.gl=this.stage.gl
  this.stage.quality=1
  this.scene=new T.Scene()
  this.table=turntable(this.scene)
  this.camera=new T.PerspectiveCamera(26,1,.05,110)
  this.holder=new T.Group();this.pivot=new T.Group()
  this.scene.add(this.holder);this.holder.add(this.pivot)
  this.overrides={
   clay:new T.MeshStandardMaterial({color:0xd9cdb5,roughness:.7,metalness:0}),
   wire:new T.MeshBasicMaterial({color:0x90d3d9,wireframe:true,toneMapped:false}),
   normal:new T.MeshNormalMaterial(),
   form:new T.MeshBasicMaterial({color:0x080c14,toneMapped:false})
  }
  this.settings={quality:1,particles:2,shake:0,sensitivity:1}
  this.resize()
  new ResizeObserver(()=>{this.resize();invalidate()}).observe(canvas)
 }
 resize(){
  const w=this.width=Math.max(2,this.canvas.clientWidth),h=this.height=Math.max(2,this.canvas.clientHeight)
  const d=Math.min(2,devicePixelRatio,3200/Math.max(w,h))
  this.gl.setDrawingBufferSize(w,h,d)
  this.gl.setScissorTest(false)
  this.gl.setViewport(0,0,w,h)
  for(const cam of [this.camera,this.stage.camera]){
   cam.aspect=w/h;cam.updateProjectionMatrix()
  }
 }
 unload(){
  if(this.field){
   this.stage.clear();this.stage.retire()
   this.field=null
  }
  if(!this.subject)return
  const item=this.subject
  unmountFigure(this.pivot,item)
  // Armory exhibits own a merged buffer and material. A relic owns the
  // buffers only. Suits and creatures use caches shared with the gallery.
  if(this.kind==='parts'||this.kind==='arms'||this.kind==='signs'){
   item.traverse(o=>{
    if(!o.isMesh)return
    o.geometry.dispose()
    if(this.kind!=='parts'){o.material.map?.dispose();o.material.dispose()}
   })
  }
  this.subject=null
 }
 load(kind,item,c){
  this.unload()
  this.kind=kind;this.item=item
  if(kind==='decks'||kind==='fx'){
   this.field=kind==='decks'?openDeck(item,c):lightTable(item,c)
   return
  }
  const {pivot,holder}=this
  pivot.position.set(0,0,0);pivot.scale.setScalar(1)
  holder.rotation.y=0
  let model
  if(kind==='crew')model=makeHero(item.id,c.weapon,c.pack?pack:[],c.paint)
  if(kind==='arms')model=displayWeapon(item.id)
  if(kind==='parts')model=relic(item)
  if(kind==='beasts'||kind==='boss'){
   model=makeMob(item.id)
   const e=previewMobState(item.id,'idle',.35,c)
   animateMob(model,e,0,.35,c.reduced)
  }
  if(kind==='signs'){
   const svg=glyphSVG(item,c.active)
   const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
   const map=new T.TextureLoader().load(url,this.invalidate)
   map.colorSpace=T.SRGBColorSpace
   model=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({
     map,transparent:true,toneMapped:false,forceSinglePass:true,side:T.DoubleSide
   }))
  }
  this.subject=model
  const box=figureBounds(model),dim=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3())
  const actor=this.actor=kind==='crew'||kind==='beasts'||kind==='boss'
  // Fit a stable idle pose once. Moving limbs must never pump the zoom.
  const extent=Math.max(dim.x,dim.z,dim.y,.01)
  const scale=(actor?2.19:kind==='signs'?1.76:2.51)/extent
  this.table.foot.position.set(0,-dim.y*scale/2+.004,0)
  if(actor){
    const lift=Math.max(0,box.min.y*scale)
    this.table.foot.position.y-=lift
    this.table.foot.children[1].material.opacity=.8-Math.min(.56,lift*.67)
  }
  if(actor)model.traverse(m=>{if(m.isMesh)m.castShadow=true})
  pivot.add(model)
  pivot.position.copy(center).multiplyScalar(-scale)
  pivot.scale.setScalar(scale)
  this.tick=-1
 }
 pose(c,tick){
  if(this.kind==='crew'){
   // Foot contact is integrated at the game rate. A rewind must replay
   // the gait from frame zero, never from the previous scrub position.
   const key=c.clip+'-'+c.reduced
   if(this.poseKey!==key||tick<this.tick){
    this.tick=-1
    previewHero(this.subject,'idle',0,0,c.reduced)
   }
   this.poseKey=key
   for(let j=this.tick+1;j<=tick;j++)previewHero(this.subject,c.clip,j?1/60:0,j/60,c.reduced)
  }else if(this.actor){
   const e=previewMobState(this.item.id,c.clip,tick/60,c)
   animateMob(this.subject,e,Math.min(.1,Math.max(0,tick-this.tick)/60),tick/60,c.reduced)
  }
  this.tick=tick
 }
 draw(c,tick){
  const u=c.yaw*rad,v=(90-c.tilt)*rad
  const gl=this.gl
  if(this.field){
   const {stage,field}=this,cam=stage.camera
   playField(field,this.item,tick/60)
   stage.arm.setFromSphericalCoords(18.4,v,u)
   cam.position.copy(stage.arm);cam.lookAt(0,0,0)
   cam.zoom=c.zoom/100;cam.updateProjectionMatrix()
   this.settings.reduce=c.reduced
   stage.draw(field.s,Math.min(.1,Math.max(0,tick-(this.tick||0))/60),this.settings)
   this.tick=tick
   return
  }
  const {scene,table,camera,kind}=this
  this.pose(c,tick)
  table.lighting(c.light)
  const material=kind==='signs'?null:this.overrides[c.material]
  scene.overrideMaterial=material||null
  table.foot.visible=this.actor&&!material&&c.tilt>=0&&c.base
  camera.position.setFromSphericalCoords(7.23,v,0)
  camera.lookAt(0,0,0)
  camera.zoom=c.zoom/100*Math.min(1,this.width/this.height)
  camera.setViewOffset(this.width,this.height,0,-this.height*.043,this.width,this.height)
  this.holder.rotation.y=-u
  if(table.foot.visible){
   const {x,z}=this.pivot.position
   table.foot.position.x=x*Math.cos(u)-z*Math.sin(u)
   table.foot.position.z=x*Math.sin(u)+z*Math.cos(u)
  }
  gl.render(scene,camera)
 }
}
