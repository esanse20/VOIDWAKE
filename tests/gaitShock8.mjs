import {roles,weapons} from '../data/gear.js'
import {makeHero,animateHero} from '../src/hero.js'
import {Vector3} from '../vendor/three.module.min.js'
const at=(n)=>n.getWorldPosition(new Vector3())
const dt=1/60
// Stress input changes are intentionally sharper than ordinary steering.
// The same track is usable with the old pose code for a real baseline.
export function shock(){
const values=[]
let frames=0,worst=0,who='',tooMany=0
for(const role of roles){
 const h=makeHero(role.id,role.weapon)
 let peak=0,count=0,worstAt='',prev=[],min=10,closest=''
 const p={x:0,z:0,a:0,vx:0,vz:0}
 for(let i=0;i<580;i++){
   const motion=i<60?0:i<100?Math.PI:i<140?Math.PI/2:i<185?-Math.PI/2:i<245?Math.PI/4:i<315?.7:i<420?-1:2.05
   const speed=i>300&&i<400||i>470?0:role.speed
   p.a=i<180?0:i<320?Math.sin(i*.22)*1.48:i<430?0:i<471?Math.PI:0
   p.vx=Math.sin(motion)*speed
   p.vz=Math.cos(motion)*speed
   p.x+=dt*p.vx;p.z+=dt*p.vz
   h.position.set(p.x,0,p.z);h.rotation.y=p.a
   animateHero(h,{...p},dt,i*dt)
   const pos=[at(h.getObjectByName('ankle-1')),at(h.getObjectByName('ankle1'))]
   const separation=pos[0].distanceTo(pos[1])
   if(separation<min){min=separation;closest=i}
   if(prev.length)for(const [j,f] of pos.entries()){
    const step=f.distanceTo(prev[j])
    if(step>peak){peak=step;worstAt=i}
    if(step>.35)count++
   }
   prev=pos
 }
 values.push({id:role.id,peak,worstAt,count,min,closest})
 for(const w of weapons){
  const hero=makeHero(role.id,w.id)
  const support=hero.getObjectByName('support')
  if(!support)continue
  const off=hero.getObjectByName('wrist1')
  for(let i=0;i<150;i++){
   const a=Math.sin(i*.08)*1.2
   hero.rotation.y=a
   const attack=w.rate-(i*dt)%w.rate
   const x=i*role.speed*dt
   hero.position.set(x,0,0)
   animateHero(hero,Object.freeze({a,attack,atkDur:w.rate,x,z:0,vx:role.speed,vz:0}),dt,i*dt)
   frames++
   const error=at(support).distanceTo(at(off))
   if(error>worst){worst=error;who=[role.id,w.id,i]}
   if(error>.003)tooMany++
  }
 }
}
return {values,frames,worst,who,tooMany}
}
if(import.meta.main)console.log(JSON.stringify(shock()))
