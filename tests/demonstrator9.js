// Scenario staging for film9 only. Rehearse a short input sequence on a
// disposable copy before recording it with the regular renderer and HUD.
import {start,enter,options,advance} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {localize,doorBlock,cleared} from '../src/compartments.js'
import {observe,useSite} from '../src/discovery.js'
import {roles} from '../data/gear.js'
import {dist} from '../src/room.js'
export const menus='reward order recycle forge gear tune contract risk develop money'.split(' ')
const terminals='repair shop service signal ruin anomaly'.split(' ')
const work='grid seal evac echoes'.split(' ')
const collect='collect escape lasers destroy'.split(' ')
const combat='link res defend escort survive precision hunt boss'.split(' ')
export function loadout(i=0){
 const r=start('ШКОЛА-'+i,'sniper','rifle',0,{contract:'tuner'})
 Object.assign(r,{credits:386,parts:12,hp:32,mods:['rapid','focus','wing','plate','drone','frost'],inventory:['rifle','disc'],cargo:['claw','coil','mine']})
 return r
}
function station(type){
 for(let i=0;i<90;i++){
  const r=loadout(i)
  for(let n=0;n<7;n++){
   const choices=options(r),node=choices.find(q=>q.kind===type)
   if(node){enter(r,node.id);return r}
   if(!choices.length)break
   enter(r,choices.at(-1).id);advance(r)
  }
 }
 throw Error(type)
}
function position(s,q,x,z){
 Object.assign(s.p,{x,z,a:Math.atan2(q.x-x,q.z-z)})
 s.move(s.p,0,0);localize(s)
 if(s.world)observe(s)
}
function path(s,q,k){
 // Only the starting mark is staged. All subsequent motion uses player input.
 const cell=s.world?.complex?.at(q)
 for(const length of [4.25,3.55,2.85,2.25,1.66]){
  for(let i=0;i<16;i++){
   const a=(i%2?1:-1)*Math.ceil(i/2)*Math.PI/8
   const x=q.x+length*Math.sin(a),z=q.z+length*Math.cos(a)
   if(s.world&&!s.world.tileAt(x,z)||cell&&cell!==s.world.complex.at({x,z}))continue
   if(s.obstacles.some(b=>Math.hypot(x-b.x,z-b.z)<b.r+.43))continue
   if(s.obstacles.some(b=>dist(b,q)>.18&&[.25,.5,.75].some(f=>Math.hypot(x+(q.x-x)*f-b.x,z+(q.z-z)*f-b.z)<b.r+.43)))continue
   position(s,q,x,z);return true
  }
 }
 return false
}
function setup(id,n=0){
 const skill=id.startsWith('skill-'),fight=skill||combat.includes(id),panel=terminals.includes(id)
 const role=skill?id.slice(6):id==='link'?'cryo':'sniper'
 const kind=work.includes(id)?'station':id==='boss'?'boss':id==='hunt'?'mini':id==='vault'?'vault':'battle'
 const task=kind==='vault'?null:work.includes(id)||collect.includes(id)||combat.includes(id)&&!['link','res'].includes(id)?id:'clear'
 const r=panel?station(id==='service'?'shop':id):start('УРОК-'+n,role,roles.find(v=>v.id===role).weapon)
 if(!panel){
  let depth=id==='beacon'?0:3
  Object.assign(r,{stage:'battle',sector:id==='beacon'?0:n%4,depth,charge:id==='res'?100:30,node:{id:depth+'-0',kind,task,depth}})
  if(id==='med')r.hp=40; if(id==='depot'){r.contour.chain={at:0,tone:1};r.cleared=3}
  if(id==='link')r.mods=['frost','shatter']
 }
 const s=encounter(r),p=s.p,h=s.world?.complex,w=s.world
 let obj,goal,skip=false
 if(fight){
  if(h){const center=h.rooms.find(q=>q.k==='core')
   const slot=center.tiles.reduce((a,b)=>Math.hypot(a.x,a.z-3)<Math.hypot(b.x,b.z-3)?a:b)
   position(s,{x:0,z:-4},slot.x,slot.z+.8)}
  if(id==='escort'){
   // Stage the final metres instead of asking for a hand-off in transit.
   const q=s.target,b=s.door
   Object.assign(q,{x:b.x,z:b.z+1.47})
   if(!w.tileAt(q.x,q.z)||s.blocked(q,q.r||.45)||!path(s,q))return
  }else{
   if(s.target){s.target.hp-=75;path(s,s.target)}
   for(let i=0;i<63;i++)tick(s,{})
  }
 }else if(['hatch','lock'].includes(id)){
  obj=h.doors.find(d=>!!doorBlock(s,d)===(id==='lock')&&(id==='lock'?[d.a.k,d.b.k].includes('out'):true))
  if(!obj)return
  const side=obj.a.k==='out'||obj.a.k==='locker'?1:-1
  position(s,obj,obj.x+side*obj.di*3.4,obj.z+side*obj.dj*3.4)
  goal={x:obj.x-side*obj.di*3.5,z:obj.z-side*obj.dj*3.5}
 }else{
  const site=k=>w?.sites.find(a=>a.kind===k)
  if(['depot','echo','express'].includes(id)){
   const box=site('cache')
   if(!box)return
   box.locked=false
   position(s,box,box.x+.92,box.z)
   useSite(s,{use:true});s.pressed=false;p.interact=0
   if(!box.used)return
   if(id==='express'){
    const e=site('echo');if(!e)return
    position(s,e,e.x+.98,e.z);useSite(s,{use:true});p.interact=0;s.pressed=false
   }
   if(id==='depot'&&w.depot)w.depot.open=true
   s.readUntil=0;s.until=0
  }
  if(id==='exit'||id==='breach'){s.complete=true;cleared(s);s.enemies=[];s.spawns=[]}
  obj=panel||kind==='vault'?s.terminal:id==='exit'?s.door:id==='breach'?s.secret:
   id==='depot'?w.sites.find(q=>q.depot):id==='express'?w.sites.find(q=>q.express):
   work.includes(id)||collect.includes(id)?s.items[id==='escape'?s.key:0]:site(id)
  if(!obj||!path(s,obj,n))return
  if(id==='cache')obj.locked=false
 }
 const initial={x:p.x,z:p.z}
 const input=t=>{
  if(fight){
   const nearest=s.enemies.filter(e=>e.hp>0).sort((a,b)=>dist(p,a)-dist(p,b))[0]
   const target=s.target||nearest||{x:0,z:-2}
   const d=Math.max(.1,dist(p,target)),reach=s.target?1.27:skill?2.45:4.7
   const move=d>reach?1:0
   return {x:t<51?(target.x-p.x)*move/d:t>90?Math.sin(t*.04)*.84:0,z:t<51?(target.z-p.z)*move/d:t>90?-.4:0,
    aim:nearest||target,fire:id==='link'||t>66||id==='precision'||id==='hunt'||id==='skill-beacon'&&t<38,auto:true,
    skill:skill&&t===47||id==='link'&&t===64,res:id==='res'&&t===38,dash:(id==='survive'||id==='boss')&&t===91,
    use:!!s.target&&t>=(id==='escort'?64:44),tapUse:t===(id==='escort'?64:44)}
  }
  const q=goal||obj,d=Math.max(.01,dist(p,q)),speed=t<9||d<(id==='destroy'?2.7:goal?.36:1.26)?0:1
  const use=!goal&&id!=='destroy'&&t>49&&t%22<9
  return {x:(q.x-p.x)*speed/d,z:(q.z-p.z)*speed/d,aim:obj,fire:id==='destroy'&&t>38,use,tapUse:use&&t%22===0}
 }
 let seen=false
 const frame=t=>{
  if(!s.done&&!s.vault)tick(s,input(t))
  if(id==='express'||id==='lift'){if(s.lift)seen=true;return}
  if(s.complete&&id==="vault"||s.lift||obj?.used||s.vault||s.done||s.usedSkill||s.p.res||s.steps||s.stats.resonances)seen=true
 }
 function result(){
   return {ok:s.target?!!s.target.powered:skill?!!s.usedSkill:panel?s.done==='terminal':id==='hatch'?obj.passages>0:id==='lock'?!!doorBlock(s,obj)&&dist(p,obj)<1.9:id==='link'?Object.keys(s.stats.links).length>0:fight?s.shots>0||seen:seen||id==='seal'&&!!s.notice||id==='evac'&&!!s.notice,
   id,n,dist:+dist(initial,p).toFixed(2),status:s.done||s.notice||'',links:s.stats.links,used:obj?.used,task:s.task,shots:s.shots}
 }
 return {s,r,frame,result,panel,id}
}
export function demonstration(id){
 let answer
 for(let n=0;n<35;n++){
  const a=setup(id,n)
  if(!a)continue
  for(let i=0;i<192;i++)a.frame(i)
  answer=a.result()
  if(answer.ok)return setup(id,n)
 }
 throw Error('rehearsal '+id+' '+JSON.stringify(answer))
}
