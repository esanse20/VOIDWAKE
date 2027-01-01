// Fixed fixtures for all three phases. Once an attack begins only ordinary
// movement and at most one dash are available. At 60 Hz a 12-tick delay
// precedes the first movement. This finds a counterexample to inevitability
// for a particular placement; it is not an all-position guarantee.
import assert from 'node:assert/strict'
import {start} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {makeEnemy} from '../src/ai.js'
import {sequence8} from '../src/pressure8.js'
import {trialMove} from '../src/threatsBoss.js'
import {roles} from '../data/gear.js'
import {bosses} from '../data/beasts.js'
const routes=[null,...Array.from({length:8},(_,n)=>({x:Math.sin(n*Math.PI/4),z:Math.cos(n*Math.PI/4)}))]
function attempt(d,role,trial,phase,cycle,name,wall,direction,dash){
 const r=start('ОКНО-8',role.id,role.weapon,0)
 Object.assign(r,{stage:'battle',sector:d.sector,depth:7,node:{kind:'boss',id:'7-0',depth:7,task:'boss',trial}})
 const s=encounter(r),p=s.p
 const x=wall?s.w-2.8:0,z=wall?s.h-1.1:1.55
 const e=makeEnemy(d.id,x,z-2.55,3.07*(1+s.sector*.35))
 Object.assign(e,{trial,phase,age:3.1,hp:e.max*[0,1,.5,.3][phase],cycle,cd:0,a:0})
 Object.assign(p,{x,z})
 s.enemies=[e];s.spawns=[]
 assert.ok(!s.blocked(p,p.r)&&!s.blocked(e,e.r))
 tick(s,{})
 assert.equal(e.action,name)
 const hit=Math.round(e.windMax*60)
 const until=Math.max(hit+51,...s.warns.map(o=>Math.ceil(o.time*60)+10))
 const margin=Math.min(e.windMax,...s.warns.map(o=>o.delay))
 assert.ok(margin>=.8)
 for(let f=0;f<until&&!s.received;f++){
  const i=f>=12&&direction?{...direction,dash:dash&&f===hit-5}:{}
  tick(s,i)
 }
 return {safe:s.received===0,margin}
}
const samples=[]
for(const d of bosses){
 const alternative=({1:'petals',2:'echo',4:'horizon'})[d.sector]
 for(const trial of alternative?['',alternative]:[''])for(const phase of [1,2,3]){
  const actor={phase,type:d.id,trial}
  const actions=trial?trialMove(actor,d):sequence8({protocol8:true},actor,d)
  for(const [cycle,name] of actions.entries())for(const wall of [false,true])for(const role of roles){
   const q={sector:d.sector,trial,phase,cycle,name,wall,role:role.id}
   outer:for(const dash of [false,true])for(const [i,direction]of routes.entries()){
    if(dash&&!direction)continue
    const {safe,margin}=attempt(d,role,trial,phase,cycle,name,wall,direction,dash)
    if(safe){Object.assign(q,{i,dash,margin});break outer}
   }
   samples.push(q)
  }
 }
}
const failed=samples.filter(q=>q.i==null)
console.log(JSON.stringify({n:samples.length,failed:failed.length,wait:samples.filter(q=>q.i===0).length,dash:samples.filter(q=>q.dash).length,minWind:Math.min(...samples.map(q=>q.margin||Infinity)),examples:failed.slice(0,20),samples}))
assert.equal(failed.length,0)
