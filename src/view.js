import {guidance,lights} from './navigator.js'
import {beasts} from '../data/beasts.js'
import {present} from './compartments.js'
import {paintThreats} from './threatsView.js'
import {preflight} from './preflight.js'
import {probe} from './plating.js'
import {Phosphor} from './phosphor.js'
import {armFlash,tracer,eventLight,resonance,entrance} from './discharge.js'
import {RenderScale} from './renderScale.js'
import {warnings,fields} from './telegraph.js'
import {machine} from './equipment.js'
import {azimuth,mutations} from './intents.js'
import {clear as visible} from './firearms.js'
import * as T from '../vendor/three.module.min.js'
import {environment,disc,sectorTextures} from './scenery.js'
import {makeHero,animateHero} from './hero.js'
import {kickAt} from './contact.js'
import {makeMob,animateMob,mobBarHeight,alignMobBars,modelReady,prepareMob,focusMobHero} from './monsters.js'
import {heightOn} from './world.js'
import {clamp} from './room.js'
const {cos,sin,PI}=Math,tau=2*PI,V=T.Vector3,mid=new V(),dir=new V(),up=new V(0,0,1)
const tilt=new T.Quaternion(),normal=new V(0,1,0)
const ray=new T.Raycaster(),ground=new T.Plane(new V(0,1,0),0),hit=new V(),proj=new V()
export const yaw=.41
export const setups=[[41,36,18.4],[35,46,16.3],[53,32,25],[45,0,20]]
const sphere=new T.SphereGeometry(1,12,8),plane=new T.PlaneGeometry(1,1),block=new T.BoxGeometry(1,1,1),gem=new T.OctahedronGeometry(1)
const ring=new T.RingGeometry(.95,1,64),halo=new T.RingGeometry(.985,1,72),disk=new T.CircleGeometry(1,60),edge=new T.TorusGeometry(1,.019,6,56)
const pointer=new T.BufferGeometry()
pointer.setAttribute('position',new T.Float32BufferAttribute([
 -.43,.21,0, 0,-.17,0, 0,-.36,0, -.43,.21,0, 0,-.36,0, -.43,.03,0,
  .43,.21,0, 0,-.17,0, 0,-.36,0, .43,.21,0, 0,-.36,0, .43,.03,0
],3))
const geom=new Map(),swatches=new Map()
function arc(inside,span){
 const k=inside+':'+span
 if(!geom.has(k))geom.set(k,new T.RingGeometry(inside,1,42,1,-PI/2-span/2,span))
 return geom.get(k)
}
export class Stage{
 constructor(canvas){
  this.canvas=canvas
  this.gl=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  this.gl.setClearColor(0,0);this.gl.shadowMap.type=T.PCFSoftShadowMap
  this.gl.autoClear=true
  this.gl.toneMapping=T.NeutralToneMapping;this.gl.toneMappingExposure=1.145
  this.radiance=new Phosphor()
  this.actorPool=new Map();this.fx=[];this.center=new V();this.arm=new V()
  this.light=new T.PointLight(0x56ffe2,5,4.2,1.9)
  this.bounce=new T.Color()
  this.setCamera(0)
 }
 setCamera(index=0){
  const [ang,fov,d]=setups[index]
  this.camera=fov?new T.PerspectiveCamera(fov,1,.19,150):new T.OrthographicCamera(-1,1,1,-1,.1,150)
  this.arm.set(sin(yaw)*cos(ang*PI/180),sin(ang*PI/180),cos(yaw)*cos(ang*PI/180)).multiplyScalar(d)
  this.camera.position.copy(this.arm);this.camera.lookAt(0,0,0)
  this.resize(this.quality??1)
 }
 resize(q,cfg={}){
  this.quality=q
  this.gl.shadowMap.enabled=cfg.shadows?cfg.shadows===2:q>0
  this.shadows=this.gl.shadowMap.enabled?Math.max(1,q):0
  probe.value=cfg.reflections?Number(cfg.reflections===2):q>1?1:q===1?.6:0
  this.radiance.gain=cfg.bloom?Number(cfg.bloom===2)*1.21:q===0?.34:q===3?1.18:1
  const a=innerWidth/innerHeight
  this.resolution=new RenderScale(q,innerWidth,devicePixelRatio,cfg.scale)
  this.gl.setDrawingBufferSize(innerWidth,innerHeight,this.resolution.base)
  this.fullViewport()
  const c=this.camera
  c.aspect=a
  if(c.isOrthographicCamera){c.left=-a*7;c.right=a*7;c.top=7;c.bottom=-7}
  c.updateProjectionMatrix()
 }
 get renderWidth(){return this.viewportWidth??this.canvas.width}
 get renderHeight(){return this.viewportHeight??this.canvas.height}
 fullViewport(){
  this.viewportWidth=this.viewportHeight=null
  this.gl.setScissorTest(false)
  this.gl.setViewport(0,0,innerWidth,innerHeight)
  this.canvas.style.transform=this.canvas.style.transformOrigin=''
 }
 reduceViewport(){
  // Resizing a live multisampled buffer can block the main thread. Draw into
  // its lower left region instead. Mouse and HUD use window coordinates.
  const {canvas,gl,resolution}=this,d=gl.getPixelRatio()
  const w=this.viewportWidth=Math.max(1,Math.round(innerWidth*resolution.ratio))
  const h=this.viewportHeight=Math.max(1,Math.floor(innerHeight*resolution.ratio))
  gl.setViewport(0,0,(w+.01)/d,(h+.01)/d)
  gl.setScissor(0,0,(w+.01)/d,(h+.01)/d)
  gl.setScissorTest(true)
  canvas.style.transformOrigin='0 100%'
  canvas.style.transform=`scale(${canvas.width/w},${canvas.height/h})`
 }
 elevation(x,z){return this.s?.world?.floor(x,z)||0}
 screen(x,z,y=0){
  y+=this.elevation(x,z)
  proj.set(x,y,z).project(this.camera)
  return {x:proj.x*.5+.5,y:.5-proj.y*.5}
 }
 aim(u,v){
  ray.setFromCamera({x:u*2-1,y:1-v*2},this.camera);const world=this.s?.world
  // Visual kick never bends a shot or modifies the user's aim.
  ray.ray.origin.x-=this.kickX||0;ray.ray.origin.z-=this.kickZ||0
  if(world){
   // Ray against each real, possibly inclined deck. Prefer the visible contact.
   const o=ray.ray.origin,d=ray.ray.direction
   let length=Infinity
   for(const t of world.complex?.current?.tiles??world.tiles){
    const l=(heightOn(t,o.x,o.z)-o.y)/(d.y-t.gx*d.x-t.gz*d.z)
    if(l>0&&l<length&&Math.abs(o.x+l*d.x-t.x)<=3.00001&&Math.abs(o.z+l*d.z-t.z)<=3.00001)length=l
   }
   if(isFinite(length))return {x:o.x+length*d.x,z:o.z+length*d.z}
  }
  ground.constant=-this.elevation(this.s?.p.x||0,this.s?.p.z||0)
  ray.ray.intersectPlane(ground,hit)
  return {x:hit.x,z:hit.z}
 }
 prepareSector(i,active){
  if(typeof requestIdleCallback!=='function')return
  const gl=this.gl
  if(this.primer&&this.primer.shadows!==gl.shadowMap.enabled)this.dropPrimer()
  if(this.warmed?.has(i))return
  // Selecting a node redraws the map. Continue the same queue instead of
  // uploading every texture again, while dropping a previous sector.
  if(this.preparing?.sector===i){this.preparing.active=active;return}
  const steps=sectorTextures(i)
  const local=beasts.filter(b=>b.sector===i).map(b=>b.id)
  const ticket=this.preparing={sector:i,active}
  const one=deadline=>{
    if(ticket!==this.preparing)return
    if(!ticket.active()||document.hidden||gl.getContext().isContextLost()){
      this.preparing=null
      return
    }
    if(deadline.timeRemaining()<5){requestIdleCallback(one);return}
    const {value,done}=steps.next()
    if(done){
      if(!this.primer&&gl.getContext().getExtension('KHR_parallel_shader_compile'))this.primer=preflight(gl,i,disc(),this.radiance.material)
      if(!this.primer?.step(this.camera)){
        // The small set of sector species comes from data, not from a
        // predicted encounter. No RNG, spawns or room data are touched.
        const type=local.find(id=>!modelReady(id))
        if(!type){
          (this.warmed??=new Set()).add(i)
          this.preparing=null
          return
        }
        prepareMob(type)
      }
    }
    if(value)gl.initTexture(value)
    requestAnimationFrame(()=>requestIdleCallback(one))
  }
  requestIdleCallback(one)
 }
 dropPrimer(){
  this.preparing=null
  this.primer?.dispose();this.primer=null
  this.warmed?.clear()
 }
 prepareWave(s){
  if(this.modelPending||typeof requestIdleCallback!=='function')return
  const next=s.spawns.find(v=>!modelReady(v.type))
  if(!next)return
  // One prototype per idle slot during the warning. Never delay a spawn.
  this.modelPending=true
  requestIdleCallback(deadline=>{
   this.modelPending=false
   if(this.s!==s||document.hidden||deadline.timeRemaining()<4||!s.spawns.includes(next))return
   prepareMob(next.type)
  })
 }
 retire(){
  if(!this.previousMaterials)return
  clearTimeout(this.retireTimer)
  for(const mat of this.previousMaterials)mat.dispose()
  this.previousMaterials=null
 }
 clear(){
  this.resolution.reset()
  if(this.viewportWidth)this.fullViewport()
  if(this.env){
   this.retire()
   this.previousMaterials=this.env.dispose(true)
   this.retireTimer=setTimeout(()=>this.retire(),45000)
  }
  this.env=null;this.s=null
  this.root?.clear();this.root=new T.Scene()
  this.gl.clear()
 }
 actor(id,make){
  if(!this.actorPool.has(id)){
   if(id.startsWith('@'))for(const k of this.actorPool.keys())if(k.startsWith('@'))this.actorPool.delete(k)
   this.actorPool.set(id,[])
  }
  const a=this.actorPool.get(id)
  let i=this.count[id]||0;this.count[id]=i+1
  if(!a[i]){a[i]=make();a[i].traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=false}})}
  const g=a[i];g.visible=true;if(g.parent!==this.root)this.root.add(g)
  return g
 }
 begin(){this.count={};this.index=0}
 end(){
  for(const [id,pool] of this.actorPool)for(let k=this.count[id]||0;k<pool.length;k++)pool[k].visible=false
  for(let j=this.index;j<this.fx.length;j++)this.fx[j].visible=false
  this.radiance.end()
  this.gl.render(this.root,this.camera)
  if(this.previousMaterials)this.retire()
 }
 mesh(geo,x,y,z,w,h,d,color,opacity=1,blend=false,map=null){
  let m=this.fx[this.index]
  if(!m){
   m=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,forceSinglePass:true}));this.fx.push(m)
  }
  this.index++
  if(m.parent!==this.root)this.root.add(m)
  m.visible=true;m.geometry=geo;m.renderOrder=0
  const mat=m.material
  if(mat.map!==map){mat.map=map;mat.needsUpdate=true}
  mat.blending=blend?T.AdditiveBlending:T.NormalBlending;mat.color.set(color);mat.opacity=opacity
  m.position.set(x,y+this.elevation(x,z),z);m.scale.set(w,h,d);m.rotation.set(0,0,0)
  return m
 }
 flat(geo,x,z,r,c,opacity=1,y=.055,a=0,len=r,map=null){
   const m=this.mesh(geo,x,y,z,r,len,1,c,opacity,false,map)
   m.rotation.set(-PI/2,a,0,'YXZ')
   const t=this.s?.world?.tileAt(x,z)
   if(t&&(t.gx||t.gz)&&y<.25){
    dir.set(-t.gx,1,-t.gz).normalize()
    m.quaternion.premultiply(tilt.setFromUnitVectors(normal,dir))
    m.position.y+=.022
   }
   return m
 }
 shade(x,z,r){this.flat(plane,x+.09,z+.06,r*3.86,0x00040a,.97,.032,0,r*3.45,disc())}
 beam(x,z,X,Z,c,width=.05,y=1,Y=1,alpha=1){
  y+=this.elevation(x,z);Y+=this.elevation(X,Z)
  dir.set(X-x,Y-y,Z-z)
  const m=this.mesh(block,(x+X)/2,(y+Y)/2,(z+Z)/2,width,width,dir.length(),c,alpha,true)
  m.position.y=(y+Y)/2
  m.quaternion.setFromUnitVectors(up,dir.normalize())
 }
 flame(x,y,z,r,c,alpha=1){
  this.radiance.glow(x,y+this.elevation(x,z),z,r,c,alpha*(this.reduce?.53:.91))
 }
 singularity(x,y,z,r){
  this.mesh(sphere,x,y-this.elevation(x,z),z,r*.91,r*.91,r*.91,0x151029,.96)
 }
 predict(e){
  const progress=1-e.wind/e.windMax
  for(const f of e.salvo){
    for(let i=0;i<f.count;i++){
      const a=azimuth(f,i)
      const reach=e.r+(e.boss?1.3:1.04)+progress*.36
      const x=e.x+sin(a)*reach,z=e.z+cos(a)*reach
      if(!visible(this.s,e,{x,z},.03))continue
      this.flat(pointer,x,z,.41,0xff8765,.57+.43*progress,.132,a).renderOrder=3
      if(f.count<7)this.flat(plane,x-.47*sin(a),z-.47*cos(a),.047,0xff5d46,.42+.45*progress,.127,a,.66)
    }
  }
 }
 projectile(v,t,q){
  if(tracer(this,v,q))return
  const {x,z,r,color:c}=v
  const a=Math.atan2(v.vx,v.vz)
  if(v.boomerang||v.orbit!==undefined){
   const m=this.actor('!disc',()=>machine('disc'))
   m.position.set(x,.88+this.elevation(x,z),z);m.rotation.set(.31*sin(t*16),t*24,.21)
   m.scale.setScalar(r/.29)
   this.flat(arc(.85,3.8),x,z,r*1.26,c,.94,.892,t*17)
   this.flame(x,.93,z,1.52,c,.53)
  }else{
   const hostile=!v.friend
   this.mesh(sphere,x,.88,z,r,r,r,c)
   this.mesh(sphere,x,.88,z,r*.67,r*.67,r*.67,0xfffadc,.86,true)
   this.flame(x,.88,z,r*6,c)
   this.beam(x,z,x-v.vx*.052,z-v.vz*.052,c,r*.84,.88,.88,.8)
   if(hostile){
    this.flat(ring,x,z,r*1.42,0xff6548,.9,.085).renderOrder=3
    this.mesh(ring,x,.88,z,r*1.34,r*1.34,1,0xffefb7,.94).quaternion.copy(this.camera.quaternion)
   }
  }
 }
 draw(s,dt,settings){
  const {p,t,run:r}=s
  if(s!==this.s||!s.world?.complex&&s.world?.echo!==this.echo){
    this.echo=s.world?.echo
    this.clear();this.s=s;this.env=environment(this.root,s);this.root.add(this.light)
    this.center.set(p.x,.64+this.elevation(p.x,p.z),p.z)
  }
  if(this.quality===2&&this.resolution.sample(dt))this.reduceViewport()
  this.begin()
  const cam=this.camera,boss=s.kind==='boss',floor=this.elevation(p.x,p.z)
  const intro=boss&&!settings.reduce?clamp((2.72-t)/1.21,0,1):0
  const reveal=intro*intro*(3-2*intro)
  const end=s.climax&&!settings.reduce?Math.max(0,1-(t-s.climax.at)/1.46):0
  const peek=s.aim?clamp(Math.hypot(s.aim.x-p.x,s.aim.z-p.z)*.166,.2,1.46)*(settings.sensitivity??1):.53
  const aim=p.dash?p.dir:p.a
  const zoom=boss?1.13-.28*reveal-.087*end:s.kind==='vault'?.85:s.world?.complex?.94:1.078
  const lead=Math.min(peek,2.22)
  mid.set(p.x+sin(aim)*lead,floor+.64,p.z+cos(aim)*lead)
  const cell=s.world?.complex?.current
  const pull=s.arena8?(boss?.081:cell?.k==='core'?.062:0):0
  this.arenaPull=(this.arenaPull||0)+(pull-(this.arenaPull||0))*(settings.reduce||s.resetCamera||!s.viewReady?1:1-Math.exp(-dt*5.7))
  if(cell){
   mid.x=clamp(mid.x,cell.minX+1.14,cell.maxX-1.14)
   mid.z=clamp(mid.z,cell.minZ+1.14,cell.maxZ-1.14)
  }
  if(!s.world){
    mid.x=clamp(mid.x*.89,-s.w+2,s.w-2)
    mid.z=clamp(mid.z*.87,-s.h+2,s.h-2)
    if(reveal){
     const sentry=s.enemies.find(e=>e.boss)||s.spawns[0]
     const q=reveal*(s.shots?.28:.65)
     mid.x+=( (sentry?.x||0)-mid.x)*q
     mid.z+=((sentry?.z??-3)-mid.z)*q
     mid.y+=.36*reveal
    }else if(end){
     mid.x+=(s.climax.x-mid.x)*.29*end;mid.z+=(s.climax.z-mid.z)*.29*end
    }else if(s.guardHall){
     // Keep the head and attack origin below the phase bar. This offset
     // follows the live guardian without following shake or hit effects.
     const guard=s.enemies.find(e=>e.boss&&!e.death)
     if(guard){
      mid.x+=clamp((guard.x-mid.x)*.18,-1.34,1.34)
      mid.z+=clamp((guard.z-mid.z)*.23,-1.78,1.78)
      mid.y+=.36
     }
    }
  }
  if(s.resetCamera||!s.viewReady&&s.t<.15){this.center.copy(mid);s.resetCamera=false}
  // A dash needs to remain in frame. A small change of aim on stopping
  // should settle without snapping the deck under the cursor.
  const drift=this.center.distanceToSquared(mid)
  const follow=p.dash?17:9.4+Math.min(3.9,drift*2.42)
  this.center.lerp(mid,1-Math.exp(-dt*follow))
  cam.position.copy(this.arm).multiplyScalar((zoom+this.arenaPull)*Math.max(1,1.47/cam.aspect)).add(this.center)
  this.flash=settings.flash??1;this.intensity=settings.intensity??1
  const factor=settings.shake*(settings.reduce?.25:1),bump=kickAt(s)
  this.kickX=factor*(s.shake*sin(t*132)+bump*(s.kick7?.x||0))
  this.kickZ=factor*(s.shake*cos(t*167)+bump*(s.kick7?.z||0))
  cam.position.x+=this.kickX;cam.position.z+=this.kickZ
  cam.updateMatrixWorld()
  this.radiance.begin(this)
  this.env.update(t,p,cam,this.shadows,dt,settings.reduce,settings.particles)
  this.reduce=settings.reduce
  const q=Math.min(this.quality,settings.particles??2,this.throttle?1:2)
  const key='@'+(s.paint||'base')+r.role+r.weapon+r.mods.filter(x=>['halo','wing','drone','battery','plate','prism'].includes(x)).join()
  const g=this.actor(key,()=>makeHero(r.role,r.weapon,r.mods,s.paint))
  g.position.set(p.x,floor,p.z);g.rotation.y=p.a;animateHero(g,p,dt,t,settings.reduce,s.world,s.kit,this.flash)
  focusMobHero(g,cam)
  armFlash(this,g,s,q)
  this.shade(p.x,p.z,.71)
  this.flat(ring,p.x,p.z,.68,p.res?0xffba57:0x6ffff1,.88)
  this.light.position.set(p.x-.33,2.54+floor,p.z+.96)
  this.light.intensity=p.res?(settings.reduce?5.32:8.6):settings.reduce?3.11:p.cast?4.7:3.58
  this.light.color.set(p.res?0xffb159:0x90f4e3)
  // A local reflection follows the actual emitter. No screen-space flash
  // or extra light. Suppress it completely in the reduced effects profile.
  if(p.shoot&&p.attack&&p.atkDur&&!p.death&&!settings.reduce){
   const f=Math.max(0,1-(p.atkDur-p.attack)/.164)
   if(f>0){
    const w=f*f*(3-2*f)*this.flash
    this.light.position.lerp(this.mouth,.49*w)
    this.light.color.lerp(this.bounce.set(s.weapon.color),.51*w)
    this.light.intensity+=(p.heavy?1.83:1.04)*w
   }
  }
  if(p.dash||p.cast){this.flame(p.x,1,p.z,2.3,p.res?0xff8e37:0x40f9ff,.59);this.flat(arc(.94,4),p.x,p.z,.96,0xafffff,.85,.23,t*5)}
  if(p.res)resonance(this,s,floor,q)
  if(s.aim&&!p.death){
   this.flat(arc(.69,.43),p.x,p.z,.97,0xffffff,.75,.081,p.a)
  }
  for(const e of s.enemies){
   const m=this.actor(e.type,()=>makeMob(e.type))
   m.position.set(e.x,this.elevation(e.x,e.z),e.z);m.rotation.y=e.a;animateMob(m,e,dt,t,settings.reduce,this.flash)
   this.shade(e.x,e.z,e.r*1.14)
   if(e.death)continue
   if(e.elite||e.weak||e.protected||e.slow)this.flat(ring,e.x,e.z,e.r*1.35,e.weak?0xfff0a4:e.slow?0x8feaff:0xdf86ff,.91)
   if(e.wind){
    this.flame(e.x,e.boss?2:1.04,e.z,1.9,0xff4834,.79)
    if(e.salvo?.length)this.predict(e)
   }
   if(e.elite&&e.variant){
    const c=mutations[e.variant][2]
    for(let i=0;i<3;i++)this.flat(arc(.87,1.53),e.x,e.z,e.r*1.51,c,.92,.123,t*1.89+tau*i/3)
   }
   if(e.frozen>t||e.burn>0||e.poison>0||e.protected){
    const c=e.frozen>t?0x8beaff:e.protected?0xffd675:e.burn>0?0xff5934:0x9be359
    for(let j=0;j<2+q;j++){
     const a=t*3+2.35*j
     this.mesh(gem,e.x+sin(a)*e.r,.68+sin(t*3+j)*.31,e.z+cos(a)*e.r,.066,e.frozen>t?.42:.134,.066,c,.88,true).rotation.y=a
    }
   }
   if(e.crack>t){
    for(let i=0;i<4;i++){
     const a=i*PI/2+t*.9,r=e.r+.46+.16*sin(t*7)
     this.flat(pointer,e.x+r*sin(a),e.z+r*cos(a),.75,0x8feaff,.96,.15,a+PI)
    }
   }
   if(e.weak&&e.boss){
    this.flame(e.x+sin(e.a)*.65,1.71,e.z+cos(e.a)*.65,2.9,0xffbf5b,.69)
    for(const k of [-1,1])this.flat(arc(.895,1.6),e.x,e.z,1.9,0xfed46c,.94,.12,k*PI*.5+t*2.7)
   }
   if(e.hp<e.max&&!e.boss){
    const w=e.hp/e.max
    const base=this.mesh(plane,e.x,0,e.z,1,.096,1,0x0c1118,.98)
    const fill=this.mesh(plane,e.x-(1-w)*.5*cos(yaw),0,e.z+(1-w)*.5*sin(yaw),w,.057,1,0xff604c,.98)
    base.quaternion.copy(cam.quaternion);base.renderOrder=3
    fill.quaternion.copy(cam.quaternion);fill.renderOrder=4
    const barY=mobBarHeight(e,m,cam,base,fill)
    base.position.y=fill.position.y=m.position.y+barY
   }
  }
  if(s.guardHall||s.director||s.run?.node?.trial||s.run?.node?.formation||s.run?.node?.mutation)paintThreats(this,s,{ring,arc,pointer,gem})
  this.barAnchors=alignMobBars()
  for(const v of s.spawns){this.flat(ring,v.x,v.z,1.2-v.time*.58,0xff9666,.96);this.flame(v.x,.55,v.z,1.2,0xff6a58,.66)}
  if(boss)entrance(this,s,reveal,q)
  const lens=s.lens
  if(lens?.well.time>0&&lens.charges){
   for(let i=0;i<lens.charges;i++)
    this.flat(arc(.93,1.75),lens.x,lens.z,lens.r,0x71fff2,lens.next>s.t?.27:.88,.158,t*1.15+i*tau/3)
  }
  fields(this,s,q)
  warnings(this,s)
  for(const v of s.bullets)this.projectile(v,t,q)
  // Never attenuate enemy telegraphs, rounds or ground hazards.
  this.radiance.envelope=this.intensity
  for(const v of s.effects)if(v.kind!=='zone'&&(this.intensity||v.kind==='slash'||v.kind==='beam'||v.kind==='echo'))eventLight(this,v,t,q)
  this.radiance.envelope=1
  const track=guidance(s)
  if(track.path.length){
   const ink=track.pin?0xefabff:0x68ffdc
   for(const [i,dot] of lights(s,track).entries()){
    const glow=settings.reduce?.88:.76+.2*sin(t*4.4-i*.96)
    this.flat(pointer,dot.x,dot.z,.54,ink,glow,.095,dot.a)
   }
   if(track.lift)this.flat(ring,track.lift.x,track.lift.z,1.21,ink,.68,.12)
  }
  const rig=s.rig
  if(rig&&!s.complete){
   for(const q of s.queue)if(q.mode==='mine7'){
    const ink=q.armed?0x8be4ff:0xffbb60
    this.flat(ring,q.x,q.z,q.armed?2.3:3,ink,.68,.131)
    this.mesh(gem,q.x,.28+.06*sin(t*8),q.z,.28,.39,.28,ink,.9).rotation.y=t*4
   }
   for(const q of rig.screens){
    if(!present(s,q))continue
    this.flat(ring,q.x,q.z,q.r,0x68d5ff,.77,.13)
    for(let i=0;i<q.n;i++){
     const a=t*1.35+i*tau/q.n
     const x=q.x+sin(a)*q.r,z=q.z+cos(a)*q.r
     this.mesh(block,x,.51,z,.45,.63,.079,0x9cebff,.64).rotation.y=a
    }
   }
   for(const id of ['moor','fort','cot','rip','beacon']){
    const q=rig[id]
    if(!q||!present(s,q)||q.until<=t)continue
    const ink=id==='rip'||id==='beacon'?0xffd185:id==='cot'&&q.after>t?0xa9bbc0:0x74f4cc
    this.flat(halo,q.x,q.z,q.r,ink,.88,.094)
    this.flat(disk,q.x,q.z,q.r,ink,.095,.082)
    if(id==='cot'||id==='moor'||id==='fort')for(const a of [0,PI/2])this.mesh(block,q.x,.115,q.z,.8,.046,.179,ink,.83).rotation.y=a
   }
   for(const e of s.enemies){
    if(e.death||!(e.brand>t&&rig.paints.includes(e)||e.bell>t||e.notch>t||rig.plot?.until>t&&rig.plot.e===e))continue
    const c=e.bell>t?0xffbd66:e.notch>t?0xbaacff:0x75eeff
    this.flat(halo,e.x,e.z,e.r+.44,c,.88,.16)
    this.flat(pointer,e.x,e.z,e.r*.85,c,.84,.21,t*1.4)
   }
   if(rig.pulse||rig.guard||rig.copy||rig.meters>=6||rig.surge7>t){
    const c=rig.pulse||rig.copy||rig.surge7>t?0xffd278:0x77edff
    this.mesh(gem,p.x+.41,.98+.11*sin(t*4),p.z+.5,.154,.28,.154,c,.91).rotation.y=t*3
   }
  }
  const depot=s.world?.depot
  if(depot&&Math.hypot(p.x-depot.pads[1].x,p.z-depot.pads[1].z)<21){
   for(const a of depot.pads){
    if(!present(s,a))continue
    const c=depot.open||depot.progress&&depot.sequence[0]===a.n?0x72ffd5:0xffc073
    this.flat(ring,a.x,a.z,.89,c,.98,.077)
    this.flat(disk,a.x,a.z,.855,c,.105,.069)
    for(let i=0;i<a.n;i++){
     const x=a.x+(i-(a.n-1)/2)*.28
     this.mesh(block,x,.081,a.z,.136,.092,.89,c,.98)
    }
   }
   for(const q of depot.panels){
    if(!present(s,q))continue
    const ink=depot.open?0x70ffe5:0xffb565
    this.flat(ring,q.x,q.z,1.07,ink,depot.taken?.2:.8,.102)
    if(!depot.taken)this.flat(ring,q.x,q.z,.77,ink,.73,1.25+.12*sin(t*4))
   }
  }
  if(s.world)for(const obj of s.world.sites){
   if(obj.used||!present(s,obj))continue
   const {x,z,kind}=obj
   if((x-p.x)**2+(z-p.z)**2>420)continue
   const lift=kind==='lift',h=lift?.56:kind==='relay'||kind==='beacon'?2.15:kind==='record'?1.96:1.55
   const c=obj.depot?(depot.open?0x6dffe4:0xdb9f6b):lift?(obj.express?0xffcb71:0x7ad8ff):kind==='echo'?0xffc054:kind==='cache'?0xe477ff:kind==='relay'?0xffad5c:0x7cffda
   const u=h+.14*sin(t*3)
   this.flat(halo,x,z,lift?1.37:1.02,c,.89)
   if(lift){
    for(let n=0;n<3;n++)this.flat(halo,x,z,.88,c,.69,.19+((t+n*.6)%1.8))
   }else if(kind==='echo'){
    continue
   }else if(kind==='beacon'){
    this.mesh(gem,x,u,z,.26,.26,.26,c).rotation.y=t*1.6
    this.flat(ring,x,z,.42,c,.82,u)
   }else{
    const m=this.mesh(block,x,u,z,.29,.29,.09,c,.95)
    m.quaternion.copy(cam.quaternion);m.rotateZ(Math.PI/4)
   }
   this.flame(x,u,z,1.45,c,.69)
  }
  for(const v of [...s.items,...s.drops,...(s.secret&&!s.found?[s.secret]:[]),...(s.complete?[s.door]:[])]){
    if(v.used||!present(s,v)||v.kind==='terminal'&&(s.world?.port||s.kind==='vault'))continue
    const c=v.kind==='destroy'?0xff6945:v===s.door?0xffbc53:v===s.secret?0xec8bff:0x52ffdd
    const y=(s.items.includes(v)?2.23:.86)+sin(t*3)*.11
    this.flat(halo,v.x,v.z,.87,c,.94)
    if(v===s.target){
     const anchored=v.kind==='defend',kind=anchored?'generator':'escort'
     const pod=this.actor('!'+kind,()=>machine(kind))
     const lock=v.docked?clamp((t-v.dockedAt)/.49,0,1):0
     const y=anchored?0:.46+(.35+(settings.reduce?0:sin(t*2)*.048))*(1-lock*lock*(3-2*lock))
     pod.position.set(v.x,y+this.elevation(v.x,v.z),v.z)
     if(anchored)pod.getObjectByName('induction').rotation.y=settings.reduce?.97:t*(v.powered?3.2:1.75)
     else{
      const angle=v.docked?PI:v.heading??PI
      if(pod.userData.patient!==v)pod.rotation.y=angle
      pod.userData.patient=v
      const diff=angle-pod.rotation.y
      pod.rotation.y+=Math.atan2(sin(diff),cos(diff))*(1-Math.exp(-dt*9))
      if(lock<1&&!settings.reduce){
       for(const side of [-1,1])this.flame(v.x+side*.49*cos(pod.rotation.y),.38,v.z-side*.49*sin(pod.rotation.y),.87,0x55ffe0,.39*(1-lock))
      }
     }
     this.shade(v.x,v.z,.78)
     if(!s.complete){
      // Sixteen discrete lengths keep the ring geometry cache bounded.
      const level=clamp(Math.ceil(16*v.hp/v.max),1,16),color=level<=5?0xffba57:0x42ffdb
      this.flat(arc(.907,tau),v.x,v.z,1.15,0x071624,.8,.126)
      this.flat(arc(.907,tau*level/16),v.x,v.z,1.15,color,.94,.13,PI*(level/16-1))
      if(v.docked){
       for(const side of [-1,1])this.flat(arc(.953,1.86),v.x,v.z,1.37,v.powered?0xffd079:0x89e2ff,.8,.126,t*1.6+side*PI/2)
      }
     }
    }
    this.mesh(gem,v.x,y,v.z,.21,.33,.21,c).rotation.y=t*1.73;this.flame(v.x,y,v.z,1.62,c,.8)
  }
  for(const v of s.drones){
    if(!present(s,v))continue
   const key=v.orbit?'drone':'sentry',obj=this.actor('!'+key,()=>machine(key))
   const h=v.orbit?1.51+(settings.reduce?0:sin(t*4.13+v.x)*.067):.79
   obj.position.set(v.x,h+this.elevation(v.x,v.z),v.z)
   const facing=v.a??p.a
   if(v.orbit)obj.rotation.set(-.042,facing,settings.reduce?0:.138*cos(t*2.7))
   else obj.getObjectByName('turntable').rotation.y=facing
   const D=v.orbit?.351:.377
   this.radiance.glow(v.x+D*sin(facing),obj.position.y+(v.orbit?.047:.121),v.z+D*cos(facing),.636,0x57ffe2,.41)
   if(v.orbit&&q&&!settings.reduce)for(const k of [-1,1]){
    const x=v.x+k*.29*cos(facing)-.092*sin(facing),z=v.z-k*.29*sin(facing)-.092*cos(facing)
    this.radiance.glow(x,obj.position.y-.154,z,.179,0x61ffdc,.39,.42)
   }
  }
  this.end()
  if(s.spawns.length)this.prepareWave(s)
  if(dt>.027)this.slowFrames=(this.slowFrames||0)+1;else this.slowFrames=Math.max(0,(this.slowFrames||0)-.12)
  if(this.slowFrames>14)this.throttle=true
  if(!this.slowFrames)this.throttle=false
 }
}
