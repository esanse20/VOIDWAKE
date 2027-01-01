import * as T from '../vendor/three.module.min.js'
import {makeEnemy} from './ai.js'
import {poses} from '../data/suits.js'
import {makeHero,animateHero,previewHero} from './hero.js'
import {makeMob,animateMob} from './monsters.js'
import {mountCradle,cradleSteps} from './cradle.js'

// A clone owns its bone texture. Its geometry and enamel remain shared.
export function unmountFigure(parent,object){
 if(!object)return
 parent.remove(object)
 object.traverse(m=>m.skeleton?.dispose())
}
// Only the visible pose contributes. Mutations folded under the surface,
// detached meshes and the camera rig have no effect on the measured height.
export function figureBounds(group){
 group.updateMatrixWorld(true)
 const point=new T.Vector3(),box=new T.Box3()
 group.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh.isInstancedMesh||mesh.material?.opacity===0)return
  const c=mesh.geometry.attributes.position.count
  if(mesh.isSkinnedMesh)mesh.skeleton.update()
  for(let n=0;n<c;n++){
    mesh.getVertexPosition(n,point)
    box.expandByPoint(point.applyMatrix4(mesh.matrixWorld))
  }
 })
 return box
}

const cant={blade:.47,twins:.52,hammer:.49,arc:-.27,disc:-.58}
// A three-quarter side view exposes the stride without hiding the grips.
// Preserve the user's turn offset across all poses and ease back to neutral.
export const runningOffset=weapon=>-1.05-(cant[weapon]??-.4)
const still=Object.freeze({})
// The turntable's broad shadow describes the body. Under each planted
// boot, an independently fading contact patch follows the actual ankle.
function contact(show,model){
 const pads=show.pads??=[-1,1].map(s=>{
  const pad=show.shade.clone()
  pad.material=show.shade.material.clone()
  pad.scale.set(.245,.39,1)
  show.scene.add(pad)
  return {s,pad,point:new T.Vector3()}
 })
 for(const pair of pads)pair.boot=model?.getObjectByName('ankle'+pair.s)
}
function footprints(show){
 for(const {pad,boot,point}of show.pads){
  pad.visible=!!boot
  if(!boot)continue
  boot.localToWorld(point.set(0,-.076,.04))
  pad.position.set(point.x,.027,point.z)
  pad.rotation.z=show.model.rotation.y
  pad.material.opacity=Math.max(0,.88-3.1*point.y)
 }
}
// The hangar can use a few idle slices on the title screen. Keep the
// very same geometry if the player clicks between two slices. No render
// target or controls change, and no animation runs in the background.
export function prepareCradle(stage,role,weapon,paint,active){
 if(stage.display||stage.rackTicket||typeof requestIdleCallback!=='function')return
 const ticket=stage.rackTicket={}
 function part(budget){
  if(ticket!==stage.rackTicket)return
  if(!active()||document.hidden||stage.gl.getContext().isContextLost()){
   stage.rackTicket=null;return
  }
  if(budget.timeRemaining()<6){requestIdleCallback(part);return}
  if(!stage.display){
   const next=(stage.rackSteps??=cradleSteps()).next()
   if(next.done){stage.display=next.value;stage.rackSteps=null}
  }else if(!stage.display.spare){
   stage.display.spare={role,weapon,paint,model:makeHero(role,weapon,[],paint)}
  }else{
   stage.rackTicket=null
   if(stage.gl.getContext().getExtension('KHR_parallel_shader_compile')){
    const {scene,camera,key,spare}=stage.display
    key.castShadow=stage.quality!==0
    stage.gl.compile(scene,camera)
    stage.gl.compile(spare.model,camera,scene)
   }
   return
  }
  requestAnimationFrame(()=>requestIdleCallback(part))
 }
 requestIdleCallback(part)
}
export function showcase(stage,subject,dt,time,settings={}){
 const {mob,role,weapon,mods=[],turn=0,paint='base'}=subject
 const reduce=!!settings.reduce,t=reduce?.7:time
 const id=mob||'@'+role+weapon+mods.join(',')+':'+paint
 stage.rackTicket=null
 const show=stage.display??=mountCradle(stage.rackSteps||undefined)
 stage.rackSteps=null
 const {scene,camera,shade}=show
 const changed=show.id!==id
 if(changed){
  unmountFigure(scene,show.model)
  const pre=show.spare
  const reuse=pre&&pre.role===role&&pre.weapon===weapon&&pre.paint===paint&&!mods.length
  const model=mob?makeMob(mob):reuse?pre.model:makeHero(role,weapon,mods,paint)
  show.spare=null
  show.angle=turn;show.id=id;show.model=model;scene.add(model)
  contact(show,mob?null:model)
  if(mob){
   show.e=makeEnemy(mob,0,0)
   show.e.age=9;show.e.stride=0
   animateMob(model,show.e,0,.7,reduce)
   const range=figureBounds(model),dim=range.getSize(new T.Vector3())
   // The archive gives smaller animals more room, with the same turntable.
   const s=Math.min(2.23/Math.max(range.max.y,dim.y),2.54/Math.max(dim.x,dim.z),1.85)
   show.size=s;model.scale.setScalar(s)
   model.position.y=-Math.min(.0,range.min.y*s)+.018
   show.height=range.max.y*s+model.position.y
   show.lift=Math.max(0,range.min.y*s)
   shade.scale.set(1.13,1.3,1)
  }else{
   show.height=2.1;show.lift=0;show.model.position.y=.016
   shade.scale.set(1,1,1)
  }
  shade.material.opacity=.78-Math.min(.47,show.lift*.51)
  show.lamp.color.setHex(mob?0xff7850:0xff9a5d)
  show.glass.material.color.setHex(mob?0x98687b:0x6697ac)
  show.rim.color.setHex(mob?0x92e5ff:0x96edff)
 }
 const stationary=reduce||!dt
 show.angle=stationary?turn:show.angle+(turn-show.angle)*(1-Math.exp(-14*dt))
 const tilt=mob?show.e.boss?-.37:-.57:cant[weapon]??-.4
 const offset=!mob&&subject.pose===1?runningOffset(weapon):0
 show.side=stationary||changed?offset:show.side+(offset-show.side)*(1-Math.exp(-7*dt))
 const yaw=tilt+(reduce?0:.098*Math.sin(t*.55))+show.angle+show.side
 show.model.rotation.y=yaw
 if(mob){
  const e=show.e
  e.motion=0
  animateMob(show.model,e,dt,t,reduce)
 }else if(subject.pose||show.pose){
  const next=subject.pose||0
  if(changed||next!==show.pose){show.pose=next;show.at=t}
  // Reduced motion holds one sampled pose instead of marching in place.
  if(!reduce||changed||!show.paused||show.frozen!==next){
   previewHero(show.model,poses[next][0],reduce?1/60:dt,reduce?.18:t-show.at,reduce)
   show.frozen=next
  }
  show.paused=reduce
 }else animateHero(show.model,still,dt,t,reduce)
 const a=innerWidth/innerHeight,k=Math.min(innerWidth/1440,innerHeight/810)
 const range=8.04
 // dv is the vertical span of the scaled game rectangle at the turntable.
 // Changing FOV instead of distance preserves perspective on 4:3 and 21:9.
 const dv=2*range*Math.tan(13*Math.PI/180)
 show.model.scale.setScalar(mob?show.size:role==='beacon'?.934:role==='conduit'?.9:weapon==='twins'?.966:role==='titan'?.96:1)
 const low=mob?Math.max(0,2.1-show.height):0
 camera.fov=Math.atan2(dv*innerHeight/(810*k),2*range)*360/Math.PI
 camera.aspect=a
 camera.position.set(0,1.73+low*.92,range)
 camera.lookAt(0,1.014-.24*low,0)
 camera.setViewOffset(innerWidth,innerHeight,(mob?-42:weapon==='twins'?34:17)*k,(mob?-15:8)*k,innerWidth,innerHeight)
 camera.updateProjectionMatrix()
 show.lamp.position.set(2.13+.28*Math.sin(.53*t),1.85+.22*Math.sin(.67*t),-.72+.22*Math.cos(.53*t))
 footprints(show)
 show.key.castShadow=stage.quality!==0
 stage.gl.render(scene,camera)
}
