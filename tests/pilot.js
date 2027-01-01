// Deterministic playtester. The driver receives only a simulation and produces normal input.
import {destination,present} from '../src/compartments.js'
import {angle,dist} from '../src/room.js'
import {inside} from '../src/sim.js'
import {missionTarget} from '../src/missions.js'

// Use only the same route clues, energy bars and transmission marks as the
// player. Interaction is a single press, never held over a shield payment.
function missionInput(s,i,to,d){
 const {p,mission:m}=s
 i.use=false
 if(to.hot&&p.shield<18){
  if(d<3.25)Object.assign(i,s.toward(p,s.start))
  else if(d<4)i.x=i.z=0
  return
 }
 if(d<.76)i.x=i.z=0
 if(to.kind==='dock'||m.stage==='hold')return
 if(d<1.38&&!p.interact&&!p.dash&&!s.pressed)i.tapUse=true
}
export function pilot(s){
 const p=s.p,W=s.weapon
 const live=s.enemies.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))
 const e=live[0],job=s.mission&&!s.complete
 let to=s.complete?s.door:s.peaceful?s.terminal:job?missionTarget(s):s.items.find(o=>!o.used&&o!==s.target)||e||(!s.spawns.length&&destination(s))||s.target
 if(!s.complete&&s.target&&!present(s,s.target))to=s.target
 if(job&&s.mission.stage==='carry'&&!s.mission.line&&s.run.contour){
  const {grid,cells}=s.run.contour
  if(grid<0||cells>=5||grid>=2)to=s.mission.units.find(o=>o.line===(grid<0||cells>=5?'grid':'cells'))
 }
 const i={use:!!to&&dist(p,to)<1.76,res:true}
 if(!to)return i
 const n=s.toward(p,to),d=dist(p,to)
 i.x=n.x;i.z=n.z
 if(s.complete||s.peaceful)return i
 if(job)missionInput(s,i,to,d)
 const enemy=to.kind==='destroy'?to:e
 if(!enemy)return i
 i.aim=enemy
 const range=dist(p,enemy),a=angle(p,enemy),foe=to===enemy
 if(foe){
  const reach=W.arc?W.range*.62+enemy.r*.7:6.4
  if(range<reach&&(!s.lineOfSight||s.lineOfSight(p,enemy))){const u=Math.sin(s.t*1.35)>0?1:-1
   const c=range<reach*.69?-.49:0
   i.x=Math.cos(a)*u+n.x*c;i.z=-Math.sin(a)*u+n.z*c}
 }
 const danger=s.warns.find(o=>o.time<.14&&inside(o,p))||s.bullets.find(b=>!b.friend&&dist(p,b)<1.17)
 if(danger){i.dash=true;i.x=Math.cos(a);i.z=-Math.sin(a)}
 if(range<(W.arc?W.range+enemy.r*.4:14)){
  i.fire=true;i.alt=p.energy>67&&range<3.6
 }
 i.skill=range<(s.role.id==='sniper'?14:4.2)
 return i
}
