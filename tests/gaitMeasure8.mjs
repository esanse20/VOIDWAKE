// Fixed-speed isolated track plus an unmodified live doorway, all at the
// engine's native 60 Hz. No forcing the rig phase or reading its private state.
import {roles} from '../data/gear.js'
import {makeHero,animateHero} from '../src/hero.js'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {Vector3} from '../vendor/three.module.min.js'
const dt=1/60,ankles=['ankle-1','ankle1'],v=new Vector3()
const round=x=>Math.round(x*10000)/10000
const p90=a=>a.sort((x,y)=>x-y)[Math.floor(a.length*.9)]
const span=a=>Math.max(...a)-Math.min(...a)
const degrees=n=>n*180/Math.PI
const directions={forward:0,left:-Math.PI/2,right:Math.PI/2,back:Math.PI,frontLeft:-Math.PI/4,frontRight:Math.PI/4,backLeft:-3*Math.PI/4,backRight:3*Math.PI/4}
function trace(role,theta){
 const hero=makeHero(role.id,role.weapon)
 const root=hero.getObjectByName('root'),pelvis=hero.getObjectByName('pelvis'),thorax=hero.getObjectByName('thorax')
 const feet=ankles.map(k=>({m:hero.getObjectByName(k),p:new Vector3(),was:false,at:0}))
 const lifts=[],jerks=[],turns=[],rolls=[],leans=[],sways=[],bob=[],hipHeight=[],knees=[]
 let slip=0,flight=0,steps=0,held=0,travel=0
 const vx=role.speed*Math.sin(theta),vz=role.speed*Math.cos(theta)
 const p={x:0,z:0,a:0,vx,vz}
 for(let i=0;i<241;i++){
  if(i){p.x+=vx*dt;p.z+=vz*dt}
  hero.position.set(p.x,0,p.z)
  animateHero(hero,Object.freeze({...p}),dt,i*dt)
  hero.updateMatrixWorld(true)
  if(i<60)continue
  turns.push(degrees(thorax.rotation.y))
  rolls.push(degrees(pelvis.rotation.z))
  leans.push(degrees(thorax.rotation.x))
  hipHeight.push(hero.getObjectByName('hip1').position.y)
  sways.push(root.position.x);bob.push(root.position.y)
  let bothUp=true
  for(const foot of feet){
   v.setFromMatrixPosition(foot.m.matrixWorld)
   const supported=v.y<.119
   if(supported){
    bothUp=false
    if(foot.was){held++;slip=Math.max(slip,foot.p.distanceTo(v))}
    else if(i>60)steps++
   }
   knees.push(degrees(foot.m.parent.quaternion.angleTo(foot.m.parent.quaternion.clone().identity())))
   lifts.push(v.y-.118215)
   if(i>60){
    const dist=v.distanceTo(foot.p)
    travel=Math.max(travel,dist)
    if(i>61)jerks.push(Math.abs(dist-foot.dist))
    foot.dist=dist
   }
   foot.was=supported;foot.p.copy(v)
  }
  if(bothUp)flight++
 }
 return {stepsIn3s:steps,held,slipMm:round(1000*slip),airFrames:flight,footLift:round(Math.max(...lifts)),knee:round(Math.max(...knees)),turn:round(span(turns)),roll:round(span(rolls)),rise:round(span(hipHeight)),lean:round(span(leans)),leanAvg:round(leans.reduce((a,b)=>a+b)/leans.length),sway:round(span(sways)),bob:round(span(bob)),peakFootStep:round(travel),deltaP90:round(p90(jerks))}
}
export function liveTrack(role,edition){
 const r=start('ШЛЮЗ-8',role.id,role.weapon,0)
 const s=encounter(Object.assign(r,{stage:'battle',edition,sector:0,depth:0,node:{kind:'battle',id:'0-0',depth:0,task:'clear'}}))
 const h=makeHero(role.id,role.weapon),p=s.p
 const samples=[]
 let crossing=0,travel=0,speed=0,cast=0,dash=0
 for(let i=0;i<260;i++){
  const prevX=p.x,prevZ=p.z
  const side=i>142&&i<213
  tick(s,{x:side?.86:0,z:i<147?-1:side?.5:0,aim:{x:p.x+.3,z:p.z-4},fire:i>120&&i<150,dash:i===52})
  const d=Math.hypot(p.x-prevX,p.z-prevZ)
  if(i>10&&i<40)speed+=d/dt/29
  travel+=d
  if(p.dash>0)dash++
  if(p.attack>0)cast++
  if(!crossing&&s.world.complex.changes)crossing=i
  h.rotation.y=p.a
  h.position.set(p.x,s.world.floor(p.x,p.z)||0,p.z)
  animateHero(h,Object.freeze({...p}),dt,s.t,false,s.world,Object.freeze({...s.kit}))
  h.updateMatrixWorld(true)
  const q=h.getObjectByName('ankle1')
  samples.push(v.setFromMatrixPosition(q.matrixWorld).clone())
 }
 return {crossing,travel:round(travel),speed:round(speed),dash,cast,settled:round(samples.at(-1).distanceTo(samples.at(-5))),finite:samples.every(q=>q.toArray().every(Number.isFinite))}
}
export function assay(edition=7){
 return roles.map(r=>({role:r.id,speed:r.speed,track:liveTrack(r,edition),...Object.fromEntries(Object.entries(directions).map(([id,a])=>[id,trace(r,a)]))}))
}
if(import.meta.main)console.log(JSON.stringify(assay(Number(process.argv[2])||7)))
