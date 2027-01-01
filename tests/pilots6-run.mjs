// Independent deterministic campaigns. All actions go through the public
// simulation, inventory and route interfaces. No fixture changes in battle.
import {start,enter,resolve,options,advance,finish} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {fresh,parse} from '../src/save.js'
import {bank} from '../src/discovery.js'
import {provision} from '../src/provisions.js'
import {roles} from '../data/gear.js'
import {deliberate,prepareRoute,peaceful,selectCard,chooseNode} from './choices.js'
import assert from 'node:assert/strict'
import {access,chooseEnding,signals} from '../data/transmissions.js'
import {chooseEvent} from '../src/run.js'
import {embark} from '../src/academy.js'
import {search} from './sidepath.js'
function fly({id,weapon},seed,ending=null){
 const all=ending!==null
 const v=fresh(),r=v.run=start(seed,id,weapon)
 // Open only the pilot's starter in this test profile. No perks, modules,
 // resource grants, extra health, hull research or changes to combat.
 if(all){
  assert.ok(v.roles.includes(id)&&v.weapons.includes(weapon))
  assert.ok(embark(v,r))
 }else{
  if(!v.roles.includes(id))v.roles.push(id)
  if(!v.weapons.includes(weapon))v.weapons.push(weapon)
 }
 let uses=0,casts=0,bursts=0,time=0
 const log=[]
 while(r.cleared<40){
  assert.equal(r.stage,'map')
  prepareRoute(r)
  if(r.contour.grid<1)provision(r,'grid')
  if(r.depth===7)provision(r,'guard')
  const opts=options(r)
  let [next]=chooseNode(r,opts)
  if(all){
   const rescue=opts.find(n=>n.kind==='rescue'||n.task==='evac'),signal=opts.find(n=>n.kind==='signal')
   if(!r.rescued&&rescue)next=rescue.id
   else if(r.records<2&&signal)next=signal.id
  }
  enter(r,next)
  const checkpoint=JSON.stringify(v)
  assert.equal(JSON.stringify(parse(checkpoint)),checkpoint,'checkpoint '+r.cleared)
  const s=encounter(r)
  if(all&&s.peaceful&&r.depth===3)search(s,{ordinal:1})
  let fired=0
  for(let f=0;!s.done&&f<60*230;f++){
   const skill=s.p.cd,res=s.p.res
   tick(s,deliberate(s))
   if(s.p.cd>skill){casts++;fired++}
   if(s.p.res>res)bursts++
  }
  if(!s.done)return {id,seed,error:'time',next,task:s.task,x:s.p.x,z:s.p.z,t:s.t,door:s.nearestLock?.kind,level:r.cleared}
  if(s.done==='death')return {id,seed,error:'death',next,level:r.cleared,task:s.task}
  bank(s);time+=s.t
  uses+=s.pack6?.casts||0
  log.push([r.node.id,Math.round(s.p.hp),fired])
  if(s.done==='terminal'){
   r.visited=true;r.time+=s.t
   if(all&&r.node.kind==='signal')assert.ok(chooseEvent(r,0,r.cargo?.at(-1)))
   else peaceful(r,true)
  }
  else{
   resolve(s)
   if(r.stage==='reward')selectCard(r)
   else if(r.stage==='failed')advance(r)
   else assert.equal(r.stage,'victory')
  }
 }
 assert.equal(r.stage,'victory')
 assert.equal(r.bosses,5)
 assert.equal(log.length,40)
 assert.ok(casts>0&&bursts>0)
 if(roles.slice(6).some(role=>role.id===id))assert.equal(uses,casts)
 if(all){
  assert.deepEqual(access(r).map(q=>q[2]),[true,true,true,true])
  assert.ok(chooseEnding(r,ending))
  assert.equal(finish(v,r).ending,ending)
  assert.equal(parse(JSON.stringify(v)).history[0].ending,ending)
  return {id,seed,ending,cleared:r.cleared,bosses:r.bosses,records:r.records,secrets:r.secrets,rescued:r.rescued,fragments:signals(r).length}
 }
 const report=finish(v,r)
 assert.equal(parse(JSON.stringify(v)).wins,1)
 return {id,weapon,seed,rooms:log.length,bosses:r.bosses,casts,bursts,kills:r.kills,time:Math.ceil(time),gain:report.gain,log}
}
let failures=0
if(process.argv[2]==='--endings'){
 for(const i of [0,1,2,3]){
  const result=fly(roles.find(r=>r.id==='cryo'),'ПОЛЮС-19',i)
  assert.equal(result.ending,i,JSON.stringify(result))
  console.log(JSON.stringify(result))
 }
}else for(const role of roles){
 if(process.argv.length>3&&!process.argv.slice(3).includes(role.id))continue
 const result=fly(role,process.argv[2]||'ПОЛЮС-19')
 console.log(JSON.stringify(result))
 if(result.error)failures++
}
assert.equal(failures,0)
