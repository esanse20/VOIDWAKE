// Isolate the same rifle and two modules at each guardian. Only the
// input policy changes once an encounter has been created. Not a route,
// a player time estimate, or a recommendation to stop using the skill.
import assert from 'node:assert/strict'
import {start,advance,options,enter} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {equipmentState} from '../src/value7.js'
import {deliberate} from './choices.js'

const seed='ЛАБ-2',rows=[]
function duel(n,policy){
 const r=start(seed,'sniper','rifle',0,{specialty:'plot'})
 for(let i=0;i<n;i++){enter(r,options(r)[0].id);advance(r)}
 r.mods=['rapid','focus'];enter(r,options(r)[0].id)
 const s=encounter(r),p=s.p
 assert.equal(s.kind,'boss')
 assert.ok(s.linked.has('volley')&&p.energy===s.energyMax)
 let charges=0,heavy=0,first=null,resets=0,skills=0,atFull=0
 for(let f=0;!s.complete&&!s.done&&f<60*90;f++){
  const i=deliberate(s),clock=s.rig.surge7||0,total=s.shots,skill=p.cd
  if(policy!=='default'){
   if(!charges||policy==='only')i.skill=false
   i.alt=i.fire&&s.rig.surge7>s.t
  }
  tick(s,i)
  if(p.cd>skill)skills++
  if(s.shots!==total){
   if(p.heavy)heavy++
   else if(s.rig.full7[s.shots&63]===s.shots+1)atFull++
  }
  if(s.rig.surge7>clock){
   assert.equal(equipmentState(s,'rapid'),equipmentState(s,'focus'))
   assert.match(equipmentState(s,'rapid'),/ПКМ/)
   charges++
   first??=+s.t.toFixed(2)
  }
  if(clock&&s.rig.surge7===0)resets++
 }
 const used=s.stats.links.volley||0
 assert.ok(s.complete&&p.hp>0)
 assert.equal(used,resets)
 assert.ok(used<=charges&&used<=heavy)
 if(policy!=='default')assert.ok(used>0&&first<2.4)
 rows.push({sector:r.sector+1,policy,shots:s.shots,atFull,heavy,skills,charges,first,used,seconds:+s.t.toFixed(2),hp:Math.round(p.hp)})
}
for(let n=7;n<40;n+=8)for(const policy of ['default','reserve','only'])duel(n,policy)
console.log(JSON.stringify({seed,role:'sniper',weapon:'rifle',style:'plot',mods:['rapid','focus'],rows},null,2))
