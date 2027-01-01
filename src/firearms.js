import {ricochet} from './contact.js'
import {angle,dist} from './room.js'
const {sin,cos,hypot,min,max,abs,PI}=Math
export const clear=(s,a,b,r=.028)=>!s.lineOfSight||s.lineOfSight(a,b,r)
export function endpoint(s,p,a,d,r=.02){
 const dx=sin(a),dz=cos(a),at=u=>({x:p.x+u*dx,z:p.z+u*dz})
 const to=at(d)
 if(!s.lineOfSight||clear(s,p,to,r))return to
 let lo=0,hi=d
 for(let k=0;k<10;k++){
  const mid=(lo+hi)*.5
  if(clear(s,p,at(mid),r))lo=mid
  else hi=mid
 }
 return at(lo)
}
export function shot(s,e,a,speed,dmg,r,color,life,extra={}){
 if(s.bullets.length>=150)return
 const x=sin(a),z=cos(a),origin={x:e.x+x*e.r*.76,z:e.z+z*e.r*.76}
 if(!clear(s,e,origin,.025)){ricochet(s,extra,e.x,e.z,a);return}
 s.bullets.push({owner:e,...origin,vx:speed*x,vz:speed*z,dmg,r,color,time:life,...extra})
}
export function shoot(s,mark,charge,damage){
 const {p,weapon:w}=s
 const heavy=p.heavy,id=w.id,damageBase=w.dmg*p.strength
 const launch=(a,speed,d,r,props={},time=w.range/speed)=>shot(s,p,a,speed,d,r,w.color,time,{friend:true,shot:s.shots,heavy,weapon:id,...props})
 const size=s.has('sweep')?1.55:1
 if(id==='rail'){
  const width=(heavy?.72:.29)*size
  const to=endpoint(s,p,p.a,w.range)
  s.fx('beam',p.x,p.z,width,w.color,{X:to.x,Z:to.z,ttl:.24})
  let hit=false
  const dx=sin(p.a),dz=cos(p.a),len=dist(to,p)
  for(const e of s.targets()){
   const along=(e.x-p.x)*dx+(e.z-p.z)*dz
   if(e.hp>0&&along>0&&along<len&&clear(s,p,e)&&abs((e.x-p.x)*dz-(e.z-p.z)*dx)<width*.5+e.r){
    damage(s,e,damageBase*(heavy?2:1));hit=true
   }
  }
  if(len<w.range-.04)ricochet(s,{friend:true},to.x,to.z,p.a)
  if(hit&&mark(s))charge(s,3)
 }else if(id==='scatter'){
  if(heavy){
   launch(p.a,15,damageBase*7.9,.27*size,{capsule:true})
  }else{
   for(let i=-3;i<=3;i++)launch(p.a+i*(p.packed?.074:.109),21-abs(i)*.27,damageBase,.126*size,{pellet:true})
  }
  s.shake=max(s.shake,heavy?.114:.068)
 }else if(id==='plasma'){
  if(heavy){
   launch(p.a,23,damageBase*(2.1+5.4*p.heat),(.21+.125*p.heat)*size,{burst:true,heat:p.heat})
  }else launch(p.a+.022*sin(s.shots*2.7),25,damageBase*(1+.29*p.heat),.12*size,{heat:p.heat})
 }else if(id==='disc'){
  if(heavy)for(let k=0;k<3;k++){
   launch(p.a+2*k*PI/3,0,damageBase*.9,.27*size,{orbit:p.a+2*k*PI/3,cycle:-1,pierce:new Set()},1.74)
  }else launch(p.a,18,damageBase,.29*size,{boomerang:true,pierce:new Set(),out:.5},1.42)
 }else{
  const count=id==='bio'?heavy?6:2:id==='arc'&&heavy?3:id==='rifle'&&heavy?5:1
  const speed=id==='gravity'?13:id==='bio'?18:23
  const r=(id==='gravity'?.29:.135)*size
  for(let j=0;j<count;j++)launch(p.a+(j-(count-1)*.5)*(id==='bio'?.112:.15),speed,damageBase*(id==='gravity'&&heavy?2:id==='arc'&&heavy?1.26:1),r,p.piercingLoad?{pierce:new Set(),needle:true,color:0xffda73}:undefined)
 }
}
function turnBack(v){
 v.returning=true;v.pierce.clear()
}
export function moveRound(s,v,dt){
 const p=s.p
 v.time-=dt
 if(v.orbit!==undefined){
  const age=1.74-v.time,u=v.orbit+age*7.48
  const radius=min(2.38+.52*sin(age*6.2),.49+age*7,.48+v.time*8)
  const to=endpoint(s,p,u,radius,.16)
  v.x=to.x;v.z=to.z;v.vx=cos(u)*17;v.vz=-sin(u)*17
  const cycle=Math.floor(age*.94)
  if(v.cycle!==cycle){v.pierce.clear();v.cycle=cycle}
  return dist(p,v)>.18
 }
 if(v.boomerang){
  if(!v.returning&&(v.out-=dt)<=0)turnBack(v)
  if(v.returning){
   const a=angle(v,p)
   v.vx=sin(a)*21;v.vz=cos(a)*21
   if(dist(p,v)<.52){v.time=0;return false}
  }
 }
 if(v.track>0){
  if((v.track-=dt)<=0&&v.focus){
   const u=angle(v,v.focus)
   v.vx=sin(u)*20;v.vz=cos(u)*20
  }
 }
 const old={x:v.x,z:v.z}
 v.x+=v.vx*dt;v.z+=v.vz*dt
 if(s.blocked(v,v.r*.7)||(s.world&&s.world.tileAt(old.x,old.z)!==s.world.tileAt(v.x,v.z)&&!clear(s,old,v,.01))){
  v.x=old.x;v.z=old.z
  if(v.boomerang&&!v.returning){turnBack(v);return false}
  v.time=0
  if(!v.capsule){
   if(v.friend)ricochet(s,v,v.x,v.z,Math.atan2(v.vx,v.vz))
   else s.fx('spark',v.x,v.z,.38,v.color)
  }
  return false
 }
 return true
}
export function onImpact(s,v,e,damage,area,mark,charge){
 if(v.pierce?.has(e)||!clear(s,v,e,.01))return
 if(mark(s,v.shot))charge(s,1)
 if(v.capsule){detonate(s,v,area);return}
 let force=0,d=v.dmg
 if(v.pellet){
  const q=hypot(e.x-s.p.x,e.z-s.p.z)
  d*=max(.43,1-max(0,q-2.7)*.095)
  if(!e.boss&&e.shoved!==v.shot){e.shoved=v.shot;force=min(.53,1.52/max(1,q))}
 }
 if(v.burst){
  e.burn=1.6+v.heat
  s.fx('blast',e.x,e.z,1.4+v.heat,0xff6497)
  if(v.heat>.42)area(s,e,2.1+v.heat,26*v.heat,0,2*PI,0,'thermal')
 }
 damage(s,e,d,'direct',force,v.heavy,v.shot,v)
 if(v.pierce){v.pierce.add(e);if(v.needle&&v.pierce.size>=2)v.time=0}
 else v.time=0
}
export function detonate(s,v,area){
 if(v.detonated)return
 v.time=0;v.detonated=true
 s.fx('blast',v.x,v.z,3.04,v.color)
 s.sound('boom')
 s.shake=max(s.shake,.107)
 return area(s,v,3.04,v.dmg,0,2*PI,.76,'blast',true,v.shot)
}
