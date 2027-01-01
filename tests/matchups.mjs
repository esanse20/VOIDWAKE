// Isolate the suit, weapon and Q choice at the last boss on difficulty 10.
// No imported save, route purchases, additional tech, sector field or contract.
import assert from 'node:assert/strict'
import {roles,modules} from '../data/gear.js'
import {start,route} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {deliberate} from './choices.js'

const mods=['plate','wing','renew','guard','pulse','mirror','edge','frost','shatter','claw','fang','motor']
const repeat=Number(process.argv[2]||8)
const round=n=>+n.toFixed(2)
assert.ok(mods.every(id=>modules.some(m=>m.id===id)))
assert.equal(new Set(mods).size,12)

function duel(seed,role,gun,skills){
 const run=start(seed,role,gun,10)
 Object.assign(run,{sector:4,depth:7,stage:'battle',mods:[...mods]})
 run.node=route(run)[7][0]
 const s=encounter(run),p=s.p
 assert.ok(s.kind==='boss'&&s.level===10&&p.hp===s.max&&p.shield===s.shieldMax&&p.charge===0)
 let skillsUsed=0
 for(let k=0;k<60*240&&!s.done;k++){
  const i=deliberate(s),cooldown=p.cd
  // Leave the secondary attack decision untouched when suppressing Q.
  if(!skills)i.skill=false
  tick(s,i)
  if(p.cd>cooldown)skillsUsed++
 }
 assert.ok(['reward','death'].includes(s.done))
 if(!skills)assert.equal(skillsUsed,0)
 return {win:s.done==='reward',seconds:round(s.t),hp:round(p.hp),shield:round(p.shield),
   dealt:round(s.dealt),hurt:round(s.received),skill:skillsUsed,perfect:s.perfect,resonance:s.stats.resonances,cause:s.source||''}
}
for(let n=1;n<=repeat;n++){
 const seed='ПОРОГ-'+n
 for(const gun of ['hammer','rifle'])for(const {id:role} of roles){
   const active=duel(seed,role,gun,true),silent=duel(seed,role,gun,false)
   console.log(JSON.stringify({seed,role,gun,mods,active,silent}))
 }
}
