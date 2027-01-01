// Higher difficulty with an earned roster. Buy nothing before descent.
// Find the beacon and solve the depot instead of inserting a flag or a key.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {start,enter,resolve,options,advance,finish} from '../src/run.js'
import {tick,encounter} from '../src/sim.js'
import {parse} from '../src/save.js'
import {embark} from '../src/academy.js'
import {bank} from '../src/discovery.js'
import {provision} from '../src/provisions.js'
import {armTrial,trialNow} from '../src/contour.js'
import {deliberate,prepareRoute,peaceful,selectCard,chooseNode} from './choices.js'
import {search} from './sidepath.js'
const raw=readFileSync(new URL('./fixtures/pilot7.json',import.meta.url),'utf8')
function dive(seed,level){
 const v=parse(raw),r=v.run=start(seed,'titan','hammer',level)
 assert.ok(v.wins>0&&v.roles.includes('titan')&&!v.training.owned.length&&embark(v,r))
 const cases=[]
 let samples=0
 while(r.cleared<40){
  assert.equal(r.stage,'map')
  prepareRoute(r)
  if(r.contour.grid<1)provision(r,'grid')
  if(r.depth===7){
   provision(r,'guard')
   if(trialNow(r)?.open)assert.ok(armTrial(r))
  }
  const opts=options(r).filter(n=>!n.closed)
  const forced=opts.find(m=>m.trial)||opts.find(m=>m.branch==='bold'&&r.sector===0)||opts.find(m=>m.depth===2&&m.kind==='signal')||opts.find(m=>m.depth===3&&m.kind==='shop')
  const id=forced?.id||chooseNode(r,opts)[0]
  enter(r,id)
  assert.equal(r.node.id,id)
  const trial=r.node.trial
  if(trial)assert.deepEqual(parse(JSON.stringify(v)).run,r)
  const s=encounter(r)
  let circles=0,rings=0,surveyed=false
  for(let f=0;!s.done&&f<60*230;f++){
   if(!surveyed&&s.world&&(s.peaceful||s.complete)&&[2,3].includes(r.depth)){
    search(s,{ordinal:1});surveyed=true
   }
   tick(s,deliberate(s))
   for(const a of s.warns)if(a.owner.fault&&a.time===a.delay){
    samples++
    if(a.kind==='ring')rings++
    else if(a.kind==='circle')circles++
   }
  }
  assert.ok(s.done,'timeout '+[seed,r.cleared])
  if(trial)cases.push({trial,sector:r.sector+1,slot:r.depth+1,circles,rings,done:s.done,hp:Math.round(s.p.hp)})
  if(s.done==='death')break
  bank(s)
  if(s.done==='terminal'){r.visited=true;r.time+=s.t;peaceful(r,true)}
  else{
   resolve(s)
   if(r.stage==='reward')selectCard(r)
   else if(r.stage==='failed')advance(r)
   else assert.equal(r.stage,'victory')
  }
 }
 const victory=r.stage==='victory'
 let bosses
 if(victory){
  const history=finish(v,r)
  bosses=history.bosses
  assert.equal(parse(JSON.stringify(v)).history[0].seed,seed)
  assert.equal(history.bosses,5)
 }
 return {seed,level,training:v.training.owned.length,victory,bosses,cleared:r.cleared,samples,cases}
}
const trials=process.argv.slice(2)
for(const seed of trials.length?trials:['ПОЛЮС-19']){
 const out=dive(seed,10)
 console.log(JSON.stringify(out))
 if(!trials.length){
  assert.ok(out.victory)
  assert.equal(out.bosses,5)
  assert.equal(out.training,0)
  assert.equal(out.cleared,40)
  assert.deepEqual(out.cases.map(v=>v.trial),['petals','echo','horizon'])
  assert.ok(out.cases.every(v=>v.done==='reward'&&v.circles>0&&v.circles===v.rings))
 }
}
