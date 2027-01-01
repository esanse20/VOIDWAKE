// Paired checks on actual rescue nodes. Walk, aim and dodge with the same
// policy in both arms. Only the second may press E to transfer shield.
import assert from 'node:assert/strict'
import {start,route} from '../src/run.js'
import {dist} from '../src/room.js'
import {tick,encounter} from '../src/sim.js'
import {transferOffer} from '../src/rescue.js'
import {deliberate} from './choices.js'

const repeat=Number(process.argv[2]||2),round=n=>+n.toFixed(2)
function room(task,role,gun,level,sector,j){
 for(let trial=0;trial<100;trial++){
  const r=start(['ПОМОЩЬ',task,sector,level,role,j,trial].join('-'),role,gun,level)
  r.sector=sector
  const n=route(r).flat().find(v=>v.task===task)
  if(!n)continue
  r.stage='battle';r.node=n;r.depth=n.depth
  r.mods=['plate','wing','edge','frost','shatter','drone','mirror','needle','link','renew'].slice(0,2+sector*2)
  return r
 }
 throw Error('No eligible route')
}
function play(run,assist){
 const s=encounter(structuredClone(run)),p=s.p,q=s.target
 let transfer=null,dock=null
 for(let k=0;k<60*60&&!p.death&&!s.complete;k++){
  const i=deliberate(s)
  i.use=false
  if(!i.dash&&dist(p,q)>1.86)Object.assign(i,s.toward(p,q))
  const offer=transferOffer(s)
  if(assist&&offer?.ready&&!i.dash&&(offer.docking||offer.amount>=40)){
   i.tapUse=true;i.use=true
  }
  tick(s,i)
  if(q.docked&&dock===null)dock=round(s.t)
  if(q.powered&&!transfer)transfer={time:round(s.t),cost:offer.cost,amount:round(offer.amount)}
 }
 assert.ok(p.death||s.complete,run.seed)
 assert.ok(!q.powered||assist)
 return {result:p.death?'death':s.failed?'lost':'success',sec:round(s.t),hp:round(p.hp),shield:round(p.shield),
   hull:round(Math.max(0,q.hp)),hurt:round(s.received),kills:s.kills,plan:s.world.id,dock,transfer}
}
for(const task of ['defend','escort'])for(const level of [0,5,10])for(let sector=0;sector<5;sector++){
 for(const [role,gun] of [['vanguard','blade'],['sniper','rifle']])for(let i=0;i<repeat;i++){
  const r=room(task,role,gun,level,sector,i)
  const base=play(r,false),powered=play(r,true)
  if(!powered.transfer)assert.deepEqual(base,powered)
  console.log(JSON.stringify({seed:r.seed,node:r.node.id,task,sector,level,role,gun,base,powered}))
 }
}
