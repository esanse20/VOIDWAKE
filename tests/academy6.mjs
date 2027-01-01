// Deterministic stress matrix and paired campaigns. Never loads a user's save.
// Deliberate is the same fixed-step controller in both arms of each pair.
import assert from 'node:assert/strict'
import {nodes} from '../data/academy.js'
import {roles} from '../data/gear.js'
import {start,resolve,finish,enter,advance,options} from '../src/run.js'
import {fresh,parse} from '../src/save.js'
import {unpackProfile} from '../src/profileTransfer.js'
import {learn,assign,embark} from '../src/academy.js'
import {build,encounter,tick} from '../src/sim.js'
import {bank} from '../src/discovery.js'
import {provision} from '../src/provisions.js'
import {chooseEnding} from '../data/transmissions.js'
import {prepareRoute,chooseNode,deliberate,peaceful,selectCard} from './choices.js'

const modes=['',...nodes.filter(x=>x.previous).map(x=>x.id)]
const price=nodes.reduce((n,x)=>n+x.cost,0)
function trained(mode){
 const v=fresh();v.data=price
 for(const n of nodes)assert.ok(learn(v,n.id))
 if(mode)assert.ok(assign(v,mode))
 assert.equal(v.data,0)
 return v
}
const round=x=>+x.toFixed(5)
function matrix(){
 const boosts={},active=['ruin','plate','battery','saving','flow','edge']
 let count=0
 for(const role of roles)for(const mode of modes){
  const born=()=>start('ПОЛЮС',role.id,role.weapon)
  const act=trained(mode),r=born(),base=born()
  assert.ok(embark(act,r))
  const row=boosts[mode||'basic']??={initial:0,combo:0}
  for(const field of [null,'tide','solar'])for(const pact of [null,'voltage','haste'])for(let bits=0;bits<2**active.length;bits++){
   const mods=active.filter((_,k)=>bits&(1<<k))
   const stats=q=>build(Object.assign(q,{mods,field,pact}))
   const x=stats(base),y=stats(r)
   const shield=(y.max+y.shieldMax)/(x.max+x.shieldMax)
   const attack=y.power/x.power
   // Costly swaps count as neutral economic choices: no discount for
   // reduced starting credits to make a combat upgrade appear smaller.
   const money=Math.max(1,r.credits/base.credits)
   const multiple=Math.max(1,y.speed/x.speed,y.energyMax*x.altCost/(x.energyMax*y.altCost))
   const value=shield*attack*money*multiple
   if(!bits&&!field&&!pact)row.initial=Math.max(row.initial,round(value))
   if(value>row.combo){
    row.combo=round(value)
    row.case={suit:role.id,field,pact,mods}
   }
   count++
  }
 }
 const max=k=>Math.max(...Object.values(boosts).map(x=>x[k]))
 const result={price,count,initial:max('initial'),stress:max('combo'),boosts}
 console.log(JSON.stringify({matrix:result}))
 assert.ok(result.stress<=1.15)
 return result
}
function run(v,seed,role){
 const r=v.run=start(seed,role.id,role.weapon)
 assert.ok(v.roles.includes(r.role)&&v.weapons.includes(r.weapon))
 assert.ok(embark(v,r))
 let steps=0
 while(r.stage==='map'&&steps++<40){
  prepareRoute(r)
  if(r.depth===7)provision(r,'guard')
  enter(r,...chooseNode(r,options(r)))
  assert.equal(JSON.stringify(parse(JSON.stringify(v)).run),JSON.stringify(r))
  const s=encounter(r)
  for(let f=0;!s.done&&f<60*230;f++)tick(s,deliberate(s))
  assert.ok(s.done,'time cap '+[role.id,seed,r.cleared,r.node.kind,r.node.task,s.place])
  bank(s)
  if(s.done==='terminal'){r.visited=true;r.time+=s.t;peaceful(r,true)}
  else{
   resolve(s)
   if(r.stage==='reward')selectCard(r)
   else if(r.stage==='failed')advance(r)
  }
 }
 assert.ok(['victory','death'].includes(r.stage))
 if(r.stage==='victory')assert.ok(chooseEnding(r,0))
 const result=finish(v,r)
 const copy=unpackProfile(JSON.stringify(v)).v
 assert.equal(copy.data,v.data)
 assert.equal(copy.run,null)
 assert.equal(copy.total,v.total)
 assert.deepEqual(copy.history[0],JSON.parse(JSON.stringify(result)))
 return {role:role.id,seed,mode:result.training.mode,win:result.win,cleared:r.cleared,bosses:r.bosses,
  hp:Math.round(r.hp),time:result.time,kills:r.kills,received:r.received,data:result.gain,
  earned:r.accounts.earned,spent:r.accounts.spent,credits:r.credits,fails:r.contour.fails}
}
matrix()
if(!process.argv.includes('--matrix')){
 const rows=[]
 for(const role of roles.filter(k=>fresh().roles.includes(k.id))){
  const basic=fresh(),withModes=trained('deep')
  for(const [j,seed] of ['ПОЛЮС-19','ВЕГА-1'].entries()){
   if(j)assert.ok(assign(withModes,'rib'))
   for(const v of [basic,withModes]){
    const result=run(v,seed,role)
    rows.push(result);console.log(JSON.stringify(result))
   }
  }
  for(const v of [basic,withModes])assert.equal(v.history.length,2)
 }
 const group=trained=>rows.filter(r=>!!r.mode===trained)
 function totals(arm){
  const a=group(arm)
  return {runs:a.length,wins:a.filter(r=>r.win).length,...Object.fromEntries(['cleared','kills','time','received','data','earned','spent'].map(k=>[k,a.reduce((n,r)=>n+r[k],0)]))}
 }
 console.log(JSON.stringify({fresh:totals(false),trained:totals(true)}))
 assert.ok(group(false).some(r=>r.win))
}
