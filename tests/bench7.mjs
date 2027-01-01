// Single module paired with an empty socket, same loadout and instructions.
// Forensic measurements only: the controlled module can be locked in a real
// expedition. No AI or stat override. The pilot makes no use of secret routes.
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {roles,modules} from '../data/gear.js'
import {circuits} from '../data/circuits.js'
import {deliberate} from './choices.js'
import {holdPosition} from './threshold7.js'
const cases=[['battle',0,2,'АНКЕР-26'],['elite',2,3,'ПАГУБА-47'],['boss',1,7,'СЛЕД-700']]
function measure(set,id,role,gun,[kind,sector,depth,seed]){
 const r=start(seed,role,gun,3)
 Object.assign(r,{stage:'battle',sector,depth,node:{kind,depth,id:depth+'-0',task:kind==='boss'?'boss':'clear'},mods:[...set],charge:60})
 const s=encounter(r)
 let activity=0,damage=0,startSeconds=null,near=0,close=0,full=0
 for(let f=0;f<60*192&&!s.done;f++){
  if(s.complete)break
  const i=holdPosition(s,deliberate(s))
  if(i.aim){
   if(startSeconds===null)startSeconds=s.t
   activity++
   if(Math.hypot(s.p.x-i.aim.x,s.p.z-i.aim.z)<3)near++
   if(s.world?.complex?.current?.tiles.length<6)close++
   if(s.p.energy>=s.energyMax)full++
  }
  tick(s,i)
 }
 return {id,role,gun,kind,goal:s.complete?'won':s.done||'time',t:+s.t.toFixed(2),hp:+s.p.hp.toFixed(2),shield:+s.p.shield.toFixed(3),
  hurt:+s.received.toFixed(2),kills:s.kills,fired:s.shots,hit:s.hits,activity,near,close,full,links:s.stats.links,events:s.rig?.events,erased:s.rig?.erased,energy:Math.floor(s.p.energy),z:Math.round(s.p.charge),sources:Object.fromEntries(Object.entries(s.stats.sources).map(([k,v])=>[k,Math.round(v)]))}
}
const items=[['',[]],...modules.map(m=>[m.id,[m.id]]),...circuits.map(c=>[':'+c.id,[c.a[0],c.b[0]]])]
for(const [id,set]of items){
 if(process.argv.length>2&&!process.argv.slice(2).includes(id||'none'))continue
 for(const {id:p,weapon} of [...roles,{id:'sniper',weapon:'rail'}])for(const q of cases)console.log(JSON.stringify(measure(set,id,p,weapon,q)))
}
