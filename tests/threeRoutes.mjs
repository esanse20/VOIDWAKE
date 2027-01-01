// Three complete deterministic policies for the same unmodified start.
// Includes boarding fees, terminal outcomes and physical detours. Never
// creates inventory, station flags or rewards by hand.
import {start,enter,resolve,options,advance,finish} from '../src/run.js'
import {encounter,tick} from '../src/sim.js'
import {fresh,parse} from '../src/save.js'
import {bank} from '../src/discovery.js'
import {trialNow,armTrial,stationRate} from '../src/contour.js'
import {provision} from '../src/provisions.js'
import {canRisk} from '../src/salvage.js'
import {types,sectors} from '../data/world.js'
import {missions} from '../data/missions.js'
import {search} from './sidepath.js'
import {deliberate,prepareRoute,peaceful,selectCard} from './choices.js'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const label=n=>n.label||missions[n.task]?.name||types[n.kind][0]
function chart(r){
 const {grid,spores,cells,keys,shelter}=r.contour
 return {grid,spores,cells,keys,shelter,tax:Math.round((stationRate(r)-1)*100),credits:r.credits}
}
export const policies=['safe','bold','shortcut']
export function simulate(seed,policy){
 const v=fresh(),r=v.run=start(seed,'vanguard','blade')
 const track=[],history=[]
 for(let sector=0;sector<5;sector++){
  const route=[],row={sector,enter:chart(r),route}
  track.push(row)
  for(let depth=0;depth<8;depth++){
   assert.ok(r.stage==='map'&&r.sector===sector&&r.depth===depth)
   prepareRoute(r)
   if(policy==='safe'&&r.contour.grid<1)provision(r,'grid')
   if(depth===7){
    if(policy==='bold'&&trialNow(r)?.open)armTrial(r)
    provision(r,policy==='bold'?'raid':'guard')
   }
   function rank(n){
    if(n.branch===policy)return 100
    if(n.trial==='echo'&&policy==='shortcut')return 95
    if(depth===2&&policy==='shortcut'&&n.kind==='signal')return 85
    if(depth===3&&n.kind==='shop')return 70
    if(depth===4&&n.branch==='safe')return 55
    if(policy==='safe'&&(['evac','seal','grid'].includes(n.task)||n.kind==='rescue'))return 42
    if(policy==='bold'&&n.kind==='elite')return 42
    if(policy==='shortcut'&&['signal','ruin','cache'].includes(n.kind))return 42
    return ({shop:15,signal:12,repair:8,cache:16,station:10,ruin:13,elite:5})[n.kind]||6
   }
   const opts=options(r).sort((a,b)=>rank(b)-rank(a))
   const n=opts[0],risk=policy==='bold'&&canRisk(n)
   if(depth===4)Object.assign(row,{before:chart(r),name:label(n),branch:n.branch,access:n.access||'free'})
   route.push({id:n.id,kind:n.kind,task:n.task||'',trial:n.trial||'',name:label(n),reason:n.reason||'',risk})
   enter(r,n.id,risk)
   const checkpoint=JSON.stringify(v)
   assert.equal(JSON.stringify(parse(checkpoint)),checkpoint,'non-repeatable entrance '+[sector,depth])
   const s=encounter(r)
   if(policy==='shortcut'&&s.peaceful)search(s,{ordinal:1})
   for(let f=0;!s.done&&f<60*230;f++)tick(s,deliberate(s))
   assert.ok(s.done,'time cap '+[policy,sector,depth,n.kind,n.task,s.t,s.p.x,s.p.z,s.place,s.target?.x,s.target?.z,s.outside,s.wave,s.complete,JSON.stringify(deliberate(s),(k,v)=>k==='aim'?v?.type:v)])
   bank(s)
   if(s.done==='terminal'){r.visited=true;r.time+=s.t;peaceful(r,true)}
   else{
    resolve(s)
    if(r.stage==='reward')selectCard(r)
    else if(r.stage==='failed')advance(r)
    else assert.equal(r.stage,'victory','mission '+[policy,sector,n.id,r.source])
   }
   if(depth===4)Object.assign(row,{after:chart(r),failed:s.failed||false,following:options(r).map(x=>label(x))})
   history.push({t:s.t,k:s.kills,hp:s.p.hp,flags:s.stats.links})
  }
  row.exit=chart(r)
 }
 assert.equal(r.stage,'victory');assert.equal(r.bosses,5)
 const report=finish(v,r)
 assert.equal(JSON.stringify(parse(JSON.stringify(v))),JSON.stringify(v))
 return {policy,seed,track,history,metrics:{time:report.time,crew:r.rescued,failures:r.contour.fails,depot:r.contour.found,
  secrets:r.secrets,risk:r.risks,kills:r.kills,data:report.gain,spent:r.accounts.spent,credits:r.credits,branch:r.contour.bold,shortcuts:r.contour.crossed}}
}
export function timelines(seed='ПОЛЮС-19'){
 const results=policies.map(policy=>simulate(seed,policy))
 for(const row of results){
  assert.deepEqual(simulate(seed,row.policy),row)
  assert.equal(row.history.length,40)
  delete row.history
 }
 assert.equal(new Set(results.map(r=>r.track.map(x=>x.branch).join(','))).size,3)
 assert.ok(results.some(r=>r.metrics.depot===5))
 return results
}
if(import.meta.url===pathToFileURL(process.argv[1]).href){
 const report=timelines(process.argv[2])
 console.log(JSON.stringify(report))
}
